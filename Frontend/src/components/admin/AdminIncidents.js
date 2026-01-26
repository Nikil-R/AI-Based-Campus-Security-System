import API_BASE_URL from '../../config';
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import '../css/AdminIncidents.css';

export default function AdminIncidents() {
  const token = localStorage.getItem("token");
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/incidents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIncidents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const resolveIncident = async (id) => {
    if (!window.confirm("Are you sure you want to mark this incident as resolved?")) {
      return;
    }

    try {
      await axios.put(
        `${API_BASE_URL}/api/incidents/${id}`,
        { status: "resolved" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchIncidents();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteIncident = async (id) => {
    if (!window.confirm("Are you sure you want to delete this incident? This action cannot be undone.")) {
      return;
    }

    try {
      await axios.delete(`${API_BASE_URL}/api/incidents/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchIncidents();
    } catch (err) {
      console.error(err);
    }
  };

  const getFilteredAndSortedIncidents = () => {
    let filtered = [...incidents];

    // Filter by status
    if (filterStatus !== "All") {
      filtered = filtered.filter(inc => inc.status.toLowerCase() === filterStatus.toLowerCase());
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(inc =>
        inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.user_id?.toString().includes(searchTerm)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.timestamp) - new Date(a.timestamp);
      } else if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      } else if (sortBy === "status") {
        return a.status.localeCompare(b.status);
      }
      return 0;
    });

    return filtered;
  };

  const getStats = () => {
    return {
      total: incidents.length,
      pending: incidents.filter(i => i.status.toLowerCase() === "pending").length,
      resolved: incidents.filter(i => i.status.toLowerCase() === "resolved").length,
      critical: incidents.filter(i => i.priority?.toLowerCase() === "critical").length,
    };
  };

  const filteredIncidents = getFilteredAndSortedIncidents();
  const stats = getStats();

  const getStatusIcon = (status) => {
    return status.toLowerCase() === "resolved" ? "✅" : "⚠️";
  };

  const getPriorityColor = (priority) => {
    const colors = {
      critical: "#ef4444",
      high: "#f59e0b",
      medium: "#3b82f6",
      low: "#22c55e"
    };
    return colors[priority?.toLowerCase()] || "#64748b";
  };

  return (
    <div className="incidents-container">
      <div className="incidents-header">
        <h1>🚨 Incident Management Dashboard</h1>
        <div className="stats-grid">
          <div className="stat-card stat-total">
            <span className="stat-icon">📊</span>
            <div className="stat-content">
              <span className="stat-number">{stats.total}</span>
              <span className="stat-label">Total Incidents</span>
            </div>
          </div>
          <div className="stat-card stat-pending">
            <span className="stat-icon">⚠️</span>
            <div className="stat-content">
              <span className="stat-number">{stats.pending}</span>
              <span className="stat-label">Pending</span>
            </div>
          </div>
          <div className="stat-card stat-resolved">
            <span className="stat-icon">✅</span>
            <div className="stat-content">
              <span className="stat-number">{stats.resolved}</span>
              <span className="stat-label">Resolved</span>
            </div>
          </div>
          <div className="stat-card stat-critical">
            <span className="stat-icon">🔥</span>
            <div className="stat-content">
              <span className="stat-number">{stats.critical}</span>
              <span className="stat-label">Critical</span>
            </div>
          </div>
        </div>
      </div>

      <div className="controls-panel">
        <div className="search-section">
          <input
            type="text"
            placeholder="🔍 Search by title, description, user name, or user ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filters-section">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">⚠️ Pending</option>
            <option value="Resolved">✅ Resolved</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="date">Sort by Date</option>
            <option value="title">Sort by Title</option>
            <option value="status">Sort by Status</option>
          </select>
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading incidents...</p>
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <h3>No incidents found</h3>
            <p>
              {searchTerm || filterStatus !== "All"
                ? "Try adjusting your filters"
                : "All systems operational"}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="incidents-table">
              <thead>
                <tr>
                  <th className="th-id">ID</th>
                  <th className="th-title">Title</th>
                  <th className="th-description">Description</th>
                  <th className="th-status">Status</th>
                  <th className="th-user">User Info</th>
                  <th className="th-date">Date & Time</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.map((inc, index) => (
                  <tr key={inc.id} style={{ animationDelay: `${index * 0.05}s` }}>
                    <td className="td-id">
                      <span className="incident-id">#{inc.id}</span>
                    </td>
                    <td className="td-title">
                      <div className="title-cell">
                        <span className="incident-title">{inc.title}</span>
                        {inc.priority && (
                          <span
                            className="priority-badge"
                            style={{ backgroundColor: getPriorityColor(inc.priority) }}
                          >
                            {inc.priority}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="td-description">
                      <p className="incident-description">{inc.description}</p>
                    </td>
                    <td className="td-status">
                      <span className={`status-badge ${inc.status.toLowerCase() === "resolved" ? "status-resolved" : "status-pending"}`}>
                        {getStatusIcon(inc.status)} {inc.status}
                      </span>
                    </td>
                    <td className="td-user">
                      <div className="user-info">
                        <span className="user-name">{inc.user_name || "Unknown User"}</span>
                        <span className="user-id">ID: {inc.user_id || "N/A"}</span>
                      </div>
                    </td>
                    <td className="td-date">
                      <div className="date-info">
                        <span className="date-value">
                          {new Date(inc.timestamp).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                        <span className="time-value">
                          {new Date(inc.timestamp).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="td-actions">
                      <div className="action-buttons">
                        {inc.status.toLowerCase() !== "resolved" && (
                          <button
                            onClick={() => resolveIncident(inc.id)}
                            className="btn-action btn-resolve"
                            title="Mark as Resolved"
                          >
                            ✓
                          </button>
                        )}
                        <button
                          onClick={() => deleteIncident(inc.id)}
                          className="btn-action btn-delete"
                          title="Delete Incident"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


