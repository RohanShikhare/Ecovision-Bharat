import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { authService } from '../services/authService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

export function RoleSelection() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    if (!storedUser) {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    // Default to citizen role
    setSelectedRole(storedUser.role);
  }, [navigate]);

  const roles = [
    {
      id: 'citizen',
      label: 'Citizen',
      description: 'Report waste and track your impact',
      icon: '👤',
      needsPassword: false,
      color: 'green',
    },
    {
      id: 'officer',
      label: 'Ward Officer',
      description: 'Verify reports and manage cleanups',
      icon: '👮',
      needsPassword: true,
      color: 'blue',
    },
    {
      id: 'sanitation_worker',
      label: 'Sanitation Worker',
      description: 'View assigned requests and upload after-cleaning proof',
      icon: '🧹',
      needsPassword: true,
      color: 'teal',
    },
    {
      id: 'commissioner',
      label: 'Commissioner',
      description: 'Oversee ward operations and analytics',
      icon: '👔',
      needsPassword: true,
      color: 'purple',
    },
    {
      id: 'admin',
      label: 'Admin',
      description: 'System administration and settings',
      icon: '⚙️',
      needsPassword: true,
      color: 'red',
    },
  ];

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    setPassword('');
    setError('');
  };

  const handleConfirm = async () => {
    try {
      setError('');
      setLoading(true);

      if (!selectedRole) {
        setError('Please select a role');
        return;
      }

      const selectedRoleObj = roles.find((r) => r.id === selectedRole);

      // Citizen role doesn't need password
      if (selectedRole === 'citizen') {
        // Update user object with confirmed role
        const updatedUser = { ...user, role: 'citizen' };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userRole', 'citizen');
        navigate('/dashboard/citizen');
        return;
      }

      // For non-citizen roles, verify password
      if (selectedRoleObj.needsPassword && !password) {
        setError(`Enter password for ${selectedRoleObj.label} access`);
        return;
      }

      // Verify role password with backend
      const token = localStorage.getItem('accessToken');
      const response = await axios.post(
        `${API_URL}/auth/verify-role-password`,
        {
          role: selectedRole,
          password,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 200) {
        // Update user object with confirmed role
        const updatedUser = { ...user, role: selectedRole };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userRole', selectedRole);

        // Redirect based on role
        if (selectedRole === 'officer' || selectedRole === 'commissioner') {
          navigate('/dashboard/officer');
        } else if (selectedRole === 'sanitation_worker') {
          navigate('/dashboard/sanitation-worker');
        } else if (selectedRole === 'admin') {
          navigate('/dashboard/admin');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Role verification failed');
      console.error('Role selection error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-dark-900 mb-2">Select Your Role</h1>
          <p className="text-dark-600">
            Welcome, <span className="font-semibold">{user?.full_name}</span>! Choose how you'd like to access the EcoVision Bharat platform.
          </p>
        </div>

        {/* Role Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {roles.map((role) => (
            <div
              key={role.id}
              onClick={() => handleRoleSelect(role.id)}
              className={`p-6 rounded-lg border-2 cursor-pointer transition-all ${
                selectedRole === role.id
                  ? `border-${role.color}-600 bg-${role.color}-50 shadow-lg scale-105`
                  : 'border-dark-200 bg-white hover:border-dark-300 hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="text-5xl">{role.icon}</div>
                {selectedRole === role.id && (
                  <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center">
                    ✓
                  </div>
                )}
              </div>
              <h3 className="text-xl font-bold text-dark-900 mb-2">{role.label}</h3>
              <p className="text-sm text-dark-600">{role.description}</p>
              {role.needsPassword && (
                <div className="mt-3 inline-block px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full">
                  🔐 Password Required
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Password Input (if selected role needs it) */}
        {selectedRole && selectedRole !== 'citizen' && (
          <div className="mb-8 p-6 bg-white rounded-lg border border-dark-200">
            <label className="block text-sm font-bold text-dark-900 mb-3">
              Enter {roles.find((r) => r.id === selectedRole)?.label} Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter role access password"
                className="w-full px-4 py-3 border border-dark-300 rounded-lg focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-500 hover:text-dark-700"
              >
                {showPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
            <p className="text-xs text-dark-500 mt-2">
              Password is case-sensitive
              {IS_OFFLINE_MODE && (
                <span className="ml-2 text-amber-700 font-semibold">
                  (Offline demo password: {
                    {
                      officer: 'officer123',
                      sanitation_worker: 'sanitation123',
                      commissioner: 'commissioner123',
                      admin: 'admin123',
                    }[selectedRole]
                  })
                </span>
              )}
            </p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700 font-medium">🔴 {error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={() => {
              authService.logout();
              navigate('/login');
            }}
            className="flex-1 px-6 py-3 border-2 border-dark-300 text-dark-700 rounded-lg font-bold hover:bg-dark-50 transition-colors"
          >
            ← Back to Login
          </button>

          <button
            onClick={handleConfirm}
            disabled={!selectedRole || loading}
            className="flex-1 px-6 py-3 bg-gradient-primary hover:opacity-90 text-white rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Verifying...
              </>
            ) : (
              <>
                Continue as {roles.find((r) => r.id === selectedRole)?.label}
                →
              </>
            )}
          </button>
        </div>

        {/* Footer Info */}
        <div className="mt-12 p-6 bg-primary-50 border border-primary-200 rounded-lg text-center">
          <p className="text-sm text-dark-700">
            <span className="font-semibold">Note:</span> Officer, Commissioner, and Admin roles require access passwords. Contact your administrator if you need access.
          </p>
        </div>
      </div>
    </div>
  );
}
