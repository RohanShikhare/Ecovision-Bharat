import axios from 'axios';
import { supabase } from './supabaseClient';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const authService = {
  async signup(email, password, fullName) {
    try {
      const response = await axios.post(`${API_URL}/auth/signup`, {
        email,
        password,
        full_name: fullName,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Signup failed' };
    }
  },

  async login(email, password) {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password,
      });

      // Store session in localStorage
      localStorage.setItem('accessToken', response.data.accessToken);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('session', JSON.stringify(response.data.session));

      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Login failed' };
    }
  },

  // Google OAuth Login
  async loginWithGoogle() {
    try {
      const redirectUrl = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
        },
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      throw { error: error.message || 'Google login failed' };
    }
  },

  // Handle OAuth callback
  async handleOAuthCallback() {
    try {
      // Get the current session (includes hash-based auth from OAuth redirect)
      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      const session = data?.session;

      if (session) {
        // Get user info from session
        const user = session.user;
        
        if (!user) throw new Error('No user data in session');

        // Store session in localStorage
        localStorage.setItem('accessToken', session.access_token);
        const userData = {
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email.split('@')[0],
          role: user.user_metadata?.role || 'citizen', // Use role from metadata if available, otherwise default
          avatar: user.user_metadata?.avatar_url,
        };
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('session', JSON.stringify(session));

        return { success: true, user };
      } else {
        throw new Error('No session found. OAuth authentication may have failed.');
      }
    } catch (error) {
      console.error('OAuth callback error:', error);
      throw { error: error.message || 'Callback handling failed' };
    }
  },

  async logout() {
    if (!supabase?.isOffline) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    localStorage.removeItem('session');
    localStorage.removeItem('userRole');
    return { message: 'Logout successful' };
  },

  async getOfflineAccounts() {
    try {
      const response = await axios.get(`${API_URL}/auth/offline-accounts`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to load offline demo accounts' };
    }
  },

  async resetOfflineData() {
    try {
      const response = await axios.post(`${API_URL}/auth/offline-reset`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to reset offline demo data' };
    }
  },

  async verifyRolePassword(role, password) {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'Not authenticated' };
      }
      const response = await axios.post(
        `${API_URL}/auth/verify-role-password`,
        { role, password },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error || { error: 'Role verification failed' };
    }
  },

  async getProfile() {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw { error: 'No token found' };
      }

      const response = await axios.get(`${API_URL}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Failed to fetch profile' };
    }
  },

  getStoredUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  getStoredToken() {
    return localStorage.getItem('accessToken');
  },

  isAuthenticated() {
    return !!localStorage.getItem('accessToken');
  },
};
