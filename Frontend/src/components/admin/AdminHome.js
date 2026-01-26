import API_BASE_URL from '../../config';
import React, { useState, useEffect } from "react";
import io from "socket.io-client";
import "../css/AdminHome.css";
import { motion } from "framer-motion";
import {
  Brain,
  FileSearch,
  Users,
  Shield,
  BarChart3,
  AlertTriangle,
  LayoutDashboard,
  Video,
  UserPlus,
  Bell,
  TrendingUp,
  Activity,
  CheckCircle,
  XCircle,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";

const socket = io(`${API_BASE_URL}`);

const AdminHome = () => {
  const shortcuts = [
    { icon: <LayoutDashboard size={28} />, title: "Dashboard", path: "/admin/dashboard" },
    { icon: <Video size={28} />, title: "Live Feed", path: "/admin/live-feed" },
    { icon: <Users size={28} />, title: "Manage Users", path: "/admin/manage-users" },
    { icon: <UserPlus size={28} />, title: "Add Person", path: "/admin/add-person" },
    { icon: <UserCheck size={28} />, title: "Visitor Requests", path: "/admin/visitor-requests" },
    { icon: <FileSearch size={28} />, title: "Incidents", path: "/admin/incidents" },
    { icon: <Bell size={28} />, title: "Alerts", path: "/admin/alerts" },
  ];

  const [reports, setReports] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [panicAlerts, setPanicAlerts] = useState([]);
  const [statistics, setStatistics] = useState({
    totalUsers: 0,
    totalEntries: 0,
    authorizedToday: 0,
    failedToday: 0,
    activeAlerts: 0,
    pendingIncidents: 0,
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAllData();
    fetchPanicAlerts();
    const interval = setInterval(fetchAllData, 60000);
    const panicInterval = setInterval(fetchPanicAlerts, 30000);

    // ✅ Listen for new panic alerts in real-time
    socket.on("new-panic-alert", (panicAlert) => {
      console.log("🚨 Panic alert received:", panicAlert);
      setPanicAlerts((prev) => [panicAlert, ...prev]);
      toast.error(`🚨 PANIC ALERT from ${panicAlert.user_name}!`, { autoClose: 8000 });
      playAlertSound();
    });

    // ✅ Listen for resolved panic alerts
    socket.on("panic-alert-resolved", (resolvedAlert) => {
      console.log("✅ Panic alert resolved:", resolvedAlert);
      setPanicAlerts((prev) => prev.filter((a) => a.id !== resolvedAlert.id));
    });

    return () => {
      clearInterval(interval);
      clearInterval(panicInterval);
      socket.off("new-panic-alert");
      socket.off("panic-alert-resolved");
    };
  }, []);

  const playAlertSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (err) {
      console.log("Audio context not available");
    }
  };

  const fetchAllData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("❌ You are not logged in");
      return;
    }

    setLoading(true);
    try {
      const incidentsRes = await fetch(`${API_BASE_URL}/api/incidents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const incidentsData = await incidentsRes.json();
      if (incidentsRes.ok) setReports(incidentsData);

      const logsRes = await fetch(`${API_BASE_URL}/api/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const logsData = await logsRes.json();
      if (logsRes.ok) {
        setRecentEntries(logsData.slice(0, 10));

        const today = new Date().toDateString();
        const todayEntries = logsData.filter(
          (log) => new Date(log.entry_time).toDateString() === today
        );

        setStatistics((prev) => ({
          ...prev,
          totalEntries: logsData.length,
          authorizedToday: todayEntries.filter(
            (log) => (log.status || "").toUpperCase() === "AUTHORIZED"
          ).length,
          failedToday: todayEntries.filter(
            (log) => (log.status || "").toUpperCase() === "LIVENESS_FAILED"
          ).length,
          pendingIncidents: incidentsData.filter(
            (r) => r.status !== "resolved"
          ).length,
        }));
      }

      const usersRes = await fetch(`${API_BASE_URL}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const usersData = await usersRes.json();
      if (usersRes.ok) {
        const validUsers = usersData.filter(u => u.role !== 'visitor');
        setStatistics((prev) => ({ ...prev, totalUsers: validUsers.length }));
      }

      setMessage("");
    } catch (err) {
      console.error(err);
      setMessage(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchPanicAlerts = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/help/panic/all`);
      if (res.data) {
        // Show only pending panic alerts
        const pendingAlerts = res.data.filter((alert) => alert.status === "pending");
        setPanicAlerts(pendingAlerts);
      }
    } catch (err) {
      console.error("Error fetching panic alerts:", err);
    }
  };

  const sanitizeStatusForClass = (raw) => {
    if (!raw) return "unknown";
    return String(raw).toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "") || "unknown";
  };

  const renderStatusIcon = (entry) => {
    const status = (entry.status || "").toString().toUpperCase();
    const hasName = !!entry.person_name && entry.person_name !== "Unknown";

    if (status === "AUTHORIZED") return { icon: "✅", label: "Authorized" };
    if (status === "LIVENESS_FAILED") return { icon: "❌", label: "Liveness Failed" };
    if (["UNAUTHORIZED", "UNKNOWN", "NOT_FOUND", "ACCESS_DENIED"].includes(status)) {
      return { icon: "🚫", label: "Unauthorized / Unknown" };
    }
    if (!hasName) return { icon: "🚫", label: "Unknown person" };
    return { icon: "🚫", label: status || "Unknown status" };
  };

  const handleResolvePanic = async (panicId) => {
    try {
      await axios.put(
        `${API_BASE_URL}/api/help/panic/${panicId}/resolve`,
        { resolved_by: "Admin Dashboard" }
      );
      setPanicAlerts((prev) => prev.filter((alert) => alert.id !== panicId));
      toast.success("✅ Panic alert resolved!");
    } catch (err) {
      console.error(err);
      toast.error("❌ Failed to resolve panic alert");
    }
  };

  return (
    <div className="admin-home-container">
      <motion.div className="admin-home-header">
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="header-icon"
        >
          <Brain size={32} />
        </motion.div>
        <motion.h1
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ repeat: Infinity, duration: 3 }}
        >
          Admin Dashboard
        </motion.h1>
      </motion.div>

      <div className="stats-grid">
        <div className="stat-card stat-users">
          <div className="stat-icon-wrapper">
            <Users size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.totalUsers}</div>
            <div className="stat-label">Total Users</div>
          </div>
        </div>

        <div className="stat-card stat-entries">
          <div className="stat-icon-wrapper">
            <Activity size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.totalEntries}</div>
            <div className="stat-label">Total Entries</div>
          </div>
        </div>

        <div className="stat-card stat-authorized">
          <div className="stat-icon-wrapper">
            <CheckCircle size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.authorizedToday}</div>
            <div className="stat-label">Authorized Today</div>
          </div>
        </div>

        <div className="stat-card stat-failed">
          <div className="stat-icon-wrapper">
            <XCircle size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.failedToday}</div>
            <div className="stat-label">Failed Today</div>
          </div>
        </div>

        <div className="stat-card stat-alerts">
          <div className="stat-icon-wrapper">
            <Bell size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.activeAlerts}</div>
            <div className="stat-label">Active Alerts</div>
          </div>
        </div>

        <div className="stat-card stat-incidents">
          <div className="stat-icon-wrapper">
            <AlertTriangle size={32} />
          </div>
          <div className="stat-info">
            <div className="stat-value">{statistics.pendingIncidents}</div>
            <div className="stat-label">Pending Incidents</div>
          </div>
        </div>
      </div>

      <div className="shortcuts-section">
        <h2>
          <TrendingUp size={24} />
          Quick Actions
        </h2>
        <div className="shortcut-grid">
          {shortcuts.map((card, i) => (
            <Link to={card.path} key={i} className="shortcut-card">
              <div className="shortcut-icon">{card.icon}</div>
              <div className="shortcut-title">{card.title}</div>
            </Link>
          ))}
        </div>
      </div>

      <div className="content-grid">
        {/* ✅ PANIC ALERTS SECTION */}
        <div className="content-card panic-alerts-card">
          <h2>
            <AlertTriangle size={24} />
            🚨 Emergency Panic Alerts
          </h2>

          {loading && <div className="loading-message">Loading panic alerts...</div>}

          {!loading && panicAlerts.length > 0 ? (
            <div className="panic-alerts-list">
              {panicAlerts.map((alert) => (
                <div key={alert.id} className="panic-alert-item">
                  <div className="panic-alert-header">
                    <div className="panic-alert-user">
                      <strong className="panic-user-name">🚨 {alert.user_name}</strong>
                      <span className="panic-user-id">ID: {alert.user_id}</span>
                    </div>
                    <button
                      className="panic-resolve-btn"
                      onClick={() => handleResolvePanic(alert.id)}
                      title="Resolve Alert"
                    >
                      ✅
                    </button>
                  </div>
                  <div className="panic-alert-details">
                    <span className="panic-detail-item">
                      <strong>Dept:</strong> {alert.department || "N/A"}
                    </span>
                    <span className="panic-detail-item">
                      <strong>Location:</strong> {alert.location}
                    </span>
                    <span className="panic-detail-item">
                      <strong>Time:</strong> {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  {alert.details && (
                    <div className="panic-alert-message">
                      <strong>Message:</strong> {alert.details}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            !loading && (
              <p className="no-data">✅ No emergency alerts. All systems operational.</p>
            )
          )}
        </div>

        <div className="content-card">
          <h2>
            <Activity size={24} />
            Recent Entry Logs
          </h2>

          {loading && <div className="loading-message">Loading entries...</div>}

          {!loading && recentEntries.length > 0 ? (
            <div className="entries-list">
              {recentEntries.map((entry, index) => {
                const { icon, label } = renderStatusIcon(entry);
                const statusClass = sanitizeStatusForClass(entry.status);

                return (
                  <div key={index} className="entry-item">
                    <div className="entry-header">
                      <span className="entry-name">
                        {entry.person_name || "Unknown"}
                      </span>
                      <span
                        className={`entry-status status-${statusClass}`}
                        title={label}
                        aria-label={label}
                      >
                        {icon}
                      </span>
                    </div>
                    <div className="entry-time">
                      {new Date(entry.entry_time).toLocaleString()}
                    </div>
                  </div>
                );
              })}
              <Link to="/admin/dashboard" className="view-all-link">
                View All Entries →
              </Link>
            </div>
          ) : (
            !loading && <p className="no-data">No recent entries found.</p>
          )}
        </div>

        <div className="content-card">
          <h2>
            <AlertTriangle size={24} />
            Recent Incidents
          </h2>

          {loading && <div className="loading-message">Loading incidents...</div>}
          {message && <p className="error-message">{message}</p>}

          {!loading && reports.length > 0 ? (
            <div className="incidents-list">
              {reports.slice(0, 5).map((r) => (
                <div key={r.id} className="incident-item">
                  <div className="incident-header">
                    <strong>User:</strong> {r.user_name || r.user_id}
                  </div>
                  <div className="incident-description">
                    <strong>Issue:</strong> {r.description || r.issue}
                  </div>
                  <div className="incident-footer">
                    <span className={`incident-status status-${sanitizeStatusForClass(r.status)}`}>
                      {r.status}
                    </span>
                    <span className="incident-time">
                      {new Date(r.timestamp || r.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
              <Link to="/admin/incidents" className="view-all-link">
                View All Incidents →
              </Link>
            </div>
          ) : (
            !loading && <p className="no-data">No incidents found.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminHome;


