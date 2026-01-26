const express = require('express');
const router = express.Router();
const db = require('../db/db');

router.post('/panic', async (req, res) => {
  try {
    const { user_id, name, department, details, location } = req.body;

    if (!user_id || !name) {
      return res.status(400).json({
        success: false,
        message: 'Missing user details (user_id, name required).'
      });
    }

    const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const status = 'pending';
    const priority = 'Critical';

    // Insert into panic_alerts table with department
    const [result] = await db.query(
      `INSERT INTO panic_alerts (user_id, user_name, department, details, location, status, priority, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, name, department || 'Unknown', details || '', location || 'Unknown', status, priority, timestamp]
    );

    // Get the inserted panic alert
    const [rows] = await db.query('SELECT * FROM panic_alerts WHERE id = ?', [result.insertId]);
    const newPanicAlert = rows[0];

    // Emit to all admins via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('new-panic-alert', newPanicAlert);
      console.log('🚨 Panic alert emitted to admins');
    }

    console.log('🚨 Panic alert received from:', name, 'Dept:', department);

    res.status(200).json({
      success: true,
      message: 'Panic alert sent successfully',
      alertId: result.insertId
    });
  } catch (err) {
    console.error('❌ Error in /api/help/panic:', err);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// GET: Fetch all panic alerts (for admin dashboard)
router.get('/panic/all', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM panic_alerts ORDER BY timestamp DESC'
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error('❌ Error fetching panic alerts:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT: Mark panic alert as resolved
router.put('/panic/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    const { resolved_by, notes } = req.body;
    const resolved_at = new Date().toISOString().slice(0, 19).replace('T', ' ');

    await db.query(
      `UPDATE panic_alerts SET status = ?, resolved_at = ?, resolved_by = ?, notes = ? WHERE id = ?`,
      ['resolved', resolved_at, resolved_by || 'Admin', notes || '', id]
    );

    const [rows] = await db.query('SELECT * FROM panic_alerts WHERE id = ?', [id]);
    const updatedAlert = rows[0];

    // Emit update to all admins
    const io = req.app.get('io');
    if (io) {
      io.emit('panic-alert-resolved', updatedAlert);
    }

    res.status(200).json({
      success: true,
      message: 'Panic alert resolved',
      alert: updatedAlert
    });
  } catch (err) {
    console.error('❌ Error resolving panic alert:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// DELETE: Delete panic alert
router.delete('/panic/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await db.query('DELETE FROM panic_alerts WHERE id = ?', [id]);

    res.status(200).json({
      success: true,
      message: 'Panic alert deleted'
    });
  } catch (err) {
    console.error('❌ Error deleting panic alert:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;