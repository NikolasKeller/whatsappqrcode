from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import subprocess
import qrcode
import io
import base64
import os
import time
import json
from pathlib import Path

app = Flask(__name__, static_folder='../../public')
CORS(app)

# Store active sessions
sessions = {}

def get_credentials_path(user_id):
    """Get the path to WhatsApp credentials for a user"""
    home = os.path.expanduser('~')
    return Path(home) / '.openclaw' / 'credentials' / 'whatsapp' / user_id / 'creds.json'

def check_connection_status(user_id):
    """Check if WhatsApp is connected for a user"""
    creds_path = get_credentials_path(user_id)
    return creds_path.exists()

def generate_whatsapp_qr(user_id):
    """
    Run openclaw channels login and capture QR code data
    Returns QR data string or raises exception
    """
    try:
        # Run openclaw command
        process = subprocess.Popen(
            ['openclaw', 'channels', 'login', '--account', user_id],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        
        qr_data = None
        timeout = 30
        start_time = time.time()
        
        # Read output line by line
        while True:
            if time.time() - start_time > timeout:
                process.kill()
                raise TimeoutError('QR generation timeout')
            
            line = process.stdout.readline()
            if not line and process.poll() is not None:
                break
                
            # Look for QR code data patterns
            # Adjust these patterns based on actual OpenClaw output
            if 'QR:' in line or 'whatsapp://' in line or 'wa.me' in line:
                qr_data = line.strip().split()[-1]
                break
        
        if not qr_data:
            stderr = process.stderr.read()
            raise Exception(f'Failed to get QR data: {stderr}')
        
        return qr_data
        
    except FileNotFoundError:
        raise Exception('OpenClaw not found. Please install OpenClaw first.')
    except Exception as e:
        raise Exception(f'QR generation failed: {str(e)}')

def create_qr_image(data):
    """Generate QR code image and return as base64 data URL"""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return f'data:image/png;base64,{img_str}'

@app.route('/')
def index():
    """Serve the main HTML page"""
    return send_from_directory('../../public', 'index.html')

@app.route('/api/whatsapp/qr', methods=['POST'])
def generate_qr():
    """Generate WhatsApp QR code"""
    try:
        user_id = request.args.get('userId', f'user_{int(time.time())}')
        
        # Check if already connected
        if check_connection_status(user_id):
            return jsonify({
                'success': True,
                'connected': True,
                'message': 'WhatsApp already connected'
            })
        
        # Generate QR code
        qr_data = generate_whatsapp_qr(user_id)
        qr_image = create_qr_image(qr_data)
        
        # Store session
        sessions[user_id] = {
            'qr_data': qr_data,
            'qr_image': qr_image,
            'timestamp': time.time(),
            'connected': False
        }
        
        return jsonify({
            'success': True,
            'userId': user_id,
            'qrImage': qr_image,
            'expiresIn': 60000  # 60 seconds
        })
        
    except Exception as e:
        app.logger.error(f'QR generation error: {str(e)}')
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/whatsapp/status/<user_id>', methods=['GET'])
def check_status(user_id):
    """Check WhatsApp connection status"""
    try:
        is_connected = check_connection_status(user_id)
        session = sessions.get(user_id, {})
        
        return jsonify({
            'success': True,
            'connected': is_connected,
            'sessionActive': user_id in sessions,
            'timestamp': session.get('timestamp')
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/whatsapp/logout/<user_id>', methods=['DELETE'])
def logout(user_id):
    """Logout WhatsApp account"""
    try:
        # Run openclaw logout command
        result = subprocess.run(
            ['openclaw', 'channels', 'logout', '--account', user_id],
            capture_output=True,
            text=True,
            timeout=10
        )
        
        # Remove from sessions
        if user_id in sessions:
            del sessions[user_id]
        
        success = result.returncode == 0
        
        return jsonify({
            'success': success,
            'message': 'Logged out successfully' if success else 'Logout failed'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

def cleanup_old_sessions():
    """Remove sessions older than 5 minutes"""
    current_time = time.time()
    expired = [
        user_id for user_id, session in sessions.items()
        if current_time - session['timestamp'] > 300
    ]
    for user_id in expired:
        del sessions[user_id]

# Cleanup task (you might want to use a proper scheduler like APScheduler)
@app.before_request
def before_request():
    cleanup_old_sessions()

if __name__ == '__main__':
    # Create public directory if it doesn't exist
    Path('public').mkdir(exist_ok=True)
    
    # Run the server
    port = int(os.environ.get('PORT', 3000))
    app.run(host='0.0.0.0', port=port, debug=False)
