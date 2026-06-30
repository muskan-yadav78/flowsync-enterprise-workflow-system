const db = require('../config/db');
const { auditLog, activityLog, createNotification } = require('../utils/logger');

// EMI calculation helper
const calculateEMI = (principal, annualRate, tenureMonths) => {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / tenureMonths;
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / 
              (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  return parseFloat(emi.toFixed(2));
};

exports.getLoans = async (req, res) => {
  const { id: userId, role, branch_id } = req.user;
  const { status, loan_type_id, search, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT la.*, lt.name as loan_type_name, 
             u_cust.name as customer_name, u_cust.email as customer_email,
             u_off.name as officer_name, u_man.name as manager_name
      FROM loan_applications la
      JOIN customers c ON la.customer_id = c.id
      JOIN users u_cust ON c.user_id = u_cust.id
      JOIN loan_types lt ON la.loan_type_id = lt.id
      LEFT JOIN users u_off ON la.assigned_officer_id = u_off.id
      LEFT JOIN users u_man ON la.assigned_manager_id = u_man.id
      WHERE 1=1
    `;
    const params = [];

    // Role-based filtering
    if (role === 'Customer') {
      query += ` AND c.user_id = ?`;
      params.push(userId);
    } else if (role === 'Loan Officer') {
      // Officers see loans under review at their branch, or specifically assigned to them
      if (branch_id) {
        query += ` AND (u_cust.branch_id = ? OR la.assigned_officer_id = ?)`;
        params.push(branch_id, userId);
      } else {
        query += ` AND la.assigned_officer_id = ?`;
        params.push(userId);
      }
      query += ` AND la.status NOT IN ('Draft')`;
    } else if (role === 'Manager') {
      // Managers see applications at their branch, or assigned to them, excluding Drafts
      if (branch_id) {
        query += ` AND (u_cust.branch_id = ? OR la.assigned_manager_id = ?)`;
        params.push(branch_id, userId);
      } else {
        query += ` AND la.assigned_manager_id = ?`;
        params.push(userId);
      }
      query += ` AND la.status NOT IN ('Draft')`;
    }

    // Dynamic Filter Parameters
    if (status) {
      query += ` AND la.status = ?`;
      params.push(status);
    }
    if (loan_type_id) {
      query += ` AND la.loan_type_id = ?`;
      params.push(loan_type_id);
    }
    if (search) {
      query += ` AND (u_cust.name LIKE ? OR la.id = ?)`;
      params.push(`%${search}%`, isNaN(search) ? -1 : parseInt(search));
    }

    // Add Pagination
    query += ` ORDER BY la.updated_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.query(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM loan_applications la
      JOIN customers c ON la.customer_id = c.id
      JOIN users u_cust ON c.user_id = u_cust.id
      WHERE 1=1
    `;
    const countParams = [];

    if (role === 'Customer') {
      countQuery += ` AND c.user_id = ?`;
      countParams.push(userId);
    } else if (role === 'Loan Officer') {
      if (branch_id) {
        countQuery += ` AND (u_cust.branch_id = ? OR la.assigned_officer_id = ?)`;
        countParams.push(branch_id, userId);
      } else {
        countQuery += ` AND la.assigned_officer_id = ?`;
        countParams.push(userId);
      }
      countQuery += ` AND la.status NOT IN ('Draft')`;
    } else if (role === 'Manager') {
      if (branch_id) {
        countQuery += ` AND (u_cust.branch_id = ? OR la.assigned_manager_id = ?)`;
        countParams.push(branch_id, userId);
      } else {
        countQuery += ` AND la.assigned_manager_id = ?`;
        countParams.push(userId);
      }
      countQuery += ` AND la.status NOT IN ('Draft')`;
    }

    if (status) {
      countQuery += ` AND la.status = ?`;
      countParams.push(status);
    }
    if (loan_type_id) {
      countQuery += ` AND la.loan_type_id = ?`;
      countParams.push(loan_type_id);
    }
    if (search) {
      countQuery += ` AND (u_cust.name LIKE ? OR la.id = ?)`;
      countParams.push(`%${search}%`, isNaN(search) ? -1 : parseInt(search));
    }

    const [countRows] = await db.query(countQuery, countParams);
    const total = countRows[0].total;

    res.status(200).json({
      loans: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve loan applications' });
  }
};

exports.getLoanById = async (req, res) => {
  const { id } = req.params;
  const { id: userId, role } = req.user;

  try {
    const [rows] = await db.query(
      `SELECT la.*, lt.name as loan_type_name, lt.interest_rate as default_rate,
              c.phone, c.address as customer_address, c.pan_number, c.aadhaar_number, c.monthly_income, c.monthly_expenses,
              u_cust.name as customer_name, u_cust.email as customer_email, u_cust.branch_id as customer_branch_id,
              u_off.name as officer_name, u_man.name as manager_name
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       JOIN loan_types lt ON la.loan_type_id = lt.id
       LEFT JOIN users u_off ON la.assigned_officer_id = u_off.id
       LEFT JOIN users u_man ON la.assigned_manager_id = u_man.id
       WHERE la.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Loan application not found' });
    }

    const loan = rows[0];

    // Security check: Customer can only see their own applications
    if (role === 'Customer') {
      const [customer] = await db.query('SELECT id FROM customers WHERE user_id = ?', [userId]);
      if (customer.length === 0 || customer[0].id !== loan.customer_id) {
        return res.status(403).json({ message: 'Access denied to this loan application' });
      }
    }

    // Fetch documents
    const [documents] = await db.query('SELECT * FROM loan_documents WHERE loan_application_id = ?', [id]);

    // Fetch status history timeline
    const [statusHistory] = await db.query(
      `SELECT ls.*, u.name as changer_name, r.name as changer_role
       FROM loan_status ls
       JOIN users u ON ls.changed_by = u.id
       JOIN roles r ON u.role_id = r.id
       WHERE ls.loan_application_id = ?
       ORDER BY ls.created_at ASC`,
      [id]
    );

    // Fetch EMI schedule
    const [emiSchedule] = await db.query(
      `SELECT * FROM emi_schedule WHERE loan_application_id = ? ORDER BY installment_number ASC`,
      [id]
    );

    res.status(200).json({
      loan,
      documents,
      statusHistory,
      emiSchedule
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve loan application details' });
  }
};

exports.createLoan = async (req, res) => {
  const { id: userId, role } = req.user;
  const { loan_type_id, amount_requested, tenure_months, purpose } = req.body;

  if (role !== 'Customer') {
    return res.status(403).json({ message: 'Only customers can apply for loans' });
  }

  if (!loan_type_id || !amount_requested || !tenure_months || !purpose) {
    return res.status(400).json({ message: 'Loan type, amount, tenure and purpose are required' });
  }

  try {
    // Retrieve customer profile
    const [customers] = await db.query('SELECT id, user_id FROM customers WHERE user_id = ?', [userId]);
    if (customers.length === 0) {
      return res.status(400).json({ message: 'Customer profile details are incomplete' });
    }
    const customerId = customers[0].id;

    // Retrieve loan type rules
    const [loanTypes] = await db.query('SELECT * FROM loan_types WHERE id = ? AND active = 1', [loan_type_id]);
    if (loanTypes.length === 0) {
      return res.status(404).json({ message: 'Active loan type not found' });
    }
    const lt = loanTypes[0];

    // Validate limits
    if (amount_requested < lt.min_amount || amount_requested > lt.max_amount) {
      return res.status(400).json({ 
        message: `Amount must be between $${lt.min_amount} and $${lt.max_amount} for a ${lt.name}` 
      });
    }

    if (tenure_months > lt.max_tenure_months) {
      return res.status(400).json({ 
        message: `Tenure exceeds the maximum limit of ${lt.max_tenure_months} months for a ${lt.name}` 
      });
    }

    // EMI calculation
    const monthlyEmi = calculateEMI(parseFloat(amount_requested), parseFloat(lt.interest_rate), parseInt(tenure_months));

    // Insert draft application
    const [result] = await db.query(
      `INSERT INTO loan_applications (customer_id, loan_type_id, amount_requested, interest_rate, tenure_months, purpose, status, monthly_emi)
       VALUES (?, ?, ?, ?, ?, ?, 'Draft', ?)`,
      [customerId, loan_type_id, amount_requested, lt.interest_rate, tenure_months, purpose, monthlyEmi]
    );
    const loanId = result.insertId;

    // Log status timeline
    await db.query(
      `INSERT INTO loan_status (loan_application_id, status, comments, changed_by)
       VALUES (?, 'Draft', 'Application draft created', ?)`,
      [loanId, userId]
    );

    await activityLog(userId, `Created loan application draft #${loanId}`, 'LOAN', loanId);

    res.status(201).json({ message: 'Loan draft created successfully', loanId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create loan application' });
  }
};

exports.updateLoan = async (req, res) => {
  const { id } = req.params;
  const { id: userId, role } = req.user;
  const { amount_requested, tenure_months, purpose } = req.body;

  try {
    const [loans] = await db.query(
      `SELECT la.*, lt.interest_rate, c.user_id 
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN loan_types lt ON la.loan_type_id = lt.id
       WHERE la.id = ?`,
      [id]
    );

    if (loans.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const loan = loans[0];

    // Security check: Only customer owner can edit drafts
    if (loan.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (loan.status !== 'Draft' && loan.status !== 'Changes_Requested') {
      return res.status(400).json({ message: 'Cannot edit application at the current status level' });
    }

    const finalAmount = amount_requested || loan.amount_requested;
    const finalTenure = tenure_months || loan.tenure_months;
    const finalEmi = calculateEMI(parseFloat(finalAmount), parseFloat(loan.interest_rate), parseInt(finalTenure));

    await db.query(
      `UPDATE loan_applications 
       SET amount_requested = ?, tenure_months = ?, purpose = COALESCE(?, purpose), monthly_emi = ?
       WHERE id = ?`,
      [finalAmount, finalTenure, purpose, finalEmi, id]
    );

    res.status(200).json({ message: 'Loan application updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update application' });
  }
};

exports.submitLoan = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  try {
    const [loans] = await db.query(
      `SELECT la.*, c.user_id, u.branch_id 
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u ON c.user_id = u.id
       WHERE la.id = ?`,
      [id]
    );

    if (loans.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const loan = loans[0];

    if (loan.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (loan.status !== 'Draft' && loan.status !== 'Changes_Requested') {
      return res.status(400).json({ message: 'Application is already submitted' });
    }

    // Verify documentation is present
    const [docs] = await db.query('SELECT id FROM loan_documents WHERE loan_application_id = ?', [id]);
    if (docs.length === 0) {
      return res.status(400).json({ message: 'At least one document must be uploaded before submitting' });
    }

    // Auto-assign to a Loan Officer in the same branch, or any officer if branch matches
    let assignedOfficerId = null;
    if (loan.branch_id) {
      const [officers] = await db.query(
        `SELECT u.id FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE r.name = 'Loan Officer' AND u.branch_id = ? AND u.status = 'Active'
         ORDER BY RAND() LIMIT 1`,
        [loan.branch_id]
      );
      if (officers.length > 0) {
        assignedOfficerId = officers[0].id;
      }
    }

    if (!assignedOfficerId) {
      // Assign any active officer if branch assignment is empty
      const [anyOfficers] = await db.query(
        `SELECT u.id FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE r.name = 'Loan Officer' AND u.status = 'Active'
         ORDER BY RAND() LIMIT 1`
      );
      if (anyOfficers.length > 0) {
        assignedOfficerId = anyOfficers[0].id;
      }
    }

    // Manager auto-assignment
    let assignedManagerId = null;
    if (loan.branch_id) {
      const [managers] = await db.query(
        `SELECT u.id FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE r.name = 'Manager' AND u.branch_id = ? AND u.status = 'Active'
         ORDER BY RAND() LIMIT 1`,
        [loan.branch_id]
      );
      if (managers.length > 0) {
        assignedManagerId = managers[0].id;
      }
    }

    // Update loan application status to 'Submitted' or 'Under_Review'
    await db.query(
      `UPDATE loan_applications 
       SET status = 'Submitted', assigned_officer_id = ?, assigned_manager_id = ?
       WHERE id = ?`,
      [assignedOfficerId, assignedManagerId, id]
    );

    // Save status history timeline
    await db.query(
      `INSERT INTO loan_status (loan_application_id, status, comments, changed_by)
       VALUES (?, 'Submitted', 'Application submitted for review', ?)`,
      [id, userId]
    );

    // Notify assigned officer
    if (assignedOfficerId) {
      await createNotification(
        assignedOfficerId, 
        'New Loan Assigned', 
        `Loan Application #${id} has been submitted and assigned to you for verification.`
      );
    }

    await activityLog(userId, `Submitted loan application #${id} for verification`, 'LOAN', id);

    res.status(200).json({ message: 'Application submitted successfully', assignedOfficerId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to submit application' });
  }
};

exports.deleteLoan = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  try {
    const [loans] = await db.query(
      `SELECT la.*, c.user_id FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       WHERE la.id = ?`,
      [id]
    );

    if (loans.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const loan = loans[0];

    if (loan.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (loan.status !== 'Draft') {
      return res.status(400).json({ message: 'Only draft applications can be deleted' });
    }

    await db.query('DELETE FROM loan_applications WHERE id = ?', [id]);
    await activityLog(userId, `Deleted loan application draft #${id}`, 'LOAN', id);

    res.status(200).json({ message: 'Loan application draft deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to delete draft application' });
  }
};

// EMI schedule and pay
exports.payEMI = async (req, res) => {
  const { id: loanId, installmentId } = req.params;
  const { id: userId, role } = req.user;
  const { payment_method = 'NetBanking' } = req.body;

  try {
    const [installments] = await db.query(
      `SELECT es.*, c.user_id 
       FROM emi_schedule es
       JOIN loan_applications la ON es.loan_application_id = la.id
       JOIN customers c ON la.customer_id = c.id
       WHERE es.id = ? AND es.loan_application_id = ?`,
      [installmentId, loanId]
    );

    if (installments.length === 0) {
      return res.status(404).json({ message: 'Installment not found for this loan' });
    }

    const inst = installments[0];

    // Check ownership
    if (role === 'Customer' && inst.user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized payment request' });
    }

    if (inst.status === 'Paid') {
      return res.status(400).json({ message: 'Installment is already paid' });
    }

    const refNo = 'TXN' + Date.now() + Math.floor(Math.random() * 1000);

    // Update emi schedule status
    await db.query(
      `UPDATE emi_schedule 
       SET status = 'Paid', payment_date = NOW() 
       WHERE id = ?`,
      [installmentId]
    );

    // Create payment entry
    await db.query(
      `INSERT INTO payments (emi_schedule_id, amount_paid, payment_method, transaction_reference, status)
       VALUES (?, ?, ?, ?, 'Success')`,
      [installmentId, inst.emi_amount, payment_method, refNo]
    );

    await auditLog(userId, 'PAYMENT_SUCCESS', `Paid EMI Installment #${inst.installment_number} for Loan #${loanId}. Ref: ${refNo}`);
    await activityLog(userId, `Paid EMI Installment #${inst.installment_number} of amount $${inst.emi_amount}`, 'LOAN', loanId);

    res.status(200).json({ message: 'EMI installment paid successfully', transactionReference: refNo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Payment failed' });
  }
};
