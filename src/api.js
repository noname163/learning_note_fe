import axios from 'axios';

export default axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8081/api',
  withCredentials: true,
});
