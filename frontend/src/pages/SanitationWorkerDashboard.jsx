import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { reportService } from '../services/reportService';

export function SanitationWorkerDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [afterPhotos, setAfterPhotos] = useState({});
  const [completionNotes, setCompletionNotes] = useState({});
  const [submitting, setSubmitting] = useState({});

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const data = await reportService.getSanitationAssignments();
      setAssignments(data);
    } catch (err) {
      setError(err.error || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const filteredAssignments = useMemo(() => {
    if (filter === 'all') {
      return assignments;
    }
    return assignments.filter((item) => item.status === filter);
  }, [assignments, filter]);

  const handleStart = async (workOrderId) => {
    try {
      setSubmitting((prev) => ({ ...prev, [workOrderId]: true }));
      await reportService.startSanitationWork(workOrderId);
      await loadAssignments();
    } catch (err) {
      setError(err.error || 'Failed to start work');
    } finally {
      setSubmitting((prev) => ({ ...prev, [workOrderId]: false }));
    }
  };

  const handleComplete = async (workOrderId) => {
    try {
      const file = afterPhotos[workOrderId];
      if (!file) {
        setError('Please select an after-cleaning image before marking complete.');
        return;
      }

      setSubmitting((prev) => ({ ...prev, [workOrderId]: true }));

      const imageUrl = await reportService.uploadImage(file);
      await reportService.completeSanitationWork(workOrderId, imageUrl, completionNotes[workOrderId] || '');

      setAfterPhotos((prev) => ({ ...prev, [workOrderId]: null }));
      setCompletionNotes((prev) => ({ ...prev, [workOrderId]: '' }));
      await loadAssignments();
    } catch (err) {
      setError(err.error || 'Failed to complete assignment');
    } finally {
      setSubmitting((prev) => ({ ...prev, [workOrderId]: false }));
    }
  };

  const statusMeta = {
    pending: { label: 'Pending', color: 'bg-amber-100 text-amber-800' },
    assigned: { label: 'Assigned', color: 'bg-blue-100 text-blue-800' },
    in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-800' },
    completed: { label: 'Completed', color: 'bg-emerald-100 text-emerald-800' },
    cancelled: { label: 'Cancelled', color: 'bg-rose-100 text-rose-800' },
  };

  if (loading) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="ml-72 flex-1 min-h-screen dashboard-shell flex items-center justify-center">
          <p className="text-slate-700 font-semibold">Loading assigned cleanup tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-72 flex-1 min-h-screen dashboard-shell">
        <div className="dashboard-content max-w-7xl mx-auto px-4 py-10 space-y-6">
          <div className="dashboard-hero p-8 md:p-10">
            <p className="text-emerald-100 uppercase tracking-[0.2em] text-xs mb-3">Field Operations</p>
            <h1 className="text-4xl font-bold mb-2">Sanitation Worker Dashboard</h1>
            <p className="text-cyan-50 max-w-3xl">View assigned complaints, clean locations, upload after-cleaning photos, and notify officer/citizen.</p>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="dashboard-panel p-4 flex flex-wrap gap-3">
            {['all', 'assigned', 'in_progress', 'completed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  filter === tab ? 'bg-teal-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab === 'all' ? 'All' : tab.replace('_', ' ')}
              </button>
            ))}
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="dashboard-panel p-10 text-center text-slate-600">
              No assignments found in this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredAssignments.map((item) => {
                const report = item.waste_reports || {};
                const status = statusMeta[item.status] || statusMeta.pending;

                return (
                  <div key={item.id} className="dashboard-panel overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                      <h2 className="font-bold text-slate-900">Task #{item.id.slice(0, 8)}</h2>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.color}`}>{status.label}</span>
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Before Image</p>
                          <img
                            src={report.image_url || report.photo_url || '/placeholder-image.svg'}
                            alt="Before cleaning"
                            className="w-full h-40 object-cover rounded-lg border"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">After Image</p>
                          <img
                            src={item.completion_image_url || '/placeholder-after.svg'}
                            alt="After cleaning"
                            className="w-full h-40 object-cover rounded-lg border"
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-800">Complaint</p>
                        <p className="text-sm text-slate-600">{report.description || 'No description available'}</p>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-800">Location</p>
                        <p className="text-sm text-slate-600">{report.location_name || report.address || 'N/A'}</p>
                      </div>

                      {item.status !== 'completed' && (
                        <>
                          <div>
                            <label className="block text-sm font-semibold text-slate-800 mb-2">Upload after-cleaning photo</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                setAfterPhotos((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.files?.[0] || null,
                                }))
                              }
                              className="w-full text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-slate-800 mb-2">Completion notes</label>
                            <textarea
                              value={completionNotes[item.id] || ''}
                              onChange={(e) =>
                                setCompletionNotes((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              rows={3}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                              placeholder="Mention what was cleaned and any remaining issues"
                            />
                          </div>
                        </>
                      )}

                      <div className="flex gap-3">
                        {['assigned', 'pending'].includes(item.status) && (
                          <button
                            onClick={() => handleStart(item.id)}
                            disabled={submitting[item.id]}
                            className="flex-1 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold disabled:opacity-60"
                          >
                            {submitting[item.id] ? 'Starting...' : 'Start Work'}
                          </button>
                        )}

                        {['assigned', 'in_progress'].includes(item.status) && (
                          <button
                            onClick={() => handleComplete(item.id)}
                            disabled={submitting[item.id]}
                            className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold disabled:opacity-60"
                          >
                            {submitting[item.id] ? 'Submitting...' : 'Mark Complete + Notify'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
