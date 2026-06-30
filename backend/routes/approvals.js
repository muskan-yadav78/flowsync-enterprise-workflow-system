const express = require('express');
const router = express.Router();
const approvalController = require('../controllers/approvalController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.post('/', verifyToken, authorizeRoles('Loan Officer', 'Manager', 'Admin'), approvalController.processApproval);

module.exports = router;
