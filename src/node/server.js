const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const { createCanvas } = require('canvas');

const app = express();
const PORT = process.env.PORT || 3000;

// Store active QR sessions
const sessions = new Map();

/**
 * Extract ASCII QR code from OpenClaw terminal output
 */
function extractASCIIQR(output) {
  const lines = output.split('\n');
  const qrLines = [];
  let capturing = false;
  
  for (const line of lines) {
    // Start capturing after the "Scan this QR" message
    if (line.includes('Scan this QR in WhatsApp')) {
      capturing = true;
      continue;
    }
    
    // Capture lines that contain QR code blocks (█, ▀, ▄, etc.)
    if (capturing) {
      // QR codes use block characters - check for them
      if (line.includes('█') || line.includes('▀') || line.includes('▄') || line.includes('▌') || line.includes('▐')) {
        qrLines.push(line);
      } else if (qrLines.length > 0 && line.trim() === '') {
        // Empty line after QR means we're done
        break;
      }
    }
  }
  
  return qrLines;
}

/**
 * Convert ASCII QR code to PNG image
 */
function asciiQRToImage(asciiLines) {
  if (!asciiLines || asciiLines.length === 0) {
    throw new Error('No QR code lines to convert');
  }
  
  // Each character in ASCII QR represents pixels
  // █ (full block) = black, space = white
  const pixelSize = 8; // Size of each "character" in pixels
  
  // Calculate dimensions
  const maxWidth = Math.max(...asciiLines.map(line => line.length));
  const height = asciiLines.length;
  
  const canvasWidth = maxWidth * pixelSize;
  const canvasHeight = height * pixelSize;
  
  // Create canvas
  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext('2d');
  
  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  
  // Draw QR code
  ctx.fillStyle = '#000000';
  
  for (let y = 0; y < asciiLines.length; y++) {
    const line = asciiLines[y];
    for (let x = 0; x < line.length; x++) {
      const char = line[x];
      
      // Check if character is a "filled" block
      if (char === '█' || char === '▀' || char === '▄' || char === '▌' || char === '▐' || char === '▉') {
        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
      }
      // For half blocks, draw half
      else if (char === '▀') {
        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize / 2);
      }
      else if (char === '▄') {
        ctx.fillRect(x * pixelSize, y * pixelSize + pixelSize / 2, pixelSize, pixelSize / 2);
      }
    }
  }
  
  // Convert to base64 data URL
  return canvas.toDataURL('image/png');
}

/**
 * Generate WhatsApp QR code for a user
 */
async function generateWhatsAppQR(userId) {
  return new Promise((resolve, reject) => {
    const openclaw = spawn('openclaw', ['channels', 'login', '--account', userId], {
      env: { ...process.env, FORCE_COLOR: '1', TERM: 'xterm-256color' }
    });
    
    let outputBuffer = '';
    let errorData = '';
    let qrFound = false;

    openclaw.stdout.on('data', (data) => {
      const chunk = data.toString();
      outputBuffer += chunk;
      
      // Check if we have the QR code header
      if (chunk.includes('Scan this QR in WhatsApp') && !qrFound) {
        // Wait a bit for the full QR to render (500ms should be enough)
        setTimeout(() => {
          try {
            const asciiLines = extractASCIIQR(outputBuffer);
            if (asciiLines && asciiLines.length > 10) { // QR codes are typically 30+ lines
              qrFound = true;
              const imageData = asciiQRToImage(asciiLines);
              
              // Store the process to keep it alive for connection
              sessions.set(userId, {
                process: openclaw,
                qrImage: imageData,
                timestamp: Date.now(),
                connected: false
              });
              
              resolve({
                qrImage: imageData,
                process: openclaw
              });
            }
          } catch (err) {
            console.error('Error extracting QR:', err);
          }
        }, 1000); // Give it 1 second to fully render
      }
    });

    openclaw.stderr.on('data', (data) => {
      errorData += data.toString();
      console.error(`OpenClaw error for ${userId}:`, data.toString());
    });

    openclaw.on('close', (code) => {
      sessions.delete(userId);
      if (!qrFound) {
        reject(new Error(`OpenClaw exited with code ${code}: ${errorData || 'No QR code found'}`));
      }
    });

    // Timeout after 30 seconds
    setTimeout(() => {
      if (!qrFound) {
        openclaw.kill();
        reject(new Error('QR generation timeout - no QR code appeared'));
      }
    }, 30000);
  });
}

/**
 * Check if WhatsApp account is connected
 */
async function checkConnectionStatus(userId) {
  const credsPath = path.join(
    process.env.HOME || '/root',
    '.openclaw/credentials/whatsapp',
    userId,
    'creds.json'
  );
  
  try {
    await fs.access(credsPath);
    return true;
  } catch {
    return false;
  }
}

// API Routes

app.post('/api/whatsapp/qr', async (req, res) => {
  try {
    const userId = req.query.userId || `user_${Date.now()}`;
    
    // Check if already connected
    const isConnected = await checkConnectionStatus(userId);
    if (isConnected) {
      return res.json({
        success: true,
        connected: true,
        message: 'WhatsApp already connected'
      });
    }

    // Check if session already exists (avoid multiple spawns)
    if (sessions.has(userId)) {
      const session = sessions.get(userId);
      return res.json({
        success: true,
        userId,
        qrImage: session.qrImage,
        expiresIn: 20000 // QR refreshes every 20 seconds
      });
    }

    // Generate QR code
    const result = await generateWhatsAppQR(userId);
    
    res.json({
      success: true,
      userId,
      qrImage: result.qrImage,
      expiresIn: 20000 // OpenClaw refreshes every 10-20 seconds
    });
  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/whatsapp/status/:userId', async (req, res) => {
  const { userId } = req.params;
  
  try {
    const isConnected = await checkConnectionStatus(userId);
    const session = sessions.get(userId);
    
    // If connected, kill the process
    if (isConnected && session && session.process) {
      session.process.kill();
      sessions.delete(userId);
    }
    
    res.json({
      success: true,
      connected: isConnected,
      sessionActive: !!session,
      timestamp: session?.timestamp
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.delete('/api/whatsapp/logout/:userId', async (req, res) => {
  const { userId } = req.params;
  
  try {
    // Kill any active session
    const session = sessions.get(userId);
    if (session && session.process) {
      session.process.kill();
    }
    sessions.delete(userId);
    
    // Run logout command
    const logout = spawn('openclaw', ['channels', 'logout', '--account', userId]);
    
    logout.on('close', (code) => {
      res.json({
        success: code === 0,
        message: code === 0 ? 'Logged out successfully' : 'Logout failed'
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Serve static files
app.use(express.static('public'));

// Cleanup old sessions (older than 2 minutes - QR expires anyway)
setInterval(() => {
  const now = Date.now();
  for (const [userId, session] of sessions.entries()) {
    if (now - session.timestamp > 120000) {
      if (session.process) {
        session.process.kill();
      }
      sessions.delete(userId);
    }
  }
}, 30000);

// Cleanup on exit
process.on('SIGINT', () => {
  console.log('Shutting down...');
  for (const [userId, session] of sessions.entries()) {
    if (session.process) {
      session.process.kill();
    }
  }
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`WhatsApp QR Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
