const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { activityLog, createNotification } = require('../utils/logger');

exports.uploadDocument = async (req, res) => {
  const { id: userId, role } = req.user;
  const { loan_application_id, document_type } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: 'No document file uploaded' });
  }

  if (!loan_application_id || !document_type) {
    // Cleanup file if request is invalid
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: 'Loan application ID and document type are required' });
  }

  try {
    // Retrieve application and check ownership
    const [loans] = await db.query(
      `SELECT la.*, c.user_id 
       FROM loan_applications la
       JOIN customers c ON la.customer_id = c.id
       WHERE la.id = ?`,
      [loan_application_id]
    );

    if (loans.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Loan application not found' });
    }

    const loan = loans[0];

    // Check customer owner permission
    if (role === 'Customer' && loan.user_id !== userId) {
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Only allow upload if draft or changes requested
    if (loan.status !== 'Draft' && loan.status !== 'Changes_Requested') {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Cannot upload documents at the current application state' });
    }

    // Check if document type already exists for this application. If yes, replace it.
    const [existingDocs] = await db.query(
      'SELECT id, file_path FROM loan_documents WHERE loan_application_id = ? AND document_type = ?',
      [loan_application_id, document_type]
    );

    if (existingDocs.length > 0) {
      // Remove old file
      if (fs.existsSync(existingDocs[0].file_path)) {
        fs.unlinkSync(existingDocs[0].file_path);
      }
      
      // Update entry
      await db.query(
        `UPDATE loan_documents 
         SET file_name = ?, file_path = ?, status = 'Pending', comments = NULL 
         WHERE id = ?`,
        [req.file.filename, req.file.path, existingDocs[0].id]
      );

      await activityLog(userId, `Replaced ${document_type} document for application #${loan_application_id}`, 'DOCUMENT', loan_application_id);
      return res.status(200).json({ message: 'Document updated/replaced successfully' });
    }

    // Insert new entry
    const [result] = await db.query(
      `INSERT INTO loan_documents (loan_application_id, document_type, file_name, file_path, status)
       VALUES (?, ?, ?, ?, 'Pending')`,
      [loan_application_id, document_type, req.file.filename, req.file.path]
    );

    await activityLog(userId, `Uploaded ${document_type} document for application #${loan_application_id}`, 'DOCUMENT', loan_application_id);

    res.status(201).json({ message: 'Document uploaded successfully', documentId: result.insertId });
  } catch (err) {
    console.error(err);
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Failed to upload document' });
  }
};

exports.deleteDocument = async (req, res) => {
  const { id } = req.params;
  const { id: userId, role } = req.user;

  try {
    const [docs] = await db.query(
      `SELECT ld.*, la.status as loan_status, c.user_id 
       FROM loan_documents ld
       JOIN loan_applications la ON ld.loan_application_id = la.id
       JOIN customers c ON la.customer_id = c.id
       WHERE ld.id = ?`,
      [id]
    );

    if (docs.length === 0) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const doc = docs[0];

    // Check permission
    if (role === 'Customer' && doc.user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (doc.loan_status !== 'Draft' && doc.loan_status !== 'Changes_Requested') {
      return res.status(400).json({ message: 'Cannot delete documents at the current application state' });
    }

    // Delete file from disk
    if (fs.existsSync(doc.file_path)) {
      fs.unlinkSync(doc.file_path);
    }

    await db.query('DELETE FROM loan_documents WHERE id = ?', [id]);
    await activityLog(userId, `Deleted ${doc.document_type} document for application #${doc.loan_application_id}`, 'DOCUMENT', doc.loan_application_id);

    res.status(200).json({ message: 'Document deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to delete document' });
  }
};

exports.serveDocument = async (req, res) => {
  const { id } = req.params;
  const { id: userId, role } = req.user;

  try {
    const [docs] = await db.query(
      `SELECT ld.*, c.user_id 
       FROM loan_documents ld
       JOIN loan_applications la ON ld.loan_application_id = la.id
       JOIN customers c ON la.customer_id = c.id
       WHERE ld.id = ?`,
      [id]
    );

    if (docs.length === 0) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const doc = docs[0];

    // Security check: Customers can only download their own documents
    if (role === 'Customer' && doc.user_id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!fs.existsSync(doc.file_path)) {
      return res.status(404).json({ message: 'Physical document file not found on server storage' });
    }

    res.sendFile(path.resolve(doc.file_path));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to serve document file' });
  }
};

exports.verifyDocument = async (req, res) => {
  const { id } = req.params;
  const { status, comments } = req.body; // status: Verified or Rejected
  const { id: userId } = req.user;

  if (!status || !['Verified', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Verified or Rejected' });
  }

  try {
    const [docs] = await db.query(
      `SELECT ld.*, la.customer_id, c.user_id as customer_user_id 
       FROM loan_documents ld
       JOIN loan_applications la ON ld.loan_application_id = la.id
       JOIN customers c ON la.customer_id = c.id
       WHERE ld.id = ?`,
      [id]
    );

    if (docs.length === 0) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const doc = docs[0];

    await db.query(
      'UPDATE loan_documents SET status = ?, comments = ? WHERE id = ?',
      [status, comments || null, id]
    );

    // Send notifications to Customer
    const message = `Your uploaded ${doc.document_type} has been ${status.toLowerCase()}${comments ? `: "${comments}"` : '.'}`;
    await createNotification(doc.customer_user_id, 'Document Status Update', message);

    await activityLog(userId, `Updated document status of ${doc.document_type} to ${status} for application #${doc.loan_application_id}`, 'DOCUMENT', doc.loan_application_id);

    res.status(200).json({ message: `Document status updated to ${status}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update document status' });
  }
};
