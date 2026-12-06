const jwt = require('jsonwebtoken');
const supabase = require('../supabaseClient');

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ error: 'No authorization header' });
    }

    const token = authHeader.split(' ')[1]; // Extract token from "Bearer token"
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Verify JWT structure (basic check)
    const decoded = jwt.decode(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Attach decoded token to request
    req.user = decoded;
    
    // Fetch user role from database to include in request
    const userId = decoded.sub || decoded.id;
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileError) {
      console.warn(`⚠️ Could not fetch user role for ${userId}:`, profileError.message);
      // Don't block - set default role
      req.user.role = 'citizen';
    } else if (userProfile) {
      req.user.role = String(userProfile.role || 'citizen').trim().toLowerCase().replace(/-/g, '_');
    } else {
      req.user.role = 'citizen';
    }

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = { verifyToken };
