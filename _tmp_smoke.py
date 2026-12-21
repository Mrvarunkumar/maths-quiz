from fastapi.testclient import TestClient
from app.main import app
import os

try:
    os.remove('test_smoke.db')
except Exception:
    pass

with TestClient(app) as client:
    r = client.get('/api/health')
    print('health', r.status_code, r.json())

    r = client.get('/api/public-config')
    print('public-config', r.status_code, r.json())

    r = client.post('/api/admin/login', json={'username':'admin','password':'test-admin-password-123'})
    print('admin login', r.status_code)
    token = r.json()['token']
    h = {'Authorization': f'Bearer {token}'}

    q = {
        'title':'Math Q1','prompt':'2+2=?','option_a':'3','option_b':'4','option_c':'5','option_d':'6',
        'correct_option':'B','timer_seconds':45,'points':10
    }
    r = client.post('/api/admin/questions', json=q, headers=h)
    print('create question', r.status_code)
    qdata = r.json()
    qr_token = qdata['qr_url'].rstrip('/').split('/')[-1]
    print('qr_token_prefix', qr_token[:10])

    r = client.put('/api/admin/settings', json={
        'event_open':True,'geofence_enabled':False,'latitude':None,'longitude':None,
        'radius_meters':150,'require_fullscreen':False,'lock_on_tab_switch':False
    }, headers=h)
    print('save settings', r.status_code, r.json())

    reg = {'name':'Test User','usn':'1RV23CS001','phone':'9876543210','device_id':'deviceid1234567890abcdef'}
    r = client.post('/api/participants/register', json=reg)
    print('register', r.status_code, r.json())

    preg = r.json()
    ptok = preg['token']
    ph = {'Authorization': f'Bearer {ptok}', 'X-Device-ID': reg['device_id']}

    r = client.post('/api/attempts/start', json={'qr_token': qr_token}, headers=ph)
    print('start attempt', r.status_code)
    att = r.json()
    attempt_id = att['attempt_id']
    secret = att['attempt_secret']

    r = client.post(f'/api/attempts/{attempt_id}/submit', json={'attempt_secret': secret, 'selected_option':'B'}, headers=ph)
    print('submit', r.status_code, r.json())

    r = client.get('/api/admin/participants', headers=h)
    print('participants', r.status_code, r.json()[0])

    r = client.get('/api/admin/leaderboard', headers=h)
    print('leaderboard', r.status_code, r.json()[0])

    r = client.get('/api/admin/export.csv', headers=h)
    print('export', r.status_code, r.headers.get('content-type'))
    print(r.text.splitlines()[0])
