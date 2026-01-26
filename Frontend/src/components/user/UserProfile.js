import API_BASE_URL from '../../config';
// src/components/user/UserProfile.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import "../css/UserProfile.css";

export default function UserProfile() {
  const [userData, setUserData] = useState(null);
  const [activityData, setActivityData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch user profile & user activity together
        const [profileRes, activityRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/profile/me`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_BASE_URL}/api/profile/user-activity`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setUserData(profileRes.data || {});
        setActivityData(activityRes.data || {});
      } catch (err) {
        console.error("❌ Error fetching profile data:", err);
        setErrorMsg("Unable to load user information. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchData();
    else {
      setErrorMsg("You must be logged in to view your profile.");
      setLoading(false);
    }
  }, [token]);

  if (loading) {
    return (
      <div className="user-profile-container">
        <div className="profile-content">
          <h2>User Profile</h2>
          <p className="loading-text">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="user-profile-container">
        <div className="profile-content">
          <h2>User Profile</h2>
          <p className="error-text">{errorMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-profile-container">
      <div className="profile-content">
        <h2>User Profile</h2>

        {/* 1. Account Summary */}
        <div className="profile-card">
          <h3>Account Summary</h3>
          <div>
            <div className="info-item">
              <label>Full Name:</label>
              <p>{userData?.name || "-"}</p>
            </div>
            <div className="info-item">
              <label>User ID:</label>
              <p>{userData?.user_id || "-"}</p>
            </div>
            <div className="info-item">
              <label>Role:</label>
              <p>{userData?.role || "-"}</p>
            </div>
            <div className="info-item">
              <label>Department/Zone:</label>
              <p>{userData?.department || "-"}</p>
            </div>
            <div className="info-item full-width">
              <label>Account Created:</label>
              <p>
                {userData?.created_at
                  ? new Date(userData.created_at).toLocaleDateString()
                  : "-"}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Security Status */}
        <div className="profile-card">
          <h3>Security Status</h3>
          <div>
            <div className="info-item">
              <label>Password Status:</label>
              <p
                className={
                  userData?.password_hash ? "status-good" : "status-warning"
                }
              >
                {userData?.password_hash ? "Set" : "Requires Update"}
              </p>
            </div>
            <div className="info-item">
              <label>Biometric (Face) Status:</label>
              <p
                className={
                  userData?.face_embedding ? "status-good" : "status-warning"
                }
              >
                {userData?.face_embedding
                  ? "Registered"
                  : "Enrollment Required"}
              </p>
            </div>
            <div className="info-item full-width">
              <button
                onClick={() => (window.location.href = "/user/settings")}
                className="manage-btn"
              >
                Manage Security
              </button>
            </div>
          </div>
        </div>

        {/* 3. Activity Overview */}
        <div className="profile-card">
          <h3>Activity Overview</h3>
          <div>
            <div className="info-item">
              <label>Total Entries Logged:</label>
              <p className="stat-blue">
                {activityData?.totalEntries ?? 0}
              </p>
            </div>
            <div className="info-item">
              <label>Last Entry Time:</label>
              <p>
                {activityData?.lastEntry
                  ? new Date(activityData.lastEntry).toLocaleString()
                  : "-"}
              </p>
            </div>
            <div className="info-item">
              <label>Incidents Reported:</label>
              <p className="stat-blue">
                {activityData?.incidentsReported ?? 0}
              </p>
            </div>
            <div className="info-item">
              <label>Incidents Pending:</label>
              <p className="stat-yellow">
                {activityData?.incidentsPending ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



