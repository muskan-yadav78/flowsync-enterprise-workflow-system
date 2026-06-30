const db = require('../config/db');

/**
 * Log a security or administrative action to the audit_logs table
 */
async function auditLog(userId, action, details, req = null) {
  try {
    let ipAddress = null;
    let userAgent = null;

    if (req) {
      ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      userAgent = req.headers['user-agent'];
    }

    await db.query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, action, ipAddress, userAgent, typeof details === 'object' ? JSON.stringify(details) : details]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

/**
 * Log a user action (e.g. loan submission) to the activity_logs table
 */
async function activityLog(userId, description, entityType, entityId = null) {
  try {
    await db.query(
      `INSERT INTO activity_logs (user_id, description, entity_type, entity_id)
       VALUES (?, ?, ?, ?)`,
      [userId, description, entityType, entityId]
    );
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}

/**
 * Add notification for in-app alert or log for email
 */
async function createNotification(userId, title, message, type = 'In-App') {
  try {
    await db.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read)
       VALUES (?, ?, ?, ?, 0)`,
      [userId, title, message, type]
    );
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

module.exports = {
  auditLog,
  activityLog,
  createNotification
};
