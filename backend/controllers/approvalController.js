const db = require('../config/db');
const { auditLog, activityLog, createNotification } = require('../utils/logger');

// Generate EMI schedule amortization table
const generateEMISchedule = async (conn, loanId, principal, annualRate, tenureMonths) => {
  const monthlyRate = annualRate / 12 / 100;
  
  // Recalculate EMI to be precise
  let emiAmount = 0;
  if (monthlyRate === 0) {
    emiAmount = principal / tenureMonths;
  } else {
    emiAmount = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / 
                (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  }
  emiAmount = parseFloat(emiAmount.toFixed(2));

  let remainingPrincipal = principal;
  const startDate = new Date();

  console.log(`Generating EMI schedule for Loan ID ${loanId}: Principal $${principal}, Rate ${annualRate}%, Tenure ${tenureMonths} months, EMI $${emiAmount}`);

  for (let i = 1; i <= tenureMonths; i++) {
    let interestComponent = parseFloat((remainingPrincipal * monthlyRate).toFixed(2));
    let principalComponent = parseFloat((emiAmount - interestComponent).toFixed(2));

    // Adjustment for the final installment to avoid rounding errors
    if (i === tenureMonths) {
      principalComponent = parseFloat(remainingPrincipal.toFixed(2));
      emiAmount = parseFloat((principalComponent + interestComponent).toFixed(2));
      remainingPrincipal = 0;
    } else {
      remainingPrincipal = parseFloat((remainingPrincipal - principalComponent).toFixed(2));
    }

    // Calculate due date (i months from today)
    const dueDate = new Date(startDate);
    dueDate.setMonth(startDate.getMonth() + i);

    await conn.query(
      `INSERT INTO emi_schedule (loan_application_id, installment_number, due_date, principal_amount, interest_amount, emi_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Unpaid')`,
      [loanId, i, dueDate.toISOString().slice(0, 10), principalComponent, interestComponent, emiAmount]
    );
  }
};

exports.processApproval = async (req, res) => {
  const { loan_application_id, action, remarks } = req.body;
  const { id: userId, role } = req.user;

  if (!loan_application_id || !action) {
    return res.status(400).json({ message: 'Loan application ID and action (Approved, Rejected, Changes_Requested) are required' });
  }

  if (!['Approved', 'Rejected', 'Changes_Requested'].includes(action)) {
    return res.status(400).json({ message: 'Invalid action name' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Retrieve loan application details
    const [loans] = await conn.query(
      `SELECT la.*, c.user_id as customer_user_id, u_cust.name as customer_name
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       WHERE la.id = ?`,
      [loan_application_id]
    );

    if (loans.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Loan application not found' });
    }

    const loan = loans[0];

    // Status safety check
    if (['Approved', 'Rejected'].includes(loan.status)) {
      await conn.rollback();
      return res.status(400).json({ message: 'This application has already reached a terminal state (Approved/Rejected)' });
    }

    let nextStatus = loan.status;

    // Workflow Logic
    if (role === 'Loan Officer') {
      if (action === 'Approved') {
        nextStatus = 'Pending_Manager'; // Escalated to Manager review
      } else if (action === 'Changes_Requested') {
        nextStatus = 'Changes_Requested';
      } else if (action === 'Rejected') {
        nextStatus = 'Rejected';
      }
    } else if (role === 'Manager') {
      if (action === 'Approved') {
        nextStatus = 'Approved'; // Final approval
      } else if (action === 'Changes_Requested') {
        nextStatus = 'Changes_Requested';
      } else if (action === 'Rejected') {
        nextStatus = 'Rejected';
      }
    } else if (role === 'Admin') {
      // Admin overrides to any state directly
      nextStatus = action === 'Approved' ? 'Approved' : (action === 'Rejected' ? 'Rejected' : 'Changes_Requested');
    } else {
      await conn.rollback();
      return res.status(403).json({ message: 'Access denied: Only Loan Officers, Managers, and Admins can process reviews' });
    }

    // Update loan application status
    await conn.query(
      'UPDATE loan_applications SET status = ? WHERE id = ?',
      [nextStatus, loan_application_id]
    );

    // Save approvals log
    await conn.query(
      `INSERT INTO approvals (loan_application_id, approver_id, action, remarks)
       VALUES (?, ?, ?, ?)`,
      [loan_application_id, userId, action, remarks || null]
    );

    // Save status change history log
    const statusComments = `Review processed by ${role} (${action}). Remarks: ${remarks || 'None'}`;
    await conn.query(
      `INSERT INTO loan_status (loan_application_id, status, comments, changed_by)
       VALUES (?, ?, ?, ?)`,
      [loan_application_id, nextStatus, statusComments, userId]
    );

    // Generate EMI schedule if the application is approved
    if (nextStatus === 'Approved') {
      await generateEMISchedule(
        conn,
        loan.id,
        parseFloat(loan.amount_requested),
        parseFloat(loan.interest_rate),
        parseInt(loan.tenure_months)
      );
    }

    // Create notifications for customer
    let notifyTitle = 'Loan Application Status Update';
    let notifyMsg = `Your Loan Application #${loan.id} status is now ${nextStatus.replace('_', ' ')}.`;
    if (remarks) {
      notifyMsg += ` Remarks: "${remarks}"`;
    }

    await conn.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read)
       VALUES (?, ?, ?, 'Both', 0)`,
      [loan.customer_user_id, notifyTitle, notifyMsg]
    );

    await conn.commit();

    // Audit Log
    await auditLog(userId, `LOAN_APPROVAL_${action.toUpperCase()}`, `Processed review for application #${loan.id} to ${nextStatus}`, req);
    await activityLog(userId, `Approved application #${loan.id} to ${nextStatus}`, 'LOAN', loan.id);

    res.status(200).json({ 
      message: `Application status updated to ${nextStatus.replace('_', ' ')} successfully`,
      status: nextStatus
    });
  } catch (err) {
    await conn.rollback();
    console.error('Approval processing error:', err);
    res.status(500).json({ message: 'Failed to process loan review decision' });
  } finally {
    conn.release();
  }
};
