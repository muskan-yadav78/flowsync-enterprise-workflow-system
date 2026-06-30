const PDFDocument = require('pdfkit');
const db = require('../config/db');
const { auditLog } = require('../utils/logger');

exports.getAnalytics = async (req, res) => {
  const { branch_id, role } = req.user;

  try {
    let branchFilter = '';
    const params = [];
    
    // Non-admins see analytics filtered by branch if they belong to one
    if (role !== 'Admin' && branch_id) {
      branchFilter = ' AND (u_cust.branch_id = ? OR la.assigned_officer_id IN (SELECT id FROM users WHERE branch_id = ?))';
      params.push(branch_id, branch_id);
    }

    // 1. KPI Counts
    const [counts] = await db.query(
      `SELECT 
        SUM(CASE WHEN la.status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN la.status = 'Rejected' THEN 1 ELSE 0 END) as rejected_count,
        SUM(CASE WHEN la.status NOT IN ('Approved', 'Rejected', 'Draft') THEN 1 ELSE 0 END) as pending_count,
        COUNT(*) as total_applications,
        SUM(CASE WHEN la.status = 'Approved' THEN la.amount_requested ELSE 0 END) as total_approved_amount
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       WHERE 1=1 ${branchFilter}`,
      params
    );

    // 2. Monthly Loan Trends (Approved)
    const [monthlyLoans] = await db.query(
      `SELECT DATE_FORMAT(la.created_at, '%Y-%m') as month, 
              COUNT(*) as count, 
              SUM(la.amount_requested) as amount
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       WHERE la.status = 'Approved' ${branchFilter}
       GROUP BY month
       ORDER BY month ASC LIMIT 12`,
      params
    );

    // 3. Distribution by Loan Categories
    const [categories] = await db.query(
      `SELECT lt.name as category, COUNT(*) as count, SUM(la.amount_requested) as total_amount
       FROM loan_applications la
       JOIN loan_types lt ON la.loan_type_id = lt.id
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       WHERE 1=1 ${branchFilter}
       GROUP BY lt.name`,
      params
    );

    // 4. Branch Statistics
    const [branchStats] = await db.query(
      `SELECT COALESCE(b.name, 'Unassigned') as branch_name, 
              COUNT(*) as count, 
              SUM(la.amount_requested) as total_amount
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       LEFT JOIN branches b ON u_cust.branch_id = b.id
       WHERE 1=1 ${branchFilter ? ` AND u_cust.branch_id = ?` : ''}
       GROUP BY branch_name`,
      branchFilter ? [branch_id] : []
    );

    // Approval ratio calculation
    const approved = counts[0].approved_count || 0;
    const rejected = counts[0].rejected_count || 0;
    const approvalRatio = (approved + rejected) > 0 ? parseFloat(((approved / (approved + rejected)) * 100).toFixed(2)) : 0;

    res.status(200).json({
      summary: {
        totalApplications: counts[0].total_applications || 0,
        approvedLoans: approved,
        rejectedLoans: rejected,
        pendingLoans: counts[0].pending_count || 0,
        approvedAmount: counts[0].total_approved_amount || 0,
        approvalRatio
      },
      monthlyLoans,
      categories,
      branchStats
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ message: 'Failed to compile report analytics data' });
  }
};

exports.downloadAgreement = async (req, res) => {
  const { loanId } = req.params;
  const { id: userId, role } = req.user;

  try {
    const [rows] = await db.query(
      `SELECT la.*, lt.name as loan_type_name,
              c.phone, c.address as customer_address, c.pan_number, c.aadhaar_number, c.date_of_birth,
              u_cust.name as customer_name, u_cust.email as customer_email,
              b.name as branch_name, b.branch_code
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       JOIN loan_types lt ON la.loan_type_id = lt.id
       LEFT JOIN branches b ON u_cust.branch_id = b.id
       WHERE la.id = ?`,
      [loanId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Loan application not found' });
    }

    const loan = rows[0];

    // Access protection check
    if (role === 'Customer') {
      const [customer] = await db.query('SELECT id FROM customers WHERE user_id = ?', [userId]);
      if (customer.length === 0 || customer[0].id !== loan.customer_id) {
        return res.status(403).json({ message: 'Forbidden' });
      }
    }

    if (loan.status !== 'Approved') {
      return res.status(400).json({ message: 'Loan agreement is only available for fully Approved loans' });
    }

    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Loan_Agreement_${loan.id}.pdf`);

    // Create PDF Document
    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    // Styling & Theme Colors (Navy primary, Gold accent)
    const primaryColor = '#1e3a8a';
    const accentColor = '#b45309';
    const neutralDark = '#1f2937';

    // 1. Header Logo & Title
    doc.rect(0, 0, 612, 100).fill(primaryColor);
    doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text('EWLOS ENTERPRISE BANK', 50, 30);
    doc.fontSize(11).font('Helvetica').text('Corporate Lending & Retail Finance Solutions', 50, 60);
    doc.moveDown(4);

    // 2. Title Block
    doc.fillColor(primaryColor).fontSize(18).font('Helvetica-Bold').text('OFFICIAL LOAN AGREEMENT', { align: 'center' });
    doc.strokeColor(accentColor).lineWidth(2).moveTo(50, 160).lineTo(562, 160).stroke();
    doc.moveDown(2);

    // 3. Agreement Meta
    doc.fillColor(neutralDark).fontSize(10).font('Helvetica-Bold').text(`Agreement Date: ${new Date(loan.updated_at).toLocaleDateString()}`);
    doc.text(`Reference Loan ID: EWLOS-LN-${loan.id}`);
    doc.text(`Branch: ${loan.branch_name || 'Corporate Head Office'} (${loan.branch_code || 'CH001'})`);
    doc.moveDown(2);

    // 4. Section: Customer Details
    doc.fillColor(primaryColor).fontSize(13).font('Helvetica-Bold').text('1. CLIENT / BORROWER DETAILS');
    doc.strokeColor('#d1d5db').lineWidth(0.5).moveTo(50, doc.y + 2).lineTo(562, doc.y + 2).stroke();
    doc.moveDown(0.8);
    
    doc.fillColor(neutralDark).fontSize(10).font('Helvetica')
      .text(`Borrower Name: ${loan.customer_name}`)
      .text(`Email Address: ${loan.customer_email}`)
      .text(`Phone Number: ${loan.phone}`)
      .text(`Date of Birth: ${new Date(loan.date_of_birth).toLocaleDateString()}`)
      .text(`Permanent Address: ${loan.customer_address}`)
      .text(`Identity Verification (PAN): ${loan.pan_number}`)
      .text(`Identity Verification (Aadhaar): ${loan.aadhaar_number}`);
    doc.moveDown(2);

    // 5. Section: Loan details
    doc.fillColor(primaryColor).fontSize(13).font('Helvetica-Bold').text('2. LOAN TERMS & CONDITIONS');
    doc.strokeColor('#d1d5db').lineWidth(0.5).moveTo(50, doc.y + 2).lineTo(562, doc.y + 2).stroke();
    doc.moveDown(0.8);

    doc.fillColor(neutralDark).fontSize(10).font('Helvetica')
      .text(`Loan Product: ${loan.loan_type_name}`)
      .text(`Sanctioned Amount: $${parseFloat(loan.amount_requested).toLocaleString()}`)
      .text(`Annual Interest Rate: ${loan.interest_rate}% per annum`)
      .text(`Repayment Tenure: ${loan.tenure_months} Months`)
      .text(`Calculated Monthly Installment (EMI): $${parseFloat(loan.monthly_emi).toLocaleString()}`)
      .text(`Purpose of Loan: ${loan.purpose}`);
    doc.moveDown(2.5);

    // 6. Terms clause
    doc.fillColor(primaryColor).fontSize(11).font('Helvetica-Bold').text('3. DECLARATION & TERMS');
    doc.fillColor(neutralDark).fontSize(8.5).font('Helvetica-Oblique')
      .text('The Borrower hereby declares that the details provided are true and accurate. The Borrower agrees to pay the bank the EMI installment value calculated and outlined on the generated schedule in a timely manner. Late payments are subject to standard penal charges outlined in the banking handbook.');
    doc.moveDown(4);

    // 7. Signatures
    const sigY = doc.y;
    doc.strokeColor('#9ca3af').lineWidth(1).moveTo(50, sigY + 40).lineTo(220, sigY + 40).stroke();
    doc.strokeColor('#9ca3af').lineWidth(1).moveTo(392, sigY + 40).lineTo(562, sigY + 40).stroke();
    
    doc.fillColor(neutralDark).fontSize(9).font('Helvetica-Bold')
      .text('Borrower Signature', 50, sigY + 45, { width: 170, align: 'center' })
      .text('Bank Authorized Officer', 392, sigY + 45, { width: 170, align: 'center' });

    // End Document
    doc.end();

    await auditLog(userId, 'DOWNLOAD_AGREEMENT', `Downloaded loan agreement PDF for loan #${loanId}`, req);
  } catch (err) {
    console.error('PDF generation error:', err);
    res.status(500).json({ message: 'Failed to generate PDF agreement file' });
  }
};

exports.exportLoansCSV = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT la.id, lt.name as loan_type, la.amount_requested, la.interest_rate, 
              la.tenure_months, la.status, la.monthly_emi, u_cust.name as customer_name,
              b.name as branch_name, la.created_at
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       JOIN users u_cust ON c.user_id = u_cust.id
       JOIN loan_types lt ON la.loan_type_id = lt.id
       LEFT JOIN branches b ON u_cust.branch_id = b.id
       ORDER BY la.created_at DESC`
    );

    // Generate CSV Content
    let csv = 'Application ID,Customer Name,Branch,Loan Type,Requested Amount,Interest Rate (%),Tenure (Months),Monthly EMI,Status,Created Date\n';
    
    for (const row of rows) {
      csv += `"${row.id}","${row.customer_name}","${row.branch_name || 'N/A'}","${row.loan_type}",${row.amount_requested},${row.interest_rate},${row.tenure_months},${row.monthly_emi || 0},"${row.status}","${new Date(row.created_at).toLocaleDateString()}"\n`;
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=Loan_Applications_Export.csv');
    res.status(200).send(csv);
  } catch (err) {
    console.error('CSV Export error:', err);
    res.status(500).json({ message: 'CSV export failed' });
  }
};
