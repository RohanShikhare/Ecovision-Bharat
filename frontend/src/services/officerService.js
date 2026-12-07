import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function authHeaders() {
  const token = localStorage.getItem('accessToken');
  if (!token) {
    throw { error: 'Not authenticated' };
  }
  return { Authorization: `Bearer ${token}` };
}

export const officerService = {
  async getDashboardStats() {
    try {
      const response = await axios.get(`${API_URL}/officers/dashboard-stats`, {
        headers: authHeaders(),
      });
      return response.data.stats;
    } catch (error) {
      throw error.response?.data || error || { error: 'Failed to load dashboard stats' };
    }
  },

  async getAllReports() {
    try {
      const response = await axios.get(`${API_URL}/officers/all-reports`, {
        headers: authHeaders(),
      });
      return response.data.reports || [];
    } catch (error) {
      throw error.response?.data || error || { error: 'Failed to load officer reports' };
    }
  },

  async getWorkers() {
    try {
      const response = await axios.get(`${API_URL}/officers/workers`, {
        headers: authHeaders(),
      });
      return response.data.workers || [];
    } catch (error) {
      throw error.response?.data || error || { error: 'Failed to load sanitation workers' };
    }
  },

  async verifyReport(reportId, verified, comments) {
    try {
      const response = await axios.post(
        `${API_URL}/officers/${reportId}/verify`,
        { verified, comments },
        { headers: authHeaders() }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error || { error: 'Verification failed' };
    }
  },

  async updateReportStatus(reportId, status, comments) {
    try {
      const response = await axios.patch(
        `${API_URL}/officers/${reportId}/status`,
        { status, comments },
        { headers: authHeaders() }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error || { error: 'Status update failed' };
    }
  },

  async assignWorker(reportId, workerId, notes) {
    try {
      const response = await axios.post(
        `${API_URL}/officers/${reportId}/assign-worker`,
        { workerId, notes },
        { headers: authHeaders() }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error || { error: 'Worker assignment failed' };
    }
  },

  async resolveFromWorker(reportId, comments) {
    try {
      const response = await axios.patch(
        `${API_URL}/officers/${reportId}/resolve-from-worker`,
        { comments },
        { headers: authHeaders() }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error || { error: 'Resolve action failed' };
    }
  },
};
