import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { Sidebar } from '../components/Sidebar';

const IS_OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';

export function ReportSubmission() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(true);
  const [error, setError] = useState('');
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

  // Get GPS on component mount
  useEffect(() => {
    const requestGPS = async () => {
      try {
        setGpsLoading(true);
        const coords = await reportService.getGPS();
        setLatitude(coords.latitude);
        setLongitude(coords.longitude);

        const resolvedAddress = await reportService.reverseGeocode(coords.latitude, coords.longitude);
        setAutoAddress(resolvedAddress || 'Address unavailable. You can enter it manually.');
        setGpsLoading(false);
      } catch (err) {
        setError(err.error);
        setUseManualAddress(true);
        setGpsLoading(false);
      }
    };

    requestGPS();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      // Show preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate required fields
      if (!imageFile) {
        throw new Error('Please select an image');
      }

      if (!description) {
        throw new Error('Please enter a description');
      }

      if (!useManualAddress && (!latitude || !longitude)) {
        throw new Error('GPS location is required');
      }

      if (useManualAddress && !manualAddress) {
        throw new Error('Please enter a manual address');
      }

      // Upload image to Cloudinary
      console.log('Uploading image to Cloudinary...');
      const imageUrl = await reportService.uploadImage(imageFile);
      console.log('Image uploaded:', imageUrl);

      // Submit report
      console.log('Submitting report...');
      const result = await reportService.submitReport(
        imageUrl,
        description,
        useManualAddress ? null : latitude,
        useManualAddress ? null : longitude,
        useManualAddress ? manualAddress : (autoAddress || 'Address unavailable')
      );

      setSuccess(true);
      setTimeout(() => {
        navigate('/reports-list');
      }, 2000);
    } catch (err) {
      setError(err.message || err.error || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex">
        <Sidebar />
        <div className="ml-64 flex-1 min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="mb-6 flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-primary rounded-full blur-xl opacity-75"></div>
                <div className="relative w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center">
                  <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-dark-900 mb-2">Report Submitted!</h2>
            <p className="text-dark-600 mb-6">
              Thank you for contributing to a cleaner environment. Your report is now under review.
            </p>
            <p className="text-sm text-dark-500">Redirecting to your reports...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex-1 min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
        <div className="max-w-2xl mx-auto px-4 py-12">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-dark-900 mb-2">Submit Waste Report</h1>
            <p className="text-dark-600">Help keep our community clean by reporting waste locations</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span className="text-sm text-red-700">{error}</span>
            </div>
          )}

          {/* Form Card */}
          <div className="card bg-white shadow-lg p-8 space-y-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Image Upload */}
              <div>
                <label className="label-text">📸 Upload Image</label>
                <div className="mt-2 flex items-center justify-center gap-4">
                  {/* Camera Input */}
                  <label className="flex-1 flex flex-col items-center justify-center p-6 border-2 border-dashed border-primary-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 cursor-pointer transition-colors">
                    <svg className="w-8 h-8 text-primary-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm font-semibold text-primary-600">Camera</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>

                  {/* File Input */}
                  <label className="flex-1 flex flex-col items-center justify-center p-6 border-2 border-dashed border-accent-300 rounded-lg hover:border-accent-500 hover:bg-accent-50 cursor-pointer transition-colors">
                    <svg className="w-8 h-8 text-accent-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm font-semibold text-accent-600">File Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Image Preview */}
                {imagePreview && (
                  <div className="mt-4 relative">
                    <img src={imagePreview} alt="Preview" className="w-full h-64 object-cover rounded-lg" />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-2 rounded-full transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="label-text">📝 Description</label>
                <textarea
                  placeholder="Describe the waste location, type, and severity..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                  className="input-field resize-none h-32 mt-2"
                />
              </div>

              {/* Location */}
              <div>
                <label className="label-text">📍 Location</label>

                {gpsLoading ? (
                  <div className="mt-2 p-4 bg-primary-50 rounded-lg flex items-center gap-3">
                    <svg className="animate-spin h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-sm text-primary-600">Getting your GPS location...</span>
                  </div>
                ) : latitude && longitude ? (
                  <div className="mt-2 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 font-semibold mb-2">✓ GPS Location Captured</p>
                    <p className="text-xs text-green-600">Address: {autoAddress || 'Fetching address...'}</p>
                    <button
                      type="button"
                      onClick={() => setUseManualAddress(true)}
                      className="mt-2 text-xs text-green-600 hover:text-green-700 underline"
                    >
                      Use manual address instead?
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-700 font-semibold mb-2">⚠️ GPS Access Denied</p>
                    <p className="text-xs text-yellow-600 mb-3">
                      Please enter your location manually or enable location services
                    </p>
                    {IS_OFFLINE_MODE && (
                      <button
                        type="button"
                        onClick={async () => {
                          const demoLat = 28.6139;
                          const demoLng = 77.2090;
                          setLatitude(demoLat);
                          setLongitude(demoLng);
                          setUseManualAddress(false);
                          setError('');
                          const resolved = await reportService.reverseGeocode(demoLat, demoLng);
                          setAutoAddress(resolved || 'Connaught Place, New Delhi (Offline Demo GPS)');
                        }}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-md"
                      >
                        Use Offline Demo GPS (New Delhi)
                      </button>
                    )}
                  </div>
                )}

                {useManualAddress && (
                  <div className="mt-4">
                    <label className="label-text text-sm">📄 Manual Address</label>
                    <input
                      type="text"
                      placeholder="Enter the complete address of waste location"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      disabled={loading}
                      className="input-field mt-2"
                    />
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || gpsLoading || !imageFile}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting Report...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Submit Report
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
