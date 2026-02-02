import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'donations.db');

const db = new Database(dbPath);

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  -- Milestones (goals)
  CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    target_amount REAL NOT NULL,
    is_recurring BOOLEAN DEFAULT 0,
    display_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Donations
  CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    donor_name TEXT,
    message TEXT,
    added_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Monthly progress tracking (for recurring milestones)
  CREATE TABLE IF NOT EXISTS monthly_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    milestone_id INTEGER,
    month TEXT NOT NULL,
    amount_collected REAL DEFAULT 0,
    FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE CASCADE
  );

  -- Settings
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Prepared statements for better performance
const statements = {
  // Milestones
  getAllMilestones: db.prepare(`
    SELECT * FROM milestones ORDER BY display_order ASC, id ASC
  `),

  getMilestoneById: db.prepare(`
    SELECT * FROM milestones WHERE id = ?
  `),

  createMilestone: db.prepare(`
    INSERT INTO milestones (name, description, target_amount, is_recurring, display_order)
    VALUES (@name, @description, @target_amount, @is_recurring, @display_order)
  `),

  updateMilestone: db.prepare(`
    UPDATE milestones
    SET name = @name, description = @description, target_amount = @target_amount,
        is_recurring = @is_recurring, display_order = @display_order
    WHERE id = @id
  `),

  deleteMilestone: db.prepare(`
    DELETE FROM milestones WHERE id = ?
  `),

  // Donations
  getAllDonations: db.prepare(`
    SELECT * FROM donations ORDER BY created_at DESC
  `),

  getRecentDonations: db.prepare(`
    SELECT * FROM donations ORDER BY created_at DESC LIMIT ?
  `),

  getDonationsThisMonth: db.prepare(`
    SELECT * FROM donations
    WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
    ORDER BY created_at DESC
  `),

  getTotalDonations: db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM donations
  `),

  getTotalDonationsThisMonth: db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM donations
    WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
  `),

  addDonation: db.prepare(`
    INSERT INTO donations (amount, donor_name, message, added_by)
    VALUES (@amount, @donor_name, @message, @added_by)
  `),

  deleteDonation: db.prepare(`
    DELETE FROM donations WHERE id = ?
  `),

  // Monthly progress
  getMonthlyProgress: db.prepare(`
    SELECT * FROM monthly_progress WHERE milestone_id = ? AND month = ?
  `),

  upsertMonthlyProgress: db.prepare(`
    INSERT INTO monthly_progress (milestone_id, month, amount_collected)
    VALUES (@milestone_id, @month, @amount)
    ON CONFLICT(milestone_id, month) DO UPDATE SET amount_collected = @amount
  `),

  archiveMonthlyProgress: db.prepare(`
    INSERT OR REPLACE INTO monthly_progress (milestone_id, month, amount_collected)
    SELECT id, @month, @amount FROM milestones WHERE is_recurring = 1
  `),

  // Settings
  getSetting: db.prepare(`
    SELECT value FROM settings WHERE key = ?
  `),

  setSetting: db.prepare(`
    INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)
  `)
};

// Add unique constraint for monthly_progress if not exists
try {
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_monthly_progress_unique ON monthly_progress(milestone_id, month)`);
} catch (e) {
  // Index might already exist
}

// Database helper functions
export const database = {
  // Milestones
  getAllMilestones() {
    return statements.getAllMilestones.all();
  },

  getMilestoneById(id) {
    return statements.getMilestoneById.get(id);
  },

  createMilestone(milestone) {
    const result = statements.createMilestone.run({
      name: milestone.name,
      description: milestone.description || null,
      target_amount: milestone.target_amount,
      is_recurring: milestone.is_recurring ? 1 : 0,
      display_order: milestone.display_order || 0
    });
    return { id: result.lastInsertRowid, ...milestone };
  },

  updateMilestone(id, milestone) {
    statements.updateMilestone.run({
      id,
      name: milestone.name,
      description: milestone.description || null,
      target_amount: milestone.target_amount,
      is_recurring: milestone.is_recurring ? 1 : 0,
      display_order: milestone.display_order || 0
    });
    return this.getMilestoneById(id);
  },

  deleteMilestone(id) {
    return statements.deleteMilestone.run(id);
  },

  // Donations
  getAllDonations() {
    return statements.getAllDonations.all();
  },

  getRecentDonations(limit = 10) {
    return statements.getRecentDonations.all(limit);
  },

  getDonationsThisMonth() {
    return statements.getDonationsThisMonth.all();
  },

  getTotalDonations() {
    return statements.getTotalDonations.get().total;
  },

  getTotalDonationsThisMonth() {
    return statements.getTotalDonationsThisMonth.get().total;
  },

  addDonation(donation) {
    const result = statements.addDonation.run({
      amount: donation.amount,
      donor_name: donation.donor_name || null,
      message: donation.message || null,
      added_by: donation.added_by || null
    });
    return {
      id: result.lastInsertRowid,
      ...donation,
      created_at: new Date().toISOString()
    };
  },

  deleteDonation(id) {
    return statements.deleteDonation.run(id);
  },

  // Stats
  getStats() {
    const milestones = this.getAllMilestones();
    const totalAll = this.getTotalDonations();
    const totalMonth = this.getTotalDonationsThisMonth();

    return {
      milestones: milestones.map(m => ({
        ...m,
        current_amount: m.is_recurring ? totalMonth : totalAll,
        progress_percent: Math.min(100, ((m.is_recurring ? totalMonth : totalAll) / m.target_amount) * 100)
      })),
      total_all_time: totalAll,
      total_this_month: totalMonth,
      donation_count: statements.getAllDonations.all().length
    };
  },

  // Monthly reset for recurring milestones
  performMonthlyReset() {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const totalMonth = this.getTotalDonationsThisMonth();

    // Archive current progress for recurring milestones
    const recurringMilestones = this.getAllMilestones().filter(m => m.is_recurring);
    for (const milestone of recurringMilestones) {
      db.prepare(`
        INSERT OR REPLACE INTO monthly_progress (milestone_id, month, amount_collected)
        VALUES (?, ?, ?)
      `).run(milestone.id, currentMonth, totalMonth);
    }

    return { archived: recurringMilestones.length, month: currentMonth };
  },

  // Settings
  getSetting(key) {
    const row = statements.getSetting.get(key);
    return row ? row.value : null;
  },

  setSetting(key, value) {
    statements.setSetting.run(key, value);
  },

  // Close database
  close() {
    db.close();
  }
};

export default database;
