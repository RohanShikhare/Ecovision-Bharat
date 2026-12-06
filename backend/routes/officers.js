const express = require('express');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

const normalizeRole = (role) => String(role || '').trim().toLowerCase().replace(/-/g, '_');
const SCORE_RULES = {
  resolved: 15,
  rejected: -5,
};

const statusScoreValue = (status) => SCORE_RULES[status] || 0;
const statusResolvedValue = (status) => (status === 'resolved' ? 1 : 0);

const applyCitizenScoreTransition = async ({ userId, fromStatus, toStatus }) => {
  const pointsDelta = statusScoreValue(toStatus) - statusScoreValue(fromStatus);
  const resolvedDelta = statusResolvedValue(toStatus) - statusResolvedValue(fromStatus);

  if (!pointsDelta && !resolvedDelta) {
    return;
  }

  const { data: existing, error: fetchError } = await supabase
    .from('user_scores')
    .select('id, user_id, points, verified_reports, total_reports')
    .eq('user_id', userId)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    throw fetchError;
  }

  if (!existing) {
    await supabase.from('user_scores').insert([
      {
        user_id: userId,
        points: pointsDelta,
        verified_reports: Math.max(0, resolvedDelta),
        total_reports: 0,
      },
    ]);
    return;
  }

  await supabase
    .from('user_scores')
    .update({
      points: (existing.points || 0) + pointsDelta,
      verified_reports: Math.max(0, (existing.verified_reports || 0) + resolvedDelta),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);
};

// Middleware: Check if user is officer
const checkOfficerRole = (req, res, next) => {
  const role = normalizeRole(req.user.role);
  if (!['officer', 'commissioner', 'admin'].includes(role)) {
    return res.status(403).json({ error: 'Only officers can access this resource' });
  }
  next();
};

// GET all reports for officer (not just own)
router.get('/all-reports', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { filter = 'all' } = req.query; // all, pending, verified, in_progress, resolved

    let query = supabase
      .from('waste_reports')
      .select('*')
      .order('created_at', { ascending: false });

    // Apply status filter
    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Fetch all reports error:', error);
      return res.status(500).json({ error: error.message });
    }

    const reports = data || [];
    const reportIds = reports.map((r) => r.id);

    let workOrderByReportId = {};
    if (reportIds.length > 0) {
      const { data: workOrders } = await supabase
        .from('work_orders')
        .select('*')
        .in('report_id', reportIds)
        .order('created_at', { ascending: false });

      workOrderByReportId = (workOrders || []).reduce((acc, row) => {
        if (!acc[row.report_id]) {
          acc[row.report_id] = row;
        }
        return acc;
      }, {});
    }

    const enrichedReports = reports.map((report) => ({
      ...report,
      latest_work_order: workOrderByReportId[report.id] || null,
    }));

    res.status(200).json({ reports: enrichedReports });
  } catch (error) {
    console.error('Get all reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/workers', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, role')
      .eq('role', 'sanitation_worker')
      .order('full_name', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ workers: data || [] });
  } catch (error) {
    console.error('Fetch workers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:reportId/assign-worker', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { workerId, notes } = req.body;
    const officerId = req.user.sub || req.user.id;

    if (!workerId) {
      return res.status(400).json({ error: 'workerId is required' });
    }

    const { data: worker, error: workerError } = await supabase
      .from('users')
      .select('id, role, full_name')
      .eq('id', workerId)
      .single();

    if (workerError || !worker || normalizeRole(worker.role) !== 'sanitation_worker') {
      return res.status(400).json({ error: 'Selected worker is invalid' });
    }

    const { data: report, error: reportError } = await supabase
      .from('waste_reports')
      .select('id, user_id, description')
      .eq('id', reportId)
      .single();

    if (reportError || !report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const payload = {
      report_id: reportId,
      assigned_to: workerId,
      assigned_by: officerId,
      status: 'assigned',
      description: report.description,
      notes: notes || null,
    };

    let { data: workOrder, error: workOrderError } = await supabase
      .from('work_orders')
      .insert([payload])
      .select('*')
      .single();

    // Backward compatibility: older DB schema may not have assigned_by yet.
    if (workOrderError && workOrderError.code === '42703') {
      const fallbackPayload = {
        report_id: reportId,
        assigned_to: workerId,
        status: 'assigned',
        description: report.description,
        notes: notes || null,
      };

      const fallbackResult = await supabase
        .from('work_orders')
        .insert([fallbackPayload])
        .select('*')
        .single();

      workOrder = fallbackResult.data;
      workOrderError = fallbackResult.error;
    }

    if (workOrderError) {
      if (workOrderError.code === '42501') {
        return res.status(500).json({
          error: 'Database permissions issue. Ensure backend uses SUPABASE_SERVICE_ROLE_KEY and restart backend.',
        });
      }

      return res.status(500).json({ error: workOrderError.message });
    }

    await supabase
      .from('waste_reports')
      .update({ status: 'in_progress' })
      .eq('id', reportId);

    await createNotification({
      userId: workerId,
      title: 'New cleanup assignment',
      message: `You have been assigned a new cleanup request by Ward Officer.`,
      type: 'assignment',
      metadata: { reportId, workOrderId: workOrder.id },
    });

    await createNotification({
      userId: report.user_id,
      title: 'Your report is now in progress',
      message: 'A sanitation worker has been assigned to your request.',
      type: 'status_update',
      metadata: { reportId, workOrderId: workOrder.id },
    });

    res.status(201).json({ message: 'Worker assigned successfully', workOrder });
  } catch (error) {
    console.error('Assign worker error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:reportId/resolve-from-worker', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { comments } = req.body;

    const { data: report, error: reportError } = await supabase
      .from('waste_reports')
      .select('id, user_id, status')
      .eq('id', reportId)
      .single();

    if (reportError || !report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const { data: completedWorkOrder, error: orderError } = await supabase
      .from('work_orders')
      .select('*')
      .eq('report_id', reportId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (orderError) {
      return res.status(500).json({ error: orderError.message });
    }

    if (!completedWorkOrder) {
      return res.status(400).json({ error: 'No completed worker update available for resolution' });
    }

    const { data: updatedReport, error: updateError } = await supabase
      .from('waste_reports')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', reportId)
      .select('*')
      .single();

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

    await applyCitizenScoreTransition({
      userId: report.user_id,
      fromStatus: report.status,
      toStatus: 'resolved',
    });

    await createNotification({
      userId: report.user_id,
      title: 'Request resolved by ward office',
      message: 'Your reported issue has been resolved. You can view the after-cleaning image in report details.',
      type: 'resolved',
      metadata: {
        reportId,
        workOrderId: completedWorkOrder.id,
        afterImageUrl: completedWorkOrder.completion_image_url,
        comments: comments || null,
      },
    });

    res.status(200).json({
      message: 'Report resolved after before/after review',
      report: updatedReport,
      workOrder: completedWorkOrder,
    });
  } catch (error) {
    console.error('Resolve from worker error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET officer statistics dashboard
router.get('/dashboard-stats', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    // Fetch all reports with their statuses and ML severity
    const { data: allReports, error: reportsError } = await supabase
      .from('waste_reports')
      .select('id, status, created_at, severity, ml_severity, ml_processed');

    if (reportsError) {
      console.error('Reports fetch error:', reportsError);
      return res.status(500).json({ error: reportsError.message });
    }

    const reports = allReports || [];

    // Calculate statistics
    const totalReports = reports.length;
    const pendingReports = reports.filter((r) => r.status === 'pending').length;
    const verifiedReports = reports.filter((r) => r.status === 'verified').length;
    const inProgressReports = reports.filter((r) => r.status === 'in_progress').length;
    const resolvedReports = reports.filter((r) => r.status === 'resolved').length;
    
    // High priority: use ML severity if available, fall back to manual severity
    const highPriorityReports = reports.filter((r) => {
      const priority = r.ml_processed ? r.ml_severity : r.severity;
      return priority === 'high' || priority === 'critical';
    }).length;
    
    // Critical priority: only from ML severity
    const criticalReports = reports.filter((r) => r.ml_severity === 'critical').length;

    // Calculate weekly resolved (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weeklyResolved = reports.filter(
      (r) => r.status === 'resolved' && new Date(r.created_at) > sevenDaysAgo
    ).length;

    // Average response time (simplified - time from creation to verification)
    const averageResponseTime = 0; // TODO: calculate from verified reports

    res.status(200).json({
      stats: {
        totalReports,
        pendingReports,
        verifiedReports,
        inProgressReports,
        resolvedReports,
        highPriorityReports,
        criticalReports,
        weeklyResolved,
        averageResponseTime,
      },
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// VERIFY report (officer confirms authenticity)
router.post('/:reportId/verify', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { verified, comments } = req.body;
    const officerId = req.user.sub || req.user.id;

    const { data: currentReport, error: currentReportError } = await supabase
      .from('waste_reports')
      .select('id, user_id, status')
      .eq('id', reportId)
      .single();

    if (currentReportError || !currentReport) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Update waste_reports status
    const { data: reportData, error: reportError } = await supabase
      .from('waste_reports')
      .update({
        status: verified ? 'verified' : 'rejected',
        verified_by: officerId,
        verified_at: new Date().toISOString(),
      })
      .eq('id', reportId)
      .select()
      .single();

    if (reportError) {
      console.error('Report verification error:', reportError);
      return res.status(500).json({ error: reportError.message });
    }

    // Create verification record
    const { error: verificationError } = await supabase
      .from('verifications')
      .insert([
        {
          report_id: reportId,
          verifier_id: officerId,
          verified: verified,
          comments: comments,
        },
      ]);

    if (verificationError) {
      console.error('Verification record error:', verificationError);
    }

    await applyCitizenScoreTransition({
      userId: currentReport.user_id,
      fromStatus: currentReport.status,
      toStatus: verified ? 'verified' : 'rejected',
    });

    res.status(200).json({
      message: verified ? 'Report verified successfully' : 'Report rejected',
      report: reportData,
    });
  } catch (error) {
    console.error('Verify report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UPDATE report status to in_progress, resolved, etc.
router.patch('/:reportId/status', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { status, comments } = req.body;

    if (!['pending', 'verified', 'in_progress', 'resolved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const { data: currentReport, error: currentReportError } = await supabase
      .from('waste_reports')
      .select('id, user_id, status')
      .eq('id', reportId)
      .single();

    if (currentReportError || !currentReport) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const { data, error } = await supabase
      .from('waste_reports')
      .update({ status })
      .eq('id', reportId)
      .select()
      .single();

    if (error) {
      console.error('Status update error:', error);
      return res.status(500).json({ error: error.message });
    }

    await applyCitizenScoreTransition({
      userId: currentReport.user_id,
      fromStatus: currentReport.status,
      toStatus: status,
    });

    // Store comment in verification table if needed
    if (comments) {
      const officerId = req.user.sub || req.user.id;
      await supabase.from('verifications').insert([
        {
          report_id: reportId,
          verifier_id: officerId,
          comments: `[${status}] ${comments}`,
        },
      ]);
    }

    res.status(200).json({
      message: 'Report status updated',
      report: data,
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET verification comments for a report
router.get('/:reportId/comments', verifyToken, checkOfficerRole, async (req, res) => {
  try {
    const { reportId } = req.params;

    const { data, error } = await supabase
      .from('verifications')
      .select('*')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Fetch comments error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ comments: data || [] });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
