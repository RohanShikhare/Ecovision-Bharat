const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const axios = require('axios');
const FormData = require('form-data');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const IS_OFFLINE_MODE = process.env.OFFLINE_MODE === 'true' || Boolean(supabase.isOffline);

async function reverseGeocode(latitude, longitude) {
  try {
    if (!latitude || !longitude) {
      return null;
    }

    if (IS_OFFLINE_MODE) {
      // Live OpenStreetMap Nominatim call disabled in offline mode:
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
      headers: {
        'User-Agent': 'SwachhtaLiFE/1.0 (waste-reporting)',
      },
      timeout: 10000,
    });

    return response.data?.display_name || null;
  } catch (error) {
    console.warn('Reverse geocoding failed:', error.message);
    return null;
  }
}

// Helper function to download and analyze image with ML
async function analyzeImageWithML(imageUrl) {
  try {
    console.log('Analyzing image with ML:', imageUrl?.slice?.(0, 80));

    let imageBuffer;
    if (typeof imageUrl === 'string' && imageUrl.startsWith('data:image/')) {
      const base64Part = imageUrl.split(',')[1];
      imageBuffer = Buffer.from(base64Part, 'base64');
    } else {
      const isLocalUrl =
        typeof imageUrl === 'string' &&
        (imageUrl.startsWith('http://localhost') || imageUrl.startsWith('http://127.0.0.1'));
      if (IS_OFFLINE_MODE && !isLocalUrl) {
        throw new Error('Skipped external image download in offline mode');
      }
      // Download the image (local server URL in offline mode)
      const imageResponse = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });
      imageBuffer = imageResponse.data;
    }

    // Create form data with image
    const formData = new FormData();
    formData.append('image', imageBuffer, { filename: 'report.jpg', contentType: 'image/jpeg' });

    // Send to ML service
    const mlResponse = await axios.post(`${ML_SERVICE_URL}/infer`, formData, {
      headers: formData.getHeaders(),
      timeout: 60000,
    });

    // Extract ML analysis
    const payload = mlResponse.data.payload;
    
    // Extract stats from payload (ML API returns nested structure)
    const stats = payload.stats || {};
    const detections = payload.detections || [];
    
    // Map ML response to expected fields
    const trashCount = stats.count || 0;
    
    // Prefer normalized dirty_score from ML (0-1), fall back to scene_litter percentage.
    let sceneLitterScore = Number.isFinite(stats.dirty_score)
      ? stats.dirty_score
      : (stats.scene_litter || 0) / 100;
    if (!Number.isFinite(sceneLitterScore)) {
      sceneLitterScore = 0;
    }
    sceneLitterScore = Math.max(0, Math.min(1, sceneLitterScore));
    
    // hybrid_score from ML is already normalized (0-1). Keep backward compatibility if 0-100 is ever returned.
    let hybridScore = Number.isFinite(stats.hybrid_score) ? stats.hybrid_score : 0;
    if (hybridScore > 1) {
      hybridScore = hybridScore / 100;
    }
    let hotspotScore = (stats.hotspot || 0) / 100;
    hybridScore = Number.isFinite(hybridScore) ? Math.max(0, Math.min(1, hybridScore)) : 0;
    hotspotScore = Number.isFinite(hotspotScore) ? Math.max(0, Math.min(1, hotspotScore)) : 0;

    // Conservative fallback for zero-detection cases to avoid clean-street false positives.
    if (trashCount === 0) {
      const conservativeHybrid = Math.min(hybridScore, 0.45);
      sceneLitterScore = Math.max(sceneLitterScore * 0.65, conservativeHybrid);
      if (hotspotScore < 0.08) {
        sceneLitterScore = Math.min(sceneLitterScore, 0.35);
      }
    } else {
      // When detections exist, hybrid score can still reinforce the final scene score.
      sceneLitterScore = Math.max(sceneLitterScore, hybridScore * 0.85);
    }

    // Calculate average confidence from all detections, or use coverage if no detections
    let trashConfidence = 0;
    if (detections.length > 0) {
      trashConfidence = detections.reduce((sum, det) => sum + (det.confidence || 0), 0) / detections.length;
    } else if (stats.coverage) {
      // Fallback: use detection coverage as confidence proxy when no individual detections
      trashConfidence = Math.min(1, (stats.coverage || 0) / 100);
    }

    console.log(`ML Analysis: count=${trashCount}, scene_litter=${stats.scene_litter}%, hybrid=${stats.hybrid_score}%, coverage=${stats.coverage}%, confidence=${trashConfidence}`);

    // Determine severity based on ML analysis
    let mlSeverity = typeof stats.ml_severity === 'string' ? stats.ml_severity : 'low';

    if (!stats.ml_severity) {
      if ((sceneLitterScore > 0.75 && (trashCount > 5 || hotspotScore > 0.18)) || trashCount > 60) {
        mlSeverity = 'critical';
      } else if ((sceneLitterScore > 0.55 && (trashCount > 2 || hotspotScore > 0.12)) || trashCount > 35) {
        mlSeverity = 'high';
      } else if (sceneLitterScore > 0.30 || trashCount > 10) {
        mlSeverity = 'medium';
      }
    }

    return {
      ml_analysis: payload,
      trash_count: trashCount,
      trash_confidence: trashConfidence,
      scene_litter_score: sceneLitterScore,
      ml_severity: mlSeverity,
      ml_processed: true,
    };
  } catch (error) {
    console.warn('ML analysis failed (non-blocking):', error.message);
    // Return default values - don't fail report submission
    return {
      ml_analysis: { error: error.message },
      trash_count: 0,
      trash_confidence: 0,
      scene_litter_score: 0,
      ml_severity: 'unknown', // Explicitly mark ML failures as unknown
      ml_processed: false,
    };
  }
}

// OFFLINE IMAGE UPLOAD endpoint (saves image locally instead of Cloudinary)
router.post('/upload-offline', verifyToken, (req, res) => {
  try {
    const { dataUrl, filename } = req.body;
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Valid image dataUrl is required' });
    }

    const matches = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ error: 'Invalid base64 image format' });
    }

    const rawExt = matches[1].toLowerCase().replace('jpeg', 'jpg');
    const safeExt = ['jpg', 'png', 'webp', 'gif'].includes(rawExt) ? rawExt : 'jpg';
    const baseName = path.basename(filename || 'upload', path.extname(filename || '')).replace(/[^a-zA-Z0-9_-]/g, '');
    const outName = `${baseName || 'img'}-${crypto.randomUUID().slice(0, 8)}.${safeExt}`;
    const uploadsDir = path.join(__dirname, '..', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, outName), Buffer.from(matches[2], 'base64'));

    const port = process.env.PORT || 5000;
    const url = `http://localhost:${port}/uploads/${outName}`;
    res.status(201).json({ url, offline: true });
  } catch (error) {
    console.error('Offline upload error:', error);
    res.status(500).json({ error: 'Failed to store offline image' });
  }
});

// SUBMIT REPORT endpoint
router.post('/submit', verifyToken, async (req, res) => {
  try {
    const { imageUrl, description, latitude, longitude, address } = req.body;
    const userId = req.user.sub || req.user.id; // Supabase JWT uses 'sub' for user ID

    // Validation
    if (!imageUrl || !description) {
      return res.status(400).json({ error: 'Image URL and description are required' });
    }

    // Need EITHER GPS coordinates OR manual address (at least one must be provided)
    if ((!latitude || !longitude) && !address) {
      return res.status(400).json({ error: 'Location (GPS or manual address) is required' });
    }

    console.log('Submitting report for user:', userId);

    // Resolve human-readable address for GPS submissions when needed
    let resolvedAddress = address;
    const looksLikeCoordinateText =
      typeof address === 'string' &&
      /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(address);

    if ((!resolvedAddress || looksLikeCoordinateText) && latitude && longitude) {
      const geocodedAddress = await reverseGeocode(latitude, longitude);
      resolvedAddress = geocodedAddress || 'Address unavailable';
    }

    // Analyze image with ML (async, non-blocking)
    const mlAnalysis = await analyzeImageWithML(imageUrl);

    // Insert report into database with ML analysis
    const { data, error } = await supabase
      .from('waste_reports')
      .insert([
        {
          user_id: userId,
          title: description.substring(0, 100) || 'Waste Report',
          description: description,
          image_url: imageUrl,
          latitude: latitude,
          longitude: longitude,
          location_name: resolvedAddress || 'Address unavailable',
          status: 'pending',
          // ML Analysis fields
          ml_analysis: mlAnalysis.ml_analysis,
          trash_count: mlAnalysis.trash_count,
          trash_confidence: mlAnalysis.trash_confidence,
          scene_litter_score: mlAnalysis.scene_litter_score,
          ml_severity: mlAnalysis.ml_severity,
          ml_processed: mlAnalysis.ml_processed,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Report insertion error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json({
      message: 'Report submitted successfully',
      report: data,
      ml_analysis: mlAnalysis,
    });
  } catch (error) {
    console.error('Submit report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET USER REPORTS endpoint
router.get('/list', verifyToken, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id; // Supabase JWT uses 'sub' for user ID

    console.log('Fetching reports for user:', userId);

    const { data, error } = await supabase
      .from('waste_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Reports list error:', error);
      return res.status(500).json({ error: error.message });
    }

    const reports = data || [];
    const reportIds = reports.map((r) => r.id);
    let latestWorkOrderByReport = {};

    if (reportIds.length > 0) {
      const { data: workOrders } = await supabase
        .from('work_orders')
        .select('id, report_id, status, assigned_to, completed_at, completion_image_url, completion_notes')
        .in('report_id', reportIds)
        .order('created_at', { ascending: false });

      latestWorkOrderByReport = (workOrders || []).reduce((acc, row) => {
        if (!acc[row.report_id]) {
          acc[row.report_id] = row;
        }
        return acc;
      }, {});
    }

    res.status(200).json({
      reports: reports.map((report) => ({
        ...report,
        latest_work_order: latestWorkOrderByReport[report.id] || null,
      })),
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET ALL REPORTS (for officers/commissioners) endpoint
router.get('/all', verifyToken, async (req, res) => {
  try {
    const userRole = req.user.role;

    // Only officers, commissioners, and admins can view all reports
    if (!['officer', 'commissioner', 'admin'].includes(userRole)) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    const { data, error } = await supabase
      .from('waste_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205') {
        return res.status(200).json({ reports: [] });
      }
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({
      reports: data || [],
    });
  } catch (error) {
    console.error('Get all reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UPDATE REPORT STATUS endpoint
router.patch('/:reportId/status', verifyToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { status } = req.body;
    const userRole = req.user.role;

    if (!['pending', 'verified', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    if (!['officer', 'commissioner', 'admin'].includes(userRole)) {
      return res.status(403).json({ error: 'Only officers can update status' });
    }

    const { data, error } = await supabase
      .from('waste_reports')
      .update({ status })
      .eq('id', reportId)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({
      message: 'Report status updated',
      report: data,
    });
  } catch (error) {
    console.error('Update report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
