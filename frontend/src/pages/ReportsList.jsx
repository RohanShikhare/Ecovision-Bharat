import { useState, useEffect } from 'react';
import { reportService } from '../services/reportService';
import { Sidebar } from '../components/Sidebar';

export function ReportsList() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, verified, in_progress, resolved
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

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

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        const data = await reportService.getUserReports();
        const reportsWithAddress = await enrichReportsWithAddress(data);
        setReports(reportsWithAddress);
      } catch (err) {
        setError(err.error || 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '🟡 Pending', icon: '⏳' },
      verified: { bg: 'bg-blue-100', text: 'text-blue-800', label: '🔵 Verified', icon: '✓' },
      in_progress: { bg: 'bg-purple-100', text: 'text-purple-800', label: '🟣 In Progress', icon: '🔨' },
      resolved: { bg: 'bg-green-100', text: 'text-green-800', label: '🟢 Resolved', icon: '✓' },
    };

    const badge = badges[status] || badges.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold ${badge.bg} ${badge.text}`}>
        {badge.icon} {badge.label}
      </span>
    );
  };

  const filteredReports = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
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
        <div className="ml-64 flex-1 min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center">
          <div className="text-center">
            <svg className="animate-spin h-12 w-12 text-primary-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-dark-600">Loading your reports...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex-1 min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
        <div className="max-w-6xl mx-auto px-4 py-12">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-dark-900 mb-2">📊 My Waste Reports</h1>
            <p className="text-dark-600">Track all your submitted reports and their verification status</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="mb-8 flex gap-2 flex-wrap">
            {[
              { value: 'all', label: 'All Reports', count: reports.length },
              { value: 'pending', label: 'Pending', count: reports.filter((r) => r.status === 'pending').length },
              { value: 'verified', label: 'Verified', count: reports.filter((r) => r.status === 'verified').length },
              { value: 'in_progress', label: 'In Progress', count: reports.filter((r) => r.status === 'in_progress').length },
              { value: 'resolved', label: 'Resolved', count: reports.filter((r) => r.status === 'resolved').length },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilter(tab.value)}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  filter === tab.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-dark-700 border-2 border-dark-200 hover:border-primary-400'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* Reports Grid */}
          {filteredReports.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-dark-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <h3 className="text-xl font-semibold text-dark-900 mb-2">No Reports Yet</h3>
              <p className="text-dark-600">
                {filter === 'all'
                  ? 'Start by submitting your first waste report!'
                  : `No ${filter} reports at the moment.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredReports.map((report) => (
                <div key={report.id} className="card bg-white shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                  {/* Image */}
                  <div className="relative h-48 bg-dark-100 overflow-hidden">
                    <img 
                      src={report.image_url || report.photo_url} 
                      alt="Report" 
                      onError={(e) => {
                        e.target.src = '/placeholder-image.svg';
                      }}
                      className="w-full h-full object-cover hover:scale-105 transition-transform" 
                    />
                    <div className="absolute top-3 right-3">{getStatusBadge(report.status)}</div>
                  </div>

                  {/* Content */}
                  <div className="p-5 space-y-3">
                    {/* Description */}
                    <p className="text-dark-700 line-clamp-2 font-medium">{report.description}</p>

                    {/* Request Status */}
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary-50 border border-primary-100">
                      <span className="text-sm font-medium text-dark-700">Request Status</span>
                      {getStatusBadge(report.status)}
                    </div>

                    {/* Location */}
                    <div className="flex items-start gap-2 text-sm text-dark-600">
                      <span className="text-lg">📍</span>
                      <div>
                        <p className="line-clamp-1">{report.location_name || report.address}</p>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="flex items-center gap-2 text-sm text-dark-600 pt-3 border-t border-dark-100">
                      <span className="text-lg">📅</span>
                      <p>{formatDate(report.created_at)}</p>
                    </div>

                    {report.latest_work_order?.completion_image_url && (
                      <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 space-y-2">
                        <p className="text-xs font-semibold text-emerald-800">
                          Worker submitted after-cleaning image
                          {report.status === 'resolved' ? ' and officer resolved this issue.' : '. Officer review is in progress.'}
                        </p>
                        <img
                          src={report.latest_work_order.completion_image_url}
                          alt="After cleaning"
                          className="w-full h-28 object-cover rounded-lg border border-emerald-200"
                        />
                      </div>
                    )}

                    {/* Actions */}
                    <button
                      onClick={() => {
                        setSelectedReport(report);
                        setShowDetailsModal(true);
                      }}
                      className="w-full mt-4 px-4 py-2 bg-primary-100 text-primary-700 font-semibold rounded-lg hover:bg-primary-200 transition-colors"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showDetailsModal && selectedReport && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-primary-600 to-accent-600 text-white flex items-center justify-between">
              <h2 className="text-xl font-bold">Report Details</h2>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedReport(null);
                }}
                className="px-3 py-1 rounded-md bg-white bg-opacity-20 hover:bg-opacity-30"
              >
                Close
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {selectedReport.status === 'resolved' && selectedReport.latest_work_order?.completion_image_url ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-emerald-700">Before & After Comparison</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-dark-500 mb-2">Before (Reported)</p>
                      <img
                        src={selectedReport.image_url || selectedReport.photo_url}
                        alt="Before cleanup"
                        className="w-full h-56 object-cover rounded-xl border border-dark-200"
                        onError={(e) => {
                          e.target.src = '/placeholder-image.svg';
                        }}
                      />
                    </div>
                    <div>
                      <p className="text-xs text-dark-500 mb-2">After (Resolved)</p>
                      <img
                        src={selectedReport.latest_work_order.completion_image_url}
                        alt="After cleanup"
                        className="w-full h-56 object-cover rounded-xl border border-emerald-200"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <img
                    src={selectedReport.image_url || selectedReport.photo_url}
                    alt="Report"
                    className="w-full h-64 object-cover rounded-xl"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.svg';
                    }}
                  />

                  {selectedReport.latest_work_order?.completion_image_url && (
                    <div>
                      <p className="text-xs text-dark-500 mb-2">After-Cleaning Image (Pending Officer Resolution)</p>
                      <img
                        src={selectedReport.latest_work_order.completion_image_url}
                        alt="After cleaning"
                        className="w-full h-64 object-cover rounded-xl border border-emerald-200"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-dark-100 bg-dark-50">
                  <p className="text-xs text-dark-500 mb-1">Status</p>
                  <div>{getStatusBadge(selectedReport.status)}</div>
                </div>
                <div className="p-4 rounded-xl border border-dark-100 bg-dark-50">
                  <p className="text-xs text-dark-500 mb-1">Submitted At</p>
                  <p className="font-semibold text-dark-900">{formatDate(selectedReport.created_at)}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-dark-100">
                <p className="text-xs text-dark-500 mb-1">Description</p>
                <p className="text-dark-800 font-medium">{selectedReport.description}</p>
              </div>

              <div className="p-4 rounded-xl border border-dark-100">
                <p className="text-xs text-dark-500 mb-1">Location</p>
                <p className="text-dark-800 font-medium">{selectedReport.location_name || selectedReport.address || 'N/A'}</p>
              </div>

              <div className="p-4 rounded-xl border border-primary-200 bg-primary-50">
                <h3 className="font-bold text-dark-900 mb-3">AI Detection Insights</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Severity</p>
                    <p className="font-semibold text-dark-900 uppercase">{selectedReport.ml_severity || 'N/A'}</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Litter Score</p>
                    <p className="font-semibold text-dark-900">{formatPercent((selectedReport.scene_litter_score || 0) * 100)}</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Hotspot</p>
                    <p className="font-semibold text-dark-900">{formatPercent(getMlStat(selectedReport, 'hotspot'))}</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Hybrid Score</p>
                    <p className="font-semibold text-dark-900">{formatPercent(getMlStat(selectedReport, 'hybrid_score'), true)}</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Coverage</p>
                    <p className="font-semibold text-dark-900">{formatPercent(getMlStat(selectedReport, 'coverage'))}</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-primary-100">
                    <p className="text-dark-500 text-xs">Detected Objects</p>
                    <p className="font-semibold text-dark-900">{selectedReport.trash_count ?? 0}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
