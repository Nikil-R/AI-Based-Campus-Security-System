import API_BASE_URL from '../../config';
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import '../css/Incidents.css';

export default function Incidents() {
  const token = localStorage.getItem("token");
  const [incidents, setIncidents] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [message, setMessage] = useState("");

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/incidents/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIncidents(res.data);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description) return setMessage("❌ Fill all fields");

    try {
      await axios.post(`${API_BASE_URL}/api/incidents`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage("✅ Incident logged successfully");
      setForm({ title: "", description: "" });
      fetchIncidents();
    } catch (err) {
      console.error(err);
      setMessage(err.response?.data?.error || "❌ Failed to log incident");
    }
  };

  // Helper to get status class
  const getStatusClass = (status) => {
    const statusLower = status?.toLowerCase();
    if (statusLower === 'resolved') return 'status-resolved';
    if (statusLower === 'investigating') return 'status-investigating';
    return 'status-pending';
  };

  return (
    <div className="incidents-container">
      <h2>Log New Incident</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="title"
          placeholder="Incident Title"
          value={form.title}
          onChange={handleChange}
        />
        <textarea
          name="description"
          placeholder="Describe the issue in detail..."
          value={form.description}
          onChange={handleChange}
        />
        <button type="submit">Submit Incident</button>
      </form>

      {message && <p>{message}</p>}

      <h2>My Incidents</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Title</th>
            <th>Description</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {incidents.length === 0 ? (
            <tr>
              <td colSpan="5">No incidents found. Submit your first incident above.</td>
            </tr>
          ) : (
            incidents.map((inc) => (
              <tr key={inc.id}>
                <td>{inc.id}</td>
                <td>{inc.title}</td>
                <td>{inc.description}</td>
                <td>
                  <span className={getStatusClass(inc.status)}>
                    {inc.status}
                  </span>
                </td>
                <td>{new Date(inc.timestamp).toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}


