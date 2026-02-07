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

# Store active sessions for WhatsApp
sessions = {}

def get_credentials_path(user_id):
    home = os.path.expanduser('~')
    return Path(home) / '.openclaw' / 'credentials' / 'whatsapp' / user_id / 'creds.json'

def check_wa_status(user_id):
    return get_credentials_path(user_id).exists()

def generate_whatsapp_qr(user_id):
    try:
        process = subprocess.Popen(
            ['openclaw', 'channels', 'login', '--account', user_id],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        
        qr_data = None
        timeout = 30
        start_time = time.time()
        
        while True:
            if time.time() - start_time > timeout:
                process.kill()
                raise TimeoutError('QR generation timeout')
            
            line = process.stdout.readline()
            if not line and process.poll() is not None:
                break
                
            if 'QR:' in line or 'whatsapp://' in line or 'wa.me' in line:
                qr_data = line.strip().split()[-1]
                break
        
        if not qr_data:
            raise Exception('Failed to get QR data')
        
        return qr_data
    except Exception as e:
        raise Exception(f'QR generation failed: {str(e)}')

def create_qr_image(data):
    qr = qrcode.QRCode(version=1, box_size=10, border=4)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    return f"data:image/png;base64,{base64.b64encode(buffer.getvalue()).decode()}"

@app.route('/')
def index():
    return send_from_directory('../../public', 'index.html')

@app.route('/api/whatsapp/qr', methods=['POST'])
def generate_qr():
    try:
        user_id = request.args.get('userId', f'user_{int(time.time())}')
        if check_wa_status(user_id):
            return jsonify({'success': True, 'connected': True})
        
        qr_data = generate_whatsapp_qr(user_id)
        qr_image = create_qr_image(qr_data)
        sessions[user_id] = {'qr_image': qr_image, 'timestamp': time.time()}
        
        return jsonify({'success': True, 'userId': user_id, 'qrImage': qr_image})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/whatsapp/status/<user_id>', methods=['GET'])
def status(user_id):
    return jsonify({'success': True, 'connected': check_wa_status(user_id)})

@app.route('/api/telegram/config', methods=['POST'])
def tg_config():
    try:
        data = request.json
        token = data.get('botToken')
        if not token:
            return jsonify({'success': False, 'error': 'Token required'}), 400
        
        config_dir = Path('config')
        config_dir.mkdir(exist_ok=True)
        config_path = config_dir / 'telegram.json'
        
        config = {'channels': {'telegram': {'enabled': True, 'botToken': token}}}
        with open(config_path, 'w') as f:
            json.dump(config, f, indent=2)
            
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/telegram/pairing', methods=['GET'])
def tg_pairing():
    try:
        result = subprocess.run(['openclaw', 'pairing', 'list', 'telegram'], capture_output=True, text=True)
        if result.returncode != 0:
            return jsonify({'success': True, 'pairings': []})
            
        lines = result.stdout.strip().split('\n')
        pairings = []
        for line in lines[1:]: # Skip header
            parts = line.split()
            if len(parts) >= 2:
                pairings.append({
                    'code': parts[0],
                    'userId': parts[1],
                    'username': parts[2] if len(parts) > 2 else 'Unknown'
                })
        return jsonify({'success': True, 'pairings': pairings})
    except Exception:
        return jsonify({'success': True, 'pairings': []})

@app.route('/api/telegram/pairing/approve', methods=['POST'])
def tg_approve():
    try:
        data = request.json
        code = data.get('code')
        subprocess.run(['openclaw', 'pairing', 'approve', 'telegram', code], check=True)
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 3000)))
