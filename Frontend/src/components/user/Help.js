import API_BASE_URL from '../../config';
import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import '../css/Help.css';

export default function Help({ currentUser }) {
  const [panicDetails, setPanicDetails] = useState('');
  const [sending, setSending] = useState(false);

  const handlePanic = async () => {
    if (!currentUser) {
      toast.error('❌ You must be logged in to send alerts.');
      return;
    }

    if (!currentUser.user_id) {
      toast.error('❌ User ID not found. Please log in again.');
      return;
    }

    setSending(true);

    try {
      const panicData = {
        user_id: currentUser.user_id,
        name: currentUser.name || 'Unknown User',
        department: currentUser.department || 'Unknown', // ✅ Get from currentUser
        details: panicDetails || 'Emergency - Panic button pressed',
        location: 'Campus Entrance'
      };

      console.log('📤 Sending panic alert with data:', panicData); // Debug log

      const res = await axios.post(
        '${API_BASE_URL}/api/help/panic',
        panicData
      );

      if (res.data.success) {
        toast.success('🚨 Panic alert sent to admins!');
        setPanicDetails('');
      } else {
        toast.error('❌ Failed to send panic alert!');
      }
    } catch (err) {
      console.error('Panic alert error:', err);
      toast.error('❌ Error sending panic alert!');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="help-container p-4 max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold mb-6 text-center">Help & Emergency</h2>

      {/* Panic Section */}
      <div className="panic-section text-center mb-8">
        <button
          onClick={handlePanic}
          disabled={sending}
          className={`panic-btn ${sending ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {sending ? '⏳ Sending...' : '🚨 EMERGENCY ALERT'}
        </button>
        <textarea
          placeholder="Add details (optional)"
          value={panicDetails}
          onChange={(e) => setPanicDetails(e.target.value)}
          className="panic-textarea mt-4 w-full p-2 border rounded"
          disabled={sending}
        />
        {/* Display current user info */}
        {currentUser && (
          <div className="user-info-display mt-4" style={{
            background: 'rgba(59, 130, 246, 0.1)',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '13px',
            color: '#cbd5e1'
          }}>
            <p>📍 Logged in as: <strong>{currentUser.name}</strong> ({currentUser.user_id})</p>
            <p>🏢 Department: <strong>{currentUser.department || 'Unknown'}</strong></p>
          </div>
        )}
      </div>

      {/* FAQ Section */}
      <div className="faq-section mb-8">
        <h3 className="text-2xl font-semibold mb-2">FAQ / Common Issues</h3>
        <ul className="list-disc pl-5">
          <li>Forgot password? Contact IT Support.</li>
          <li>Face not recognized? Visit registration desk.</li>
          <li>Report non-emergency? Use "Incidents" page.</li>
        </ul>
      </div>

      {/* Contact Section */}
      <div className="contact-section mb-8">
        <h3 className="text-2xl font-semibold mb-2">Contact Support</h3>
        <p>Campus Security: +91-9876543210 / security@campus.com</p>
        <p>IT Support: +91-9876501234 / it-support@campus.com</p>
      </div>
    </div>
  );
}


