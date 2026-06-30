const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { auditLog, activityLog } = require('../utils/logger');

// Generate access and refresh tokens
const generateTokens = (user) => {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role_name,
    branch_id: user.branch_id
  };

  const accessToken = jwt.sign(
    payload,
    process.env.JWT_ACCESS_SECRET || 'ewlos_super_secret_access_key_12345_67890',
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET || 'ewlos_super_secret_refresh_key_09876_54321',
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );

  return { accessToken, refreshToken };
};

exports.register = async (req, res) => {
  const { name, email, password, phone, address, panNumber, aadhaarNumber, dateOfBirth, employmentStatus, monthlyIncome, monthlyExpenses } = req.body;

  if (!name || !email || !password || !phone || !address || !panNumber || !aadhaarNumber || !dateOfBirth || !employmentStatus || monthlyIncome === undefined || monthlyExpenses === undefined) {
    return res.status(400).json({ message: 'All registration fields are required' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Check if email already exists
    const [existingUser] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Get Customer Role ID
    const [roles] = await conn.query("SELECT id FROM roles WHERE name = 'Customer'");
    if (roles.length === 0) {
      await conn.rollback();
      return res.status(500).json({ message: 'Default Customer role not found' });
    }
    const roleId = roles[0].id;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [userResult] = await conn.query(
      `INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
       VALUES (?, ?, ?, ?, NULL, 'Active')`,
      [name, email, hashedPassword, roleId]
    );
    const userId = userResult.insertId;

    // Insert Customer profile details
    await conn.query(
      `INSERT INTO customers (user_id, phone, address, pan_number, aadhaar_number, date_of_birth, employment_status, monthly_income, monthly_expenses)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, phone, address, panNumber.toUpperCase(), aadhaarNumber, dateOfBirth, employmentStatus, monthlyIncome, monthlyExpenses]
    );

    await conn.commit();
    
    // Log audit and activity
    await auditLog(userId, 'REGISTER', 'User registered as customer', req);
    await activityLog(userId, 'Created account portal', 'USER', userId);

    res.status(201).json({ message: 'Registration successful! Please login.' });
  } catch (err) {
    await conn.rollback();
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Registration failed due to server error' });
  } finally {
    conn.release();
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    // Find user and join role name
    const [users] = await db.query(
      `SELECT u.*, r.name as role_name 
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    if (user.status !== 'Active') {
      return res.status(403).json({ message: `Account is ${user.status.toLowerCase()}. Contact administrator.` });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      await auditLog(user.id, 'LOGIN_FAILED', 'Invalid password login attempt', req);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Save refresh token to user record
    await db.query('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, user.id]);

    await auditLog(user.id, 'LOGIN_SUCCESS', 'User logged in successfully', req);

    res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role_name,
        branch_id: user.branch_id
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login failed due to server error' });
  }
};

exports.logout = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token is required' });
  }

  try {
    // Clear refresh token in database
    await db.query('UPDATE users SET refresh_token = NULL WHERE refresh_token = ?', [refreshToken]);
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ message: 'Logout failed due to server error' });
  }
};

exports.refresh = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token is required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'ewlos_super_secret_refresh_key_09876_54321');

    // Retrieve user and ensure token matches
    const [users] = await db.query(
      `SELECT u.*, r.name as role_name 
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ? AND u.refresh_token = ?`,
      [decoded.id, refreshToken]
    );

    if (users.length === 0) {
      return res.status(403).json({ message: 'Invalid refresh token' });
    }

    const user = users[0];
    if (user.status !== 'Active') {
      return res.status(403).json({ message: 'User account is not active' });
    }

    const tokens = generateTokens(user);

    // Update refresh token
    await db.query('UPDATE users SET refresh_token = ? WHERE id = ?', [tokens.refreshToken, user.id]);

    res.status(200).json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (err) {
    console.error('Refresh token error:', err);
    return res.status(403).json({ message: 'Invalid or expired refresh token' });
  }
};

exports.getProfile = async (req, res) => {
  const userId = req.user.id;

  try {
    if (req.user.role === 'Customer') {
      const [rows] = await db.query(
        `SELECT u.id, u.name, u.email, u.status, r.name as role,
                c.phone, c.address, c.pan_number, c.aadhaar_number, c.date_of_birth, c.employment_status, c.monthly_income, c.monthly_expenses
         FROM users u
         JOIN roles r ON u.role_id = r.id
         JOIN customers c ON u.id = c.user_id
         WHERE u.id = ?`,
        [userId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Profile not found' });
      }
      return res.status(200).json(rows[0]);
    } else {
      const [rows] = await db.query(
        `SELECT u.id, u.name, u.email, u.status, r.name as role, b.name as branch_name, b.branch_code
         FROM users u
         JOIN roles r ON u.role_id = r.id
         LEFT JOIN branches b ON u.branch_id = b.id
         WHERE u.id = ?`,
        [userId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Profile not found' });
      }
      return res.status(200).json(rows[0]);
    }
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Failed to retrieve profile details' });
  }
};

exports.updateProfile = async (req, res) => {
  const userId = req.user.id;
  const { name, phone, address, monthlyIncome, monthlyExpenses } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Update main user details
    if (name) {
      await conn.query('UPDATE users SET name = ? WHERE id = ?', [name, userId]);
    }

    if (req.user.role === 'Customer') {
      // Update customer table fields
      await conn.query(
        `UPDATE customers 
         SET phone = COALESCE(?, phone), 
             address = COALESCE(?, address), 
             monthly_income = COALESCE(?, monthly_income), 
             monthly_expenses = COALESCE(?, monthly_expenses)
         WHERE user_id = ?`,
        [phone, address, monthlyIncome, monthlyExpenses, userId]
      );
    }

    await conn.commit();
    await auditLog(userId, 'PROFILE_UPDATE', 'User updated profile details', req);

    res.status(200).json({ message: 'Profile updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Failed to update profile' });
  } finally {
    conn.release();
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      // Don't leak exists for security, return mock response
      return res.status(200).json({ message: 'If the email exists, a reset link will be sent' });
    }

    // In a real system, we generate a reset token. Here we write to audit log and return code.
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    await auditLog(users[0].id, 'FORGOT_PASSWORD_REQUEST', `Reset code requested. Code: ${resetCode}`, req);
    
    res.status(200).json({
      message: 'Password reset code generated and sent successfully (Mock)',
      resetCode // Return code directly for mockup ease of testing
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Request failed' });
  }
};

exports.resetPassword = async (req, res) => {
  const { email, resetCode, newPassword } = req.body;

  if (!email || !resetCode || !newPassword) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const userId = users[0].id;

    // Check last audit log for password reset request code
    const [logs] = await db.query(
      `SELECT details FROM audit_logs 
       WHERE user_id = ? AND action = 'FORGOT_PASSWORD_REQUEST' 
       ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );

    if (logs.length === 0 || !logs[0].details.includes(resetCode)) {
      return res.status(400).json({ message: 'Invalid reset code' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = ?, refresh_token = NULL WHERE id = ?', [hashed, userId]);
    
    await auditLog(userId, 'PASSWORD_RESET_SUCCESS', 'User successfully reset password', req);

    res.status(200).json({ message: 'Password has been reset successfully' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Password reset failed' });
  }
};
