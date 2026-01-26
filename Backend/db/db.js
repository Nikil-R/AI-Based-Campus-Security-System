// db/db.js
const mysql = require("mysql2/promise");
require("dotenv").config();
const bcrypt = require("bcrypt");

// Create MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "face_security_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Initialize tables
async function initializeTables() {
  try {
    const connection = await db.getConnection();
    console.log("✅ MySQL connected successfully");
    connection.release();

    // Users table
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        user_id VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        department VARCHAR(100),
        role ENUM('student','staff','visitor','admin','guard') DEFAULT 'student',
        face_embedding JSON DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Default admin (user_id = 001) if missing
    const [adminCheck] = await db.query("SELECT * FROM users WHERE user_id=?", ["001"]);
    if (adminCheck.length === 0) {
      const hashedPassword = await bcrypt.hash("admin", 10);
      await db.query(
        "INSERT INTO users (name, user_id, role, password_hash) VALUES (?, ?, ?, ?)",
        ["Admin User", "001", "admin", hashedPassword]
      );
      console.log("✅ Default admin created: user_id=001, password=admin");
    }

    // Alerts table (matches AdminAlerts.js)
    await db.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        status ENUM('Informational','Warning','Critical','Resolved') NOT NULL DEFAULT 'Informational',
        location VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        startTime DATETIME NOT NULL,
        expectedResolution DATETIME NULL,
        createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Visitors table
    await db.query(`
      CREATE TABLE IF NOT EXISTS visitors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        id_number VARCHAR(50) NOT NULL,
        phone_number VARCHAR(15) NOT NULL,
        id_type VARCHAR(50) NOT NULL,
        qr_code TEXT,
        qr_raw TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        exit_time TIMESTAMP NULL,
        checked_out TINYINT(1) DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Entry logs table
    await db.query(`
      CREATE TABLE IF NOT EXISTS entry_logs (
        log_id INT AUTO_INCREMENT PRIMARY KEY,
        person_name VARCHAR(100) DEFAULT 'Unknown',
        user_id INT NULL,
        entry_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('authorized','unauthorized','unrecognized','liveness_failed') NOT NULL,
        remarks TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Visitor logs table
    await db.query(`
      CREATE TABLE IF NOT EXISTS visitor_logs (
        log_id INT AUTO_INCREMENT PRIMARY KEY,
        visitor_id VARCHAR(50) NOT NULL,
        entry_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        exit_time TIMESTAMP NULL,
        status ENUM('IN','OUT') NOT NULL,
        remarks TEXT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Incidents table
    await db.query(`
      CREATE TABLE IF NOT EXISTS incidents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('pending','resolved') DEFAULT 'pending',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);


    // Visitor Sessions Table (for WhatsApp flow)
    await db.query(`
      CREATE TABLE IF NOT EXISTS visitor_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        whatsapp_id VARCHAR(50) NOT NULL UNIQUE,
        current_step VARCHAR(50) DEFAULT 'START',
        visitor_name VARCHAR(100),
        id_type VARCHAR(50),
        id_number VARCHAR(50),
        id_image_path VARCHAR(255),
        id_extracted_text TEXT,
        selfie_path VARCHAR(255),
        email VARCHAR(255),
        purpose TEXT,
        face_embedding JSON,
        visitor_id BIGINT NULL,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Visitor QR Passes Table (for QR verification)
    await db.query(`
      CREATE TABLE IF NOT EXISTS visitor_qr_passes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        token VARCHAR(50) NOT NULL UNIQUE,
        visitor_id VARCHAR(50) NOT NULL,
        visitor_name VARCHAR(100) NOT NULL,
        id_type VARCHAR(50),
        id_number VARCHAR(50),
        qr_data TEXT NOT NULL,
        valid_until DATETIME NOT NULL,
        status ENUM('active','used','expired') DEFAULT 'active',
        entry_time DATETIME NULL,
        exit_time DATETIME NULL,
        current_status ENUM('IN','OUT','NONE') DEFAULT 'NONE',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (visitor_id) REFERENCES users(user_id) ON DELETE CASCADE,
        INDEX idx_token (token)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log("✅ All tables initialized successfully");
  } catch (err) {
    console.error("❌ Error initializing DB:", err);
    process.exit(1);
  }
}

// Run initialization
initializeTables();

module.exports = db;
