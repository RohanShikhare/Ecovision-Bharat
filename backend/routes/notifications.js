const express = require('express');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/my', verifyToken, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id;

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ notifications: data || [] });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:notificationId/read', verifyToken, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id;
    const { notificationId } = req.params;

    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json({ notification: data });
  } catch (error) {
    console.error('Read notification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
