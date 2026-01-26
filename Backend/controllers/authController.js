// controllers/authController.js
const db = require('../db/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Register User
exports.registerUser = async (req, res) => {
  try {
    const { name, user_id, password, department, role } = req.body;

    if (!name || !user_id || !password) {
      return res.status(400).json({ error: 'Name, user_id, and password are required' });
    }

    // Check if user already exists
    const [existingUser] = await db.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
    if (existingUser.length > 0) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user into database
    await db.query(
      'INSERT INTO users (name, user_id, password_hash, department, role) VALUES (?, ?, ?, ?, ?)',
      [name, user_id, hashedPassword, department || 'Unknown', role || 'student']
    );

    res.status(201).json({ success: true, message: 'User registered successfully' });
  } catch (err) {
    console.error('❌ Register error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Login User
exports.loginUser = async (req, res) => {
  try {
    const { user_id, password } = req.body;

    if (!user_id || !password) {
      return res.status(400).json({ error: 'user_id and password are required' });
    }

    // Get user from database
    const [users] = await db.query(
      'SELECT id, name, user_id, password_hash, department, role FROM users WHERE user_id = ?',
      [user_id]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '24h' }
    );

    // Return user data with department ✅
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        user_id: user.user_id,
        department: user.department || 'Unknown', // ✅ INCLUDE DEPARTMENT
        role: user.role
      }
    });
  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};