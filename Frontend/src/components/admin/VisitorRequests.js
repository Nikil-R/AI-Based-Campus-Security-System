import API_BASE_URL from '../../config';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Check, X, Eye, Mail, FileText, User, MapPin } from "lucide-react";
import "../css/VisitorRequests.css";

const VisitorRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState(null);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/visitor/requests`);
            setRequests(res.data);
            setLoading(false);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load visitor requests");
            setLoading(false);
        }
    };

    const handleAction = async (sessionId, status) => {
        try {
            await axios.post(`${API_BASE_URL}/api/visitor/approve`, {
                sessionId,
                status,
            });
            toast.success(status === "approved" ? "Visitor Approved" : "Visitor Rejected");
            fetchRequests();
            setSelectedRequest(null);
        } catch (err) {
            toast.error("Action failed");
        }
    };

    if (loading) return (
        <div className="visitor-requests-container">
            <div className="details-placeholder">
                <div className="loading-spinner"></div>
                <p>Establishing Secure Connection...</p>
            </div>
        </div>
    );

    return (
        <div className="visitor-requests-container">
            <div className="visitor-requests-content">
                <div className="visitor-requests-header">
                    <h2>Visitor Access Requests</h2>
                </div>

                <div className="requests-layout-grid">
                    {/* List Panel */}
                    <div className="requests-list-panel">
                        <div className="panel-header">
                            <h3>Pending Authorizations</h3>
                        </div>
                        <div className="requests-scroll-list">
                            {requests.length === 0 ? (
                                <div className="details-placeholder">
                                    <Check size={48} color="#10b981" />
                                    <p>No pending visitor requests.</p>
                                </div>
                            ) : (
                                requests.map((req, index) => (
                                    <div
                                        key={req.id}
                                        onClick={() => setSelectedRequest(req)}
                                        className={`request-list-item ${selectedRequest?.id === req.id ? "active" : ""}`}
                                        style={{ animationDelay: `${index * 0.05}s` }}
                                    >
                                        <div className="visitor-info-brief">
                                            <p className="visitor-name">{req.visitor_name}</p>
                                            <p className="visitor-id">{req.whatsapp_id}</p>
                                        </div>
                                        <div className="request-time">
                                            {new Date(req.last_updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Details Panel */}
                    <div className="request-details-panel">
                        {selectedRequest ? (
                            <div className="details-view">
                                <div className="details-header">
                                    <h3>Authorization Details</h3>
                                </div>

                                <div className="details-grid">
                                    <div className="detail-group">
                                        <label className="detail-label">
                                            <User size={14} /> Visitor Full Name
                                        </label>
                                        <p className="detail-value">{selectedRequest.visitor_name}</p>
                                    </div>
                                    <div className="detail-group">
                                        <label className="detail-label">
                                            <Mail size={14} /> Contact Channel
                                        </label>
                                        <p className="detail-value email">{selectedRequest.email || selectedRequest.whatsapp_id}</p>
                                    </div>

                                    <div className="detail-group full-width">
                                        <div className="purpose-box">
                                            <label className="detail-label">
                                                <FileText size={14} /> Declared Purpose
                                            </label>
                                            <p className="purpose-text">
                                                "{selectedRequest.purpose || "No specific purpose reported"}"
                                            </p>
                                        </div>
                                    </div>

                                    <div className="detail-group full-width">
                                        <div className="id-badge-container">
                                            <div className="id-info">
                                                <h4>CREDENTIAL TYPE</h4>
                                                <p>{selectedRequest.id_type || "Government ID"}</p>
                                            </div>
                                            <div className="id-info">
                                                <h4>IDENTIFICATION NO.</h4>
                                                <p>{selectedRequest.id_number || "XXXXXXXX"}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="detail-group full-width">
                                        <label className="detail-label">
                                            <MapPin size={14} /> Identification Snapshot
                                        </label>
                                        <div className="selfie-container">
                                            {selectedRequest.selfie_path ? (
                                                <div className="selfie-img-wrapper">
                                                    <img
                                                        src={`${API_BASE_URL}/uploads/${selectedRequest.selfie_path.split(/[\\/]/).pop()}`}
                                                        alt="Visitor Verification"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="no-image-placeholder">
                                                    <p>Verification Image Not Available</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="requests-actions">
                                    <button
                                        onClick={() => handleAction(selectedRequest.id, "approved")}
                                        className="action-btn btn-approve"
                                    >
                                        <Check size={18} /> GRANT ACCESS
                                    </button>
                                    <button
                                        onClick={() => handleAction(selectedRequest.id, "rejected")}
                                        className="action-btn btn-reject"
                                    >
                                        <X size={18} /> DENY ENTRY
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="details-placeholder">
                                <Eye size={64} />
                                <p>Select an entry request to proceed with audit</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VisitorRequests;



