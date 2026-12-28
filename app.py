#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
铁翼苍穹 · IRON WINGS
Flask 账号与存档服务

运行：
    线上：gunicorn app:app
    本地：flask --app app run --port 8123
"""
import json
import os
import re
import threading
from datetime import datetime
from pathlib import Path

from flask import Flask, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("DATA_DIR", BASE_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)
USERS_FILE = DATA_DIR / "users.json"
LOCK = threading.Lock()


def migrate_legacy():
    """首次启动时把仓库旧位置的 users.json 迁移到 DATA_DIR，已有数据绝不覆盖。"""
    legacy = BASE_DIR / "users.json"
    if legacy.exists() and not USERS_FILE.exists():
        USERS_FILE.write_bytes(legacy.read_bytes())


migrate_legacy()

CALLSIGN_RE = re.compile(r'^[A-Za-z0-9_\-\u4e00-\u9fa5]{2,16}$')

JET_IDS = {
    'f16', 'mig29', 'fa18', 'su27', 'f15', 'f14',
    'rafale', 'typhoon', 'f35', 'su57', 'f22', 'j20'
}
STARTER_JETS = ['f16', 'mig29', 'fa18', 'rafale', 'typhoon']
SKIN_IDS = {'gray', 'stealth', 'navy', 'desert', 'aggressor', 'silver', 'rainbow'}
MODES = {'solo', 'wingman', 'duo'}

app = Flask(__name__)
# 本地 / 局域网游戏使用；如需公网部署请通过环境变量设置随机密钥
app.secret_key = os.environ.get('IRON_WINGS_SECRET', 'iron-wings-lan-secret-2026')
app.config.update(SESSION_COOKIE_SAMESITE='Lax')
app.json.ensure_ascii = False


def default_save():
    return {
        'coins': 500,
        'progress': 1,
        'cleared': 0,
        'selectedJet': 'f16',
        'jets': list(STARTER_JETS),
        'upgrades': {'gun': 1, 'missile': 1, 'armor': 1, 'engine': 1, 'agility': 1},
        'skin': 'gray',
        'skins': ['gray'],
        'muted': False,
        'totalKills': 0,
        'mode': 'solo',
        'wingmen': [],
        'reserves': 0,
        'knife': 0,
        'eggs': {'konami': False, 'duck': False, 'ufo': False}
    }


def load_users():
    if not USERS_FILE.exists():
        return {}
    try:
        with USERS_FILE.open('r', encoding='utf-8') as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def save_users(users):
    tmp = Path(f"{USERS_FILE}.tmp")
    with tmp.open('w', encoding='utf-8') as f:
        json.dump(users, f, ensure_ascii=False, indent=2)
    os.replace(tmp, USERS_FILE)


def clamp_int(value, lo, hi, fallback):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return fallback
    return max(lo, min(hi, n))


def sanitize_save(raw):
    base = default_save()
    if not isinstance(raw, dict):
        return base
    base['coins'] = clamp_int(raw.get('coins'), 0, 10_000_000, 500)
    base['progress'] = clamp_int(raw.get('progress'), 1, 100, 1)
    base['cleared'] = clamp_int(raw.get('cleared'), 0, 100, 0)
    base['totalKills'] = clamp_int(raw.get('totalKills'), 0, 10_000_000, 0)
    base['muted'] = bool(raw.get('muted', False))
    base['reserves'] = clamp_int(raw.get('reserves'), 0, 3, 0)
    base['knife'] = clamp_int(raw.get('knife'), 0, 3, 0)
    mode = raw.get('mode')
    if mode in MODES:
        base['mode'] = mode

    if raw.get('selectedJet') in JET_IDS:
        base['selectedJet'] = raw['selectedJet']
    if raw.get('skin') in SKIN_IDS:
        base['skin'] = raw['skin']

    jets = raw.get('jets')
    if isinstance(jets, list):
        base['jets'] = sorted({j for j in jets if j in JET_IDS} | set(STARTER_JETS))
    else:
        base['jets'] = sorted(set(STARTER_JETS))
    skins = raw.get('skins')
    if isinstance(skins, list):
        base['skins'] = sorted({s for s in skins if s in SKIN_IDS} | {'gray'})
    wingmen = raw.get('wingmen')
    if isinstance(wingmen, list):
        base['wingmen'] = [j for j in wingmen if j in JET_IDS][:2]

    ups = raw.get('upgrades')
    if isinstance(ups, dict):
        for key in base['upgrades']:
            base['upgrades'][key] = clamp_int(ups.get(key), 1, 5, 1)

    eggs = raw.get('eggs')
    if isinstance(eggs, dict):
        base['eggs'] = {
            'konami': bool(eggs.get('konami', False)),
            'duck': bool(eggs.get('duck', False)),
            'ufo': bool(eggs.get('ufo', False))
        }
    return base


def current_user():
    uid = session.get('uid')
    if not uid:
        return None, None
    users = load_users()
    user = users.get(uid)
    if not user:
        session.pop('uid', None)
        return None, None
    return uid, user


@app.get('/healthz')
def healthz():
    return 'ok', 200


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/me')
def api_me():
    uid, user = current_user()
    if not user:
        return jsonify({'ok': False, 'authenticated': False})
    return jsonify({
        'ok': True,
        'authenticated': True,
        'callsign': user.get('callsign'),
        'save': sanitize_save(user.get('save', {}))
    })


@app.route('/api/register', methods=['POST'])
def api_register():
    data = request.get_json(silent=True) or {}
    callsign = str(data.get('callsign', '')).strip()
    password = str(data.get('password', ''))

    if not CALLSIGN_RE.match(callsign):
        return jsonify({'ok': False, 'error': '代号需为 2-16 位中文、字母、数字、下划线或短横线'}), 400
    if not (4 <= len(password) <= 32):
        return jsonify({'ok': False, 'error': '密码长度需为 4-32 位'}), 400

    uid = callsign.lower()
    with LOCK:
        users = load_users()
        if uid in users:
            return jsonify({'ok': False, 'error': '该代号已被注册，请换一个'}), 409
        user = {
            'callsign': callsign,
            'password': generate_password_hash(password, method='pbkdf2:sha256:260000'),
            'created': datetime.now().isoformat(timespec='seconds'),
            'save': default_save()
        }
        users[uid] = user
        save_users(users)

    session['uid'] = uid
    return jsonify({'ok': True, 'callsign': callsign, 'save': user['save']})


@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json(silent=True) or {}
    callsign = str(data.get('callsign', '')).strip()
    password = str(data.get('password', ''))
    uid = callsign.lower()

    users = load_users()
    user = users.get(uid)
    if not user or not check_password_hash(user.get('password', ''), password):
        return jsonify({'ok': False, 'error': '代号或密码错误'}), 401

    session['uid'] = uid
    return jsonify({
        'ok': True,
        'callsign': user.get('callsign'),
        'save': sanitize_save(user.get('save', {}))
    })


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({'ok': True})


@app.route('/api/save', methods=['POST'])
def api_save():
    uid, user = current_user()
    if not user:
        return jsonify({'ok': False, 'error': '未登录'}), 401

    data = request.get_json(silent=True) or {}
    clean = sanitize_save(data.get('save'))

    with LOCK:
        users = load_users()
        target = users.get(uid)
        if not target:
            session.clear()
            return jsonify({'ok': False, 'error': '账号不存在'}), 401
        target['save'] = clean
        target['updated'] = datetime.now().isoformat(timespec='seconds')
        save_users(users)

    return jsonify({'ok': True})


if __name__ == '__main__':
    # 本地调试请用：flask --app app run --port 8123
    print('请使用 flask --app app run --port 8123 启动')
