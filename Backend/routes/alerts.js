// routes/alerts.js
const express = require("express");
const router = express.Router();
const alertController = require("../controllers/alertController");

// Public alerts
router.get("/", alertController.getAlerts);

// Admin CRUD
router.get("/admin", alertController.getAdminAlerts);
router.post("/admin", alertController.createAlert);
router.put("/admin/:id", alertController.updateAlert);
router.delete("/admin/:id", alertController.deleteAlert);

module.exports = router;
