const express = require('express');
const router = express.Router();
const loanController = require('../controllers/loanController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, loanController.getLoans);
router.get('/:id', verifyToken, loanController.getLoanById);
router.post('/', verifyToken, authorizeRoles('Customer'), loanController.createLoan);
router.put('/:id', verifyToken, authorizeRoles('Customer'), loanController.updateLoan);
router.post('/:id/submit', verifyToken, authorizeRoles('Customer'), loanController.submitLoan);
router.delete('/:id', verifyToken, authorizeRoles('Customer'), loanController.deleteLoan);

router.post('/:id/pay-emi/:installmentId', verifyToken, authorizeRoles('Customer'), loanController.payEMI);

module.exports = router;
