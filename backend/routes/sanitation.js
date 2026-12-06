const express = require('express');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

const checkSanitationRole = (req, res, next) => {
  if (!['sanitation_worker', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only sanitation workers can access this resource' });
  }
  next();
};

router.get('/my-assignments', verifyToken, checkSanitationRole, async (req, res) => {
  try {
    const workerId = req.user.sub || req.user.id;

    const { data, error } = await supabase
      .from('work_orders')
      .select(`
        *,
        waste_reports (
          id,
          description,
          image_url,
          photo_url,
          location_name,
          address,
          status,
          created_at,
          user_id,
          verified_by
        )
      `)
      .eq('assigned_to', workerId)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ assignments: data || [] });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/work-orders/:workOrderId/start', verifyToken, checkSanitationRole, async (req, res) => {
  try {
    const workerId = req.user.sub || req.user.id;
    const { workOrderId } = req.params;

    const { data: workOrder, error: fetchError } = await supabase
      .from('work_orders')
      .select('id, report_id, assigned_to, status')
      .eq('id', workOrderId)
      .single();

    if (fetchError || !workOrder) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    if (workOrder.assigned_to !== workerId) {
      return res.status(403).json({ error: 'This work order is not assigned to you' });
    }

    if (!['assigned', 'pending'].includes(workOrder.status)) {
      return res.status(400).json({ error: 'Work order cannot be started in current state' });
    }

    const { data, error } = await supabase
      .from('work_orders')
      .update({ status: 'in_progress', updated_at: new Date().toISOString() })
      .eq('id', workOrderId)
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    await supabase
      .from('waste_reports')
      .update({ status: 'in_progress' })
      .eq('id', workOrder.report_id);

    res.status(200).json({ message: 'Work started', workOrder: data });
  } catch (error) {
    console.error('Start work error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/work-orders/:workOrderId/complete', verifyToken, checkSanitationRole, async (req, res) => {
  try {
    const workerId = req.user.sub || req.user.id;
    const { workOrderId } = req.params;
    const { afterImageUrl, completionNotes } = req.body;

    if (!afterImageUrl) {
      return res.status(400).json({ error: 'After-cleaning image is required' });
    }

    const { data: workOrder, error: fetchError } = await supabase
      .from('work_orders')
      .select(`
        id,
        report_id,
        assigned_to,
        status,
        waste_reports (
          id,
          user_id,
          verified_by,
          description
        )
      `)
      .eq('id', workOrderId)
      .single();

    if (fetchError || !workOrder) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    if (workOrder.assigned_to !== workerId) {
      return res.status(403).json({ error: 'This work order is not assigned to you' });
    }

    if (!['assigned', 'in_progress'].includes(workOrder.status)) {
      return res.status(400).json({ error: 'Work order cannot be completed in current state' });
    }

    const completedAt = new Date().toISOString();

    const { data, error } = await supabase
      .from('work_orders')
      .update({
        status: 'completed',
        completion_image_url: afterImageUrl,
        completion_notes: completionNotes || null,
        completed_at: completedAt,
        updated_at: completedAt,
      })
      .eq('id', workOrderId)
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    await createNotification({
      userId: workOrder.waste_reports?.verified_by,
      title: 'Cleanup completed by sanitation worker',
      message: 'A worker submitted the after-cleaning photo. Please compare before/after and resolve the report.',
      type: 'worker_update',
      metadata: {
        reportId: workOrder.report_id,
        workOrderId,
        afterImageUrl,
      },
    });

    await createNotification({
      userId: workOrder.waste_reports?.user_id,
      title: 'Cleanup update on your report',
      message: 'Sanitation worker marked the task completed. Officer review is pending final resolution.',
      type: 'worker_update',
      metadata: {
        reportId: workOrder.report_id,
        workOrderId,
        afterImageUrl,
      },
    });

    res.status(200).json({
      message: 'Work marked as completed. Officer and citizen have been notified.',
      workOrder: data,
    });
  } catch (error) {
    console.error('Complete work error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
