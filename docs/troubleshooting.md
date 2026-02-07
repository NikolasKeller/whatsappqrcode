# Troubleshooting Guide

## Common Issues and Solutions

### 1. Canvas Installation Failed

**Error:**
```
npm ERR! Failed to compile cairo
```

**Solution:**
You need system libraries for canvas. Install them first:

**Ubuntu/Debian:**
```bash
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

**macOS:**
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
```

Then retry:
```bash
npm install
```

### 2. QR Code Not Appearing

**Symptom:** Button pressed, loading spinner shows, but no QR code appears.

**Possible Causes:**

**A) OpenClaw not installed:**
```bash
which openclaw
```
If no output, install OpenClaw first.

**B) OpenClaw not outputting ASCII QR:**
Test manually:
```bash
openclaw channels login --account testdebug
```
You should see a large ASCII QR code. If not, check OpenClaw version.

**C) ASCII extraction failing:**
Check server logs for errors. The extraction looks for these characters: `█ ▀ ▄ ▌ ▐`

If OpenClaw uses different characters, update the `extractASCIIQR` function:
```javascript
if (line.includes('█') || line.includes('YOUR_CHAR_HERE')) {
```

### 3. QR Code Shows But Won't Scan

**Possible Causes:**

**A) QR code too small/pixelated:**
Increase pixel size in `asciiQRToImage` function:
```javascript
const pixelSize = 12; // Was 8, try 10-15
```

**B) QR code expired:**
WhatsApp QR codes expire. The page auto-refreshes every 18 seconds, but if connection is slow, you might see expired codes.

**C) Wrong WhatsApp pairing method:**
Make sure you're using:
- WhatsApp → Menu (⋮) → **Linked Devices** → Link a Device
- NOT Settings → WhatsApp Web

### 4. "Process Already Running" Error

**Symptom:** Can't generate new QR for same user ID.

**Solution:**
```bash
# Check for orphaned processes
ps aux | grep openclaw

# Kill them
pkill -f "openclaw channels login"

# Or restart server
```

### 5. Connection Not Detected

**Symptom:** Scanned QR successfully, but webpage doesn't show "Connected".

**Possible Causes:**

**A) Credentials file not created:**
```bash
ls ~/.openclaw/credentials/whatsapp/YOUR_USER_ID/
```
Should contain `creds.json`. If not, OpenClaw might not be saving credentials.

**B) Status checking too fast:**
The server checks every 2 seconds. Try waiting 5-10 seconds after scanning.

**C) File permissions:**
```bash
# Check permissions
ls -la ~/.openclaw/credentials/whatsapp/

# Fix if needed
chmod -R 755 ~/.openclaw/credentials/
```

### 6. Server Crashes on Startup

**Error:**
```
Error: Cannot find module 'canvas'
```

**Solution:**
```bash
npm install
# or
npm install canvas
```

**Error:**
```
Error: spawn openclaw ENOENT
```

**Solution:**
OpenClaw not in PATH. Either:
```bash
# Add to PATH
export PATH=$PATH:/path/to/openclaw

# Or use full path in code
const openclaw = spawn('/usr/local/bin/openclaw', [...]);
```

### 7. Multiple Users / Race Conditions

**Symptom:** Multiple users clicking at once causes conflicts.

**Solution:**
The current implementation uses a Map to store sessions. For production with many concurrent users:

```javascript
// Use Redis instead of Map
const Redis = require('redis');
const client = Redis.createClient();

// Store session
await client.set(`qr:${userId}`, JSON.stringify(sessionData), {
  EX: 120 // Expire after 2 minutes
});
```

### 8. Port Already in Use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill it
kill -9 <PID>

# Or use different port
PORT=8080 npm start
```

### 9. CORS Errors (if deploying frontend separately)

**Symptom:** Browser console shows CORS errors.

**Solution:**
Install cors middleware:
```bash
npm install cors
```

Add to server:
```javascript
const cors = require('cors');
app.use(cors({
  origin: 'https://yourdomain.com'
}));
```

### 10. ASCII QR Detection Issues

**Symptom:** Server logs show "No QR code found" even though terminal shows QR.

**Debug Steps:**

1. **Check raw output:**
```javascript
// Add this to openclaw.stdout.on('data'):
console.log('RAW OUTPUT:', JSON.stringify(chunk));
```

2. **Look for the exact text before QR:**
The script looks for "Scan this QR in WhatsApp". If OpenClaw uses different text, update:
```javascript
if (line.includes('YOUR_EXACT_TEXT_HERE')) {
```

3. **Check character encoding:**
```javascript
// Log individual characters
for (let char of line) {
  console.log(char, char.charCodeAt(0));
}
```

Common QR block characters:
- `█` (U+2588)
- `▀` (U+2580)
- `▄` (U+2584)
- `▌` (U+258C)
- `▐` (U+2590)

## Testing Checklist

Before deploying, test:

- [ ] OpenClaw installed and accessible: `which openclaw`
- [ ] Manual QR generation works: `openclaw channels login --account test`
- [ ] System libraries installed (for canvas)
- [ ] npm dependencies installed successfully
- [ ] Server starts without errors
- [ ] Can access webpage at http://localhost:3000
- [ ] QR code appears when clicking button
- [ ] QR code is scannable with WhatsApp
- [ ] Connection detected after scanning
- [ ] Logout works properly
- [ ] Multiple sessions don't conflict

## Performance Tips

### For High Traffic:

1. **Use PM2 cluster mode:**
```bash
pm2 start whatsapp-qr-server.js -i 4
```

2. **Add rate limiting:**
```javascript
const rateLimit = require('express-rate-limit');
app.use('/api/whatsapp/qr', rateLimit({
  windowMs: 60000,
  max: 5
}));
```

3. **Use Redis for session storage** (see issue #7 above)

4. **Add caching headers:**
```javascript
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
```

## Getting Help

If you're still stuck:

1. Check OpenClaw documentation: https://docs.openclaw.ai
2. Enable debug logging:
```bash
DEBUG=* npm start
```
3. Check server logs in `/var/log/` or systemd journal:
```bash
journalctl -u whatsapp-qr -f
```
4. Open an issue with:
   - OpenClaw version
   - Node.js version
   - OS and version
   - Full error message
   - What you've tried
