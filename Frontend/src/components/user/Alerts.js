import API_BASE_URL from '../../config';
import React, { useEffect, useState } from "react";
import axios from "axios";
import "../css/AdminAlerts.css"; // reuse same styling for consistency

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLocation, setFilterLocation] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const statusOptions = [
    { value: "Informational", color: "#3b82f6", label: "Informational (Blue)" },
    { value: "Warning", color: "#f59e0b", label: "Warning (Orange)" },
    { value: "Critical", color: "#ef4444", label: "Critical (Red)" },
    { value: "Resolved", color: "#22c55e", label: "Resolved (Green)" }
  ];

  const locationOptions = [
    "Main Entrance",
    "Back Gate (Loading Dock)",
    "Front Lobby",
    "Parking Lot A",
    "Parking Lot B",
    "East Wing",
    "West Wing",
    "Cafeteria",
    "Server Room",
    "All Areas"
  ];

  useEffect(() => {
    fetchAlerts();
  }, []);

  useEffect(() => {
    filterAndSortAlerts();
  }, [alerts, filterStatus, filterLocation, searchTerm, sortBy]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/alerts`);
      setAlerts(res.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to load alerts. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortAlerts = () => {
    let filtered = [...alerts];

    if (filterStatus !== "All") {
      filtered = filtered.filter(a => a.status === filterStatus);
    }
    if (filterLocation !== "All") {
      filtered = filtered.filter(a => a.location === filterLocation);
    }
    if (searchTerm) {
      filtered = filtered.filter(a =>
        a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    filtered.sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.startTime || b.createdAt) - new Date(a.startTime || a.createdAt);
      } else if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      } else if (sortBy === "status") {
        const order = { Critical: 4, Warning: 3, Informational: 2, Resolved: 1 };
        return order[b.status] - order[a.status];
      } else if (sortBy === "resolution") {
        return new Date(a.expectedResolution) - new Date(b.expectedResolution);
      }
      return 0;
    });

    setFilteredAlerts(filtered);
  };

  const getStatusColor = status => {
    const colors = {
      Informational: "#3b82f6",
      Warning: "#f59e0b",
      Critical: "#ef4444",
      Resolved: "#22c55e"
    };
    return colors[status] || "#6b7280";
  };

  const getStatusIcon = status => {
    const icons = {
      Critical: "🚨",
      Warning: "⚠️",
      Informational: "ℹ️",
      Resolved: "✅"
    };
    return icons[status] || "📢";
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "Not specified";
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getAlertStats = () => {
    return {
      total: alerts.length,
      critical: alerts.filter(a => a.status === "Critical").length,
      warning: alerts.filter(a => a.status === "Warning").length,
      active: alerts.filter(a => a.status !== "Resolved").length
    };
  };

  const stats = getAlertStats();

  return (
    <div className="admin-alerts">
      <div className="header">
        <h1>🚨 Campus Security Alerts</h1>
        <div className="stats">
          <div className="stat-card stat-total">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">Total Alerts</span>
          </div>
          <div className="stat-card stat-critical">
            <span className="stat-number">{stats.critical}</span>
            <span className="stat-label">Critical</span>
          </div>
          <div className="stat-card stat-warning">
            <span className="stat-number">{stats.warning}</span>
            <span className="stat-label">Warning</span>
          </div>
          <div className="stat-card stat-active">
            <span className="stat-number">{stats.active}</span>
            <span className="stat-label">Active</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          ❌ {error}
          <button onClick={() => setError("")}>✕</button>
        </div>
      )}

      <div className="controls">
        <div className="search-bar">
          <input
            type="text"
            placeholder="🔍 Search alerts by title, location, or description..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filters">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Critical">🚨 Critical</option>
            <option value="Warning">⚠️ Warning</option>
            <option value="Informational">ℹ️ Informational</option>
            <option value="Resolved">✅ Resolved</option>
          </select>

          <select value={filterLocation} onChange={e => setFilterLocation(e.target.value)}>
            <option value="All">All Locations</option>
            {locationOptions.map(location => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>

          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date">Sort by Date</option>
            <option value="title">Sort by Title</option>
            <option value="status">Sort by Status</option>
            <option value="resolution">Sort by Resolution Time</option>
          </select>
        </div>
      </div>

      {loading && <div className="loading">⏳ Loading alerts...</div>}

      {!loading && filteredAlerts.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <p>No active alerts</p>
          <span>All systems are operational</span>
        </div>
      )}

      <div className="alerts-table">
        {filteredAlerts.map((alert, index) => (
          <div key={alert.id} className="alert-card" style={{ animationDelay: `${index * 0.05}s` }}>
            <div className="alert-status-bar" style={{ background: getStatusColor(alert.status) }}></div>

            <div className="alert-header">
              <div className="alert-title-section">
                <span className="status-icon">{getStatusIcon(alert.status)}</span>
                <div className="title-group">
                  <h3>{alert.title}</h3>
                  <span
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(alert.status) }}
                  >
                    {alert.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="alert-body">
              <div className="alert-meta">
                <div className="meta-item">
                  <span className="meta-icon">📍</span>
                  <div className="meta-content">
                    <span className="meta-label">Location</span>
                    <span className="meta-value location-badge">{alert.location}</span>
                  </div>
                </div>

                <div className="meta-item">
                  <span className="meta-icon">🕐</span>
                  <div className="meta-content">
                    <span className="meta-label">Start Time</span>
                    <span className="meta-value">{formatDateTime(alert.startTime)}</span>
                  </div>
                </div>

                {alert.expectedResolution && (
                  <div className="meta-item highlight">
                    <span className="meta-icon">⏰</span>
                    <div className="meta-content">
                      <span className="meta-label">Expected Resolution</span>
                      <span className="meta-value resolution-time">
                        {formatDateTime(alert.expectedResolution)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="alert-description">
                <span className="description-label">Details:</span>
                <p>{alert.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Alerts;



