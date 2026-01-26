import API_BASE_URL from '../../config';
import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import '../css/VisitorRegistration.css';

const VisitorRegistration = () => {
    const [formData, setFormData] = useState({
        name: '',
        idType: '',
        idNumber: '',
        email: '',
        purpose: ''
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await axios.post('${API_BASE_URL}/api/visitor/register-web', formData);
            toast.success(res.data.message);
            setFormData({ name: '', idType: '', idNumber: '', email: '', purpose: '' });
        } catch (err) {
            toast.error(err.response?.data?.error || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="visitor-registration-page">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="form-container"
            >
                <h2>Visitor Entry Request</h2>
                <p className="subtitle">Please fill in your details for campus entry approval</p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter your full name"
                    />

                    <select
                        required
                        value={formData.idType}
                        onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
                    >
                        <option value="" disabled>Select ID Type</option>
                        <option value="Aadhaar">Aadhaar</option>
                        <option value="Driving License">Driving License</option>
                        <option value="PAN Card">PAN Card</option>
                        <option value="Voter ID">Voter ID</option>
                    </select>

                    <input
                        type="text"
                        required
                        value={formData.idNumber}
                        onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                        placeholder="Enter ID Number"
                    />

                    <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Enter your email"
                    />

                    <textarea
                        required
                        value={formData.purpose}
                        onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                        placeholder="Describe the purpose of your visit"
                        rows="4"
                    />

                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Submitting..." : (
                            <>
                                Submit Request <ChevronRight size={20} />
                            </>
                        )}
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

export default VisitorRegistration;



