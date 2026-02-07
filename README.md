# 🤖 ClawChannels Gateway UI

ClawChannels is a multi-channel management interface for **OpenClaw**, allowing you to easily connect and manage communication channels like WhatsApp and Telegram.

## 🎯 Features

### 🟢 WhatsApp
*   **QR Automation**: Capture ASCII QR codes from OpenClaw terminal and convert them to PNG images in real-time.
*   **Auto-Refresh**: Synchronizes with OpenClaw's internal refresh cycle (20s).
*   **Status Tracking**: Automatically detects when a device is successfully linked.

### 🔵 Telegram
*   **Token Management**: Securely configure your Bot API token from the UI.
*   **Pairing Management**: View and approve incoming pairing requests from users.
*   **Group Support**: Management for bot DMs and groups.

## 🏗️ Project Structure

```text
/
├── public/                 # Frontend assets
│   └── index.html          # Sleek Glassmorphism Dashboard
├── src/                    # Backend source code
│   ├── node/
│   │   └── server.js       # Node.js Express implementation
│   └── python/
│       └── server.py       # Python Flask implementation
├── docs/                   # Documentation
├── scripts/                # Utility scripts
├── config/                 # Configuration files
└── .gitignore              # Git ignore file
```

## 📋 Prerequisites

1.  **OpenClaw CLI**: Installed and accessible in your PATH.
2.  **Node.js (v16+)** or **Python (3.8+)**.
3.  **Telegram Bot**: Created via [@BotFather](https://t.me/BotFather).

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
# OR
pip install -r config/requirements.txt
```

### 2. Run the Gateway UI
```bash
./scripts/start.sh
```

### 3. Access Dashboard
Navigate to `http://localhost:3000` in your browser.

## 🔧 API Endpoints

### WhatsApp
*   `POST /api/whatsapp/qr`: Generate/Refresh QR code.
*   `GET /api/whatsapp/status/:userId`: Check connection.
*   `DELETE /api/whatsapp/logout/:userId`: Disconnect account.

### Telegram
*   `POST /api/telegram/config`: Set Bot Token.
*   `GET /api/telegram/pairing`: List pending pairing codes.
*   `POST /api/telegram/pairing/approve`: Approve a specific code.

## 🔒 Security
*   OpenClaw credentials remain stored in your home directory (`~/.openclaw`).
*   The UI acts as a secure proxy to the `openclaw` CLI commands.

## 📝 License
MIT
