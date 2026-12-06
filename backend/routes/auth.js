const express = require('express');
const supabase = require('../supabaseClient');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// SIGNUP endpoint
router.post('/signup', async (req, res) => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Email, password, and full_name are required' });
    }

    // Sign up user with Supabase Auth
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: full_name,
        },
      },
    });

    if (signUpError) {
      return res.status(400).json({ error: signUpError.message });
    }

    // Insert user profile in public.users table (optional)
    if (signUpData.user) {
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: signUpData.user.id,
          email: email,
          full_name: full_name,
          role: 'citizen', // Default role
          created_at: new Date(),
        })
        .select()
        .single();

      if (profileError) {
        // Check if it's a "table not found" error
        if (profileError.code === 'PGRST205') {
          console.warn('⚠️  Note: Database schema not set up. Run SUPABASE_SCHEMA.sql to enable full features.');
          console.warn('Signup still works - profile will be created once schema is set up.');
        } else {
          console.error('Profile creation error:', profileError);
        }
        // Continue signup anyway - auth still works without profile
      }
    }

    res.status(201).json({
      message: supabase.isOffline
        ? 'Offline account created! You can sign in immediately.'
        : 'Signup successful. Please check your email to confirm.',
      user: signUpData.user,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// LOGIN endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Sign in user with Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    // Fetch user profile (optional - works even if table doesn't exist)
    let userRole = 'citizen'; // Default role
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      if (profileError.code === 'PGRST205') {
        console.warn('⚠️  Note: Database schema not set up. Please run SUPABASE_SCHEMA.sql');
      } else if (profileError.code !== 'PGRST116') { // Not "no rows found"
        console.warn('Profile fetch warning:', profileError.message);
      }
      // Use default role if profile not found
    } else if (profile?.role) {
      userRole = profile.role;
    }

    res.status(200).json({
      message: 'Login successful',
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: profile?.full_name || data.user.user_metadata?.full_name,
        name: profile?.full_name || data.user.user_metadata?.full_name,
        role: userRole,
      },
      session: data.session,
      accessToken: data.session.access_token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET user profile (protected route)
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id;

    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    res.status(200).json(profile);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// LOGOUT endpoint (frontend-side, but we can include for consistency)
router.post('/logout', verifyToken, async (req, res) => {
  try {
    res.status(200).json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// VERIFY ROLE PASSWORD endpoint (for switching roles)
router.post('/verify-role-password', verifyToken, async (req, res) => {
  try {
    const { role, password } = req.body;
    const userId = req.user.sub || req.user.id;

    if (!role || !password) {
      return res.status(400).json({ error: 'Role and password are required' });
    }

    const normalizedRole = String(role).trim().toLowerCase().replace(/-/g, '_');

    const rolePasswordEnvMap = {
      officer: 'OFFICER_PASSWORD',
      sanitation_worker: 'SANITATION_WORKER_PASSWORD',
      commissioner: 'COMMISSIONER_PASSWORD',
      admin: 'ADMIN_PASSWORD',
    };

    const rolePasswordEnv = rolePasswordEnvMap[normalizedRole];
    const storedPassword = rolePasswordEnv ? process.env[rolePasswordEnv] : undefined;

    if (!storedPassword) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // Verify password
    if (password !== storedPassword) {
      return res.status(401).json({ error: 'Incorrect password for this role' });
    }

    // Update user's role in database (allow role change with correct password)
    const { data: updatedProfile, error: updateError } = await supabase
      .from('users')
      .update({ role: normalizedRole })
      .eq('id', userId)
      .select()
      .single();

    if (updateError) {
      console.error('Role update error:', updateError);

      if (updateError.code === '23514') {
        return res.status(500).json({
          error:
            'Database role constraint is outdated. Run MIGRATION_SANITATION_WORKFLOW.sql in Supabase to allow sanitation_worker role.',
        });
      }

      return res.status(500).json({ error: 'Failed to update role' });
    }

    // Return success with updated role info
    res.status(200).json({
      message: 'Role verified and updated successfully',
      role: updatedProfile.role,
    });
  } catch (error) {
    console.error('Role verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// OFFLINE TESTING helpers: list pre-seeded demo accounts & reset local dummy database
router.get('/offline-accounts', (req, res) => {
  if (!supabase.isOffline) {
    return res.status(404).json({ error: 'Offline testing endpoints are only available in offline mode' });
  }
  const rolePasswords = {
    citizen: null,
    officer: process.env.OFFICER_PASSWORD || 'officer123',
    sanitation_worker: process.env.SANITATION_WORKER_PASSWORD || 'sanitation123',
    commissioner: process.env.COMMISSIONER_PASSWORD || 'commissioner123',
    admin: process.env.ADMIN_PASSWORD || 'admin123',
  };
  const accounts = supabase.getOfflineSeedAccounts().map((acc) => ({
    ...acc,
    rolePassword: rolePasswords[acc.role] || null,
  }));
  res.status(200).json({ offlineMode: true, accounts });
});

router.post('/offline-reset', (req, res) => {
  if (!supabase.isOffline) {
    return res.status(404).json({ error: 'Offline reset is only available in offline mode' });
  }
  supabase.resetOfflineDb();
  res.status(200).json({ message: 'Offline dummy database reset to initial state' });
});

module.exports = router;
