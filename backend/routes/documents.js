const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', verifyToken, upload.single('document'), documentController.uploadDocument);
router.delete('/:id', verifyToken, documentController.deleteDocument);
router.get('/:id', verifyToken, documentController.serveDocument);

router.post('/:id/verify', verifyToken, authorizeRoles('Loan Officer', 'Manager', 'Admin'), documentController.verifyDocument);

module.exports = router;
