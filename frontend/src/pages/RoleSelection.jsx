import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Settings,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { authService } from '../services/authService';
import { Badge, BrandMark, Button, Card, CardContent, FormField, Input } from '../components/ui';
import { cn } from '../lib/utils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

const ROLES = [
  {
    id: 'citizen',
    label: 'Citizen',
    description: 'Report waste and track your impact',
    icon: User,
    needsPassword: false,
    spanClass: 'lg:col-span-2',
  },
  {
    id: 'officer',
    label: 'Ward Officer',
    description: 'Verify reports and manage cleanups',
    icon: ShieldCheck,
    needsPassword: true,
    spanClass: 'lg:col-span-2',
  },
  {
    id: 'sanitation_worker',
    label: 'Sanitation Worker',
    description: 'View assigned requests and upload after-cleaning proof',
    icon: Wrench,
    needsPassword: true,
    spanClass: 'lg:col-span-2',
  },
  {
    id: 'commissioner',
    label: 'Commissioner',
    description: 'Oversee ward operations and analytics',
    icon: Building2,
    needsPassword: true,
    spanClass: 'lg:col-span-3',
  },
  {
    id: 'admin',
    label: 'Admin',
    description: 'System administration and settings',
    icon: Settings,
    needsPassword: true,
    spanClass: 'lg:col-span-3',
  },
];

const OFFLINE_PASSWORD_HINTS = {
  officer: 'officer123',
  sanitation_worker: 'sanitation123',
  commissioner: 'commissioner123',
  admin: 'admin123',
};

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
    setSelectedRole(storedUser.role || 'citizen');
  }, [navigate]);

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    setPassword('');
    setError('');
  };

  const handleRadioKeyDown = (e, index) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = ROLES[(index + 1) % ROLES.length];
      handleRoleSelect(next.id);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = ROLES[(index - 1 + ROLES.length) % ROLES.length];
      handleRoleSelect(prev.id);
    }
  };

  const handleConfirm = async () => {
    try {
      setError('');
      setLoading(true);

      if (!selectedRole) {
        setError('Please select a role');
        return;
      }

      const selectedRoleObj = ROLES.find((r) => r.id === selectedRole);

      if (selectedRole === 'citizen') {
        const updatedUser = { ...user, role: 'citizen' };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userRole', 'citizen');
        navigate('/dashboard/citizen');
        return;
      }

      if (selectedRoleObj?.needsPassword && !password) {
        setError(`Enter password for ${selectedRoleObj.label} access`);
        return;
      }

      const token = localStorage.getItem('accessToken');
      const response = await axios.post(
        `${API_URL}/auth/verify-role-password`,
        { role: selectedRole, password },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.status === 200) {
        const updatedUser = { ...user, role: selectedRole };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userRole', selectedRole);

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

  const activeRoleObj = ROLES.find((r) => r.id === selectedRole);

  return (
    <div className="min-h-screen bg-paper text-ink px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-up">
        <div className="flex items-center justify-between">
          <BrandMark size="md" subtitle="Role Access" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              authService.logout();
              navigate('/login');
            }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Login</span>
          </Button>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-[32px] md:text-[40px] leading-[1.1] tracking-[-0.01em] text-ink">
            Select your role
          </h1>
          <p className="text-sm text-muted">
            Welcome, <span className="font-semibold text-ink">{user?.full_name || user?.name || 'User'}</span>. Choose how you want to access EcoVision Bharat.
          </p>
        </div>

        {/* Balanced 6-col grid on desktop (3 cards top row, 2 wider cards bottom row = no orphan card) */}
        <div
          role="radiogroup"
          aria-label="Workspace roles"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4"
        >
          {ROLES.map((role, index) => {
            const isSelected = selectedRole === role.id;
            const Icon = role.icon;
            return (
              <button
                key={role.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleRoleSelect(role.id)}
                onKeyDown={(e) => handleRadioKeyDown(e, index)}
                className={cn(
                  'text-left rounded-2xl border p-5 transition-colors duration-150 flex flex-col justify-between min-h-[140px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2',
                  role.spanClass,
                  isSelected
                    ? 'bg-forest-tint/70 border-forest shadow-card'
                    : 'bg-white border-edge hover:bg-subtle/50'
                )}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <span
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                      isSelected ? 'bg-forest text-paper' : 'bg-subtle text-forest'
                    )}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'w-5 h-5 rounded-full border flex items-center justify-center shrink-0',
                      isSelected
                        ? 'bg-forest border-forest text-paper'
                        : 'border-edge bg-white'
                    )}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-ink">{role.label}</h2>
                  <p className="text-xs text-muted mt-1 leading-relaxed">{role.description}</p>
                </div>

                {role.needsPassword && (
                  <div className="mt-3 pt-2">
                    <Badge tone="amber">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>Password required</span>
                    </Badge>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {activeRoleObj?.needsPassword && (
          <Card>
            <CardContent className="p-5 sm:p-6">
              <FormField
                id="role-access-password"
                label={`Enter ${activeRoleObj.label} access password`}
                hint={
                  IS_OFFLINE_MODE && OFFLINE_PASSWORD_HINTS[selectedRole]
                    ? `Password is case-sensitive. Offline demo password: ${OFFLINE_PASSWORD_HINTS[selectedRole]}`
                    : 'Password is case-sensitive.'
                }
                required
              >
                <div className="relative">
                  <Input
                    id="role-access-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter role access password"
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </FormField>
            </CardContent>
          </Card>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-between sm:items-center pt-1">
          <p className="text-xs text-muted">
            Officer, Sanitation Worker, Commissioner, and Admin roles require role access passwords.
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleConfirm}
            disabled={!selectedRole}
            loading={loading}
            className="sm:min-w-[220px]"
          >
            <span>
              {loading ? 'Verifying...' : `Continue as ${activeRoleObj?.label || 'Citizen'}`}
            </span>
            {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
