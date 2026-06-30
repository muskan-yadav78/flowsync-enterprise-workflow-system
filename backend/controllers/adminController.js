const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { auditLog } = require('../utils/logger');

// Users Management
exports.getUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.status, u.created_at, 
              r.id as role_id, r.name as role_name, 
              b.id as branch_id, b.name as branch_name 
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN branches b ON u.branch_id = b.id
       ORDER BY u.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve users' });
  }
};

exports.createUser = async (req, res) => {
  const { name, email, password, role_id, branch_id } = req.body;

  if (!name || !email || !password || !role_id) {
    return res.status(400).json({ message: 'Name, email, password and role are required' });
  }

  try {
    const [exists] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length > 0) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
       VALUES (?, ?, ?, ?, ?, 'Active')`,
      [name, email, hashedPassword, role_id, branch_id || null]
    );

    await auditLog(req.user.id, 'CREATE_USER', `Created user: ${email} with role_id: ${role_id}`, req);
    res.status(201).json({ message: 'User created successfully', userId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create user' });
  }
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, role_id, branch_id, status } = req.body;

  try {
    const [user] = await db.query('SELECT name, email FROM users WHERE id = ?', [id]);
    if (user.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await db.query(
      `UPDATE users 
       SET name = COALESCE(?, name),
           role_id = COALESCE(?, role_id),
           branch_id = ?,
           status = COALESCE(?, status)
       WHERE id = ?`,
      [name, role_id, branch_id || null, status, id]
    );

    await auditLog(req.user.id, 'UPDATE_USER', `Updated user: ${user[0].email} to role_id: ${role_id}, status: ${status}`, req);
    res.status(200).json({ message: 'User updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update user' });
  }
};

exports.deleteUser = async (req, res) => {
  const { id } = req.params;

  try {
    const [user] = await db.query('SELECT email FROM users WHERE id = ?', [id]);
    if (user.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Set status to Inactive (soft-delete for safety)
    await db.query("UPDATE users SET status = 'Inactive', refresh_token = NULL WHERE id = ?", [id]);

    await auditLog(req.user.id, 'DELETE_USER', `Deactivated user: ${user[0].email}`, req);
    res.status(200).json({ message: 'User deactivated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to deactivate user' });
  }
};

// Branch Management
exports.getBranches = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM branches ORDER BY name ASC');
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve branches' });
  }
};

exports.createBranch = async (req, res) => {
  const { name, branch_code, address } = req.body;
  if (!name || !branch_code || !address) {
    return res.status(400).json({ message: 'Name, branch code and address are required' });
  }

  try {
    const [exists] = await db.query('SELECT id FROM branches WHERE branch_code = ?', [branch_code]);
    if (exists.length > 0) {
      return res.status(400).json({ message: 'Branch code already exists' });
    }

    await db.query(
      'INSERT INTO branches (name, branch_code, address) VALUES (?, ?, ?)',
      [name, branch_code.toUpperCase(), address]
    );

    await auditLog(req.user.id, 'CREATE_BRANCH', `Created branch: ${branch_code}`, req);
    res.status(201).json({ message: 'Branch created successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create branch' });
  }
};

exports.updateBranch = async (req, res) => {
  const { id } = req.params;
  const { name, address } = req.body;

  try {
    await db.query(
      'UPDATE branches SET name = COALESCE(?, name), address = COALESCE(?, address) WHERE id = ?',
      [name, address, id]
    );

    await auditLog(req.user.id, 'UPDATE_BRANCH', `Updated branch id: ${id}`, req);
    res.status(200).json({ message: 'Branch updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update branch' });
  }
};

// Loan Types Management
exports.getLoanTypes = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM loan_types ORDER BY name ASC');
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve loan types' });
  }
};

exports.createLoanType = async (req, res) => {
  const { name, description, interest_rate, max_tenure_months, min_amount, max_amount } = req.body;
  
  if (!name || interest_rate === undefined || !max_tenure_months || min_amount === undefined || max_amount === undefined) {
    return res.status(400).json({ message: 'All loan type fields are required' });
  }

  try {
    const [exists] = await db.query('SELECT id FROM loan_types WHERE name = ?', [name]);
    if (exists.length > 0) {
      return res.status(400).json({ message: 'Loan type name already exists' });
    }

    await db.query(
      `INSERT INTO loan_types (name, description, interest_rate, max_tenure_months, min_amount, max_amount) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, description || null, interest_rate, max_tenure_months, min_amount, max_amount]
    );

    await auditLog(req.user.id, 'CREATE_LOAN_TYPE', `Created loan type: ${name}`, req);
    res.status(201).json({ message: 'Loan type created successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create loan type' });
  }
};

exports.updateLoanType = async (req, res) => {
  const { id } = req.params;
  const { name, description, interest_rate, max_tenure_months, min_amount, max_amount, active } = req.body;

  try {
    await db.query(
      `UPDATE loan_types 
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           interest_rate = COALESCE(?, interest_rate),
           max_tenure_months = COALESCE(?, max_tenure_months),
           min_amount = COALESCE(?, min_amount),
           max_amount = COALESCE(?, max_amount),
           active = COALESCE(?, active)
       WHERE id = ?`,
      [name, description, interest_rate, max_tenure_months, min_amount, max_amount, active, id]
    );

    await auditLog(req.user.id, 'UPDATE_LOAN_TYPE', `Updated loan type id: ${id}`, req);
    res.status(200).json({ message: 'Loan type updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update loan type' });
  }
};

// System Audit Logs
exports.getAuditLogs = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, u.name as user_name, u.email as user_email 
       FROM audit_logs a
       LEFT JOIN users u ON a.user_id = u.id
       ORDER BY a.created_at DESC LIMIT 200`
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve audit logs' });
  }
};

exports.getRoles = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, description FROM roles');
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to retrieve roles' });
  }
};
