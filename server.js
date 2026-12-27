'use strict';
// Idle Explorers server: serves the game files and relays player positions over WebSocket.
// Players exist only while their socket is connected, so anyone who leaves disappears.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 200;
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/game.js': 'game.js' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') { res.end('ok'); return; }
  const f = FILES[url];
  if (!f) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, f), (err, buf) => {
    if (err) { res.writeHead(500); res.end('Error'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 1024 });
const SCENES = new Set(['hub', 'forest', 'beach', 'arcade', 'stadium', 'neighborhood', 'park', 'parking', 'casino', 'neighborhood2', 'neighborhood3', 'house', 'house2', '_game']); // _game = inside a minigame (hidden from the world)
const EQ = { color: ["#55d68a", "#8d949e", "#c8cdd6", "#e6b422", "#e53935", "#3b82f6", "#ffd23f", "#ff9f43", "#8e5cf0", "#8b5a2b", "#ff6b9d", "#7b1e2e", "#14b8a6", "#4dd8ff", "#a3e635", "#f1f5f9", "#2b2f3a", "#ff0000", "#00c853", "#0000ff", "#00ffff", "#ff00ff", "#ffff00", "#000000", "#ffffff", "#ff2bd6", "#00b3ff", "#ff6a00", "#6a00ff", "shimmer", "rainbow", "#c8794a"], hat: ['pawn', 'musicbox'], glasses: ['glasses'], shirt: ['energy', 'limited'], skin: ['heart', 'brush'], feet: ['boots'] };
const players = new Map();
let nextId = 1;

const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const cleanName = s => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 16) : '');

wss.on('connection', ws => {
  if (players.size >= MAX_PLAYERS) { ws.close(1013, 'full'); return; }
  const id = nextId++;
  const p = { id, name: '', scene: 'hub', x: 480, y: 330, look: 1, moving: 0, eq: {}, say: 0, sid: 0, last: Date.now() };
  players.set(id, p); ws.pid = id; ws.alive = true;
  let count = 0, windowStart = Date.now();
  ws.send(JSON.stringify({ t: 'hello', id, name: p.name }));
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', data => {
    const now = Date.now();
    if (now - windowStart > 1000) { windowStart = now; count = 0; }
    if (++count > 30) return; // rate limit
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (!m || m.t !== 'pos') return;
    if (SCENES.has(m.scene) || (typeof m.scene === 'string' && /^house2?:[a-z0-9]{8}$/.test(m.scene))) p.scene = m.scene;
    p.x = num(m.x, 0, 960, p.x); p.y = num(m.y, 0, 600, p.y);
    p.look = m.look === -1 ? -1 : 1; p.moving = m.moving ? 1 : 0;
    p.say = Math.floor(num(m.say, 0, 127, 0)); p.sid = Math.floor(num(m.sid, 0, 1e9, 0)); // quick chat: phrase index + counter, never free text
    p.name = cleanName(m.name); // empty = no name tag
    p.sv = m.sv ? 1 : 0; // has super vision: also gets told where players in other places are
    const eq = {};
    if (m.eq && typeof m.eq === 'object') for (const slot in EQ) if (EQ[slot].includes(m.eq[slot])) eq[slot] = m.eq[slot];
    if (Number.isInteger(m.eq && m.eq.dirty)) eq.dirty = m.eq.dirty & 31; // bits: hat, glasses, shirt, skin look brown; 16 = knocked down
    if (typeof m.pid === 'string' && /^[a-z0-9]{8}$/.test(m.pid)) p.pid = m.pid;
    if ('house' in m) p.house = m.house && typeof m.house === 'object' && ['hub', 'forest', 'beach', 'arcade', 'stadium', 'neighborhood', 'park', 'parking', 'casino', 'neighborhood2', 'neighborhood3'].includes(m.house.s) ? { s: m.house.s, x: num(m.house.x, 0, 960, 480), y: num(m.house.y, 0, 600, 300) } : null;
    if (Array.isArray(m.hf)) p.hf = m.hf.slice(0, 40).filter(a => Array.isArray(a)).map(a => [Math.floor(num(a[0], 0, 15, 0)), Math.round(num(a[1], 0, 960, 0)), Math.round(num(a[2], 0, 600, 0)), a[3] ? 1 : 0, Math.floor(num(a[4], 0, 3, 0))]);
    p.room = typeof m.room === 'string' && /^[A-Z0-9]{4,10}$/.test(m.room) ? m.room : ''; // friends lobby code ('' = public)
    p.sh = Array.isArray(m.sh) && typeof m.sh[0] === 'string' && /^[A-Z]{3}$/.test(m.sh[0]) ? [m.sh[0], Math.floor(num(m.sh[1], 0, 999999, 0))] : null; // share-an-item claim
    p.gv = Array.isArray(m.gv) && typeof m.gv[0] === 'string' && /^[a-z0-9]{1,12}$/.test(m.gv[0]) && typeof m.gv[1] === 'string' && /^[a-z0-9_]{1,24}$/.test(m.gv[1]) ? [m.gv[0], m.gv[1], Math.floor(num(m.gv[2], 0, 999999, 0))] : null; // share-an-item grant
    p.zz = m.zz ? 1 : 0; p.clk = Array.isArray(m.clk) ? [num(m.clk[0], 0, 360000, 0), num(m.clk[1], 0, 4e12, 0)] : [0, 0]; // asleep flag and day/night clock
    p.rps = m.rps && typeof m.rps === 'object' && typeof m.rps.to === 'string' && /^[a-z0-9]{1,12}$/.test(m.rps.to) ? { to: m.rps.to, n: Math.floor(num(m.rps.n, 0, 999999, 0)), st: Math.floor(num(m.rps.st, 1, 3, 1)), pk: Math.floor(num(m.rps.pk, -1, 9999, -1)) } : null; // rock paper scissors state
    p.kn = Array.isArray(m.kn) ? m.kn.slice(0, 3).filter(k => Array.isArray(k) && typeof k[0] === 'string' && /^[a-z0-9]{1,12}$/.test(k[0])).map(k => [k[0], Math.floor(num(k[1], 0, 999999, 0)), Math.floor(num(k[2], 1, 8, 1)), Math.floor(num(k[3], 0, 1000000, 0)), String(k[4] || '').replace(/[^\p{L}\p{N} _.\-!]/gu, '').slice(0, 16)]) : []; // knock on a house door: [to, nonce, 1 knock/2 yes/3 no/4 fine paid, amount, name]
    p.rv = typeof m.rv === 'string' && /^[a-z0-9]{1,12}$/.test(m.rv) ? m.rv : ''; // id of a downed player this one is reviving right now
    p.eq = eq; p.last = now;
  });
  ws.on('close', () => { players.delete(id); });
  ws.on('error', () => {});
});

// Broadcast: each client gets the other players in its own scene, 10 times a second.
setInterval(() => {
  const list = [...players.values()];
  for (const ws of wss.clients) {
    const me = players.get(ws.pid); if (!me || ws.readyState !== 1) continue;
    const o = list.filter(p => p.id !== me.id && p.scene === me.scene && p.scene !== '_game' && (p.room || '') === (me.room || ''))
      .map(p => [p.id, p.name, Math.round(p.x), Math.round(p.y), p.look, p.moving, p.eq, p.say, p.sid, p.rv || '', p.rps || null]);
    const same = list.filter(p => p.id !== me.id && (p.room || '') === (me.room || ''));
    const h = same.filter(p => p.pid && p.house && p.house.s === me.scene).map(p => [p.pid, p.name, p.house.s, p.house.x, p.house.y, String(p.id)]); // houses standing in my area
    const vm = /^house2?:([a-z0-9]{8})$/.exec(me.scene), owner = vm && same.find(p => p.pid === vm[1]);
    const w = same.map(p => [p.zz | 0, Math.round((p.clk || [0, 0])[0]), Math.round((p.clk || [0, 0])[1]), String(p.id), p.sh || 0, p.gv || 0, (p.kn && p.kn.length) ? p.kn : 0]); // everyone else in the lobby: asleep? and their clock
    const f = me.sv ? same.filter(p => p.scene !== me.scene && p.scene !== '_game' && !/^house/.test(p.scene)).slice(0, 60).map(p => [p.id, p.name, p.scene, Math.round(p.x), Math.round(p.y), p.look, p.moving, p.eq]) : undefined; // super vision: players elsewhere
    ws.send(JSON.stringify({ t: 's', n: list.length, o, h, w, f, hf: owner ? { pid: owner.pid, fl: owner.hf || [] } : undefined }));
  }
}, 100);

// Drop dead connections and players who stopped reporting.
setInterval(() => {
  for (const ws of wss.clients) {
    const p = players.get(ws.pid);
    if (!ws.alive || (p && Date.now() - p.last > 60000)) { players.delete(ws.pid); ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 15000);

server.listen(PORT, () => console.log('Idle Explorers running on http://localhost:' + PORT));
