const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

// Users Management - Admin Only
router.get('/users', verifyToken, authorizeRoles('Admin'), adminController.getUsers);
router.post('/users', verifyToken, authorizeRoles('Admin'), adminController.createUser);
router.put('/users/:id', verifyToken, authorizeRoles('Admin'), adminController.updateUser);
router.delete('/users/:id', verifyToken, authorizeRoles('Admin'), adminController.deleteUser);
router.get('/roles', verifyToken, authorizeRoles('Admin'), adminController.getRoles);

// Branch Management - Read: Verified, Write: Admin
router.get('/branches', adminController.getBranches);
router.post('/branches', verifyToken, authorizeRoles('Admin'), adminController.createBranch);
router.put('/branches/:id', verifyToken, authorizeRoles('Admin'), adminController.updateBranch);

// Loan Types Management - Read: Verified, Write: Admin
router.get('/loan-types', adminController.getLoanTypes);
router.post('/loan-types', verifyToken, authorizeRoles('Admin'), adminController.createLoanType);
router.put('/loan-types/:id', verifyToken, authorizeRoles('Admin'), adminController.updateLoanType);

// Audit Logs - Admin Only
router.get('/audit-logs', verifyToken, authorizeRoles('Admin'), adminController.getAuditLogs);

module.exports = router;
