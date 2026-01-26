// index.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const http = require("http");
const { Server } = require("socket.io");
const db = require('./db/db');
const fetch = require("node-fetch"); // <-- Add this (install with npm i node-fetch)
// ----- Routes -----
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/users');
const logRoutes = require('./routes/logs');
const incidentsRoutes = require('./routes/incidents');
const registerRoutes = require('./routes/register');
const alertsRoutes = require('./routes/alerts');
const helpRoutes = require('./routes/help');
const profileRoutes = require('./routes/profile');
const visitorRoutes = require('./routes/visitorRoutes');
const visitorController = require('./controllers/visitorController');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public')); // Serve uploads and QR codes

// Attach Socket.IO
const io = new Server(server, { cors: { origin: "*" } });
app.set("io", io);

// ----- EXISTING ROUTES -----
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/incidents', incidentsRoutes);
app.use('/api/register', registerRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/help', helpRoutes);
app.use('/api/visitor', visitorRoutes);

// ✅ NEW: BRIDGE FOR AI MODULE TO EMIT SOCKET EVENTS
app.post("/api/socket/user-added", (req, res) => {
  const io = req.app.get("io");
  const userData = req.body;
  if (io) {
    io.emit("new-user-registered", userData);
    console.log("📡 Socket event emitted (user-added):", userData.name);
    res.json({ success: true });
  } else {
    res.status(500).json({ error: "Socket not initialized" });
  }
});

// ✅ NEW: PROXY CAMERA STREAM ROUTE (fixes DroidCam CORS)
app.post('/api/whatsapp/webhook', visitorController.handleWhatsappWebhook); // Alias for user convenience
app.post('/api/visitor/register-web', visitorController.registerVisitorWeb); // Alias for web registration convenience
app.get("/camera/:id", async (req, res) => {
  const { id } = req.params;
  try {
    // Right now, only camera 1 exists (DroidCam)
    if (id === "1") {
      const cameraStream = await fetch("http://192.168.31.32:4747/video"); // your DroidCam IP
      if (!cameraStream.ok) throw new Error("Failed to fetch DroidCam stream");
      res.set("Content-Type", "multipart/x-mixed-replace; boundary=--myboundary");
      cameraStream.body.pipe(res);
    } else {
      res.status(404).send("Camera not configured");
    }
  } catch (err) {
    console.error("❌ Camera proxy error:", err.message);
    res.status(500).send("Camera stream unavailable");
  }
});

// Health Check
app.get('/', (req, res) => res.send('🟢 Campus Security Backend Running'));

// 404
app.use((req, res) => res.status(404).json({ error: '❌ API endpoint not found' }));

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Global Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ----- SOCKET.IO -----
io.on("connection", (socket) => {
  console.log("🟢 Client connected:", socket.id);

  // ✅ PANIC ALERT
  socket.on('new-panic-alert', async (alert) => {
    try {
      const { user_id, user_name, department, details, location } = alert;
      if (!user_id || !user_name) {
        console.log('❌ Missing user_id or user_name');
        return;
      }

      const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const status = 'pending';
      const priority = 'Critical';

      const [result] = await db.query(
        `INSERT INTO panic_alerts (user_id, user_name, department, details, location, status, priority, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [user_id, user_name, department || 'Unknown', details || '', location || 'Unknown', status, priority, timestamp]
      );

      const [rows] = await db.query('SELECT * FROM panic_alerts WHERE id = ?', [result.insertId]);
      const newPanicAlert = rows[0];

      io.emit('new-panic-alert', newPanicAlert);
      console.log('🚨 Panic alert broadcasted:', user_name, 'Dept:', department);
    } catch (err) {
      console.error('❌ Socket panic alert error:', err);
    }
  });

  // ✅ ADMIN ALERT
  socket.on("admin-send-alert", async (alert) => {
    try {
      const title = alert.title || "System Alert";
      const description = alert.description || "Admin sent an alert";
      const location = alert.location || "All Areas";
      const status = alert.status || "Informational";
      const startTime = new Date().toISOString().slice(0, 19).replace('T', ' ');

      const [result] = await db.query(
        `INSERT INTO alerts (title, status, location, description, startTime)
         VALUES (?, ?, ?, ?, ?)`,
        [title, status, location, description, startTime]
      );

      const [newAlertRows] = await db.query("SELECT * FROM alerts WHERE id = ?", [result.insertId]);
      const newAlert = newAlertRows[0];

      io.emit("new-admin-alert", {
        ...newAlert,
        startTime: newAlert.startTime ? formatToDatetimeLocal(newAlert.startTime) : null
      });

      console.log("✅ Admin alert broadcasted:", newAlert.id);
    } catch (err) {
      console.error("❌ Admin alert socket error:", err);
    }
  });

  socket.on("disconnect", () => console.log("⚡ Client disconnected:", socket.id));
});

// Helper: convert MySQL DATETIME → HTML5 datetime-local
function formatToDatetimeLocal(mysqlDatetime) {
  if (!mysqlDatetime) return null;
  const d = new Date(mysqlDatetime);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server running on 0.0.0.0:${PORT}`));
