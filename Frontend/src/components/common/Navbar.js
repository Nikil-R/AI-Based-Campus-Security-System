import API_BASE_URL from '../../config';
// src/components/Navbar.js
import React, { useState, useRef, useEffect } from "react";
import { FaBell, FaEnvelope, FaUserCircle, FaSearch, FaShieldAlt, FaVideo, FaExclamationTriangle } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import "../css/Navbar.css";

const Navbar = ({ users = [], handleLogout }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [systemStatus, setSystemStatus] = useState({
    cameras: 'online',
    ai: 'active',
    database: 'connected'
  });
  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = currentUser?.role === 'admin';

  // ⏰ Clock update
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // 🔔 Fetch notifications
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Mock notifications - replace with actual API call
      const mockNotifications = [
        { id: 1, type: 'alert', message: 'Unrecognized face detected at Main Gate', time: new Date(Date.now() - 5 * 60000), read: false },
        { id: 2, type: 'incident', message: 'New incident reported by John Doe', time: new Date(Date.now() - 15 * 60000), read: false },
        { id: 3, type: 'system', message: 'System maintenance scheduled for tonight', time: new Date(Date.now() - 60 * 60000), read: true },
      ];
      setNotifications(mockNotifications);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  // 🔍 Handle search
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
    } else {
      const filtered = users
        .filter(
          (user) =>
            user.name.toLowerCase().includes(query.toLowerCase()) ||
            String(user.user_id).toLowerCase().includes(query.toLowerCase())
        )
        .sort((a, b) => a.name.localeCompare(b.name));

      setSearchResults(filtered);
    }
  };

  // ✅ Select user from dropdown
  const handleSelect = (user) => {
    setSearchQuery("");
    setSearchResults([]);
    navigate(`/user/users/${user.user_id}`);
  };

  // 🛑 Close dropdowns if clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchResults([]);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Mark notification as read
  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  // Get time ago string
  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  // 🚪 Logout
  const onLogout = () => {
    if (handleLogout) handleLogout();
    navigate("/login");
  };

  // Unread notifications count
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="navbar">
      {/* LEFT */}
      <div className="navbar-left">
        <div className="logo-wrapper">
          <img src="/images/Sec.png" alt="Logo" className="navbar-logo" />
          <div className="logo-text">
            <span className="navbar-title">Campus Security AI</span>
            <span className="navbar-subtitle">Powered by Face Recognition</span>
          </div>
        </div>
      </div>

      {/* CENTER */}
      <div className="navbar-center">
        {/* System Status Indicators */}
        <div className="system-status">
          <div className="status-item" title="Cameras Status">
            <FaVideo />
            <span className={`status-dot status-${systemStatus.cameras}`}></span>
          </div>
          <div className="status-item" title="AI Status">
            <FaShieldAlt />
            <span className={`status-dot status-${systemStatus.ai}`}></span>
          </div>
        </div>

        {/* Search */}
        <div className="search-container" ref={searchRef}>
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search users or IDs..."
            className="search-input"
            value={searchQuery}
            onChange={handleSearchChange}
          />
          {(searchResults.length > 0 || searchQuery) && (
            <ul className="search-dropdown">
              {searchResults.length > 0 ? (
                searchResults.map((user) => (
                  <li
                    key={user.id || user.user_id}
                    className="search-item"
                    onClick={() => handleSelect(user)}
                  >
                    <div className="search-item-content">
                      <span className="search-name">{user.name}</span>
                      <span className="search-id">ID: {user.user_id}</span>
                      <span className="search-role">{user.role}</span>
                    </div>
                  </li>
                ))
              ) : (
                <li className="no-results">No results found</li>
              )}
            </ul>
          )}
        </div>

        {/* Clock */}
        <div className="clock">
          <div className="clock-time">{currentTime.toLocaleTimeString()}</div>
          <div className="clock-date">{currentTime.toLocaleDateString()}</div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="navbar-right">
        {/* Notifications */}
        <div className="notification-wrapper" ref={notifRef}>
          <button
            className="icon-btn"
            title="Notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <FaBell />
            {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div className="notifications-dropdown">
              <div className="notifications-header">
                <h3>Notifications</h3>
                <span className="notif-count">{unreadCount} new</span>
              </div>
              <div className="notifications-list">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                      onClick={() => markAsRead(notif.id)}
                    >
                      <div className="notif-icon">
                        {notif.type === 'alert' && <FaExclamationTriangle />}
                        {notif.type === 'incident' && <FaShieldAlt />}
                        {notif.type === 'system' && <FaBell />}
                      </div>
                      <div className="notif-content">
                        <p className="notif-message">{notif.message}</p>
                        <span className="notif-time">{timeAgo(notif.time)}</span>
                      </div>
                      {!notif.read && <span className="unread-dot"></span>}
                    </div>
                  ))
                ) : (
                  <div className="no-notifications">
                    <FaBell size={32} />
                    <p>No notifications</p>
                  </div>
                )}
              </div>
              <div className="notifications-footer">
                <button onClick={() => navigate(isAdmin ? '/admin/alerts' : '/user/alerts')}>
                  View All Alerts
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Messages (placeholder) */}
        <button className="icon-btn" title="Messages">
          <FaEnvelope />
          <span className="badge">1</span>
        </button>

        {/* User Profile Dropdown */}
        <div className="profile-dropdown">
          <div className="profile-trigger">
            <FaUserCircle className="profile-icon" />
          </div>
          <div className="dropdown-content">
            <div className="dropdown-header">
              <FaUserCircle size={48} />
              <div>
                <div className="dropdown-user-name">{currentUser?.name}</div>
              </div>
            </div>
            <div className="dropdown-divider"></div>
            <button
              onClick={() => navigate(isAdmin ? '/admin/profile' : '/user/profile')}
              className="dropdown-link"
            >
              <FaUserCircle /> View Profile
            </button>
            <button
              onClick={() => navigate(isAdmin ? '/admin/settings' : '/user/settings')}
              className="dropdown-link"
            >
              <FaShieldAlt /> Settings
            </button>
            <div className="dropdown-divider"></div>
            <button onClick={onLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

