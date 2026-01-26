import API_BASE_URL from '../../config';
import React, { useEffect, useState } from "react";
import axios from "axios";
import '../css/AdminAlerts.css';

const AdminAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [form, setForm] = useState({
    title: "",
    status: "Informational",
    location: "",
    description: "",
    startTime: "",
    expectedResolution: ""
  });
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLocation, setFilterLocation] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");

  // Predefined options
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
      const res = await axios.get(`${API_BASE_URL}/api/alerts/admin`);
      setAlerts(res.data);
      setError("");
    } catch (err) {
      setError("Failed to fetch alerts. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortAlerts = () => {
    let filtered = [...alerts];

    // Filter by status
    if (filterStatus !== "All") {
      filtered = filtered.filter(alert => alert.status === filterStatus);
    }

    // Filter by location
    if (filterLocation !== "All") {
      filtered = filtered.filter(alert => alert.location === filterLocation);
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(alert =>
        alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.startTime || b.createdAt) - new Date(a.startTime || a.createdAt);
      } else if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      } else if (sortBy === "status") {
        const statusOrder = { Critical: 4, Warning: 3, Informational: 2, Resolved: 1 };
        return statusOrder[b.status] - statusOrder[a.status];
      } else if (sortBy === "resolution") {
        return new Date(a.expectedResolution) - new Date(b.expectedResolution);
      }
      return 0;
    });

    setFilteredAlerts(filtered);
  };

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
    if (!form.title.trim()) {
      setError("Title is required");
      return false;
    }
    if (!form.location.trim()) {
      setError("Location is required");
      return false;
    }
    if (!form.description.trim()) {
      setError("Description is required");
      return false;
    }
    if (!form.startTime) {
      setError("Start time is required");
      return false;
    }
    return true;
  };

  const handleSubmit = async e => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const alertData = {
        ...form,
        createdAt: new Date().toISOString()
      };

      if (editMode) {
        await axios.put(`${API_BASE_URL}/api/alerts/admin/${editId}`, alertData);
        setSuccess("Alert updated successfully!");
        setEditMode(false);
        setEditId(null);
      } else {
        await axios.post(`${API_BASE_URL}/api/alerts/admin`, alertData);
        setSuccess("Alert created successfully!");
      }

      resetForm();
      fetchAlerts();

      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Failed to save alert. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = alert => {
    setForm({
      title: alert.title,
      status: alert.status,
      location: alert.location,
      description: alert.description,
      startTime: alert.startTime || "",
      expectedResolution: alert.expectedResolution || ""
    });
    setEditMode(true);
    setEditId(alert.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async id => {
    if (!window.confirm("Are you sure you want to delete this alert?")) {
      return;
    }

    try {
      setLoading(true);
      await axios.delete(`${API_BASE_URL}/api/alerts/admin/${id}`);
      setSuccess("Alert deleted successfully!");
      fetchAlerts();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Failed to delete alert. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      title: "",
      status: "Informational",
      location: "",
      description: "",
      startTime: "",
      expectedResolution: ""
    });
    setEditMode(false);
    setEditId(null);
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
      month: 'long',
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
        <h1>🚨 Alert Management System</h1>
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

      {success && (
        <div className="alert alert-success">
          ✅ {success}
          <button onClick={() => setSuccess("")}>✕</button>
        </div>
      )}

      <div className="form-container">
        <h2>{editMode ? "✏️ Edit Alert" : "➕ Create New Alert"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {/* Title (Message Header) */}
            <div className="form-group full-width">
              <label>
                <span className="label-icon">📝</span>
                Title (Message Header) *
              </label>
              <input
                name="title"
                placeholder="e.g., Back Gate CLOSED"
                value={form.title}
                onChange={handleChange}
                required
                className="input-large"
              />
              <span className="field-hint">Short, bold, and instantly scannable</span>
            </div>

            {/* Status/Severity */}
            <div className="form-group">
              <label>
                <span className="label-icon">🎯</span>
                Status/Severity *
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="select-status"
                required
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <span className="field-hint">Indicates urgency level</span>
            </div>

            {/* Location Impacted */}
            <div className="form-group">
              <label>
                <span className="label-icon">📍</span>
                Location Impacted *
              </label>
              <select
                name="location"
                value={form.location}
                onChange={handleChange}
                required
                className="select-location"
              >
                <option value="">Select Location</option>
                {locationOptions.map(location => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
              <span className="field-hint">Crucial for filtering and routing</span>
            </div>

            {/* Message Body (Description) */}
            <div className="form-group full-width">
              <label>
                <span className="label-icon">📄</span>
                Message Body (Description) *
              </label>
              <textarea
                name="description"
                placeholder="e.g., The back gate is temporarily closed due to emergency maintenance. Please use the Main Entrance on Elm Street. Expected reopening time is 3:00 PM."
                value={form.description}
                onChange={handleChange}
                rows="5"
                required
                className="textarea-rich"
              />
              <span className="field-hint">Detailed instructions and alternatives</span>
            </div>

            {/* Start Time */}
            <div className="form-group">
              <label>
                <span className="label-icon">🕐</span>
                Start Time *
              </label>
              <input
                type="datetime-local"
                name="startTime"
                value={form.startTime}
                onChange={handleChange}
                required
                className="input-datetime"
              />
              <span className="field-hint">When the issue began</span>
            </div>

            {/* Expected Resolution Time */}
            <div className="form-group">
              <label>
                <span className="label-icon">⏰</span>
                Expected Resolution Time
              </label>
              <input
                type="datetime-local"
                name="expectedResolution"
                value={form.expectedResolution}
                onChange={handleChange}
                className="input-datetime"
              />
              <span className="field-hint">Most important for user planning</span>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "⏳ Processing..." : editMode ? "💾 Update Alert" : "📢 Publish Alert"}
            </button>
            {editMode && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                ❌ Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="alerts-section">
        <div className="section-header">
          <h2>📋 Active Alerts</h2>
        </div>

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
            <p>No alerts found</p>
            <span>All systems operational</span>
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
                <div className="alert-actions">
                  <button
                    className="btn-icon btn-edit"
                    onClick={() => handleEdit(alert)}
                    title="Edit Alert"
                  >
                    ✏️
                  </button>
                  <button
                    className="btn-icon btn-delete"
                    onClick={() => handleDelete(alert.id)}
                    title="Delete Alert"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="alert-body">
                <div className="alert-meta">
                  <div className="meta-item">
                    <span className="meta-icon">📍</span>
                    <div className="meta-content">
                      <span className="meta-label">Location Impacted</span>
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
                  <span className="description-label">Message Details:</span>
                  <p>{alert.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminAlerts;


