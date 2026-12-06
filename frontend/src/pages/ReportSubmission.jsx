import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Navigation,
  Send,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  FileDropzone,
  FormField,
  Input,
  PageHeader,
  Spinner,
  Textarea,
} from '../components/ui';
import { reportService } from '../services/reportService';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

export function ReportSubmission() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('detecting'); // 'detecting' | 'captured' | 'denied' | 'unavailable'
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  // GPS coordinates
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [autoAddress, setAutoAddress] = useState('');
  const [useManualAddress, setUseManualAddress] = useState(false);

  // Form data
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [description, setDescription] = useState('');
  const [manualAddress, setManualAddress] = useState('');

  useEffect(() => {
    let active = true;

    const requestGPS = async () => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (!active) return;
        setGpsStatus('unavailable');
        setUseManualAddress(true);
        return;
      }

      try {
        setGpsStatus('detecting');
        const coords = await reportService.getGPS();
        if (!active) return;
        setLatitude(coords.latitude);
        setLongitude(coords.longitude);
        setGpsStatus('captured');

        const resolvedAddress = await reportService.reverseGeocode(
          coords.latitude,
          coords.longitude
        );
        if (!active) return;
        setAutoAddress(resolvedAddress || 'Address unavailable. You can enter it manually.');
      } catch {
        if (!active) return;
        setGpsStatus('denied');
        setUseManualAddress(true);
      }
    };

    requestGPS();
    return () => {
      active = false;
    };
  }, []);

  const handleFileSelected = (file) => {
    if (!file) return;
    setImageFile(file);
    setSubmitError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUseDemoGps = async () => {
    const demoLat = 28.6139;
    const demoLng = 77.2090;
    setLatitude(demoLat);
    setLongitude(demoLng);
    setUseManualAddress(false);
    setGpsStatus('captured');
    setSubmitError('');
    const resolved = await reportService.reverseGeocode(demoLat, demoLng);
    setAutoAddress(resolved || 'Connaught Place, New Delhi (Offline Demo GPS)');
  };

  const hasPhoto = Boolean(imageFile);
  const hasDescription = description.trim().length > 0;
  const hasLocation = useManualAddress
    ? manualAddress.trim().length > 0
    : Boolean(latitude && longitude);
  const isFormValid = hasPhoto && hasDescription && hasLocation;

  const missingParts = [];
  if (!hasPhoto) missingParts.push('photo');
  if (!hasDescription) missingParts.push('description');
  if (!hasLocation) missingParts.push(useManualAddress ? 'manual address' : 'location');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setLoading(true);

    try {
      if (!imageFile) {
        throw new Error('Please select an image');
      }
      if (!description.trim()) {
        throw new Error('Please enter a description');
      }
      if (!useManualAddress && (!latitude || !longitude)) {
        throw new Error('GPS location is required');
      }
      if (useManualAddress && !manualAddress.trim()) {
        throw new Error('Please enter a manual address');
      }

      const imageUrl = await reportService.uploadImage(imageFile);

      await reportService.submitReport(
        imageUrl,
        description,
        useManualAddress ? null : latitude,
        useManualAddress ? null : longitude,
        useManualAddress ? manualAddress : autoAddress || 'Address unavailable'
      );

      setSuccess(true);
      setTimeout(() => {
        navigate('/reports-list');
      }, 2000);
    } catch (err) {
      setSubmitError(err.message || err.error || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AppShell>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <Card className="max-w-md w-full">
            <CardContent className="p-8 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E1F3E8] text-[#1F633B] flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
              </div>
              <h1 className="font-serif text-[32px] leading-[1.1] tracking-[-0.01em] text-ink">
                Report submitted
              </h1>
              <p className="text-sm text-muted">
                Thank you for contributing to a cleaner neighborhood. Your report has been queued for review.
              </p>
              <div className="pt-1 flex items-center justify-center gap-2 text-xs text-muted">
                <Spinner size="sm" label="Redirecting" />
                <span>Redirecting to your reports...</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
        <PageHeader
          eyebrow="New complaint"
          title="Submit Waste Report"
          subtitle="Help keep our community clean by reporting waste locations."
        />

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#F7BEBA] bg-[#FEE4E2] px-4 py-3 text-sm text-[#B42318]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <Card>
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Section 1: Photo */}
              <section aria-labelledby="section-photo" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-forest text-paper text-xs font-semibold flex items-center justify-center tabular-nums">
                      1
                    </span>
                    <h2 id="section-photo" className="text-lg font-semibold text-ink">
                      Photo
                    </h2>
                  </div>
                  {imageFile && <Badge tone="green">Selected</Badge>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                  <FileDropzone
                    label="Take photo"
                    hint="Use device camera"
                    capture="environment"
                    accept="image/*"
                    disabled={loading}
                    onFileSelect={handleFileSelected}
                    className="h-full"
                  />
                  <FileDropzone
                    label="Upload from device"
                    hint="Drag & drop or browse"
                    accept="image/*"
                    disabled={loading}
                    onFileSelect={handleFileSelected}
                    className="h-full"
                  />
                </div>

                {imagePreview && (
                  <div className="rounded-2xl border border-edge bg-paper/50 p-3 space-y-3">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-edge bg-white">
                      <img
                        src={imagePreview}
                        alt="Selected waste preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-ink font-medium truncate max-w-[240px]">
                        {imageFile?.name}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview(null);
                        }}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove photo</span>
                      </Button>
                    </div>
                  </div>
                )}
              </section>

              {/* Section 2: Description */}
              <section
                aria-labelledby="section-description"
                className="space-y-3 pt-6 border-t border-edge"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-forest text-paper text-xs font-semibold flex items-center justify-center tabular-nums">
                    2
                  </span>
                  <h2 id="section-description" className="text-lg font-semibold text-ink">
                    Description
                  </h2>
                </div>

                <FormField label="Waste details" required>
                  <Textarea
                    placeholder="Describe the waste location, type, and severity..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={loading}
                    rows={4}
                  />
                </FormField>
              </section>

              {/* Section 3: Location */}
              <section
                aria-labelledby="section-location"
                className="space-y-4 pt-6 border-t border-edge"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-forest text-paper text-xs font-semibold flex items-center justify-center tabular-nums">
                    3
                  </span>
                  <h2 id="section-location" className="text-lg font-semibold text-ink">
                    Location
                  </h2>
                </div>

                {/* Single unified GPS status component */}
                {gpsStatus === 'detecting' && (
                  <div
                    role="status"
                    className="rounded-xl border border-edge bg-subtle/60 p-4 flex items-center gap-3"
                  >
                    <Spinner size="sm" label="Detecting GPS location" />
                    <div>
                      <p className="text-sm font-medium text-ink">Detecting GPS location...</p>
                      <p className="text-xs text-muted">
                        Requesting coordinates from your browser.
                      </p>
                    </div>
                  </div>
                )}

                {gpsStatus === 'captured' && latitude && longitude && (
                  <div className="rounded-xl border border-[#BBE0C9] bg-[#E1F3E8]/50 p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MapPin
                          className="w-4 h-4 text-[#1F633B] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1F633B]">
                            GPS location captured
                          </p>
                          <p className="text-xs text-ink mt-0.5 break-words">
                            {autoAddress || 'Resolving address...'}
                          </p>
                        </div>
                      </div>
                      <Badge tone="green">Ready</Badge>
                    </div>
                    {!useManualAddress ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setUseManualAddress(true)}
                      >
                        Use manual address instead
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setUseManualAddress(false)}
                      >
                        Use captured GPS instead
                      </Button>
                    )}
                  </div>
                )}

                {(gpsStatus === 'denied' || gpsStatus === 'unavailable') && (
                  <div className="rounded-xl border border-[#EBD594] bg-[#FBF0CF]/60 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Navigation
                        className="w-4 h-4 text-[#7A4F00] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#7A4F00]">
                          {gpsStatus === 'denied'
                            ? 'GPS access denied'
                            : 'GPS unavailable on this device'}
                        </p>
                        <p className="text-xs text-ink/80 mt-0.5">
                          Enter a street address or landmark below to pinpoint the waste location.
                        </p>
                      </div>
                    </div>

                    {IS_OFFLINE_MODE && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={handleUseDemoGps}
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Use offline demo GPS</span>
                      </Button>
                    )}
                  </div>
                )}

                {(useManualAddress || gpsStatus === 'denied' || gpsStatus === 'unavailable') && (
                  <FormField label="Manual address" required>
                    <Input
                      type="text"
                      placeholder="Street, landmark, or ward"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      disabled={loading}
                    />
                  </FormField>
                )}
              </section>

              {/* Section 4: Review & submit */}
              <section
                aria-labelledby="section-review"
                className="space-y-4 pt-6 border-t border-edge"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-forest text-paper text-xs font-semibold flex items-center justify-center tabular-nums">
                    4
                  </span>
                  <h2 id="section-review" className="text-lg font-semibold text-ink">
                    Review &amp; submit
                  </h2>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-paper border border-edge p-4">
                  <p className="text-xs text-muted">
                    {isFormValid
                      ? 'All required details provided. Ready to submit for AI analysis and officer review.'
                      : `Still needed: ${missingParts.join(', ')}.`}
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={loading}
                    disabled={!isFormValid || gpsStatus === 'detecting'}
                    className="sm:min-w-[180px] disabled:bg-subtle disabled:text-muted disabled:border-edge disabled:opacity-100"
                  >
                    {!loading && <Send className="w-4 h-4" aria-hidden="true" />}
                    <span>{loading ? 'Submitting...' : 'Submit Report'}</span>
                  </Button>
                </div>
              </section>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
