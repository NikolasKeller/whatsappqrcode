# Quick Reference Card

## 🚀 Quick Start
```bash
chmod +x start.sh
./start.sh
```
Then open: http://localhost:3000

## 📦 Installation (Manual)
```bash
# 1. Install system dependencies (Ubuntu/Debian)
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# 2. Install Node.js dependencies
npm install

# 3. Start server
npm start
```

## 🔧 Common Commands

### Start Server
```bash
npm start                    # Production
npm run dev                  # Development (auto-reload)
PORT=8080 npm start         # Custom port
```

### Test OpenClaw
```bash
openclaw channels login --account test    # Should show ASCII QR
openclaw channels logout --account test   # Cleanup test account
```

### Check Credentials
```bash
ls ~/.openclaw/credentials/whatsapp/      # List all accounts
cat ~/.openclaw/credentials/whatsapp/USER_ID/creds.json  # View specific account
```

### Debug
```bash
DEBUG=* npm start           # Verbose logging
tail -f /var/log/syslog     # System logs
journalctl -u whatsapp-qr -f # If using systemd
```

### Clean Up
```bash
pkill -f "openclaw channels"  # Kill orphaned processes
rm -rf ~/.openclaw/credentials/whatsapp/USER_ID  # Remove specific account
```

## 🌐 API Endpoints

### Generate QR Code
```bash
curl -X POST "http://localhost:3000/api/whatsapp/qr?userId=myuser123"
```

### Check Status
```bash
curl "http://localhost:3000/api/whatsapp/status/myuser123"
```

### Logout
```bash
curl -X DELETE "http://localhost:3000/api/whatsapp/logout/myuser123"
```

## 📁 File Locations

```
Project Structure:
├── whatsapp-qr-server.js   # Main server
├── public/
│   └── index.html          # Web interface
├── package.json            # Dependencies
├── start.sh                # Quick start script
├── README.md               # Full documentation
└── TROUBLESHOOTING.md      # Problem solving

OpenClaw Data:
~/.openclaw/
└── credentials/
    └── whatsapp/
        └── USER_ID/
            ├── creds.json      # Auth credentials
            └── creds.json.bak  # Backup
```

## 🐛 Quick Fixes

### QR Not Showing?
```bash
# Test OpenClaw manually
openclaw channels login --account debugtest

# Check if ASCII QR appears - if yes, server issue. If no, OpenClaw issue.
```

### Can't Install Canvas?
```bash
# Ubuntu/Debian
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev

# macOS
brew install pkg-config cairo pango libpng jpeg giflib librsvg
```

### Port Already in Use?
```bash
lsof -i :3000              # Find process
kill -9 <PID>              # Kill it
# Or use different port:
PORT=8080 npm start
```

### Connection Not Detected?
```bash
# Check if creds file exists
ls ~/.openclaw/credentials/whatsapp/YOUR_USER_ID/

# Wait 5-10 seconds after scanning (detection runs every 2 sec)
```

## 🔒 Production Deployment

### Using PM2
```bash
npm install -g pm2
pm2 start whatsapp-qr-server.js --name whatsapp-qr
pm2 startup
pm2 save
```

### Using Systemd
```bash
sudo cp whatsapp-qr.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable whatsapp-qr
sudo systemctl start whatsapp-qr
sudo systemctl status whatsapp-qr
```

### With Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📊 Monitoring

### Check Server Status
```bash
# If using PM2
pm2 status
pm2 logs whatsapp-qr

# If using systemd
systemctl status whatsapp-qr
journalctl -u whatsapp-qr -f
```

### Check Active Sessions
```bash
# Inside server code or via debugger
# Sessions are stored in Map - check memory
```

### Performance Metrics
```bash
# If using PM2
pm2 monit

# System resources
top
htop
```

## 🔐 Security

### Environment Variables
```bash
# Create .env file
cat > .env << EOF
PORT=3000
NODE_ENV=production
MAX_SESSIONS=100
SESSION_TIMEOUT=120000
EOF

# Use in code with dotenv
npm install dotenv
```

### Rate Limiting
```bash
npm install express-rate-limit

# In code:
const rateLimit = require('express-rate-limit');
app.use('/api', rateLimit({ windowMs: 60000, max: 10 }));
```

## 📚 Learn More

- Full docs: `README.md`
- Troubleshooting: `TROUBLESHOOTING.md`
- OpenClaw docs: https://docs.openclaw.ai
- Express.js: https://expressjs.com
- Node Canvas: https://github.com/Automattic/node-canvas
