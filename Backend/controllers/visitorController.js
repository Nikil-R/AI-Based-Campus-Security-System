const db = require('../db/db');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const emailService = require('../utils/emailService');

// 1. WhatsApp Webhook (DEPRECATED: Now using Web Registration)
exports.handleWhatsappWebhook = async (req, res) => {
    res.status(410).json({
        error: "WhatsApp registration is deprecated. Please use the web registration form.",
        url: "/visitor-registration"
    });
};

// 2. Get Visitor Requests (for Admin)
exports.getVisitorRequests = async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT id, visitor_name, whatsapp_id, id_type, id_number, email, purpose, last_updated FROM visitor_sessions WHERE current_step = 'COMPLETED' ORDER BY last_updated DESC"
        );
        res.json(rows);
    } catch (err) {
        console.error("❌ Error fetching visitor requests:", err);
        res.status(500).json({ error: err.message });
    }
};

// 3. Approve Visitor
exports.approveVisitor = async (req, res) => {
    const { sessionId } = req.body;

    try {
        // 1. Get session details
        const [sessionRows] = await db.query("SELECT * FROM visitor_sessions WHERE id = ?", [sessionId]);
        if (sessionRows.length === 0) return res.status(404).json({ error: "Session not found" });

        const session = sessionRows[0];
        const token = Math.random().toString(36).substring(2, 10).toUpperCase();

        // 2. Create User record
        const userId = `VIS-${Date.now()}`;
        await db.query(
            "INSERT INTO users (name, user_id, password_hash, role) VALUES (?, ?, ?, ?)",
            [session.visitor_name, userId, 'hashed_dummy_pass', 'visitor']
        );

        // 3. Store in visitor_qr_passes table
        const validUntil = new Date(Date.now() + 8 * 60 * 60 * 1000); // Valid for 8 hours
        const qrData = JSON.stringify({
            token: token,
            name: session.visitor_name,
            valid_until: validUntil.toISOString()
        });

        await db.query(
            `INSERT INTO visitor_qr_passes 
            (token, visitor_id, visitor_name, id_type, id_number, qr_data, valid_until) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [token, userId, session.visitor_name, session.id_type, session.id_number, qrData, validUntil]
        );

        // 3.5. Insert into main VISITORS table (for "Registered Visitors" list)
        // We use whatsapp_id (legacy) or a placeholder for phone number since session doesn't strictly have phone.
        // Assuming session.whatsapp_id might hold phone or we just leave it blank/email.
        // The table has phone_number, email, purpose, visit_time, status.
        await db.query(
            `INSERT INTO visitors (name, id_number, email, purpose, visit_time, status, id_type)
             VALUES (?, ?, ?, ?, NOW(), 'APPROVED', ?)`,
            [session.visitor_name, session.id_number, session.email, session.purpose, session.id_type]
        );

        // 4. Generate QR Code
        const qrFilename = `qr_${token}.png`;
        const qrPath = path.join(__dirname, '../public/qr', qrFilename);

        if (!fs.existsSync(path.dirname(qrPath))) fs.mkdirSync(path.dirname(qrPath), { recursive: true });
        await QRCode.toFile(qrPath, token);

        // 5. Send Notification (Email ONLY)
        if (session.email) {
            console.log(`📤 Sending QR to Email: ${session.email}`);
            try {
                await emailService.sendVisitorQREmail(session.email, session.visitor_name, qrPath, token);
            } catch (emailErr) {
                console.error("⚠️ Failed to send email notification:", emailErr);
            }
        } else {
            console.warn("⚠️ No email found for session, approval notification could not be sent.");
        }

        // 6. Cleanup session
        await db.query("DELETE FROM visitor_sessions WHERE id = ?", [sessionId]);

        res.json({ message: "Approved and Email Sent", token });

    } catch (err) {
        console.error("❌ Approval Error:", err);
        res.status(500).json({ error: err.message });
    }
};

// 4. Verify QR Code
exports.verifyVisitorQR = async (req, res) => {
    const { token, action } = req.body; // action: 'entry' or 'exit'

    if (!token) return res.status(400).json({ valid: false, message: "Token is required" });
    if (!action || !['entry', 'exit'].includes(action)) {
        return res.status(400).json({ valid: false, message: "Action must be 'entry' or 'exit'" });
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [passRows] = await connection.query(
            "SELECT * FROM visitor_qr_passes WHERE token = ? FOR UPDATE",
            [token]
        );

        if (passRows.length === 0) {
            await connection.rollback();
            return res.json({ valid: false, message: "Invalid Token" });
        }

        const pass = passRows[0];

        if (pass.status !== 'active') {
            await connection.rollback();
            return res.json({ valid: false, message: "Token Inactive" });
        }

        const validUntilDate = new Date(pass.valid_until);
        const currentDate = new Date();

        console.log("🔍 Verifying QR Expiry:");
        console.log("   - Valid Until (DB):", pass.valid_until);
        console.log("   - Valid Until (Obj):", validUntilDate.toString());
        console.log("   - Current Time:", currentDate.toString());
        console.log("   - Comparison:", validUntilDate.getTime(), "<", currentDate.getTime(), "?");

        if (validUntilDate.getTime() < currentDate.getTime()) {
            await connection.rollback();
            console.log("❌ QR Code Expired!");
            return res.json({ valid: false, message: "QR Code Expired" });
        }

        if (action === 'entry') {
            if (pass.current_status === 'IN') {
                await connection.rollback();
                return res.json({ valid: false, message: "Visitor Already Inside" });
            }

            await connection.query(
                "UPDATE visitor_qr_passes SET entry_time = NOW(), current_status = 'IN' WHERE token = ?",
                [token]
            );

            await connection.query(
                `INSERT INTO visitor_logs (visitor_id, entry_time, status, remarks) VALUES (?, NOW(), 'IN', 'Entry scan')`,
                [pass.visitor_id]
            );

            await connection.commit();
            return res.json({
                valid: true,
                message: "Access Granted - Entry",
                action: 'entry',
                visitor: { name: pass.visitor_name, status: 'IN' }
            });

        } else if (action === 'exit') {
            if (pass.current_status !== 'IN') {
                await connection.rollback();
                return res.json({ valid: false, message: "Visitor Not Inside" });
            }

            await connection.query(
                "UPDATE visitor_qr_passes SET exit_time = NOW(), current_status = 'OUT' WHERE token = ?",
                [token]
            );

            await connection.query(
                `UPDATE visitor_logs SET exit_time = NOW(), status = 'OUT', remarks = 'Exit scan' 
                 WHERE visitor_id = ? AND exit_time IS NULL ORDER BY entry_time DESC LIMIT 1`,
                [pass.visitor_id]
            );

            await connection.commit();
            return res.json({
                valid: true,
                message: "Access Granted - Exit",
                action: 'exit',
                visitor: { name: pass.visitor_name, status: 'OUT' }
            });
        }
    } catch (err) {
        console.error('❌ Verification Error:', err);
        if (connection) await connection.rollback();
        res.status(500).json({ valid: false, message: "Verification Error", error: err.message });
    } finally {
        if (connection) connection.release();
    }
};

// 5. Web Registration for Visitors
exports.registerVisitorWeb = async (req, res) => {
    const { name, idType, idNumber, email, purpose } = req.body;

    if (!name || !idType || !idNumber || !email || !purpose) {
        return res.status(400).json({ error: "All fields are required" });
    }

    try {
        const visitorId = `WEB-${Date.now()}`;
        await db.query(
            "INSERT INTO visitor_sessions (whatsapp_id, current_step, visitor_name, id_type, id_number, email, purpose) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [visitorId, 'COMPLETED', name, idType, idNumber, email, purpose]
        );

        res.json({ message: "Registration request submitted successfully" });
    } catch (err) {
        console.error("❌ Web Registration Error:", err);
        res.status(500).json({ error: "Failed to submit registration request" });
    }
};
// 6. Get Visitor Logs
exports.getVisitorLogs = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT v.log_id, v.visitor_id, p.visitor_name, p.id_type, p.id_number, 
                    v.entry_time, v.exit_time, v.status, v.remarks
             FROM visitor_logs v
             LEFT JOIN visitor_qr_passes p ON v.visitor_id = p.visitor_id
             ORDER BY v.entry_time DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error("❌ Error fetching visitor logs:", err);
        res.status(500).json({ error: "Failed to fetch logs" });
    }
};

// ✅ Get all registered visitors
exports.getAllVisitors = async (req, res) => {
    try {
        const [visitors] = await db.query('SELECT * FROM visitors ORDER BY created_at DESC');
        res.json(visitors);
    } catch (err) {
        console.error("❌ Error fetching visitors:", err);
        res.status(500).json({ error: "Failed to fetch visitors" });
    }
};

// ✅ Delete a visitor
exports.deleteVisitor = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM visitors WHERE id = ?', [id]);
        res.json({ message: "Visitor deleted successfully" });
    } catch (err) {
        console.error("❌ Error deleting visitor:", err);
        res.status(500).json({ error: "Failed to delete visitor" });
    }
};
