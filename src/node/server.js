const express = require('express');
const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const { createCanvas } = require('canvas');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

// Store active QR sessions for WhatsApp
const sessions = new Map();

/**
 * --- WHATSAPP LOGIC ---
 */

function extractASCIIQR(output) {
  const lines = output.split('\n');
  const qrLines = [];
  let capturing = false;

  for (const line of lines) {
    if (line.includes('Scan this QR in WhatsApp')) {
      capturing = true;
      continue;
    }
    if (capturing) {
      if (line.includes('█') || line.includes('▀') || line.includes('▄') || line.includes('▌') || line.includes('▐')) {
        qrLines.push(line);
      } else if (qrLines.length > 0 && line.trim() === '') {
        break;
      }
    }
  }
  return qrLines;
}

function asciiQRToImage(asciiLines) {
  if (!asciiLines || asciiLines.length === 0) throw new Error('No QR code lines to convert');
  const pixelSize = 8;
  const maxWidth = Math.max(...asciiLines.map(line => line.length));
  const height = asciiLines.length;
  const canvasWidth = maxWidth * pixelSize;
  const canvasHeight = height * pixelSize;
  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = '#000000';
  for (let y = 0; y < asciiLines.length; y++) {
    const line = asciiLines[y];
    for (let x = 0; x < line.length; x++) {
      const char = line[x];
      if (char === '█' || char === '▀' || char === '▄' || char === '▌' || char === '▐' || char === '▉') {
        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
      }
    }
  }
  return canvas.toDataURL('image/png');
}

async function generateWhatsAppQR(userId) {
  return new Promise((resolve, reject) => {
    const openclaw = spawn('openclaw', ['channels', 'login', '--account', userId], {
      env: { ...process.env, FORCE_COLOR: '1', TERM: 'xterm-256color' }
    });
    let outputBuffer = '';
    let qrFound = false;

    openclaw.stdout.on('data', (data) => {
      const chunk = data.toString();
      outputBuffer += chunk;
      if (chunk.includes('Scan this QR in WhatsApp') && !qrFound) {
        setTimeout(() => {
          try {
            const asciiLines = extractASCIIQR(outputBuffer);
            if (asciiLines && asciiLines.length > 10) {
              qrFound = true;
              const imageData = asciiQRToImage(asciiLines);
              sessions.set(userId, { process: openclaw, qrImage: imageData, timestamp: Date.now() });
              resolve({ qrImage: imageData });
            }
          } catch (err) { console.error('Error extracting QR:', err); }
        }, 1000);
      }
    });

    openclaw.on('close', (code) => {
      sessions.delete(userId);
      if (!qrFound) reject(new Error(`OpenClaw exited with code ${code}`));
    });

    setTimeout(() => { if (!qrFound) { openclaw.kill(); reject(new Error('Timeout')); } }, 30000);
  });
}

async function checkWAStatus(userId) {
  const home = process.env.HOME || process.env.USERPROFILE || '/root';
  const credsPath = path.join(home, '.openclaw/credentials/whatsapp', userId, 'creds.json');
  try { await fs.access(credsPath); return true; } catch { return false; }
}

app.post('/api/whatsapp/qr', async (req, res) => {
  try {
    const userId = req.query.userId || `user_${Date.now()}`;
    if (await checkWAStatus(userId)) return res.json({ success: true, connected: true });
    if (sessions.has(userId)) return res.json({ success: true, userId, qrImage: sessions.get(userId).qrImage });
    const result = await generateWhatsAppQR(userId);
    res.json({ success: true, userId, qrImage: result.qrImage });
  } catch (error) { res.status(500).json({ success: false, error: error.message }); }
});

app.get('/api/whatsapp/status/:userId', async (req, res) => {
  try {
    const isConnected = await checkWAStatus(req.params.userId);
    if (isConnected && sessions.has(req.params.userId)) {
      sessions.get(req.params.userId).process.kill();
      sessions.delete(req.params.userId);
    }
    res.json({ success: true, connected: isConnected });
  } catch (error) { res.status(500).json({ success: false, error: error.message }); }
});

app.delete('/api/whatsapp/logout/:userId', async (req, res) => {
  try {
    const session = sessions.get(req.params.userId);
    if (session) session.process.kill();
    sessions.delete(req.params.userId);
    exec(`openclaw channels logout --account ${req.params.userId}`, (error) => {
      res.json({ success: !error });
    });
  } catch (error) { res.status(500).json({ success: false, error: error.message }); }
});

/**
 * --- TELEGRAM LOGIC ---
 */

app.post('/api/telegram/config', async (req, res) => {
  try {
    const { botToken } = req.body;
    if (!botToken) return res.status(400).json({ success: false, error: 'Bot token required' });

    // In a real app, we'd write to a config file OpenClaw reads
    // For now, let's pretend we update an environment file or config.json
    const configPath = path.join(process.cwd(), 'config', 'telegram.json');
    await fs.mkdir(path.dirname(configPath), { recursive: true });
    await fs.writeFile(configPath, JSON.stringify({ channels: { telegram: { enabled: true, botToken } } }, null, 2));

    // Bonus: Kill and restart gateway if it's running
    // exec('pm2 restart openclaw-gateway'); 

    res.json({ success: true });
  } catch (error) { res.status(500).json({ success: false, error: error.message }); }
});

app.get('/api/telegram/pairing', async (req, res) => {
  // Execute openclaw pairing list telegram
  exec('openclaw pairing list telegram', (error, stdout, stderr) => {
    if (error) {
      // If it fails because no pairings, return empty list
      return res.json({ success: true, pairings: [] });
    }

    // Parse pairings from stdout
    // Expected format approx: 
    // Code    User ID    Username
    // 123456  987654     @username
    const lines = stdout.trim().split('\n');
    const pairings = [];

    // Simple parser for table-like output
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].trim().split(/\s+/);
      if (parts.length >= 2) {
        pairings.push({
          code: parts[0],
          userId: parts[1],
          username: parts[2] || 'Unknown'
        });
      }
    }

    res.json({ success: true, pairings });
  });
});

app.post('/api/telegram/pairing/approve', async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ success: false, error: 'Code required' });

  exec(`openclaw pairing approve telegram ${code}`, (error, stdout, stderr) => {
    if (error) return res.status(500).json({ success: false, error: stderr || error.message });
    res.json({ success: true });
  });
});

app.listen(PORT, () => {
  console.log(`ClawChannels Gateway running on port ${PORT}`);
});
