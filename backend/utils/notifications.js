const supabase = require('../supabaseClient');

async function createNotification({ userId, title, message, type = 'info', metadata = {} }) {
  if (!userId || !title || !message) {
    return;
  }

  try {
    await supabase.from('notifications').insert([
      {
        user_id: userId,
        title,
        message,
        type,
        metadata,
        is_read: false,
      },
    ]);
  } catch (error) {
    // Notification failures should not break core workflow.
    console.warn('Notification creation failed:', error.message);
  }
}

module.exports = {
  createNotification,
};
