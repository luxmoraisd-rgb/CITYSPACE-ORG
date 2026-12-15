import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

export const vendorAxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_VENDOR_API_BASE_URL || '/vendor-api',
});

axiosInstance.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem('cityspace_user') || 'null');
    const token = user?.token || user?.accessToken || user?.jwt;

    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Continue without a token if stored auth data is invalid.
  }

  return config;
});

export default axiosInstance;
