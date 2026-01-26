import API_BASE_URL from '../../config';
import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Camera,
  FileSearch,
  Users,
  AlertTriangle,
  Bell,
  Settings,
  HelpCircle,
  Activity,
  CheckCircle,
  Clock,
  Shield,
  TrendingUp,
  Eye
} from "lucide-react";
import { Link } from "react-router-dom";
import axios from "axios";
import "../css/Home.css";

const Home = () => {
  const [reportDesc, setReportDesc] = useState("");
  const [reportTitle, setReportTitle] = useState("");
  const [message, setMessage] = useState("");
  const [incidents, setIncidents] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [statistics, setStatistics] = useState({
    totalEntries: 0,
    myIncidents: 0,
    pendingIncidents: 0,
    lastEntry: null,
  });
  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userName, setUserName] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user?.role) setUserRole(user.role);
    if (user?.user_id || user?.id) setUserId(user.user_id || user.id);
    if (user?.name) setUserName(user.name);
  }, []);

  const fetchAllData = useCallback(async () => {
    if (!token || !userId) return;

    try {
      // Fetch my incidents
      const incidentsRes = await axios.get(`${API_BASE_URL}/api/incidents/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIncidents(incidentsRes.data);

      // Calculate incident statistics
      const pending = incidentsRes.data.filter(inc => inc.status !== 'resolved').length;
      setStatistics(prev => ({
        ...prev,
        myIncidents: incidentsRes.data.length,
        pendingIncidents: pending,
      }));

      // Fetch my entry logs
      const logsRes = await axios.get(`${API_BASE_URL}/api/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Filter and normalize entries
      const myEntries = logsRes.data
        .filter(log => log.person_name === userName || log.user_id === userId)
        .map(log => ({ ...log, status: log.status?.toLowerCase() }));

      setRecentEntries(myEntries.slice(0, 5));
      setStatistics(prev => ({
        ...prev,
        totalEntries: myEntries.length,
        lastEntry: myEntries.length > 0 ? myEntries[0].entry_time : null,
      }));

    } catch (err) {
      console.error(err);
    }
  }, [token, userId, userName]);

  useEffect(() => {
    if (userId) {
      fetchAllData();
      // Auto-refresh every 60 seconds
      const interval = setInterval(fetchAllData, 60000);
      return () => clearInterval(interval);
    }
  }, [userId, fetchAllData]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportTitle.trim() || !reportDesc.trim()) {
      return setMessage("❌ Please fill in both title and description");
    }

    try {
      await axios.post(
        `${API_BASE_URL}/api/incidents`,
        { title: reportTitle, description: reportDesc },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage("✅ Report submitted successfully");
      setReportTitle("");
      setReportDesc("");
      fetchAllData();
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to submit report");
    }
  };

  const shortcuts = [
    { icon: <FileSearch size={28} />, title: "My Incidents", path: "/user/incidents", color: "orange" },
    { icon: <Bell size={28} />, title: "Alerts", path: "/user/alerts", color: "yellow" },
    { icon: <Users size={28} />, title: "Profile", path: "/user/profile", color: "green" },
    { icon: <Settings size={28} />, title: "Settings", path: "/user/settings", color: "gray" },
    { icon: <HelpCircle size={28} />, title: "Help", path: "/user/help", color: "red" },
  ];

  return (
    <div className="user-home-container">
      {/* Welcome Header */}
      <motion.div className="user-home-header">
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="header-icon"
        >
          <Brain size={32} />
        </motion.div>
        <div className="header-text">
          <motion.h1
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 3 }}
          >
            Welcome back, {userName || 'User'}!
          </motion.h1>
          <p className="header-subtitle">Your Campus Security Dashboard</p>
        </div>
      </motion.div>

      {/* Statistics Cards */}
      <div className="user-stats-grid">
        <div className="user-stat-card stat-entries">
          <div className="stat-icon-wrapper">
            <Activity size={28} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.totalEntries}</div>
            <div className="stat-label">My Entries</div>
          </div>
        </div>

        <div className="user-stat-card stat-incidents">
          <div className="stat-icon-wrapper">
            <FileSearch size={28} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.myIncidents}</div>
            <div className="stat-label">Reported Incidents</div>
          </div>
        </div>

        <div className="user-stat-card stat-pending">
          <div className="stat-icon-wrapper">
            <AlertTriangle size={28} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.pendingIncidents}</div>
            <div className="stat-label">Pending Issues</div>
          </div>
        </div>

        <div className="user-stat-card stat-last-entry">
          <div className="stat-icon-wrapper">
            <Clock size={28} />
          </div>
          <div className="stat-info">
            <div className="stat-value">
              {statistics.lastEntry
                ? new Date(statistics.lastEntry).toLocaleDateString()
                : 'N/A'}
            </div>
            <div className="stat-label">Last Entry</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="shortcuts-section">
        <h2>
          <TrendingUp size={24} />
          Quick Actions
        </h2>
        <div className="user-shortcut-grid">
          {shortcuts.map((card, i) => (
            <Link key={i} to={card.path} className={`user-shortcut-card shortcut-${card.color}`}>
              <div className="shortcut-icon">{card.icon}</div>
              <div className="shortcut-title">{card.title}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="user-content-grid">
        {/* Report an Issue */}
        <div className="user-content-card">
          <h2>
            <AlertTriangle size={24} />
            Report an Issue
          </h2>

          <form onSubmit={handleReportSubmit} className="report-form">
            <input
              type="text"
              placeholder="Issue Title"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="report-input"
              required
            />
            <textarea
              placeholder="Describe your issue in detail..."
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              className="report-textarea"
              rows={4}
              required
            />
            <button type="submit" className="report-submit-btn">
              Submit Report
            </button>
          </form>

          {message && (
            <div className={`report-message ${message.includes('✅') ? 'success' : 'error'}`}>
              {message}
            </div>
          )}
        </div>

        {/* Recent Entries */}
        <div className="user-content-card">
          <h2>
            <Activity size={24} />
            My Recent Entries
          </h2>

          {recentEntries.length > 0 ? (
            <div className="entries-list">
              {recentEntries.map((entry, index) => (
                <div key={index} className="entry-item">
                  <div className="entry-header">
                    <span className="entry-status">
                      {entry.status === "authorized" ? (
                        <CheckCircle size={18} className="status-icon-success" />
                      ) : (
                        <AlertTriangle size={18} className="status-icon-error" />
                      )}
                    </span>
                    <span className="entry-status-text">
                      {entry.status === "authorized"
                        ? "Access Granted"
                        : "Access Denied"}
                    </span>
                  </div>
                  <div className="entry-time">
                    {new Date(entry.entry_time).toLocaleString()}
                  </div>
                  <div className="entry-location">
                    Location: {entry.location || "Main Gate"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No recent entries found.</p>
          )}
        </div>
      </div>

      {/* My Incidents Section */}
      {incidents.length > 0 && (
        <div className="user-content-card full-width">
          <h2>
            <FileSearch size={24} />
            My Incidents
          </h2>
          <div className="incidents-grid">
            {incidents.slice(0, 4).map((inc) => (
              <div key={inc.id} className="incident-card">
                <div className="incident-title">{inc.title || "Incident Report"}</div>
                <div className="incident-description">{inc.description}</div>
                <div className="incident-footer">
                  <span className={`incident-status status-${inc.status}`}>
                    {inc.status || "pending"}
                  </span>
                  <span className="incident-date">
                    {new Date(inc.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {incidents.length > 4 && (
            <Link to="/user/incidents" className="view-all-link">
              View All {incidents.length} Incidents →
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default Home;



