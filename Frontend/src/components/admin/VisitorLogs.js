import API_BASE_URL from '../../config';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Search, History, ArrowLeft, Download, Filter } from "lucide-react";
import "../css/VisitorLogs.css";

const VisitorLogs = () => {
    const [viewMode, setViewMode] = useState('logs'); // 'logs' or 'visitors'
    const [logs, setLogs] = useState([]);
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (viewMode === 'logs') fetchLogs();
        else fetchVisitors();
    }, [viewMode]);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/visitor/logs`);
            setLogs(res.data);
            setLoading(false);
        } catch (err) {
            console.error("❌ Error loading logs:", err);
            toast.error("Failed to retrieve visitor activity logs");
            setLoading(false);
        }
    };

    const fetchVisitors = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/visitor`);
            setVisitors(res.data);
            setLoading(false);
        } catch (err) {
            console.error("❌ Error loading visitors:", err);
            toast.error("Failed to retrieve registered visitors");
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to remove this visitor record?")) return;
        try {
            await axios.delete(`${API_BASE_URL}/api/visitor/${id}`);
            setVisitors(visitors.filter(v => v.id !== id));
            toast.success("Visitor record deleted");
        } catch (err) {
            console.error("❌ Error deleting visitor:", err);
            toast.error("Failed to delete visitor");
        }
    };

    const filteredLogs = logs.filter(log =>
        log.visitor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.visitor_id?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredVisitors = visitors.filter(v =>
        v.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.phone_number?.includes(searchTerm) ||
        v.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatDate = (dateStr) => {
        if (!dateStr) return "N/A";
        return new Date(dateStr).toLocaleString([], {
            year: 'numeric', month: 'short', day: '2-digit',
            hour: '2-digit', minute: '2-digit'
        });
    };

    if (loading) return (
        <div className="visitor-logs-container">
            <div className="details-placeholder">
                <div className="loading-spinner"></div>
                <p>Retrieving {viewMode === 'logs' ? 'Activity Logs' : 'Visitor Records'}...</p>
            </div>
        </div>
    );

    return (
        <div className="visitor-logs-container">
            <div className="visitor-logs-content">
                <div className="visitor-logs-header">
                    <div>
                        <h2>Visitor Management</h2>
                        <div className="tab-switcher" style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                            <button
                                className={`tab-btn ${viewMode === 'logs' ? 'active' : ''}`}
                                onClick={() => setViewMode('logs')}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    border: viewMode === 'logs' ? '1px solid #3b82f6' : '1px solid #1e293b',
                                    background: viewMode === 'logs' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.5)',
                                    color: viewMode === 'logs' ? '#60a5fa' : '#94a3b8',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                Activity Logs
                            </button>
                            <button
                                className={`tab-btn ${viewMode === 'visitors' ? 'active' : ''}`}
                                onClick={() => setViewMode('visitors')}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    border: viewMode === 'visitors' ? '1px solid #3b82f6' : '1px solid #1e293b',
                                    background: viewMode === 'visitors' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.5)',
                                    color: viewMode === 'visitors' ? '#60a5fa' : '#94a3b8',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                Registered Visitors
                            </button>
                        </div>
                    </div>
                    <div className="header-actions">
                        <button className="export-btn" onClick={() => toast.info("Exporting records...")}>
                            <Download size={18} /> EXPORT CSV
                        </button>
                    </div>
                </div>

                <div className="logs-controls">
                    <div className="search-wrapper" style={{ flex: 1, position: 'relative' }}>
                        <Search style={{ position: 'absolute', left: 16, top: 14, color: '#64748b' }} size={20} />
                        <input
                            type="text"
                            className="search-input"
                            placeholder={viewMode === 'logs' ? "Search logs by name or ID..." : "Search visitors by name, email, or phone..."}
                            style={{ paddingLeft: 48 }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="logs-table-wrapper">
                    <table className="logs-table">
                        <thead>
                            {viewMode === 'logs' ? (
                                <tr>
                                    <th>Log ID</th>
                                    <th>Visitor ID</th>
                                    <th>Name</th>
                                    <th>Credential</th>
                                    <th>Entry Time</th>
                                    <th>Exit Time</th>
                                    <th>Action</th>
                                    <th>Remarks</th>
                                </tr>
                            ) : (
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Contact Info</th>
                                    <th>Purpose</th>
                                    <th>ID Proof</th>
                                    <th>Visit Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            )}
                        </thead>
                        <tbody>
                            {viewMode === 'logs' ? (
                                filteredLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="no-logs">
                                            <History size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                                            <p>No activity records found.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLogs.map((log, index) => (
                                        <tr key={log.log_id} style={{ animationDelay: `${index * 0.03}s` }}>
                                            <td style={{ color: '#64748b', fontSize: '12px' }}>#{log.log_id}</td>
                                            <td className="visitor-id-cell">{log.visitor_id}</td>
                                            <td style={{ fontWeight: 600 }}>{log.visitor_name}</td>
                                            <td>
                                                <div style={{ fontSize: '12px' }}>{log.id_type}</div>
                                                <div style={{ color: '#94a3b8', fontSize: '11px' }}>{log.id_number}</div>
                                            </td>
                                            <td className="time-cell">{formatDate(log.entry_time)}</td>
                                            <td className="time-cell">{formatDate(log.exit_time)}</td>
                                            <td>
                                                <span className={`status-badge ${log.status?.toLowerCase()}`}>
                                                    {log.status}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: '12px', color: '#94a3b8' }}>{log.remarks}</td>
                                        </tr>
                                    ))
                                )
                            ) : (
                                filteredVisitors.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="no-logs">
                                            <History size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                                            <p>No registered visitors found.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredVisitors.map((v, index) => (
                                        <tr key={v.id} style={{ animationDelay: `${index * 0.03}s` }}>
                                            <td style={{ color: '#64748b', fontSize: '12px' }}>#{v.id}</td>
                                            <td style={{ fontWeight: 600, color: '#ffffff' }}>{v.name}</td>
                                            <td>
                                                <div style={{ fontSize: '13px', color: '#60a5fa' }}>{v.email}</div>
                                                <div style={{ fontSize: '12px', color: '#94a3b8' }}>{v.phone_number}</div>
                                            </td>
                                            <td style={{ color: '#e2e8f0' }}>{v.purpose}</td>
                                            <td>
                                                <div style={{ fontSize: '12px' }}>{v.id_type}</div>
                                                <div style={{ color: '#94a3b8', fontSize: '11px' }}>{v.id_number}</div>
                                            </td>
                                            <td className="time-cell">{formatDate(v.visit_time)}</td>
                                            <td>
                                                <span className={`status-badge ${v.status === 'APPROVED' ? 'in' : 'out'}`}
                                                    style={{ color: v.status === 'APPROVED' ? '#34d399' : '#fbbf24', borderColor: 'currentColor' }}>
                                                    {v.status}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleDelete(v.id)}
                                                    style={{
                                                        background: 'rgba(239, 68, 68, 0.2)',
                                                        color: '#ef4444',
                                                        border: '1px solid rgba(239, 68, 68, 0.4)',
                                                        padding: '4px 8px',
                                                        borderRadius: '6px',
                                                        cursor: 'pointer',
                                                        fontSize: '12px'
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default VisitorLogs;



