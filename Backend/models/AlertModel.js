const db = require("../db/db");

// Fetch all alerts
exports.getAllAlerts = async () => {
  const [alerts] = await db.query(`
    SELECT a.*, u.name AS sender_name
    FROM alerts a
    LEFT JOIN users u ON a.sender_id = u.id
    ORDER BY a.timestamp DESC
  `);
  return alerts;
};

// Create a new alert
exports.createAlert = async ({ type, description, severity, sender_role, sender_id }) => {
  const [result] = await db.query(
    `INSERT INTO alerts (type, description, severity, sender_role, sender_id)
     VALUES (?, ?, ?, ?, ?)`,
    [type || "system", description, severity || "medium", sender_role || "system", sender_id || null]
  );

  const [newAlert] = await db.query(
    "SELECT * FROM alerts WHERE alert_id = ?",
    [result.insertId]
  );

  return newAlert[0];
};
