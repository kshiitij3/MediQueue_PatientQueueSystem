// src/services/api.js
import axios from "axios";

export const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:8001";

export const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `${SERVER_URL}/api`
});
