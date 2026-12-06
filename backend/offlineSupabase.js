const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const DB_PATH = path.join(__dirname, 'offline_db.json');
const OFFLINE_JWT_SECRET = 'ecovision-offline-local-secret';
const BACKEND_BASE_URL = `http://localhost:${process.env.PORT || 5000}`;

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 24 * 3600 * 1000).toISOString();

function createSeedData() {
  const users = [
    {
      id: 'citizen-demo-1',
      email: 'citizen@ecovision.local',
      password: 'password123',
      full_name: 'Aarav Sharma',
      role: 'citizen',
      created_at: daysAgo(20),
    },
    {
      id: 'citizen-demo-2',
      email: 'priya@ecovision.local',
      password: 'password123',
      full_name: 'Priya Verma',
      role: 'citizen',
      created_at: daysAgo(18),
    },
    {
      id: 'officer-demo-1',
      email: 'officer@ecovision.local',
      password: 'password123',
      full_name: 'Vikram Mehta',
      role: 'officer',
      created_at: daysAgo(30),
    },
    {
      id: 'worker-demo-1',
      email: 'worker@ecovision.local',
      password: 'password123',
      full_name: 'Ramesh Kumar',
      role: 'sanitation_worker',
      created_at: daysAgo(25),
    },
    {
      id: 'worker-demo-2',
      email: 'worker2@ecovision.local',
      password: 'password123',
      full_name: 'Sunita Devi',
      role: 'sanitation_worker',
      created_at: daysAgo(25),
    },
    {
      id: 'commissioner-demo-1',
      email: 'commissioner@ecovision.local',
      password: 'password123',
      full_name: 'Ananya Rao',
      role: 'commissioner',
      created_at: daysAgo(40),
    },
    {
      id: 'admin-demo-1',
      email: 'admin@ecovision.local',
      password: 'password123',
      full_name: 'Rohan Singh',
      role: 'admin',
      created_at: daysAgo(45),
    },
  ];

  const waste_reports = [
    {
      id: 'rep-1001-pending-delhi',
      user_id: 'citizen-demo-1',
      title: 'Overflowing garbage pile near Connaught Place Block B',
      description: 'Overflowing garbage pile near Connaught Place Block B with mixed plastic bottles and food waste blocking the footpath.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-1.jpg`,
      latitude: 28.6315,
      longitude: 77.2167,
      location_name: 'Connaught Place Block B, New Delhi (Offline Demo)',
      status: 'pending',
      ml_processed: true,
      trash_count: 18,
      trash_confidence: 0.84,
      scene_litter_score: 0.82,
      ml_severity: 'critical',
      ml_analysis: {
        stats: { count: 18, dirty_score: 0.82, hybrid_score: 0.85, scene_litter: 82, ml_severity: 'critical' },
        detections: [{ class: 'bottle', confidence: 0.86 }, { class: 'cup', confidence: 0.82 }],
      },
      created_at: hoursAgo(3),
    },
    {
      id: 'rep-1002-verified-mumbai',
      user_id: 'citizen-demo-1',
      title: 'Dumped packaging waste behind Dadar Market',
      description: 'Dumped packaging waste and discarded cartons behind Dadar Market entrance.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-2.jpg`,
      latitude: 19.0178,
      longitude: 72.8478,
      location_name: 'Dadar Market West, Mumbai (Offline Demo)',
      status: 'verified',
      verified_by: 'officer-demo-1',
      verified_at: hoursAgo(10),
      ml_processed: true,
      trash_count: 11,
      trash_confidence: 0.78,
      scene_litter_score: 0.64,
      ml_severity: 'high',
      ml_analysis: {
        stats: { count: 11, dirty_score: 0.64, hybrid_score: 0.68, scene_litter: 64, ml_severity: 'high' },
        detections: [{ class: 'bottle', confidence: 0.78 }],
      },
      created_at: hoursAgo(14),
    },
    {
      id: 'rep-1003-inprogress-blr',
      user_id: 'citizen-demo-1',
      title: 'Plastic litter scattered near Indiranagar Metro pillar',
      description: 'Plastic litter and single-use cups scattered near Indiranagar Metro pillar 42.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-3.jpg`,
      latitude: 12.9784,
      longitude: 77.6408,
      location_name: 'Indiranagar 100ft Road, Bengaluru (Offline Demo)',
      status: 'in_progress',
      verified_by: 'officer-demo-1',
      verified_at: daysAgo(1),
      ml_processed: true,
      trash_count: 7,
      trash_confidence: 0.72,
      scene_litter_score: 0.48,
      ml_severity: 'medium',
      ml_analysis: {
        stats: { count: 7, dirty_score: 0.48, hybrid_score: 0.51, scene_litter: 48, ml_severity: 'medium' },
        detections: [{ class: 'cup', confidence: 0.72 }],
      },
      created_at: daysAgo(2),
    },
    {
      id: 'rep-1004-worker-done-pune',
      user_id: 'citizen-demo-2',
      title: 'Market bin overflow near FC Road Pune',
      description: 'Municipal bin overflow on FC Road sidewalk; sanitation worker completed cleanup and uploaded proof.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-2.jpg`,
      latitude: 18.5204,
      longitude: 73.8567,
      location_name: 'Fergusson College Road, Pune (Offline Demo)',
      status: 'in_progress',
      verified_by: 'officer-demo-1',
      verified_at: daysAgo(2),
      ml_processed: true,
      trash_count: 14,
      trash_confidence: 0.81,
      scene_litter_score: 0.71,
      ml_severity: 'high',
      ml_analysis: {
        stats: { count: 14, dirty_score: 0.71, hybrid_score: 0.74, scene_litter: 71, ml_severity: 'high' },
        detections: [{ class: 'bottle', confidence: 0.81 }],
      },
      created_at: daysAgo(3),
    },
    {
      id: 'rep-1005-resolved-jaipur',
      user_id: 'citizen-demo-1',
      title: 'Roadside waste cleared near Hawa Mahal Chowk',
      description: 'Roadside plastic waste near Hawa Mahal Chowk cleared and verified.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-1.jpg`,
      latitude: 26.9239,
      longitude: 75.8267,
      location_name: 'Hawa Mahal Road, Jaipur (Offline Demo)',
      status: 'resolved',
      verified_by: 'officer-demo-1',
      verified_at: daysAgo(4),
      resolved_at: daysAgo(3),
      ml_processed: true,
      trash_count: 9,
      trash_confidence: 0.76,
      scene_litter_score: 0.59,
      ml_severity: 'high',
      ml_analysis: {
        stats: { count: 9, dirty_score: 0.59, hybrid_score: 0.61, scene_litter: 59, ml_severity: 'high' },
        detections: [{ class: 'bottle', confidence: 0.76 }],
      },
      created_at: daysAgo(5),
    },
    {
      id: 'rep-1006-resolved-chennai',
      user_id: 'citizen-demo-2',
      title: 'Beachfront litter near Marina Promenade',
      description: 'Bottles and food wrappers along Marina service lane.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-3.jpg`,
      latitude: 13.05,
      longitude: 80.2824,
      location_name: 'Marina Beach Promenade, Chennai (Offline Demo)',
      status: 'resolved',
      verified_by: 'officer-demo-1',
      verified_at: daysAgo(6),
      resolved_at: daysAgo(5),
      ml_processed: true,
      trash_count: 6,
      trash_confidence: 0.7,
      scene_litter_score: 0.42,
      ml_severity: 'medium',
      ml_analysis: {
        stats: { count: 6, dirty_score: 0.42, hybrid_score: 0.44, scene_litter: 42, ml_severity: 'medium' },
        detections: [{ class: 'bottle', confidence: 0.7 }],
      },
      created_at: daysAgo(7),
    },
    {
      id: 'rep-1007-pending-hyd',
      user_id: 'citizen-demo-2',
      title: 'Corner dump spot near Charminar Bazaar',
      description: 'Mixed dry waste pile accumulating beside market corner.',
      image_url: `${BACKEND_BASE_URL}/uploads/samples/waste-pile-1.jpg`,
      latitude: 17.3616,
      longitude: 78.4747,
      location_name: 'Charminar Bazaar Lane, Hyderabad (Offline Demo)',
      status: 'pending',
      ml_processed: true,
      trash_count: 4,
      trash_confidence: 0.65,
      scene_litter_score: 0.34,
      ml_severity: 'medium',
      ml_analysis: {
        stats: { count: 4, dirty_score: 0.34, hybrid_score: 0.36, scene_litter: 34, ml_severity: 'medium' },
        detections: [{ class: 'bowl', confidence: 0.65 }],
      },
      created_at: hoursAgo(6),
    },
  ];

  const work_orders = [
    {
      id: 'wo-2001-assigned',
      report_id: 'rep-1002-verified-mumbai',
      assigned_to: 'worker-demo-1',
      assigned_by: 'officer-demo-1',
      status: 'assigned',
      description: 'Dumped packaging waste and discarded cartons behind Dadar Market entrance.',
      notes: 'Clear cartons and sweep surrounding drain edge.',
      completion_image_url: null,
      completion_notes: null,
      completed_at: null,
      created_at: hoursAgo(8),
      updated_at: hoursAgo(8),
    },
    {
      id: 'wo-2002-inprogress',
      report_id: 'rep-1003-inprogress-blr',
      assigned_to: 'worker-demo-1',
      assigned_by: 'officer-demo-1',
      status: 'in_progress',
      description: 'Plastic litter and single-use cups scattered near Indiranagar Metro pillar 42.',
      notes: 'Segregate plastic bottles before transport.',
      completion_image_url: null,
      completion_notes: null,
      completed_at: null,
      created_at: daysAgo(1),
      updated_at: hoursAgo(4),
    },
    {
      id: 'wo-2003-completed-review',
      report_id: 'rep-1004-worker-done-pune',
      assigned_to: 'worker-demo-2',
      assigned_by: 'officer-demo-1',
      status: 'completed',
      description: 'Municipal bin overflow on FC Road sidewalk; sanitation worker completed cleanup and uploaded proof.',
      notes: 'High footfall area — priority clearance.',
      completion_image_url: `${BACKEND_BASE_URL}/uploads/samples/cleaned-after-1.jpg`,
      completion_notes: 'Cleared overflow bin, sanitized pavement, and dispatched waste van.',
      completed_at: hoursAgo(2),
      created_at: daysAgo(2),
      updated_at: hoursAgo(2),
    },
    {
      id: 'wo-2004-resolved-jaipur',
      report_id: 'rep-1005-resolved-jaipur',
      assigned_to: 'worker-demo-1',
      assigned_by: 'officer-demo-1',
      status: 'completed',
      description: 'Roadside plastic waste near Hawa Mahal Chowk cleared and verified.',
      notes: 'Standard morning ward sweep.',
      completion_image_url: `${BACKEND_BASE_URL}/uploads/samples/cleaned-after-1.jpg`,
      completion_notes: 'Spot cleaned completely.',
      completed_at: daysAgo(3),
      created_at: daysAgo(4),
      updated_at: daysAgo(3),
    },
  ];

  const verifications = [
    {
      id: 'ver-3001',
      report_id: 'rep-1002-verified-mumbai',
      verifier_id: 'officer-demo-1',
      verified: true,
      comments: 'Verified via ML litter score and assigned for ward dispatch.',
      created_at: hoursAgo(10),
    },
    {
      id: 'ver-3002',
      report_id: 'rep-1005-resolved-jaipur',
      verifier_id: 'officer-demo-1',
      verified: true,
      comments: 'Before/after cleanup verified. Spot is clean.',
      created_at: daysAgo(3),
    },
  ];

  const notifications = [
    {
      id: 'notif-4001',
      user_id: 'citizen-demo-1',
      title: 'Request resolved by ward office',
      message: 'Your reported issue near Hawa Mahal Chowk has been resolved (+15 pts).',
      type: 'resolved',
      metadata: { reportId: 'rep-1005-resolved-jaipur' },
      is_read: false,
      created_at: daysAgo(3),
    },
    {
      id: 'notif-4002',
      user_id: 'citizen-demo-1',
      title: 'Your report is now in progress',
      message: 'Sanitation worker Ramesh Kumar is cleaning the Indiranagar Metro pillar spot.',
      type: 'status_update',
      metadata: { reportId: 'rep-1003-inprogress-blr', workOrderId: 'wo-2002-inprogress' },
      is_read: false,
      created_at: hoursAgo(4),
    },
    {
      id: 'notif-4003',
      user_id: 'worker-demo-1',
      title: 'New cleanup assignment',
      message: 'You have been assigned Dadar Market West cleanup by Ward Officer.',
      type: 'assignment',
      metadata: { reportId: 'rep-1002-verified-mumbai', workOrderId: 'wo-2001-assigned' },
      is_read: false,
      created_at: hoursAgo(8),
    },
    {
      id: 'notif-4004',
      user_id: 'officer-demo-1',
      title: 'Cleanup completed by sanitation worker',
      message: 'Sunita Devi uploaded after-cleaning photo for FC Road Pune. Ready to resolve.',
      type: 'worker_update',
      metadata: { reportId: 'rep-1004-worker-done-pune', workOrderId: 'wo-2003-completed-review' },
      is_read: false,
      created_at: hoursAgo(2),
    },
  ];

  const user_scores = [
    {
      id: 'score-5001',
      user_id: 'citizen-demo-2',
      total_reports: 3,
      verified_reports: 1,
      points: 15,
      updated_at: daysAgo(5),
    },
    {
      id: 'score-5002',
      user_id: 'citizen-demo-1',
      total_reports: 4,
      verified_reports: 3,
      points: 15,
      updated_at: daysAgo(3),
    },
  ];

  return {
    users,
    waste_reports,
    work_orders,
    verifications,
    notifications,
    user_scores,
  };
}

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || [],
      waste_reports: parsed.waste_reports || [],
      work_orders: parsed.work_orders || [],
      verifications: parsed.verifications || [],
      notifications: parsed.notifications || [],
      user_scores: parsed.user_scores || [],
    };
  } catch (err) {
    console.warn('Failed to parse offline_db.json, re-seeding:', err.message);
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function resetOfflineDb() {
  const seed = createSeedData();
  saveDb(seed);
  return seed;
}

function stripPassword(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function issueToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      id: user.id,
      email: user.email,
      user_metadata: {
        full_name: user.full_name,
        role: user.role,
      },
    },
    OFFLINE_JWT_SECRET,
    { expiresIn: '7d' }
  );
}

class OfflineQueryBuilder {
  constructor(table) {
    this.table = table;
    this.operation = 'select';
    this.selectColumns = '*';
    this.filters = [];
    this.orders = [];
    this.limitCount = null;
    this.singleMode = null; // 'single' | 'maybeSingle' | null
    this.payload = null;
    this.upsertOptions = null;
    this.returnAfterMutation = false;
  }

  select(columns = '*', _options = {}) {
    this.selectColumns = columns;
    if (this.operation !== 'select') {
      this.returnAfterMutation = true;
    }
    return this;
  }

  insert(rows) {
    this.operation = 'insert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  update(patch) {
    this.operation = 'update';
    this.payload = patch;
    return this;
  }

  upsert(rows, options = {}) {
    this.operation = 'upsert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    this.upsertOptions = options;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(col, val) {
    this.filters.push((row) => row[col] === val);
    return this;
  }

  in(col, vals) {
    const list = Array.isArray(vals) ? vals : [];
    this.filters.push((row) => list.includes(row[col]));
    return this;
  }

  order(col, { ascending = true } = {}) {
    this.orders.push({ col, ascending });
    return this;
  }

  limit(n) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this._execute();
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this._execute();
  }

  then(resolve, reject) {
    return this._execute().then(resolve, reject);
  }

  _applyRelationJoins(rows, db) {
    if (this.table !== 'work_orders' || typeof this.selectColumns !== 'string') {
      return rows;
    }
    if (!this.selectColumns.includes('waste_reports')) {
      return rows;
    }
    const reportsById = new Map((db.waste_reports || []).map((r) => [r.id, r]));
    return rows.map((row) => ({
      ...row,
      waste_reports: reportsById.get(row.report_id) || null,
    }));
  }

  _projectRow(row) {
    if (this.table === 'users') {
      return stripPassword(row);
    }
    return { ...row };
  }

  async _execute() {
    const db = loadDb();
    const list = db[this.table] || [];

    if (this.operation === 'insert') {
      const inserted = [];
      for (const item of this.payload) {
        const record = {
          id: item.id || crypto.randomUUID(),
          created_at: item.created_at instanceof Date ? item.created_at.toISOString() : (item.created_at || new Date().toISOString()),
          ...item,
        };
        if (record.created_at instanceof Date) {
          record.created_at = record.created_at.toISOString();
        }
        const existingIdx = this.table === 'users' ? list.findIndex((u) => u.id === record.id) : -1;
        if (existingIdx >= 0) {
          list[existingIdx] = { ...list[existingIdx], ...record };
          inserted.push(list[existingIdx]);
        } else {
          list.push(record);
          inserted.push(record);
        }
      }
      db[this.table] = list;
      saveDb(db);
      const projected = inserted.map((r) => this._projectRow(r));
      return this._formatResult(projected);
    }

    if (this.operation === 'upsert') {
      const conflictCol = this.upsertOptions?.onConflict || 'id';
      const upserted = [];
      for (const item of this.payload) {
        const idx = list.findIndex((existing) => existing[conflictCol] === item[conflictCol]);
        if (idx >= 0) {
          list[idx] = { ...list[idx], ...item };
          upserted.push(list[idx]);
        } else {
          const created = {
            id: item.id || crypto.randomUUID(),
            created_at: new Date().toISOString(),
            ...item,
          };
          list.push(created);
          upserted.push(created);
        }
      }
      db[this.table] = list;
      saveDb(db);
      return this._formatResult(upserted.map((r) => this._projectRow(r)));
    }

    if (this.operation === 'update') {
      const updated = [];
      db[this.table] = list.map((row) => {
        if (this.filters.every((fn) => fn(row))) {
          const next = { ...row, ...this.payload };
          updated.push(next);
          return next;
        }
        return row;
      });
      saveDb(db);
      return this._formatResult(updated.map((r) => this._projectRow(r)));
    }

    if (this.operation === 'delete') {
      const removed = [];
      db[this.table] = list.filter((row) => {
        const match = this.filters.every((fn) => fn(row));
        if (match) removed.push(row);
        return !match;
      });
      saveDb(db);
      return this._formatResult(removed.map((r) => this._projectRow(r)));
    }

    // SELECT
    let rows = list.filter((row) => this.filters.every((fn) => fn(row)));

    if (this.orders.length > 0) {
      rows = [...rows].sort((a, b) => {
        for (const { col, ascending } of this.orders) {
          const av = a[col];
          const bv = b[col];
          if (av === bv) continue;
          if (av == null) return ascending ? -1 : 1;
          if (bv == null) return ascending ? 1 : -1;
          if (av < bv) return ascending ? -1 : 1;
          if (av > bv) return ascending ? 1 : -1;
        }
        return 0;
      });
    }

    if (typeof this.limitCount === 'number') {
      rows = rows.slice(0, this.limitCount);
    }

    rows = this._applyRelationJoins(rows, db).map((r) => this._projectRow(r));
    return this._formatResult(rows);
  }

  _formatResult(rows) {
    if (this.singleMode === 'single') {
      if (!rows.length) {
        return { data: null, error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' } };
      }
      return { data: rows[0], error: null };
    }
    if (this.singleMode === 'maybeSingle') {
      return { data: rows[0] || null, error: null };
    }
    return { data: rows, error: null, count: rows.length };
  }
}

const offlineSupabase = {
  isOffline: true,
  resetOfflineDb,
  getOfflineSeedAccounts() {
    const db = loadDb();
    return (db.users || []).map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      role: u.role,
      password: u.password || 'password123',
    }));
  },
  from(table) {
    return new OfflineQueryBuilder(table);
  },
  auth: {
    async signUp({ email, password, options }) {
      const db = loadDb();
      const existing = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
      if (existing) {
        return { data: { user: null }, error: { message: 'User already registered (offline store)' } };
      }
      const userId = crypto.randomUUID();
      const fullName = options?.data?.full_name || email.split('@')[0];
      const newUser = {
        id: userId,
        email,
        password,
        full_name: fullName,
        role: 'citizen',
        created_at: new Date().toISOString(),
      };
      // Store auth record immediately; routes/auth.js may also attempt insert into users
      // so we don't duplicate if it does, or we let routes/auth.js insert/upsert cleanly.
      db.users.push(newUser);
      saveDb(db);

      return {
        data: {
          user: {
            id: userId,
            email,
            user_metadata: { full_name: fullName, role: 'citizen' },
          },
        },
        error: null,
      };
    },

    async signInWithPassword({ email, password }) {
      const db = loadDb();
      const user = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
      if (!user || (user.password && user.password !== password)) {
        return { data: { user: null, session: null }, error: { message: 'Invalid email or password (offline)' } };
      }
      const accessToken = issueToken(user);
      const authUser = {
        id: user.id,
        email: user.email,
        user_metadata: { full_name: user.full_name, role: user.role },
      };
      const session = {
        access_token: accessToken,
        token_type: 'bearer',
        user: authUser,
      };
      return {
        data: { user: authUser, session },
        error: null,
      };
    },
  },
};

module.exports = offlineSupabase;
