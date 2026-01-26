// controllers/alertController.js
const db = require("../db/db");

// Public: GET /api/alerts
exports.getAlerts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, title, status, location, description,
             DATE_FORMAT(startTime, '%Y-%m-%dT%H:%i') AS startTime,
             IFNULL(DATE_FORMAT(expectedResolution, '%Y-%m-%dT%H:%i'), NULL) AS expectedResolution,
             createdAt, updatedAt
      FROM alerts
      ORDER BY GREATEST(COALESCE(startTime, createdAt), createdAt) DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching public alerts:", err);
    res.status(500).json({ message: "Server error fetching alerts" });
  }
};

// Admin: GET /api/alerts/admin  (keeps the same output shape; can be extended for admin-only metadata)
exports.getAdminAlerts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, title, status, location, description,
             DATE_FORMAT(startTime, '%Y-%m-%dT%H:%i') AS startTime,
             IFNULL(DATE_FORMAT(expectedResolution, '%Y-%m-%dT%H:%i'), NULL) AS expectedResolution,
             createdAt, updatedAt
      FROM alerts
      ORDER BY GREATEST(COALESCE(startTime, createdAt), createdAt) DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching admin alerts:", err);
    res.status(500).json({ message: "Server error fetching alerts (admin)" });
  }
};

// Admin: POST /api/alerts/admin
exports.createAlert = async (req, res) => {
  try {
    const { title, status, location, description, startTime, expectedResolution } = req.body;

    if (!title || !location || !description || !startTime) {
      return res.status(400).json({ message: "Missing required fields (title, location, description, startTime)" });
    }

    const insertQuery = `
      INSERT INTO alerts (title, status, location, description, startTime, expectedResolution)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const params = [title, status || "Informational", location, description, startTime, expectedResolution || null];
    const [result] = await db.query(insertQuery, params);

    const [newRow] = await db.query("SELECT * FROM alerts WHERE id = ?", [result.insertId]);
    res.status(201).json(newRow[0]);
  } catch (err) {
    console.error("❌ Error creating alert:", err);
    res.status(500).json({ message: "Server error creating alert" });
  }
};

// Admin: PUT /api/alerts/admin/:id
exports.updateAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, status, location, description, startTime, expectedResolution } = req.body;

    await db.query(
      `UPDATE alerts
       SET title=?, status=?, location=?, description=?, startTime=?, expectedResolution=?, updatedAt=NOW()
       WHERE id=?`,
      [title, status, location, description, startTime, expectedResolution || null, id]
    );

    const [updated] = await db.query("SELECT * FROM alerts WHERE id=?", [id]);
    res.json(updated[0]);
  } catch (err) {
    console.error("❌ Error updating alert:", err);
    res.status(500).json({ message: "Server error updating alert" });
  }
};

// Admin: DELETE /api/alerts/admin/:id
exports.deleteAlert = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM alerts WHERE id=?", [id]);
    res.json({ message: "Alert deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting alert:", err);
    res.status(500).json({ message: "Server error deleting alert" });
  }
};
