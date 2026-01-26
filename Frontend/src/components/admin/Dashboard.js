import API_BASE_URL from '../../config';
// src/components/Dashboard.js
import React, { useEffect, useState } from 'react';
import '../css/Dashboard.css';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const res = await fetch('${API_BASE_URL}/api/logs', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (res.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        const data = await res.json();

        // Remove duplicates and sort newest → oldest (LIFO)
        const uniqueLogs = Array.from(new Map(data.map(log => [log.log_id, log])).values());
        const sortedLogs = uniqueLogs.sort(
          (a, b) => new Date(b.entry_time) - new Date(a.entry_time)
        );

        setLogs(sortedLogs);
      } catch (err) {
        console.error('Failed to fetch logs:', err);
        setError('Failed to fetch logs. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, [navigate]);

  const getStatusData = (log) => {
    const status = log.status?.toUpperCase();
    const isNameKnown = log.person_name && log.person_name !== 'Unknown';

    let attemptType, livenessPassed, statusText, statusColor, statusCategory;

    if (status === 'LIVENESS_FAILED') {
      attemptType = 'Fake Attempt ❌';
      livenessPassed = '❌';
      statusText = 'Liveness Failed';
      statusColor = 'red';
      statusCategory = 'failed';
    } else if (status === 'UNRECOGNIZED') {
      attemptType = 'Unknown Person 🚫';
      livenessPassed = '✅';
      statusText = 'Unrecognized Face';
      statusColor = '#ff9800';
      statusCategory = 'unrecognized';
    } else if (status === 'AUTHORIZED') {
      attemptType = 'Authorized Access ✅';
      livenessPassed = '✅';
      statusText = 'Access Granted';
      statusColor = 'green';
      statusCategory = 'authorized';
    } else {
      attemptType = 'Unknown ❓';
      livenessPassed = '❓';
      statusText = 'Unknown Status';
      statusColor = 'gray';
      statusCategory = 'unknown';
    }

    return { attemptType, livenessPassed, statusText, statusColor, statusCategory };
  };

  // Filter and search (now logs are already sorted LIFO)
  const filteredLogs = logs.filter(log => {
    const { statusCategory } = getStatusData(log);
    const matchesFilter = filter === 'all' || statusCategory === filter;
    const matchesSearch = !searchTerm ||
      (log.person_name && log.person_name.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  // Statistics
  const stats = {
    total: logs.length,
    authorized: logs.filter(log => getStatusData(log).statusCategory === 'authorized').length,
    failed: logs.filter(log => getStatusData(log).statusCategory === 'failed').length,
    unrecognized: logs.filter(log => getStatusData(log).statusCategory === 'unrecognized').length,
  };

  return (
    <div className="dashboard">
      <h2>📋 Campus Entry Logs</h2>

      {/* Statistics Cards */}
      <div className="stats-container">
        <div className="stat-card stat-total">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Entries</div>
          </div>
        </div>
        <div className="stat-card stat-authorized">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-value">{stats.authorized}</div>
            <div className="stat-label">Authorized</div>
          </div>
        </div>
        <div className="stat-card stat-failed">
          <div className="stat-icon">❌</div>
          <div className="stat-content">
            <div className="stat-value">{stats.failed}</div>
            <div className="stat-label">Failed</div>
          </div>
        </div>
        <div className="stat-card stat-unrecognized">
          <div className="stat-icon">🚫</div>
          <div className="stat-content">
            <div className="stat-value">{stats.unrecognized}</div>
            <div className="stat-label">Unrecognized</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="controls-container">
        <div className="filter-buttons">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Logs
          </button>
          <button
            className={`filter-btn ${filter === 'authorized' ? 'active' : ''}`}
            onClick={() => setFilter('authorized')}
          >
            Authorized
          </button>
          <button
            className={`filter-btn ${filter === 'failed' ? 'active' : ''}`}
            onClick={() => setFilter('failed')}
          >
            Failed
          </button>
          <button
            className={`filter-btn ${filter === 'unrecognized' ? 'active' : ''}`}
            onClick={() => setFilter('unrecognized')}
          >
            Unrecognized
          </button>
        </div>
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Search by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading logs...</p>
        </div>
      ) : error ? (
        <div className="error-state">
          <p>{error}</p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="empty-state">
          <p>No entry logs found{searchTerm ? ` matching "${searchTerm}"` : ''}.</p>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-info">
            Showing {filteredLogs.length} of {logs.length} entries
          </div>
          <table className="log-table">
            <thead>
              <tr>
                <th>🧑 Name</th>
                <th>🕓 Timestamp</th>
                <th>🔍 Attempt Type</th>
                <th>👁️ Liveness</th>
                <th>✅ Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log, index) => {
                const { attemptType, livenessPassed, statusText, statusColor } =
                  getStatusData(log);

                return (
                  <tr key={log.log_id || index}>
                    <td><strong>{log.person_name || 'Unknown'}</strong></td>
                    <td>{log.entry_time ? new Date(log.entry_time).toLocaleString() : 'N/A'}</td>
                    <td>{attemptType}</td>
                    <td className="liveness-cell">{livenessPassed}</td>
                    <td>
                      <span className={`status-badge status-${statusColor}`}>
                        {statusText}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Dashboard;



