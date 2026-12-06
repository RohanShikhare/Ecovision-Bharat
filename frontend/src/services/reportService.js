import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read selected image file'));
    reader.readAsDataURL(file);
  });
}

export const reportService = {
  // Convert coordinates to readable address
  async reverseGeocode(latitude, longitude) {
    try {
      if (IS_OFFLINE_MODE) {
        // Live Nominatim reverse geocoding disabled in offline mode:
        // const response = await axios.get('https://nominatim.openstreetmap.org/reverse', ...);
        return `Offline Ward Area (${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)})`;
      }

      const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
        params: {
          format: 'jsonv2',
          lat: latitude,
          lon: longitude,
          addressdetails: 1,
        },
      });

      const address = response.data?.display_name;
      return address || null;
    } catch (error) {
      console.warn('Reverse geocoding failed:', error.message);
      return null;
    }
  },

  // Upload image (local offline backend upload in offline mode; Cloudinary otherwise)
  async uploadImage(file) {
    try {
      if (IS_OFFLINE_MODE || !CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
        // Live Cloudinary upload disabled in offline mode:
        // await axios.post(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, formData);
        const token = localStorage.getItem('accessToken');
        const dataUrl = await readFileAsDataUrl(file);
        const response = await axios.post(
          `${API_URL}/reports/upload-offline`,
          { dataUrl, filename: file.name },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data.url;
      }

      console.log('Uploading to Cloudinary:', {
        cloudName: CLOUDINARY_CLOUD_NAME,
        preset: CLOUDINARY_UPLOAD_PRESET,
        fileName: file.name,
        fileSize: file.size,
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

      const response = await axios.post(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        formData
        // Don't set Content-Type header - let axios/browser handle it
      );

      console.log('Cloudinary response:', response.data);
      if (!response.data.secure_url) {
        throw new Error('No URL returned from Cloudinary');
      }

      return response.data.secure_url;
    } catch (error) {
      console.error('Image upload error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw { error: error.response?.data?.error?.message || error.response?.data?.error || error.message || 'Image upload failed' };
    }
  },

  // Submit waste report
  async submitReport(imageUrl, description, latitude, longitude, address) {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }

      const response = await axios.post(
        `${API_URL}/reports/submit`,
        {
          imageUrl,
          description,
          latitude,
          longitude,
          address,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Report submission failed' };
    }
  },

  // Get user's reports
  async getUserReports() {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }

      const response = await axios.get(`${API_URL}/reports/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data.reports;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch reports' };
    }
  },

  // Get all reports (for officers)
  async getAllReports() {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }

      const response = await axios.get(`${API_URL}/reports/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data.reports;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch reports' };
    }
  },

  // Update report status
  async updateReportStatus(reportId, status) {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }

      const response = await axios.patch(
        `${API_URL}/reports/${reportId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to update report status' };
    }
  },

  // Get GPS coordinates
  async getGPS() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject({ error: 'Geolocation not supported by your browser' });
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.warn('GPS error:', error.message);
          reject({ error: 'GPS access denied. Please enable location services.' });
        }
      );
    });
  },

  // Get user statistics
  async getUserStats() {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }

      const response = await axios.get(`${API_URL}/stats/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data.stats;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch statistics' };
    }
  },

  async getSanitationAssignments() {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_URL}/sanitation/my-assignments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.assignments || [];
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch assignments' };
    }
  },

  async startSanitationWork(workOrderId) {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.patch(
        `${API_URL}/sanitation/work-orders/${workOrderId}/start`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to start work' };
    }
  },

  async completeSanitationWork(workOrderId, afterImageUrl, completionNotes) {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.patch(
        `${API_URL}/sanitation/work-orders/${workOrderId}/complete`,
        { afterImageUrl, completionNotes },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to mark work complete' };
    }
  },

  async getSanitationWorkers() {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_URL}/officers/workers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.workers || [];
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch workers' };
    }
  },

  async assignWorker(reportId, workerId, notes) {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.post(
        `${API_URL}/officers/${reportId}/assign-worker`,
        { workerId, notes },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to assign worker' };
    }
  },

  async resolveAfterWorkerCompletion(reportId, comments) {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.patch(
        `${API_URL}/officers/${reportId}/resolve-from-worker`,
        { comments },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to resolve report' };
    }
  },

  async getNotifications() {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_URL}/notifications/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.notifications || [];
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch notifications' };
    }
  },

  async markNotificationRead(notificationId) {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.patch(
        `${API_URL}/notifications/${notificationId}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data.notification;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to update notification' };
    }
  },
};
