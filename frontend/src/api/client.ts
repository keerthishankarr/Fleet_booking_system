import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to handle API responses
apiClient.interceptors.response.use(
  (response) => {
    // Extract data from the success wrapper
    if (response.data.success) {
      return response.data.data;
    }
    return response.data;
  },
  (error) => {
    // Handle errors
    if (error.response?.data) {
      const errorData = error.response.data;
      throw new Error(errorData.error || 'An error occurred');
    }
    throw error;
  }
);

export default apiClient;
