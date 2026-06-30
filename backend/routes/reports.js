const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/analytics', verifyToken, authorizeRoles('Admin', 'Manager'), reportController.getAnalytics);
router.get('/download-agreement/:loanId', verifyToken, reportController.downloadAgreement);
router.get('/export-loans', verifyToken, authorizeRoles('Admin', 'Manager'), reportController.exportLoansCSV);

module.exports = router;
