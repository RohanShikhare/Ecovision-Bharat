import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Play,
  Wrench,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  FileDropzone,
  FormField,
  InfoRow,
  PageHeader,
  SegmentedTabs,
  Skeleton,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { reportService } from '../services/reportService';

function formatTaskRef(id) {
  const raw = String(id || '').trim();
  if (!raw) return 'Task';
  const parts = raw.split('-').filter(Boolean);
  if (parts[0] === 'wo' && parts.length >= 2) {
    return `${parts[0]}-${parts[1]}`;
  }
  return parts[0] || raw.replace(/-+$/, '').slice(0, 8);
}

function SanitationWorkerSkeleton() {
  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-edge space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full max-w-md" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  );
}

export function SanitationWorkerDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [afterPhotos, setAfterPhotos] = useState({});
  const [afterPreviews, setAfterPreviews] = useState({});
  const [completionNotes, setCompletionNotes] = useState({});
  const [submitting, setSubmitting] = useState({});
  const { toast } = useToast();

  const loadAssignments = async () => {
    try {
      setLoading(true);
      setError('');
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

  const tabItems = [
    { value: 'all', label: 'All', count: assignments.length },
    {
      value: 'assigned',
      label: 'Assigned',
      count: assignments.filter((a) => a.status === 'assigned').length,
    },
    {
      value: 'in_progress',
      label: 'In progress',
      count: assignments.filter((a) => a.status === 'in_progress').length,
    },
    {
      value: 'completed',
      label: 'Completed',
      count: assignments.filter((a) => a.status === 'completed').length,
    },
  ];

  const handleFileSelect = (workOrderId, file) => {
    if (!file) return;
    setError('');
    setAfterPhotos((prev) => ({ ...prev, [workOrderId]: file }));
    const reader = new FileReader();
    reader.onload = (event) => {
      setAfterPreviews((prev) => ({ ...prev, [workOrderId]: event.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearFile = (workOrderId) => {
    setAfterPhotos((prev) => ({ ...prev, [workOrderId]: null }));
    setAfterPreviews((prev) => ({ ...prev, [workOrderId]: null }));
  };

  const handleStart = async (workOrderId) => {
    try {
      setError('');
      setSubmitting((prev) => ({ ...prev, [workOrderId]: true }));
      await reportService.startSanitationWork(workOrderId);
      await loadAssignments();
      toast({
        title: 'Work started',
        description: `Task #${formatTaskRef(workOrderId)} is now in progress.`,
        variant: 'success',
      });
    } catch (err) {
      setError(err.error || 'Failed to start work');
    } finally {
      setSubmitting((prev) => ({ ...prev, [workOrderId]: false }));
    }
  };

  const handleComplete = async (workOrderId) => {
    try {
      setError('');
      const file = afterPhotos[workOrderId];
      if (!file) {
        setError('Please select an after-cleaning image before marking complete.');
        return;
      }

      setSubmitting((prev) => ({ ...prev, [workOrderId]: true }));

      const imageUrl = await reportService.uploadImage(file);
      await reportService.completeSanitationWork(
        workOrderId,
        imageUrl,
        completionNotes[workOrderId] || ''
      );

      setAfterPhotos((prev) => ({ ...prev, [workOrderId]: null }));
      setAfterPreviews((prev) => ({ ...prev, [workOrderId]: null }));
      setCompletionNotes((prev) => ({ ...prev, [workOrderId]: '' }));
      await loadAssignments();
      toast({
        title: 'Work completed',
        description: 'After-cleaning proof uploaded and officer/citizen notified.',
        variant: 'success',
      });
    } catch (err) {
      setError(err.error || 'Failed to complete assignment');
    } finally {
      setSubmitting((prev) => ({ ...prev, [workOrderId]: false }));
    }
  };

  return (
    <AppShell>
      {loading ? (
        <SanitationWorkerSkeleton />
      ) : (
        <div className="space-y-6 animate-fade-up">
          <PageHeader
            eyebrow="Field operations"
            title="Sanitation Worker Dashboard"
            subtitle="View assigned complaints, clean locations, upload after-cleaning photos, and notify officer and citizen."
          />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <SegmentedTabs
            tabs={tabItems}
            value={filter}
            onChange={setFilter}
            ariaLabel="Filter work orders by status"
          />

          {filteredAssignments.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="No assignments found"
              description={
                assignments.length === 0
                  ? 'No cleanup work orders are currently assigned to your account.'
                  : `No tasks in ${filter.replace('_', ' ')} status.`
              }
              action={
                filter !== 'all' ? (
                  <Button variant="secondary" onClick={() => setFilter('all')}>
                    Show all tasks
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredAssignments.map((item) => {
                const report = item.waste_reports || {};
                const taskRef = formatTaskRef(item.id);
                const isBusy = Boolean(submitting[item.id]);
                const isAssigned = ['assigned', 'pending'].includes(item.status);
                const isInProgress = item.status === 'in_progress';
                const isCompleted = item.status === 'completed';

                return (
                  <Card key={item.id} className="overflow-hidden flex flex-col">
                    <CardHeader className="flex flex-row items-center justify-between gap-3 py-4">
                      <h2 className="text-base font-semibold text-ink tabular-nums">
                        Task #{taskRef}
                      </h2>
                      <StatusBadge status={item.status} />
                    </CardHeader>

                    <CardContent className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Images: Side-by-side when completed, single before image otherwise */}
                        {isCompleted ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <p className="text-xs font-medium text-muted">Before</p>
                              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                                <img
                                  src={
                                    report.image_url ||
                                    report.photo_url ||
                                    '/placeholder-image.svg'
                                  }
                                  alt="Before cleaning"
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder-image.svg';
                                  }}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-xs font-medium text-[#1F633B]">After</p>
                              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#BBE0C9] bg-subtle">
                                <img
                                  src={item.completion_image_url || '/placeholder-after.svg'}
                                  alt="After cleaning"
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder-after.svg';
                                  }}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium text-muted">Reported location photo</p>
                            <div className="aspect-[4/3] max-h-56 w-full overflow-hidden rounded-xl border border-edge bg-subtle">
                              <img
                                src={
                                  report.image_url ||
                                  report.photo_url ||
                                  '/placeholder-image.svg'
                                }
                                alt="Before cleaning"
                                onError={(e) => {
                                  e.currentTarget.src = '/placeholder-image.svg';
                                }}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                            Complaint
                          </p>
                          <p className="text-sm text-ink leading-relaxed">
                            {report.description || item.description || 'No description available'}
                          </p>
                        </div>

                        <div className="rounded-xl border border-edge bg-paper/60 p-3.5 space-y-2">
                          <InfoRow
                            icon={MapPin}
                            label="Location"
                            value={report.location_name || report.address || 'N/A'}
                          />
                          {item.notes && (
                            <p className="text-xs text-muted pt-1 border-t border-edge">
                              Officer notes: <span className="text-ink">{item.notes}</span>
                            </p>
                          )}
                          {isCompleted && item.completion_notes && (
                            <p className="text-xs text-muted pt-1 border-t border-edge">
                              Completion notes:{' '}
                              <span className="text-ink">{item.completion_notes}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Role state actions */}
                      {isAssigned && (
                        <div className="pt-2">
                          <Button
                            type="button"
                            variant="primary"
                            loading={isBusy}
                            onClick={() => handleStart(item.id)}
                            className="w-full"
                          >
                            {!isBusy && <Play className="w-4 h-4" aria-hidden="true" />}
                            <span>{isBusy ? 'Starting...' : 'Start work'}</span>
                          </Button>
                        </div>
                      )}

                      {isInProgress && (
                        <div className="space-y-4 pt-3 border-t border-edge">
                          <div className="space-y-1.5">
                            <p className="text-sm font-medium text-ink">
                              After-cleaning photo <span className="text-[#B42318]">*</span>
                            </p>
                            <FileDropzone
                              label="Upload after-cleaning photo"
                              hint="Take a photo or choose from device"
                              accept="image/*"
                              capture="environment"
                              previewUrl={afterPreviews[item.id] || null}
                              onFileSelect={(file) => handleFileSelect(item.id, file)}
                              onClear={() => handleClearFile(item.id)}
                              disabled={isBusy}
                            />
                          </div>

                          <FormField label="Completion notes">
                            <Textarea
                              value={completionNotes[item.id] || ''}
                              onChange={(e) =>
                                setCompletionNotes((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              rows={3}
                              placeholder="Mention what was cleaned and any remaining issues"
                              disabled={isBusy}
                            />
                          </FormField>

                          <Button
                            type="button"
                            variant="primary"
                            loading={isBusy}
                            onClick={() => handleComplete(item.id)}
                            className="w-full"
                          >
                            {!isBusy && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                            <span>
                              {isBusy ? 'Submitting...' : 'Mark complete and notify'}
                            </span>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
