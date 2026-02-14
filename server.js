const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'assets', 'data');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme';
const ADMIN_RECOVERY_CODE = process.env.ADMIN_RECOVERY_CODE || process.env.ADMIN_RECOVERY_TOKEN || null;

let adminCreds = { user: ADMIN_USER, password: ADMIN_PASSWORD, recoveryCode: ADMIN_RECOVERY_CODE };

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const getRecoveryCode = () => adminCreds.recoveryCode || ADMIN_RECOVERY_CODE;

const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Basic ')) {
    const decoded = Buffer.from(header.split(' ')[1], 'base64').toString();
    const [user, pass] = decoded.split(':');
    if (user === adminCreds.user && pass === adminCreds.password) return next();
  }

  const recoveryCandidate = req.query.recovery || req.headers['x-recovery-code'];
  if (recoveryCandidate && recoveryCandidate === getRecoveryCode()) return next();

  res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
  return res.status(401).send('Authentication required');
};

// Protect admin UI and JSON APIs
app.use('/api', requireAuth);

const readJson = async (file, fallback) => {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
};

const writeJson = async (file, data) => {
  const target = path.join(DATA_DIR, file);
  await fs.writeFile(target, JSON.stringify(data, null, 2), 'utf8');
};

const loadAdminCreds = async () => {
  const stored = await readJson('admin.json', null);
  if (stored?.user && stored?.password) {
    adminCreds = { user: stored.user, password: stored.password, recoveryCode: stored.recoveryCode || ADMIN_RECOVERY_CODE };
  }
};

app.get('/api/content', async (_req, res) => {
  const data = await readJson('content.json', {});
  res.json(data);
});

app.post('/api/content', async (req, res) => {
  const payload = req.body;
  if (typeof payload !== 'object' || Array.isArray(payload)) {
    return res.status(400).json({ error: 'content must be an object' });
  }
  await writeJson('content.json', payload);
  res.json({ ok: true });
});

app.get('/api/gallery', async (_req, res) => {
  const data = await readJson('gallery.json', []);
  res.json(data);
});

app.post('/api/gallery', async (req, res) => {
  const payload = req.body;
  if (!Array.isArray(payload)) {
    return res.status(400).json({ error: 'gallery must be an array' });
  }
  await writeJson('gallery.json', payload);
  res.json({ ok: true });
});

app.get('/api/videos', async (_req, res) => {
  const data = await readJson('videos.json', []);
  res.json(data);
});

app.post('/api/videos', async (req, res) => {
  const payload = req.body;
  if (!Array.isArray(payload)) {
    return res.status(400).json({ error: 'videos must be an array' });
  }
  await writeJson('videos.json', payload);
  res.json({ ok: true });
});

app.get('/api/admin/credentials', (_req, res) => {
  res.json({ user: adminCreds.user, hasRecovery: Boolean(getRecoveryCode()) });
});

app.post('/api/admin/credentials', async (req, res) => {
  const { user, password, recoveryCode } = req.body || {};
  if (typeof user !== 'string' || typeof password !== 'string' || !user.trim() || !password.trim()) {
    return res.status(400).json({ error: 'user and password are required' });
  }
  let nextRecovery = adminCreds.recoveryCode || ADMIN_RECOVERY_CODE || null;
  if (typeof recoveryCode === 'string') {
    const trimmed = recoveryCode.trim();
    nextRecovery = trimmed ? trimmed : null;
  }
  adminCreds = { user: user.trim(), password: password.trim(), recoveryCode: nextRecovery };
  await writeJson('admin.json', adminCreds);
  res.json({ ok: true });
});

app.use('/admin', requireAuth, express.static(path.join(ROOT, 'admin')));
app.use(express.static(ROOT));

(async () => {
  await loadAdminCreds();
  app.listen(PORT, () => {
    console.log(`Appalachian Moon site running at http://localhost:${PORT}`);
  });
})();
