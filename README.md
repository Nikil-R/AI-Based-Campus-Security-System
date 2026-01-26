# 🛡️ AI-Based Campus Security & Visitor Management System

[![Project Status](https://img.shields.io/badge/Status-Project_Ready-brightgreen.svg)](https://github.com/Nikil-R/AI-Based-Campus-Security-System)
[![Tech Stack](https://img.shields.io/badge/Stack-MERN_%2B_Python_AI-blue.svg)](#-tech-stack)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **A Next-Generation Security Solution** integrating AI-powered Face Recognition, Real-Time Monitoring, and Mobile Access Control to create a safer, smarter campus environment.

---

## 📖 Table of Contents
1. [🚀 Project Overview](#-project-overview)
2. [🏗️ System Architecture](#-system-architecture)
3. [✨ Key Features](#-key-features)
4. [🛠️ Tech Stack](#-tech-stack)
5. [📂 Project Structure](#-project-structure)
6. [⚙️ Installation & Setup](#-installation--setup)
7. [🚀 Deployment Guide](#-deployment-guide)
8. [📖 Usage Guide](#-usage-guide)
9. [🔮 Future Enhancements](#-future-enhancements)

---

## 🚀 Project Overview

This system modernizes campus security by replacing manual logs with automated, biometric, and digital solutions. It bridges the gap between traditional security and modern AI capabilities.

*   **Administrators**: Command center dashboard for real-time monitoring and analytics.
*   **Security Guards**: Digital verification of visitors via dynamic QR codes.
*   **Students/Staff**: Frictionless entry via 1:N face recognition with liveness detection.

---

## 🏗️ System Architecture

The project follows a distributed microservices-inspired architecture:

1.  **AI Recognition Module**: Local edge-computing node for camera processing and biometric matching.
2.  **Central Backend**: Node.js/Express API acting as the orchestrator for data and real-time events.
3.  **Web Dashboard**: React-based administrative interface with real-time socket updates.
4.  **Mobile App (Optional)**: Expo-based mobile experience for users and guards.

---

## ✨ Key Features

*   **🤖 AI Face Recognition**
    *   **Liveness Detection**: Prevents spoofing (photos/videos) using EAR (Eye Aspect Ratio) blink detection.
    *   **Multi-Angle Registration**: Captures 5 distinct facial angles for robust recognition.
*   **📊 Real-Time Monitoring**
    *   **Socket.IO Integration**: Instant dashboard updates when a person is recognized.
    *   **Automatic Logging**: Tracks entry/exit timestamps and authorization status.
*   **🔒 Secure Access**
    *   **QR Visitor Management**: Generates time-bound QR passes for approved visitors.
    *   **JWT Authentication**: Secure login for different user roles (Admin, Guard, Student, Staff).

---

## 🛠️ Tech Stack

| Component | Technologies |
| :--- | :--- |
| **Frontend** | React, Tailwind CSS, Socket.io-client, Framer Motion, Lucide-React |
| **Backend** | Node.js, Express, MySQL (Relational Data), Socket.IO |
| **AI Module** | Python, OpenCV, Dlib, face_recognition, MySQL Connector |
| **Database** | MySQL (Users & Embeddings), Local/Cloud Managed |

---

## 📂 Project Structure

```text
FINAL/
├── Ai_module/              # Python AI (Face Recognition & Liveness)
│   ├── models/             # Pre-trained Caffe & Dlib models
│   ├── recognition_main.py # Edge recognition script
│   └── register_student.py # Multi-angle face registration
├── Backend/                # Express API & Socket.io Server
│   ├── routes/             # REST Endpoints
│   ├── controllers/        # Business Logic
│   └── db/                 # MySQL Connection & Initialization
├── Frontend/               # React Dashboard
│   ├── src/config.js       # Centralized API Configuration
│   └── src/components/     # UI Components (Admin/User)
└── .gitignore              # Global project ignore rules
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
*   **Node.js** (v16+)
*   **Python** (v3.9+)
*   **MySQL Server**

### 2. Backend Setup
```bash
cd Backend
npm install
# Create .env with:
# DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET
npm start
```

### 3. Frontend Setup
```bash
cd Frontend
npm install
npm start
```

### 4. AI Module Setup
```bash
cd Ai_module
pip install -r requirements.txt
# Update .env with DB credentials and BACKEND_URL
python recognition_main.py
```

---

## 🚀 Deployment Guide

This project is prepared for a hybrid deployment (Web + Local Edge).

### **Phase 1: Cloud Database**
1. Create a MySQL instance on [Aiven](https://aiven.io/) or [Railway](https://railway.app/).
2. Run the initialization script (automatic on first backend run).

### **Phase 2: Backend (Render/Railway)**
1. Deploy the `Backend/` folder as a Web Service.
2. Set Environment Variables: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`.
3. Copy your live URL (e.g., `https://api.yourdomain.com`).

### **Phase 3: Frontend (Vercel/Netlify)**
1. Deploy the `Frontend/` folder.
2. Set Environment Variable: `REACT_APP_API_URL` = (Your Backend URL from Phase 2).

### **Phase 4: AI Module (On-Site PC)**
1. Keep this running on a local PC connected to the gate camera.
2. Update `.env` to point to your **Cloud Database** and **Cloud Backend URL**.

---

## 📖 Usage Guide

1.  **Registering**: Run `register_student.py` to add people to the system.
2.  **Monitoring**: Run `recognition_main.py`. The system will automatically detect and recognize faces.
3.  **Dashboarding**: Access the web dashboard to see real-time entry logs and manage users.

---

## 🔮 Future Enhancements
*   [ ] Cloud-based video processing (AWS Rekognition).
*   [ ] License Plate Recognition (LPR) for vehicles.
*   [ ] SMS/Whatsapp integration for visitor approval.

---
**Developed by Nikil** | Final Year Project
