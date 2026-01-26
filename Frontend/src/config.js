// Configuration for Frontend
const API_BASE_URL = 
  process.env.REACT_APP_API_URL || 
  (window.location.hostname === 'localhost' ? '${API_BASE_URL}' : '');

export default API_BASE_URL;



