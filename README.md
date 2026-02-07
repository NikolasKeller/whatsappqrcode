# WhatsApp QR Code Automation for OpenClaw

This solution automates WhatsApp QR code generation and display for your website users to connect their WhatsApp accounts to OpenClaw.

## 🎯 How It Works

OpenClaw displays ASCII art QR codes in the terminal that refresh every 10-20 seconds. This solution:
1. Spawns the `openclaw channels login` process
2. Captures the ASCII QR code from terminal output
3. Converts it to a PNG image using HTML5 Canvas
4. Displays it on your website
5. Auto-refreshes every 18 seconds (before OpenClaw regenerates)
6. Detects when user scans and connects

## 🏗️ Project Structure

The project has been organized for better maintainability:

```text
/
├── public/                 # Frontend assets (HTML, CSS, JS)
│   └── index.html
├── src/                    # Backend source code
│   ├── node/
│   │   └── server.js       # Node.js Express implementation
│   └── python/
│       └── server.py       # Python Flask implementation
├── docs/                   # Documentation
│   ├── GITHUB-SETUP.md
│   ├── QUICK-REFERENCE.md
│   └── TROUBLESHOOTING.md
├── scripts/                # Utility scripts
│   ├── start.sh            # Quick start script
│   └── push-to-github.sh   # Deployment helper
├── package.json            # Node.js dependencies & scripts
├── config/                 # Configuration & service files
│   ├── requirements.txt    # Python dependencies
│   └── whatsapp-qr.service # Systemd service template
└── .gitignore              # Git ignore file
```

## 📋 Prerequisites

1. **OpenClaw installed** with WhatsApp channel support
2. **Node.js** (v16+) OR **Python 3.8+**
3. Access to the server where OpenClaw is running

## 🚀 Installation

### Step 1: Install System Dependencies

The Node.js `canvas` package requires some system libraries:

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

**macOS:**
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
```

**CentOS/RHEL:**
```bash
sudo yum install -y gcc-c++ cairo-devel pango-devel libjpeg-turbo-devel giflib-devel
```

### Step 2: Install Node.js Dependencies

```bash
npm install
```

This installs:
- `express` - Web server framework
- `canvas` - For converting ASCII QR to PNG image

### Step 3: Verify OpenClaw Installation

Make sure OpenClaw CLI is accessible:

```bash
which openclaw
# Should output: /usr/local/bin/openclaw (or similar)

# Test the channels command
openclaw channels login --account test
# Should display a large ASCII QR code in terminal
```

## 🎯 Usage

### Start the Server

```bash
npm start
```

Server runs on port 3000 by default. Change with:

```bash
PORT=8080 npm start
```

### Access the Website

Open your browser to:
```
http://localhost:3000
```

Or deploy to your domain:
```
https://yourdomain.com
```

## 🔧 API Endpoints

### 1. Generate QR Code
```http
POST /api/whatsapp/qr?userId=<user_id>
```

**Response:**
```json
{
  "success": true,
  "userId": "user_1234567890",
  "qrImage": "data:image/png;base64,...",
  "expiresIn": 60000
}
```

### 2. Check Connection Status
```http
GET /api/whatsapp/status/:userId
```

**Response:**
```json
{
  "success": true,
  "connected": false,
  "sessionActive": true,
  "timestamp": 1234567890
}
```

### 3. Logout
```http
DELETE /api/whatsapp/logout/:userId
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

## 📊 How ASCII QR Conversion Works

OpenClaw outputs QR codes as ASCII art using Unicode block characters like `█`, `▀`, `▄`. 

The server:
1. Captures terminal output line-by-line
2. Extracts lines containing QR block characters
3. Maps each character to pixels on HTML5 Canvas
4. Converts canvas to PNG base64 data URL
5. Sends to browser for display

The QR code refreshes every 18 seconds (slightly before OpenClaw's 20-second refresh) to ensure users always have a valid code.

## 📁 File Storage

WhatsApp credentials are stored at:
```
~/.openclaw/credentials/whatsapp/<userId>/creds.json
```

Each user gets a unique account ID to manage multiple WhatsApp connections.

## 🌐 Production Deployment

### Option 1: Deploy with PM2

```bash
# Install PM2
npm install -g pm2

# Start the server
pm2 start whatsapp-qr-server.js --name "whatsapp-qr"

# Save the process list
pm2 save

# Setup auto-restart on boot
pm2 startup
```

### Option 2: Deploy with Docker

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install OpenClaw (adjust based on installation method)
RUN apk add --no-cache curl && \
    curl -fsSL https://openclaw.ai/install.sh | sh

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t whatsapp-qr-server .
docker run -p 3000:3000 -v ~/.openclaw:/root/.openclaw whatsapp-qr-server
```

### Option 3: Deploy with Nginx Reverse Proxy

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

## 🔒 Security Considerations

1. **Rate Limiting**: Add rate limiting to prevent abuse

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5 // limit each IP to 5 requests per windowMs
});

app.use('/api/whatsapp/qr', limiter);
```

2. **Authentication**: Add user authentication before allowing QR generation

3. **HTTPS**: Always use HTTPS in production

4. **Environment Variables**: Store sensitive config in `.env`

```bash
# .env file
PORT=3000
OPENCLAW_PATH=/usr/local/bin/openclaw
MAX_SESSIONS=100
```

## 🐛 Troubleshooting

### QR Code Not Generating

1. Check OpenClaw is installed:
   ```bash
   openclaw --version
   ```

2. Check permissions:
   ```bash
   ls -la ~/.openclaw/credentials/
   ```

3. Test manual login:
   ```bash
   openclaw channels login --account test
   ```

### Connection Not Detected

1. Verify credentials file exists:
   ```bash
   cat ~/.openclaw/credentials/whatsapp/<userId>/creds.json
   ```

2. Check OpenClaw logs

3. Ensure status polling is working (check browser console)

### Server Crashes

1. Check logs for errors
2. Verify Node.js version compatibility
3. Ensure OpenClaw process isn't hanging

## 🎨 Customization

### Change Colors/Branding

Edit the CSS in `public/index.html`:

```css
background: linear-gradient(135deg, #YOUR_COLOR1 0%, #YOUR_COLOR2 100%);
```

### Add Your Logo

```html
<div class="container">
    <img src="/logo.png" alt="Logo" style="width: 100px; margin-bottom: 20px;">
    <h1>🤖 Connect WhatsApp</h1>
    ...
</div>
```

### Multi-Language Support

Add language selector and translation object:

```javascript
const translations = {
  en: {
    title: "Connect WhatsApp",
    button: "Generate QR Code"
  },
  es: {
    title: "Conectar WhatsApp",
    button: "Generar Código QR"
  }
};
```

## 📊 Monitoring

Add logging and monitoring:

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// Log QR generations
logger.info('QR generated', { userId, timestamp: Date.now() });
```

## 📝 License

MIT

## 🤝 Contributing

Feel free to submit issues and enhancement requests!
