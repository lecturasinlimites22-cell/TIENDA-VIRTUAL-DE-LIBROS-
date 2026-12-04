import axios from 'axios';
import API_BASE from '../../services/api.js';

const api = axios.create({
    baseURL: API_BASE,
})
export default api;
