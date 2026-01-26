const express = require('express');
const router = express.Router();
const visitorController = require('../controllers/visitorController');

// Deprecated: Moving to Web Registration + Email
router.post('/whatsapp-webhook', visitorController.handleWhatsappWebhook);
router.get('/requests', visitorController.getVisitorRequests);
router.post('/approve', visitorController.approveVisitor);
router.post('/verify-qr', visitorController.verifyVisitorQR);
router.post('/register-web', visitorController.registerVisitorWeb);
router.get('/logs', visitorController.getVisitorLogs);
router.get('/', visitorController.getAllVisitors);
router.delete('/:id', visitorController.deleteVisitor);

module.exports = router;
