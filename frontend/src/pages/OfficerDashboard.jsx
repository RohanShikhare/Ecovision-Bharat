import { useState, useEffect } from 'react';
import axios from 'axios';
import { Sidebar } from '../components/Sidebar';
import { reportService } from '../services/reportService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function OfficerDashboard() {
  const [stats, setStats] = useState({
    totalReports: 0,
    pendingReports: 0,
    verifiedReports: 0,
    inProgressReports: 0,
    resolvedReports: 0,
    highPriorityReports: 0,
    weeklyResolved: 0,
  });

  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('pending');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [sortBy, setSortBy] = useState('severity'); // 'severity', 'score', 'date'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc', 'desc'
  const [workers, setWorkers] = useState([]);
  const [selectedWorkerByReport, setSelectedWorkerByReport] = useState({});
  const [actionLoadingByReport, setActionLoadingByReport] = useState({});

  const isCoordinateAddress = (value) => {
    if (typeof value !== 'string') return false;
    return /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(value);
  };

  const enrichReportsWithAddress = async (items) => {
    return Promise.all(
      (items || []).map(async (report) => {
        const currentAddress = report.location_name || report.address || '';
        const needsReverseGeocoding = (!currentAddress || isCoordinateAddress(currentAddress)) && report.latitude && report.longitude;

        if (!needsReverseGeocoding) {
          return report;
        }

        const resolvedAddress = await reportService.reverseGeocode(report.latitude, report.longitude);
        return {
          ...report,
          location_name: resolvedAddress || currentAddress || 'Address unavailable',
        };
      })
    );
  };

  // Fetch dashboard stats and reports
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('accessToken');

        // Fetch stats
        const statsRes = await axios.get(`${API_URL}/officers/dashboard-stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(statsRes.data.stats);

        // Fetch all reports
        const reportsRes = await axios.get(`${API_URL}/officers/all-reports`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const reportsWithAddress = await enrichReportsWithAddress(reportsRes.data.reports);
        setReports(reportsWithAddress);
        applyFilter(reportsWithAddress, filter);

        const workersRes = await axios.get(`${API_URL}/officers/workers`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWorkers(workersRes.data.workers || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load dashboard');
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Re-apply sort when sortBy or sortOrder changes
  useEffect(() => {
    applyFilter(reports, filter);
  }, [sortBy, sortOrder]);

  // Apply filter and sort
  const applyFilter = (data, filterValue) => {
    let filtered;
    if (filterValue === 'all') {
      filtered = data;
    } else {
      filtered = data.filter((r) => r.status === filterValue);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let aVal, bVal;

      if (sortBy === 'severity') {
        // Severity order: critical > high > medium > low
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        aVal = severityOrder[a.ml_severity] || 0;
        bVal = severityOrder[b.ml_severity] || 0;
      } else if (sortBy === 'score') {
        aVal = a.scene_litter_score || 0;
        bVal = b.scene_litter_score || 0;
      } else if (sortBy === 'trash_count') {
        aVal = a.trash_count || 0;
        bVal = b.trash_count || 0;
      } else {
        // date
        aVal = new Date(a.created_at);
        bVal = new Date(b.created_at);
      }

      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });

    setFilteredReports(sorted);
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    applyFilter(reports, newFilter);
  };

  // Verify report
  const handleVerifyReport = async (reportId, verified) => {
    try {
      setVerifying(true);
      const token = localStorage.getItem('accessToken');

      await axios.post(
        `${API_URL}/officers/${reportId}/verify`,
        {
          verified,
          comments: verificationNotes,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Refresh data
      setShowVerificationModal(false);
      setVerificationNotes('');
      setSelectedReport(null);

      // Re-fetch reports and stats
      const reportsRes = await axios.get(`${API_URL}/officers/all-reports`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const reportsWithAddress = await enrichReportsWithAddress(reportsRes.data.reports);
      setReports(reportsWithAddress);
      applyFilter(reportsWithAddress, filter);

      // Re-fetch stats
      const statsRes = await axios.get(`${API_URL}/officers/dashboard-stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(statsRes.data.stats);
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  // Update report status
  const handleUpdateStatus = async (reportId, newStatus, notes) => {
    try {
      const token = localStorage.getItem('accessToken');

      await axios.patch(
        `${API_URL}/officers/${reportId}/status`,
        {
          status: newStatus,
          comments: notes,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Refresh data
      const reportsRes = await axios.get(`${API_URL}/officers/all-reports`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const reportsWithAddress = await enrichReportsWithAddress(reportsRes.data.reports);
      setReports(reportsWithAddress);
      applyFilter(reportsWithAddress, filter);
    } catch (err) {
      setError(err.response?.data?.error || 'Status update failed');
    }
  };

  const refreshDashboard = async () => {
    const token = localStorage.getItem('accessToken');

    const reportsRes = await axios.get(`${API_URL}/officers/all-reports`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const reportsWithAddress = await enrichReportsWithAddress(reportsRes.data.reports);
    setReports(reportsWithAddress);
    applyFilter(reportsWithAddress, filter);

    const statsRes = await axios.get(`${API_URL}/officers/dashboard-stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setStats(statsRes.data.stats);
  };

  const handleAssignWorker = async (reportId) => {
    try {
      const workerId = selectedWorkerByReport[reportId];
      if (!workerId) {
        setError('Please select a sanitation worker before assignment.');
        return;
      }

      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: true }));
      await reportService.assignWorker(reportId, workerId, 'Assigned from officer dashboard');
      await refreshDashboard();
    } catch (err) {
      console.error('Assign worker failed:', {
        error: err,
        response: err?.response?.data,
        status: err?.response?.status,
      });
      setError(err.error || err.response?.data?.error || 'Worker assignment failed');
    } finally {
      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: false }));
    }
  };

  const handleResolveWithAfterImage = async (reportId) => {
    try {
      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: true }));
      await reportService.resolveAfterWorkerCompletion(reportId, 'Resolved after comparing before/after images');
      await refreshDashboard();
    } catch (err) {
      setError(err.error || err.response?.data?.error || 'Resolve action failed');
    } finally {
      setActionLoadingByReport((prev) => ({ ...prev, [reportId]: false }));
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '⏳ Pending' },
      verified: { bg: 'bg-blue-100', text: 'text-blue-800', label: '✓ Verified' },
      in_progress: { bg: 'bg-purple-100', text: 'text-purple-800', label: '🔨 In Progress' },
      resolved: { bg: 'bg-green-100', text: 'text-green-800', label: '✓ Resolved' },
      rejected: { bg: 'bg-red-100', text: 'text-red-800', label: '✗ Rejected' },
    };

    const badge = badges[status] || badges.pending;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const getSeverityColor = (severity) => {
    const colors = {
      low: 'bg-green-50 border-green-200',
      medium: 'bg-yellow-50 border-yellow-200',
      high: 'bg-red-50 border-red-200',
      unknown: 'bg-slate-50 border-slate-300',
    };
    return colors[severity] || colors.low;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getMlStat = (report, key) => {
    return report?.ml_analysis?.stats?.[key] ?? null;
  };

  const formatPercent = (value, assumeUnitScale = false) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return 'N/A';
    const numeric = Number(value);
    const normalized = assumeUnitScale && numeric <= 1 ? numeric * 100 : numeric;
    return `${normalized.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="ml-72 flex-1 min-h-screen dashboard-shell flex items-center justify-center">
          <div className="text-center space-y-6">
            <div className="inline-flex items-center justify-center">
              <svg className="animate-spin h-16 w-16 text-teal-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <div>
              <p className="text-slate-700 font-bold text-lg">Loading Officer Dashboard</p>
              <p className="text-slate-500 text-sm mt-2">Fetching reports and statistics...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-72 flex-1 min-h-screen dashboard-shell">
        <div className="dashboard-content max-w-7xl mx-auto px-4 py-12">
          {/* Header */}
          <div className="dashboard-hero mb-12 p-10 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -mr-48 -mt-48"></div>
            </div>
            <div className="relative flex items-center justify-between">
              <div>
                <h1 className="text-5xl font-bold mb-3 tracking-tight">👮 Ward Officer Dashboard</h1>
                <p className="text-emerald-50 flex items-center gap-3 text-lg">
                  <span className="inline-flex items-center justify-center w-8 h-8 bg-white bg-opacity-20 rounded-full">🎯</span>
                  <span>Powered by Advanced AI • Manage and verify waste reports from your ward</span>
                </p>
              </div>
              <div className="text-8xl opacity-10">🏛️</div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-8 p-5 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-200 rounded-xl shadow-sm">
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚠️</span>
                <p className="text-sm font-semibold text-red-800">{error}</p>
              </div>
            </div>
          )}

          {/* Statistics Cards */}
          <div className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Total Reports', value: stats.totalReports, icon: '📊', bg: 'from-teal-500 to-cyan-600', light: 'bg-gradient-to-br from-teal-50 to-cyan-50', border: 'border-teal-200' },
              { label: 'Pending Review', value: stats.pendingReports, icon: '⏳', bg: 'from-amber-500 to-orange-600', light: 'bg-gradient-to-br from-amber-50 to-orange-50', border: 'border-amber-200' },
              { label: 'Verified This Week', value: stats.verifiedReports, icon: '✓', bg: 'from-emerald-500 to-green-600', light: 'bg-gradient-to-br from-emerald-50 to-green-50', border: 'border-emerald-200' },
              { label: 'High Priority', value: stats.highPriorityReports, icon: '🚨', bg: 'from-rose-500 to-red-600', light: 'bg-gradient-to-br from-rose-50 to-red-50', border: 'border-rose-200' },
            ].map((stat, idx) => (
              <div key={idx} className={`relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 ${stat.light} border-2 ${stat.border}`}>
                <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${stat.bg}`}></div>
                <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-10 bg-gray-400"></div>
                <div className="p-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-600 text-sm font-semibold mb-3 uppercase tracking-wide">{stat.label}</p>
                      <p className={`text-5xl font-bold bg-gradient-to-r ${stat.bg} bg-clip-text text-transparent`}>{stat.value}</p>
                    </div>
                    <div className="text-6xl opacity-40 transform group-hover:scale-110 transition-transform">{stat.icon}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Filter Tabs */}
          <div className="mb-12 flex gap-3 flex-wrap dashboard-panel p-6">
            {[
              { value: 'all', label: 'All', count: reports.length, color: 'from-slate-600 to-slate-700', icon: '📋' },
              { value: 'pending', label: 'Pending', count: reports.filter((r) => r.status === 'pending').length, color: 'from-amber-600 to-orange-700', icon: '⏳' },
              { value: 'verified', label: 'Verified', count: reports.filter((r) => r.status === 'verified').length, color: 'from-teal-600 to-cyan-700', icon: '✓' },
              { value: 'in_progress', label: 'In Progress', count: reports.filter((r) => r.status === 'in_progress').length, color: 'from-violet-600 to-purple-700', icon: '🔨' },
              { value: 'resolved', label: 'Resolved', count: reports.filter((r) => r.status === 'resolved').length, color: 'from-emerald-600 to-green-700', icon: '✅' },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => handleFilterChange(tab.value)}
                className={`rounded-xl font-semibold transition-all duration-300 transform flex items-center gap-2 ${
                  filter === tab.value
                    ? `bg-gradient-to-r ${tab.color} text-white shadow-lg scale-105 px-6 py-3`
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 px-5 py-2.5'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className={`ml-1 inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                  filter === tab.value ? 'bg-white bg-opacity-30 text-white' : 'bg-slate-300 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Sorting Controls */}
          <div className="mb-8 flex gap-4 dashboard-panel p-4 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-700 text-sm">📊 Sort By:</span>
              <div className="flex gap-2">
                {[
                  { value: 'severity', label: '🚨 Severity', icon: '' },
                  { value: 'score', label: '📈 Litter Score', icon: '' },
                  { value: 'trash_count', label: '🗑️ Objects Count', icon: '' },
                  { value: 'date', label: '📅 Date', icon: '' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSortBy(option.value)}
                    className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
                      sortBy === option.value
                        ? 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                className={`px-3 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
                  sortOrder === 'desc'
                    ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sortOrder === 'desc' ? '⬇️ Descending' : '⬆️ Ascending'}
              </button>
            </div>
          </div>

          {/* Reports Grid */}
          {filteredReports.length === 0 ? (
            <div className="text-center py-16 bg-gradient-to-br from-slate-50 to-blue-50 rounded-3xl border-2 border-dashed border-slate-300">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-xl font-semibold text-slate-600 mb-2">No reports in this category</p>
              <p className="text-slate-500">Try selecting a different filter to view reports</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  className={`group rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 transform hover:scale-105 hover:-translate-y-1 ${
                    report.ml_severity === 'critical' ? 'border-rose-300 bg-gradient-to-br from-rose-50 to-red-50' :
                    report.ml_severity === 'high' ? 'border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50' :
                    report.ml_severity === 'medium' ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50' :
                    report.ml_severity === 'unknown' ? 'border-slate-300 bg-gradient-to-br from-slate-50 to-gray-100' :
                    'border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50'
                  }`}
                >
                  {/* Image */}
                  <div className="relative h-48 bg-gray-200 overflow-hidden group-hover:opacity-95 transition-opacity">
                    <img
                      src={report.image_url || report.photo_url}
                      alt="Waste"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => {
                        e.target.src = '/placeholder-image.svg';
                      }}
                    />
                    <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black via-black to-transparent opacity-40 group-hover:opacity-50 transition-opacity"></div>
                    
                    <div className="absolute top-3 right-3">{getStatusBadge(report.status)}</div>
                    
                    {/* ML Severity Badge */}
                    {report.ml_severity && (
                      <div className={`absolute top-3 left-3 px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-2 shadow-lg transform group-hover:scale-110 transition-transform ${
                        report.ml_severity === 'critical' ? 'bg-rose-600' :
                        report.ml_severity === 'high' ? 'bg-orange-600' :
                        report.ml_severity === 'medium' ? 'bg-amber-600' :
                        report.ml_severity === 'unknown' ? 'bg-slate-600' :
                        'bg-emerald-600'
                      }`}>
                        {report.ml_severity === 'critical' && '🔴 CRITICAL'}
                        {report.ml_severity === 'high' && '🟠 HIGH'}
                        {report.ml_severity === 'medium' && '🟡 MEDIUM'}
                        {report.ml_severity === 'unknown' && '⚪ UNKNOWN'}
                        {report.ml_severity === 'low' && '🟢 LOW'}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5 space-y-4">
                    {/* Description */}
                    <p className="text-slate-800 font-bold line-clamp-2 text-sm leading-relaxed">{report.description}</p>

                    {/* ML Analysis Summary */}
                    {report.ml_processed && (
                      <div className={`p-4 rounded-xl border-2 backdrop-blur-sm ${
                        report.ml_severity === 'critical' ? 'border-rose-300 bg-rose-50 bg-opacity-70' :
                        report.ml_severity === 'high' ? 'border-orange-300 bg-orange-50 bg-opacity-70' :
                        report.ml_severity === 'medium' ? 'border-amber-300 bg-amber-50 bg-opacity-70' :
                        'border-emerald-300 bg-emerald-50 bg-opacity-70'
                      }`}>
                        <div className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-2">🤖 AI Analysis</div>
                        <div className="space-y-2.5 text-xs">
                          <div className="flex items-center justify-between bg-white bg-opacity-50 p-2 rounded-lg">
                            <span className="text-slate-600">Objects Detected:</span>
                            <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded">{report.trash_count}</span>
                          </div>
                          <div className="flex items-center justify-between bg-white bg-opacity-50 p-2 rounded-lg">
                            <span className="text-slate-600">Litter Score:</span>
                            <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded">{(report.scene_litter_score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex items-center justify-between bg-white bg-opacity-50 p-2 rounded-lg">
                            <span className="text-slate-600">Hotspot:</span>
                            <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded">{formatPercent(getMlStat(report, 'hotspot'))}</span>
                          </div>
                          <div className="flex items-center justify-between bg-white bg-opacity-50 p-2 rounded-lg">
                            <span className="text-slate-600">Hybrid Score:</span>
                            <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded">{formatPercent(getMlStat(report, 'hybrid_score'), true)}</span>
                          </div>
                          <div className="flex items-center justify-between bg-white bg-opacity-50 p-2 rounded-lg">
                            <span className="text-slate-600">Confidence:</span>
                            <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded">{(report.trash_confidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {report.latest_work_order?.completion_image_url && (
                      <div className="p-3 rounded-xl border-2 border-emerald-200 bg-emerald-50 bg-opacity-80 space-y-2">
                        <p className="text-xs font-bold text-emerald-800">Before vs After (Worker Proof)</p>
                        <div className="grid grid-cols-2 gap-2">
                          <img
                            src={report.image_url || report.photo_url}
                            alt="Before cleanup"
                            className="w-full h-24 object-cover rounded-lg border border-emerald-200"
                          />
                          <img
                            src={report.latest_work_order.completion_image_url}
                            alt="After cleanup"
                            className="w-full h-24 object-cover rounded-lg border border-emerald-200"
                          />
                        </div>
                      </div>
                    )}

                    {/* Location */}
                    <div className="flex items-start gap-3 text-sm bg-white bg-opacity-40 p-3 rounded-lg">
                      <span className="text-lg flex-shrink-0">📍</span>
                      <p className="line-clamp-2 text-slate-700 font-medium">{report.location_name || report.address}</p>
                    </div>

                    {/* Date & Submitter */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-2 bg-white bg-opacity-40 p-2.5 rounded-lg">
                        <span>📅</span>
                        <p className="text-slate-600 font-medium">{formatDate(report.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2 bg-white bg-opacity-40 p-2.5 rounded-lg">
                        <span>👤</span>
                        <p className="text-slate-600 font-medium truncate">ID: {report.user_id.substring(0, 8)}</p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t-2 border-white border-opacity-30">
                      {report.status === 'pending' && (
                        <>
                          <button
                            onClick={() => {
                              setSelectedReport(report);
                              setShowVerificationModal(true);
                            }}
                            className="px-3 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-lg font-bold text-sm transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
                          >
                            ✓ Verify
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(report.id, 'rejected', 'Rejected by officer')}
                            className="px-3 py-2.5 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white rounded-lg font-bold text-sm transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
                          >
                            ✗ Reject
                          </button>
                        </>
                      )}

                      {report.status === 'verified' && (
                        <>
                          <select
                            value={selectedWorkerByReport[report.id] || ''}
                            onChange={(e) =>
                              setSelectedWorkerByReport((prev) => ({
                                ...prev,
                                [report.id]: e.target.value,
                              }))
                            }
                            className="col-span-2 px-3 py-2.5 rounded-lg border-2 border-violet-200 bg-white text-slate-700 text-sm font-semibold"
                          >
                            <option value="">Select sanitation worker</option>
                            {workers.map((worker) => (
                              <option key={worker.id} value={worker.id}>
                                {worker.full_name || worker.email}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleAssignWorker(report.id)}
                            disabled={actionLoadingByReport[report.id]}
                            className="col-span-2 px-3 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-lg font-bold text-sm transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl disabled:opacity-60"
                          >
                            {actionLoadingByReport[report.id] ? 'Assigning...' : '🧹 Assign Worker'}
                          </button>
                        </>
                      )}

                      {report.status === 'in_progress' && report.latest_work_order?.completion_image_url && (
                        <button
                          onClick={() => handleResolveWithAfterImage(report.id)}
                          disabled={actionLoadingByReport[report.id]}
                          className="col-span-2 px-3 py-2.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white rounded-lg font-bold text-sm transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl disabled:opacity-60"
                        >
                          {actionLoadingByReport[report.id] ? 'Resolving...' : '✓ Compare & Resolve'}
                        </button>
                      )}

                      {report.status === 'in_progress' && !report.latest_work_order?.completion_image_url && (
                        <div className="col-span-2 px-3 py-2.5 bg-amber-100 text-amber-800 rounded-lg font-bold text-sm text-center">
                          Waiting for worker to upload after-cleaning photo
                        </div>
                      )}

                      {['verified', 'in_progress', 'resolved'].includes(report.status) && (
                        <button className="col-span-2 px-3 py-2.5 bg-gradient-to-r from-cyan-100 to-teal-100 hover:from-cyan-200 hover:to-teal-200 text-teal-700 rounded-lg font-bold text-sm transition-all duration-200 transform hover:scale-105">
                          📝 View Details
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Verification Modal */}
      {showVerificationModal && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border-2 border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-teal-500 to-cyan-600 p-6 text-white">
              <h2 className="text-3xl font-bold">🔐 Verify Report</h2>
              <p className="text-teal-100 mt-1">Review and approve this waste report</p>
            </div>
            
            <div className="p-7 space-y-5">
              {/* Report Preview */}
              <div className="p-5 bg-gradient-to-br from-slate-50 to-blue-50 rounded-2xl border-2 border-slate-200 space-y-3">
                <p className="font-bold text-slate-900 text-lg leading-relaxed">{selectedReport.description}</p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-slate-700">
                    <span>📍</span>
                    <p className="font-medium">{selectedReport.location_name || selectedReport.address}</p>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span>📅</span>
                    <p className="font-medium">{formatDate(selectedReport.created_at)}</p>
                  </div>
                </div>
              </div>

              {/* Notes Input */}
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-3">
                  📝 Officer Notes
                </label>
                <textarea
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  placeholder="Add verification comments or observations..."
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200 resize-none text-slate-700 placeholder-slate-400 font-medium"
                  rows="4"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowVerificationModal(false);
                    setVerificationNotes('');
                  }}
                  className="flex-1 px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold transition-all duration-200 transform hover:scale-105"
                  disabled={verifying}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleVerifyReport(selectedReport.id, false)}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white rounded-xl font-bold transition-all duration-200 transform hover:scale-105 shadow-lg disabled:opacity-50"
                  disabled={verifying}
                >
                  {verifying ? '⏳ Rejecting...' : '✗ Reject'}
                </button>
                <button
                  onClick={() => handleVerifyReport(selectedReport.id, true)}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl font-bold transition-all duration-200 transform hover:scale-105 shadow-lg disabled:opacity-50"
                  disabled={verifying}
                >
                  {verifying ? '⏳ Approving...' : '✓ Approve'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
