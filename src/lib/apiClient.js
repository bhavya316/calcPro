const axios = require('axios');

function createApiClient(token) {
  const client = axios.create({
    baseURL: process.env.BACKEND_ADMIN_API_URL || 'http://localhost:4000/api/admin',
    timeout: 10000
  });

  client.interceptors.request.use((config) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return client;
}

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Request failed.';
}

module.exports = {
  createApiClient,
  getErrorMessage
};
