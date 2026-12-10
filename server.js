const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3001;
const BASE_DIR = __dirname;
const PUBLIC_DIR = path.join(BASE_DIR, 'public');
const DATA_DIR = path.join(BASE_DIR, 'data');
const UPLOADS_DIR = path.join(BASE_DIR, 'uploads');
const BACKUP_DIR = path.join(BASE_DIR, 'backup');
const DB_FILE = path.join(DATA_DIR, 'transactions.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure directories and DB file exist
[PUBLIC_DIR, DATA_DIR, UPLOADS_DIR, BACKUP_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, '[]', 'utf8');
}

if (!fs.existsSync(USERS_FILE)) {
  const defaultUsers = [
    { username: 'bom', password: crypto.createHash('sha256').update('123456').digest('hex'), name: 'Bom' }
  ];
  fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2), 'utf8');
}

function readUsers() {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function createBackup(data) {
  try {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    const backupFile = path.join(BACKUP_DIR, `backup_${timestamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Auto backup failed:', err);
  }
}

function readTransactions() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeTransactions(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  createBackup(data);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function collectBody(req, limitBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function saveBase64Image(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;

  let ext = match[1].toLowerCase();
  if (ext === 'jpeg') ext = 'jpg';
  if (ext === 'svg+xml') ext = 'svg';
  const buffer = Buffer.from(match[2], 'base64');
  const filename = `receipt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url.split('?')[0];

  // API: GET /api/transactions
  if (req.method === 'GET' && urlPath === '/api/transactions') {
    const list = readTransactions().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return sendJson(res, 200, list);
  }

  // API: POST /api/auth/login
  if (req.method === 'POST' && urlPath === '/api/auth/login') {
    try {
      const body = JSON.parse(await collectBody(req));
      const { username, password } = body;
      if (!username || !password) {
        return sendJson(res, 400, { error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
      }
      const users = readUsers();
      const hashedPw = crypto.createHash('sha256').update(password).digest('hex');
      const user = users.find(u => u.username === username && u.password === hashedPw);
      if (!user) {
        return sendJson(res, 401, { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
      }
      return sendJson(res, 200, { success: true, user: { username: user.username, name: user.name } });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: POST /api/auth/register
  if (req.method === 'POST' && urlPath === '/api/auth/register') {
    try {
      const body = JSON.parse(await collectBody(req));
      const { username, password, name } = body;
      if (!username || !password || !name) {
        return sendJson(res, 400, { error: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
      }
      const users = readUsers();
      if (users.some(u => u.username === username)) {
        return sendJson(res, 400, { error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว' });
      }
      const hashedPw = crypto.createHash('sha256').update(password).digest('hex');
      const newUser = { username, password: hashedPw, name: String(name).trim() };
      users.push(newUser);
      writeUsers(users);
      return sendJson(res, 201, { success: true, user: { username: newUser.username, name: newUser.name } });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: GET /api/backups (List backup files)
  if (req.method === 'GET' && urlPath === '/api/backups') {
    try {
      const files = fs.readdirSync(BACKUP_DIR)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .reverse();
      return sendJson(res, 200, files);
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: POST /api/backup (Manual backup)
  if (req.method === 'POST' && urlPath === '/api/backup') {
    try {
      const list = readTransactions();
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
      const filename = `backup_${timestamp}.json`;
      fs.writeFileSync(path.join(BACKUP_DIR, filename), JSON.stringify(list, null, 2), 'utf8');
      return sendJson(res, 200, { success: true, filename });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: POST /api/import (Import JSON data)
  if (req.method === 'POST' && urlPath === '/api/import') {
    try {
      const body = JSON.parse(await collectBody(req));
      if (!Array.isArray(body)) {
        return sendJson(res, 400, { error: 'รูปแบบข้อมูลไม่ถูกต้อง (ต้องเป็น Array)' });
      }
      writeTransactions(body);
      return sendJson(res, 200, { success: true, count: body.length });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: POST /api/transactions
  if (req.method === 'POST' && urlPath === '/api/transactions') {
    try {
      const body = JSON.parse(await collectBody(req));
      const { type, title, category, amount, date, note, imageData } = body;
      if (!type || !title || !amount || !date) {
        return sendJson(res, 400, { error: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
      }

      const imagePath = imageData ? saveBase64Image(imageData) : null;
      const newTx = {
        id: `tx-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        type,
        title: String(title).trim(),
        category: category || 'อื่นๆ',
        amount: Number(amount),
        date,
        note: note ? String(note).trim() : '',
        image: imagePath,
        createdAt: new Date().toISOString()
      };

      const list = readTransactions();
      list.unshift(newTx);
      writeTransactions(list);
      return sendJson(res, 201, newTx);
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: PUT /api/transactions/:id
  if (req.method === 'PUT' && urlPath.startsWith('/api/transactions/')) {
    try {
      const id = urlPath.replace('/api/transactions/', '');
      const body = JSON.parse(await collectBody(req));
      const list = readTransactions();
      const idx = list.findIndex((t) => t.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'ไม่พบรายการ' });

      const existing = list[idx];
      const updatedTx = {
        ...existing,
        type: body.type || existing.type,
        title: body.title !== undefined ? String(body.title).trim() || (body.category || existing.category) : existing.title,
        category: body.category || existing.category,
        amount: body.amount !== undefined ? Number(body.amount) : existing.amount,
        date: body.date || existing.date,
        note: body.note !== undefined ? String(body.note).trim() : existing.note
      };

      list[idx] = updatedTx;
      writeTransactions(list);
      return sendJson(res, 200, updatedTx);
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // API: DELETE /api/transactions/:id
  if (req.method === 'DELETE' && urlPath.startsWith('/api/transactions/')) {
    const id = urlPath.replace('/api/transactions/', '');
    const list = readTransactions();
    const target = list.find((t) => t.id === id);
    if (!target) return sendJson(res, 404, { error: 'ไม่พบรายการ' });

    if (target.image) {
      const imgFile = path.join(BASE_DIR, target.image.replace(/^\//, ''));
      if (fs.existsSync(imgFile)) {
        try { fs.unlinkSync(imgFile); } catch {}
      }
    }

    const updated = list.filter((t) => t.id !== id);
    writeTransactions(updated);
    return sendJson(res, 200, { success: true });
  }

  // Serve uploaded images
  if (req.method === 'GET' && urlPath.startsWith('/uploads/')) {
    const safeName = path.basename(urlPath);
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      return fs.createReadStream(filePath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not found');
  }

  // Serve static files from public/
  let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    return fs.createReadStream(filePath).pipe(res);
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Liquid Glass Finance Server running at http://localhost:${PORT}`);
});
