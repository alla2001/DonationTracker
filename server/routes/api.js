import express from 'express';
import database from '../database.js';

const router = express.Router();

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

// Get stats (public)
router.get('/stats', (req, res) => {
  try {
    const stats = database.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Get milestones (public)
router.get('/milestones', (req, res) => {
  try {
    const milestones = database.getAllMilestones();
    const totalAll = database.getTotalDonations();
    const totalMonth = database.getTotalDonationsThisMonth();

    const enriched = milestones.map(m => ({
      ...m,
      is_recurring: Boolean(m.is_recurring),
      current_amount: m.is_recurring ? totalMonth : totalAll,
      progress_percent: Math.min(100, ((m.is_recurring ? totalMonth : totalAll) / m.target_amount) * 100)
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Error getting milestones:', error);
    res.status(500).json({ error: 'Failed to get milestones' });
  }
});

// Create milestone (admin)
router.post('/milestones', requireAdmin, (req, res) => {
  try {
    const { name, description, target_amount, is_recurring, display_order } = req.body;

    if (!name || !target_amount) {
      return res.status(400).json({ error: 'Name and target amount are required' });
    }

    const milestone = database.createMilestone({
      name,
      description,
      target_amount: parseFloat(target_amount),
      is_recurring: Boolean(is_recurring),
      display_order: display_order || 0
    });

    // Broadcast update
    const io = req.app.get('io');
    io.emit('stats', database.getStats());

    res.status(201).json(milestone);
  } catch (error) {
    console.error('Error creating milestone:', error);
    res.status(500).json({ error: 'Failed to create milestone' });
  }
});

// Update milestone (admin)
router.put('/milestones/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, target_amount, is_recurring, display_order } = req.body;

    const existing = database.getMilestoneById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Milestone not found' });
    }

    const milestone = database.updateMilestone(id, {
      name: name || existing.name,
      description: description !== undefined ? description : existing.description,
      target_amount: target_amount ? parseFloat(target_amount) : existing.target_amount,
      is_recurring: is_recurring !== undefined ? Boolean(is_recurring) : existing.is_recurring,
      display_order: display_order !== undefined ? display_order : existing.display_order
    });

    // Broadcast update
    const io = req.app.get('io');
    io.emit('stats', database.getStats());

    res.json(milestone);
  } catch (error) {
    console.error('Error updating milestone:', error);
    res.status(500).json({ error: 'Failed to update milestone' });
  }
});

// Delete milestone (admin)
router.delete('/milestones/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    database.deleteMilestone(id);

    // Broadcast update
    const io = req.app.get('io');
    io.emit('stats', database.getStats());

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting milestone:', error);
    res.status(500).json({ error: 'Failed to delete milestone' });
  }
});

// Get donations (public - limited info)
router.get('/donations', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const donations = database.getRecentDonations(limit);

    // Public view: hide admin who added it
    const publicDonations = donations.map(d => ({
      id: d.id,
      amount: d.amount,
      donor_name: d.donor_name || 'Anonymous',
      message: d.message,
      created_at: d.created_at
    }));

    res.json(publicDonations);
  } catch (error) {
    console.error('Error getting donations:', error);
    res.status(500).json({ error: 'Failed to get donations' });
  }
});

// Get all donations (admin)
router.get('/donations/all', requireAdmin, (req, res) => {
  try {
    const donations = database.getAllDonations();
    res.json(donations);
  } catch (error) {
    console.error('Error getting all donations:', error);
    res.status(500).json({ error: 'Failed to get donations' });
  }
});

// Add donation (admin)
router.post('/donations', requireAdmin, (req, res) => {
  try {
    const { amount, donor_name, message } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }

    const donation = database.addDonation({
      amount: parseFloat(amount),
      donor_name,
      message,
      added_by: req.session.adminUser || 'Web Admin'
    });

    // Check for milestone completions
    const stats = database.getStats();
    const completedMilestones = stats.milestones.filter(m => m.progress_percent >= 100);

    // Broadcast update
    const io = req.app.get('io');
    io.emit('donation', donation);
    io.emit('stats', stats);

    res.status(201).json({
      donation,
      completedMilestones: completedMilestones.map(m => m.name)
    });
  } catch (error) {
    console.error('Error adding donation:', error);
    res.status(500).json({ error: 'Failed to add donation' });
  }
});

// Delete donation (admin)
router.delete('/donations/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    database.deleteDonation(id);

    // Broadcast update
    const io = req.app.get('io');
    io.emit('stats', database.getStats());

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting donation:', error);
    res.status(500).json({ error: 'Failed to delete donation' });
  }
});

// Export data (admin)
router.get('/export', requireAdmin, (req, res) => {
  try {
    const data = {
      milestones: database.getAllMilestones(),
      donations: database.getAllDonations(),
      exported_at: new Date().toISOString()
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="donations-export-${Date.now()}.json"`);
    res.json(data);
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

export default router;
