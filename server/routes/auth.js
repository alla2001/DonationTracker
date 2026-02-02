import express from 'express';

const router = express.Router();

// Login
router.post('/login', (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    console.error('ADMIN_PASSWORD not set in environment');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  if (password === adminPassword) {
    req.session.isAdmin = true;
    req.session.adminUser = 'Web Admin';
    res.json({ success: true, message: 'Login successful' });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

// Check auth status
router.get('/status', (req, res) => {
  res.json({
    isAuthenticated: Boolean(req.session && req.session.isAdmin),
    user: req.session?.adminUser || null
  });
});

export default router;
