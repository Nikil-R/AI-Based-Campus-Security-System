import API_BASE_URL from '../../config';
// src/components/user/Settings.js
import React, { useState, useEffect } from "react";
import axios from "axios";
import "../css/Settings.css";

// Translation object
const translations = {
  English: {
    title: "User Settings",
    accountDetails: "Account Details",
    name: "Name",
    userId: "User ID",
    department: "Department",
    role: "Role",
    changePassword: "Change Password",
    contactNote: "Note: For changes to Name, Department, or Role, contact Admin/HR.",
    preferences: "Preferences",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    language: "Language",
    timezone: "Timezone",
    notifications: "Notification Preferences",
    generalAlerts: "General Alerts",
    incidentAlerts: "Incident Alerts",
    messagesUpdates: "Messages / Updates",
    emailNotifications: "Email Notifications",
    pushNotifications: "Push Notifications",
    security: "Security & Privacy",
    twoFactor: "Two-Factor Authentication",
    sessionTimeout: "Auto Logout Timeout",
    dataPrivacy: "Data Privacy",
    privacyDesc: "Control how your data is used and stored",
    managePrivacy: "Manage Privacy Settings",
    savePreferences: "Save All Settings",
    preferences_saved: "✅ Settings saved successfully!",
    password_change: "Redirecting to Change Password...",
    enabled: "Enabled",
    disabled: "Disabled",
    minutes: "minutes",
    accountActivity: "Recent Account Activity",
    lastLogin: "Last Login",
    deviceInfo: "Device Info",
    ipAddress: "IP Address",
  },
  Hindi: {
    title: "उपयोगकर्ता सेटिंग्स",
    accountDetails: "खाता विवरण",
    name: "नाम",
    userId: "उपयोगकर्ता आईडी",
    department: "विभाग",
    role: "भूमिका",
    changePassword: "पासवर्ड बदलें",
    contactNote: "नोट: नाम, विभाग या भूमिका में परिवर्तन के लिए व्यवस्थापक/HR से संपर्क करें।",
    preferences: "प्राथमिकताएं",
    theme: "थीम",
    light: "लाइट",
    dark: "डार्क",
    language: "भाषा",
    timezone: "समय क्षेत्र",
    notifications: "सूचना प्राथमिकताएं",
    generalAlerts: "सामान्य अलर्ट",
    incidentAlerts: "घटना अलर्ट",
    messagesUpdates: "संदेश / अपडेट",
    emailNotifications: "ईमेल सूचनाएं",
    pushNotifications: "पुश सूचनाएं",
    security: "सुरक्षा और गोपनीयता",
    twoFactor: "दो-कारक प्रमाणीकरण",
    sessionTimeout: "ऑटो लॉगआउट टाइमआउट",
    dataPrivacy: "डेटा गोपनीयता",
    privacyDesc: "नियंत्रित करें कि आपका डेटा कैसे उपयोग और संग्रहीत किया जाता है",
    managePrivacy: "गोपनीयता सेटिंग्स प्रबंधित करें",
    savePreferences: "सभी सेटिंग्स सहेजें",
    preferences_saved: "✅ सेटिंग्स सफलतापूर्वक सहेजी गईं!",
    password_change: "पासवर्ड बदलें पर रीडायरेक्ट कर रहे हैं...",
    enabled: "सक्षम",
    disabled: "अक्षम",
    minutes: "मिनट",
    accountActivity: "हाल की खाता गतिविधि",
    lastLogin: "अंतिम लॉगिन",
    deviceInfo: "डिवाइस जानकारी",
    ipAddress: "IP पता",
  },
  Kannada: {
    title: "ಬಳಕೆದಾರ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    accountDetails: "ಖಾತೆ ವಿವರಗಳು",
    name: "ಹೆಸರು",
    userId: "ಬಳಕೆದಾರ ID",
    department: "ವಿಭಾಗ",
    role: "ಪಾತ್ರ",
    changePassword: "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ",
    contactNote: "ಗಮನಿಸಿ: ಹೆಸರು, ವಿಭಾಗ ಅಥವಾ ಪಾತ್ರದ ಬದಲಾವಣೆಗಳಿಗೆ ನಿರ್ವಾಹಕ/HR ಅನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    preferences: "ಆದ್ಯತೆಗಳು",
    theme: "ಥೀಮ್",
    light: "ಲೈಟ್",
    dark: "ಡಾರ್ಕ್",
    language: "ಭಾಷೆ",
    timezone: "ಸಮಯ ವಲಯ",
    notifications: "ಅಧಿಸೂಚನೆ ಆದ್ಯತೆಗಳು",
    generalAlerts: "ಸಾಮಾನ್ಯ ಎಚ್ಚರಿಕೆಗಳು",
    incidentAlerts: "ಘಟನೆ ಎಚ್ಚರಿಕೆಗಳು",
    messagesUpdates: "ಸಂದೇಶಗಳು / ನವೀಕರಣಗಳು",
    emailNotifications: "ಇಮೇಲ್ ಅಧಿಸೂಚನೆಗಳು",
    pushNotifications: "ಪುಶ್ ಅಧಿಸೂಚನೆಗಳು",
    security: "ಭದ್ರತೆ ಮತ್ತು ಗೋಪ್ಯತೆ",
    twoFactor: "ಎರಡು-ಅಂಶ ದೃಢೀಕರಣ",
    sessionTimeout: "ಸ್ವಯಂ ಲಾಗ್‌ಔಟ್ ಟೈಮ್‌ಔಟ್",
    dataPrivacy: "ಡೇಟಾ ಗೋಪ್ಯತೆ",
    privacyDesc: "ನಿಮ್ಮ ಡೇಟಾವನ್ನು ಹೇಗೆ ಬಳಸಲಾಗುತ್ತದೆ ಮತ್ತು ಸಂಗ್ರಹಿಸಲಾಗುತ್ತದೆ ಎಂಬುದನ್ನು ನಿಯಂತ್ರಿಸಿ",
    managePrivacy: "ಗೋಪ್ಯತೆ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
    savePreferences: "ಎಲ್ಲಾ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ",
    preferences_saved: "✅ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!",
    password_change: "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಲು ಮರುನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ...",
    enabled: "ಸಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ",
    disabled: "ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಲಾಗಿದೆ",
    minutes: "ನಿಮಿಷಗಳು",
    accountActivity: "ಇತ್ತೀಚಿನ ಖಾತೆ ಚಟುವಟಿಕೆ",
    lastLogin: "ಕೊನೆಯ ಲಾಗಿನ್",
    deviceInfo: "ಸಾಧನ ಮಾಹಿತಿ",
    ipAddress: "IP ವಿಳಾಸ",
  },
};

export default function Settings() {
  // --------- Account Info ---------
  const [accountInfo, setAccountInfo] = useState({
    name: "",
    userId: "",
    department: "",
    role: "",
    email: "",
    phoneNumber: "",
    joinDate: "",
  });

  // --------- Preferences ---------
  const [preferences, setPreferences] = useState({
    theme: "dark",
    language: "English",
    timezone: "Asia/Kolkata",
  });

  // --------- Notifications ---------
  const [notifications, setNotifications] = useState({
    general: true,
    incidents: true,
    messages: false,
    email: true,
    push: true,
  });

  // --------- Security Settings ---------
  const [security, setSecurity] = useState({
    twoFactor: false,
    sessionTimeout: 30,
  });

  // --------- Activity Info ---------
  const [activity, setActivity] = useState({
    lastLogin: "",
    device: "",
    ipAddress: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const token = localStorage.getItem("token");

  // Get current translations
  const t = translations[preferences.language] || translations.English;

  // Load from localStorage and fetch from API on mount
  useEffect(() => {
    const storedPrefs = localStorage.getItem("userPreferences");
    const storedNotifs = localStorage.getItem("userNotifications");
    const storedSecurity = localStorage.getItem("userSecurity");
    const storedAccount = JSON.parse(localStorage.getItem("user")) || {};

    if (storedPrefs) setPreferences(JSON.parse(storedPrefs));
    if (storedNotifs) setNotifications(JSON.parse(storedNotifs));
    if (storedSecurity) setSecurity(JSON.parse(storedSecurity));

    // Load account info
    if (storedAccount) {
      setAccountInfo({
        name: storedAccount.name || "",
        userId: storedAccount.userId || storedAccount.id || "",
        department: storedAccount.department || "N/A",
        role: storedAccount.role || "user",
        email: storedAccount.email || "",
        phoneNumber: storedAccount.phoneNumber || "",
        joinDate: storedAccount.joinDate || new Date().toISOString(),
      });
    }

    // Simulate activity data (in real app, fetch from API)
    setActivity({
      lastLogin: new Date().toISOString(),
      device: navigator.userAgent.includes("Mobile") ? "Mobile Device" : "Desktop",
      ipAddress: "192.168.1.1", // Would come from backend
    });

    // Fetch user data from API if available
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    if (!token) return;

    try {
      const res = await axios.get(`${API_BASE_URL}/api/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data) {
        setAccountInfo((prev) => ({
          ...prev,
          ...res.data,
        }));
        localStorage.setItem("user", JSON.stringify(res.data));
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  };

  // --------- Apply theme in real-time ---------
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", preferences.theme);
    localStorage.setItem("userPreferences", JSON.stringify(preferences));
  }, [preferences]);

  // --------- Handlers ---------
  const handlePrefChange = (e) => {
    const { name, value } = e.target;
    setPreferences((prev) => ({ ...prev, [name]: value }));
  };

  const handleNotifToggle = (e) => {
    const { name, checked } = e.target;
    setNotifications((prev) => ({ ...prev, [name]: checked }));
  };

  const handleSecurityChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSecurity((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSavePreferences = async () => {
    setLoading(true);
    setMessage("");

    try {
      // Save to localStorage
      localStorage.setItem("userPreferences", JSON.stringify(preferences));
      localStorage.setItem("userNotifications", JSON.stringify(notifications));
      localStorage.setItem("userSecurity", JSON.stringify(security));

      // Save to backend if available
      if (token) {
        await axios.put(
          `${API_BASE_URL}/api/user/settings`,
          {
            preferences,
            notifications,
            security,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }

      setMessage(t.preferences_saved);
      setMessageType("success");

      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error saving settings:", err);
      setMessage("❌ Failed to save settings. Please try again.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = () => {
    setMessage(t.password_change);
    setMessageType("info");
    setTimeout(() => {
      // Redirect to password change page or open modal
      window.location.href = "/change-password";
    }, 1500);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString(preferences.language === "English" ? "en-US" : "en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString(preferences.language === "English" ? "en-US" : "en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1>⚙️ {t.title}</h1>
      </div>

      {message && (
        <div className={`settings-message message-${messageType}`}>
          {message}
          <button onClick={() => setMessage("")}>✕</button>
        </div>
      )}

      <div className="settings-grid">
        {/* Account Details */}
        <div className="settings-card account-card">
          <div className="card-header">
            <h2>👤 {t.accountDetails}</h2>
          </div>
          <div className="card-content">
            <div className="info-grid">
              <div className="info-item">
                <label>{t.name}</label>
                <p className="info-value">{accountInfo.name || "N/A"}</p>
              </div>
              <div className="info-item">
                <label>{t.userId}</label>
                <p className="info-value">#{accountInfo.userId || "N/A"}</p>
              </div>
              <div className="info-item">
                <label>{t.department}</label>
                <p className="info-value">{accountInfo.department || "N/A"}</p>
              </div>
              <div className="info-item">
                <label>{t.role}</label>
                <p className="info-value role-badge">{accountInfo.role || "N/A"}</p>
              </div>
              {accountInfo.email && (
                <div className="info-item">
                  <label>📧 Email</label>
                  <p className="info-value">{accountInfo.email}</p>
                </div>
              )}
              {accountInfo.phoneNumber && (
                <div className="info-item">
                  <label>📱 Phone</label>
                  <p className="info-value">{accountInfo.phoneNumber}</p>
                </div>
              )}
            </div>

            <button onClick={handleChangePassword} className="btn btn-primary btn-password">
              🔒 {t.changePassword}
            </button>

            <p className="note-text">{t.contactNote}</p>
          </div>
        </div>

        {/* Preferences */}
        <div className="settings-card preferences-card">
          <div className="card-header">
            <h2>🎨 {t.preferences}</h2>
          </div>
          <div className="card-content">
            <div className="form-grid">
              <div className="form-group">
                <label>
                  <span className="label-icon">🌓</span>
                  {t.theme}
                </label>
                <select name="theme" value={preferences.theme} onChange={handlePrefChange}>
                  <option value="light">{t.light}</option>
                  <option value="dark">{t.dark}</option>
                </select>
              </div>

              <div className="form-group">
                <label>
                  <span className="label-icon">🌍</span>
                  {t.language}
                </label>
                <select name="language" value={preferences.language} onChange={handlePrefChange}>
                  <option value="English">English</option>
                  <option value="Hindi">हिन्दी (Hindi)</option>
                  <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>

              <div className="form-group">
                <label>
                  <span className="label-icon">🕐</span>
                  {t.timezone}
                </label>
                <select name="timezone" value={preferences.timezone} onChange={handlePrefChange}>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="settings-card notifications-card">
          <div className="card-header">
            <h2>🔔 {t.notifications}</h2>
          </div>
          <div className="card-content">
            <div className="toggle-list">
              <label className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-icon">📢</span>
                  <div>
                    <span className="toggle-label">{t.generalAlerts}</span>
                    <span className="toggle-desc">System-wide announcements</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  name="general"
                  checked={notifications.general}
                  onChange={handleNotifToggle}
                />
                <span className="toggle-switch"></span>
              </label>

              <label className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-icon">🚨</span>
                  <div>
                    <span className="toggle-label">{t.incidentAlerts}</span>
                    <span className="toggle-desc">Critical incident updates</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  name="incidents"
                  checked={notifications.incidents}
                  onChange={handleNotifToggle}
                />
                <span className="toggle-switch"></span>
              </label>

              <label className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-icon">💬</span>
                  <div>
                    <span className="toggle-label">{t.messagesUpdates}</span>
                    <span className="toggle-desc">Direct messages and updates</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  name="messages"
                  checked={notifications.messages}
                  onChange={handleNotifToggle}
                />
                <span className="toggle-switch"></span>
              </label>

              <label className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-icon">📧</span>
                  <div>
                    <span className="toggle-label">{t.emailNotifications}</span>
                    <span className="toggle-desc">Receive updates via email</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  name="email"
                  checked={notifications.email}
                  onChange={handleNotifToggle}
                />
                <span className="toggle-switch"></span>
              </label>

              <label className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-icon">📱</span>
                  <div>
                    <span className="toggle-label">{t.pushNotifications}</span>
                    <span className="toggle-desc">Browser push notifications</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="toggle-checkbox"
                  name="push"
                  checked={notifications.push}
                  onChange={handleNotifToggle}
                />
                <span className="toggle-switch"></span>
              </label>
            </div>
          </div>
        </div>

        {/* Security & Privacy */}
        <div className="settings-card security-card">
          <div className="card-header">
            <h2>🔐 {t.security}</h2>
          </div>
          <div className="card-content">
            <div className="security-list">
              <div className="security-item">
                <div className="security-info">
                  <span className="security-icon">🛡️</span>
                  <div>
                    <span className="security-label">{t.twoFactor}</span>
                    <span className="security-desc">Add an extra layer of security</span>
                  </div>
                </div>
                <span className={`status-badge ${security.twoFactor ? "enabled" : "disabled"}`}>
                  {security.twoFactor ? t.enabled : t.disabled}
                </span>
              </div>

              <div className="form-group">
                <label>
                  <span className="label-icon">⏰</span>
                  {t.sessionTimeout}
                </label>
                <select
                  name="sessionTimeout"
                  value={security.sessionTimeout}
                  onChange={handleSecurityChange}
                >
                  <option value="15">15 {t.minutes}</option>
                  <option value="30">30 {t.minutes}</option>
                  <option value="60">60 {t.minutes}</option>
                  <option value="120">120 {t.minutes}</option>
                </select>
              </div>

              <div className="security-item privacy-item">
                <div className="security-info">
                  <span className="security-icon">🔒</span>
                  <div>
                    <span className="security-label">{t.dataPrivacy}</span>
                    <span className="security-desc">{t.privacyDesc}</span>
                  </div>
                </div>
                <button className="btn btn-secondary btn-sm">
                  {t.managePrivacy}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Account Activity */}
        <div className="settings-card activity-card">
          <div className="card-header">
            <h2>📊 {t.accountActivity}</h2>
          </div>
          <div className="card-content">
            <div className="activity-list">
              <div className="activity-item">
                <span className="activity-icon">🕐</span>
                <div>
                  <span className="activity-label">{t.lastLogin}</span>
                  <span className="activity-value">{formatDateTime(activity.lastLogin)}</span>
                </div>
              </div>

              <div className="activity-item">
                <span className="activity-icon">💻</span>
                <div>
                  <span className="activity-label">{t.deviceInfo}</span>
                  <span className="activity-value">{activity.device}</span>
                </div>
              </div>

              <div className="activity-item">
                <span className="activity-icon">🌐</span>
                <div>
                  <span className="activity-label">{t.ipAddress}</span>
                  <span className="activity-value">{activity.ipAddress}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="save-section">
        <button
          onClick={handleSavePreferences}
          className="btn btn-save"
          disabled={loading}
        >
          {loading ? "⏳ Saving..." : `💾 ${t.savePreferences}`}
        </button>
      </div>
    </div>
  );
}


