const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { generateImage, readJsonBody } = require('./lib/openai-image');

const rootDir = __dirname;

loadDotEnv(path.join(rootDir, '.env'));

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(payload));
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, { 'Content-Type': contentType });
  res.end(text);
}

function getStaticFile(filePath) {
  const normalized = filePath.replace(/^\/+/, '');
  const fullPath = path.join(rootDir, normalized);
  if (!fullPath.startsWith(rootDir)) return null;
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return fs.readFileSync(fullPath);
  }
  return null;
}

async function requestListener(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'POST' && url.pathname === '/api/generate') {
      const body = await readJsonBody(req);
      const prompt = String(body.prompt || '').trim();
      if (!prompt) {
        sendJson(res, 400, { error: '请输入提示词。' });
        return;
      }

      const result = await generateImage({
        apiKey: process.env.OPENAI_API_KEY,
        prompt,
        size: body.size,
        quality: body.quality,
      });

      sendJson(res, 200, {
        ...result,
        prompt,
      });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendText(res, 405, 'Method Not Allowed');
      return;
    }

    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    const fileBuffer = getStaticFile(requested);
    if (!fileBuffer) {
      sendText(res, 404, 'Not Found');
      return;
    }

    const ext = path.extname(requested).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    });
    res.end(fileBuffer);
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Unexpected server error.' });
  }
}

async function start() {
  const preferred = Number(process.env.PORT) || 3000;
  for (let port = preferred; port < preferred + 20; port += 1) {
    try {
      const server = http.createServer(requestListener);
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', resolve);
      });
      console.log(`http://127.0.0.1:${port}`);
      return;
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
    }
  }
  throw new Error('No available port found.');
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
