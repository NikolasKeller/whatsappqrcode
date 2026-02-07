#!/bin/bash

echo "🚀 WhatsApp QR Code Server - Quick Start"
echo "========================================="
echo ""

# Check if openclaw is installed
if ! command -v openclaw &> /dev/null; then
    echo "❌ Error: OpenClaw is not installed"
    echo "Please install OpenClaw first: https://docs.openclaw.ai"
    exit 1
fi

echo "✅ OpenClaw found: $(which openclaw)"
echo ""

# Ask user preference
echo "Choose your preferred runtime:"
echo "1) Node.js (JavaScript)"
echo "2) Python (Flask)"
read -p "Enter choice (1 or 2): " choice

# Go to root directory
cd "$(dirname "$0")/.."

case $choice in
    1)
        echo ""
        echo "📦 Installing Node.js dependencies..."
        
        if ! command -v node &> /dev/null; then
            echo "❌ Error: Node.js is not installed"
            echo "Please install Node.js from: https://nodejs.org"
            exit 1
        fi
        
        npm install
        
        if [ $? -eq 0 ]; then
            echo ""
            echo "✅ Dependencies installed successfully"
            echo ""
            echo "🌐 Starting server on http://localhost:3000"
            echo "📱 Open this URL in your browser to see the QR code interface"
            echo ""
            npm start
        else
            echo "❌ Error: Failed to install dependencies"
            exit 1
        fi
        ;;
        
    2)
        echo ""
        echo "📦 Installing Python dependencies..."
        
        if ! command -v python3 &> /dev/null; then
            echo "❌ Error: Python 3 is not installed"
            echo "Please install Python 3 from: https://www.python.org"
            exit 1
        fi
        
        # Create virtual environment
        if [ ! -d "venv" ]; then
            python3 -m venv venv
        fi
        
        source venv/bin/activate
        pip install -r config/requirements.txt
        
        if [ $? -eq 0 ]; then
            echo ""
            echo "✅ Dependencies installed successfully"
            echo ""
            echo "🌐 Starting server on http://localhost:3000"
            echo ""
            python3 src/python/server.py
        else
            echo "❌ Error: Failed to install dependencies"
            exit 1
        fi
        ;;
        
    *)
        echo "❌ Invalid choice"
        exit 1
        ;;
esac
