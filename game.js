'use strict';
/* ============================================================
   Idle Explorers: Open World
   ============================================================ */
const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cv = $('#c'); let ctx = cv.getContext('2d'); const mainCtx = ctx; // ctx is swapped briefly to draw bot screens
const W = 960, H = 600;

/* ---------------- Save / economy ---------------- */
// 5 save slots: slot 1 keeps the original key so old progress stays put
const SLOT_KEY = 'idleExplorers.slot';
const SLOT = (() => { try { const n = +localStorage.getItem(SLOT_KEY); return n >= 1 && n <= 5 ? n : 1; } catch (e) { return 1; } })();
const slotKey = n => n === 1 ? 'idleExplorers.v1' : 'idleExplorers.v1.s' + n;
const KEY = slotKey(SLOT);
const OFFLINE_CAP = 8 * 3600; // seconds of AFK earnings banked while away
const ITEMS = [
  { id: 'afk3',    name: 'AFK Booster',        kind: 'boost', cost: 500, desc: '3 points per second instead of 1' },
  { id: 'boots',   name: 'Swift Boots',        kind: 'boost', cost: 60,  desc: '+40% walk speed' },
  { id: 'magnet',  name: 'Point Magnet',       kind: 'boost', cost: 150, desc: 'Doubles AFK earnings' },
  { id: 'lucky',   name: 'Lucky Charm',        kind: 'boost', cost: 300, desc: '+50% minigame rewards' },
  { id: 'turbo',   name: 'Turbo Sneakers',     kind: 'boost', cost: 250, desc: '+30% walk speed on top of Swift Boots' },
  { id: 'mask',    name: 'Sleep Mask',         kind: 'boost', cost: 350, desc: '+3 points every second while you are asleep' },
  { id: 'golden',  name: 'Golden Touch',       kind: 'boost', cost: 1000, desc: 'Doubles minigame rewards (stacks with the Lucky Charm)' },
  { id: 'charm',   name: 'Guardian Charm',     kind: 'boost', cost: 450, desc: '30% chance to shrug off a monster hit or a landmine' },
  { id: 'afk10',   name: 'AFK Mega Booster',   kind: 'boost', cost: 2500, desc: '10 points per second instead of 3 (replaces the AFK Booster)' },
  { id: 'glasses', name: 'Pixel Glasses',      kind: 'cos', slot: 'glasses', cost: 100, desc: 'Deal with it.' },
  { id: 'energy',  name: 'Energy Drink Shirt', kind: 'cos', slot: 'shirt',   cost: 120, desc: 'Gives you wings. Sort of.' },
  { id: 'musicbox', name: 'Music Box Hat',    kind: 'cos', slot: 'hat',     cost: 400, desc: 'Plays tunes only you can hear. Press 9 to play/pause and 0 to change the tune.' },
  { id: 'pawn',    name: 'Pawn Hat',           kind: 'cos', slot: 'hat',     cost: 80,  desc: 'A humble little piece.' },
  { id: 'heart',   name: 'Heart Skin',         kind: 'cos', slot: 'skin',    cost: 200, desc: 'Full of love.' },
  { id: 'brush',   name: 'Paintbrush Skin',    kind: 'cos', slot: 'skin',    cost: 200, desc: 'Splashy and colorful.' },
  { id: 'limited', name: 'Limited Time Shirt', kind: 'cos', slot: 'shirt',   cost: 500, desc: 'Shiny gold. For sale for 10 seconds out of every 40!', limited: true },
];
/* A big pile of random buffs: [id, name, price, kind, amount, what it does]. Kinds: afk = always, night/day = only then, sleep = while asleep, walk = while moving, idle = while standing still (all points per second); spd = % walk speed; win = % minigame rewards */
const BUFF_KIND = { afk: n => '+' + n + ' points every second', night: n => '+' + n + ' points every second at night', day: n => '+' + n + ' points every second in the daytime', sleep: n => '+' + n + ' points every second while you are asleep', walk: n => '+' + n + ' points every second while you are walking', idle: n => '+' + n + ' points every second while you stand still', spd: n => '+' + n + '% walk speed', win: n => '+' + n + '% minigame rewards' };
const BUFFS = [['spark', 'Tiny Spark', 80, 'afk', 1], ['pbat', 'Pocket Battery', 160, 'afk', 2], ['windup', 'Wind-Up Key', 260, 'afk', 3], ['glowst', 'Glow Stone', 420, 'afk', 5], ['hamwheel', 'Hamster Wheel', 700, 'afk', 8], ['litgen', 'Little Generator', 1100, 'afk', 12], ['pcrys', 'Power Crystal', 1800, 'afk', 20], ['starcore', 'Star Core', 3200, 'afk', 35], ['minisun', 'Mini Sun', 5500, 'afk', 60], ['bhbat', 'Black Hole Battery', 11000, 'afk', 120],
  ['sprshoe', 'Spring Shoes', 90, 'spd', 10], ['cheetah', 'Cheetah Socks', 150, 'spd', 15], ['rklace', 'Rocket Laces', 200, 'spd', 20], ['windcape', 'Wind Cape', 320, 'spd', 25], ['jetheel', 'Jet Heels', 600, 'spd', 35],
  ['clover', 'Clover Pin', 120, 'win', 10], ['rabbit', 'Rabbit Foot', 250, 'win', 20], ['wishcoin', 'Wishing Coin', 400, 'win', 35], ['starmed', 'Star Medal', 900, 'win', 60], ['luckcrown', 'Crown of Luck', 1800, 'win', 100],
  ['moonlamp', 'Moon Lamp', 200, 'night', 4], ['owlfeath', 'Owl Feather', 400, 'night', 8], ['nightcape', 'Night Cloak', 900, 'night', 15], ['dreamcat', 'Dream Catcher', 2000, 'night', 30],
  ['sunpin', 'Sun Hat Pin', 150, 'day', 3], ['daisy', 'Daisy Ring', 350, 'day', 6], ['sunbeam', 'Sunbeam Badge', 800, 'day', 12], ['solcrown', 'Solar Crown', 1800, 'day', 25],
  ['cozysock', 'Cozy Socks', 200, 'sleep', 5], ['pillow', 'Pillow Charm', 450, 'sleep', 10], ['snore', 'Snore Amulet', 1000, 'sleep', 20],
  ['stepc', 'Step Counter', 120, 'walk', 2], ['hikepin', 'Hiking Pin', 300, 'walk', 5], ['marathon', 'Marathon Medal', 800, 'walk', 12],
  ['statue', 'Statue Stone', 130, 'idle', 3], ['zenpeb', 'Zen Pebble', 320, 'idle', 7], ['zenbell', 'Meditation Bell', 800, 'idle', 15]];
BUFFS.forEach(b => ITEMS.push({ id: b[0], name: b[1], kind: 'boost', cost: b[2], desc: BUFF_KIND[b[3]](b[4]), fx: b[3], amt: b[4] }));
const fxSum = k => { let t = 0; for (const i of ITEMS) if (i.fx === k && S.owned[i.id] && S.on[i.id]) t += i.amt; return t; };
const item = id => ITEMS.find(i => i.id === id);
const DYES = [['red', 'Red', '#e53935'], ['orange', 'Orange', '#ff8a1f'], ['yellow', 'Yellow', '#ffd23f'], ['green', 'Green', '#2ecc71'], ['blue', 'Blue', '#2f7bff'], ['purple', 'Purple', '#7b2fbf'], ['violet', 'Violet', '#a05cff'], ['pink', 'Pink', '#ff6b9d'], ['brown', 'Brown', '#8b5a2b'], ['black', 'Black', '#22222c']], DYE_COST = 5, CLEAN_COST = 10, AXE_COST = 100, PHONE_COST = 5000, SAPLING_COST = 20, HOUSE_COST = 50, MINE_COST = 40;
const FOREST_TREES = [[100, 150], [220, 260], [330, 140], [620, 170], [760, 250], [860, 140], [150, 400], [400, 420], [600, 430], [800, 470], [300, 320], [700, 360]];
const BEACH_TREES = [[110, 205], [190, 170], [275, 210], [140, 285], [250, 290]]; // the grove next to the beach: chop them all to make room for a house
const FURN = [['couch', 'Couch', '\uD83D\uDECB\uFE0F', 120, 'A soft purple couch for the living room. Press Q to sit.'], ['washer', 'Washing Machine', '\uD83E\uDDFA', 150, 'Keeps your clothes fresh. Press Q to do the laundry.'],
  ['bed', 'Bed', '\uD83D\uDECF\uFE0F', 150, 'Press Q to sleep in it (at night, the night is skipped once enough players are asleep).'], ['tv', 'TV', '\uD83D\uDCFA', 200, 'A big TV in the living room. Press Q to turn it on and off.'],
  ['plant', 'Plant', '\uD83E\uDEB4', 40, 'A leafy plant to brighten up the house.'], ['headphones', 'Headphone Stand', '\uD83C\uDFA7', 60, 'Headphones on a little table.'],
  ['piggy', 'Piggy Bank', '\uD83D\uDC37', 50, 'A pink piggy bank on a shelf. Press Q to shake it.'], ['decor', 'Decoration', '\uD83D\uDDBC\uFE0F', 30, 'Pictures and string lights for the upstairs room.'], ['chest', 'Storage Chest', '\uD83E\uDDF0', 150, 'Press Q to open it. It holds 30 items, like your iDad or speaker.'], ['lchest', 'Large Chest', '\uD83D\uDDC4\uFE0F', 700, 'A big chest. Press Q to open it. It holds 60 items!']];
// weapons: id, name, icon, price, hits a monster takes before it dies (bare hands: 15 hits, a landmine: 1 hit)
const WEAPONS = [['knife', 'Knife', '\uD83D\uDD2A', 150, 2], ['ninja', 'Ninja Sword', '\uD83E\uDD77', 400, 3], ['scythe', 'Scythe', '\u26CF\uFE0F', 250, 4], ['sword', 'Sword', '\uD83D\uDDE1\uFE0F', 80, 10], ['bat', 'Baseball Bat', '\uD83C\uDFCF', 120, 8], ['hammer', 'Hammer', '\uD83D\uDD28', 220, 5], ['trident', 'Trident', '\uD83D\uDD31', 350, 3], ['wand', 'Magic Wand', '\uD83E\uDE84', 600, 2]];
const weaponHits = () => { const w = WEAPONS.find(x => x[0] === S.weapon && S.owned['w_' + x[0]]); return w ? w[4] : 15; };
const SLEEP = [['sleepbag', 'Sleeping Bag', null, 150, 'Sleep anywhere (press B). You need a stuffed animal to cuddle.'],
  ['plush_dog', 'Stuffed Dog', '\uD83D\uDC36', 80, 'A floppy-eared snuggle buddy.'], ['plush_cat', 'Stuffed Cat', '\uD83D\uDC31', 80, 'Purrs quietly in your dreams.'],
  ['plush_hotdog', 'Stuffed Hot Dog', '\uD83C\uDF2D', 80, 'Surprisingly cuddly.'], ['plush_donut', 'Stuffed Donut', '\uD83C\uDF69', 80, 'Soft, round and sprinkled.']];
const plushes = () => SLEEP.filter(x => x[2] && S.owned[x[0]]);
const RAINBOW = ['rainbow', 'Rainbow', 'linear-gradient(90deg,#e53935,#ffd23f,#2ecc71,#2f7bff,#a05cff)']; // secret dye: only from the secret menu
/* mixing dyes in the fountain: blend the colors by hue, so yellow + blue = green and red + yellow = orange */
function hexToHsl(hx) { const n = parseInt(hx.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return { h, s, l }; }
function hslToHex(h, s, l) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; const f = v => Math.round((v + m) * 255).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
function mixHex(a, b, wb) { // wb = how much of b goes in (0 to 1)
  const A = hexToHsl(a), B = hexToHsl(b); let h;
  if (A.s < 0.12 && B.s < 0.12) h = 0; else if (A.s < 0.12) h = B.h; else if (B.s < 0.12) h = A.h;
  else { let d = B.h - A.h; if (d > 180) d -= 360; if (d < -180) d += 360; if (Math.abs(d) === 180) d = 180; h = (A.h + d * wb + 360) % 360; }
  return hslToHex(h, A.s + (B.s - A.s) * wb, A.l + (B.l - A.l) * wb);
}
const nearDyeName = hx => { const t = parseInt(hx.slice(1), 16); let best = null, bd = 1e12; for (const d of DYES) { const n = parseInt(d[2].slice(1), 16), dr = (t >> 16 & 255) - (n >> 16 & 255), dg = (t >> 8 & 255) - (n >> 8 & 255), db = (t & 255) - (n & 255), dist = dr * dr + dg * dg + db * db; if (dist < bd) { bd = dist; best = d[1]; } } return best || 'a new color'; };
const fountainColor = () => S.fountain === 'rainbow' ? 'hsl(' + Math.floor(tNow * 70) % 360 + ',90%,58%)' : (S.fountain || '#4fc3ff');
const COLORS = [['Green (default)', '#55d68a'], ['Gray', '#8d949e'], ['Silver', '#c8cdd6'], ['Red', '#e53935'], ['Blue', '#3b82f6'], ['Yellow', '#ffd23f'], ['Orange', '#ff9f43'], ['Violet', '#8e5cf0'], ['Brown', '#8b5a2b'], ['Pink', '#ff6b9d'], ['Maroon', '#7b1e2e'], ['Teal', '#14b8a6'], ['Sky blue', '#4dd8ff'], ['Lime', '#a3e635'], ['White', '#f1f5f9'], ['Black', '#2b2f3a'], ['Pure red', '#ff0000'], ['Pure green', '#00c853'], ['Pure blue', '#0000ff'], ['Cyan', '#00ffff'], ['Magenta', '#ff00ff'], ['Pure yellow', '#ffff00'], ['Pure black', '#000000'], ['Pure white', '#ffffff']]; // free body colors
const EXCL = [['Neon Pink', '#ff2bd6', 1000, 'This color can teleport you to different areas. Press K, scroll around the whole map, and click anywhere to jump there.'], ['Electric Blue', '#00b3ff', 600, 'This color gives you super vision: press H, G, R, T or Y to see what the Forest, Beach, Stadium, Shop and Arcade are up to. The game also looks extra smooth and sharp.'], ['Blaze Orange', '#ff6a00', 4000, 'This color makes you run 60% faster, and monsters that come close (about 120 steps) catch fire and burn up!'], ['Royal Purple', '#6a00ff', 1500, 'This color lets you fly anywhere with no cutscene: the airport flight is instant, and pressing V opens a list so you can fly to the Shop, Neighborhood, Forest or anywhere else.'], ['Gold', 'shimmer', 2000, 'This color gives you a 10% chance, every 30 seconds, to get +500 AFK points while you wear it. Animated gold.'], ['Rainbow', 'rainbow', 10000, 'The ultimate color! It cycles through every color of the rainbow AND gives you every color power at once: teleport (K), super vision, Gold luck, Blaze Orange speed and fire, and Royal Purple flying (V).'], ['Triceps', '#c8794a', 0, 'A secret color from the secret menu. Teleport anywhere (K for the map, V to fly to the Neighborhood and everywhere else) and click things with your mouse to interact from far away!', true]]; // exclusive colors: unlock once with points; shimmer and rainbow are animated
const COLOR_HEX = COLORS.concat(EXCL).map(c => c[1]);
const rainbowOn = () => (S.color === 'rainbow' && !!S.owned.col_rainbow) || (S.color === '#c8794a' && !!S.owned['col_#c8794a']); // the Rainbow color has every color's power
const triOn = () => S.color === '#c8794a' && !!S.owned['col_#c8794a']; // the secret Triceps color: teleport anywhere and click to interact from afar
const purpleOn = () => rainbowOn() || triOn() || (S.color === '#6a00ff' && !!S.owned['col_#6a00ff']);
const blazeOn = () => rainbowOn() || (S.color === '#ff6a00' && !!S.owned['col_#ff6a00']);
const exOwned = v => EXCL.some(e => e[1] === v && S.owned['col_' + v]);
const colFill = (v, t) => v === 'rainbow' ? 'hsl(' + ((t || 0) * 90 % 360) + ',90%,58%)' : v === 'shimmer' ? 'hsl(46,100%,' + (56 + 14 * Math.sin((t || 0) * 4)) + '%)' : v;
const DEF = { points: 0, last: Date.now(), owned: {}, on: {}, eq: { hat: null, glasses: null, shirt: null, skin: null }, seen: { hub: true }, inv: [null, null, null], beachVisits: 0 };
const fmtPts = n => S.tmBackup != null ? '\u221E' : Math.floor(n).toLocaleString(); // test mode shows an infinity sign
const HOUSE_SCENES = ['hub', 'forest', 'beach', 'arcade', 'stadium', 'neighborhood', 'neighborhood2', 'neighborhood3']; // where a house can stand
const TREES_OK = h => HOUSE_SCENES.includes(h.s) && Number.isFinite(h.x) && Number.isFinite(h.y);
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
S.dyes = S.dyes && typeof S.dyes === 'object' ? S.dyes : {}; if (+S.cleaners > 0) S.owned.cleaner = true; if (S.owned.brush && !S.owned.cleaner && S.owned.cleanerMig == null) S.owned.cleaner = true; S.owned.cleanerMig = false; S.brushDirty = !!S.brushDirty; S.dirty = S.dirty && typeof S.dirty === 'object' ? S.dirty : {}; S.washerUsed = !!S.washerUsed; S.landmines = Math.max(0, Math.floor(+S.landmines || 0)); if (!WEAPONS.some(w => w[0] === S.weapon && S.owned['w_' + w[0]])) S.weapon = null; S.cleanDays = S.cleanDays && typeof S.cleanDays === 'object' ? S.cleanDays : {}; delete S.cleaners; S.cut = S.cut && typeof S.cut === 'object' ? S.cut : {}; if (S.beachCut && Object.keys(S.beachCut).length) S.cut.beach = Object.assign({}, S.beachCut, S.cut.beach); delete S.beachCut; S.saplings = Math.max(0, Math.floor(+S.saplings || 0)); S.house = S.house === true ? { s: 'beach', x: 200, y: 264 } : (S.house && typeof S.house === 'object' && TREES_OK(S.house) ? S.house : null); if (!Array.isArray(S.fl)) { S.fl = []; const fo = S.furn && typeof S.furn === 'object' ? S.furn : {}, fp = S.furnPos && typeof S.furnPos === 'object' ? S.furnPos : {}; for (const k in fo) if (fo[k]) S.fl.push({ id: k, pos: Array.isArray(fp[k]) ? fp[k] : null }); } delete S.furn; delete S.furnPos; // old saves: one of each piece
S.fl = S.fl.filter(f => f && typeof f.id === 'string' && (f.pos == null || Array.isArray(f.pos))).slice(0, 200); const furnCount = id => S.fl.filter(f => f.id === id).length; S.fountain = (typeof S.fountain === 'string' && /^#[0-9a-f]{6}$/i.test(S.fountain)) || S.fountain === 'rainbow' ? S.fountain : null; S.fountainN = Math.max(0, Math.min(50, Math.floor(+S.fountainN) || 0));
S.color = COLOR_HEX.includes(S.color) && S.color !== COLORS[0][1] && (!EXCL.some(e => e[1] === S.color) || exOwned(S.color)) ? S.color : null; S.seen = Object.assign({ hub: true }, S.seen || {}); S.inv = Array.isArray(S.inv) && S.inv.length >= 3 ? S.inv.map(e => typeof e === 'string' ? { id: e, n: 1 } : e) : [null, null, null]; while (S.inv.length < 10) S.inv.push(null); S.beachVisits = S.beachVisits | 0; S.owned = S.owned || {}; S.on = S.on || {}; S.eq = Object.assign({}, DEF.eq, S.eq || {});
let labBackup = null; // while you are in the Testing Grounds, nothing is saved (your real game comes back when you leave)
const save = () => { if (labBackup) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const isOn = id => !!(S.owned[id] && S.on[id]);
// Custom buffs from the secret menu: each adds its own points per second while switched on
S.shareCodes = S.shareCodes && typeof S.shareCodes === 'object' && !Array.isArray(S.shareCodes) ? S.shareCodes : {};
S.custom = Array.isArray(S.custom) ? S.custom.filter(c => c && typeof c.id === 'string' && /^cb\d+$/.test(c.id) && typeof c.amt === 'number' && isFinite(c.amt) && c.amt > 0).slice(0, 30) : [];
const customRate = () => S.custom.reduce((a, c) => a + (isOn(c.id) ? c.amt : 0), 0);
const fmtAmt = n => (+n).toLocaleString(undefined, { maximumFractionDigits: 1 });
var tikUntil = 0; // FickFok: scrolling stimulates you (+30/sec on top of your other buffs, lasting 30s after you stop)
const tikRate = () => Date.now() < tikUntil ? 30 : 0;
const rate = () => (isOn('afk10') ? 10 : isOn('afk3') ? 3 : 1) * (isOn('magnet') ? 2 : 1) + customRate() + tikRate() + fxSum('afk');
// Limited Time Shirt: starts unavailable for 30s after you join, then for sale for 10s, then off again, and repeats (40s cycle)
const JOINED = Date.now(), LIM_OFF = 30000, LIM_ON = 10000;
function limitedPhase() { const p = (Date.now() - JOINED) % (LIM_OFF + LIM_ON); return p < LIM_OFF ? { on: false, secs: Math.ceil((LIM_OFF - p) / 1000) } : { on: true, secs: Math.ceil((LIM_OFF + LIM_ON - p) / 1000) }; }
function limitedLeft() { const l = limitedPhase(); return l.on ? l.secs : 0; }

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200);
}
function pay(n, raw) { // reward points for minigames
  n = Math.round(n * (!raw && isOn('lucky') ? 1.5 : 1) * (!raw && isOn('golden') ? 2 : 1) * (raw ? 1 : 1 + fxSum('win') / 100));
  if (n > 0) { S.points += n; save(); toast('+' + n + ' points'); }
  return n;
}
function economyTick() {
  const now = Date.now(), dt = (now - S.last) / 1000;
  if (dt > 0) S.points += rate() * Math.min(dt, OFFLINE_CAP);
  S.last = now;
}
// Welcome-back bonus for time spent away (tab closed)
(function offline() {
  const gap = (Date.now() - S.last) / 1000;
  if (gap > 15) {
    const earned = Math.floor(rate() * Math.min(gap, OFFLINE_CAP));
    const m = Math.floor(gap / 60);
    toast('Welcome back! You were away ' + (m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm') + ' and earned ' + earned + ' points.');
  }
  economyTick(); save();
})();
setInterval(() => { economyTick(); }, 1000);
// Gold Upgrade perk: while worn, every 30 seconds there is a 10% chance of +500 points
setInterval(() => { if ((rainbowOn() || (S.color === 'shimmer' && S.owned.col_shimmer)) && Math.random() < 0.1) { S.points += 500; save(); toast('Gold luck! +500 points'); } }, 30000);
setInterval(save, 3000);
addEventListener('beforeunload', () => { economyTick(); save(); });

/* ---------------- HUD ---------------- */
function renderHud() {
  $('#pts').textContent = fmtPts(S.points);
  $('#rate').textContent = '+' + rate().toFixed(1) + ' / sec while away or playing';
}
function renderBoosts() {
  const owned = ITEMS.filter(i => i.kind === 'boost' && S.owned[i.id]).concat(S.custom.filter(c => S.owned[c.id]).map(c => ({ id: c.id, name: 'Custom Buff', desc: '+' + fmtAmt(c.amt) + ' points per second' })));
  $('#boosts').innerHTML = owned.length ? owned.map(i =>
    `<div class="tog"><div>${i.name}<small>${i.desc}</small></div><button class="sw ${S.on[i.id] ? 'on' : ''}" data-tog="${i.id}">${S.on[i.id] ? 'ON' : 'OFF'}</button></div>`).join('')
    : '<div class="help">Buy boosts in the shop. Once owned you can switch them on and off at will, no stress.</div>';
}
$('#boosts').addEventListener('click', e => {
  const id = e.target.dataset.tog; if (!id) return;
  S.on[id] = !S.on[id]; save(); renderBoosts(); renderHud();
});
setInterval(renderHud, 250); renderHud(); renderBoosts();

/* ---------------- Inventory (3 slots, one item per slot) ---------------- */
const LOOT = [
  { id: 'pouch', name: 'Coin Pouch', icon: '\ud83d\udc5b', value: 40, w: 60 },       // chest loot (w = drop weight)
  { id: 'gem', name: 'Shiny Gem', icon: '\ud83d\udc8e', value: 100, w: 30 },
  { id: 'crown', name: 'Golden Crown', icon: '\ud83d\udc51', value: 250, w: 10 },
  { id: 'shell', name: 'Seashell', icon: '\ud83d\udc1a', value: 1 },                 // beach
  { id: 'rareshell', name: 'Rainbow Pearl Shell', icon: '\ud83e\udeaa', value: 500 },
];
const MAX_STACK = 1; // one item per slot (older saved stacks still cash in fine)
// gadgets (iDad, speaker...) live in your backpack: carry them to use them, or keep them in a chest
const GADGET = { idad: ['\uD83D\uDCF1', 'KeyI', 'iDad'], ps: ['\uD83C\uDFAE', 'KeyL', 'PlayStation Controller'], pong: ['\uD83E\uDD64', 'KeyU', 'Mini Cup Pong'], massage: ['\uD83D\uDC86', 'KeyJ', 'Massage Gun'], speaker: ['\uD83D\uDD0A', 'Music', 'Smart Speaker'], fan: ['\uD83C\uDF00', 'Digit7', 'Fan'], flashlight: ['\uD83D\uDD26', 'Digit5', 'Flashlight'], bubbles: ['\uD83E\uDEE7', 'Digit6', 'Bubble Wand'], hover: ['\uD83D\uDEF9', 'KeyN', 'Hoverboard'], drone: ['\uD83D\uDE81', 'KeyE', 'Drone'], solar: ['\u2600\uFE0F', null, 'Solar Panel'], mlauncher: ['\uD83D\uDE80', 'KeyU', 'Missile Launcher'] };
const gadgetName = id => GADGET[id][2];
const lootById = id => LOOT.find(l => l.id === id) || (petItemInfo(id) ? (x => ({ id, name: x[2], icon: x[1], value: 0 }))(petItemInfo(id)) : null) || (id === 'sledge' ? { id, name: 'Sledgehammer', icon: '\uD83D\uDD28', value: 0 } : null) || (id === 'petfood' ? { id, name: 'Pet Food', icon: '\uD83E\uDD6B', value: 0 } : null) || (typeof mallInfo === 'function' && mallInfo(id) ? (x => ({ id, name: x.name, icon: x.icon, value: 0 }))(mallInfo(id)) : null) || (typeof KID_ITEMS !== 'undefined' && KID_ITEMS.find(x => x[0] === id) ? (x => ({ id, name: x[1], icon: x[2], value: 0 }))(KID_ITEMS.find(x => x[0] === id)) : null) || (id === 'cpaper' ? { id, name: 'Colored Paper Set', icon: '\uD83D\uDFE6', value: 0 } : id === 'gpaper' ? { id, name: 'Gold Paper', icon: '\uD83D\uDFE8', value: 0 } : id === 'paper' ? { id, name: 'Stack of Paper', icon: '\uD83D\uDCC4', value: 0 } : id === 'crayons' ? { id, name: 'Crayon Set', icon: '\uD83D\uDD8D\uFE0F', value: 0 } : null) || (id === 'missile' ? { id, name: 'Nuke', icon: '\uD83D\uDCA3', value: 0 } : null) || (GADGET[id] ? { id, name: gadgetName(id), icon: GADGET[id][0], value: 0, gadget: true } : null);
function syncGadgets() { if (labBackup) return; for (const id in GADGET) S.owned[id] = S.inv.some(e => e && e.id === id); } // you can only use the gadgets you are carrying
const gadgetHeld = id => S.inv.some(e => e && e.id === id) || S.fl.some(f => f.st && f.st.some(e => e && e.id === id));
const BACKPACK_COST = 400, invSize = () => S.owned.backpack ? Math.max(10, S.inv.length) : 3; // you start with 3 slots; the Backpack (shop > Items) gives you 10
const invFree = () => { for (let i = 0; i < invSize(); i++) if (!S.inv[i]) return i; return -1; };
const canAdd = id => S.inv.some(e => e && e.id === id && e.n < MAX_STACK) || invFree() >= 0;
function renderInv() {
  syncGadgets(); if (window.__invOpen) invRender();
  $('#inv').innerHTML = (S.owned.backpack ? [] : S.inv.slice(0, invSize())).map((e, i) => { const l = e && lootById(e.id); return `<button class="slot" data-slot="${i}" title="${l ? (l.gadget ? l.name + (GADGET[l.id][1] ? ' - click to use' : ' (always on)') : l.name + ' x' + e.n + ' - click to cash in for ' + l.value * e.n + ' pts') : 'Empty slot'}">${l ? l.icon + (e.n > 1 ? '<span class="cnt">' + e.n + '</span>' : '') : '<span class="n">' + (i + 1) + '</span>'}</button>`; }).join('') + (S.owned.backpack ? '<button class="slot" data-bp="1" title="Open your backpack (Space)">\uD83C\uDF92</button>' : '') + (S.owned.phone ? '<button class="slot" data-phone="1" title="Phone: shop online (or press O)">\uD83D\uDCF1</button>' : '');
}
function useSlot(i) {
  const e = S.inv[i], l = e && lootById(e.id); if (!l) return;
  if (l.id === 'missile' || l.id === 'mlauncher') { missileUse(l.id); return; }
  if (petItemInfo(l.id)) { petItemUse(i); return; }
  if (l.id === 'sledge') { toast('Stand next to a building you built (house, Mall, Storage Depot, Pet Shop) and press Q to smash it'); return; }
  if (l.id === 'petfood') { feedUse(i); return; }
  if (typeof mallInfo === 'function' && mallInfo(l.id)) { mallUse(i); return; }
  if (typeof KID_ITEMS !== 'undefined' && KID_ITEMS.some(x => x[0] === l.id)) { kidItemUse(l.id); return; }
  if (l.id === 'paper' || l.id === 'cpaper' || l.id === 'gpaper' || l.id === 'crayons') { closeModal && closeModal(); drawOpen(); return; }
  if (l.gadget) { const k = GADGET[l.id][1]; if (!k) toast(l.name + ' works by itself while you carry it'); else if (k === 'Music') { if (musicAllowed()) MUSIC.toggle(); } else { const mm = modal; modal = null; try { window.dispatchEvent(new KeyboardEvent('keydown', { code: k })); } finally { modal = mm; } } return; }
  const total = l.value * e.n; S.inv[i] = null; S.points += total; save(); renderInv(); toast('Cashed in ' + (e.n > 1 ? e.n + ' x ' : '') + l.name + ': +' + total + ' points');
}
function addItem(id) { // false if the inventory has no room for it
  const e = S.inv.find(x => x && x.id === id && x.n < MAX_STACK);
  if (e) e.n++; else { const i = invFree(); if (i < 0) return false; S.inv[i] = { id, n: 1 }; }
  save(); renderInv(); return true;
}
function addLoot() { // random chest loot; returns the item added, or null if there is no room
  const pool = LOOT.filter(l => l.w && canAdd(l.id)); if (!pool.length) return null;
  let r = Math.random() * pool.reduce((t, l) => t + l.w, 0), pick = pool[0]; for (const l of pool) { if (r < l.w) { pick = l; break; } r -= l.w; }
  addItem(pick.id); return pick;
}
$('#inv').addEventListener('click', e => { if (e.target.closest('[data-bp]')) { if (!game && !modal && !mapOpen) invOpen(); return; } if (e.target.closest('[data-phone]')) { if (!game && !modal && !mapOpen) phoneOpen(); return; } const b = e.target.closest('[data-slot]'); if (b) useSlot(+b.dataset.slot); });
Object.keys(GADGET).forEach(id => { if (S.owned[id]) S.owned.backpack = true; });
Object.keys(GADGET).forEach(id => { if (S.owned[id] && !S.inv.some(e => e && e.id === id)) { let i = S.inv.indexOf(null); if (i < 0) { S.inv.push(null); i = S.inv.length - 1; } S.inv[i] = { id, n: 1 }; } }); // gadgets from older saves move into the backpack
renderInv();

/* ---------------- Shop / wardrobe modal ---------------- */
let modal = null, atShop = false;
function openModal(tab, shop) { modal = tab; atShop = !!shop; renderModal(); $('#modal').classList.add('open'); }
const limTagText = l => l.on ? 'LIMITED \u00B7 ' + l.secs + 's left!' : 'SOLD OUT \u00B7 back in ' + l.secs + 's';
setInterval(() => { // keeps the limited-time countdown live without redrawing the menu
  if (modal !== 'buy') return; const tag = $('#limTag'), b = document.querySelector('[data-buy="limited"]'); if (!tag || !b) return;
  const l = limitedPhase(); tag.textContent = limTagText(l); b.disabled = !l.on || S.points < item('limited').cost;
}, 250);
function closeModal() { modal = null; $('#modal').classList.remove('open'); if (typeof martHide === 'function') martHide(); }
function renderModal() {
  const box = $('#modal .box');
  let h = '<div class="tabs">';
  if (atShop) h += `<button data-tab="upgrades" class="${modal === 'upgrades' ? 'cur' : ''}">Upgrades</button><button data-tab="buy" class="${modal === 'buy' ? 'cur' : ''}">Clothing</button><button data-tab="items" class="${modal === 'items' ? 'cur' : ''}">Items</button><button data-tab="furn" class="${modal === 'furn' ? 'cur' : ''}">Furniture</button><button data-tab="sell" class="${modal === 'sell' ? 'cur' : ''}">Sell</button>`;
  if (modal === 'place') h += `<b style="font-size:18px">\uD83D\uDECB\uFE0F Place furniture</b><span class="sp"></span><button data-close="1">Close (Q)</button></div>`;
  else if (modal === 'house') h += `<b style="font-size:18px">\uD83C\uDFE0 Build a house?</b><span class="sp"></span><button data-close="1">Not now</button></div>`;
  else if (modal === 'dye') h += `<b style="font-size:18px">\u26F2 The Fountain</b><span class="sp"></span><button data-close="1">Close (Q)</button></div>`;
  else h += `<button data-tab="wardrobe" class="${modal === 'wardrobe' ? 'cur' : ''}">Wardrobe</button><button data-tab="colors" class="${modal === 'colors' ? 'cur' : ''}">Colors</button><span class="sp"></span><b style="color:var(--acc)">${fmtPts(S.points)} pts</b> <button data-close="1">Close (Q)</button></div>`;
  if (modal === 'buy' || modal === 'upgrades') {
    const kind = modal === 'upgrades' ? 'boost' : 'cos';
    const rows = ITEMS.filter(i => i.kind === kind && !S.owned[i.id] && !i.martOnly).map(i => {
      const gone = i.limited && !limitedLeft();
      let note = '';
      if (i.limited) { const l = limitedPhase(); note = ` <span class="tag" id="limTag">${limTagText(l)}</span>`; }
      return `<div class="row"><div class="nm">${i.name}${note}<small>${i.desc}</small></div><button data-buy="${i.id}" ${gone || S.points < i.cost ? 'disabled' : ''}>${i.cost} pts</button></div>`;
    });
    if (modal === 'upgrades') for (const c of S.custom) rows.push(`<div class="row"><div class="nm">Custom Buff<small>+${fmtAmt(c.amt)} points per second (secret buff)</small></div><button data-cbuy="${c.id}" ${S.owned[c.id] ? 'disabled' : ''}>${S.owned[c.id] ? 'Owned' : 'Get (free)'}</button><button data-cdel="${c.id}" title="Delete this custom buff" style="margin-left:6px">\u2212</button></div>`);
    if (modal === 'upgrades') for (const c of EXCL) if (!c[4] && !S.owned['col_' + c[1]]) rows.push(`<div class="row"><div class="nm">${c[0]} Upgrade<small>${c[3]}</small></div><button data-xbuy="${c[1]}" ${S.points < c[2] ? 'disabled' : ''}>${c[2].toLocaleString()} pts</button></div>`);
    h += rows.length ? rows.join('') : '<div class="empty">You own everything. Legend.</div>';
  } else if (modal === 'items') {
    h += '<div class="empty" style="padding-bottom:6px">Dyes are used up when you pour them. Stand next to the Plaza fountain and press Q to change the water color.</div>' + DYES.map(d => `<div class="row"><div class="nm"><span class="dyedot" style="background:${d[2]}"></span>${d[1]} Dye${S.dyes[d[0]] ? ' <span class="tag">you have ' + S.dyes[d[0]] + '</span>' : ''}<small>Turns the fountain water ${d[1].toLowerCase()}.</small></div><button data-dyebuy="${d[0]}" ${S.points < DYE_COST ? 'disabled' : ''}>${DYE_COST} pts</button></div>`).join('') + (S.owned.backpack ? '' : `<div class="row"><div class="nm">\uD83C\uDF92 Backpack<small>Carry 10 things instead of 3: gadgets like the iDad and speaker go in here.</small></div><button data-bpbuy="1" ${S.points < BACKPACK_COST ? 'disabled' : ''}>${BACKPACK_COST} pts</button></div>`) + (S.owned.phone ? '' : `<div class="row"><div class="nm">\uD83D\uDCF1 Phone<small>Online shopping! Press O anywhere to open the shop.</small></div><button data-phonebuy="1" ${S.points < PHONE_COST ? 'disabled' : ''}>${PHONE_COST.toLocaleString()} pts</button></div>`) + `<div class="row"><div class="nm">\uD83D\uDE80 Missile Launcher${S.owned.mlauncher ? ' <span class="tag">you have it</span>' : ''}<small>An item for your backpack. Buy a Nuke, press Q (with nothing else near) to load it, then press U to launch. Everyone in the area sees the big boom!</small></div><button data-mlbuy="1" ${S.owned.mlauncher || S.points < ML_COST || !canAdd('mlauncher') ? 'disabled' : ''}>${ML_COST.toLocaleString()} pts</button></div><div class="row"><div class="nm">\uD83D\uDCA3 Nuke${S.inv.some(e => e && e.id === 'missile') || S.mLoaded ? ' <span class="tag">you have ' + (S.inv.filter(e => e && e.id === 'missile').length + (S.mLoaded ? 1 : 0)) + '</span>' : ''}<small>An item for your backpack: one huge missile for the launcher. One use only. ${S.owned.mlauncher ? '' : 'Buy the Missile Launcher first.'}</small></div><button data-msbuy="1" ${!S.owned.mlauncher || S.points < MISSILE_COST || !canAdd('missile') ? 'disabled' : ''}>${MISSILE_COST.toLocaleString()} pts</button></div>` + `<div class="row"><div class="nm">\uD83D\uDCC4 Stack of Paper${S.sheets ? ' <span class="tag">' + S.sheets + ' sheets</span>' : ''}<small>30 sheets of paper for drawing. A backpack item. Each saved drawing uses one sheet. Buy more to add 30 more sheets.</small></div><button data-pabuy="1" ${S.points < PAPER_COST || (!hasInv('paper') && !canAdd('paper')) ? 'disabled' : ''}>${PAPER_COST} pts</button></div><div class="row"><div class="nm">\uD83D\uDD8D\uFE0F Crayon Set${hasInv('crayons') ? ' <span class="tag">you have it</span>' : ''}<small>12 crayon colors. A backpack item. Carry paper and crayons, then press 7 to draw!</small></div><button data-crbuy="1" ${hasInv('crayons') || S.points < CRAYON_COST || !canAdd('crayons') ? 'disabled' : ''}>${CRAYON_COST} pts</button></div><div class="row"><div class="nm">\uD83D\uDFE6 Colored Paper Set${COLOR_PAPERS.some(p => sheetsOf(p[0])) ? ' <span class="tag">' + COLOR_PAPERS.filter(p => sheetsOf(p[0])).map(p => p[1] + ' ' + sheetsOf(p[0])).join(', ') + '</span>' : ''}<small>Pick 3 colors (red, orange, yellow, green, blue, purple, violet or shiny gold) and get 10 sheets of each. Colored paper sells for more, and gold sells for double!</small><div>${COLOR_PAPERS.map(p => '<button data-cpsel="' + p[0] + '" title="' + p[1] + '" style="width:28px;height:28px;border-radius:50%;margin:3px;cursor:pointer;padding:0;background:' + p[2] + ';border:3px solid ' + (cpSel.includes(p[0]) ? '#fff' : '#0005') + '"></button>').join('')} <span style="font-size:12px">${cpSel.length}/3 picked</span></div></div><button data-cpbuy="1" ${cpSel.length !== 3 || S.points < CPAPER_COST || (!hasInv('cpaper') && !canAdd('cpaper')) ? 'disabled' : ''}>${CPAPER_COST} pts</button></div>` + kidRowsHtml() + `<div class="row"><div class="nm">\uD83E\uDE93 Axe${S.owned.axe ? ' <span class="tag">owned</span>' : ''}<small>Chop trees in any area (press Q beside a tree). Chopping is free. Chop 2 or more close together and you can build a house in the space.</small></div><button data-axebuy="1" ${S.owned.axe || S.points < AXE_COST ? 'disabled' : ''}>${S.owned.axe ? 'Owned' : AXE_COST + ' pts'}</button></div>` + `<div class="row"><div class="nm">\uD83C\uDF31 Sapling${S.saplings ? ' <span class="tag">you have ' + S.saplings + '</span>' : ''}<small>Regrows a chopped tree where it used to be (press Q at the stump). Trees never grow back on their own.</small></div><button data-sapbuy="1" ${S.points < SAPLING_COST ? 'disabled' : ''}>${SAPLING_COST} pts</button></div>` + WEAPONS.map(w => `<div class="row"><div class="nm">${w[2]} ${w[1]}${S.weapon === w[0] && S.owned['w_' + w[0]] ? ' <span class="tag">in hand</span>' : ''}<small>Press Space to swing. A monster dies after ${w[4]} hits.</small></div>${S.owned['w_' + w[0]] ? `<button data-weq="${w[0]}" ${S.weapon === w[0] ? 'disabled' : ''}>${S.weapon === w[0] ? 'Equipped' : 'Equip'}</button>` : `<button data-wbuy="${w[0]}" ${S.points < w[3] ? 'disabled' : ''}>${w[3]} pts</button>`}</div>`).join('') + `<div class="row"><div class="nm">\uD83D\uDCA3 Landmine${S.landmines ? ' <span class="tag">you have ' + S.landmines + '</span>' : ''}<small>Press M to bury one where you stand. Monsters that step on it blow up. Careful: if YOU step on it later, it blows you up too!</small></div><button data-minebuy="1" ${S.points < MINE_COST ? 'disabled' : ''}>${MINE_COST} pts</button></div>` + `<div class="row"><div class="nm">\uD83E\uDDF9 Cleaning Brush${S.owned.cleaner ? ' <span class="tag">' + (S.brushDirty ? 'dirty - wash it!' : 'owned') + '</span>' : ''}<small>Scrubs the dye out of the fountain, back to clear blue. It only works once, then it is dirty: wash it in the washing machine (house) to use it again.</small></div><button data-cleanbuy="1" ${S.owned.cleaner || S.points < CLEAN_COST ? 'disabled' : ''}>${S.owned.cleaner ? 'Owned' : CLEAN_COST + ' pts'}</button></div>`;
    h += '<div class="empty" style="padding:12px 0 6px"><b style="color:var(--acc)">Sleeping</b> \u2014 press B anywhere to climb into your sleeping bag (needs a stuffed animal)</div>' + SLEEP.map(x => {
      const own = !!S.owned[x[0]], sel = S.plush === x[0];
      const btn = own ? (x[2] ? `<button data-plush="${x[0]}" ${sel ? 'disabled' : ''}>${sel ? 'Cuddling' : 'Cuddle this'}</button>` : '<button disabled>Owned</button>') : `<button data-sbuy="${x[0]}" ${S.points < x[3] ? 'disabled' : ''}>${x[3]} pts</button>`;
      return `<div class="row"><div class="nm">${x[2] ? x[2] + ' ' : '\uD83D\uDECF\uFE0F '}${x[1]}${own ? ' <span class="tag">owned</span>' : ''}<small>${x[4]}</small></div>${btn}</div>`;
    }).join('');
  } else if (modal === 'place') {
    const mine = S.fl.map((o, k) => [o, k]);
    h += '<div class="empty" style="padding-bottom:6px">Pick a piece, then place it anywhere you want in the house. Put it where there is room. If it overlaps something you get a big red cross.</div>' + (mine.length ? mine.map(([o, k]) => { const f = FURN.find(z => z[0] === o.id), pp = o.pos; return `<div class="row"><div class="nm">${f[2]} ${f[1]}<small>${pp ? 'Placed ' + (pp[2] === 'house2' ? 'upstairs' : 'downstairs') : 'In storage'}</small></div><span><button data-fplace="${k}">${pp ? 'Move' : 'Place'}</button>${pp ? ` <button data-fstore="${k}">Put away</button>` : ''}</span></div>`; }).join('') : '<div class="empty">You have no furniture yet. Buy some in the shop (Furniture tab).</div>');
  } else if (modal === 'house') {
    h += `<div class="empty" style="padding:8px 0 12px">You cleared some space. What would you like to build here?<br>If you say not now, it asks again next time you come back to this spot.</div>${houseOffer && !S.house ? `<div class="row"><div class="nm">\uD83C\uDFE0 Cozy House<small>Two floors. Buy furniture in the shop's Furniture tab to fill it.</small></div><button data-housebuild="1" ${S.points < HOUSE_COST ? 'disabled' : ''}>Build it (${HOUSE_COST} pts)</button></div>` : ''}${petshopOffer && S.owned.blueprint && !S.petshop ? `<div class="row"><div class="nm">\uD83D\uDC3E Pet Shop<small>Uses your Construction Blueprint. Buy an emoji pet and give it a name; it follows you!</small></div><button data-petbuild="1" ${S.points < PETSHOP_COST ? 'disabled' : ''}>Build it (${PETSHOP_COST} pts)</button></div>` : ''}${depotOffer && S.owned.blueprint && !S.depot ? `<div class="row"><div class="nm">\uD83D\uDCE6 Storage Depot<small>Uses your Construction Blueprint. Rent a small (50 slots) or large (150 slots) storage container inside.</small></div><button data-depotbuild="1" ${S.points < DEPOT_COST ? 'disabled' : ''}>Build it (${DEPOT_COST} pts)</button></div>` : ''}${mallOffer && S.owned.blueprint && !S.mall ? `<div class="row"><div class="nm">\uD83C\uDFEC Shopping Mall<small>Uses your Construction Blueprint. 12 stores with millions of different things to buy!</small></div><button data-mallbuild="1" ${S.points < MALL_COST ? 'disabled' : ''}>Build it (${MALL_COST} pts)</button></div>` : ''}`;
  } else if (modal === 'furn') {
    h += `<div class="empty" style="padding-bottom:6px">${S.house ? 'Your house starts empty. Buy furniture here (as many as you like), then press X inside your house to place it anywhere you want.' : 'Build a house first (buy the Axe in the Items tab, chop a few trees together and say yes to building). Furniture you buy now will be waiting. Press X inside the house to place it.'}</div>` + FURN.map(f => `<div class="row"><div class="nm">${f[2]} ${f[1]}${furnCount(f[0]) ? ' <span class="tag">you have ' + furnCount(f[0]) + '</span>' : ''}<small>${f[4]}</small></div><button data-fbuy="${f[0]}" ${S.points < f[3] ? 'disabled' : ''}>${f[3]} pts</button></div>`).join('');
  } else if (modal === 'dye') {
    const mine = DYES.concat([RAINBOW]).filter(d => S.dyes[d[0]] > 0);
    h += '<div class="empty" style="padding-bottom:6px">Pour a dye into the fountain to change its water color. Dyes come from the shop\u2019s Items tab.</div>' + (mine.length ? mine.map(d => `<div class="row"><div class="nm"><span class="dyedot" style="background:${d[2]}"></span>${d[1]} Dye <span class="tag">x${S.dyes[d[0]]}</span></div><button data-dyeuse="${d[0]}">Pour</button></div>`).join('') : '<div class="empty">You have no dyes yet. Buy some in the shop (Items tab).</div>') + (S.fountain ? `<div class="row"><div class="nm">\uD83E\uDDF9 Clean the water<small>Back to normal blue. Needs the Cleaning Brush${S.owned.cleaner ? (S.brushDirty ? ' (yours is dirty! It will smear its old color. Wash it in the washing machine first)' : ' (you have it; it gets dirty after one use)') : ' (buy it in the Items tab)'}.</small></div><button data-dyeclear="1" ${S.owned.cleaner ? '' : 'disabled'}>${S.owned.cleaner && S.brushDirty ? 'Use dirty brush' : 'Clean'}</button></div>` : '');
  } else if (modal === 'sell') {
    const rows = ITEMS.filter(i => S.owned[i.id]).map(i => `<div class="row"><div class="nm">${i.name}<small>${i.desc}</small></div><button data-sell="${i.id}">Sell ${Math.floor(i.cost / 2)}</button></div>`);
    h += rows.length ? rows.join('') : '<div class="empty">Nothing to sell yet.</div>';
  } else if (modal === 'colors') {
    const xs = EXCL.filter(c => !c[4] || S.owned['col_' + c[1]]).map(c => { const own = !!S.owned['col_' + c[1]], cur = S.color === c[1], bg = c[1] === 'rainbow' ? 'linear-gradient(90deg,#f33,#fc3,#3d6,#3bf,#93f)' : c[1] === 'shimmer' ? 'linear-gradient(135deg,#a67c00,#ffe27a,#a67c00)' : c[1]; return `<button class="sw-x ${cur ? 'cur' : ''} ${own ? '' : 'lock'}" data-xcol="${c[1]}" title="${c[3]}" style="background:${bg}"><b>${c[0]}</b><small>${own ? (cur ? 'Equipped' : 'Owned') : '\uD83D\uDD12 In the Shop'}</small></button>`; }).join('');
    h += '<div class="empty" style="padding-bottom:6px">Pick a color for your blob. The basic colors are free!</div><div class="swatches">' + COLORS.map(c => { const cur = (S.color || COLORS[0][1]) === c[1]; return `<button class="sw-c ${cur ? 'cur' : ''}" data-color="${c[1] === COLORS[0][1] ? '' : c[1]}" style="background:${c[1]}" title="${c[0]}"></button>`; }).join('') + '</div><div class="empty" style="padding:10px 0 6px"><b style="color:var(--acc)">Exclusive colors</b> \u2014 buy them as upgrades in the Shop, yours forever</div><div class="swatches">' + xs + '</div>';
  } else {
    const cos = ITEMS.filter(i => i.kind === 'cos' && S.owned[i.id]);
    h += cos.length ? cos.map(i => {
      const eq = S.eq[i.slot] === i.id;
      const dirty = !!S.dirty[i.id];
      return `<div class="row"><div class="nm">${i.name}${dirty ? ' <span class="tag">dirty</span>' : ''}<small>${dirty ? 'Dirty (shows up brown). Wash it in the washing machine' : i.slot + ((S.cleanDays[i.id] || 1) > 1 ? ' \u00B7 clean for ' + S.cleanDays[i.id] + ' days' : '')}</small></div><button data-eq="${i.id}">${eq ? 'Unequip' : 'Equip'}</button></div>`;
    }).join('') : '<div class="empty">No cosmetics yet. Visit the shop!</div>';
  }
  box.innerHTML = h;
}
$('#modal').addEventListener('click', e => {
  const d = e.target.dataset;
  if (e.target.id === 'modal' || d.close) return closeModal();
  if (d.tab) { modal = d.tab; }
  if ('color' in d) { S.color = d.color || null; }
  if (d.xcol) { const e = EXCL.find(x => x[1] === d.xcol); if (e) { if (S.owned['col_' + e[1]]) S.color = e[1]; else toast('Buy the ' + e[0] + ' Upgrade in the Shop first'); } }
  if (d.sbuy) { const x = SLEEP.find(z => z[0] === d.sbuy); if (x && !S.owned[x[0]] && S.points >= x[3]) { S.points -= x[3]; S.owned[x[0]] = true; if (x[2] && !S.plush) S.plush = x[0]; toast('Bought ' + x[1]); } }
  if (d.plush && S.owned[d.plush]) { S.plush = d.plush; toast('Cuddling the ' + SLEEP.find(z => z[0] === d.plush)[1].replace('Stuffed ', '').toLowerCase() + ' tonight'); }
  if (d.dyebuy) { const dy = DYES.find(x => x[0] === d.dyebuy); if (dy && S.points >= DYE_COST) { S.points -= DYE_COST; S.dyes[dy[0]] = (S.dyes[dy[0]] || 0) + 1; toast('Bought ' + dy[1] + ' Dye'); } }
  if (d.dyeuse) { const dy = DYES.concat([RAINBOW]).find(x => x[0] === d.dyeuse); if (dy && S.dyes[dy[0]] > 0) { S.dyes[dy[0]]--;
    if (dy[0] === 'rainbow') { S.fountain = 'rainbow'; S.fountainN = 1; toast('The fountain water turned rainbow!'); }
    else if (S.fountain && S.fountain !== 'rainbow') { const n = Math.max(1, S.fountainN || 1); S.fountain = mixHex(S.fountain, dy[2], 1 / (n + 1)); S.fountainN = Math.min(50, n + 1); toast('The colors mixed! The water looks like ' + nearDyeName(S.fountain).toLowerCase() + ' now'); }
    else { S.fountain = dy[2]; S.fountainN = 1; toast('The fountain water turned ' + dy[1].toLowerCase() + '!'); } } }
  if (d.bpbuy && !S.owned.backpack && S.points >= BACKPACK_COST) { S.points -= BACKPACK_COST; S.owned.backpack = true; renderInv(); toast('Bought the Backpack! You can carry 10 things now'); }
  if (d.phonebuy && !S.owned.phone && S.points >= PHONE_COST) { S.points -= PHONE_COST; S.owned.phone = true; renderInv(); toast('Bought the Phone! Tap it by your items (or press O) to shop online'); }
  if (d.mlbuy && !S.owned.mlauncher && S.points >= ML_COST) { if (!canAdd('mlauncher')) toast('Your inventory is full! Make room first'); else { S.points -= ML_COST; addItem('mlauncher'); S.owned.mlauncher = true; toast('Bought the Missile Launcher! It is in your inventory. Now buy a Nuke'); } }
  if (d.msbuy && S.owned.mlauncher && S.points >= MISSILE_COST) { if (!canAdd('missile')) toast('Your inventory is full! Make room first'); else { S.points -= MISSILE_COST; addItem('missile'); toast('Bought a Nuke! It is in your inventory. Press Q to load it, then U to launch'); } }
  if (d.pabuy && S.points >= PAPER_COST && (hasInv('paper') || canAdd('paper'))) { S.points -= PAPER_COST; if (!hasInv('paper')) addItem('paper'); S.sheets += SHEETS; toast('Bought a stack of paper: ' + S.sheets + ' sheets'); }
  if (d.cpsel) { cpSel = cpSel.includes(d.cpsel) ? cpSel.filter(x => x !== d.cpsel) : cpSel.concat(d.cpsel).slice(-3); }
  if (d.cpbuy && cpSel.length === 3 && S.points >= CPAPER_COST && (hasInv('cpaper') || canAdd('cpaper'))) { S.points -= CPAPER_COST; if (!hasInv('cpaper')) addItem('cpaper'); cpSel.forEach(k => { S.cpap[k] = (+S.cpap[k] || 0) + 10; }); toast('Bought colored paper: 10 sheets of each of your 3 colors!'); cpSel = []; }
  if (d.gpbuy && S.points >= GPAPER_COST && (hasInv('gpaper') || canAdd('gpaper'))) { S.points -= GPAPER_COST; if (!hasInv('gpaper')) addItem('gpaper'); S.cpap.gold = (+S.cpap.gold || 0) + 10; toast('Bought 10 sheets of gold paper!'); }
  if (d.bluebuy && !S.owned.blueprint && S.points >= BLUEPRINT_COST) { S.points -= BLUEPRINT_COST; S.owned.blueprint = true; toast('Bought the Construction Blueprint! Chop the two bottom-right trees to build a Mall'); }
  if (d.slbuy && S.points >= SLEDGE_COST && canAdd('sledge')) { S.points -= SLEDGE_COST; addItem('sledge'); toast('Bought the Sledgehammer! Use Q next to a building you built'); }
  if (d.pfbuy && S.points >= PETFOOD_COST && canAdd('petfood')) { S.points -= PETFOOD_COST; addItem('petfood'); toast('Bought Pet Food! Use it to feed your pets'); }
  if (d.kbuy) { const t = kidItemInfo(d.kbuy); if (t && S.points >= t[3] && canAdd(t[0])) { S.points -= t[3]; addItem(t[0]); toast('Bought ' + t[1] + '! It is in your backpack'); } else if (t && !canAdd(t[0])) toast('Your inventory is full! Make room first'); }
  if (d.crbuy && !hasInv('crayons') && S.points >= CRAYON_COST && canAdd('crayons')) { S.points -= CRAYON_COST; addItem('crayons'); toast('Bought a crayon set! With paper too, press 7 to draw'); }
  if (d.axebuy && !S.owned.axe && S.points >= AXE_COST) { S.points -= AXE_COST; S.owned.axe = true; toast('Bought the Axe! Chop trees (press Q next to one)'); }
  if (d.wbuy) { const w = WEAPONS.find(x => x[0] === d.wbuy); if (w && !S.owned['w_' + w[0]] && S.points >= w[3]) { S.points -= w[3]; S.owned['w_' + w[0]] = true; S.weapon = w[0]; toast('Bought the ' + w[1] + '! Press Space to swing'); } }
  if (d.weq && S.owned['w_' + d.weq]) { S.weapon = d.weq; toast('Equipped'); }
  if (d.minebuy && S.points >= MINE_COST) { S.points -= MINE_COST; S.landmines++; toast('Bought a Landmine. Press M to bury it'); }
  if (d.sapbuy && S.points >= SAPLING_COST) { S.points -= SAPLING_COST; S.saplings++; toast('Bought a Sapling'); }
  if (d.fbuy) { const f = FURN.find(x => x[0] === d.fbuy); if (f && S.fl.length < 200 && S.points >= f[3]) { S.points -= f[3]; S.fl.push({ id: f[0], pos: null }); toast('Bought ' + f[1] + (S.house ? '. Press X in your house to place it' : ' (build a house to place it)')); } }
  if (d.fplace != null && S.fl[+d.fplace] && (scene === 'house' || scene === 'house2')) { closeModal(); startPlacing(+d.fplace); return; }
  if (d.fstore != null && S.fl[+d.fstore]) { S.fl[+d.fstore].pos = null; toast('Put away'); }
  if (d.petbuild) { const st = petshopOffer; if (!S.petshop && S.owned.blueprint && st && st.s === scene && S.points >= PETSHOP_COST) { S.points -= PETSHOP_COST; S.petshop = { s: st.s, x: st.x, y: st.y }; toast('Your Pet Shop is built! Walk to the doors and press Q'); } save(); renderBoosts(); return closeModal(); }
  if (d.depotbuild) { const st = depotOffer; if (!S.depot && S.owned.blueprint && st && st.s === scene && S.points >= DEPOT_COST) { S.points -= DEPOT_COST; S.depot = { s: st.s, x: st.x, y: st.y }; toast('Your Storage Depot is built! Walk to the doors and press Q'); } save(); renderBoosts(); return closeModal(); }
  if (d.mallbuild) { const st = mallOffer; if (!S.mall && S.owned.blueprint && st && st.s === scene && S.points >= MALL_COST) { S.points -= MALL_COST; S.mall = { s: st.s, x: st.x, y: st.y }; toast('Your MALL is built! Walk to the doors and press Q'); } save(); renderBoosts(); return closeModal(); }
  if (d.housebuild) { const st = houseOffer; if (!S.house && st && st.s === scene && S.points >= HOUSE_COST) { S.points -= HOUSE_COST; S.house = { s: st.s, x: st.x, y: st.y }; const T = TREES[st.s]; T.list.forEach((t, i) => { if (hit2(houseRect(S.house), T.trunk(t))) cutOf(st.s)[i] = true; }); toast('Your house is built! Walk to the door and press Q'); } save(); renderBoosts(); return closeModal(); }
  if (d.cleanbuy && !S.owned.cleaner && S.points >= CLEAN_COST) { S.points -= CLEAN_COST; S.owned.cleaner = true; S.brushDirty = false; toast('Bought the Cleaning Brush'); }
  if (d.dyeclear) {
    if (S.owned.cleaner && S.fountain) {
      if (!S.brushDirty) { S.brushColor = S.fountain; S.fountain = null; S.fountainN = 0; S.brushDirty = true; toast('The water is clean! But the brush is dirty now. Wash it in the washing machine'); }
      else if (S.brushColor && S.brushColor !== S.fountain) { S.fountain = S.brushColor; S.fountainN = 1; toast('Oops! The dirty brush smeared its old color into the water'); }
      else toast('The brush is still dirty. Wash it in the washing machine');
    } else if (S.fountain) toast('You need the Cleaning Brush (shop > Items)');
  }
  if (d.xbuy) { const e = EXCL.find(x => x[1] === d.xbuy); if (e && !S.owned['col_' + e[1]] && S.points >= e[2]) { S.points -= e[2]; S.owned['col_' + e[1]] = true; S.color = e[1]; toast('Bought ' + e[0] + ' Upgrade \u2014 equipped! Switch colors in Wardrobe > Colors'); } }
  if (d.buy) { const i = item(d.buy); if (i.limited && !limitedLeft()) toast('The Limited Time Shirt is sold out right now'); else if (S.points >= i.cost && !S.owned[i.id]) { S.points -= i.cost; S.owned[i.id] = true; if (i.kind === 'boost') S.on[i.id] = true; toast('Bought ' + i.name); } }
  if (d.cbuy && S.custom.some(c => c.id === d.cbuy) && !S.owned[d.cbuy]) { S.owned[d.cbuy] = true; S.on[d.cbuy] = true; toast('Got the custom buff!'); }
  if (d.cdel) { S.custom = S.custom.filter(c => c.id !== d.cdel); delete S.owned[d.cdel]; delete S.on[d.cdel]; toast('Custom buff deleted'); }
  if (d.sell) { const i = item(d.sell); delete S.owned[i.id]; delete S.on[i.id]; if (i.slot && S.eq[i.slot] === i.id) S.eq[i.slot] = null; S.points += Math.floor(i.cost / 2); toast('Sold ' + i.name); }
  if (d.eq) { const i = item(d.eq); S.eq[i.slot] = S.eq[i.slot] === i.id ? null : i.id; }
  save(); renderBoosts(); renderModal();
});
$('#wardrobeBtn').addEventListener('click', () => { if (!game) { setPause(false); openModal('wardrobe', false); } });

/* ---------------- Input ---------------- */
let drive = null, idad = null, fanOn = false;
let keys = {}, tap = {}; // tap: keys pressed since the last frame, so very quick taps still count
const m = { x: W / 2, y: H / 2, down: false };
let paused = false;
const setPause = on => { paused = !!on; $('#pause').classList.toggle('open', paused); if (paused) { refreshBotList(); renderSaves(); renderLobby(); renderShare(); } if (paused) { keys = {}; joy.on = false; joy.x = joy.y = 0; } else cv.focus(); };
const typing = e => e.target && e.target.tagName === 'INPUT';
addEventListener('keydown', e => {
  if (e.code === 'KeyT' && modal === 'invwin' && !e.repeat) { e.preventDefault(); if (invHover >= 0 && S.inv[invHover]) { useSlot(invHover); invRender(); } else toast('Point at a backpack item and press T'); return; }
  if (drive && e.code === 'Escape') { exitDrive(); return; }
  const gOk = !e.repeat && !typing(e) && !game && !modal && !paused && !flight && !P.dead;
  if (e.code === 'KeyL' && gOk) { idadToggle('ps'); return; }
  if (e.code === 'KeyU' && gOk) { idadToggle('pong'); return; }
  if (e.code === 'KeyJ' && gOk) { if (!S.owned.massage) toast('Buy the Massage Gun at Mexicamart'); else if (Date.now() < gCd.massage) toast('Give your muscles a minute...'); else { gCd.massage = Date.now() + 5000; if (S.sick) { S.sick = false; S.sickClock = 0; save(); toast('Bzzzz... ahh! The massage gun cured your sickness'); } else toast('Bzzzz... ahh, so relaxing'); } return; }
  if (e.code === 'KeyV' && gOk) { if (purpleOn()) flyOpen(); return; }
  if (e.code === 'Digit5' && gOk) { if (!S.owned.flashlight) toast('Buy the Flashlight at Mexicamart'); else { flashOn = !flashOn; toast(flashOn ? 'Flashlight on: nights are much brighter' : 'Flashlight off'); } return; }
  if (e.code === 'Digit6' && gOk) { if (!S.owned.bubbles) toast('Buy the Bubble Wand at Mexicamart'); else { bubOn = !bubOn; toast(bubOn ? 'Bubbles! +1 point every second' : 'Bubble wand away'); } return; }
  if (e.code === 'KeyN' && gOk) { if (!S.owned.hover) toast('Buy the Hoverboard at Mexicamart'); else { hoverOn = !hoverOn; toast(hoverOn ? 'Hoverboard on: you glide 60% faster' : 'Hoverboard off'); } return; }
  if (e.code === 'KeyY' && gOk && !game && !modal && !paused && typeof nearAnimal === 'function' && nearAnimal()) { petAnimal(nearAnimal()); return; }
  if (e.code === 'KeyE' && gOk && !game && !modal && !paused && typeof nearMyPet === 'function' && nearMyPet()) { patMyPet(nearMyPet()); return; }
  if (e.code === 'KeyE' && gOk) { if (!S.owned.drone) toast('Buy the Drone at Mexicamart'); else { droneOn = !droneOn; toast(droneOn ? 'Drone launched! +3 points every second' : 'Drone landed'); } return; }
  if (e.code === 'Digit7' && gOk && (PAPER_ITEMS.some(hasInv) || hasInv('crayons'))) { drawOpen(); return; }
  if (e.code === 'Digit7' && gOk) { if (!S.owned.fan) toast('Buy the Fan at Mexicamart'); else { fanOn = !fanOn; toast(fanOn ? 'Fan on! Better sleep, and it takes 5 hits to knock you down' : 'Fan off'); fanHits = 0; } return; }
  if (e.code === 'KeyI' && !e.repeat && !typing(e) && !game && !modal && !paused && !flight) { idadToggle(); return; }
  if (e.code === 'KeyH' && !e.repeat && !typing(e) && !game && !modal && !paused && !flight && !drive) { const cr = carNear(); if (cr) { startDrive(cr); return; } }
  if (flight) { if (e.code === 'Escape') finishFlight(); return; }
  if (talkNpc && e.code === 'Escape') { closeTalk(); return; }
  if (P.dead && downT <= 0 && !deathFx && e.code === 'KeyG' && !e.repeat && !typing(e)) { P.dead = false; deadT = 0; invuln = 5; toast('You get back up'); return; }
  if (e.code === 'KeyK' && !e.repeat && matchMedia('(pointer:coarse)').matches) secretTapK();
  if (e.code === 'Escape' || (e.code === 'Enter' && typing(e))) { const ae = document.activeElement; if (ae && ae.id === 'nameIn') ae.blur(); }
  if (peek) { if (e.code === 'KeyR' && superVision()) { svCycle(); return; } if (e.code === 'Escape' || e.code === 'KeyP' || e.code === peek.code) closePeek(); else if (PEEK[e.code] && superVision()) openPeek(e.code); return; }
  if (tpOpen) { if (['Escape', 'KeyK', 'KeyP'].includes(e.code)) closeTeleport(); else if (!typing(e)) { keys[e.code] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); } return; }
  if (bsOpen && (e.code === 'Escape' || e.code === 'KeyP')) { closeBotScreen(); return; }
  if (paused && e.code === 'Escape') { if (typing(e)) { document.activeElement.blur(); return; } setPause(false); return; }
  if (e.code === 'Escape') { if (rps && rps.phase !== 'declined') rpsClose(); else if (placing) cancelPlace(); else if (mapOpen) mapOpen = false; else if (modal) closeModal(); else if (game) { leaveGame(); save(); } return; }
  if (typing(e)) return;
  if (e.code === 'Digit4' && !e.repeat && scene === 'lab' && !modal && !paused) { leaveLab(); return; }
  if ((e.code === 'Backslash' || (e.code === 'Slash' && scene === 'lab')) && !e.repeat) { e.preventDefault(); cmdToggle(); return; }
  if (e.code === 'Digit8' && !e.repeat) { rpsStart(); return; }
  if (/^(Digit|Numpad)[09]$/.test(e.code) && !e.repeat) { if (musicAllowed()) { if (e.code.endsWith('9')) MUSIC.toggle(); else MUSIC.next(); } else if (S.owned.musicbox) toast('Wear the Music Box Hat to play music (Wardrobe)'); return; }
  if (paused && !e.repeat && e.code === 'KeyP') { setPause(false); return; }
  if (paused && !e.repeat) secretKey(e.code);
  if (e.code === 'KeyP' && !e.repeat && !game && !modal && !mapOpen) { setPause(true); return; }
  if (paused) return;
  if (e.code === 'KeyR' && placing) { if (!e.repeat) { placing.rot = (placing.rot + 1) & 3; } return; }
  if (e.code === 'KeyR' && !e.repeat && !game && !modal && !mapOpen && superVision()) { svCycle(); return; }
  if (PEEK[e.code] && !e.repeat && !game && !modal && !mapOpen) { if (superVision()) openPeek(e.code); else if (S.owned['col_#00b3ff']) toast('Wear the Electric Blue color for super vision (Wardrobe > Colors)'); return; }
  if (e.code === 'Tab' && !e.repeat && !typing(e) && !game && !modal && !mapOpen && !paused && !P.dead && !placing) { e.preventDefault(); invOpen(); return; }
  if (e.code === 'Space' && !game && !modal && !mapOpen && !P.dead && !placing) { if (S.owned.backpack && !typing(e) && !paused) { e.preventDefault(); if (!e.repeat) invOpen(); return; } swing(); return; }
  if (e.code === 'KeyC' && !e.repeat && !game && !modal && !mapOpen && !P.dead && !placing && !typing(e) && !paused) { swing(); return; }
  if (e.code === 'KeyM' && !e.repeat && !game && !modal && !mapOpen && !P.dead && knockNear()) return;
  if (e.code === 'KeyM' && !e.repeat && !game && !modal && !mapOpen && !P.dead) { if (!MON_SCENES.includes(scene)) toast('Landmines can only be buried outside'); else if (S.landmines > 0) { S.landmines--; planted.push({ x: P.x, y: P.y + 10, s: scene, t: 0 }); save(); toast('Landmine buried! (' + S.landmines + ' left)'); } else toast('You have no landmines. Buy some in the shop (Items)'); return; }
  if (e.code === 'KeyO' && !e.repeat && !game && !modal && !mapOpen) { if (S.owned.phone) phoneOpen(); else toast('Buy the Phone in the shop (Items) to shop online'); return; }
  if (e.code === 'KeyB' && !e.repeat && !game && !modal && !mapOpen) { toggleSleep(); return; }
  if (e.code === 'KeyX' && !e.repeat && !game && !modal && !mapOpen) { if (placing) cancelPlace(); else if (visiting) toast('Only the owner can move the furniture'); else if (scene === 'house' || scene === 'house2') openModal('place', false); else toast('Press X inside your house to place furniture'); return; }
  if (e.code === 'Backquote' && !e.repeat && !game && !modal && !mapOpen) { if (superVision()) svOpen(); else toast('Wear the Electric Blue color for super vision (Wardrobe > Colors)'); return; }
  if (e.code === 'KeyK' && !e.repeat && !game && !modal && !mapOpen) { if (tpAllowed()) openTeleport(); else if (S.owned['col_#ff2bd6']) toast('Wear the Neon Pink color to teleport (Wardrobe > Colors)'); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  tap[e.code] = true;
  if (e.repeat) { keys[e.code] = true; return; }
  if (e.code === 'KeyZ' && mapOpen) { mapOpen = false; return; }
  if (!game && !modal && !mapOpen && /^(Digit|Numpad)[1-3]$/.test(e.code)) useSlot(+e.code.slice(-1) - 1);
  if (e.code === 'KeyF' && !game && !modal) { if (scene === 'jail') { toast('You are in jail! No map for you.'); return; } mapOpen = !mapOpen; return; }
  keys[e.code] = true;
  if (e.code === 'KeyQ') {
    if (mapOpen) mapOpen = false;
    else if (modal) closeModal();
    else if (game) game.q && game.q();
    else if (placing) tryPlace();
    else if (!missileLoadQ()) interact();
  }
  if (game && game.key) game.key(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { keys = {}; m.down = false; });
const k = (...codes) => codes.some(c => keys[c] || tap[c]);
function setMouse(e) { const r = cv.getBoundingClientRect(); m.x = (e.clientX - r.left) * W / r.width; m.y = (e.clientY - r.top) * H / r.height; }
cv.tabIndex = 0; cv.style.outline = 'none'; cv.focus();
cv.addEventListener('mousemove', setMouse);
function mapClick() {
  if (scene === 'jail') return;
  if (!(purpleOn() || tpAllowed())) return; // only the travel colors (Royal Purple, Neon Pink, Rainbow, Triceps) can jump from the map
  for (const key in MAP) { const n = MAP[key]; if (S.seen[key] && Math.hypot(m.x - n.x, m.y - n.y) < 46) { mapOpen = false; if (key === 'lab') { if (scene !== 'lab') enterLab(); return; } if (scene === 'lab') leaveLab(); if (key === 'neighborhood') { if (!isNH(scene) && scene !== 'park' && scene !== 'parking' && scene !== 'casino') startFlight('neighborhood'); return; } if (key !== scene) goto(key, n.sx, n.sy); return; } }
}
cv.addEventListener('mousedown', e => { cv.focus(); setMouse(e); if (placing) return tryPlace(); if (mapOpen) return mapClick();
  if (!game && !modal) { const a = arrowAt(); if (a) return a.act(); }
  if (!game && !modal && !paused && !P.dead && triOn()) { const w = SC[scene].ww; const o = nearest({ x: m.x + (w ? camX : 0), y: m.y + (w ? camY : 0) }); if (o) { interact(o); return; } }
  if (!game && !modal && !paused && !P.dead && !placing && S.weapon && S.owned['w_' + S.weapon] && canSwing(scene)) swing();
  m.down = true; if (game && game.down) game.down(); });
addEventListener('mouseup', () => { m.down = false; });

/* ---- Touch (phones/tablets): drag on the game to walk, tap arrows/buttons. Up/down is inverted by default:
   drag your finger DOWN to walk UP, and UP to walk DOWN (can be switched off in Controls). ---- */
const joy = { on: false, x: 0, y: 0 }; let tstart = null;
const invY = () => localStorage.getItem('idleExplorers.invY') !== '0';
cv.addEventListener('touchstart', e => {
  e.preventDefault(); cv.focus(); const t = e.changedTouches[0]; setMouse(t);
  tstart = { x: t.clientX, y: t.clientY, t: performance.now(), moved: false };
  if (game) { m.down = true; if (game.down) game.down(); }
}, { passive: false });
cv.addEventListener('touchmove', e => {
  e.preventDefault(); const t = e.changedTouches[0]; setMouse(t); if (!tstart || game) return;
  const dx = t.clientX - tstart.x, dy = t.clientY - tstart.y, d = Math.hypot(dx, dy);
  if (d > 14) { tstart.moved = true; joy.on = true; joy.x = dx / d; joy.y = (invY() ? -1 : 1) * dy / d; }
  else { joy.on = false; joy.x = joy.y = 0; }
}, { passive: false });
const touchEnd = e => {
  e.preventDefault(); const was = tstart; tstart = null; joy.on = false; joy.x = joy.y = 0;
  if (game) { m.down = false; return; }
  if (was && !was.moved && performance.now() - was.t < 450) { // a tap: press arrows and map nodes
    if (placing) return tryPlace();
    if (mapOpen) return mapClick();
    if (!modal) { const a = arrowAt(); if (a) a.act(); }
  }
};
cv.addEventListener('touchend', touchEnd, { passive: false });
cv.addEventListener('touchcancel', touchEnd, { passive: false });
$('#pauseBtn').addEventListener('click', () => setPause(true));
$('#pauseCorner').addEventListener('click', () => { if (!game && !modal && !mapOpen) setPause(true); cv.focus(); });
$('#resumeBtn').addEventListener('click', () => setPause(false));
$('#pause').addEventListener('mousedown', e => { if (e.target.id === 'pause') setPause(false); });
$('#quitBtn').addEventListener('click', () => { leaveGame(); save(); cv.focus(); });
/* ---- On-screen keyboard: press-and-hold works like the real keys ---- */
(function () {
  const wrap = $('#cwrap'), box = $('#vkb'), btn = $('#kbToggle'), held = new Set();
  const key = (code, label, cls, tip) => `<button class="vk ${cls || ''}" data-k="${code}" title="${tip || label}">${label}${tip ? '<small>' + tip + '</small>' : ''}</button>`;
  const gap = '<button class="vk gap" tabindex="-1"></button>';
  box.innerHTML =
    `<div class="vkc three">${gap}${key('KeyW', 'W')}${gap}${key('KeyA', 'A')}${key('KeyS', 'S')}${key('KeyD', 'D')}</div>` +
    `<div class="vkc act">${key('Escape', 'Esc', '', 'back')}${key('KeyQ', 'Q', '', 'interact')}${key('KeyF', 'F', '', 'map')}${key('KeyK', 'K', '', 'teleport')}${key('KeyP', 'P', '', 'pause')}${key('Digit9', '9', '', 'play/pause')}${key('KeyB', 'B', '', 'sleep')}${key('KeyX', 'X', '', 'place')}${key('KeyO', 'O', '', 'phone')}${key('KeyG', 'G', '', 'get up')}${key('KeyR', 'R', '', 'rotate')}${key('KeyM', 'M', '', 'landmine')}` +
    `${key('Digit1', '1', '', 'slot')}${key('Digit2', '2', '', 'slot')}${key('Digit3', '3', '', 'slot')}${key('KeyZ', 'Z', '', 'close map')}${key('Digit0', '0', '', 'tune')}${key('Digit8', '8', '', 'rock paper scissors')}${key('Backslash', '&#92;', '', 'command menu')}${key('Space', 'Space', 'wide3')}</div>` +
    `<div class="vkc three">${gap}${key('ArrowUp', '\u2191')}${gap}${key('ArrowLeft', '\u2190')}${key('ArrowDown', '\u2193')}${key('ArrowRight', '\u2192')}</div>`;
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code.slice(-1).toLowerCase(), bubbles: true }));
  const release = b => { const c = b.dataset.k; if (held.delete(c)) { send('keyup', c); b.classList.remove('on'); } };
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.vk'); if (!b || b.classList.contains('gap')) return; e.preventDefault(); const c = b.dataset.k; if (held.has(c)) return; held.add(c); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (err) {} send('keydown', c); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, e => { const b = e.target.closest('.vk'); if (b) release(b); });
  addEventListener('blur', () => box.querySelectorAll('.vk.on').forEach(release));
  const render = on => { wrap.classList.toggle('kb-on', on); btn.textContent = on ? '\u2328 \u25BC Hide keyboard' : '\u2328 \u25B2 Keyboard'; localStorage.setItem('idleExplorers.kb', on ? '1' : '0'); };
  // phones/tablets only (add ?kb=1 to the address to force it on a computer)
  if (!(matchMedia('(pointer:coarse)').matches || /[?&]kb=1/.test(location.search))) return;
  wrap.classList.add('kb-avail');
  render(localStorage.getItem('idleExplorers.kb') !== '0');
  btn.addEventListener('click', () => { render(!wrap.classList.contains('kb-on')); cv.focus(); });
})();
$('#fsBtn').addEventListener('click', () => {
  const el = $('#cwrap'), d = document, on = d.fullscreenElement || d.webkitFullscreenElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen, ex = d.exitFullscreen || d.webkitExitFullscreen;
  if (on) ex.call(d); else if (req) { const r = req.call(el); if (r && r.catch) r.catch(() => toast('Full screen was blocked by the browser')); } else toast('Full screen isn\u2019t supported on this device');
  cv.focus();
});
const pressKey = code => { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); };
$('#tbQ').addEventListener('click', () => pressKey('KeyQ'));
$('#tbF').addEventListener('click', () => pressKey('KeyF'));
$('#tbZ').addEventListener('click', () => pressKey('Escape'));
$('#invY').checked = invY();
$('#invY').addEventListener('change', e => localStorage.setItem('idleExplorers.invY', e.target.checked ? '1' : '0'));

/* ---------------- Drawing helpers ---------------- */
function txt(s, x, y, size, color, align, font) {
  ctx.font = 'bold ' + size + 'px ' + (font || '"Trebuchet MS", sans-serif'); ctx.fillStyle = color || '#fff'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function shadowTxt(s, x, y, size, color, align) { txt(s, x + 2, y + 2, size, '#000a', align); txt(s, x, y, size, color, align); }
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
}

function drawBlob(c, x, y, r, o) {
  const t = o.t || 0, bob = o.moving ? Math.sin(t * 14) * 2 : Math.sin(t * 3) * 1;
  c.save(); c.translate(x, y + bob);
  c.fillStyle = '#0004'; c.beginPath(); c.ellipse(0, r * 0.95 - bob, r * 0.95, r * 0.3, 0, 0, 7); c.fill();
  const sq = 1 + (o.moving ? Math.sin(t * 14) * 0.05 : Math.sin(t * 3) * 0.02);
  const body = () => {
    c.beginPath();
    if (o.skin === 'heart') {
      c.moveTo(0, r * 0.95); c.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.95, -r * 1.2, 0, -r * 0.45);
      c.bezierCurveTo(r * 0.95, -r * 1.2, r * 1.7, r * 0.1, 0, r * 0.95);
    } else c.ellipse(0, 0, r * sq, r / sq * 0.95, 0, 0, 7);
  };
  body(); c.fillStyle = o.col ? colFill(o.col, o.t) : (o.skin === 'heart' ? '#ff4d79' : o.skin === 'brush' ? '#7a5cf0' : '#55d68a'); c.fill();
  c.lineWidth = 2; c.strokeStyle = '#0006'; c.stroke();
  c.save(); body(); c.clip();
  if (o.skin === 'brush') { // paint streaks
    c.lineWidth = 4; c.lineCap = 'round';
    [['#ffd23f', -0.6, -0.3, 0.2, -0.5], ['#ff6b6b', -0.5, 0.2, 0.6, 0.0], ['#4dd8ff', -0.3, 0.6, 0.5, 0.5]].forEach(s => {
      c.strokeStyle = s[0]; c.beginPath(); c.moveTo(s[1] * r, s[2] * r); c.quadraticCurveTo((s[1] + s[3]) / 2 * r, (s[2] + s[4] - 0.3) * r, s[3] * r, s[4] * r); c.stroke();
    });
  }
  if (o.shirt === 'energy') {
    c.fillStyle = '#19b6f2'; c.fillRect(-r * 1.5, r * 0.15, r * 3, r * 1.2);
    c.fillStyle = '#c8ff2e'; c.beginPath(); c.moveTo(r * 0.12, r * 0.25); c.lineTo(-r * 0.3, r * 0.65); c.lineTo(-r * 0.02, r * 0.65); c.lineTo(-r * 0.15, r * 1.0); c.lineTo(r * 0.3, r * 0.5); c.lineTo(r * 0.03, r * 0.5); c.closePath(); c.fill();
  } else if (o.shirt === 'limited') {
    const g = c.createLinearGradient(-r, 0, r, r); g.addColorStop(0, '#fff2a8'); g.addColorStop(.5, '#ffc400'); g.addColorStop(1, '#ff9f1a');
    c.fillStyle = g; c.fillRect(-r * 1.5, r * 0.15, r * 3, r * 1.2);
    c.fillStyle = '#fff'; c.font = 'bold ' + r * 0.5 + 'px sans-serif'; c.textAlign = 'center'; c.fillText('★', 0, r * 0.65 + Math.sin(t * 5) * 1.5);
  }
  if (o.dirty && o.dirty.shirt && o.shirt) { c.fillStyle = 'rgba(105,62,24,0.72)'; c.fillRect(-r * 1.5, r * 0.15, r * 3, r * 1.2); }
  if (o.dirty && o.dirty.skin && o.skin) { c.fillStyle = 'rgba(105,62,24,0.62)'; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
  c.restore();
  if (o.feet === 'boots') { // Swift Boots upgrade
    for (const sx of [-1, 1]) {
      const bx = sx * r * 0.5, by = r * 0.68;
      c.fillStyle = '#8b4a1f'; c.strokeStyle = '#2b1608'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(bx - r * 0.3, by, r * 0.6, r * 0.42, 5); c.fill(); c.stroke();
      c.fillStyle = '#d9a35b'; c.fillRect(bx - r * 0.3, by, r * 0.6, r * 0.12);
      c.fillStyle = '#2b1608'; c.fillRect(bx - r * 0.32, by + r * 0.36, r * 0.64, r * 0.08);
    }
    if (o.moving) { c.strokeStyle = '#ffffffaa'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const ly = -r * 0.2 + i * r * 0.45, d = (o.look || 1) * -1; c.beginPath(); c.moveTo(d * r * 1.1, ly); c.lineTo(d * r * 1.7, ly); c.stroke(); } }
  }
  const ey = -r * 0.18, ex = r * 0.36, look = o.look || 0;
  if (o.closed) { c.strokeStyle = '#111'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-ex - r * 0.18, ey); c.lineTo(-ex + r * 0.18, ey); c.moveTo(ex - r * 0.18, ey); c.lineTo(ex + r * 0.18, ey); c.stroke(); }
  else {
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-ex, ey, r * 0.2, 0, 7); c.arc(ex, ey, r * 0.2, 0, 7); c.fill();
  c.fillStyle = '#111'; c.beginPath(); c.arc(-ex + look * 2, ey, r * 0.1, 0, 7); c.arc(ex + look * 2, ey, r * 0.1, 0, 7); c.fill(); }
  if (o.glasses) {
    c.fillStyle = '#111'; const u = r * 0.12;
    c.fillRect(-ex - u * 2.2, ey - u * 1.4, u * 4.4, u * 2.8); c.fillRect(ex - u * 2.2, ey - u * 1.4, u * 4.4, u * 2.8); c.fillRect(-u * 0.6, ey - u * 0.8, u * 1.2, u * 0.8);
    c.fillStyle = '#6cf'; c.fillRect(-ex - u * 1.8, ey - u * 1, u * 1.2, u * 0.7); c.fillRect(ex - u * 1.8, ey - u * 1, u * 1.2, u * 0.7);
    if (o.dirty && o.dirty.glasses) { c.fillStyle = 'rgba(105,62,24,0.72)'; c.fillRect(-ex - u * 2.2, ey - u * 1.4, u * 4.4, u * 2.8); c.fillRect(ex - u * 2.2, ey - u * 1.4, u * 4.4, u * 2.8); }
  }
  c.strokeStyle = '#0008'; c.lineWidth = 2; c.beginPath(); c.arc(0, r * 0.1, r * 0.22, 0.2, Math.PI - 0.2); c.stroke();
  if (o.hat === 'pawn') {
    const hy = -r * 0.95; c.fillStyle = '#f2efe6'; c.strokeStyle = '#333'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, hy - r * 0.55, r * 0.26, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-r * 0.14, hy - r * 0.3); c.lineTo(r * 0.14, hy - r * 0.3); c.lineTo(r * 0.24, hy + r * 0.12); c.lineTo(-r * 0.24, hy + r * 0.12); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-r * 0.36, hy + r * 0.1, r * 0.72, r * 0.16, 3); c.fill(); c.stroke();
    if (o.dirty && o.dirty.hat) { c.fillStyle = 'rgba(105,62,24,0.72)'; c.beginPath(); c.arc(0, hy - r * 0.55, r * 0.26, 0, 7); c.fill(); c.beginPath(); c.moveTo(-r * 0.14, hy - r * 0.3); c.lineTo(r * 0.14, hy - r * 0.3); c.lineTo(r * 0.24, hy + r * 0.12); c.lineTo(-r * 0.24, hy + r * 0.12); c.closePath(); c.fill(); c.beginPath(); c.roundRect(-r * 0.36, hy + r * 0.1, r * 0.72, r * 0.16, 3); c.fill(); }
  }
  if (o.hat === 'sombrero') {
    const hy = -r * 0.95; c.fillStyle = '#e9c46a'; c.strokeStyle = '#8a5a14'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(0, hy + r * 0.08, r * 1.05, r * 0.22, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-r * 0.32, hy - r * 0.5, r * 0.64, r * 0.55, [r * 0.3, r * 0.3, 0, 0]); c.fill(); c.stroke();
    c.fillStyle = '#e63946'; c.fillRect(-r * 0.32, hy - r * 0.08, r * 0.64, r * 0.1);
  }
  if (o.hat === 'musicbox') {
    const hy = -r * 1.05, w = r * 0.8, hh = r * 0.5; c.fillStyle = '#b5773a'; c.strokeStyle = '#4a2a10'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(-w / 2, hy - hh, w, hh, 3); c.fill(); c.stroke();
    if (o.dirty && o.dirty.hat) { c.fillStyle = 'rgba(105,62,24,0.72)'; c.beginPath(); c.roundRect(-w / 2, hy - hh, w, hh, 3); c.fill(); }
    c.fillStyle = '#e8c27a'; c.fillRect(-w / 2 + 3, hy - hh + 3, w - 6, 3);
    c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, hy - hh * 0.5); c.lineTo(w / 2 + r * 0.28, hy - hh * 0.5); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(w / 2 + r * 0.3, hy - hh * 0.5, 3, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold ' + Math.round(r * 0.7) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('\u266A', 0, hy - hh - 4 - 3 * Math.sin((o.t || 0) * 5));
  }
  if (o.skin === 'brush') { c.save(); c.translate(r * 0.95, r * 0.1); c.rotate(0.6); c.fillStyle = '#c98b4b'; c.fillRect(-2, -r * 0.8, 4, r * 1.1); c.fillStyle = '#aaa'; c.fillRect(-3, r * 0.2, 6, r * 0.2); c.fillStyle = '#ff6b6b'; c.beginPath(); c.ellipse(0, r * 0.55, 4, r * 0.18, 0, 0, 7); c.fill(); c.restore(); }
  c.restore();
}
const dirtyBits = () => (P.dead && downT > 0 ? 16 : 0) | (S.eq.hat && S.dirty[S.eq.hat] ? 1 : 0) | (S.eq.glasses && S.dirty[S.eq.glasses] ? 2 : 0) | (S.eq.shirt && S.dirty[S.eq.shirt] ? 4 : 0) | (S.eq.skin && S.dirty[S.eq.skin] ? 8 : 0); // sent to other players so they see the brown
const dirtyOf = n => ({ hat: !!(n & 1), glasses: !!(n & 2), shirt: !!(n & 4), skin: !!(n & 8) });
const meLook = () => ({ dirty: { skin: !!(S.eq.skin && S.dirty[S.eq.skin]), hat: !!(S.eq.hat && S.dirty[S.eq.hat]), glasses: !!(S.eq.glasses && S.dirty[S.eq.glasses]), shirt: !!(S.eq.shirt && S.dirty[S.eq.shirt]) }, col: S.color || undefined, skin: S.eq.skin, hat: S.eq.hat, glasses: S.eq.glasses, shirt: S.eq.shirt, feet: isOn('boots') ? 'boots' : null });

/* ---------------- World ---------------- */
const P = { x: 480, y: 440, r: 16, t: 0, moving: false, look: 1, sit: false };
let mapOpen = false, scene = 'hub', game = null, portalCd = 0, tNow = 0;
const mapAreas = () => Object.keys(MAP).filter(k => k !== 'lab'); // the secret Testing Grounds do not count
function mapBonusCheck() { // explore every area on the map once: +500 points
  if (S.mapBonus || labBackup || !mapAreas().every(k => S.seen[k])) return false;
  S.mapBonus = true; S.points += 500; save(); toast('You explored the WHOLE map! +500 points');
  return true;
}
function discover(name) { if (!MAP[name] || S.seen[name]) return; S.seen[name] = true; S.points += 25; save(); toast('New area discovered: ' + MAP[name].name + '! +25 points'); mapBonusCheck(); }
setInterval(mapBonusCheck, 3000); // also covers saves that had already explored everything
let chests = [], shells = [];
function spawnShells() { // fresh shells on every visit; the Rainbow Pearl Shell shows up on every 10th visit
  S.beachVisits++; save(); shells = []; const n = 4 + Math.floor(Math.random() * 4);
  const blocked = (x, y) => SC.beach.solids.some(s => Math.hypot(x - clamp(x, s[0], s[0] + s[2]), y - clamp(y, s[1], s[1] + s[3])) < 40) || shells.some(c => Math.hypot(x - c.x, y - c.y) < 55);
  const place = rare => { for (let t = 0; t < 400; t++) { const x = rand(60, 900), y = rand(110, 360); if (!blocked(x, y)) { shells.push({ x, y, kind: Math.floor(Math.random() * 4), rare, t: Math.random() * 9 }); return; } } };
  for (let i = 0; i < n; i++) place(false);
  if (S.beachVisits % 10 === 0) { place(true); toast('Something is glittering on the sand... a rare shell!'); }
}
function spawnChests() { // 1 to 5 chests, fresh every time you enter the forest
  chests = []; const n = 1 + Math.floor(Math.random() * 5);
  const blocked = (x, y) => SC.forest.solids.some(s => Math.hypot(x - clamp(x, s[0], s[0] + s[2]), y - clamp(y, s[1], s[1] + s[3])) < 34) || SC.forest.inter.some(g => Math.hypot(x - g.x, y - g.y) < 70) || chests.some(c => Math.hypot(x - c.x, y - c.y) < 90);
  for (let tries = 0; chests.length < n && tries < 400; tries++) { const x = rand(60, 900), y = rand(130, 540); if (!blocked(x, y)) chests.push({ x, y, t: Math.random() * 9 }); }
}
let visiting = null; // when you are inside another player's house: { pid, name, h, fl }
function goto(name, x, y) { if (drive && !/^(neighborhood|park)/.test(name)) exitDrive(true); if (name !== 'house' && name !== 'house2') visiting = null; if (typeof placing !== 'undefined' && placing) cancelPlace(); if (name === 'forest') spawnChests(); if (name === 'beach') spawnShells(); discover(name); scene = name; P.x = x; P.y = y; P.sit = false; portalCd = 0.5; }
const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

function building(x, y, w, h, wall, roof, label, doorX) {
  rect(x, y + 28, w, h - 28, wall); rect(x, y, w, 30, roof);
  rect(x, y + h - 6, w, 6, '#0003');
  rect(doorX - 18, y + h - 38, 36, 38, '#3b2a1a'); rect(doorX - 18, y + h - 38, 36, 4, '#0004');
  for (let i = 0; i < 3; i++) rect(x + 14 + i * ((w - 28) / 3), y + 44, 20, 20, '#bfe9ff');
  shadowTxt(label, x + w / 2, y + 15, 15, '#fff');
}
const LIGHT_COLS = ['#ffd23f', '#ff6b81', '#4dd8ff', '#9dff6b', '#ff9f43', '#d28bff'];
function drawFountain() { // the whole pool inside the gray ring is filled with water, with a spout in the middle spraying water
  const W0 = fountainColor(), c = ctx, cx = 480, cy = 330, R = 96;
  c.fillStyle = W0; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  const g = c.createRadialGradient(cx, cy, 8, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,0.40)'); g.addColorStop(0.55, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(0,0,40,0.30)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R - 1, 0, 7); c.stroke();
  c.lineWidth = 2; for (let i = 0; i < 4; i++) { const ph = ((tNow * 0.4 + i / 4) % 1); c.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - ph)) + ')'; c.beginPath(); c.ellipse(cx, cy, 14 + ph * 78, 10 + ph * 58, 0, 0, 7); c.stroke(); }
  c.fillStyle = '#8b93a1'; c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.fill(); c.strokeStyle = '#5d6572'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#a9b0bd'; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
  for (let i = 0; i < 26; i++) { // spray: droplets fly up from the spout and fall back into the pool
    const ph = (tNow * 0.7 + i / 26) % 1, a = i * 2.4, spread = Math.sin(ph * Math.PI) * 0.35 + ph * 0.65;
    const x = cx + Math.cos(a) * spread * 62, y = cy - 6 - Math.sin(ph * Math.PI) * 88 + Math.sin(a) * spread * 16;
    c.globalAlpha = 0.9 - ph * 0.5; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 4 - ph * 1.4, 0, 7); c.fill(); c.fillStyle = W0; c.globalAlpha *= 0.7; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill();
  }
  c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(cx + Math.sin(tNow * 6 + k) * 2, cy - 12 - k * 11, 4.6 - k * 0.45, 0, 7); c.fill(); }
}
function glow(x, y, r, color, alpha) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); }
function tree(x, y, s, lights) {
  ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(x, y + 32 * s, 22 * s, 7 * s, 0, 0, 7); ctx.fill();
  // trunk: tall, flared at the base, outlined so it reads clearly under the leaves
  ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 6 * s); ctx.lineTo(x + 6 * s, y - 6 * s); ctx.lineTo(x + 8 * s, y + 24 * s); ctx.lineTo(x + 13 * s, y + 32 * s); ctx.lineTo(x - 13 * s, y + 32 * s); ctx.lineTo(x - 8 * s, y + 24 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#a5703a'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x - 2 * s, y); ctx.lineTo(x - 3 * s, y + 28 * s); ctx.stroke();
  ctx.strokeStyle = '#4d2e14'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 3 * s, y + 4 * s); ctx.lineTo(x + 4 * s, y + 24 * s); ctx.stroke();
  // canopy
  ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(x, y - 22 * s, 28 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#3d9a42'; ctx.beginPath(); ctx.arc(x - 8 * s, y - 30 * s, 17 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#34893a'; ctx.beginPath(); ctx.arc(x + 12 * s, y - 16 * s, 14 * s, 0, 7); ctx.fill();
  if (lights) for (let i = 0; i < 18; i++) { // twinkling string lights
    const a = i * 2.4, px = x + Math.cos(a) * (6 + (i * 7) % 21) * s, py = y - 22 * s + Math.sin(a) * (4 + (i * 5) % 22) * s, tw = 0.55 + 0.45 * Math.sin(tNow * 3 + i * 1.7), col = LIGHT_COLS[i % LIGHT_COLS.length];
    glow(px, py, 9 * s, col, 0.55 * tw); ctx.fillStyle = col; ctx.globalAlpha = 0.6 + 0.4 * tw; ctx.beginPath(); ctx.arc(px, py, 2.2 * s, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
}
function drawShell(c) {
  const x = c.x, y = c.y, tw = 0.5 + 0.5 * Math.sin(tNow * 3 + c.t);
  ctx.fillStyle = '#0002'; ctx.beginPath(); ctx.ellipse(x, y + 8, 11, 4, 0, 0, 7); ctx.fill();
  if (c.rare) { // Rainbow Pearl Shell: big, color-cycling, glowing
    const hue = (tNow * 140) % 360; glow(x, y, 54, `hsl(${hue},100%,65%)`, 0.5); glow(x, y, 30, '#fff', 0.4 * tw);
    ctx.fillStyle = `hsl(${hue},90%,68%)`; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.arc(x, y + 8, 17, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `hsl(${hue + 60},90%,45%)`; ctx.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + i * 5.2, y - 7 + Math.abs(i) * 1.4); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 1, 4.5, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) { const a = tNow * 2 + i * 1.57; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(tNow * 5 + i); ctx.fillRect(x + Math.cos(a) * 26 - 1.5, y + Math.sin(a) * 18 - 1.5, 3, 3); ctx.globalAlpha = 1; }
    return;
  }
  glow(x, y, 26, '#cfeaff', 0.3 * (0.5 + tw));
  ctx.save(); ctx.translate(x, y); ctx.scale(1.45, 1.45); ctx.translate(-x, -y);
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a5a3a';
  if (c.kind === 0) { // spiral conch
    ctx.fillStyle = '#f6e3c8'; ctx.beginPath(); ctx.ellipse(x, y, 10, 7, -0.4, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d08f6a'; ctx.beginPath(); ctx.arc(x + 1, y, 4, 0.5, 5); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 1, y, 1.6, 0, 6); ctx.stroke();
  } else if (c.kind === 1) { // scallop fan
    ctx.fillStyle = '#ffb08a'; ctx.beginPath(); ctx.moveTo(x - 3, y + 6); ctx.arc(x, y + 6, 12, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e07a4f'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + i * 4, y - 4 + Math.abs(i)); ctx.stroke(); }
  } else if (c.kind === 2) { // starfish
    ctx.fillStyle = '#ff7a5c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.628, r = i % 2 ? 4.5 : 12; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd0a8'; for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.257; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 1, 0, 7); ctx.fill(); }
  } else { // cone shell
    ctx.fillStyle = '#9ad7ff'; ctx.beginPath(); ctx.moveTo(x - 10, y + 5); ctx.lineTo(x + 8, y - 6); ctx.lineTo(x + 9, y + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4a9bd0'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 6 + i * 5, y + 4 - i); ctx.lineTo(x - 4 + i * 5, y - 3 - i); ctx.stroke(); }
  }
  ctx.fillStyle = '#fff'; ctx.globalAlpha = tw; ctx.fillRect(x + 8, y - 12 - tw * 2, 2, 2); ctx.globalAlpha = 1;
  ctx.restore();
}
function lamp(x, y) { // street light
  glow(x, y + 2, 44, '#ffcf70', 0.14 + 0.03 * Math.sin(tNow * 2 + x));
  ctx.fillStyle = '#2a2d3a'; ctx.fillRect(x - 7, y - 4, 14, 6); ctx.fillRect(x - 2.5, y - 50, 5, 48); ctx.fillRect(x - 8, y - 56, 16, 4);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.roundRect(x - 6, y - 70, 12, 16, 3); ctx.fill(); ctx.strokeStyle = '#2a2d3a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#2a2d3a'; ctx.beginPath(); ctx.moveTo(x - 9, y - 70); ctx.lineTo(x, y - 78); ctx.lineTo(x + 9, y - 70); ctx.closePath(); ctx.fill();
  glow(x, y - 62, 34, '#ffd27a', 0.6);
}
function flowers(x, y) { for (let i = 0; i < 5; i++) { const fx = x + ((i * 13) % 17) - 8, fy = y + ((i * 7) % 11) - 5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill(); ctx.fillStyle = ['#ff6b81', '#ffd23f', '#c56cf0', '#4dd8ff', '#ff9f43'][i]; ctx.beginPath(); ctx.arc(fx, fy, 1.7, 0, 7); ctx.fill(); } }
const HUB_TREES = [[58, 100], [918, 100], [58, 500], [918, 500], [170, 120], [790, 120], [330, 80], [630, 80], [105, 410], [855, 410]];
const TREES = { // every tree you can chop with the axe, by area
  hub: { list: HUB_TREES, sc: 1, lt: () => true, trunk: t => [t[0] - 8, t[1] + 6, 16, 26] },
  forest: { list: FOREST_TREES, sc: 1.2, lt: i => i % 2 === 0, trunk: t => [t[0] - 6, t[1], 12, 24] },
  beach: { list: BEACH_TREES, sc: 1.2, lt: () => false, trunk: t => [t[0] - 6, t[1], 12, 24] },
};
const HUB_LAMPS = [[634, 419], [480, 508], [326, 419], [326, 241], [634, 241], [435, 70], [525, 70], [200, 255], [760, 255]];
const HUB_FLOWERS = [[200, 180], [250, 120], [740, 170], [800, 200], [120, 350], [840, 350], [300, 545], [660, 545], [80, 230], [880, 230], [560, 60], [400, 40]];
function cafeTable(cx, cy) { // small round outdoor restaurant table, whitewashed wood, no umbrella
  const wood = '#efe6d2', edge = '#b59a6a', grain = '#d8c9a8';
  for (const sx of [-1, 1]) { const x = cx + sx * 38; rr(x - 9, cy - 11, 18, 22, 4, wood, edge); rect(sx > 0 ? x + 4 : x - 8, cy - 11, 4, 22, edge); }
  ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(cx + 3, cy + 6, 22, 17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = wood; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
  ctx.strokeStyle = grain; ctx.lineWidth = 1.5; for (const k of [-11, 0, 11]) { const h = Math.sqrt(400 - k * k) - 2; ctx.beginPath(); ctx.moveTo(cx - h, cy + k); ctx.lineTo(cx + h, cy + k); ctx.stroke(); }
  ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.stroke();
}
function bench(x, y, w) { rect(x, y, w, 10, '#8b5a2b'); rect(x, y + 10, w, 6, '#5d3a1a'); rect(x + 4, y + 16, 6, 8, '#333'); rect(x + w - 10, y + 16, 6, 8, '#333'); }
function checker(a, b, size) { rect(0, 0, W, H, a); ctx.fillStyle = b; for (let y = 0; y < H; y += size) for (let x = ((y / size) % 2) * size; x < W; x += size * 2) ctx.fillRect(x, y, size, size); }

const gather = (x, y, label, emoji) => ({ x, y, r: 48, label, cd: 0, emoji, act() { if (this.cd > tNow) return toast('Nothing left here. Check back soon!'); this.cd = tNow + 20; pay(8 + Math.floor(Math.random() * 8)); } });

/* ---------------- Beach grove, the house and its furniture ---------------- */
function drawHouseExt(h) {
  const c = ctx; c.save(); c.translate(h.x - 200, h.y - 264);
  {
    rect(96, 322, 208, 10, '#0003');
    rect(110, 245, 180, 85, '#f1dcb4'); rect(120, 195, 160, 52, '#ead0a2'); c.strokeStyle = '#8a6a45'; c.lineWidth = 3; c.strokeRect(110, 245, 180, 85); c.strokeRect(120, 195, 160, 52);
    rect(248, 148, 20, 40, '#8a3a2a'); c.fillStyle = '#b5442f'; c.beginPath(); c.moveTo(94, 202); c.lineTo(200, 140); c.lineTo(306, 202); c.closePath(); c.fill(); c.strokeStyle = '#7a2a1c'; c.stroke();
    c.fillStyle = isNight ? '#ffd27a' : '#bfe6ff'; [[140, 210], [232, 210], [128, 266], [242, 266]].forEach(w => { c.fillRect(w[0], w[1], 30, 26); c.strokeStyle = '#6b4a2a'; c.lineWidth = 3; c.strokeRect(w[0], w[1], 30, 26); c.beginPath(); c.moveTo(w[0] + 15, w[1]); c.lineTo(w[0] + 15, w[1] + 26); c.stroke(); });
    rect(184, 280, 32, 50, '#6b4a2a'); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(208, 306, 3, 0, 7); c.fill();
    c.fillStyle = '#e8c8a0'; c.fillRect(176, 328, 48, 6);
    if (nightLevel > 0.05) glow(200, 255, 120, '#ffcf70', 0.28 * nightLevel);
  }
  c.restore();
}
let housePrompted = false, tvOn = false, houseOffer = null, promptScene = '';
const cutOf = sc => S.cut[sc] || (S.cut[sc] = {});
const houseRect = h => [h.x - 96, h.y - 68, 192, 136];
const housesSeen = new Map(); // pid -> { pid, name, h: {s,x,y}, fl, t }: other players' houses we have heard about
const allHouses = sc => { const a = []; if (S.house && S.house.s === sc) a.push({ h: S.house, own: true }); housesSeen.forEach(v => { if (v.h && v.h.s === sc && Date.now() - v.t < 6000) a.push({ h: v.h, pid: v.pid, name: v.name || 'Someone' }); }); return a; };
const curFl = () => visiting ? visiting.fl : S.fl; // the furniture of the house you are standing in
const compactFl = () => S.fl.filter(o => o.pos && (o.pos[2] === 'house' || o.pos[2] === 'house2')).slice(0, 40).map(o => [FURN.findIndex(f => f[0] === o.id), Math.round(o.pos[0]), Math.round(o.pos[1]), o.pos[2] === 'house2' ? 1 : 0, (o.pos[3] | 0) & 3]).filter(a => a[0] >= 0);
const decodeFl = arr => (Array.isArray(arr) ? arr : []).slice(0, 40).map(a => Array.isArray(a) && FURN[a[0] | 0] ? { id: FURN[a[0] | 0][0], pos: [clamp(+a[1] || 0, 0, W), clamp(+a[2] || 0, 0, H), a[3] ? 'house2' : 'house', (a[4] | 0) & 3] } : null).filter(Boolean);
const underHouse = (sc, i) => (sc === 'hub' && (i === 2 || i === 8)) || (S.petshop && S.petshop.s === sc && hit2([S.petshop.x - 115, S.petshop.y - 70, 230, 120], TREES[sc].trunk(TREES[sc].list[i]))) || (S.depot && S.depot.s === sc && hit2(depotRect(S.depot), TREES[sc].trunk(TREES[sc].list[i]))) || (S.mall && S.mall.s === sc && hit2(mallRect(S.mall), TREES[sc].trunk(TREES[sc].list[i]))) || allHouses(sc).some(x => hit2(houseRect(x.h), TREES[sc].trunk(TREES[sc].list[i])));
const BASE0 = {};
function drawTrees(sc) {
  const T = TREES[sc], cut = cutOf(sc);
  T.list.forEach((t, i) => {
    if (underHouse(sc, i)) return;
    if (!cut[i]) tree(t[0], t[1], T.sc, T.lt(i));
    else { rect(t[0] - 8, t[1] + 12, 16, 12, '#6b4a2a'); ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(t[0], t[1] + 12, 8, 4, 0, 0, 7); ctx.stroke(); }
  });
  if (S.mall && S.mall.s === sc) drawMallExt(S.mall);
  if (S.depot && S.depot.s === sc) drawDepotExt(S.depot);
  if (S.petshop && S.petshop.s === sc) drawPetshopExt(S.petshop);
  allHouses(sc).forEach(x => { drawHouseExt(x.h); if (!x.own) shadowTxt(x.name + "'s house", x.h.x, x.h.y - 80, 13, '#fff'); });
}
// where a house could go: 2 or more chopped trees close together, with room for a house
function houseSite(sc) {
  const T = TREES[sc]; if (!T || S.house) return null;
  const cut = cutOf(sc), idx = T.list.map((t, i) => i).filter(i => cut[i]);
  const trunks = T.list.map(t => T.trunk(t).join());
  for (const a of idx) {
    const mem = idx.filter(b => Math.hypot(T.list[a][0] - T.list[b][0], T.list[a][1] - T.list[b][1]) < 200);
    if (mem.length < 2) continue;
    const cx = mem.reduce((q, i) => q + T.list[i][0], 0) / mem.length, cy = mem.reduce((q, i) => q + T.list[i][1], 0) / mem.length;
    const h = { x: Math.round(clamp(cx, 110, W - 110)), y: Math.round(clamp(cy + 30, 150, sc === 'beach' ? 290 : 440)) }, r = houseRect(h);
    if (!BASE0[sc].some(q => !trunks.includes(q.join()) && hit2(r, q)) && !allHouses(sc).some(x => hit2(r, houseRect(x.h)))) return h;
  }
  return null;
}
setInterval(() => {
  if (scene !== promptScene) { promptScene = scene; housePrompted = false; }
  if (housePrompted || modal || game || paused || mapOpen || tpOpen || !TREES[scene]) return;
  const st = S.house ? null : houseSite(scene), ms = mallSite(scene), ds = depotSite(scene), ps = petshopSite(scene);
  if (!st && !ms && !ds && ps && Math.hypot(P.x - ps.x, P.y - ps.y) < 125) { housePrompted = true; houseOffer = null; mallOffer = null; depotOffer = null; petshopOffer = { s: scene, x: ps.x, y: ps.y }; openModal('house', false); return; }
  if (st && Math.hypot(P.x - st.x, P.y - st.y) < 125) { housePrompted = true; houseOffer = { s: scene, x: st.x, y: st.y }; mallOffer = ms ? { s: scene, x: ms.x, y: ms.y } : null; depotOffer = ds ? { s: scene, x: ds.x, y: ds.y } : null; openModal('house', false); }
  else if (ms && Math.hypot(P.x - ms.x, P.y - ms.y) < 125) { housePrompted = true; houseOffer = null; mallOffer = { s: scene, x: ms.x, y: ms.y }; depotOffer = ds ? { s: scene, x: ds.x, y: ds.y } : null; openModal('house', false); }
  else if (ds && Math.hypot(P.x - ds.x, P.y - ds.y) < 125) { housePrompted = true; houseOffer = null; mallOffer = null; depotOffer = { s: scene, x: ds.x, y: ds.y }; openModal('house', false); }
}, 400);
function sleepToast() {
  if (!isNight) { toast('Zzz... you take a nap (you can only skip the night at night)'); return; }
  const c = sleepCount(); toast(c.asleep >= c.need ? 'Zzz...' : 'Zzz... ' + c.asleep + ' of ' + c.need + ' players asleep. The night is skipped when ' + c.need + ' are asleep');
}
function bedSleep(cx, cy) {
  if (P.sleep) { P.sleep = false; toast('You get out of bed'); return; }
  if (S.sick) { S.sick = false; S.sickClock = 0; toast('You slept in your bed and feel all better!'); }
  restWasher(); couchN = 0; // a proper sleep in the bed takes away the couch tiredness
  P.x = cx; P.y = cy + 14; P.sit = false; P.moving = false; P.sleep = true; P.zz = true; sleepToast();
}
const HOUSE_STAIRS = [790, 100, 140, 150];
/* ---------------- Shelves: hang on the wall of your house and display collectibles ---------------- */
FURN.push(['shelf', 'Shelf', '\uD83D\uDCDA', 100, 'A small wall shelf. Place it on the wall of your house (press X), then press Q to display up to 3 collectibles on it.']);
FURN.push(['lshelf', 'Large Shelf', '\uD83D\uDDC4\uFE0F', 200, 'A large wall shelf. Place it on the wall of your house (press X), then press Q to display up to 5 collectibles on it.']);
const SHELF_CAP = { shelf: 3, lshelf: 5 };
let fdrawK = -1;
const shelfIcon = id => { const l = typeof lootById === 'function' ? lootById(id) : null; return l ? l.icon : '\uD83C\uDFC6'; };
function shelfDraw(c, id, w) {
  rect(0, 28, w, 10, '#8a5a2b'); rect(0, 38, w, 4, '#5a3a1a'); rect(10, 40, 8, 12, '#5a3a1a'); rect(w - 18, 40, 8, 12, '#5a3a1a');
  const o = fdrawK >= 0 ? curFl()[fdrawK] : null, cap = SHELF_CAP[id], items = o && Array.isArray(o.shelf) ? o.shelf : [];
  for (let i = 0; i < cap; i++) { const cx = (w / (cap + 1)) * (i + 1); if (items[i]) txt(shelfIcon(items[i]), cx, 14, 26, '#fff'); }
  fdrawK = -1;
}
const isDisplayable = id => { if (!id) return false; if (typeof mallInfo === 'function' && mallInfo(id)) return true; if (/^pi:|^(missile|mlauncher|sledge|petfood|paper|cpaper|gpaper|crayons)$/.test(id)) return false; const l = lootById(id); return !!(l && !l.gadget && (l.value > 0 || id === 'shell' || id === 'rareshell')); };
const shelfEl = document.createElement('div');
shelfEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#2a1d10;border:4px solid #c8923f;border-radius:18px;padding:12px;color:#fff;font:600 13px sans-serif;display:none;width:min(460px,94vw);max-height:90vh;overflow:auto;box-shadow:0 8px 30px #000b;text-align:center';
document.body.appendChild(shelfEl); let shelfK = -1;
function shelfOf() { const f = S.fl[shelfK]; if (!f || !SHELF_CAP[f.id]) return null; if (!Array.isArray(f.shelf)) f.shelf = []; f.shelf.length = Math.min(f.shelf.length, SHELF_CAP[f.id]); return f; }
function shelfOpen(k) { shelfK = k; if (!shelfOf()) return; modal = 'shelf'; keys = {}; shelfRender(); shelfEl.style.display = 'block'; }
function shelfRender() {
  const f = shelfOf(); if (!f) return closeModal(); const cap = SHELF_CAP[f.id], bs = 'padding:5px 10px;border-radius:8px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222';
  let h = '<div style="display:flex;align-items:center"><b style="font-size:19px;flex:1;color:#ffd23f">' + (f.id === 'shelf' ? 'Shelf' : 'Large Shelf') + ' (' + f.shelf.length + '/' + cap + ')</b><button data-sh="x" style="' + bs + '">Close</button></div><div style="margin:6px 0;opacity:.85">Click a collectible in your backpack to put it on the shelf. Click one on the shelf to take it back.</div><div style="display:flex;justify-content:center;gap:6px;margin:8px 0;padding:10px;background:#5a3a1a;border-radius:10px">';
  for (let i = 0; i < cap; i++) { const id = f.shelf[i], l = id && lootById(id); h += '<button data-sh="t' + i + '" title="' + (l ? l.name : 'Empty') + '" style="width:60px;height:60px;border-radius:10px;border:2px solid #fff4;background:#3a2813;font-size:30px;cursor:pointer;color:#fff">' + (l ? l.icon : '') + '</button>'; }
  h += '</div><div style="text-align:left"><b>\uD83C\uDF92 Your collectibles</b></div><div>' + (S.inv.map((e, i) => { if (!e || !isDisplayable(e.id)) return ''; const l = lootById(e.id); return '<button data-sh="p' + i + '" title="' + l.name + '" style="width:52px;height:52px;margin:2px;border-radius:8px;border:2px solid #fff4;background:#3a2813;font-size:26px;cursor:pointer;color:#fff">' + l.icon + '</button>'; }).join('') || '<small style="opacity:.7">No collectibles in your backpack. Buy some at the Mall, or find gems and shells!</small>') + '</div>';
  shelfEl.innerHTML = h;
}
shelfEl.addEventListener('click', e => {
  const b = e.target.closest('[data-sh]'); if (!b) return; const a = b.dataset.sh, f = shelfOf(); if (!f) return;
  if (a === 'x') return closeModal();
  if (a[0] === 'p') { const i = +a.slice(1), it = S.inv[i]; if (it && isDisplayable(it.id)) { if (f.shelf.length >= SHELF_CAP[f.id]) toast('The shelf is full!'); else { f.shelf.push(it.id); if (it.n > 1) it.n--; else S.inv[i] = null; renderInv(); } } }
  else if (a[0] === 't') { const i = +a.slice(1), id = f.shelf[i]; if (id) { if (addItem(id)) f.shelf.splice(i, 1); else toast('Your backpack is full!'); } }
  save(); shelfRender();
});

// each piece of furniture: size of its footprint and how to draw it (local coordinates, top-left of the footprint = 0,0)
const FDEF = {
  couch: { w: 268, h: 92, draw(c) { rect(14, 0, 240, 34, '#5a3a8c'); rect(14, 30, 240, 62, '#6f4aa8'); rect(0, 16, 30, 76, '#5a3a8c'); rect(238, 16, 30, 76, '#5a3a8c'); c.strokeStyle = '#3d2763'; c.lineWidth = 2; c.strokeRect(14, 30, 240, 62); c.beginPath(); c.moveTo(94, 34); c.lineTo(94, 90); c.moveTo(174, 34); c.lineTo(174, 90); c.stroke(); } },
  tv: { w: 160, h: 115, draw(c) { rect(0, 73, 160, 42, '#5b4030'); rect(20, 0, 120, 70, '#111'); c.fillStyle = tvOn ? (S.tvCh ? '#000' : 'hsl(' + (tNow * 60 % 360) + ',70%,55%)') : '#1b1f2a'; c.fillRect(25, 5, 110, 60); if (tvOn && S.tvCh) tvShow(c, S.tvCh); if (tvOn && S.tvCh) { c.fillStyle = '#ffd23f'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('CH ' + (S.tvCh + 1) + '  ' + CHANNELS[S.tvCh][0], 80, 86); c.textAlign = 'start'; } if (tvOn) { c.fillStyle = '#fff6'; c.fillRect(40 + Math.sin(tNow * 3) * 30 + 30, 20, 22, 30); } rect(70, 70, 20, 5, '#333'); } },
  plant: { w: 44, h: 84, draw(c) { c.fillStyle = '#2e9e4f'; [[-14, -34], [0, -44], [14, -32], [-6, -24], [8, -22]].forEach(l => { c.beginPath(); c.ellipse(22 + l[0], 62 + l[1], 9, 18, l[0] * 0.04, 0, 7); c.fill(); }); rect(7, 56, 30, 26, '#b5651d'); rect(3, 52, 38, 7, '#8a4a12'); } },
  washer: { w: 90, h: 110, draw(c) { rect(3, 5, 84, 104, '#e8edf2'); c.strokeStyle = '#9aa4b0'; c.lineWidth = 3; c.strokeRect(3, 5, 84, 104); c.fillStyle = '#6fb3ff'; c.beginPath(); c.arc(45, 63, 28, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ffffff88'; c.beginPath(); c.arc(35 + Math.sin(tNow * 5) * 4, 55, 8, 0, 7); c.fill(); rect(11, 13, 14, 8, '#e53935'); rect(31, 13, 14, 8, '#3b82f6'); } },
  headphones: { w: 76, h: 60, draw(c) { rect(3, 36, 70, 10, '#7a5a3a'); rect(8, 46, 6, 14, '#5a3f28'); rect(62, 46, 6, 14, '#5a3f28'); rect(36, 4, 4, 32, '#333'); rect(24, 0, 28, 5, '#333'); c.strokeStyle = '#222'; c.lineWidth = 5; c.beginPath(); c.arc(38, 19, 16, Math.PI * 0.05, Math.PI * 0.95, true); c.stroke(); c.fillStyle = '#e53935'; c.fillRect(19, 14, 8, 16); c.fillRect(49, 14, 8, 16); } },
  piggy: { w: 130, h: 38, draw(c) { rect(0, 30, 130, 8, '#7a5a3a'); c.fillStyle = '#ff9db8'; c.beginPath(); c.ellipse(65, 14, 22, 16, 0, 0, 7); c.fill(); c.beginPath(); c.arc(86, 10, 8, 0, 7); c.fill(); c.fillStyle = '#e06f93'; c.beginPath(); c.arc(94, 10, 3, 0, 7); c.fill(); c.fillRect(53, 26, 6, 6); c.fillRect(70, 26, 6, 6); c.fillStyle = '#000'; c.fillRect(60, 0, 10, 2); } },
  bed: { w: 205, h: 118, draw(c) { rect(0, 0, 205, 118, '#8b5a2b'); rect(8, 8, 189, 102, '#fff'); rect(8, 50, 189, 60, '#e06b8b'); rect(16, 16, 50, 28, '#dfe9ff'); c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.strokeRect(0, 0, 205, 118); } },
  chest: { w: 90, h: 64, draw(c) { rect(2, 60, 86, 4, '#0003'); rect(4, 22, 82, 38, '#8b5a2b'); rect(4, 8, 82, 18, '#a46a33'); c.fillStyle = '#6b4220'; c.fillRect(4, 24, 82, 4); c.fillStyle = '#3a3a44'; c.fillRect(14, 8, 7, 52); c.fillRect(69, 8, 7, 52); c.fillStyle = '#ffd23f'; c.fillRect(39, 24, 12, 14); c.fillStyle = '#7a5a10'; c.fillRect(43, 28, 4, 6); } },
  lchest: { w: 140, h: 92, draw(c) { rect(3, 86, 134, 5, '#0003'); rect(6, 30, 128, 56, '#7a4a22'); rect(6, 10, 128, 24, '#9a5f2c'); c.fillStyle = '#5a3516'; c.fillRect(6, 32, 128, 5); c.fillStyle = '#3a3a44'; c.fillRect(20, 10, 10, 76); c.fillRect(110, 10, 10, 76); c.fillStyle = '#ffd23f'; c.fillRect(63, 32, 16, 20); c.fillStyle = '#7a5a10'; c.fillRect(68, 38, 6, 8); c.fillStyle = '#ffd23f88'; for (let k = 0; k < 3; k++) c.fillRect(40 + k * 28, 16, 12, 3); } },
  decor: { w: 70, h: 112, draw(c) { c.strokeStyle = '#7a5a3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(12, 70); c.lineTo(4, 110); c.moveTo(58, 70); c.lineTo(66, 110); c.moveTo(35, 70); c.lineTo(35, 100); c.stroke(); rect(5, 0, 60, 72, '#7a5a3a'); const g = c.createLinearGradient(10, 5, 60, 65); g.addColorStop(0, '#ff8fb1'); g.addColorStop(0.5, '#ffd86b'); g.addColorStop(1, '#6bc4ff'); c.fillStyle = g; c.fillRect(10, 5, 50, 62); c.fillStyle = '#fff8'; c.beginPath(); c.arc(35, 36, 12 + Math.sin(tNow * 2) * 2, 0, 7); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = 'hsl(' + ((i * 70 + tNow * 80) % 360) + ',90%,65%)'; c.beginPath(); c.arc(12 + i * 12.5, 76, 4, 0, 7); c.fill(); } } },
};
FDEF.shelf = { w: 130, h: 54, draw(c) { shelfDraw(c, 'shelf', 130); } };
FDEF.lshelf = { w: 210, h: 54, draw(c) { shelfDraw(c, 'lshelf', 210); } };
const fdim = (id, rot) => rot & 1 ? [FDEF[id].h, FDEF[id].w] : [FDEF[id].w, FDEF[id].h];
function drawFurn(c, id, rot) { const b = FDEF[id], d = fdim(id, rot); c.save(); c.translate(d[0] / 2, d[1] / 2); c.rotate(rot * Math.PI / 2); c.translate(-b.w / 2, -b.h / 2); b.draw(c); c.restore(); } // c is at the top-left corner of the rotated footprint
const placedIn = (fl, list) => (list || curFl()).map((o, k) => [o, k]).filter(([o]) => o.pos && o.pos[2] === fl && FDEF[o.id]).map(([o, k]) => { const id = o.id, pos = o.pos, rot = (pos[3] | 0) & 3, dm = fdim(id, rot); return { k, id, d: { w: dm[0], h: dm[1], draw: c => { fdrawK = k; drawFurn(c, id, rot); } }, cx: pos[0], cy: pos[1], x: pos[0] - dm[0] / 2, y: pos[1] - dm[1] / 2 }; });
const furnRect = (id, x, y, rot) => { const d = fdim(id, rot | 0); return [x - d[0] / 2, y - d[1] / 2, d[0], d[1]]; };
const hit2 = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
function furnValid(k, x, y, rot, sc) {
  sc = sc || scene;
  const id = S.fl[k].id;
  const r = furnRect(id, x, y, rot);
  if (SHELF_CAP[id]) { if (r[0] < 0 || r[0] + r[2] > W || r[1] < 14 || r[1] + r[3] > 190 || hit2(r, [786, 86, 148, 168])) return false; return !placedIn(sc).some(o => o.k !== k && SHELF_CAP[o.id] && hit2(r, [o.x, o.y, o.d.w, o.d.h])); }
  if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > W || r[1] + r[3] > H || r[1] + r[3] < 204) return false;
  if (hit2(r, [786, 86, 148, 168]) || hit2(r, [800, 254, 120, 50])) return false; // the stairs and the spot you arrive on
  if (sc === 'house' && hit2(r, [420, 540, 120, 60])) return false; // the exit door
  return !placedIn(sc).some(o => o.k !== k && hit2(r, [o.x, o.y, o.d.w, o.d.h]));
}
let placing = null, crossUntil = 0;
function startPlacing(k) { const o = S.fl[k]; placing = { k, id: o.id, from: o.pos, rot: o.pos ? (o.pos[3] | 0) & 3 : 0 }; o.pos = null; m.x = P.x; m.y = P.y; crossUntil = 0; toast('Place it anywhere you want! Click or press Q to place it, R to turn it, X to cancel'); }
function cancelPlace() { if (!placing) return; if (placing.from && S.fl[placing.k]) S.fl[placing.k].pos = placing.from; placing = null; crossUntil = 0; toast('Cancelled'); save(); }
function tryPlace() {
  if (!placing) return; const x = Math.round(m.x), y = Math.round(m.y);
  if (furnValid(placing.k, x, y, placing.rot)) { S.fl[placing.k].pos = [x, y, scene, placing.rot]; placing = null; crossUntil = 0; save(); toast('Placed!'); }
  else { crossUntil = tNow + 5; toast("You can't put it there, it's overlapping something!"); }
}
function drawPlaceOverlay() {
  if (!placing) { if (crossUntil > tNow) crossUntil = 0; return; }
  const c = ctx, id = placing.id, x = Math.round(m.x), y = Math.round(m.y), ok = furnValid(placing.k, x, y, placing.rot), r = furnRect(id, x, y, placing.rot);
  c.save(); c.globalAlpha = 0.65; c.translate(r[0], r[1]); drawFurn(c, id, placing.rot); c.restore();
  c.save(); c.strokeStyle = ok ? '#35e06a' : '#ff3b3b'; c.lineWidth = 3; c.setLineDash([8, 5]); c.strokeRect(r[0], r[1], r[2], r[3]); c.restore();
  rr(200, 12, 560, 26, 8, '#000b'); txt('Place it anywhere you want  ·  click or Q = place  ·  R = rotate  ·  X = cancel', 480, 25, 13, '#fff');
  if (crossUntil > tNow) { c.save(); c.globalAlpha = Math.min(1, (crossUntil - tNow) * 1.2) * 0.85; c.strokeStyle = '#e01616'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(150, 70); c.lineTo(W - 150, H - 70); c.moveTo(W - 150, 70); c.lineTo(150, H - 70); c.stroke(); c.restore(); }
}
function houseSolids(up) {
  const a = [[0, 0, W, 196], HOUSE_STAIRS];
  placedIn(up ? 'house2' : 'house').forEach(o => a.push([o.x, o.y, o.d.w, o.d.h]));
  return a;
}
function houseInter(up) {
  const a = [{ x: 860, y: 275, r: 70, label: up ? 'Go downstairs' : 'Go upstairs', act() { goto(up ? 'house' : 'house2', 860, 280); } }];
  placedIn(up ? 'house2' : 'house').forEach(o => {
    const base = { x: o.cx, y: o.cy, r: Math.max(o.d.w, o.d.h) / 2 + 50 };
    if (o.id === 'couch') a.push(Object.assign(base, { label: 'Sit on the couch', sit: [o.cx, o.cy], couch: true }));
    else if (o.id === 'tv') a.push(Object.assign(base, { label: 'Use the TV (' + (tvOn ? 'on' : 'off') + ')', act() { tvMenuOpen(); } }));
    else if (o.id === 'washer') a.push(Object.assign(base, { label: 'Do the laundry', act() {
        const cl = ITEMS.filter(x => x.kind === 'cos' && S.owned[x.id]); if (!cl.length && !S.brushDirty) { toast('Nothing to wash right now'); return; }
        let best = 0; cl.forEach(x => { if (S.dirty[x.id]) { delete S.dirty[x.id]; S.cleanDays[x.id] = 1; } else S.cleanDays[x.id] = Math.min(9, (S.cleanDays[x.id] == null ? 0 : S.cleanDays[x.id]) + 1); best = Math.max(best, S.cleanDays[x.id]); });
        const msg = []; if (S.brushDirty) { S.brushDirty = false; S.brushColor = null; msg.push('The Cleaning Brush is clean again!'); }
        if (cl.length) msg.push('Clothes washed! Wash more to stay clean longer (now up to ' + best + ' day' + (best === 1 ? '' : 's') + ')');
        save(); toast(msg.join(' '));
      } }));
    else if (o.id === 'bath') a.push(Object.assign(base, { label: S.kids.length ? 'Give your kid a bath' : 'A bathtub (adopt a kid first)', act() { if (visiting) toast('Not your house!'); else if (!S.kids.length) toast('Adopt a lost kid to use the bathtub'); else kidMenu(0); } }));
    else if (SHELF_CAP[o.id]) a.push(Object.assign(base, { y: o.cy + 60, r: Math.max(o.d.w, 100) / 2 + 40, label: visiting ? 'Look at the shelf' : 'Display collectibles on the shelf', act() { if (visiting) { toast('Nice shelf!'); } else shelfOpen(o.k); } }));
    else if (o.id === 'chest' || o.id === 'lchest') a.push(Object.assign(base, { label: visiting ? 'This chest is locked' : 'Open the chest', act() { if (visiting) toast('It is locked!'); else chestOpen(o.k); } }));
    else if (o.id === 'piggy') a.push(Object.assign(base, { label: 'Shake the piggy bank', act() { toast('Clink clink! The piggy bank rattles'); } }));
    else if (o.id === 'bed') a.push(Object.assign(base, { label: P.sleep ? 'Get out of bed' : 'Sleep in the bed', act() { bedSleep(o.cx, o.cy); } }));
  });
  return a;
}
function drawHouseRoom(up) {
  const c = ctx, fl = up ? 'house2' : 'house';
  rect(0, 0, W, 200, up ? '#d9c8ea' : '#efd9b4'); rect(0, 190, W, 10, '#8a6a45'); rect(0, 200, W, 400, up ? '#a97d55' : '#b98b5a');
  c.strokeStyle = '#0002'; c.lineWidth = 2; for (let y = 240; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  [[290, 35], [590, 35]].forEach(w => { c.fillStyle = isNight ? '#1b2250' : '#bfe6ff'; c.fillRect(w[0], w[1], 90, 90); c.strokeStyle = '#6b4a2a'; c.lineWidth = 5; c.strokeRect(w[0], w[1], 90, 90); c.beginPath(); c.moveTo(w[0] + 45, w[1]); c.lineTo(w[0] + 45, w[1] + 90); c.moveTo(w[0], w[1] + 45); c.lineTo(w[0] + 90, w[1] + 45); c.stroke(); });
  c.fillStyle = up ? '#c98aa8' : '#c0675a'; c.beginPath(); c.ellipse(480, 400, 170, 70, 0, 0, 7); c.fill();
  for (let i = 0; i < 6; i++) rect(800, 100 + i * 24, 120, 22, i % 2 ? '#8a6a45' : '#a37c52'); c.strokeStyle = '#5a4025'; c.lineWidth = 3; c.strokeRect(800, 100, 120, 144);
  c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText(up ? 'stairs down' : 'stairs up', 860, 90);
  if (!up) { rect(430, 565, 100, 35, '#6b4a2a'); c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.fillText('exit', 480, 588); }
  placedIn(fl).sort((p, q) => p.y + p.d.h - (q.y + q.d.h)).forEach(o => { c.save(); c.translate(o.x, o.y); o.d.draw(c); c.restore(); });
  if (!curFl().length && !visiting) { c.fillStyle = '#fff'; c.font = '15px sans-serif'; c.textAlign = 'center'; c.fillText('An empty house. Buy furniture in the shop (Furniture tab), then press X here to place it.', 400, 330); }
}

const SC = {
  hub: {
    edges: { right: ['arcade', 45, 286, 262, 310], left: ['stadium', 915, 286, 262, 310], up: { x0: 450, x1: 510, act: () => openModal('buy', true) } },
    arrows: [
      { x: 480, y: 100, label: () => '↑ SHOP', act: () => openModal('buy', true) },
      { x: 862, y: 246, label: () => S.seen.arcade ? 'Arcade →' : '??? →', act: () => goto('arcade', 45, 286) },
      { x: 98, y: 246, label: () => S.seen.stadium ? '← Stadium' : '← ???', act: () => goto('stadium', 915, 286) },
      { x: 185, y: 556, label: () => S.seen.forest ? '↓ Forest' : '↓ ???', act: () => goto('forest', 480, 70) },
      { x: 775, y: 556, label: () => S.seen.beach ? '↓ Beach' : '↓ ???', act: () => goto('beach', 480, 70) },
    ],
    solids: [[382, 300, 196, 60], [400, 268, 160, 124], [425, 248, 110, 164], [450, 234, 60, 192], [265, 435, 40, 40], [655, 435, 40, 40], [365, 195, 40, 40], [555, 195, 40, 40], [40, 70, 36, 40], [900, 70, 36, 40], [40, 470, 36, 40], [900, 470, 36, 40]].slice(0, 5).concat([[8, 388, 120, 84]], HUB_TREES.map(t => [t[0] - 8, t[1] + 6, 16, 26]), HUB_LAMPS.map(l => [l[0] - 6, l[1] - 5, 12, 8])),
    portals: [{ x: 440, y: 578, w: 80, h: 22, lab: true }, { x: 36, y: 500, w: 64, h: 50, fly: 'neighborhood' }, { x: 130, y: 575, w: 110, h: 25, to: 'forest', sx: 480, sy: 70 }, { x: 720, y: 575, w: 110, h: 25, to: 'beach', sx: 480, sy: 70 }],
    inter: [
      { x: 480, y: 50, r: 64, label: 'Go to the Shop', act() { openModal('buy', true); } },
      { x: 480, y: 330, r: 150, label: 'Use the fountain (dyes)', act() { openModal('dye', false); } },
      { x: 915, y: 286, r: 60, label: 'Head to the Arcade', act() { goto('arcade', 45, 286); } },
      { x: 45, y: 286, r: 60, label: 'Head to the Stadium', act() { goto('stadium', 915, 286); } },
      { x: 247, y: 455, r: 34, label: 'Sit at the table', sit: [247, 455] },
      { x: 323, y: 455, r: 34, label: 'Sit at the table', sit: [323, 455] },
      { x: 637, y: 455, r: 34, label: 'Sit at the table', sit: [637, 455] },
      { x: 713, y: 455, r: 34, label: 'Sit at the table', sit: [713, 455] },
      { x: 347, y: 215, r: 34, label: 'Sit at the table', sit: [347, 215] },
      { x: 423, y: 215, r: 34, label: 'Sit at the table', sit: [423, 215] },
      { x: 537, y: 215, r: 34, label: 'Sit at the table', sit: [537, 215] },
      { x: 613, y: 215, r: 34, label: 'Sit at the table', sit: [613, 215] },
    ],
    draw() {
      rect(0, 0, W, H, '#5bb450'); HUB_FLOWERS.forEach(f => flowers(f[0], f[1]));
      ctx.fillStyle = '#d8c08a';
      [[450, 0, 60, 250], [0, 268, 320, 36], [640, 268, 320, 36], [140, 470, 200, 40], [140, 470, 80, 130], [620, 470, 200, 40], [740, 470, 80, 130]].forEach(p => ctx.fillRect(...p));
      ctx.fillStyle = '#bfc3cc'; ctx.beginPath(); ctx.arc(480, 330, 170, 0, 7); ctx.fill();
      ctx.strokeStyle = '#9a9eaa'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(480, 330, 170, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(480, 330, 100, 0, 7); ctx.stroke();
      drawFountain();
      cafeTable(285, 455); cafeTable(675, 455); cafeTable(385, 215); cafeTable(575, 215);
      HUB_LAMPS.forEach(l => lamp(l[0], l[1]));
      drawAirport();
      drawTrees('hub');
      glow(480, 330, 110, fountainColor(), 0.30 + 0.08 * Math.sin(tNow * 2));
    },
  },
  forest: {
    arrows: [{ x: 480, y: 44, label: () => '↑ Plaza', act: () => goto('hub', 185, 525) }],
    solids: [[94, 150, 12, 24], [214, 260, 12, 24], [324, 140, 12, 24], [614, 170, 12, 24], [754, 250, 12, 24], [854, 140, 12, 24], [144, 400, 12, 24], [394, 420, 12, 24], [594, 430, 12, 24], [794, 470, 12, 24], [294, 320, 12, 24], [694, 360, 12, 24]],
    portals: [{ x: 440, y: 0, w: 80, h: 22, to: 'hub', sx: 185, sy: 525 }],
    inter: [gather(470, 300, 'Pick mushrooms'), gather(190, 520, 'Pick mushrooms'), gather(830, 300, 'Pick mushrooms')],
    draw() {
      rect(0, 0, W, H, '#2f6b3a'); rect(440, 0, 80, 300, '#6b5a3a'); rect(380, 280, 200, 40, '#6b5a3a');
      drawTrees('forest');
      SC.forest.inter.forEach(g => { ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.fillText(g.cd > tNow ? '·' : '🍄', g.x, g.y); });
      chests.forEach(c => { const x = c.x, y = c.y, tw = 0.6 + 0.4 * Math.sin(tNow * 3 + c.t); glow(x, y - 6, 30, '#ffd23f', 0.25 * tw); ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(x, y + 12, 16, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8b5a2b'; ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 14, y - 4, 28, 16, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#a8702f'; ctx.beginPath(); ctx.moveTo(x - 14, y - 4); ctx.quadraticCurveTo(x, y - 20, x + 14, y - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 3, y - 12, 6, 24); ctx.fillStyle = '#fff3a0'; ctx.fillRect(x - 2, y - 2, 4, 5); ctx.fillStyle = '#fff'; ctx.globalAlpha = tw; ctx.fillRect(x + 8, y - 20 - tw * 3, 2, 2); ctx.globalAlpha = 1; });
      shadowTxt('The Whispering Forest', 480, 560, 18, '#cfe');
    },
  },
  beach: {
    arrows: [{ x: 480, y: 44, label: () => '↑ Plaza', act: () => goto('hub', 775, 525) }],
    solids: [[114, 120, 12, 24], [814, 110, 12, 24], [0, 400, W, 200]].concat(BEACH_TREES.map(t => [t[0] - 6, t[1], 12, 24])),
    portals: [{ x: 440, y: 0, w: 80, h: 22, to: 'hub', sx: 775, sy: 525 }],
    inter: [],
    draw() {
      rect(0, 0, W, H, '#f3d9a0'); rect(0, 400, W, 200, '#2d9cdb');
      ctx.strokeStyle = '#fff8'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 410 + i * 24 + Math.sin(x / 40 + tNow * 2 + i) * 4); ctx.stroke(); }
      rect(440, 0, 80, 300, '#e6c987');
      [[120, 120], [820, 110]].forEach(p => { rect(p[0] - 5, p[1], 10, 60, '#8b5a2b'); ctx.fillStyle = '#2e9e4f'; for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.ellipse(p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 10, 26, 7, a * 0.5, 0, 7); ctx.fill(); } });
      drawTrees('beach');
      shells.forEach(drawShell);
      shadowTxt('Sunny Shores', 480, 380, 18, '#2a2a2a');
    },
  },
  house: { arrows: [], get solids() { return houseSolids(false); }, get portals() { const h = (visiting && visiting.h) || S.house || { s: 'beach', x: 200, y: 264 }; return [{ x: 430, y: 560, w: 100, h: 40, to: h.s, sx: h.x, sy: h.y + 88 }]; }, get inter() { return houseInter(false); }, draw() { drawHouseRoom(false); } },
  house2: { arrows: [], get solids() { return houseSolids(true); }, portals: [], get inter() { return houseInter(true); }, draw() { drawHouseRoom(true); } },
  arcade: {
    edges: { left: ['hub', 905, 286] },
    arrows: [
      { x: 70, y: 300, label: () => '← Plaza', act: () => goto('hub', 905, 286) },
      { x: 480, y: 556, label: () => '↓ Exit', act: () => goto('hub', 900, 286) },
    ],
    solids: [[200, 110, 100, 130], [430, 110, 100, 130], [660, 110, 100, 130]],
    portals: [{ x: 430, y: 575, w: 100, h: 25, to: 'hub', sx: 900, sy: 286 }],
    inter: [
      { x: 250, y: 275, r: 50, label: 'Play Bubble Survival', act() { startGame(Bubble()); } },
      { x: 480, y: 275, r: 50, label: 'Play Mars Invaders', act() { startGame(Mars()); } },
      { x: 710, y: 275, r: 50, label: 'Play Streamer Rage', act() { startGame(Streamer()); } },
    ],
    draw() {
      rect(0, 0, W, H, '#1a1033'); ctx.strokeStyle = '#ff2fd633'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      shadowTxt('ARCADE HUB', 480, 50, 30, '#ff7ae8');
      [[200, 'BUBBLE', '#4dd8ff'], [430, 'MARS', '#ff6a3d'], [660, 'RAGE', '#a3ff5c']].forEach(c => {
        rect(c[0], c[0] === 430 ? 110 : 110, 100, 130, '#2b2250'); rect(c[0] + 10, 124, 80, 56, '#000'); rect(c[0] + 14, 128, 72, 48, c[2] + '55');
        shadowTxt(c[1], c[0] + 50, 150, 13, c[2]); rect(c[0] + 6, 196, 88, 8, '#0006'); ctx.fillStyle = '#ff3d3d'; ctx.beginPath(); ctx.arc(c[0] + 30, 214, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(c[0] + 66, 214, 6, 0, 7); ctx.fill();
      });
    },
  },
  stadium: {
    edges: { right: ['hub', 55, 286] },
    arrows: [
      { x: 890, y: 300, label: () => 'Plaza →', act: () => goto('hub', 55, 286) },
      { x: 480, y: 556, label: () => '↓ Exit', act: () => goto('hub', 60, 286) },
    ],
    solids: [],
    portals: [{ x: 430, y: 575, w: 100, h: 25, to: 'hub', sx: 60, sy: 286 }],
    inter: [
      { x: 480, y: 340, r: 64, label: 'Play Baseball (Baseball Challenge)', act() { startGame(Baseball()); } },
      { x: 480, y: 150, r: 50, label: 'Play Baseball (Baseball Challenge)', act() { startGame(Baseball()); } },
    ],
    draw() {
      rect(0, 0, W, H, '#3f9b45'); rect(0, 0, W, 90, '#6b4a8c');
      for (let i = 0; i < 90; i++) { ctx.fillStyle = ['#ffd23f', '#ff6b6b', '#4dd8ff', '#fff'][i % 4]; ctx.fillRect((i * 37) % W, 20 + ((i * 53) % 60), 6, 6); }
      shadowTxt('STADIUM', 480, 40, 28, '#fff');
      ctx.fillStyle = '#c9a26b'; ctx.beginPath(); ctx.moveTo(480, 150); ctx.lineTo(720, 340); ctx.lineTo(480, 530); ctx.lineTo(240, 340); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4aa84f'; ctx.beginPath(); ctx.moveTo(480, 200); ctx.lineTo(660, 340); ctx.lineTo(480, 480); ctx.lineTo(300, 340); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; [[480, 150], [720, 340], [240, 340]].forEach(b => ctx.fillRect(b[0] - 9, b[1] - 9, 18, 18));
      ctx.beginPath(); ctx.moveTo(470, 330 - 4); ctx.lineTo(490, 326); ctx.lineTo(494, 340); ctx.lineTo(480, 352); ctx.lineTo(466, 340); ctx.closePath(); ctx.fill();
      for (const b of [[480, 345], [480, 150]]) { // Q spots: stand on the base and press Q to bat
        const pu = 0.5 + 0.5 * Math.sin(tNow * 3); glow(b[0], b[1], 46 + pu * 8, '#ffe066', 0.55); ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b[0], b[1], 24 + pu * 3, 0, 7); ctx.stroke();
        rr(b[0] - 50, b[1] - 52 - pu * 3, 100, 24, 12, '#000b', '#ffe066'); txt('Q: Play Baseball', b[0], b[1] - 40 - pu * 3, 12, '#fff');
      }
    },
  },
};

const pukes = []; let pukeT = 0;
let passOut = 0, couchT = 0, couchN = 0, dayT = 0; // dayT: seconds into the current day or night (each lasts 3 minutes)
/* ---- Night monsters: zombies, ghosts and guard dogs chase you outside at night. If one catches you, you faint for a few seconds. ---- */
const MON = { zombie: { sp: 70, r: 16 }, ghost: { sp: 95, r: 15 }, dog: { sp: 130, r: 14 } };
const MON_SCENES = ['hub', 'forest', 'beach', 'arcade', 'stadium', 'lab'];
const canSwing = sc => MON_SCENES.includes(sc) || ['neighborhood', 'neighborhood2', 'neighborhood3', 'park', 'parking'].includes(sc); // weapons work in the Neighborhood and Park too
const monsters = [], mines = [], booms = [], planted = []; let monSpawnT = 0, invuln = 0, deadT = 0, mineScene = null;
function updateMonsters(dt) {
  if (downT > 0 && P.dead) { downT -= dt; if (downT <= 0) { downT = 0; losePoints(); deathFx = { ph: 'out', t: 0 }; } }
  if (deathFx) { deathFx.t += dt; if (deathFx.ph === 'out' && deathFx.t >= 0.9) { respawnInBed(); deathFx.ph = 'in'; deathFx.t = 0; } else if (deathFx.ph === 'in' && deathFx.t >= 1.6) { P.sleep = false; deathFx = null; invuln = 4; toast('You wake up in your bed. Careful out there!'); } }
  if (invuln > 0) invuln -= dt; if (swingCd > 0) swingCd -= dt; if (swingFx) { swingFx.t += dt; if (swingFx.t > 0.25) swingFx = null; }
  monsters.forEach(mo => { if (mo.hurt > 0) mo.hurt -= dt; });
  if (P.dead && deadT > 0) { deadT -= dt; if (deadT <= 0) { P.dead = false; invuln = 5; toast('You wake up! Run!'); } }
  for (let i = booms.length - 1; i >= 0; i--) { booms[i].t += dt; if (booms[i].t > 0.7) booms.splice(i, 1); }
  const inLab = scene === 'lab';
  if (inLab) { mines.length = 0; mineScene = null; }
  if (!inLab && (!isNight || !MON_SCENES.includes(scene))) { monsters.length = 0; mines.length = 0; mineScene = null; monSpawnT = 0; return; }
  if (modal || mapOpen || tpOpen || peek) return; // monsters and mines wait while a menu (shop, map...) is open, so you cannot die while shopping
  if (!inLab && mineScene !== scene) { // landmines are buried on the ground at night (they blink red)
    mineScene = scene; mines.length = 0; const sc0 = SC[scene];
    for (let n = 0, t = 0; n < 5 && t < 200; t++) { const x = rand(40, W - 40), y = rand(130, H - 40); if (Math.hypot(x - P.x, y - P.y) > 160 && !(sc0.solids || []).some(sd => Math.hypot(x - clamp(x, sd[0], sd[0] + sd[2]), y - clamp(y, sd[1], sd[1] + sd[3])) < 30)) { mines.push({ x, y, s: scene, t: Math.random() * 6 }); n++; } }
  }
  for (let i = mines.length - 1; i >= 0; i--) { const mi = mines[i]; mi.t += dt; if (invuln <= 0 && !P.dead && Math.hypot(P.x - mi.x, P.y - mi.y) < P.r + 8) { booms.push({ x: mi.x, y: mi.y, s: scene, t: 0 }); mines.splice(i, 1); startDeath(); toast('BOOM! You stepped on a landmine! You faint...'); monsters.length = 0; } }
  for (let i = monsters.length - 1; i >= 0; i--) if (monsters[i].s !== scene) monsters.splice(i, 1);
  monSpawnT += dt;
  if (!inLab && monsters.length < 4 && monSpawnT >= 4) { monSpawnT = 0; for (let t = 0; t < 20; t++) { const x = Math.random() < 0.5 ? rand(30, W - 30) : (Math.random() < 0.5 ? 30 : W - 30), y = Math.random() < 0.5 ? rand(120, H - 30) : (Math.random() < 0.5 ? 120 : H - 30); if (Math.hypot(x - P.x, y - P.y) > 280) { monsters.push({ k: pickRand(['zombie', 'ghost', 'dog']), x, y, s: scene, t: Math.random() * 9 }); break; } } }
  for (let i = planted.length - 1; i >= 0; i--) { const pl = planted[i]; pl.t += dt; if (!pl.armed && Math.hypot(P.x - pl.x, P.y - pl.y) > 40) pl.armed = true; if (pl.armed && pl.s === scene && !P.dead && !deathFx && invuln <= 0 && Math.hypot(P.x - pl.x, P.y - pl.y) < P.r + 8) { booms.push({ x: pl.x, y: pl.y, s: scene, t: 0 }); planted.splice(i, 1); startDeath(); toast('BOOM! You stepped on your own landmine!'); monsters.length = 0; continue; } const j = monsters.findIndex(mo => mo.s === pl.s && Math.hypot(mo.x - pl.x, mo.y - pl.y) < MON[mo.k].r + 10); if (j >= 0) { monsters.splice(j, 1); booms.push({ x: pl.x, y: pl.y, s: pl.s, t: 0 }); planted.splice(i, 1); toast('BOOM! Your landmine blew up a monster!'); } }
  if (blazeOn() && !P.dead) for (let i = monsters.length - 1; i >= 0; i--) { // Blaze Orange sets close monsters on fire
    const mo = monsters[i]; if (Math.hypot(P.x - mo.x, P.y - mo.y) < 120 && !(mo.burn > 0)) mo.burn = 2.5; if (!(mo.burn > 0)) continue;
    mo.burn -= dt; mo.hp = (mo.hp == null ? 1 : mo.hp) - dt / 2.5;
    if (mo.hp <= 0.001) { monsters.splice(i, 1); booms.push({ x: mo.x, y: mo.y, s: scene, t: 0.35 }); toast('A ' + (mo.k === 'dog' ? 'guard dog' : mo.k) + ' burned up!'); }
  }
  for (const mo of monsters) {
    mo.t += dt; if (P.dead || P.sit && false) continue;
    const d = Math.hypot(P.x - mo.x, P.y - mo.y) || 1, sp = MON[mo.k].sp;
    mo.x += (P.x - mo.x) / d * sp * dt; mo.y += (P.y - mo.y) / d * sp * dt; mo.look = P.x > mo.x ? 1 : -1;
    if (invuln <= 0 && !P.dead && !(inLab && S.god) && d < P.r + MON[mo.k].r) { startDeath(); toast(mo.k === 'zombie' ? 'A zombie got you! You faint...' : mo.k === 'ghost' ? 'A ghost spooked you! You faint...' : 'A guard dog got you! You faint...'); monsters.length = 0; }
  }
}
function drawMine(mi) { const c = ctx; c.save(); c.translate(mi.x, mi.y); c.fillStyle = '#2a2a30'; c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 10, 6, 0, 0, 7); c.fill(); c.stroke(); const on = Math.sin(mi.t * 5) > 0; c.fillStyle = on ? '#ff2020' : '#661010'; c.beginPath(); c.arc(0, -2, 2.5, 0, 7); c.fill(); if (on) { c.globalAlpha = 0.35; c.fillStyle = '#ff4040'; c.beginPath(); c.arc(0, -2, 8, 0, 7); c.fill(); } c.restore(); }
function drawBoom(b) { const c = ctx, k = b.t / 0.7; c.save(); c.globalAlpha = 1 - k; c.fillStyle = '#ffb02e'; c.beginPath(); c.arc(b.x, b.y, 12 + k * 46, 0, 7); c.fill(); c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(b.x, b.y, 6 + k * 24, 0, 7); c.fill(); c.restore(); }
function drawMonster(mo) {
  const c = ctx, k = mo.k, bob = Math.sin(mo.t * 6) * 2, l = mo.look || 1; c.save(); c.translate(mo.x, mo.y + bob);
  c.fillStyle = '#0005'; c.beginPath(); c.ellipse(0, 16, 15, 5, 0, 0, 7); c.fill();
  if (k === 'zombie') {
    c.fillStyle = '#6b8e4e'; c.strokeStyle = '#2d4a1e'; c.lineWidth = 2; c.beginPath(); c.roundRect(-11, -12, 22, 28, 8); c.fill(); c.stroke();
    c.fillStyle = '#7da35b'; c.beginPath(); c.arc(0, -17, 11, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#111'; c.lineWidth = 2; for (const sx of [-4, 4]) { c.beginPath(); c.moveTo(sx - 2.5, -20); c.lineTo(sx + 2.5, -15); c.moveTo(sx + 2.5, -20); c.lineTo(sx - 2.5, -15); c.stroke(); }
    c.fillStyle = '#6b8e4e'; c.fillRect(l * 10, -8 + Math.sin(mo.t * 6) * 2, l * 16, 6); c.fillStyle = '#7a5a3a'; c.fillRect(-8, 2, 16, 8);
  } else if (k === 'ghost') {
    c.globalAlpha = 0.72 + 0.12 * Math.sin(mo.t * 4); c.fillStyle = '#eaf2ff'; c.strokeStyle = '#9fb4e0'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-13, 16); c.lineTo(-13, -6); c.arc(0, -6, 13, Math.PI, 0); c.lineTo(13, 16); for (let i = 0; i < 4; i++) c.lineTo(13 - (i + 1) * 6.5, 16 + (i % 2 ? 0 : 5)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#223'; c.beginPath(); c.ellipse(-5, -6, 2.6, 4, 0, 0, 7); c.ellipse(5, -6, 2.6, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 4, 3, 4.5, 0, 0, 7); c.fill();
  } else {
    c.scale(l, 1); c.fillStyle = '#5a3a1e'; c.strokeStyle = '#2b1608'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-16, -6, 28, 16, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(14, -6, 9, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(10, -13); c.lineTo(12, -22); c.lineTo(17, -13); c.fill(); c.stroke();
    c.fillRect(-13, 8, 4, 9 + Math.sin(mo.t * 12) * 3); c.fillRect(7, 8, 4, 9 - Math.sin(mo.t * 12) * 3);
    c.strokeStyle = '#5a3a1e'; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, -2); c.lineTo(-22, -10 + Math.sin(mo.t * 10) * 3); c.stroke();
    c.fillStyle = '#ff3030'; c.beginPath(); c.arc(17, -8, 2, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(17, -2, 3, 3);
  }
  c.restore();
}
let deathFx = null;
let downT = 0;
function losePoints() { if (S.tmBackup == null) S.points = Math.max(0, S.points - 100); toast('You lost 100 AFK points'); save(); }
let rchair = null; // the rocking chair made with the special ability: { x, y, s }
function healNow() { // the rocking chair fixes you straight away
  let did = false;
  if (S.sick) { S.sick = false; S.sickClock = 0; did = true; }
  if (P.dead) { P.dead = false; downT = 0; deathFx = null; P.sleep = false; did = true; }
  invuln = Math.max(invuln || 0, 3);
  toast(did ? 'The rocking chair fixes you right up! You feel great' : 'Rock, rock, rock... you are already in perfect health');
}
function gotRevived() { if (!P.dead || downT <= 0) return; downT = 0; P.dead = false; invuln = 5; toast('A friend revived you! No points lost'); }
function startDeath() {
  if (S.god) return;
  if (isOn('charm') && Math.random() < 0.3) { invuln = 2; setTimeout(() => toast('Your Guardian Charm glows! You shrugged it off'), 0); return; }
  if (fanOn && S.owned.fan) { fanHits++; if (fanHits < 5) { invuln = 2; setTimeout(() => toast('Ow! The fan protects you (' + (5 - fanHits) + ' more hits and you go down)'), 0); return; } fanHits = 0; } // alone: you lose 100 points and wake in your bed. With other players nearby they have 25 seconds to revive you
  P.dead = true; P.zz = false; P.sit = false; P.sleep = false; P.moving = false; keys = {}; deadT = 0; monsters.length = 0;
  if (remotes.size > 0) { downT = 25; toast('You are down! Another player can revive you (25 seconds)'); } else { losePoints(); deathFx = { ph: 'out', t: 0 }; }
}
function respawnInBed() { // you wake up in your own bed (or at the plaza if you have no bed yet)
  for (const fl of ['house', 'house2']) { const bed = S.house && placedIn(fl, S.fl).find(o => o.id === 'bed'); if (bed) { goto(fl, bed.cx, bed.cy + 14); P.x = bed.cx; P.y = bed.cy + 14; P.dead = false; P.sleep = true; return; } }
  goto('hub', 480, 440); P.dead = false; P.sleep = true;
}
function drawDeathFade() { if (!deathFx) return; const a = deathFx.ph === 'out' ? Math.min(1, deathFx.t / 0.9) : Math.max(0, 1 - deathFx.t / 1.6); if (a <= 0) return; const c = mainCtx; c.save(); c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
let swingCd = 0, swingFx = null;
function swing() {
  if (swingCd > 0) return; swingCd = 0.35; swingFx = { t: 0, look: P.look || 1 };
  const need = weaponHits();
  for (let i = monsters.length - 1; i >= 0; i--) {
    const mo = monsters[i]; if (mo.s !== scene || Math.hypot(mo.x - P.x, mo.y - P.y) > 78) continue;
    mo.hp = (mo.hp == null ? 1 : mo.hp) - 1 / need; mo.hurt = 0.25;
    const d = Math.hypot(mo.x - P.x, mo.y - P.y) || 1; mo.x += (mo.x - P.x) / d * 26; mo.y += (mo.y - P.y) / d * 26;
    if (mo.hp <= 0.001) { monsters.splice(i, 1); booms.push({ x: mo.x, y: mo.y, s: scene, t: 0.35 }); toast('You defeated the ' + (mo.k === 'dog' ? 'guard dog' : mo.k) + '!'); }
  }
  if (!labBackup && S.tmBackup == null && scene !== 'jail' && S.weapon && S.owned['w_' + S.weapon]) { // hitting a blob with a weapon = JAIL
    let victim = null; const near = o => Math.hypot(o.x - P.x, o.y - P.y) < 72;
    remotes.forEach(r => { if (!victim && near(r)) victim = r.name || 'a player'; });
    bots.forEach(b => { if (!victim && b.scene === scene && near(b)) victim = b.name || 'a blob'; });
    if (!victim && isNH(scene)) NPCS.forEach(n => { if (!victim && npcArea(n) === scene && near(n)) victim = n.name; });
    let fine = JAIL_FINE; if (!victim) animals.forEach(a => { if (!victim && a.s === scene && near(a)) { victim = 'the ' + ANIMALS[a.k].n; fine = JAIL_FINE_ANIMAL; } });
    if (victim) arrest(victim, fine);
  }
}
/* ---------------- Jail: hit a blob or an animal with a weapon and you go to jail ---------------- */
const JAIL_FINE = 500, JAIL_FINE_ANIMAL = 10000, JAIL_PAY = 10, JAIL_ROUND = 20, JAIL_KEYS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyM'], JAIL_LET = 'ZXCVBM';
const inJail = () => scene === 'jail';
S.jailOn = !!(S.jailOn || S.jailLeft > 0); delete S.jailLeft; S.fineOwed = Math.max(0, Math.min(1e6, +S.fineOwed || 0));
const J = { code: [], buf: [], hist: [], t: JAIL_ROUND, esc: null, base: 0, bend: 0, fails: 0, guard: false };
const JAIL_MAX_FAILS = 10;
function jailFail(msg) { // a wrong code or a lock change is one failed attempt; after 10 the guards let you out
  J.fails++; if (J.fails >= JAIL_MAX_FAILS) { J.guard = true; J.esc = { t: 0 }; J.buf = []; J.hist = []; toast('10 attempts! The guards feel sorry for you...'); return true; } return false;
}
function jailNew(msg) { J.code = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6)); J.buf = []; J.hist = []; J.t = JAIL_ROUND; if (msg) toast(msg); }
/* ---- Police: a patrol car pulls up. Mash the 5 key for 30 seconds; whoever presses more wins ---- */
let cop = null; const COP_FIGHT = 30;
function arrest(victim, fine) {
  if (cop || inJail() || S.jailOn) return; fine = fine || JAIL_FINE;
  if (drive) exitDrive(true); if (idad) { idad = null; P.sit = false; } keys = {}; closeModal && closeModal(); mapOpen = false;
  cop = { ph: 'arrive', t: 0, me: 0, ai: 0, victim, fine, aiF: 0 }; toast('POLICE! You hit ' + victim + ' with your weapon!');
}
function copPress() { if (cop && cop.ph === 'fight') cop.me++; }
window.addEventListener('keydown', e => { if (!cop) return; e.stopImmediatePropagation(); e.preventDefault(); if ((e.code === 'Digit5' || e.code === 'Numpad5') && !e.repeat) copPress(); }, true);
cv.addEventListener('pointerdown', () => { if (cop) copPress(); });
function copTick(dt) {
  const k = cop; k.t += dt;
  if (k.ph === 'arrive' && k.t >= 3) { k.ph = 'fight'; k.t = 0; }
  else if (k.ph === 'fight') { const rate = 3.4 + 1.4 * Math.sin(k.t * 1.3) + 0.8 * Math.sin(k.t * 3.7 + 1); k.aiF += Math.max(0.8, rate) * dt; k.ai = Math.floor(k.aiF); if (k.t >= COP_FIGHT) { k.ph = k.me > k.ai ? 'win' : 'lose'; k.t = 0; } }
  else if (k.ph === 'win' && k.t >= 3.2) { cop = null; toast('You won! No fine, no jail. Be nice to the animals and blobs!'); }
  else if (k.ph === 'lose' && k.t >= 4.2) { const v = k.victim, f = k.fine; cop = null; arrestNow(v, f); }
}
function drawCop() {
  const c = ctx, k = cop, t = k.t, ph = k.ph, flash = Math.sin(tNow * 18 + k.t * 18) > 0; tNow += 0.016;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1f4a'); g.addColorStop(0.5, '#4b3b6e'); g.addColorStop(1, '#2a2a33'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  rect(0, 300, W, 200, '#3a3b44'); for (let x = 0; x < W; x += 90) rect(x, 398, 50, 6, '#e8d36a'); rect(0, 290, W, 12, '#8c8c96');
  for (let x = 60; x < W; x += 220) { rect(x, 120, 6, 180, '#222'); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x + 3, 118, 9, 0, 7); c.fill(); }
  let carX = -160, copX = 330, meX = 660, lk = -1;
  if (ph === 'arrive') { const u = Math.min(1, t / 1.6), e = 1 - Math.pow(1 - u, 3); carX = -160 + (300 + 160) * e; copX = carX + 90 + Math.max(0, Math.min(1, (t - 1.7) / 0.8)) * 70; }
  else { carX = 300; copX = 400; }
  if (ph === 'win') { carX = 300 + Math.max(0, t - 1.6) * 520; copX = 400; }
  if (ph === 'lose') { const u = Math.max(0, t - 1.4); if (u > 0) { meX = Math.max(carX + 10, 660 - u * 300); } if (t > 2.6) { carX = 300 + (t - 2.6) * 520; meX = carX; } }
  // police car
  c.save(); c.translate(carX, 420); c.scale(1.9, 1.9); drawCar(0, 0, 1, '#f3f5ff', true); rect(-18, -34, 36, 8, '#222'); c.fillStyle = flash ? '#ff2b3a' : '#5a1017'; c.fillRect(-18, -34, 18, 8); c.fillStyle = flash ? '#2c4bff' : '#10185a'; c.fillRect(0, -34, 18, 8); c.restore();
  if (flash) { c.fillStyle = 'rgba(255,40,60,0.10)'; c.fillRect(0, 0, W / 2, H); } else { c.fillStyle = 'rgba(60,90,255,0.10)'; c.fillRect(W / 2, 0, W / 2, H); }
  // officer
  if (!(ph === 'arrive' && t < 1.7) && !(ph === 'lose' && t > 2.6) && !(ph === 'win' && t > 1.6)) { c.save(); c.translate(copX, 440); if (ph === 'win') c.rotate(Math.sin(t * 8) * 0.12); txt('\uD83D\uDC6E', 0, 0, 56, '#fff'); c.restore(); }
  // you
  if (!(ph === 'lose' && t > 2.6)) drawBlob(c, meX, 450, P.r, Object.assign(meLook(), { t: tNow * 3, moving: ph === 'lose' && t > 1.4 && t < 2.6, look: lk }));
  shadowTxt(S.name || 'You', meX, 408, 13, '#ffd23f');
  if (ph === 'arrive' && t > 2) { rr(270, 330, 250, 40, 14, '#fff', '#222'); txt(copAddress(), 395, 351, 20, '#222'); }
  if (ph === 'arrive') { shadowTxt('\uD83D\uDEA8 POLICE! \uD83D\uDEA8', 480, 60, 34, '#ff6b7a'); txt('You hit ' + k.victim + ' with your weapon!', 480, 100, 18, '#fff'); }
  if (ph === 'fight') {
    const left = Math.max(0, COP_FIGHT - t), tot = Math.max(1, k.me + k.ai), frac = k.me / tot;
    shadowTxt('MASH THE 5 KEY!', 480, 40, 36, '#ffd23f'); txt('Press 5 more times than the officer in 30 seconds or you go to jail!  (phone: tap the screen)', 480, 76, 15, '#fff');
    rr(140, 96, 680, 34, 17, '#000a', '#fff'); rect(146, 102, 668, 22, '#c22'); rect(146, 102, 668 * (k.me + k.ai ? frac : 0.5), 22, '#2ecc71'); rect(478, 98, 4, 30, '#fff');
    txt('YOU: ' + k.me, 220, 143, 20, '#7dffa8'); txt('OFFICER: ' + k.ai, 740, 143, 20, '#ff8a8a'); shadowTxt(Math.ceil(left) + 's', 480, 160, 30, left < 6 ? '#ff5d6c' : '#fff');
    if (Math.floor(tNow * 6) % 2 === 0) shadowTxt('5', 480, 250, 80, '#ffd23f');
  }
  if (ph === 'win') { shadowTxt('YOU WIN!', 480, 80, 52, '#7dffa8'); txt('You pushed the officer back. You are free!', 480, 125, 20, '#fff'); }
  if (ph === 'lose') { shadowTxt('THE OFFICER WINS', 480, 80, 44, '#ff6b7a'); txt('You and the officer: ' + k.me + ' to ' + k.ai + '. Off to jail you go...', 480, 122, 18, '#fff'); if (t > 2.6) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (t - 3) / 1.1) + ')'; c.fillRect(0, 0, W, H); } }
}
function arrestNow(victim, fine) {
  fine = fine || JAIL_FINE; if (drive) exitDrive(true); if (idad) { idad = null; P.sit = false; }
  S.jailOn = true; J.esc = null; J.bend = 0; J.fails = 0; J.guard = false; jailNew();
  if (S.points >= fine) { S.points -= fine; toast('You hit ' + victim + ' with your weapon! You are going to JAIL. Fine paid: ' + fine + ' points'); }
  else { S.fineOwed += fine; S.fineRate = Math.max(S.fineRate || 0, JAIL_PAY, Math.ceil(fine / 50)); toast('You hit ' + victim + ' with your weapon! JAIL! You cannot pay the ' + fine + ' point fine yet, so you will pay ' + S.fineRate + ' points every second until it is paid'); }
  save(); closeModal && closeModal(); mapOpen = false; goto('jail', 480, 360); J.base = S.points;
}
let jailPayT = 0;
function jailTick(dt) {
  if (S.fineOwed > 0 && !labBackup) { jailPayT += dt; if (jailPayT >= 1) { jailPayT = 0; const pay = Math.min(S.fineOwed, S.fineRate || JAIL_PAY, Math.floor(S.points)); if (pay > 0) { S.points -= pay; S.fineOwed -= pay; if (S.fineOwed <= 0) { S.fineOwed = 0; S.fineRate = 0; toast('Your fine is all paid off!'); } save(); } } }
  if (!inJail()) return;
  if (!J.code.length) { jailNew(); J.base = S.points; }
  if (S.points > J.base) S.points = J.base; else J.base = S.points; // no earning money in jail
  if (J.esc) { J.esc.t += dt; if (J.esc.t >= 4.6) { J.esc = null; S.jailOn = false; J.code = []; J.guard = false; save(); goto('hub', 480, 470); toast('You ESCAPED FROM PRISON! Stay out of trouble!'); } return; }
  J.bend = Math.max(0, J.bend - 0.15 * dt);
  J.t -= dt; if (J.t <= 0) { if (!jailFail()) jailNew('The guards changed the lock! New secret code. You have ' + JAIL_ROUND + ' seconds. Attempts used: ' + J.fails + ' / ' + JAIL_MAX_FAILS); }
}
function jailKey(code) {
  const k = JAIL_KEYS.indexOf(code); if (k < 0) return; J.buf.push(k);
  if (J.buf.length < J.code.length) return;
  const g = J.buf.slice(); J.buf = []; let exact = 0; const cc = Array(6).fill(0), gc = Array(6).fill(0);
  g.forEach((v, i) => { if (v === J.code[i]) exact++; else { cc[J.code[i]]++; gc[v]++; } });
  let wrongSpot = 0; for (let i = 0; i < 6; i++) wrongSpot += Math.min(cc[i], gc[i]);
  if (exact === J.code.length) { J.esc = { t: 0 }; J.hist = []; toast('CLICK! The lock opened!'); return; }
  if (jailFail()) return; J.hist.unshift({ g, exact, wrongSpot }); if (J.hist.length > 4) J.hist.pop();
}
window.addEventListener('keydown', e => { if (scene !== 'jail' || !S.jailOn || J.esc || e.ctrlKey || e.metaKey || e.altKey) return; if (JAIL_KEYS.includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) jailKey(e.code); } else if (e.code === 'Digit5' || e.code === 'Numpad5') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { J.bend = Math.min(1, J.bend + 0.04); if (J.bend >= 1) { J.esc = { t: 0 }; J.buf = []; J.hist = []; toast('The bars are bent wide enough to squeeze through!'); } } } }, true);
SC.jail = {
  arrows: [], edges: {}, portals: [], solids: [[50, 300, 210, 90], [700, 268, 60, 70]], inter: [],
  draw() {
    const c = ctx, e = J.esc, et = e ? e.t : 0;
    if (e) { // ESCAPE CUTSCENE: the bars bend, the blob climbs out the window
      c.save(); if (et < 1.6) c.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
      if (et > 1.6) { const u = Math.min(1, (et - 1.6) / 2.2); P.x = 480; P.y = 360 - 250 * u; P.look = 1; } else { P.x = 480; P.y = 360; }
    }
    rect(0, 0, W, H, '#2b2d36');
    for (let y = 0; y < 270; y += 24) for (let x = (y / 24) % 2 ? 0 : -30; x < W; x += 60) { rect(x + 1, y + 1, 58, 22, '#4a4d5c'); }
    rect(0, 262, W, 12, '#1d1f26'); rect(0, 274, W, 326, '#6f717c'); for (let x = 0; x < W; x += 80) rect(x, 274, 2, 326, '#5a5c66');
    rect(370, 40, 220, 150, e && et > 1.6 ? '#fff6c8' : '#9fd0ff'); c.strokeStyle = '#222'; c.lineWidth = 6; c.strokeRect(370, 40, 220, 150);
    const bend = e ? Math.max(J.bend, Math.min(1, et / 1.5)) : J.bend; c.lineWidth = 8; for (let x = 405; x < 590; x += 38) { c.beginPath(); c.moveTo(x, 40); c.quadraticCurveTo(x + (x < 480 ? -1 : 1) * 46 * bend, 115, x, 190); c.stroke(); }
    c.lineWidth = 1; for (let x = 30; x < W; x += 48) rect(x, 230, 8, 44, '#1b1b1b'); rect(0, 226, W, 8, '#1b1b1b');
    rect(50, 300, 210, 90, '#8a6a45'); rect(56, 306, 198, 36, '#dfe9ff'); rect(56, 342, 198, 44, '#9a5a5a'); // bunk bed
    rect(700, 268, 60, 70, '#c9ccd6'); rect(708, 276, 44, 22, '#e8ebf2'); rect(716, 306, 28, 26, '#9aa0b0'); // toilet
    rr(380, 6, 200, 30, 8, '#000c', '#ffd23f'); txt('\uD83D\uDD12 JAIL', 480, 21, 20, '#ffd23f');
    if (e) { c.restore(); if (Math.sin(et * 14) > 0) { c.fillStyle = '#ff000030'; c.fillRect(0, 0, W, H); } txt(J.guard ? 'THE GUARDS LET YOU OUT!' : 'ESCAPING FROM PRISON!', 480, 90, 30, '#fff'); if (et > 3.7) { c.fillStyle = 'rgba(255,255,255,' + Math.min(1, (et - 3.7) / 0.8) + ')'; c.fillRect(0, 0, W, H); } return; }
    // secret code panel
    rr(200, 446, 560, 148, 14, '#000d', '#ffd23f');
    txt('Crack the secret code with Z X C V B M  \u00B7  or SPAM the 5 key to bend the bars!', 480, 462, 14, '#ffd23f');
    for (let i = 0; i < J.code.length; i++) { const x = 400 + (i - 1.5) * 44; rr(x - 18, 474, 36, 36, 8, '#222', '#fff'); if (J.buf[i] != null) txt(JAIL_LET[J.buf[i]], x, 492, 22, '#fff'); }
    const left = Math.max(0, J.t); rect(220, 516, 520, 8, '#333'); rect(220, 516, 520 * left / JAIL_ROUND, 8, left < 6 ? '#ff5d6c' : '#4be37a'); txt(Math.ceil(left) + ' seconds until the guards change the lock', 480, 535, 12, '#fff');
    J.hist.slice(0, 1).forEach(h => txt(h.g.map(v => JAIL_LET[v]).join(' ') + '  \u2192  ' + h.exact + ' in the right spot, ' + h.wrongSpot + ' right key wrong spot', 480, 551, 12, '#bfe9ff'));
    rect(220, 560, 520, 12, '#333'); rect(220, 560, 520 * J.bend, 12, '#ffb020'); txt('Bending the bars... ' + Math.round(J.bend * 100) + '%   \u00B7   attempts used ' + J.fails + ' / ' + JAIL_MAX_FAILS + ' (at 10 the guards let you out)', 480, 566, 11, '#fff');
    txt(S.fineOwed > 0 ? 'Fine owed: ' + Math.ceil(S.fineOwed) + ' points (paying ' + (S.fineRate || JAIL_PAY) + ' every second). No earning money in jail!' : 'No earning money in jail!', 480, 586, 11, '#ffd2a8');
  }
};
setTimeout(() => { if (S.jailOn && scene !== 'jail') goto('jail', 480, 360); }, 400);
let lastNight = false;
function newDay() {
  if (Date.now() - (newDay.t || 0) < 60000) return; newDay.t = Date.now(); // a clock jump is not a new day
  if (fanOn) { fanOn = false; fanHits = 0; toast('Morning! Your fan switched itself off'); }
  martNewDay(); // worn clothes use up one clean day; at zero they get dirty (and turn brown)
  const worn = ['hat', 'glasses', 'shirt', 'skin'].filter(sl => S.eq[sl]); if (!worn.length) return; let dirtied = 0, left = 99;
  worn.forEach(sl => { const id = S.eq[sl]; if (S.dirty[id]) return; const days = (S.cleanDays[id] == null ? 1 : S.cleanDays[id]) - 1; if (days <= 0) { S.dirty[id] = true; delete S.cleanDays[id]; dirtied++; } else { S.cleanDays[id] = days; left = Math.min(left, days); } });
  save(); if (dirtied) toast('A new day! Your clothes got dirty and turned brown. Wash them in the washing machine'); else if (left < 99) toast('A new day! Your clothes are still clean for ' + left + ' more day' + (left === 1 ? '' : 's')); }
const restWasher = () => { S.washerUsed = false; };
/* ---------------- Animals: harmless wandering critters (press Y to pat) ---------------- */
const OUT = ['hub', 'forest', 'beach', 'arcade', 'stadium', 'neighborhood', 'neighborhood2', 'neighborhood3', 'park', 'parking'];
const NHS = ['neighborhood', 'neighborhood2', 'neighborhood3'];
const mkAt = (list, n, o) => { const r = o || {}; list.forEach(k => { r[k] = n; }); return r; };
const ANIMALS = {
  dog:       { e: '\uD83D\uDC15', n: 'dog', sz: 30, sp: 62, at: mkAt(OUT, 2, { neighborhood: 3, park: 3 }), says: 'Woof!' },
  cat:       { e: '\uD83D\uDC08', n: 'cat', sz: 28, sp: 48, at: mkAt(NHS, 2, { park: 2, parking: 1 }), says: 'Meow!' },
  bunny:     { e: '\uD83D\uDC07', n: 'bunny', sz: 26, sp: 80, at: { forest: 5, park: 2 }, says: '*wiggles nose*' },
  crab:      { e: '\uD83E\uDD80', n: 'crab', sz: 24, sp: 55, at: { beach: 6 }, says: '*snip snip*' },
  bird:      { e: '\uD83D\uDC26', n: 'bird', sz: 22, sp: 90, at: { hub: 3, park: 3, forest: 3, stadium: 2, neighborhood2: 2, beach: 3 }, fly: true, shy: true, says: 'Tweet!' },
  duck:      { e: '\uD83E\uDD86', n: 'duck', sz: 26, sp: 40, at: { park: 4, hub: 1 }, says: 'Quack!' },
  squirrel:  { e: '\uD83D\uDC3F\uFE0F', n: 'squirrel', sz: 24, sp: 100, at: { forest: 3, park: 3, neighborhood3: 2 }, shy: true, says: '*chitter*' },
  fox:       { e: '\uD83E\uDD8A', n: 'fox', sz: 28, sp: 70, at: { forest: 2 }, says: 'Ring-ding-ding!' },
  deer:      { e: '\uD83E\uDD8C', n: 'deer', sz: 36, sp: 55, at: { forest: 2, park: 1 }, says: '*gentle snort*' },
  frog:      { e: '\uD83D\uDC38', n: 'frog', sz: 22, sp: 50, at: { forest: 3, park: 3 }, says: 'Ribbit!' },
  turtle:    { e: '\uD83D\uDC22', n: 'turtle', sz: 26, sp: 16, at: { beach: 3, park: 2 }, says: '*slow blink*' },
  butterfly: { e: '\uD83E\uDD8B', n: 'butterfly', sz: 20, sp: 50, at: { park: 5, forest: 4, hub: 3, neighborhood3: 2 }, fly: true, flutter: true },
  snail:     { e: '\uD83D\uDC0C', n: 'snail', sz: 20, sp: 8, at: { forest: 3, neighborhood: 2, park: 2 }, says: '...' },
  hedgehog:  { e: '\uD83E\uDD94', n: 'hedgehog', sz: 24, sp: 30, at: { forest: 2, neighborhood: 1, neighborhood2: 1, neighborhood3: 1 }, says: '*curls up*' },
  chicken:   { e: '\uD83D\uDC14', n: 'chicken', sz: 28, sp: 45, at: { neighborhood2: 3, neighborhood3: 3 }, says: 'Bok bok!' },
  sheep:     { e: '\uD83D\uDC11', n: 'sheep', sz: 32, sp: 30, at: { park: 4 }, says: 'Baaa!' },
  horse:     { e: '\uD83D\uDC0E', n: 'horse', sz: 42, sp: 60, at: { park: 1 }, says: 'Neigh!' },
  flamingo:  { e: '\uD83E\uDDA9', n: 'flamingo', sz: 34, sp: 25, at: { beach: 2 }, says: '*stands on one leg*' },
  penguin:   { e: '\uD83D\uDC27', n: 'penguin', sz: 28, sp: 40, at: { stadium: 3, arcade: 1 }, says: 'Noot noot!' },
  rat:       { e: '\uD83D\uDC00', n: 'rat', sz: 20, sp: 95, at: { parking: 3, arcade: 2 }, shy: true, says: '*squeak*' },
  raccoon:   { e: '\uD83E\uDD9D', n: 'raccoon', sz: 28, sp: 55, at: { parking: 2, neighborhood: 1, neighborhood2: 1 }, says: '*steals a snack*' },
};
const animals = []; let animalsInit = false, petCd = 0;
const animBlock = (sc, x, y) => (SC[sc].solids || []).some(sd => Math.hypot(x - clamp(x, sd[0], sd[0] + sd[2]), y - clamp(y, sd[1], sd[1] + sd[3])) < 22);
function animalsSpawn() {
  animalsInit = true;
  for (const [id, d] of Object.entries(ANIMALS)) for (const [sc, n] of Object.entries(d.at)) {
    if (!SC[sc]) continue; const w = SC[sc].ww || W, h = SC[sc].wh || H;
    for (let i = 0; i < n; i++) { for (let t = 0; t < 60; t++) { const x = 60 + Math.random() * (w - 120), y = 150 + Math.random() * (h - 210); if (d.fly || !animBlock(sc, x, y)) { animals.push({ k: id, s: sc, x, y, tx: x, ty: y, wait: Math.random() * 3, look: Math.random() < 0.5 ? 1 : -1, t: Math.random() * 9, love: 0, cd: 0, moving: false }); break; } } }
  }
}
function animalsTick(dt) {
  if (!animalsInit) animalsSpawn(); if (petCd > 0) petCd -= dt;
  const sc = SC[scene], w = sc.ww || W, h = sc.wh || H;
  for (const a of animals) {
    if (a.s !== scene) continue; const d = ANIMALS[a.k]; a.t += dt; if (a.love > 0) a.love -= dt; if (a.cd > 0) a.cd -= dt;
    const pd = Math.hypot(a.x - P.x, a.y - P.y);
    if (d.shy && pd < 90 && !P.sleep) { const ang = Math.atan2(a.y - P.y, a.x - P.x) + (Math.random() - 0.5) * 0.8; a.tx = clamp(a.x + Math.cos(ang) * 140, 40, w - 40); a.ty = clamp(a.y + Math.sin(ang) * 140, 140, h - 40); a.wait = 0; a.run = 1.2; }
    if (a.wait > 0) { a.wait -= dt; a.moving = false; if (a.wait <= 0 || a.love > 0) { /* new target */ } if (a.wait > 0) { if (a.love > 0) a.look = P.x < a.x ? -1 : 1; continue; } const ang = Math.random() * 6.283, r = 40 + Math.random() * 140; a.tx = clamp(a.x + Math.cos(ang) * r, 40, w - 40); a.ty = clamp(a.y + Math.sin(ang) * r, 150, h - 40); }
    const dx = a.tx - a.x, dy = a.ty - a.y, l = Math.hypot(dx, dy);
    if (l < 4) { a.wait = (d.fly ? 0.4 : 1.2) + Math.random() * 3.5; a.moving = false; a.run = 0; continue; }
    const sp = d.sp * (a.run > 0 ? 1.8 : 1) * (d.flutter ? 0.6 + 0.8 * Math.abs(Math.sin(a.t * 3)) : 1); if (a.run > 0) a.run -= dt;
    const nx = a.x + dx / l * sp * dt, ny = a.y + dy / l * sp * dt;
    if (d.fly || !animBlock(scene, nx, ny)) { a.x = nx; a.y = ny; a.moving = true; if (Math.abs(dx) > 3) a.look = dx < 0 ? -1 : 1; } else { a.wait = 0.5; a.moving = false; a.tx = a.x; a.ty = a.y; }
  }
}
const nearAnimal = () => { let b = null, bd = 80; animals.forEach(a => { if (a.s !== scene) return; const d = Math.hypot(a.x - P.x, a.y - P.y); if (d < bd) { bd = d; b = a; } }); return b; };
function petAnimal(a) {
  const d = ANIMALS[a.k]; a.love = 3; a.wait = Math.max(a.wait, 2.5); a.moving = false; a.look = P.x < a.x ? -1 : 1;
  if (a.cd > 0) { toast('You pet the ' + d.n + '. ' + (d.says || '')); return; }
  a.cd = 25; S.points += 3; save(); toast('You pet the ' + d.n + '! ' + (d.says || '') + ' +3 points');
}
function drawAnimal(a) {
  if (nearAnimal() === a) shadowTxt('Y: Pat', a.x, a.y - ANIMALS[a.k].sz - 14 - (ANIMALS[a.k].fly ? 28 : 0), 12, '#fff');
  const d = ANIMALS[a.k], c = ctx, bob = a.moving ? Math.abs(Math.sin(a.t * 10)) * 3 : 0, lift = d.fly ? 24 + Math.sin(a.t * 2 + a.x) * 4 : 0;
  c.save(); c.fillStyle = '#0003'; c.beginPath(); c.ellipse(a.x, a.y + 4, d.sz * 0.34, d.sz * 0.11, 0, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(a.x, a.y - d.sz * 0.35 - bob - lift); c.scale(-a.look, 1); if (d.flutter) c.rotate(Math.sin(a.t * 14) * 0.25); txt(d.e, 0, 0, d.sz, '#fff'); c.restore();
  if (a.love > 0) shadowTxt('\u2764\uFE0F', a.x, a.y - d.sz - 12 - lift - (3 - a.love) * 6, 16, '#fff');
}
/* ---------------- Missile Launcher: buy it, buy a missile, load it with Q, launch it with U ---------------- */
const ML_COST = 3000, MISSILE_COST = 1500, MISSILE_SAY = 126;
S.missiles = Math.max(0, +S.missiles || 0); S.mLoaded = !!S.mLoaded;
let ms = null, mzBack = null; const mz = {};
const missileIdx = () => S.inv.findIndex(e => e && e.id === 'missile');
function missileLoad() { const i = missileIdx(); if (!S.owned.mlauncher || i < 0 || S.mLoaded) return false; S.inv[i] = null; S.mLoaded = true; save(); renderInv(); if (typeof invRender === 'function' && modal === 'invwin') invRender(); toast('Missile loaded into the launcher! Press U to launch it'); return true; }
function missileLoadQ() { // Q with nothing else to interact with: put the missile in the launcher
  if (!S.owned.mlauncher || missileIdx() < 0 || S.mLoaded) return false; const nr = nearest(); if (nr && !/^Pet the /.test(nr.label)) return false;
  return missileLoad();
}
function missileUse(id) { // using the launcher or the missile from your backpack
  if (S.mLoaded) { if (id === 'mlauncher') { closeModal && closeModal(); missileStart(true); } else toast('The launcher is already loaded. Press U to launch it'); return; }
  if (!S.owned.mlauncher) { toast('You need the Missile Launcher to use a missile'); return; }
  if (missileIdx() < 0) { toast('The launcher is empty. Buy a Nuke in the shop'); return; }
  missileLoad();
}
setTimeout(() => { while (S.missiles > 0 && canAdd('missile')) { addItem('missile'); S.missiles--; } }, 700); // older saves: move stored missiles into the backpack
function missileStart(mine) {
  if (ms || cop || flight || game || scene === 'jail' || scene === 'lab') return false;
  keys = {}; closeModal && closeModal(); mapOpen = false; if (drive) exitDrive(true);
  ms = { t: 0, mine, neigh: isNH(scene), prev: { scene, x: P.x, y: P.y, visiting }, ph: 0 };
  if (mine) { S.mLoaded = false; me.say = MISSILE_SAY; me.sid++; save(); } else toast('INCOMING MISSILE!');
  return true;
}
function msTick(dt) {
  ms.t += dt;
  if (ms.t >= 8.6) { const pv = ms.prev; ms = null; respawnInBed(); mzBack = { prev: pv, t: 60, hold: 0 }; mzHintShow(); toast('You got blown up by a missile!'); }
}
function drawMs() {
  const c = ctx, t = ms.t, FLY = 3.2, BOOM = 7.0;
  if (ms.neigh) { const g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#7cc8ff'); g.addColorStop(1, '#e4f6ff'); c.fillStyle = g; c.fillRect(0, 0, W, H); rect(0, 360, W, 240, '#5cba4a'); for (let x = 0; x < W; x += 44) rect(x, 360 + (x * 7 % 60), 20, 4, '#4aa63b'); }
  else { drawWorld(); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 0, W, H); }
  const tx = 480, ty = ms.neigh ? 440 : 430;
  c.save(); if (t > FLY && t < BOOM) c.translate((Math.random() - 0.5) * 16 * Math.max(0, 1 - (t - FLY) / 3.5), (Math.random() - 0.5) * 16 * Math.max(0, 1 - (t - FLY) / 3.5));
  if (t < FLY) {
    const u = t / FLY, e = u * u, x0 = 140, y0 = -90, x = x0 + (tx - x0) * e, y = y0 + (ty - y0) * e, ang = Math.atan2(ty - y0, tx - x0);
    for (let i = 1; i < 16; i++) { const uu = Math.max(0, u - i * 0.012), ee = uu * uu, px = x0 + (tx - x0) * ee, py = y0 + (ty - y0) * ee; c.fillStyle = 'rgba(230,230,230,' + (0.55 - i * 0.032) + ')'; c.beginPath(); c.arc(px, py, 5 + i * 1.4, 0, 7); c.fill(); }
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(1.5 + u, 1.5 + u);
    c.fillStyle = '#ff9d1a'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(-62 - Math.random() * 14, -6); c.lineTo(-62 - Math.random() * 14, 6); c.closePath(); c.fill();
    rr(-36, -9, 62, 18, 6, '#cfd3da', '#444'); c.fillStyle = '#e63946'; c.beginPath(); c.moveTo(26, -9); c.quadraticCurveTo(48, 0, 26, 9); c.closePath(); c.fill();
    c.fillStyle = '#e63946'; c.beginPath(); c.moveTo(-30, -9); c.lineTo(-42, -22); c.lineTo(-18, -9); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-30, 9); c.lineTo(-42, 22); c.lineTo(-18, 9); c.closePath(); c.fill(); c.restore();
    shadowTxt(ms.mine ? '\uD83D\uDE80 MISSILE LAUNCHED!' : '\u26A0 INCOMING MISSILE! \u26A0', 480, 50, 34, '#ffd23f');
  } else {
    const b = t - FLY, r = Math.min(900, b * 340);
    const g = c.createRadialGradient(tx, ty, 0, tx, ty, Math.max(1, r)); g.addColorStop(0, '#fff7c2'); g.addColorStop(0.25, '#ffb21a'); g.addColorStop(0.6, '#e8431a'); g.addColorStop(1, 'rgba(60,10,0,0.85)'); c.fillStyle = g; c.beginPath(); c.arc(tx, ty, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 8; c.beginPath(); c.arc(tx, ty, b * 520, 0, 7); c.stroke();
    for (let i = 0; i < 46; i++) { const a = i * 2.399, sp = 120 + (i * 53 % 260), dx = Math.cos(a) * sp * b, dy = Math.sin(a) * sp * b + 140 * b * b - 60 * b; c.fillStyle = i % 3 ? '#3b2a1a' : '#ffcc33'; c.fillRect(tx + dx, ty + dy, 7, 7); }
    if (t < BOOM) { txt('\uD83D\uDCA5', tx, ty - 40 - b * 30, Math.min(260, 60 + b * 150), '#fff'); shadowTxt('BOOM!!!', 480, 70, 60, '#fff'); }
    if (b < 0.35) { c.fillStyle = 'rgba(255,255,255,' + (1 - b / 0.35) + ')'; c.fillRect(-20, -20, W + 40, H + 40); }
  }
  c.restore();
  if (t > BOOM) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (t - BOOM) / 1.4) + ')'; c.fillRect(0, 0, W, H); }
}
/* the little pop-up at the bottom: hold M and Z together to go back to what you were doing */
const mzEl = document.createElement('div'); mzEl.id = 'mzHint';
mzEl.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:60;background:#000d;color:#fff;border:2px solid #ffd23f;border-radius:14px;padding:8px 16px;font:700 15px sans-serif;text-align:center;pointer-events:none;display:none';
mzEl.innerHTML = 'You got blown up by a missile! <span style="color:#ffd23f">Hold M + Z together</span> to go back to what you were doing<div style="height:6px;background:#444;border-radius:4px;margin-top:6px"><div id="mzBar" style="height:6px;width:0;background:#4be37a;border-radius:4px"></div></div>';
document.body.appendChild(mzEl);
function mzHintShow() { mzEl.style.display = ''; }
function mzTick(dt) {
  if (!mzBack) { if (mzEl.style.display !== 'none') mzEl.style.display = 'none'; return; }
  mzBack.t -= dt;
  if (mz.KeyM && mz.KeyZ) mzBack.hold += dt; else mzBack.hold = Math.max(0, mzBack.hold - dt * 2);
  const bar = document.getElementById('mzBar'); if (bar) bar.style.width = Math.min(100, mzBack.hold / 0.6 * 100) + '%';
  if (mzBack.hold >= 0.6) { const pv = mzBack.prev; mzBack = null; mzEl.style.display = 'none'; P.sleep = false; visiting = pv.visiting; goto(pv.scene, pv.x, pv.y); P.x = pv.x; P.y = pv.y; toast('Welcome back!'); }
  else if (mzBack.t <= 0) { mzBack = null; mzEl.style.display = 'none'; }
}
window.addEventListener('keydown', e => {
  if (mzBack && (e.code === 'KeyM' || e.code === 'KeyZ')) { e.preventDefault(); e.stopImmediatePropagation(); mz[e.code] = true; return; }
  if (e.code === 'KeyU' && S.mLoaded && !e.repeat && !modal && !game && !paused && !P.dead && !typing(e) && !cop && !ms && !flight && scene !== 'jail' && scene !== 'lab') { e.preventDefault(); e.stopImmediatePropagation(); missileStart(true); }
}, true);
window.addEventListener('keyup', e => { mz[e.code] = false; }); window.addEventListener('blur', () => { mz.KeyM = mz.KeyZ = false; });
/* ---------------- Drawing: a stack of paper (30 sheets) + a crayon set, both backpack items. Press 7 to draw ---------------- */
const PAPER_COST = 60, CRAYON_COST = 80, SHEETS = 30;
const CRAYONS = [['Red', '#e53935'], ['Orange', '#ff8a1f'], ['Yellow', '#ffd23f'], ['Green', '#2eae4a'], ['Blue', '#1e63e0'], ['Purple', '#7b2fbf'], ['Violet', '#c77dff'], ['Gray', '#8a8d96'], ['Brown', '#8a5a2b'], ['Black', '#222222'], ['Eraser', '#ffffff']];
S.sheets = Math.max(0, Math.min(9999, +S.sheets || 0)); S.art = Array.isArray(S.art) ? S.art.filter(a => a && typeof a.d === 'string' && a.d.startsWith('data:image/')).slice(-30) : [];
const hasInv = id => S.inv.some(e => e && e.id === id);
S.cpap = S.cpap && typeof S.cpap === 'object' ? S.cpap : {}; let cpSel = [];
const PAPERS = [['white', 'White', '#ffffff', 'paper', 1], ['red', 'Red', '#ff9a9a', 'cpaper', 1.3], ['orange', 'Orange', '#ffc27a', 'cpaper', 1.3], ['yellow', 'Yellow', '#fff08a', 'cpaper', 1.3], ['green', 'Green', '#9be59a', 'cpaper', 1.3], ['blue', 'Blue', '#9ccaff', 'cpaper', 1.3], ['purple', 'Purple', '#b79af0', 'cpaper', 1.3], ['violet', 'Violet', '#e8a8f7', 'cpaper', 1.3], ['gold', 'Gold', '#f0c850', 'cpaper', 2]];
const COLOR_PAPERS = PAPERS.slice(1, 9), PAPER_ITEMS = ['paper', 'cpaper', 'gpaper'], CPAPER_COST = 150, GPAPER_COST = 200;
const sheetsOf = k => k === 'white' ? S.sheets : (+S.cpap[k] || 0), paperInfo = k => PAPERS.find(p => p[0] === k);
const availPapers = () => PAPERS.filter(p => sheetsOf(p[0]) > 0 && hasInv(p[3]));
const drawKit = () => hasInv('crayons') && availPapers().length > 0;
let drPaper = 'white';
const drawEl = document.createElement('div');
drawEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:48;background:#2b2013;border:4px solid #8a5a2b;border-radius:18px;padding:12px;color:#fff;font:700 14px sans-serif;display:none;box-shadow:0 8px 30px #000b;text-align:center;max-height:96vh;overflow:auto';
document.body.appendChild(drawEl);
let drCol = '#e53935', drSize = 8, drView = -1, drCv = null, drCx = null, drDown = false, drLast = null, drInk = false, drSpace = false, drSpaceOn = false, drSt = null;
const drReset = () => { drSt = { n: 0, L: 0, cols: new Set() }; drInk = false; };
function drawOpen() {
  if (!drawKit()) { toast(hasInv('crayons') && PAPER_ITEMS.some(hasInv) ? 'You are out of paper! Buy more in the shop' : 'You need some paper AND a crayon set in your backpack. Buy them in the shop (Items)'); return; }
  if (!availPapers().some(p => p[0] === drPaper)) drPaper = availPapers()[0][0];
  modal = 'draw'; keys = {}; drView = -1; drawUI(true); drawEl.style.display = 'block';
}
function drawingValue(title) { // the art dealer: coverage, number of colors, effort. A blank-ish scribble is worth almost nothing
  if (/^\s*mona\s*lisa\s*$/i.test(title || '')) return 10000;
  const pi = paperInfo(drPaper), bg = [1, 3, 5].map(i => parseInt(pi[2].slice(i, i + 2), 16)); const d = drCx.getImageData(0, 0, 360, 240).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 40) ink++;
  const cover = ink / (360 * 240), cols = drSt.cols.size;
  const score = Math.min(1, cover / 0.22) * 0.4 + Math.min(1, cols / 5) * 0.3 + Math.min(1, drSt.L / 1800) * 0.2 + Math.min(1, drSt.n / 14) * 0.1;
  return Math.max(2, Math.round((3 + Math.pow(score, 1.7) * 497) * pi[4] * (0.92 + Math.random() * 0.16)));
}
function drawUI(fresh) {
  if (drView >= 0) { const a = S.art[drView];
    drawEl.innerHTML = '<div style="font-size:17px;margin-bottom:6px">\uD83D\uDDBC\uFE0F My drawings (' + (drView + 1) + ' / ' + S.art.length + ')' + (a.title ? ' \u00B7 \u201C' + a.title.replace(/[<>&]/g, '') + '\u201D' : '') + '</div><img src="' + a.d + '" style="width:min(360px,84vw);background:#fff;border-radius:8px;display:block;margin:0 auto 8px">'
      + '<div><button data-dr="prev">\u25C0</button> <button data-dr="next">\u25B6</button> <button data-dr="gsell">\uD83D\uDCB0 Sell for ' + (a.v || 5).toLocaleString() + ' pts</button> <button data-dr="del">\uD83D\uDDD1 Delete</button> <button data-dr="back">Back to drawing</button></div>'; styleDrBtns(); return; }
  if (fresh || !drCv) {
    drawEl.innerHTML = '<div style="font-size:17px;margin-bottom:6px">\uD83D\uDD8D\uFE0F Draw! <span id="drSheets"></span></div><div id="drPaperRow" style="margin-bottom:6px"></div>'
      + '<div id="drPal" style="margin-bottom:6px">' + CRAYONS.map(c => '<button data-drc="' + c[1] + '" title="' + c[0] + '" style="width:28px;height:28px;border-radius:50%;border:3px solid #fff0;background:' + c[1] + ';margin:2px;cursor:pointer;padding:0;outline:1px solid #0006"></button>').join('') + '</div>'
      + '<div id="drName" style="font-size:12px;opacity:.85;margin-bottom:4px"></div>'
      + '<canvas id="drCv" width="360" height="240" style="width:min(360px,84vw);background:#fff;border-radius:8px;touch-action:none;cursor:crosshair;display:block;margin:0 auto 6px"></canvas>'
      + '<input id="drTitle" maxlength="30" placeholder="Name your drawing (optional)" style="width:min(360px,84vw);padding:6px;border-radius:8px;border:0;margin-bottom:6px;font:600 13px sans-serif;box-sizing:border-box">'
      + '<div style="margin-bottom:6px;font-size:12px;opacity:.85">Draw: drag the mouse, or hold <b>Space</b> and move it \u00B7 <b>Q</b> = next color</div>'
      + '<div style="margin-bottom:8px">Size: <button data-drs="4">Thin</button> <button data-drs="8">Medium</button> <button data-drs="18">Fat</button></div>'
      + '<div><button data-dr="clear">Clear</button> <button data-dr="save">\uD83D\uDCBE Save (1 sheet)</button> <button data-dr="sell">\uD83D\uDCB0 Sell (1 sheet)</button> <button data-dr="gal">My drawings</button> <button data-dr="close">Close</button></div>';
    drCv = drawEl.querySelector('#drCv'); drCx = drCv.getContext('2d'); drCx.fillStyle = paperInfo(drPaper)[2]; drCx.fillRect(0, 0, 360, 240); drCx.lineCap = drCx.lineJoin = 'round'; drReset(); drLast = null;
    const pos = e => { const r = drCv.getBoundingClientRect(); return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 240 / r.height]; };
    drCv.addEventListener('pointerdown', e => { e.preventDefault(); try { drCv.setPointerCapture(e.pointerId); } catch (x) {} drDown = true; drLast = pos(e); drSt.n++; drStroke(drLast, drLast); });
    drCv.addEventListener('pointermove', e => { const p = pos(e); if (drDown || drSpace) { if (!drDown && !drSpaceOn) { drSpaceOn = true; drSt.n++; drLast = p; } drStroke(drLast || p, p); } drLast = p; });
    const up = () => { drDown = false; }; drCv.addEventListener('pointerup', up); drCv.addEventListener('pointercancel', up); drCv.addEventListener('pointerleave', () => { drLast = null; });
  }
  const sh = drawEl.querySelector('#drSheets'); if (sh) sh.textContent = '\u00B7 ' + sheetsOf(drPaper) + ' ' + paperInfo(drPaper)[1].toLowerCase() + ' sheet' + (sheetsOf(drPaper) === 1 ? '' : 's') + ' left';
  const pr = drawEl.querySelector('#drPaperRow'); if (pr) { pr.innerHTML = availPapers().length > 1 ? 'Paper: ' + availPapers().map(p => '<button data-drp="' + p[0] + '" style="padding:3px 8px;margin:2px;border-radius:8px;border:3px solid ' + (p[0] === drPaper ? '#ffd23f' : '#fff0') + ';background:' + p[2] + ';color:#222;font:700 12px sans-serif;cursor:pointer">' + p[1] + ' ' + sheetsOf(p[0]) + '</button>').join('') : ''; }
  styleDrBtns();
  drawEl.querySelectorAll('[data-drc]').forEach(b => { b.style.borderColor = b.dataset.drc === drCol ? '#ffd23f' : '#fff0'; });
  const nm = drawEl.querySelector('#drName'); if (nm) nm.textContent = 'Color: ' + (CRAYONS.find(c => c[1] === drCol) || ['?'])[0];
}
function styleDrBtns() { drawEl.querySelectorAll('button:not([data-drc])').forEach(b => { b.style.cssText = 'padding:6px 10px;margin:2px;border-radius:9px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222'; }); }
function drStroke(a, b) { // waxy crayon: a solid line plus a few rough, lighter lines
  const c = drCx, er = drCol === '#ffffff', ink = er ? paperInfo(drPaper)[2] : drCol; c.strokeStyle = ink; c.globalAlpha = er ? 1 : 0.92; c.lineWidth = drSize; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] + 0.01, b[1]); c.stroke();
  if (!er) { drInk = true; drSt.cols.add(drCol); drSt.L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  if (er) return; c.globalAlpha = 0.28; c.lineWidth = Math.max(1, drSize / 4); for (let i = 0; i < 2; i++) { const j = () => (Math.random() - 0.5) * drSize * 0.8; c.beginPath(); c.moveTo(a[0] + j(), a[1] + j()); c.lineTo(b[0] + j(), b[1] + j()); c.stroke(); } c.globalAlpha = 1;
}
function drNextColor() { const i = CRAYONS.findIndex(c => c[1] === drCol); drCol = CRAYONS[(i + 1) % CRAYONS.length][1]; drawUI(); }
function drUseSheet() { // one sheet of paper is used up
  if (drPaper === 'white') S.sheets--; else S.cpap[drPaper] = Math.max(0, (+S.cpap[drPaper] || 0) - 1);
  const item = paperInfo(drPaper)[3]; const left = item === 'paper' ? S.sheets : item === 'gpaper' ? sheetsOf('gold') : COLOR_PAPERS.reduce((t, p) => t + sheetsOf(p[0]), 0);
  if (left <= 0) { const i = S.inv.findIndex(x => x && x.id === item); if (i >= 0) S.inv[i] = null; renderInv(); }
  if (!availPapers().length) { toast('That was your last sheet of paper!'); closeModal(); save(); return true; }
  if (!availPapers().some(p => p[0] === drPaper)) { drPaper = availPapers()[0][0]; drClearPage(); drawUI(); }
  return false;
}
function drClearPage() { drCx.fillStyle = paperInfo(drPaper)[2]; drCx.fillRect(0, 0, 360, 240); drReset(); const t = drawEl.querySelector('#drTitle'); if (t) t.value = ''; }
drawEl.addEventListener('click', e => {
  const col = e.target.closest('[data-drc]'); if (col) { drCol = col.dataset.drc; drawUI(); return; }
  const sz = e.target.closest('[data-drs]'); if (sz) { drSize = +sz.dataset.drs; return; }
  const pp = e.target.closest('[data-drp]'); if (pp) { drPaper = pp.dataset.drp; drClearPage(); drawUI(); return; }
  const b = e.target.closest('[data-dr]'); if (!b) return; const a = b.dataset.dr;
  if (a === 'close') closeModal();
  else if (a === 'clear') drClearPage();
  else if (a === 'save' || a === 'sell') {
    if (!drInk) { toast('Draw something first!'); return; } if (sheetsOf(drPaper) < 1) { toast('Out of paper!'); return; }
    const title = (drawEl.querySelector('#drTitle').value || '').trim(), v = drawingValue(title);
    if (a === 'save') { S.art.push({ d: drCv.toDataURL('image/png'), t: Date.now(), v, title }); if (S.art.length > 30) S.art.shift(); }
    else { S.points += v; toast(v >= 10000 ? 'THE MONA LISA!!! The art dealer faints and pays you ' + v.toLocaleString() + ' points!' : v >= 250 ? 'WOW, a masterpiece! The art dealer pays ' + v.toLocaleString() + ' points!' : v >= 80 ? 'Nice drawing! You sold it for ' + v + ' points' : v >= 20 ? 'Not bad. You sold it for ' + v + ' points' : 'Hmm... the art dealer gives you ' + v + ' points. Try more colors and fill the page!'); }
    if (a === 'save') toast('Saved your drawing! The art dealer says it is worth ' + v.toLocaleString() + ' points. Sell it any time from My drawings');
    if (drUseSheet()) return; save(); drClearPage(); drawUI();
  }
  else if (a === 'gal') { if (!S.art.length) { toast('No saved drawings yet'); return; } drView = S.art.length - 1; drawUI(); }
  else if (a === 'back') { drView = -1; drawUI(true); }
  else if (a === 'prev') { drView = (drView + S.art.length - 1) % S.art.length; drawUI(); }
  else if (a === 'next') { drView = (drView + 1) % S.art.length; drawUI(); }
  else if (a === 'gsell') { const x = S.art[drView]; const v = x.v || 5; S.art.splice(drView, 1); S.points += v; save(); toast('Sold for ' + v.toLocaleString() + ' points!'); if (!S.art.length) { drView = -1; drawUI(true); } else { drView = Math.min(drView, S.art.length - 1); drawUI(); } }
  else if (a === 'del') { S.art.splice(drView, 1); save(); if (!S.art.length) { drView = -1; drawUI(true); } else { drView = Math.min(drView, S.art.length - 1); drawUI(); } }
});
window.addEventListener('keydown', e => { // while drawing: Q = next color, hold Space and move the mouse to draw
  if (modal !== 'draw' || (e.target && e.target.tagName === 'INPUT') || drView >= 0) return;
  if (e.code === 'KeyQ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) drNextColor(); }
  else if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); drSpace = true; }
}, true);
window.addEventListener('keyup', e => { if (e.code === 'Space') { drSpace = false; drSpaceOn = false; } });
/* ---------------- Pick your gender at the start of every new game (every save slot asks once) ---------------- */
S.gender = ['boy', 'girl', 'other'].includes(S.gender) ? S.gender : '';
const genderEl = document.createElement('div');
genderEl.style.cssText = 'position:fixed;inset:0;z-index:120;background:radial-gradient(circle at 50% 30%,#2a2f6b,#0b0b1a);display:none;align-items:center;justify-content:center;flex-direction:column;color:#fff;font:700 18px sans-serif;text-align:center;padding:20px';
genderEl.innerHTML = '<div style="font-size:clamp(26px,5vw,44px);color:#ffd23f;margin-bottom:6px">IDLE EXPLORERS</div><div style="font-size:clamp(18px,3vw,26px);margin-bottom:22px">Welcome, explorer! Are you a...</div>'
  + '<div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center">'
  + '<button data-gd="boy" style="width:150px;padding:18px 10px;border-radius:20px;border:4px solid #4fa3ff;background:#1d3b7a;color:#fff;font:800 22px sans-serif;cursor:pointer">\uD83D\uDC66<br>Boy</button>'
  + '<button data-gd="girl" style="width:150px;padding:18px 10px;border-radius:20px;border:4px solid #ff7ac8;background:#7a1d55;color:#fff;font:800 22px sans-serif;cursor:pointer">\uD83D\uDC67<br>Girl</button>'
  + '<button data-gd="other" style="width:150px;padding:18px 10px;border-radius:20px;border:4px solid #7ed957;background:#1d5a2a;color:#fff;font:800 22px sans-serif;cursor:pointer">\uD83C\uDF08<br>Rather not say</button></div>'
  + '<div style="margin-top:20px;font-size:13px;opacity:.7;font-weight:600">You only pick once for this save file.</div>';
document.body.appendChild(genderEl);
function genderShow() { if (S.gender || labBackup) return; modal = 'gender'; keys = {}; genderEl.style.display = 'flex'; }
genderEl.addEventListener('click', e => { const b = e.target.closest('[data-gd]'); if (!b) return; S.gender = b.dataset.gd; save(); genderEl.style.display = 'none'; if (modal === 'gender') modal = null; toast(S.gender === 'boy' ? 'Welcome, young man! Have fun exploring!' : S.gender === 'girl' ? 'Welcome, young lady! Have fun exploring!' : 'Welcome, explorer! Have fun exploring!'); });
window.addEventListener('keydown', e => { if (genderEl.style.display === 'flex') { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // the game waits until you choose
const copAddress = () => S.gender === 'boy' ? 'Come with me, sir!' : S.gender === 'girl' ? "Come with me, ma'am!" : 'Come with me!';
setTimeout(genderShow, 350);
/* ---------------- Best friends + adopting lost kids ---------------- */
S.hearts = S.hearts && typeof S.hearts === 'object' ? S.hearts : {}; S.best = Array.isArray(S.best) ? S.best.slice(0, 200) : []; S.kids = Array.isArray(S.kids) ? S.kids.slice(0, 1) : []; S.homed = Math.max(0, +S.homed || 0); // you can only look after ONE kid at a time
// toys keep (kid plays +35 happy), gifts are given away to neighbors (hearts)
const TOYS = [['ball', 'Ball', '\u26BD', 60, 'A bouncy ball. Carry it, then press Q next to your adopted kid and choose Play to cheer them up (+35 happy, +10 points).'], ['teddy', 'Teddy Bear', '\uD83E\uDDF8', 80, 'A soft teddy. Your kid cuddles it from the kid menu (Q next to them): +35 happy, +10 points.'], ['book', 'Storybook', '\uD83D\uDCD6', 50, 'Read a story to your adopted kid (Q next to them): +35 happy, +10 points.'], ['toycar', 'Toy Car', '\uD83D\uDE97', 70, 'Vroom! Your kid loves racing it: use it in the kid menu (Q next to them) for +35 happy, +10 points.'], ['kite', 'Kite', '\uD83E\uDE81', 90, 'Fly it with your adopted kid from the kid menu (Q next to them): +35 happy, +10 points.']];
const GIFTS = [['flowers', 'Flowers', '\uD83D\uDC90', 40, 'Give to a neighbor: talk to them (Q) and choose Give a gift. Adds 1 heart of friendship.', 1], ['balloon', 'Balloon', '\uD83C\uDF88', 30, 'A red balloon gift for a neighbor. Talk to them (Q), choose Give a gift: 1 heart.', 1], ['card', 'Friendship Card', '\uD83D\uDC8C', 20, 'A kind card. Give it to a neighbor (Q, then Give a gift): 1 heart.', 1], ['bracelet', 'Friendship Bracelet', '\uD83D\uDCFF', 90, 'A fancy gift! Give it to a neighbor (Q, then Give a gift): 2 hearts.', 2]];
const KID_ITEMS = TOYS.concat(GIFTS), kidItemInfo = id => KID_ITEMS.find(x => x[0] === id);
FURN.push(['bath', 'Bathtub', '\uD83D\uDEC1', 180, 'A bathtub for your house. Stand near it with your adopted kid and press Q to give them a bath (+40 happy, +10 points).']);
FDEF.bath = { w: 150, h: 80, draw(c) { rect(4, 70, 142, 8, '#0003'); c.fillStyle = '#f4f7fb'; c.beginPath(); c.moveTo(6, 22); c.lineTo(144, 22); c.lineTo(134, 66); c.quadraticCurveTo(75, 76, 16, 66); c.closePath(); c.fill(); c.strokeStyle = '#9aa7b8'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#7fd0ff'; c.fillRect(16, 26, 118, 12); for (let i = 0; i < 5; i++) { c.fillStyle = '#ffffffcc'; c.beginPath(); c.arc(30 + i * 22 + Math.sin(tNow * 2 + i) * 3, 22 - (i % 2) * 6, 6 + (i % 3), 0, 7); c.fill(); } rect(128, 2, 6, 22, '#b8c2cf'); rect(120, 2, 16, 5, '#b8c2cf'); } };
const kidName = ['Sam', 'Mimi', 'Leo', 'Zoe', 'Max', 'Nora', 'Tobi', 'Ivy', 'Finn', 'Lola'], kidCols = ['#ff9f43', '#4fd1ff', '#ff7ac8', '#7ed957', '#b57bff', '#ffd23f'];
const heartsStr = n => '\u2764\uFE0F'.repeat(n) + '\uD83E\uDD0D'.repeat(Math.max(0, 5 - n));
// ---- gifts to neighbors
const _talkRender = talkRender;
talkRender = function (msg) {
  _talkRender(msg); const n = talkNpc; if (!n) return; const h = S.hearts[n.name] || 0, best = S.best.includes(n.name);
  const x = talkEl.querySelector('[data-talk="x"]'); if (!x) return;
  x.insertAdjacentHTML('beforebegin', '<div style="margin:8px 0 0;font-size:14px">' + (best ? '\u2B50 Best friends!' : 'Friendship: ' + heartsStr(h)) + '</div><button data-talk="g" style="display:block;width:100%;text-align:left;margin:5px 0 0;padding:8px 12px;border-radius:10px;border:2px solid #ffb347;background:#7a4a1d;color:#fff;font:700 14px sans-serif;cursor:pointer">\uD83C\uDF81 Give a gift</button>' + (S.kids.length ? '<button data-talk="offer" style="display:block;width:100%;text-align:left;margin:5px 0 0;padding:8px 12px;border-radius:10px;border:2px solid #7ad;background:#1d3b7a;color:#fff;font:700 14px sans-serif;cursor:pointer">\uD83D\uDC76 Offer ' + S.kids[0].name + ' to ' + n.name + ' (+1 point)</button>' : ''));
};
function giftMenu() {
  const n = talkNpc; if (!n) return; const b = (a, t) => '<button data-talk="' + a + '" style="display:block;width:100%;text-align:left;margin:5px 0 0;padding:8px 12px;border-radius:10px;border:2px solid #ffb347;background:#7a4a1d;color:#fff;font:700 14px sans-serif;cursor:pointer">' + t + '</button>';
  const rows = []; S.inv.forEach((e, i) => { if (!e) return; const g = GIFTS.find(x => x[0] === e.id), mi = mallInfo(e.id), l = typeof lootById === 'function' ? lootById(e.id) : null; if (mi && mi.kind === 'gift') rows.push(b('gift' + i, mi.icon + ' ' + mi.name + ' (' + mi.hearts + ' heart' + (mi.hearts > 1 ? 's' : '') + ')')); else if (mi) return; else if (g) rows.push(b('gift' + i, g[2] + ' ' + g[1] + ' (' + g[5] + ' heart' + (g[5] > 1 ? 's' : '') + ')')); else if (l && l.value > 0 && !l.gadget) rows.push(b('gift' + i, l.icon + ' ' + l.name + ' (' + (l.value >= 100 ? 2 : 1) + ' heart' + (l.value >= 100 ? 's' : '') + ')')); });
  talkEl.innerHTML = '<div style="font-size:17px"><b>' + n.name + '</b></div><div style="margin:8px 0;padding:10px 12px;border-radius:14px;background:#fff;color:#222;font-weight:700">' + (S.best.includes(n.name) ? 'We are best friends already! But more gifts are always nice.' : 'Ooh, are those gifts for me?') + '</div>' + (rows.length ? rows.join('') : '<div style="padding:8px;opacity:.8">You have no gifts in your backpack. Buy Flowers, a Balloon, a Card or a Bracelet in the shop (Items), or give a gem or crown from a chest.</div>') + b('gb', 'Back');
}
function offerKid() { // offer your kid to a neighbor blob: they accept if you are good friends (3+ hearts)
  const n = talkNpc, k = S.kids[0]; if (!n || !k) return; const h = S.hearts[n.name] || 0;
  if (!S.best.includes(n.name) && h < 3) { talkRender('Hmm, I do not know you well enough yet. Give me some gifts first! (I need 3 hearts)'); return; }
  S.kids.length = 0; S.homed++; S.points += 1; save(); toast(n.name + ' adopted ' + k.name + '! +1 point. You can adopt another kid now');
  talkRender('Oh, ' + k.name + '! Of course I will take care of them. Thank you!');
}
function giveGift(i) {
  const n = talkNpc, e = S.inv[i]; if (!n || !e) return; if (Date.now() - (n.giftT || 0) < 4000) { talkRender('One gift at a time, please! Thank you!'); return; }
  const g = GIFTS.find(x => x[0] === e.id), l = lootById(e.id); const mi = mallInfo(e.id); if (mi && mi.kind !== 'gift') return; const hh = mi ? mi.hearts : g ? g[5] : (l && l.value >= 100 ? 2 : 1); S.inv[i] = null; renderInv(); n.giftT = Date.now();
  const had = S.hearts[n.name] || 0, now = Math.min(5, had + hh); S.hearts[n.name] = now;
  if (now >= 5 && !S.best.includes(n.name)) { S.best.push(n.name); S.points += 1; toast('\u2B50 ' + n.name + ' is now your BEST FRIEND! +1 point'); talkRender('You are the best! Now we are BEST FRIENDS! \u2B50'); }
  else talkRender(now >= 5 ? 'Thank you so much, best friend!' : pickRand(['Aww, thank you!', 'For me? You are so kind!', 'I love it!', 'What a nice surprise!']) + ' ' + heartsStr(now));
  save();
}
setTimeout(() => talkEl.addEventListener('click', e => { const b = e.target.closest('[data-talk]'); if (!b || !talkNpc) return; const a = b.dataset.talk; if (a === 'g') { e.stopImmediatePropagation(); giftMenu(); } else if (a === 'offer') { e.stopImmediatePropagation(); offerKid(); } else if (a === 'gb') { e.stopImmediatePropagation(); talkRender(talkNpc.greet); } else if (a.startsWith('gift')) { e.stopImmediatePropagation(); giveGift(+a.slice(4)); } }, true), 0);
// ---- lost kids on the streets
let wildKid = null, wildT = 8;
const kidSpots = ['park', 'parking', 'neighborhood', 'neighborhood2', 'neighborhood3'];
function spawnWildKid() {
  for (let t = 0; t < 40; t++) { const sc = pickRand(kidSpots), w = SC[sc].ww || W, h = SC[sc].wh || H, x = 80 + Math.random() * (w - 160), y = 170 + Math.random() * (h - 240); if (!animBlock(sc, x, y)) { wildKid = { name: pickRand(kidName), col: pickRand(kidCols), scene: sc, x, y, t: 0 }; return; } }
}
function kidTalkWild() {
  const k = wildKid; if (!k) return;
  if (!S.best.length) { toast(k.name + ' says: "I am lost... I only trust people who have a best friend. Give gifts to neighbors first!"'); return; }
  if (S.kids.length >= 1) { toast('You already have a kid! You can offer ' + S.kids[0].name + ' to a neighbor first (talk to them, Q), then adopt another'); return; }
  S.kids.push({ name: k.name, col: k.col, happy: 70, x: k.x, y: k.y, cd: 0 }); S.points += 1; wildKid = null; wildT = 45; save(); toast('You adopted ' + k.name + '! +1 point. Press Q next to ' + k.name + ' to play with them');
}
function kidsTick(dt) {
  if (!wildKid) { wildT -= dt; if (wildT <= 0 && S.kids.length < 1) spawnWildKid(); } else wildKid.t += dt;
  let prev = { x: P.x, y: P.y };
  S.kids.forEach((k, i) => {
    k.happy = Math.max(0, k.happy - dt * 0.12); if (k.cd > 0) k.cd -= dt; if (k.happy > 40) S.points += dt * 1; // a happy kid brings in +1 point per second
    const tx = prev.x - (P.look || 1) * 34, ty = prev.y + 10, d = Math.hypot(tx - (k.x || P.x), ty - (k.y || P.y));
    if (k.x == null || d > 420) { k.x = tx; k.y = ty; } else if (d > 6) { const sp = Math.min(d, 130 * dt); k.x += (tx - k.x) / d * sp; k.y += (ty - k.y) / d * sp; k.mv = true; k.look = tx < k.x ? -1 : 1; } else k.mv = false;
    k.t = (k.t || 0) + dt; prev = { x: k.x, y: k.y };
  });
}
function drawKid(k, name) { drawBlob(ctx, k.x, k.y, P.r * 0.62, { col: k.col, t: k.t || 0, moving: !!k.mv, look: k.look || 1 }); shadowTxt(name, k.x, k.y - 28, 11, '#ffd9a8'); }
const kidEl = document.createElement('div');
kidEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#1d2a4a;border:4px solid #7ad;border-radius:18px;padding:14px;color:#fff;font:700 14px sans-serif;display:none;width:min(340px,92vw);text-align:center;box-shadow:0 8px 30px #000b';
document.body.appendChild(kidEl); let kidSel = 0;
function kidMenu(i) { kidSel = i; modal = 'kid'; keys = {}; kidRender(); kidEl.style.display = 'block'; }
function kidRender(msg) {
  const k = S.kids[kidSel]; if (!k) { closeModal(); return; }
  const bt = (a, t, on) => '<button data-k="' + a + '" ' + (on === false ? 'disabled' : '') + ' style="display:block;width:100%;margin:5px 0 0;padding:8px 12px;border-radius:10px;border:2px solid #7ad;background:' + (on === false ? '#333' : '#2f4a7a') + ';color:#fff;font:700 14px sans-serif;cursor:pointer;text-align:left">' + t + '</button>';
  const toys = S.inv.map((e, i) => e && TOYS.find(x => x[0] === e.id) ? [i, TOYS.find(x => x[0] === e.id)] : null).filter(Boolean).filter((x, j, arr) => arr.findIndex(y => y[1][0] === x[1][0]) === j);
  const bath = (scene === 'house' || scene === 'house2') && !visiting && S.fl.some(f => f.id === 'bath' && f.pos);
  kidEl.innerHTML = '<div style="font-size:18px"><b>' + k.name + '</b> <small>(your kid)</small></div><div style="margin:6px 0;height:12px;background:#333;border-radius:6px"><div style="height:12px;width:' + Math.round(k.happy) + '%;background:' + (k.happy > 40 ? '#4be37a' : '#ff5d6c') + ';border-radius:6px"></div></div><div style="font-size:12px;opacity:.85">' + (k.happy > 40 ? 'Happy! Brings you +1 point every second.' : 'Feeling sad. Cheer them up to earn points again!') + '</div>'
    + (msg ? '<div style="margin:8px 0;padding:8px;border-radius:12px;background:#fff;color:#222">' + msg + '</div>' : '')
    + toys.map(([i, t]) => bt('toy' + i, t[2] + ' Play with the ' + t[1] + ' (+35 happy, +10 pts)')).join('')
    + bt('bath', '\uD83D\uDEC1 Give a bath ' + (bath ? '(+40 happy, +10 pts)' : '(needs a Bathtub in your house; be inside it)'), bath)
    + '<div style="padding:6px;opacity:.75;font-size:12px">Want another kid? Talk to a neighbor (Q) who is your good friend and choose Offer.</div>' + (toys.length ? '' : '<div style="padding:8px;opacity:.8;font-size:12px">Buy a Ball, Teddy, Storybook, Toy Car or Kite in the shop (Items) to play together.</div>') + bt('x', 'Close');
}
function kidDo(a) {
  const k = S.kids[kidSel]; if (!k) return; if (a === 'x') return closeModal();
  if (k.cd > 0) { kidRender('Wait a moment, ' + k.name + ' is still giggling!'); return; }
  if (a === 'bath') { k.happy = Math.min(100, k.happy + 40); S.points += 10; k.cd = 6; save(); kidRender('Splash splash! ' + k.name + ' loves the bubble bath! +10 points'); return; }
  if (a.startsWith('toy')) { const e = S.inv[+a.slice(3)], t = e && TOYS.find(x => x[0] === e.id); if (!t) return; k.happy = Math.min(100, k.happy + 35); S.points += 10; k.cd = 6; save(); kidRender(pickRand(['Yay!', 'Again, again!', 'This is the best day!', 'Hehe, so fun!']) + ' ' + k.name + ' loved the ' + t[1] + '. +10 points'); }
}
kidEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) kidDo(b.dataset.k); });
function kidRowsHtml() {
  const row = (t, kind) => '<div class="row"><div class="nm">' + t[2] + ' ' + t[1] + (S.inv.some(e => e && e.id === t[0]) ? ' <span class="tag">you have it</span>' : '') + '<small>' + t[4] + '</small></div><button data-kbuy="' + t[0] + '" ' + (S.points < t[3] || !canAdd(t[0]) ? 'disabled' : '') + '>' + t[3] + ' pts</button></div>';
  const sl = '<div class="row"><div class="nm">\uD83D\uDD28 Sledgehammer' + (S.inv.some(e => e && e.id === 'sledge') ? ' <span class="tag">you have it</span>' : '') + '<small>Smash a building you built (house, Mall, Storage Depot or Pet Shop): stand next to it and press Q. The trees you chopped to build it grow back!</small></div><button data-slbuy="1" ' + (S.points < SLEDGE_COST || !canAdd('sledge') ? 'disabled' : '') + '>' + SLEDGE_COST + ' pts</button></div>';
  const pf = sl + '<div class="row"><div class="nm">\uD83E\uDD6B Pet Food<small>Feed your pet: click it in your backpack, or press Q next to a hungry pet. Pets that are not fed for about 45 minutes run away forever! +2 points each time.</small></div><button data-pfbuy="1" ' + (S.points < PETFOOD_COST || !canAdd("petfood") ? 'disabled' : '') + '>' + PETFOOD_COST + ' pts</button></div>';
  const bp = pf + '<div class="row"><div class="nm">\uD83D\uDCD0 Construction Blueprint' + (S.owned.blueprint ? ' <span class="tag">you have it</span>' : '') + '<small>Lets you build a Mall! Chop two trees in the bottom right of an area for a Mall, two of the three in the top right for a Storage Depot, or two of the three in the top left for a Pet Shop. Costs a lot!</small></div><button data-bluebuy="1" ' + (S.owned.blueprint || S.points < BLUEPRINT_COST ? 'disabled' : '') + '>' + BLUEPRINT_COST + ' pts</button></div>';
  return bp + '<div class="empty" style="padding:8px 0 2px">\uD83D\uDC6B Friends and kids: give gifts to neighbors to become best friends, then adopt a lost kid on the streets!</div>' + GIFTS.map(row).join('') + TOYS.map(row).join('');
}
function kidItemUse(id) { // using a kid item from the backpack
  if (GIFTS.some(g => g[0] === id)) { toast('Give this to a neighbor: walk up, press Q to talk, then choose Give a gift'); return; }
  const near = S.kids.findIndex(k => Math.hypot(k.x - P.x, k.y - P.y) < 90); if (near >= 0) { closeModal && closeModal(); kidMenu(near); } else toast(S.kids.length ? 'Stand next to your kid and press Q to play with this' : 'Adopt a lost kid to play with this! Find one on the streets after you make a best friend');
}
/* ---------------- The Mall: buy a Construction Blueprint, chop the two bottom-right trees, build it ---------------- */
const BLUEPRINT_COST = 20000, MALL_COST = 3000; S.mall = S.mall && typeof S.mall === 'object' && SC[S.mall.s] ? S.mall : null;
const mallRect = m => [m.x - 135, m.y - 95, 270, 160];
function mallSite(sc) { // only the two trees in the bottom right of the area count
  const T = TREES[sc]; if (!T || S.mall || !S.owned.blueprint || !HOUSE_SCENES.includes(sc)) return null;
  const idx = T.list.map((t, i) => i).filter(i => !(sc === 'hub' && (i === 2 || i === 8))).sort((a, b) => (T.list[b][0] + T.list[b][1]) - (T.list[a][0] + T.list[a][1])).slice(0, 2);
  const cut = cutOf(sc); if (idx.length < 2 || !idx.every(i => cut[i])) return null;
  const cx = (T.list[idx[0]][0] + T.list[idx[1]][0]) / 2, cy = (T.list[idx[0]][1] + T.list[idx[1]][1]) / 2;
  return { x: Math.round(clamp(cx, 145, W - 145)), y: Math.round(clamp(cy + 20, 175, 440)) };
}
let mallOffer = null;
function drawMallExt(m) {
  const c = ctx, x = m.x, y = m.y; rect(x - 140, y + 58, 280, 10, '#0003');
  rect(x - 135, y - 70, 270, 130, '#d9d3c7'); rect(x - 135, y - 95, 270, 30, '#b23a48'); rect(x - 135, y - 70, 270, 5, '#0003');
  for (let i = 0; i < 6; i++) { rect(x - 118 + i * 41, y - 52, 30, 30, '#9fd0ff'); c.strokeStyle = '#555'; c.lineWidth = 2; c.strokeRect(x - 118 + i * 41, y - 52, 30, 30); }
  rr(x - 70, y - 118, 140, 36, 10, '#fff', '#b23a48'); txt('\uD83C\uDFEC MALL', x, y - 100, 24, '#b23a48');
  rect(x - 34, y + 8, 68, 52, '#7fd0ff'); rect(x - 2, y + 8, 4, 52, '#555'); c.strokeStyle = '#444'; c.lineWidth = 3; c.strokeRect(x - 34, y + 8, 68, 52); rect(x - 48, y - 2, 96, 8, '#7a2a35');
}
const MALL_STORES = [
  { n: 'Tame Fop', ic: '\uD83C\uDFAE', col: '#3a3f8c', kind: 'toy', tag: 'Video games', price: [30, 400], nouns: ['Racing Game', 'Space Shooter', 'Puzzle Cartridge', 'Game Controller', 'Gaming Headset', 'Arcade Stick', 'Dance Mat', 'Pixel Pet Game', 'Robot Game', 'Dragon Quest Game', 'Soccer Game', 'Karaoke Game', 'Joystick', 'Treasure Game'] },
  { n: 'Booked Up', ic: '\uD83D\uDCDA', col: '#7a4a1d', kind: 'toy', tag: 'Books', price: [10, 120], nouns: ['Storybook', 'Comic Book', 'Adventure Novel', 'Picture Book', 'Joke Book', 'Dinosaur Encyclopedia', 'Space Atlas', 'Fairy Tale', 'Mystery Book', 'Coloring Book', 'Poetry Book', 'Robot Manual', 'Pop-up Book', 'Cookbook for Kids'] },
  { n: 'Hot Topick', ic: '\uD83D\uDC55', col: '#8c3a6e', kind: 'gift', tag: 'Clothes and accessories', price: [15, 250], nouns: ['T-Shirt', 'Hoodie', 'Cap', 'Scarf', 'Backpack', 'Sunglasses', 'Socks', 'Beanie', 'Jacket', 'Wristband', 'Bow Tie', 'Mittens', 'Cape', 'Pajamas'] },
  { n: 'Shoe Fox', ic: '\uD83D\uDC5F', col: '#c2561a', kind: 'gift', tag: 'Shoes', price: [30, 350], nouns: ['Sneakers', 'Boots', 'Sandals', 'Slippers', 'Roller Skates', 'High-tops', 'Running Shoes', 'Rain Boots', 'Cleats', 'Light-up Shoes', 'Ice Skates', 'Clogs', 'Flip-flops', 'Hiking Boots'] },
  { n: 'Build-A-Bearish', ic: '\uD83E\uDDF8', col: '#b5527a', kind: 'toy', tag: 'Stuffed animals', price: [20, 220], nouns: ['Teddy Bear', 'Bunny', 'Puppy', 'Kitten', 'Dragon', 'Unicorn', 'Panda', 'Penguin', 'Monkey', 'Elephant', 'Giraffe', 'Octopus', 'Lion', 'Frog'] },
  { n: 'Pawsome Pets', ic: '\uD83D\uDC3E', col: '#2e7d5b', kind: 'pet', tag: 'Pet supplies', price: [10, 180], nouns: ['Dog Toy', 'Cat Toy', 'Pet Bed', 'Collar', 'Leash', 'Chew Bone', 'Scratching Post', 'Bunny Hutch Toy', 'Bird Swing', 'Fish Bowl Castle', 'Pet Sweater', 'Pet Brush', 'Treat Jar', 'Tiny Hat'] },
  { n: 'Sports Hut', ic: '\uD83C\uDFC0', col: '#1e63e0', kind: 'toy', tag: 'Sports gear', price: [15, 300], nouns: ['Basketball', 'Soccer Ball', 'Tennis Racket', 'Skateboard', 'Football', 'Baseball Glove', 'Hockey Stick', 'Jump Rope', 'Frisbee', 'Scooter', 'Swim Goggles', 'Boxing Gloves', 'Golf Set', 'Yo-yo'] },
  { n: 'Bling Kingdom', ic: '\uD83D\uDC8D', col: '#7b2fbf', kind: 'gift', tag: 'Jewelry', price: [25, 500], nouns: ['Ring', 'Necklace', 'Bracelet', 'Earrings', 'Crown', 'Tiara', 'Brooch', 'Anklet', 'Charm', 'Gem Pendant', 'Watch', 'Hair Clip', 'Medal', 'Locket'] },
  { n: 'Gadget Galaxy', ic: '\uD83D\uDCF1', col: '#2a3a4a', kind: 'collect', tag: 'Electronics', price: [40, 600], nouns: ['Tablet', 'Smart Watch', 'Robot Pal', 'Walkie-Talkie', 'Camera', 'Mini Drone', 'Speaker', 'Night Light', 'Calculator', 'Digital Pet', 'Mini Projector', 'Headphones', 'Lava Lamp', 'Radio'] },
  { n: "Mikael's Crafts", ic: '\uD83C\uDFA8', col: '#d98a1a', kind: 'collect', tag: 'Art and crafts', price: [8, 140], nouns: ['Paint Set', 'Easel', 'Clay Kit', 'Glitter Glue', 'Bead Kit', 'Sticker Book', 'Origami Set', 'Sketch Pad', 'Marker Pack', 'Stamp Set', 'Yarn Ball', 'Scrapbook', 'Puppet Kit', 'Paper Lanterns'] },
  { n: 'Dollar Tre', ic: '\uD83D\uDCB2', col: '#2e9e4f', kind: 'gift', tag: 'Cheap and cheerful', price: [3, 40], nouns: ['Keychain', 'Sticker Pack', 'Bouncy Ball', 'Magnet', 'Pencil Set', 'Eraser', 'Whistle', 'Party Hat', 'Balloon Pack', 'Notebook', 'Fidget Spinner', 'Pin Badge', 'Card Game', 'Sunglasses'] },
  { n: 'Toy Barn', ic: '\uD83E\uDE80', col: '#e53935', kind: 'toy', tag: 'Toys', price: [10, 260], nouns: ['Action Figure', 'Building Blocks', 'Toy Train', 'Doll', 'RC Car', 'Rocket Ship', 'Puzzle', 'Board Game', 'Water Blaster', 'Slime Kit', 'Marble Run', 'Play Tent', 'Toy Robot', 'Spinning Top'] }];
const MALL_ADJ = ['Shiny', 'Giant', 'Tiny', 'Rainbow', 'Sparkly', 'Turbo', 'Super', 'Cozy', 'Mega', 'Magic', 'Golden', 'Silver', 'Neon', 'Fuzzy', 'Jumbo', 'Cosmic', 'Lucky', 'Epic', 'Royal', 'Ninja', 'Pirate', 'Dino', 'Robot', 'Space', 'Jungle', 'Ocean', 'Frosty', 'Sunny', 'Mystic', 'Funky', 'Groovy', 'Bouncy', 'Zippy', 'Dazzling', 'Wild', 'Happy', 'Silly', 'Brave', 'Speedy', 'Crystal'];
MALL_ADJ.length = 8; // fewer items keeps the game fast: about 200 per store
const MALL_TIER = [['Basic', 1], ['Plus', 1.4]], MALL_SERIES = 1;
const mallCount = st => MALL_ADJ.length * st.nouns.length * MALL_TIER.length * MALL_SERIES;
const mallHash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function mallItem(si, idx) {
  const st = MALL_STORES[si], T = MALL_TIER.length, N = st.nouns.length, A = MALL_ADJ.length;
  const tier = idx % T, r1 = Math.floor(idx / T), noun = r1 % N, r2 = Math.floor(r1 / N), adj = r2 % A, series = Math.floor(r2 / A) + 1;
  const base = st.price[0] + (st.price[1] - st.price[0]) * mallHash(si * 7 + 3, idx), price = Math.max(2, Math.round(base * MALL_TIER[tier][1] / 5) * 5 || 2);
  const name = MALL_ADJ[adj] + ' ' + st.nouns[noun] + (tier ? ' ' + MALL_TIER[tier][0] : '');
  const hearts = price >= 300 ? 2 : 1, happy = price >= 200 ? 35 : 25, cash = Math.max(1, Math.round(price * 0.6)), love = Math.max(2, Math.round(price / 25));
  const desc = st.kind === 'toy' ? 'A toy for your adopted kid! Press Q next to them and play, or click it in your backpack when they are close: +' + happy + ' happy, +5 points. Used up when you play.'
    : st.kind === 'gift' ? 'A gift for a neighbor. Talk to them (Q), choose Give a gift: +' + hearts + ' heart' + (hearts > 1 ? 's' : '') + ' of friendship. Used up when given.'
    : st.kind === 'pet' ? 'For animals! Click it in your backpack while standing next to an animal: they love it and you get +' + love + ' points. Used up.'
    : 'A fun collectible. Click it in your backpack to sell it for ' + cash + ' points.';
  return { id: 'm:' + si + ':' + idx, name, icon: st.ic, price, kind: st.kind, desc, hearts, happy, cash, love };
}
const mallInfo = id => { const m = /^m:(\d+):(\d+)$/.exec(id || ''); return m && MALL_STORES[+m[1]] && +m[2] < mallCount(MALL_STORES[+m[1]]) ? mallItem(+m[1], +m[2]) : null; };
function mallUse(i) {
  const e = S.inv[i], it = e && mallInfo(e.id); if (!it) return;
  const done = msg => { S.inv[i] = null; save(); renderInv(); toast(msg); };
  if (it.kind === 'collect') { S.points += it.cash; done('Sold the ' + it.name + ' for ' + it.cash + ' points'); }
  else if (it.kind === 'gift') toast('Give this to a neighbor: walk up, press Q to talk, then choose Give a gift');
  else if (it.kind === 'toy') { const k = S.kids.find(q => Math.hypot(q.x - P.x, q.y - P.y) < 110); if (!k) toast(S.kids.length ? 'Stand next to your kid, then use the toy!' : 'Adopt a lost kid first, then play with the toy together!'); else { k.happy = Math.min(100, k.happy + it.happy); S.points += 5; done(k.name + ' loves the ' + it.name + '! +5 points'); } }
  else if (it.kind === 'pet') { const a = animals.find(q => q.s === scene && Math.hypot(q.x - P.x, q.y - P.y) < 100 && !ANIMALS[q.k].fly); if (!a) toast('Stand next to an animal first, then use it!'); else { a.love = 3; S.points += it.love; done('The ' + ANIMALS[a.k].n + ' loves the ' + it.name + '! +' + it.love + ' points'); } }
}
const mallEl = document.createElement('div');
mallEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#14181f;border:4px solid #b23a48;border-radius:18px;padding:12px;color:#fff;font:600 13px sans-serif;display:none;width:min(430px,94vw);max-height:92vh;overflow:auto;box-shadow:0 8px 30px #000b';
document.body.appendChild(mallEl); let mallSi = 0, mallPage = 0; const MALL_PER = 8;
function mallOpenStore(si) { mallSi = si; mallPage = 0; modal = 'mallstore'; keys = {}; mallRender(); mallEl.style.display = 'block'; }
function mallRender() {
  const st = MALL_STORES[mallSi], total = mallCount(st), pages = Math.ceil(total / MALL_PER); mallPage = clamp(mallPage, 0, pages - 1);
  const bs = 'padding:5px 10px;margin:2px;border-radius:8px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222';
  let h = '<div style="display:flex;align-items:center;gap:8px"><div style="font-size:22px">' + st.ic + '</div><div style="flex:1"><b style="font-size:18px;color:#ffd23f">' + st.n + '</b><br><small style="opacity:.8">' + st.tag + ' \u00B7 ' + total.toLocaleString() + ' different items!</small></div><button data-ml="x" style="' + bs + '">Close</button></div>';
  for (let j = 0; j < MALL_PER; j++) { const idx = mallPage * MALL_PER + j; if (idx >= total) break; const it = mallItem(mallSi, idx);
    h += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #fff2"><div style="flex:1;text-align:left"><b>' + it.icon + ' ' + it.name + '</b><br><small style="opacity:.8">' + it.desc + '</small></div><button data-ml="b' + idx + '" style="' + bs + '" ' + (S.points < it.price ? 'disabled' : '') + '>' + it.price + ' pts</button></div>'; }
  h += '<div style="margin-top:8px;text-align:center"><button data-ml="first" style="' + bs + '">\u23EE</button><button data-ml="prev" style="' + bs + '">\u25C0</button> <span>Page <input id="mlPg" type="number" min="1" max="' + pages + '" value="' + (mallPage + 1) + '" style="width:70px;padding:3px;border-radius:6px"> of ' + pages.toLocaleString() + '</span> <button data-ml="go" style="' + bs + '">Go</button><button data-ml="next" style="' + bs + '">\u25B6</button><button data-ml="rand" style="' + bs + '">\uD83C\uDFB2 Random</button></div>';
  mallEl.innerHTML = h;
}
mallEl.addEventListener('click', e => {
  const b = e.target.closest('[data-ml]'); if (!b) return; const a = b.dataset.ml, st = MALL_STORES[mallSi], pages = Math.ceil(mallCount(st) / MALL_PER);
  if (a === 'x') return closeModal();
  if (a === 'next') mallPage = (mallPage + 1) % pages; else if (a === 'prev') mallPage = (mallPage + pages - 1) % pages; else if (a === 'first') mallPage = 0; else if (a === 'rand') mallPage = Math.floor(Math.random() * pages);
  else if (a === 'go') { const v = +(mallEl.querySelector('#mlPg').value || 1); mallPage = clamp(Math.round(v) - 1, 0, pages - 1); }
  else if (a[0] === 'b') { const it = mallItem(mallSi, +a.slice(1)); if (S.points < it.price) toast('Not enough points'); else if (canAdd(it.id)) { S.points -= it.price; addItem(it.id); save(); toast('Bought ' + it.name + '! It is in your backpack'); } else if (S.store.cap && S.store.items.length < S.store.cap) { S.points -= it.price; S.store.items.push({ id: it.id, n: 1 }); save(); toast('Bought ' + it.name + '! Your backpack was full, so it went to your Storage Depot container'); } else toast('Your backpack is full! Use or sell something, or rent a container at the Storage Depot'); }
  mallRender();
});
function mallExit() { const m = S.mall; closeModal(); if (m) goto(m.s, m.x, m.y + 92); else goto('hub', 480, 470); }
SC.mall = {
  arrows: [{ x: 480, y: 560, label: () => '\u2193 Exit the mall', act: () => mallExit() }], edges: {}, portals: [],
  solids: MALL_STORES.map((st, i) => [50 + (i % 6) * 142, i < 6 ? 60 : 400, 124, 90]),
  get inter() { const a = MALL_STORES.map((st, i) => ({ x: 112 + (i % 6) * 142, y: i < 6 ? 190 : 380, r: 58, label: 'Go into ' + st.n + ' (' + st.tag + ')', act() { mallOpenStore(i); } })); a.push({ x: 480, y: 545, r: 70, label: 'Leave the mall', act() { mallExit(); } }); return a; },
  draw() {
    const c = ctx; rect(0, 0, W, H, '#e8e0d0'); for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : -40; x < W; x += 80) rect(x, y, 40, 40, '#d9d0bd'); rect(0, 0, W, 44, '#b23a48');
    shadowTxt('\uD83C\uDFEC THE MALL', 480, 24, 24, '#fff'); rect(0, 270, W, 90, '#f3ecdc'); rect(0, 268, W, 3, '#c9bfa8'); rect(0, 360, W, 3, '#c9bfa8');
    MALL_STORES.forEach((st, i) => { const x = 50 + (i % 6) * 142, y = i < 6 ? 60 : 400; rect(x, y, 124, 90, st.col); rect(x, y, 124, 24, '#0004'); rr(x + 6, y + 30, 112, 50, 8, '#ffffffcc', '#0006'); txt(st.ic, x + 62, y + 50, 22, '#000'); txt(st.n, x + 62, y + 12, 12, '#fff'); rect(x + 44, i < 6 ? y + 80 : y, 36, 10, '#7fd0ff'); });
    for (let i = 0; i < 3; i++) { rect(300 + i * 150, 305, 22, 28, '#a0522d'); c.fillStyle = '#2e9e4f'; c.beginPath(); c.arc(311 + i * 150, 298, 22, 0, 7); c.fill(); }
    rect(400, 530, 160, 70, '#c9bfa8'); txt('EXIT', 480, 575, 18, '#555');
  } };
function mallSiteHint() {}
/* ---------------- Boxing arena (East houses, bottom middle): mash 5 to out-punch the boxer ---------------- */
const BOX_LV = [{ n: 'Easy', rate: 2.2, col: '#7ed957', win: 200 }, { n: 'Medium', rate: 3.6, col: '#ffd23f', win: 600 }, { n: 'Hard', rate: 5.0, col: '#ff9f43', win: 1500 }, { n: 'Master', rate: 6.4, col: '#d62839', win: 5000 }], BOX_TIME = 30;
let box = null; S.boxWins = S.boxWins && typeof S.boxWins === 'object' ? S.boxWins : {};
const boxEl = document.createElement('div');
boxEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#2a1010;border:4px solid #d62839;border-radius:18px;padding:14px;color:#fff;font:700 14px sans-serif;display:none;width:min(360px,92vw);text-align:center;box-shadow:0 8px 30px #000b';
document.body.appendChild(boxEl);
function boxMenu() { modal = 'boxmenu'; keys = {}; boxEl.innerHTML = '<div style="font-size:20px">\uD83E\uDD4A Boxing Match</div><div style="margin:6px 0;font-size:12px;opacity:.85">Press 5 more times than the boxer in 30 seconds to win! (phone: tap the screen)</div>' + BOX_LV.map((l, i) => '<button data-bx="' + i + '" style="display:block;width:100%;margin:6px 0 0;padding:10px;border-radius:10px;border:2px solid ' + l.col + ';background:#401818;color:#fff;font:700 15px sans-serif;cursor:pointer;text-align:left">' + l.n + ' <small style="opacity:.8">(win ' + l.win + ' pts' + (S.boxWins[i] ? ' \u00B7 won ' + S.boxWins[i] + 'x' : '') + ')</small></button>').join('') + '<button data-bx="x" style="display:block;width:100%;margin:8px 0 0;padding:8px;border-radius:10px;border:2px solid #888;background:#333;color:#fff;font:700 14px sans-serif;cursor:pointer">Not now</button>'; boxEl.style.display = 'block'; }
boxEl.addEventListener('click', e => { const b = e.target.closest('[data-bx]'); if (!b) return; if (b.dataset.bx === 'x') return closeModal(); const lv = +b.dataset.bx; closeModal(); boxStart(lv); });
function boxStart(lv) { keys = {}; closeModal && closeModal(); mapOpen = false; box = { lv, ph: 'ready', t: 0, me: 0, ai: 0, aiF: 0, hit: 0 }; }
function boxPress() { if (box && box.ph === 'fight') { box.me++; box.hit = 0.12; } }
window.addEventListener('keydown', e => { if (!box) return; e.stopImmediatePropagation(); e.preventDefault(); if ((e.code === 'Digit5' || e.code === 'Numpad5') && !e.repeat) boxPress(); }, true);
cv.addEventListener('pointerdown', () => { if (box) boxPress(); });
function boxTick(dt) {
  const k = box, L = BOX_LV[k.lv]; k.t += dt; if (k.hit > 0) k.hit -= dt;
  if (k.ph === 'ready' && k.t >= 3) { k.ph = 'fight'; k.t = 0; }
  else if (k.ph === 'fight') { const rate = L.rate + 0.7 * Math.sin(k.t * 1.3) + 0.5 * Math.sin(k.t * 3.7 + 1); k.aiF += Math.max(0.8, rate) * dt; k.ai = Math.floor(k.aiF); if (k.t >= BOX_TIME) { k.ph = k.me > k.ai ? 'win' : 'lose'; k.t = 0; if (k.ph === 'win') { S.points += L.win; S.boxWins[k.lv] = (S.boxWins[k.lv] || 0) + 1; save(); } } }
  else if ((k.ph === 'win' || k.ph === 'lose') && k.t >= 3.6) { const w = k.ph === 'win', L2 = L; box = null; toast(w ? 'You won the ' + L2.n + ' match! +' + L2.win + ' points' : 'You lost the ' + L2.n + ' match. Try again!'); }
}
function drawBox() {
  const c = ctx, k = box, L = BOX_LV[k.lv], t = k.t, ph = k.ph; tNow += 0.016;
  rect(0, 0, W, H, '#1c1230'); for (let x = 0; x < W; x += 60) rect(x, 0, 30, 220, '#241a40'); c.fillStyle = '#ffffff10'; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc((i * 97) % W, 40 + (i * 53) % 150, 14, 0, 7); c.fill(); }
  rect(110, 300, 740, 190, '#c9a46a'); rect(110, 480, 740, 24, '#7a1f2b'); c.strokeStyle = '#ddd'; c.lineWidth = 6; for (let r = 0; r < 3; r++) { c.strokeStyle = ['#e63946', '#fff', '#3a86ff'][r]; c.beginPath(); c.moveTo(110, 300 - 6 + r * 0); c.lineTo(110, 300); c.stroke(); }
  [110, 850].forEach(x => { rect(x - 6, 190, 12, 310, '#555'); [0, 1, 2].forEach(r => rect(x < 400 ? 110 : 110, 215 + r * 36, 740, 5, ['#e63946', '#fff', '#3a86ff'][r])); });
  const mePunch = k.hit > 0 ? 40 : 0, aiPunch = ph === 'fight' && Math.sin(t * (6 + k.lv * 2)) > 0.6 ? 36 : 0, ko = ph === 'win' ? 1 : ph === 'lose' ? -1 : 0;
  c.save(); c.translate(320 + mePunch - (ko === -1 ? Math.min(t, 1) * 60 : 0), 410); if (ko === -1) c.rotate(Math.min(t, 1) * 1.2); drawBlob(c, 0, 0, 36, Object.assign(meLook(), { t: tNow * 3, moving: false, look: 1 })); txt('\uD83E\uDD4A', 46, 6, 34, '#fff'); c.restore();
  c.save(); c.translate(640 - aiPunch + (ko === 1 ? Math.min(t, 1) * 60 : 0), 410); if (ko === 1) c.rotate(-Math.min(t, 1) * 1.2); drawBlob(c, 0, 0, 36 + k.lv * 3, { col: L.col, t: tNow * 3, moving: false, look: -1 }); txt('\uD83E\uDD4A', -48, 6, 34, '#fff'); c.restore();
  shadowTxt(S.name || 'You', 320, 360, 14, '#ffd23f'); shadowTxt(L.n + ' boxer', 640, 360, 14, '#fff');
  if (ph === 'ready') { shadowTxt(t < 1 ? '3' : t < 2 ? '2' : '1', 480, 120, 90, '#ffd23f'); txt(L.n + ' match: get ready to mash the 5 key!', 480, 40, 22, '#fff'); }
  if (ph === 'fight') {
    const left = Math.max(0, BOX_TIME - t), tot = Math.max(1, k.me + k.ai), frac = k.me / tot;
    shadowTxt('MASH THE 5 KEY!', 480, 36, 34, '#ffd23f'); rr(140, 62, 680, 34, 17, '#000a', '#fff'); rect(146, 68, 668, 22, '#c22'); rect(146, 68, 668 * (k.me + k.ai ? frac : 0.5), 22, '#2ecc71'); rect(478, 64, 4, 30, '#fff');
    txt('YOU: ' + k.me, 220, 112, 20, '#7dffa8'); txt('BOXER: ' + k.ai, 740, 112, 20, '#ff8a8a'); shadowTxt(Math.ceil(left) + 's', 480, 130, 30, left < 6 ? '#ff5d6c' : '#fff');
    if (Math.floor(tNow * 6) % 2 === 0) shadowTxt('5', 480, 255, 70, '#ffd23f');
  }
  if (ph === 'win') { shadowTxt('K.O.! YOU WIN!', 480, 90, 52, '#7dffa8'); txt('+' + L.win + ' points', 480, 135, 22, '#fff'); }
  if (ph === 'lose') { shadowTxt('YOU LOST', 480, 90, 48, '#ff6b7a'); txt(k.me + ' to ' + k.ai + '. Train and try again!', 480, 130, 20, '#fff'); }
}
const exitBoxing = () => { closeModal(); goto('neighborhood2', 480, 515); };
SC.boxing = {
  arrows: [{ x: 480, y: 560, label: () => '\u2193 Exit', act: exitBoxing }], edges: {}, portals: [],
  solids: [[150, 90, 660, 150]],
  get inter() { return [{ x: 480, y: 270, r: 80, label: 'Step into the ring (boxing)', act() { boxMenu(); } }, { x: 480, y: 545, r: 70, label: 'Leave the Boxing Arena', act: exitBoxing }]; },
  draw() { const c = ctx; rect(0, 0, W, H, '#3a2a2a'); rect(0, 0, W, 90, '#5c1f2a'); shadowTxt('\uD83E\uDD4A BOXING ARENA', 480, 28, 26, '#fff'); for (let i = 0; i < 12; i++) rect(i * 80, 90 + (i % 2) * 0, 40, 6, '#0003');
    rect(150, 110, 660, 130, '#caa56d'); [0, 1, 2].forEach(r => rect(150, 120 + r * 34, 660, 5, ['#e63946', '#fff', '#3a86ff'][r])); [150, 810].forEach(x => rect(x - 5, 100, 10, 150, '#555'));
    drawBlob(c, 480, 180, 24, { col: '#d62839', t: tNow, moving: false, look: 1 }); txt('\uD83E\uDD4A', 510, 186, 24, '#fff'); rr(380, 118, 200, 24, 10, '#fff', '#d62839'); txt('Wanna box? Press Q!', 480, 130, 14, '#a01020');
    for (let i = 0; i < 5; i++) { rect(60 + i * 180, 360, 90, 20, '#222'); rect(60 + i * 180, 340, 90, 20, '#5a3a3a'); }
    rect(400, 530, 160, 70, '#c9a46a'); txt('EXIT', 480, 575, 18, '#555'); } };
/* ---- Sledgehammer: smash buildings you built; the chopped trees grow back ---- */
const SLEDGE_COST = 800, BUILT = { house: 'House', mall: 'Mall', depot: 'Storage Depot', petshop: 'Pet Shop' };
function smashBuilding(k) {
  const b = S[k]; if (!b) return; const T = TREES[b.s], cut = cutOf(b.s); let n = 0;
  if (T) T.list.forEach((t, i) => { if (cut[i] && Math.hypot(t[0] - b.x, t[1] - b.y) < 230) { delete cut[i]; n++; } });
  if (k === 'house') S.fl.forEach(o => { o.pos = null; });
  S[k] = null; save(); toast('CRASH! The ' + BUILT[k] + ' was smashed to bits.' + (n ? ' ' + n + ' trees grew back!' : '')); renderBoosts();
}
function sledgeEntries(list) {
  if (!S.inv.some(e => e && e.id === 'sledge')) return;
  Object.keys(BUILT).forEach(k => { const b = S[k]; if (b && b.s === scene) list.push({ x: b.x - 100, y: b.y + 80, r: 60, label: '\uD83D\uDD28 Smash the ' + BUILT[k] + ' with the Sledgehammer', act() { smashBuilding(k); } }); });
}
/* ---------------- Pet Shop (top-left trees): buy an emoji pet and name it ---------------- */
const PETSHOP_COST = 2000, PET_MAX = 6;
S.petshop = S.petshop && typeof S.petshop === 'object' && SC[S.petshop.s] ? S.petshop : null; S.pets = Array.isArray(S.pets) ? S.pets.filter(p => p && p.e).slice(0, PET_MAX).map(p => ({ e: String(p.e), n: String(p.n || 'Pet').slice(0, 14), price: +p.price || 0, fed: +p.fed || Date.now() })) : [];
const PETSTOCK = [['\uD83D\uDC36', 'Puppy', 150], ['\uD83D\uDC31', 'Kitten', 150], ['\uD83D\uDC30', 'Bunny', 140], ['\uD83D\uDC39', 'Hamster', 100], ['\uD83D\uDC2D', 'Mouse', 80], ['\uD83D\uDC26', 'Birdie', 90], ['\uD83D\uDC20', 'Fishy', 70], ['\uD83D\uDC22', 'Turtle', 110], ['\uD83E\uDD8E', 'Lizard', 120], ['\uD83D\uDC38', 'Froggy', 90], ['\uD83D\uDC25', 'Chick', 80], ['\uD83E\uDD86', 'Duckling', 100], ['\uD83D\uDC37', 'Piglet', 160], ['\uD83D\uDC11', 'Lamb', 170], ['\uD83D\uDC34', 'Pony', 400], ['\uD83E\uDD8A', 'Fox', 300], ['\uD83D\uDC3C', 'Panda', 600], ['\uD83D\uDC28', 'Koala', 550], ['\uD83E\uDD81', 'Lion Cub', 700], ['\uD83D\uDC2F', 'Tiger Cub', 700], ['\uD83E\uDD89', 'Owl', 250], ['\uD83E\uDD9C', 'Parrot', 260], ['\uD83D\uDC27', 'Penguin', 350], ['\uD83E\uDD8B', 'Butterfly', 120], ['\uD83D\uDC1D', 'Bee', 60], ['\uD83D\uDC19', 'Octopus', 280], ['\uD83E\uDD96', 'Dino', 900], ['\uD83E\uDD84', 'Unicorn', 1500], ['\uD83D\uDC09', 'Dragon', 2000], ['\uD83D\uDC7E', 'Space Alien', 800]];
function petshopSite(sc) {
  const T = TREES[sc]; if (!T || S.petshop || !S.owned.blueprint || !HOUSE_SCENES.includes(sc)) return null;
  const ok = T.list.map((t, i) => i).filter(i => !(sc === 'hub' && (i === 2 || i === 8)));
  const mallT = ok.slice().sort((a, b) => (T.list[b][0] + T.list[b][1]) - (T.list[a][0] + T.list[a][1])).slice(0, 2);
  const rest = ok.filter(i => !mallT.includes(i)), depT = rest.slice().sort((a, b) => (T.list[b][0] - T.list[b][1]) - (T.list[a][0] - T.list[a][1])).slice(0, 3);
  const top = rest.filter(i => !depT.includes(i)).sort((a, b) => (T.list[a][0] + T.list[a][1]) - (T.list[b][0] + T.list[b][1])).slice(0, 3);
  const cut = cutOf(sc), done = top.filter(i => cut[i]); if (done.length < 2) return null;
  const cx = done.reduce((q, i) => q + T.list[i][0], 0) / done.length, cy = done.reduce((q, i) => q + T.list[i][1], 0) / done.length;
  return { x: Math.round(clamp(cx, 125, W - 125)), y: Math.round(clamp(cy + 20, 160, 440)) };
}
let petshopOffer = null;
function drawPetshopExt(d) {
  const x = d.x, y = d.y; rect(x - 115, y + 48, 230, 8, '#0003'); rect(x - 110, y - 50, 220, 98, '#ffd6e7'); rect(x - 118, y - 66, 236, 18, '#e0457b');
  for (let i = 0; i < 8; i++) rect(x - 118 + i * 30, y - 66, 15, 18, '#fff'); rect(x - 90, y - 30, 56, 40, '#9fd0ff'); rect(x + 34, y - 30, 56, 40, '#9fd0ff'); rect(x - 14, y - 10, 28, 58, '#a0522d');
  txt('\uD83D\uDC36', x - 62, y - 8, 22, '#000'); txt('\uD83D\uDC31', x + 62, y - 8, 22, '#000'); rr(x - 60, y - 96, 120, 28, 8, '#fff', '#e0457b'); txt('\uD83D\uDC3E PET SHOP', x, y - 82, 16, '#e0457b');
}
const petEl = document.createElement('div');
petEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#2a1a26;border:4px solid #e0457b;border-radius:18px;padding:12px;color:#fff;font:600 13px sans-serif;display:none;width:min(520px,96vw);max-height:92vh;overflow:auto;box-shadow:0 8px 30px #000b';
document.body.appendChild(petEl); let petSel = 0;
function petOpen() { modal = 'petshop'; keys = {}; petRender(); petEl.style.display = 'block'; }
function petRender(msg) {
  const bs = 'padding:5px 10px;margin:2px;border-radius:8px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222', p = PETSTOCK[petSel];
  let h = '<div style="display:flex;align-items:center"><b style="font-size:19px;flex:1;color:#ffd23f">\uD83D\uDC3E Pet Shop</b><button data-pt="x" style="' + bs + '">Close</button></div>' + (msg ? '<div style="margin:6px 0;padding:6px 10px;border-radius:10px;background:#fff;color:#222">' + msg + '</div>' : '');
  h += '<div style="margin:6px 0">Pick a pet, give it a name, and take it home! It follows you around (up to ' + PET_MAX + ' pets). Press Q next to a pet to pat it for +1 point.</div><div>' + PETSTOCK.map((q, i) => '<button data-pt="s' + i + '" title="' + q[1] + ' (' + q[2] + ' pts)" style="width:46px;height:46px;margin:2px;border-radius:10px;border:3px solid ' + (i === petSel ? '#ffd23f' : '#fff3') + ';background:#3b2535;font-size:24px;cursor:pointer">' + q[0] + '</button>').join('') + '</div>';
  h += '<div style="margin:8px 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="font-size:30px">' + p[0] + '</span><b>' + p[1] + '</b> <input id="ptName" maxlength="14" placeholder="Name your pet" value="' + p[1] + '" style="padding:6px;border-radius:8px;border:0;width:140px"><button data-pt="buy" style="' + bs + '" ' + (S.points < p[2] || S.pets.length >= PET_MAX ? 'disabled' : '') + '>Buy (' + p[2] + ' pts)</button></div>';
  h += '<div style="margin-top:8px"><b>\uD83E\uDDB4 Pet items (for pets only)</b></div>' + PETITEMS.map(x => '<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #fff2"><div style="flex:1;text-align:left"><b>' + x[1] + ' ' + x[2] + '</b><br><small style="opacity:.8">' + x[5] + '</small></div><button data-pt="i' + x[0] + '" style="padding:5px 10px;border-radius:8px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222" ' + (S.points < x[3] ? 'disabled' : '') + '>' + x[3] + ' pts</button></div>').join('') + '<div style="margin-top:10px"><b>Your pets (' + S.pets.length + '/' + PET_MAX + ')</b></div>' + (S.pets.length ? S.pets.map((q, i) => '<div style="display:flex;align-items:center;gap:6px;margin:4px 0"><span style="font-size:24px">' + q.e + '</span><input data-ptn="' + i + '" maxlength="14" value="' + q.n.replace(/"/g, '') + '" style="padding:4px;border-radius:6px;border:0;width:130px"><button data-pt="r' + i + '" style="' + bs + '">Rename</button><button data-pt="f' + i + '" style="' + bs + '">Say goodbye</button></div>').join('') : '<small style="opacity:.7">No pets yet</small>');
  petEl.innerHTML = h;
}
petEl.addEventListener('click', e => {
  const b = e.target.closest('[data-pt]'); if (!b) return; const a = b.dataset.pt;
  if (a === 'x') return closeModal();
  if (a[0] === 's') { petSel = +a.slice(1); return petRender(); }
  if (a[0] === 'i') { const it = PETITEMS.find(x => x[0] === a.slice(1)); if (it && S.points >= it[3]) { const id = 'pi:' + it[0]; if (canAdd(id)) { S.points -= it[3]; addItem(id); save(); renderBoosts(); return petRender('Bought ' + it[2] + '! It is in your backpack. Use it next to your pet.'); } return petRender('Your backpack is full!'); } return; }
  if (a === 'buy') { const p = PETSTOCK[petSel], nm = (petEl.querySelector('#ptName').value || p[1]).trim().slice(0, 14) || p[1]; if (S.points >= p[2] && S.pets.length < PET_MAX) { S.points -= p[2]; S.pets.push({ e: p[0], n: nm, price: p[2], fed: Date.now() }); save(); renderBoosts(); return petRender('Yay! ' + nm + ' the ' + p[1] + ' is yours!'); } }
  if (a[0] === 'r') { const i = +a.slice(1), inp = petEl.querySelector('[data-ptn="' + i + '"]'); if (S.pets[i] && inp) { S.pets[i].n = (inp.value || 'Pet').trim().slice(0, 14) || 'Pet'; save(); return petRender('Renamed to ' + S.pets[i].n + '!'); } }
  if (a[0] === 'f') { const i = +a.slice(1); if (S.pets[i]) { const q = S.pets.splice(i, 1)[0]; save(); return petRender(q.n + ' went to a new home. Bye!'); } }
});
/* ---- enterable pet shop + depot, pet food and hunger ---- */
PETSTOCK.forEach(q => { q[2] = Math.max(100, Math.min(500, q[2])); });
const PET_HUNGRY = 15 * 60e3, PET_GONE = 45 * 60e3, PETFOOD_COST = 40;
S.pets.forEach(p => { p.fed = +p.fed || Date.now(); });
function exitBuilding(b) { closeModal(); if (b) goto(b.s, b.x, b.y + 92); else goto('hub', 480, 470); }
function interiorDraw(floor, wall, title, deco) { const c = ctx; rect(0, 0, W, H, floor); rect(0, 0, W, 130, wall); rect(0, 126, W, 6, '#0003'); shadowTxt(title, 480, 28, 24, '#fff'); deco(c); rect(400, 540, 160, 60, '#c9bfa8'); txt('EXIT', 480, 575, 18, '#555'); }
SC.petshop = {
  arrows: [{ x: 480, y: 560, label: () => '\u2193 Exit', act: () => exitBuilding(S.petshop) }], edges: {}, portals: [],
  solids: [[200, 70, 560, 70]],
  get inter() { return [{ x: 480, y: 200, r: 70, label: 'Talk to the pet seller (buy a pet)', act() { petOpen(); } }, { x: 480, y: 545, r: 70, label: 'Leave the Pet Shop', act() { exitBuilding(S.petshop); } }]; },
  draw() { interiorDraw('#f4dbe6', '#ffb8d1', '\uD83D\uDC3E PET SHOP', c => { for (let i = 0; i < 6; i++) { rr(60 + i * 140, 80, 100, 40, 8, '#fff8', '#e0457b'); txt(PETSTOCK[(i * 5 + 1) % PETSTOCK.length][0], 110 + i * 140, 100, 26, '#000'); } drawBlob(c, 480, 175, 24, { col: '#ffd23f', t: tNow, moving: false, look: 1 }); rr(380, 120, 200, 26, 10, '#fff', '#e0457b'); txt('Hey! Come buy a pet! (Q)', 480, 133, 14, '#c2185b'); rect(420, 200, 120, 22, '#a0522d'); }); } };
SC.depot = {
  arrows: [{ x: 480, y: 560, label: () => '\u2193 Exit', act: () => exitBuilding(S.depot) }], edges: {}, portals: [],
  solids: [[60, 70, 840, 60]],
  get inter() { const a = [0, 1, 2, 3, 4, 5].map(i => ({ x: 130 + i * 140, y: 190, r: 60, label: S.store.cap ? 'Open storage unit ' + (i + 1) : 'Storage unit (rent a container first)', act() { depotOpen(); } })); a.push({ x: 480, y: 330, r: 70, label: 'Talk to the clerk (rent a container)', act() { depotOpen(); } }, { x: 480, y: 545, r: 70, label: 'Leave the Storage Depot', act() { exitBuilding(S.depot); } }); return a; },
  draw() { interiorDraw('#c9ced6', '#7c8696', '\uD83D\uDCE6 STORAGE DEPOT', c => { for (let i = 0; i < 6; i++) { rect(80 + i * 140, 70, 100, 100, '#e8a21a'); for (let k = 0; k < 7; k++) rect(80 + i * 140, 76 + k * 14, 100, 2, '#b87a0a'); } drawBlob(c, 480, 300, 24, { col: '#4fd1ff', t: tNow, moving: false, look: 1 }); rect(430, 325, 100, 18, '#8a6a45'); rr(380, 255, 200, 24, 10, '#fff', '#555'); txt('Need some space? (Q)', 480, 267, 13, '#333'); }); } };
setTimeout(() => { SCENE_NAMES.boxing = 'Boxing Arena'; SCENE_NAMES.petshop = 'Pet Shop'; SCENE_NAMES.depot = 'Storage Depot'; SCENE_NAMES.mall = 'Mall'; }, 0);
// hunger
function petStatus(p) { const a = Date.now() - p.fed; return a > PET_GONE * 0.66 ? 'STARVING' : a > PET_HUNGRY ? 'hungry' : 'full'; }
function feedPet(p, i) { p.fed = Date.now(); p.warn = false; S.inv[i] = null; S.points += 2; renderInv(); save(); toast(p.n + ' munches the food. Yum! +2 points'); }
function feedUse(i) { const hungry = S.pets.slice().sort((a, b) => a.fed - b.fed)[0]; if (!hungry) { toast('You have no pets to feed! Buy one at a Pet Shop'); return; } feedPet(hungry, i); }
setInterval(() => {
  if (!S.pets.length) return; const now = Date.now();
  S.pets.forEach(p => { const a = now - p.fed; if (a > PET_GONE * 0.66 && !p.warn) { p.warn = true; toast(p.n + ' is very hungry! Feed it pet food soon or it will run away!'); } if (a > PET_GONE && !p.run) { p.run = 1; toast(p.n + ' ran away because nobody fed it...'); } });
  if (S.pets.some(p => p.run && (p.x == null || p.x < -40 || p.x > W + 40 || p.run > 7))) { S.pets = S.pets.filter(p => !(p.run && (p.x == null || p.x < -40 || p.x > W + 40 || p.run > 7))); save(); }
}, 2000);
/* ---- Pet items (sold at the Pet Shop): toys to fetch, treats, accessories ---- */
const PETITEMS = [
  ['tennis', '\uD83C\uDFBE', 'Tennis Ball', 25, 'toy', 'Fetch! Throw it for your dog, cat or any pet: they run after it and bring it back. +3 points. Reusable.'],
  ['frisbee', '\uD83E\uDD4F', 'Frisbee', 40, 'toy', 'A flying disc for fetch. Your pet zooms after it and brings it back. +3 points. Reusable.'],
  ['bone', '\uD83E\uDDB4', 'Chew Bone', 30, 'toy', 'A chewy bone to fetch with your dog or other pet. +3 points. Reusable.'],
  ['squeaky', '\uD83E\uDDF8', 'Squeaky Toy', 35, 'toy', 'Squeak squeak! Throw it for your pet to fetch. +3 points. Reusable.'],
  ['rope', '\uD83E\uDEA2', 'Tug Rope', 45, 'toy', 'A rope toy to play fetch and tug with your pet. +3 points. Reusable.'],
  ['yarn', '\uD83E\uDDF6', 'Ball of Yarn', 25, 'toy', 'Perfect for cats! Roll it and your pet chases it and brings it back. +3 points. Reusable.'],
  ['feather', '\uD83E\uDEB6', 'Feather Wand', 50, 'toy', 'Wave it and your cat or pet pounces and fetches it. +3 points. Reusable.'],
  ['laser', '\uD83D\uDD34', 'Laser Pointer', 70, 'toy', 'A red dot for your pet to chase across the ground and back. +3 points. Reusable.'],
  ['catmouse', '\uD83D\uDC2D', 'Catnip Mouse', 40, 'toy', 'A toy mouse for your cat or pet to fetch. +3 points. Reusable.'],
  ['bell', '\uD83D\uDD14', 'Jingle Ball', 35, 'toy', 'A ball with a bell inside. Throw it for your pet to fetch. +3 points. Reusable.'],
  ['stick', '\uD83E\uDEB5', 'Fetch Stick', 20, 'toy', 'A good stick for fetch with your dog or any pet. +3 points. Reusable.'],
  ['boomer', '\uD83E\uDE83', 'Boomerang', 60, 'toy', 'Throw it far! Your pet runs to get it and brings it back. +3 points. Reusable.'],
  ['football', '\uD83C\uDFC8', 'Mini Football', 55, 'toy', 'A little football for pet fetch. +3 points. Reusable.'],
  ['duck', '\uD83E\uDD86', 'Rubber Duck', 30, 'toy', 'A floaty duck for your pet to fetch. +3 points. Reusable.'],
  ['kibble', '\uD83E\uDD63', 'Dog Treat', 20, 'treat', 'A tasty treat for your pet. Feeds them so they will not run away, and +2 points. Used up.'],
  ['fishtreat', '\uD83D\uDC1F', 'Fish Treat', 25, 'treat', 'Yummy fish for cats and other pets. Feeds your pet, +2 points. Used up.'],
  ['seeds', '\uD83C\uDF3B', 'Birdseed', 15, 'treat', 'Seeds for birds and small pets. Feeds your pet, +2 points. Used up.'],
  ['carrot', '\uD83E\uDD55', 'Bunny Carrot', 15, 'treat', 'A crunchy carrot for bunnies and other pets. Feeds your pet, +2 points. Used up.'],
  ['cheese', '\uD83E\uDDC0', 'Cheese Bits', 15, 'treat', 'Little cheese bits for mice and hamsters (any pet likes them). Feeds your pet, +2 points. Used up.'],
  ['bowl', '\uD83E\uDD63', 'Fancy Food Bowl', 90, 'treat', 'A big bowl of the good stuff! Feeds your pet fully, +4 points. Used up.'],
  ['bow', '\uD83C\uDF80', 'Pet Bow', 60, 'acc', 'Accessory for your pet! Put a pretty bow on the pet next to you. Shows above them.'],
  ['petcap', '\uD83E\uDDE2', 'Pet Cap', 60, 'acc', 'Accessory for your pet: a little cap on the pet next to you.'],
  ['petcrown', '\uD83D\uDC51', 'Pet Crown', 200, 'acc', 'Accessory for your pet: make them the king or queen of pets!'],
  ['petglass', '\uD83D\uDD76\uFE0F', 'Pet Sunglasses', 80, 'acc', 'Accessory for your pet: cool shades for the pet next to you.'],
  ['petparty', '\uD83C\uDF89', 'Party Hat for Pets', 50, 'acc', 'Accessory for your pet: a party hat for the pet next to you.'],
  ['pettie', '\uD83C\uDF1F', 'Pet Star Badge', 120, 'acc', 'Accessory for your pet: a shiny star badge.'],
  ['petflower', '\uD83C\uDF38', 'Pet Flower Crown', 90, 'acc', 'Accessory for your pet: a flower on their head.'],
  ['petscarf', '\uD83E\uDDE3', 'Pet Scarf', 70, 'acc', 'Accessory for your pet: a warm scarf for the pet next to you.']
];
const petItemInfo = id => { const m = /^pi:(.+)$/.exec(id || ''); return m ? PETITEMS.find(x => x[0] === m[1]) : null; };
function petItemUse(i) {
  const e = S.inv[i], it = e && petItemInfo(e.id); if (!it) return; const p = nearMyPet();
  if (!p) { toast(S.pets.length ? 'Stand next to your pet first, then use this' : 'You have no pets. Buy one at the Pet Shop first!'); return; }
  if (it[4] === 'toy') { if (p.fetch) { toast(p.n + ' is already running!'); return; } p.fetch = { t: 0, fx: clamp(p.x + (P.look || 1) * 190, 60, W - 60), fy: clamp(p.y + (Math.random() * 60 - 30), 160, H - 60), e: it[1] }; toast('You throw the ' + it[2] + '! ' + p.n + ' runs after it'); }
  else if (it[4] === 'treat') { p.fed = Date.now(); p.warn = false; S.points += it[2] === 'Fancy Food Bowl' ? 4 : 2; S.inv[i] = null; renderInv(); save(); toast(p.n + ' munches the ' + it[2] + '. Yum!'); }
  else { p.acc = it[1]; S.inv[i] = null; renderInv(); save(); toast(p.n + ' is wearing the ' + it[2] + '! ' + it[1]); }
}
function petFetchTick(p, dt) { // returns true while fetching
  const f = p.fetch; if (!f) return false; f.t += dt; const go = f.t < 1.4, tx = go ? f.fx : P.x - 30, ty = go ? f.fy : P.y + 14, d = Math.hypot(tx - p.x, ty - p.y);
  if (d > 4) { const sp = Math.min(d, 280 * dt); p.x += (tx - p.x) / d * sp; p.y += (ty - p.y) / d * sp; }
  if (!go && (d < 40 || f.t > 4)) { p.fetch = null; S.points += 3; save(); toast(p.n + ' brought it back! +3 points'); }
  return true;
}
const nearMyPet = () => { let b = null, bd = 80; S.pets.forEach(p => { if (p.run || p.x == null) return; const d = Math.hypot(p.x - P.x, p.y - P.y); if (d < bd) { bd = d; b = p; } }); return b; };
function patMyPet(p) { const fi = S.inv.findIndex(e => e && e.id === 'petfood'); if (fi >= 0 && petStatus(p) !== 'full') { feedPet(p, fi); return; } p.love = 1; if (p.cd > 0) toast('You pat ' + p.n + '. ' + p.e); else { p.cd = 20; S.points += 1; toast(p.n + ' loves it! +1 point'); } }
function petsTick(dt) {
  let prev = S.kids.length && S.kids[0].x != null ? { x: S.kids[0].x, y: S.kids[0].y } : { x: P.x, y: P.y };
  S.pets.forEach((p, i) => {
    if (!p.run && petFetchTick(p, dt)) { p.t = (p.t || 0) + dt; return; }
    if (p.run) { p.run += dt; p.rx = p.rx || (p.x < P.x ? -1 : 1); p.x += p.rx * 260 * dt; p.t = (p.t || 0) + dt; return; }
    const tx = prev.x + (i % 2 ? 36 : -36) * (1 + (i >> 1) * 0.5), ty = prev.y + 16 + (i >> 1) * 6, px = p.x == null ? tx : p.x, py = p.y == null ? ty : p.y, d = Math.hypot(tx - px, ty - py);
    if (p.x == null || d > 420) { p.x = tx; p.y = ty; } else if (d > 5) { const sp = Math.min(d, 120 * dt); p.x += (tx - p.x) / d * sp; p.y += (ty - p.y) / d * sp; }
    if (p.run) { p.run += dt; p.rx = p.rx || (p.x < P.x ? -1 : 1); p.x += p.rx * 260 * dt; } p.t = (p.t || 0) + dt; if (p.cd > 0) p.cd -= dt; if (!p.run) prev = { x: p.x, y: p.y };
  });
}
function drawPet(p) { if (p.fetch && p.fetch.t < 1.4) txt(p.fetch.e, p.fetch.fx, p.fetch.fy - 6, 20, '#000'); if (p.acc) txt(p.acc, p.x, p.y - 34, 16, '#000'); if (nearMyPet() === p) shadowTxt('E: Pat', p.x, p.y - 38, 12, '#fff'); const bob = Math.abs(Math.sin((p.t || 0) * 6)) * 3; txt(p.e, p.x, p.y - bob, 24, '#000'); shadowTxt(p.n + (petStatus(p) !== 'full' ? ' \uD83C\uDF56?' : ''), p.x, p.y - 22, 11, '#ffd9ee'); }
/* ---------------- Storage Depot (top-right trees): rent a small (50) or large (150) storage container ---------------- */
const DEPOT_COST = 2500, STORE_SMALL = [50, 800], STORE_LARGE = [150, 2000];
S.depot = S.depot && typeof S.depot === 'object' && SC[S.depot.s] ? S.depot : null; S.store = S.store && Array.isArray(S.store.items) ? { cap: Math.max(0, +S.store.cap | 0), items: S.store.items.filter(e => e && e.id).slice(0, 150) } : { cap: 0, items: [] };
const depotRect = d => [d.x - 120, d.y - 70, 240, 120];
function depotSite(sc) {
  const T = TREES[sc]; if (!T || S.depot || !S.owned.blueprint || !HOUSE_SCENES.includes(sc)) return null;
  const ok = T.list.map((t, i) => i).filter(i => !(sc === 'hub' && (i === 2 || i === 8)));
  const mallT = ok.slice().sort((a, b) => (T.list[b][0] + T.list[b][1]) - (T.list[a][0] + T.list[a][1])).slice(0, 2);
  const top = ok.filter(i => !mallT.includes(i)).sort((a, b) => (T.list[b][0] - T.list[b][1]) - (T.list[a][0] - T.list[a][1])).slice(0, 3);
  const cut = cutOf(sc), done = top.filter(i => cut[i]); if (done.length < 2) return null;
  const cx = done.reduce((q, i) => q + T.list[i][0], 0) / done.length, cy = done.reduce((q, i) => q + T.list[i][1], 0) / done.length;
  return { x: Math.round(clamp(cx, 135, W - 135)), y: Math.round(clamp(cy + 20, 160, 440)) };
}
let depotOffer = null;
function drawDepotExt(d) {
  const c = ctx, x = d.x, y = d.y; rect(x - 125, y + 48, 250, 8, '#0003'); rect(x - 120, y - 50, 240, 100, '#9aa7b8'); rect(x - 126, y - 62, 252, 14, '#5b6778');
  for (let i = 0; i < 4; i++) { rect(x - 108 + i * 55, y - 28, 46, 70, '#e8a21a'); for (let k = 0; k < 5; k++) rect(x - 108 + i * 55, y - 24 + k * 13, 46, 2, '#b87a0a'); }
  rr(x - 70, y - 90, 140, 28, 8, '#fff', '#5b6778'); txt('\uD83D\uDCE6 STORAGE', x, y - 76, 18, '#3b4658');
}
const depotEl = document.createElement('div');
depotEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;background:#1c2330;border:4px solid #e8a21a;border-radius:18px;padding:12px;color:#fff;font:600 13px sans-serif;display:none;width:min(560px,96vw);max-height:92vh;overflow:auto;box-shadow:0 8px 30px #000b';
document.body.appendChild(depotEl);
function depotOpen() { modal = 'depot'; keys = {}; depotRender(); depotEl.style.display = 'block'; }
function depotRender() {
  const st = S.store, bs = 'padding:5px 10px;margin:2px;border-radius:8px;border:0;font:700 13px sans-serif;cursor:pointer;background:#ffd24a;color:#222', cell = (e, a, i) => { const l = lootById(e.id); return '<button data-dp="' + a + i + '" title="' + (l ? l.name : e.id) + '" style="width:48px;height:48px;margin:2px;border-radius:8px;border:2px solid #fff4;background:#2c3748;font-size:24px;cursor:pointer;color:#fff">' + (l ? l.icon : '?') + '</button>'; };
  let h = '<div style="display:flex;align-items:center"><b style="font-size:19px;flex:1;color:#ffd23f">\uD83D\uDCE6 Storage Depot</b><button data-dp="x" style="' + bs + '">Close</button></div>';
  h += '<div style="margin:6px 0;opacity:.9">' + (st.cap ? 'Your storage container: <b>' + st.items.length + ' / ' + st.cap + '</b> slots used. Click a backpack item to put it away, or a stored item to take it out.' : 'You have no storage container yet. Rent one to keep lots of stuff safe!') + '</div>';
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap"><button data-dp="rs" style="' + bs + '" ' + (st.cap >= STORE_SMALL[0] || S.points < STORE_SMALL[1] ? 'disabled' : '') + '>Small container: 50 slots (' + STORE_SMALL[1] + ' pts)</button><button data-dp="rl" style="' + bs + '" ' + (st.cap >= STORE_LARGE[0] || S.points < STORE_LARGE[1] ? 'disabled' : '') + '>Large container: 150 slots (' + STORE_LARGE[1] + ' pts)</button></div>';
  if (st.cap) {
    h += '<div style="margin-top:8px"><b>\uD83D\uDCE6 In storage</b></div><div>' + (st.items.length ? st.items.map((e, i) => cell(e, 'w', i)).join('') : '<small style="opacity:.7">Empty</small>') + '</div>';
    const bag = S.inv.map((e, i) => e && !(lootById(e.id) || {}).gadget ? cell(e, 'd', i) : '').join('');
    h += '<div style="margin-top:8px"><b>\uD83C\uDF92 In your backpack</b></div><div>' + (bag || '<small style="opacity:.7">Nothing to store</small>') + '</div>';
  }
  depotEl.innerHTML = h;
}
depotEl.addEventListener('click', e => {
  const b = e.target.closest('[data-dp]'); if (!b) return; const a = b.dataset.dp, st = S.store;
  if (a === 'x') return closeModal();
  if (a === 'rs' && st.cap < 50 && S.points >= STORE_SMALL[1]) { S.points -= STORE_SMALL[1]; st.cap = 50; toast('You rented a small storage container (50 slots)'); }
  else if (a === 'rl' && st.cap < 150 && S.points >= STORE_LARGE[1]) { S.points -= STORE_LARGE[1]; st.cap = 150; toast('You rented a large storage container (150 slots)'); }
  else if (a[0] === 'd') { const i = +a.slice(1), it = S.inv[i]; if (it && st.items.length < st.cap) { st.items.push({ id: it.id, n: 1 }); if (it.n > 1) it.n--; else S.inv[i] = null; renderInv(); } else if (it) toast('The container is full!'); }
  else if (a[0] === 'w') { const i = +a.slice(1), it = st.items[i]; if (it) { if (addItem(it.id)) st.items.splice(i, 1); else toast('Your backpack is full!'); } }
  save(); renderBoosts(); depotRender();
});
function updateWorld(dt) {
  jailTick(dt); mzTick(dt); if (!game && !paused && !labBackup && scene !== 'jail' && !cop) { kidsTick(dt); petsTick(dt); }
  if (!game && !paused && !labBackup && OUT.includes(scene)) animalsTick(dt);
  if (lastNight && !isNight) newDay(); lastNight = isNight;
  if (!game && !paused) updateMonsters(dt);
  npcTick(dt);
  tNow += dt; P.t += dt; portalCd -= dt; if (mapOpen) return;
  // sickness: after 10 game days (1 hour of play) you get sick and throw up once a game day (6 min) until you sleep in your bed
  S.sickClock = (+S.sickClock || 0) + dt;
  if (!S.sick && S.sickClock >= 3600) { S.sick = true; S.sickClock = 0; pukeT = 0; toast('You feel sick... sleep in your bed to get better'); save(); }
  if (S.sick) { pukeT += dt; if (pukeT >= 360) { pukeT = 0; pukes.push({ x: P.x + 18, y: P.y + 10, s: scene, t: 0 }); toast('Blegh! You threw up \uD83E\uDD22'); } }
  for (let i = pukes.length - 1; i >= 0; i--) { pukes[i].t += dt; if (pukes[i].t > 25) pukes.splice(i, 1); }
  worldTick();
  const sc = SC[scene];
  if (playTick(dt)) return;
  if (idadTick(dt)) return;
  if (fanOn && S.owned.fan && P.zz) S.points += 5 * dt;
  if (S.owned.solar && !isNight) S.points += 2 * dt; if (bubOn && S.owned.bubbles) S.points += dt; if (droneOn && S.owned.drone) S.points += 3 * dt; if (isOn('mask') && P.zz) S.points += 3 * dt; S.points += dt * (fxSum(isNight ? 'night' : 'day') + (P.zz ? fxSum('sleep') : 0) + (P.moving ? fxSum('walk') : fxSum('idle')));
  if (!modal) {
    let vx = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0);
    let vy = (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0);
    if (joy.on) { vx += joy.x; vy += joy.y; }
    if (Date.now() < dizzyUntil) { vx = -vx; vy = -vy; }
    if (P.dead || deathFx) { vx = 0; vy = 0; P.sit = false; P.moving = false; }
    if (passOut > 0) { vx = 0; vy = 0; passOut -= dt; if (passOut <= 0) { P.sleep = false; toast('You wake up, feeling rested'); } }
    else if (P.sit && P.couch) { // napping on the couch: day and night flip 3 times, then you pass out
      couchT += dt;
      if (couchT >= 4) { couchT = 0; couchN++; if (couchN >= 3) { couchN = 0; restWasher(); P.sit = false; P.couch = false; P.sleep = true; P.zz = true; P.moving = false; passOut = 7; toast('You are SO tired... you fall fast asleep on the floor! Zzz'); } else toast('Zzz... getting tired (' + couchN + '/3)'); }
    }
    if (vx || vy) { P.sit = false; P.sleep = false; P.couch = false; }
    P.moving = !!(vx || vy) && !P.sit && !P.sleep;
    if (P.moving) {
      const l = Math.hypot(vx, vy), sp = 175 * (isOn('boots') ? 1.4 : 1) * (isOn('turbo') ? 1.3 : 1) * (1 + fxSum('spd') / 100) * (hoverOn && S.owned.hover ? 1.6 : 1) * (blazeOn() ? 1.6 : 1) * (drive ? 2.3 : 1);
      if (vx) P.look = Math.sign(vx);
      const hit = (x, y) => sc.solids.some(s => { const cx = clamp(x, s[0], s[0] + s[2]), cy = clamp(y, s[1], s[1] + s[3]); return Math.hypot(x - cx, y - cy) < P.r * 0.8; });
      const stuck = hit(P.x, P.y); // if we ever start inside an obstacle, let us walk out
      const nx = clamp(P.x + vx / l * sp * dt, P.r, (sc.ww || W) - P.r); if (stuck || !hit(nx, P.y)) P.x = nx;
      const ny = clamp(P.y + vy / l * sp * dt, P.r, (sc.wh || H) - P.r); if (stuck || !hit(P.x, ny)) P.y = ny;
    }
    if (portalCd <= 0 && sc.edges && !P.sit) {
      const ed = sc.edges;
      const inY = e => !e[3] || (P.y >= e[3] && P.y <= e[4]); // some exits only exist where a path leaves the screen
      if (vx > 0 && P.x >= W - P.r - 1 && ed.right && inY(ed.right)) goto(ed.right[0], ed.right[1], ed.right[2]);
      else if (vx < 0 && P.x <= P.r + 1 && ed.left && inY(ed.left)) goto(ed.left[0], ed.left[1], ed.left[2]);
      else if (vy < 0 && P.y <= P.r + 1 && ed.up && P.x >= ed.up.x0 && P.x <= ed.up.x1) { P.y += 40; portalCd = 0.5; ed.up.act(); }
    }
    if (portalCd <= 0) for (const p of sc.portals) if (P.x > p.x && P.x < p.x + p.w && P.y > p.y - 4 && P.y < p.y + p.h + 4) { if (p.fly) startFlight(p.fly); else if (p.lab) enterLab(); else goto(p.to, p.sx, p.sy); break; }
  }
}
function nearest(ref) {
  const sc = SC[scene]; let best = null, bd = 1e9;
  const list = sc.inter.slice();
  remotes.forEach(r => { if (((r.eq && r.eq.dirty) | 0) & 16) list.push({ x: r.x, y: r.y, r: 70, label: 'Revive ' + (r.name || 'this player'), act() { reviveTarget = String(r.id); reviveUntil = Date.now() + 2500; toast('You are reviving ' + (r.name || 'them') + '...'); } }); });
  allHouses(scene).forEach(x => list.push({ x: x.h.x, y: x.h.y + 81, r: 56, label: x.own ? 'Enter the house' : "Enter " + x.name + "'s house", act() { if (x.own) { visiting = null; goto('house', 480, 510); } else { const v = housesSeen.get(x.pid); const gate = knGate(x, v); if (gate) { toast(gate); return; } visiting = { pid: x.pid, name: x.name, h: Object.assign({}, x.h), fl: v && v.fl ? v.fl : [] }; goto('house', 480, 510); toast("You are visiting " + x.name + "'s house"); } } }));
  (CARS[scene] || []).forEach(q => list.push({ x: q.x, y: q.y, r: 70, label: 'Take the car (H)', act() { startDrive(q); } }));
  S.kids.forEach((k, i) => { if (k.x != null && scene !== 'jail') list.push({ x: k.x, y: k.y, r: 52, label: 'Play with ' + k.name, act() { kidMenu(i); } }); });
  if (wildKid && wildKid.scene === scene) list.push({ x: wildKid.x, y: wildKid.y, r: 62, label: S.best.length ? (S.kids.length ? 'Meet ' + wildKid.name + ' (you already have a kid)' : 'Adopt ' + wildKid.name + ' (+1 point)') : 'Talk to the lost kid', act() { kidTalkWild(); } });
  if (isNH(scene)) {
    if (isNH(scene)) NPCS.filter(n => npcArea(n) === scene).forEach(n => { const g = npcGeo(n); list.push({ x: n.x, y: n.y, r: 60, label: 'Talk to ' + n.name, act() { openTalk(n); } }); list.push({ x: g.cx, y: g.doorY, r: 56, label: 'Enter ' + n.name + "'s house (knock first: M)", act() { enterNpcHouse(n); } }); });
    NH_LOTS.forEach(l => { if (l.a !== scene || l.npc != null || allHouses(scene).some(x => x.h.x === l.x && x.h.y === l.y)) return; list.push({ x: l.x, y: l.y + 81, r: 70, label: 'Buy this furnished house (' + SALE_PRICE + ' pts)', act() { buyLotHouse(l); } }); });
  }
  const TT = TREES[scene];
  if (TT) {
    const cut = cutOf(scene);
    TT.list.forEach((t, i) => {
      if (underHouse(scene, i)) return;
      if (!cut[i]) { if (S.owned.axe) list.push({ x: t[0], y: t[1] + 20, r: 48, label: 'Chop the tree', act() { cut[i] = true; save(); toast(houseSite(scene) ? 'You cleared some space! Stand there to build a house' : 'Chop! (free)'); } }); }
      else if (S.saplings > 0) list.push({ x: t[0], y: t[1] + 20, r: 48, label: 'Plant a sapling', act() { delete cut[i]; S.saplings--; save(); toast('You planted a sapling. A tree grows here again'); } });
    });
    if (S.mall && S.mall.s === scene) list.push({ x: S.mall.x, y: S.mall.y + 80, r: 70, label: 'Enter the Mall', act() { goto('mall', 480, 520); } });
    if (S.depot && S.depot.s === scene) list.push({ x: S.depot.x, y: S.depot.y + 70, r: 70, label: 'Enter the Storage Depot', act() { goto('depot', 480, 500); } });
    const ds0 = depotSite(scene); if (ds0) list.push({ x: ds0.x, y: ds0.y, r: 120, label: 'Build the Storage Depot (' + DEPOT_COST + ' pts)', act() { depotOffer = { s: scene, x: ds0.x, y: ds0.y }; mallOffer = null; houseOffer = null; openModal('house', false); } });
    sledgeEntries(list);
    if (S.petshop && S.petshop.s === scene) list.push({ x: S.petshop.x, y: S.petshop.y + 70, r: 70, label: 'Enter the Pet Shop', act() { goto('petshop', 480, 500); toast('The pet seller says: Hey! Come buy a pet if you want!'); } });
    const ps0 = petshopSite(scene); if (ps0) list.push({ x: ps0.x, y: ps0.y, r: 120, label: 'Build the Pet Shop (' + PETSHOP_COST + ' pts)', act() { petshopOffer = { s: scene, x: ps0.x, y: ps0.y }; depotOffer = null; mallOffer = null; houseOffer = null; openModal('house', false); } });
    const ms0 = mallSite(scene); if (ms0) list.push({ x: ms0.x, y: ms0.y, r: 120, label: 'Build the Mall (' + MALL_COST + ' pts)', act() { mallOffer = { s: scene, x: ms0.x, y: ms0.y }; houseOffer = null; openModal('house', false); } });
    const st = S.house ? null : houseSite(scene);
    if (st) list.push({ x: st.x, y: st.y, r: 120, label: 'Build a house (' + HOUSE_COST + ' pts)', act() { houseOffer = { s: scene, x: st.x, y: st.y }; openModal('house', false); } });
  }
  if (rchair && rchair.s === scene) list.push({ x: rchair.x, y: rchair.y, r: 60, label: 'Sit in the rocking chair (heals you)', act() { P.x = rchair.x; P.y = rchair.y + 6; P.sit = true; P.couch = false; healNow(); } });
  if (scene === 'beach') shells.forEach(c => list.push({ x: c.x, y: c.y, r: c.rare ? 50 : 40, label: canAdd(c.rare ? 'rareshell' : 'shell') ? (c.rare ? 'Pick up the RAINBOW PEARL SHELL' : 'Pick up the shell') : 'Inventory full!', act() {
    const id = c.rare ? 'rareshell' : 'shell'; if (!addItem(id)) return toast('Your inventory is full! Click an item to cash it in.');
    shells.splice(shells.indexOf(c), 1); toast(c.rare ? 'WOW! Rainbow Pearl Shell - worth 500 points!' : 'Picked up a seashell ' + lootById('shell').icon);
  } }));
  if (scene === 'forest') chests.forEach(c => list.push({ x: c.x, y: c.y, r: 46, label: LOOT.some(l => l.w && canAdd(l.id)) ? 'Open the chest' : 'Inventory full!', act() { const l = addLoot(); if (!l) return toast('Your inventory is full! Click an item to cash it in.'); chests.splice(chests.indexOf(c), 1); toast('Found ' + l.name + ' ' + l.icon); } }));
  for (const o of list) { const d = Math.hypot((ref || P).x - o.x, (ref || P).y - o.y); if (d < (ref ? 60 : o.r) && d < bd) { bd = d; best = o; } }
  return best;
}
function interact(pick) {
  const o = pick || nearest(); if (!o) return;
  if (o.sit) { P.x = o.sit[0]; P.y = o.sit[1]; P.sit = true; P.look = 1; P.couch = !!o.couch; couchT = 0; toast(o.couch ? 'Cozy couch nap... stay sitting to sleep. Move to get up' : 'Sitting. Move to stand up. Points keep ticking!'); }
  else o.act();
}
for (const n in TREES) { // trees you chopped stop blocking the way, and a house blocks its own spot
  BASE0[n] = SC[n].solids.slice();
  Object.defineProperty(SC[n], 'solids', { get() { const T = TREES[n], cut = cutOf(n), gone = T.list.filter((t, i) => cut[i] || underHouse(n, i)).map(t => T.trunk(t).join()); const a = BASE0[n].filter(q => !gone.includes(q.join())); allHouses(n).forEach(x => a.push(houseRect(x.h))); if (S.mall && S.mall.s === n) a.push([S.mall.x - 135, S.mall.y - 95, 270, 140]); if (S.depot && S.depot.s === n) a.push([S.depot.x - 120, S.depot.y - 60, 240, 110]); if (S.petshop && S.petshop.s === n) a.push([S.petshop.x - 115, S.petshop.y - 60, 230, 110]); return a; } });
}
/* ---------------- The Airport (in the Plaza) and the Neighborhood ---------------- */
function drawAirport() {
  const c = ctx;
  rect(6, 392, 126, 84, '#0003');
  rect(92, 346, 26, 44, '#e8ecf4'); rect(86, 332, 38, 16, '#5aa0d8'); c.strokeStyle = '#2d5a8a'; c.lineWidth = 2; c.strokeRect(86, 332, 38, 16); rect(104, 318, 3, 16, '#888');
  rect(8, 388, 120, 84, '#cfd6e4'); rect(8, 388, 120, 14, '#8a93a8'); c.strokeStyle = '#6b7488'; c.lineWidth = 3; c.strokeRect(8, 388, 120, 84);
  c.fillStyle = isNight ? '#ffd27a' : '#8fd3ff'; for (let i = 0; i < 5; i++) c.fillRect(16 + i * 22, 438, 16, 22);
  rr(14, 408, 108, 22, 6, '#1b2a4a', '#fff'); txt('AIRPORT', 68, 424, 14, '#fff');
  rect(34, 472, 68, 80, '#8a93a8'); rect(40, 472, 56, 80, '#dfe4ee'); rect(34, 472, 6, 80, '#6b7488'); rect(96, 472, 6, 80, '#6b7488'); rect(34, 466, 68, 8, '#e63946');
  c.fillStyle = '#e6394655'; for (let i = 0; i < 4; i++) { const y = 540 - ((tNow * 30 + i * 20) % 80); c.beginPath(); c.moveTo(56, y); c.lineTo(68, y - 10); c.lineTo(80, y); c.lineTo(80, y + 5); c.lineTo(68, y - 5); c.lineTo(56, y + 5); c.closePath(); c.fill(); }
  txt('GATE', 68, 500, 12, '#44506a');
  if (nightLevel > 0.05) glow(68, 440, 90, '#ffcf70', 0.25 * nightLevel);
}
let flight = null, flightBypass = false;
function startFlight(to) { if (purpleOn()) { flight = { t: 0, dur: 1, to }; keys = {}; finishFlight(); return; } flight = { t: 0, dur: 6.5, to }; keys = {}; P.sit = false; P.moving = false; portalCd = 2; }
function finishFlight() {
  const f = flight; flight = null; flightBypass = true;
  if (f.to === 'neighborhood') goto('neighborhood', 480, 490); else goto('hub', 68, 470 + 90);
  flightBypass = false; portalCd = 1; toast(f.to === 'neighborhood' ? 'Welcome to the Neighborhood!' : 'Welcome back to the Plaza!');
}
function drawFlight() {
  if (!flight) return; const c = ctx, t = flight.t, p = Math.min(1, t / flight.dur), dir = flight.to === 'neighborhood' ? 1 : -1, nt = nightLevel > 0.5;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, nt ? '#0a1040' : '#4aa3ff'); g.addColorStop(1, nt ? '#3a3f7a' : '#d6efff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = nt ? '#f4f1d0' : '#ffe066'; c.beginPath(); c.arc(dir > 0 ? 780 : 180, 110, 38, 0, 7); c.fill();
  for (let i = 0; i < 9; i++) { const sp = 120 + (i % 3) * 90, x = (((i * 233 - dir * t * sp) % (W + 300)) + W + 300) % (W + 300) - 150, y = 70 + (i * 61) % 380; c.fillStyle = nt ? '#ffffff33' : '#ffffffcc'; [[0, 0, 60, 22], [-40, 8, 40, 16], [42, 10, 44, 16]].forEach(q => { c.beginPath(); c.ellipse(x + q[0], y + q[1], q[2], q[3], 0, 0, 7); c.fill(); }); }
  const gh = Math.max(Math.max(0, (p - 0.74) / 0.26), Math.max(0, (0.16 - p) / 0.16)) * 170;
  if (gh > 0) { c.fillStyle = '#5bb450'; c.fillRect(0, H - gh, W, gh); c.fillStyle = '#444'; c.fillRect(0, H - gh + 18, W, Math.min(40, gh)); c.fillStyle = '#fff'; for (let x = ((((t * 300 * dir) % 80) + 80) % 80) - 80; x < W; x += 80) c.fillRect(x, H - gh + 36, 40, 4); }
  const px = dir > 0 ? W * (0.12 + 0.76 * p) : W * (0.88 - 0.76 * p), bob = Math.sin(t * 2.2) * 7;
  const py = 200 + bob + (p < 0.16 ? (0.16 - p) / 0.16 * 170 : 0) + (p > 0.74 ? (p - 0.74) / 0.26 * 190 : 0), ang = p < 0.16 ? -0.14 : p > 0.74 ? 0.1 : 0; // the plane is mirrored by scale(dir), so the tilt is the same both ways
  c.save(); c.translate(px, py); c.scale(dir, 1); c.rotate(ang);
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 36, 90, 8, 0, 0, 7); c.fill();
  c.fillStyle = '#d9dee9'; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-70, -48); c.lineTo(-48, -48); c.lineTo(10, 0); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#8a93a8'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 100, 24, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#e63946'; c.fillRect(-80, 4, 160, 6);
  c.fillStyle = '#7fc8ff'; for (let i = -3; i < 4; i++) { c.beginPath(); c.arc(i * 20 + 6, -6, 6, 0, 7); c.fill(); } c.beginPath(); c.ellipse(78, -6, 14, 9, 0, 0, 7); c.fill();
  c.fillStyle = '#c4cbd9'; c.beginPath(); c.moveTo(-14, 10); c.lineTo(-62, 52); c.lineTo(-30, 52); c.lineTo(22, 10); c.closePath(); c.fill(); c.strokeStyle = '#8a93a8'; c.stroke();
  c.fillStyle = '#9aa4b8'; c.beginPath(); c.ellipse(-10, 36, 18, 9, 0, 0, 7); c.fill();
  c.restore();
  shadowTxt(flight.to === 'neighborhood' ? '\u2708 Flying to the Neighborhood...' : '\u2708 Flying home to the Plaza...', 480, 56, 26, '#fff', 'center'); txt('Esc to skip', 480, 84, 14, '#ffffffcc', 'center');
  const fa = p < 0.08 ? 1 - p / 0.08 : p > 0.93 ? (p - 0.93) / 0.07 : 0; if (fa > 0) { c.globalAlpha = fa; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}

const NH_LOTS = [{ x: 130, y: 140, npc: 0 }, { x: 330, y: 140 }, { x: 630, y: 140, npc: 1 }, { x: 830, y: 140 }, { x: 130, y: 390 }, { x: 330, y: 390, npc: 2 }, { x: 630, y: 390 }, { x: 830, y: 390, npc: 3 }];
const NPCS = [
  { id: 'npc00001', name: 'Mia', age: 34, lot: 0, color: '#ff9f43', eq: { hat: 'pawn' }, hue: 0, furn: ['couch', 'tv', 'bed', 'plant', 'washer', 'decor'],
    chatter: ['Lovely day!', 'Hi neighbor!', 'Mind the flowers!'], greet: 'Hi there! Welcome to the Neighborhood!',
    opts: [{ q: 'Who lives here?', a: ['Me, Grandpa Bo, Pip and Dot here. More neighbors live east, past the parking lot!', 'Twelve of us in all. Houses for sale are 150 points, want to move in?'] }, { q: 'What do you do for fun?', a: ['I bake cookies. Do not tell Pip!', 'Long walks, and rock paper scissors!'] }, { q: 'Any tips?', a: ['Knock first (press M at a door) or you get fined 500 points!', 'Be polite. Knock, then wait for the door.'] }] },
  { id: 'npc00002', name: 'Grandpa Bo', age: 76, lot: 2, color: '#9aa4b8', eq: { glasses: 'glasses' }, hue: 200, furn: ['bed', 'tv', 'plant'],
    chatter: ['Back in my day...', 'Hmph. Kids.', 'Nice weather for a nap.'], greet: 'Well hello, youngster. Back in my day we only had one TV channel.',
    opts: [{ q: 'Why is your house so tiny?', a: ['Tiny home, tiny worries!', 'Fewer rooms to clean, my friend.'] }, { q: 'Tell me a story', a: ['Once I flew through a storm. The airplane snacks were terrible.', 'I once met a zombie. We shared a sandwich.'] }, { q: 'Can I come in?', a: ['Knock first, youngster. And do NOT knock five times!', 'Only if you knock politely. Press M.'] }] },
  { id: 'npc00003', name: 'Pip', age: 9, lot: 5, color: '#4dd8ff', eq: {}, hue: 100, furn: ['bed', 'piggy', 'plant', 'decor'],
    chatter: ['Wanna play?', 'Tag! You are it!', 'I found a cool rock!'], greet: 'Hi! Are you new? I am nine!',
    opts: [{ q: 'What is your favorite game?', a: ['Baseball! I hit the ball over the fence once.', 'Hide and seek. Nobody ever finds me.'] }, { q: 'Do you like it here?', a: ['Yes! So many places to play.', 'It is the best neighborhood ever!'] }, { q: 'Where are your parents?', a: ['At work. I am in charge! Just kidding.', 'Making dinner. Shhh, it smells like burnt toast.'] }] },
  { id: 'npc00004', name: 'Dot', age: 41, lot: 7, color: '#c56cf0', eq: { shirt: 'energy' }, hue: 290, furn: ['couch', 'tv', 'bed', 'washer', 'headphones', 'plant', 'decor'],
    chatter: ['Mind the lawn!', 'Oh! A visitor!', 'Is that cookies I smell?'], greet: 'Oh! A visitor! Please mind the lawn.',
    opts: [{ q: 'Nice house!', a: ['Thank you! I picked the paint myself.', 'It took me ages to decorate!'] }, { q: 'What is that smell?', a: ['Burnt cookies. Again.', 'Fresh paint. Maybe cookies. Hard to say.'] }, { q: 'Do you like visitors?', a: ['Only the ones who knock!', 'Love them, as long as they wipe their feet.'] }] },
];
NPCS.forEach((n, i) => { n.seed = i * 3.7; n.text = ''; n.t2 = 0; n.chat = 2; n.open = 0; n.knockedUntil = 0; n.knocks = 0; n.knockCd = 0; });
function npcGeo(n) { // where this resident's house is: seniors live in an old tiny home, everybody else in a normal home
  const lot = NH_LOTS[n.lot], s = n.age >= 65 ? 0.62 : 1, cy = lot.y + 68 * (1 - s), doorY = cy + 81 * s;
  return { s, cx: lot.x, cy, doorY, rect: [lot.x - 96 * s, cy - 68 * s, 192 * s, 136 * s] };
}
NPCS.forEach(n => { const g = npcGeo(n); n.x = g.cx + (NH_LOTS[n.lot].x > 700 ? -100 : 100) * g.s; n.y = g.doorY + 16; });
const NH_TREES = [[40, 560], [920, 560], [250, 535], [710, 535]];
NH_LOTS.forEach(l => { l.a = 'neighborhood'; });
const NH_AREAS = ['neighborhood', 'neighborhood2', 'neighborhood3'], isNH = sc => NH_AREAS.includes(sc);
NH_AREAS.slice(1).forEach(a => [[130, 140], [330, 140], [630, 140], [830, 140], [130, 390], [330, 390], [630, 390], [830, 390]].forEach(p => NH_LOTS.push({ x: p[0], y: p[1], a })));
/* more residents in the East and Far East streets */
const MORE_NPCS = [
  { name: 'Rosa', age: 28, lot: 8, color: '#ff6b81', eq: { hat: 'pawn' }, hue: 330, furn: ['couch', 'tv', 'bed', 'plant', 'decor'], chatter: ['Nice to meet you!', 'I love this street.', 'Hola!'], greet: 'Hola! I just moved in. Do you like my house?',
    opts: [{ q: 'Where did you move from?', a: ['The beach! Too much sand.', 'Far away. The airport was great.'] }, { q: 'Do you like it here?', a: ['I love it. Everybody waves.', 'Very quiet. Except Max.'] }, { q: 'Any tips?', a: ['Knock before you enter, always!', 'Try Fiexa. The food is okay.'] }] },
  { name: 'Max', age: 12, lot: 10, color: '#2ecc71', eq: {}, hue: 120, furn: ['bed', 'tv', 'headphones', 'piggy'], chatter: ['I am so bored!', 'Race you!', 'Did you see that car?'], greet: 'Hey! Wanna race to the park?',
    opts: [{ q: 'What do you like?', a: ['Video games. And pizza.', 'Cars! Not stealing them though. Okay maybe once.'] }, { q: 'Are you in school?', a: ['Ugh, yes. Do not remind me.', 'Summer break! Best time.'] }, { q: 'Can I see your room?', a: ['Knock first!', 'Mom says ask nicely. Press M.'] }] },
  { name: 'Granny Lou', age: 82, lot: 13, color: '#e6b8d4', eq: { glasses: 'glasses' }, hue: 40, furn: ['bed', 'plant', 'tv'], chatter: ['Where are my glasses?', 'Cookies, dear?', 'Kids these days...'], greet: 'Oh hello dear! Come closer, I cannot see you.',
    opts: [{ q: 'How old are you?', a: ['Old enough to know better, dear.', 'I stopped counting. Eighty-something.'] }, { q: 'What is your secret?', a: ['Naps. Many naps.', 'Cookies, and no landmines.'] }, { q: 'Can I come in?', a: ['Knock softly, dear. My ears are fine.', 'Press M and wait, sweetie.'] }] },
  { name: 'Ted', age: 55, lot: 15, color: '#f5cd79', eq: { shirt: 'energy' }, hue: 70, furn: ['couch', 'tv', 'bed', 'washer', 'plant'], chatter: ['Grilling today!', 'Hot enough for you?', 'Mind the grass.'], greet: 'Howdy neighbor! Hungry?',
    opts: [{ q: 'What is cooking?', a: ['Burgers. Do not tell Dot!', 'Everything. It is a big grill.'] }, { q: 'Do you work?', a: ['Plumber! I fix toilets.', 'Retired soon. Very soon.'] }, { q: 'Nice yard!', a: ['Thanks! Twelve years of mowing.', 'The grass is greener over here.'] }] },
  { name: 'Zoe', age: 7, lot: 16, color: '#ff9ff3', eq: {}, hue: 300, furn: ['bed', 'piggy', 'decor', 'plant'], chatter: ['I can do a cartwheel!', 'Tag!', 'Look, a bug!'], greet: 'Hi! I am seven and a half!',
    opts: [{ q: 'What are you doing?', a: ['Looking for bugs.', 'Playing pretend. I am a queen.'] }, { q: 'Do you have a pet?', a: ['A pet rock named Steve.', 'A goldfish. He is shy.'] }, { q: 'Want to play?', a: ['Yes! Tag, you are it!', 'Later, mom says dinner soon.'] }] },
  { name: 'Chef Sal', age: 47, lot: 18, color: '#ff7f50', eq: { hat: 'pawn' }, hue: 15, furn: ['couch', 'tv', 'bed', 'washer', 'plant', 'decor'], chatter: ['Mamma mia!', 'Smells delicious!', 'More salt!'], greet: 'Ah, a visitor! Have you eaten?',
    opts: [{ q: 'Do you work at Fiexa?', a: ['I taught them everything. Sort of.', 'Their pasta needs more love.'] }, { q: 'Favorite food?', a: ['Pizza. Always pizza.', 'Anything I did not burn.'] }, { q: 'Can I have a taste?', a: ['Visit Fiexa, they pay me for it!', 'Maybe. Knock first.'] }] },
  { name: 'Old Pete', age: 70, lot: 21, color: '#b2bec3', eq: { glasses: 'glasses' }, hue: 220, furn: ['bed', 'tv', 'plant'], chatter: ['Get off my lawn!', 'Humph.', 'In my day, no landmines.'], greet: 'You there! Mind the garden!',
    opts: [{ q: 'Are you grumpy?', a: ['I am NOT grumpy!', 'Only on weekdays. And weekends.'] }, { q: 'Tell me about this place', a: ['Used to be all trees. Then came houses.', 'Quietest street in town. Was.'] }, { q: 'Can I come in?', a: ['Knock. Politely. Then wait.', 'Hmph. Press M, I suppose.'] }] },
  { name: 'Kit', age: 19, lot: 22, color: '#74b9ff', eq: { shirt: 'energy' }, hue: 190, furn: ['couch', 'tv', 'bed', 'headphones', 'decor'], chatter: ['Vibing.', 'New song drop!', 'Wanna hang?'], greet: 'Yo! Just chilling. What is up?',
    opts: [{ q: 'What music do you like?', a: ['Everything with a beat.', 'Lo-fi. Great for naps.'] }, { q: 'Do you go to college?', a: ['Next year. Scary.', 'Online. In my pajamas.'] }, { q: 'Nice place!', a: ['Thanks! It is mostly posters.', 'Mom still pays the rent. Shh.'] }] },
];
MORE_NPCS.forEach((n, i) => { n.id = 'npc' + String(5 + i).padStart(5, '0'); NPCS.push(n); NH_LOTS[n.lot].npc = NPCS.length - 1; n.seed = (NPCS.length) * 3.7; n.text = ''; n.t2 = 0; n.chat = 2; n.open = 0; n.knockedUntil = 0; n.knocks = 0; n.knockCd = 0; const g = npcGeo(n); n.x = g.cx + (NH_LOTS[n.lot].x > 700 ? -100 : 100) * g.s; n.y = g.doorY + 16; });
const npcArea = n => NH_LOTS[n.lot].a;
const nhSolids = a => NPCS.filter(n => npcArea(n) === a).map(n => npcGeo(n).rect).concat(a === 'neighborhood' || true ? NH_TREES.map(t => [t[0] - 8, t[1] + 6, 16, 26]) : []);
function drawNeighborhood() {
  const c = ctx;
  rect(0, 0, W, H, '#6cc063');
  rect(0, 224, W, 72, '#c9c9c9'); rect(0, 238, W, 44, '#4d4d55'); c.fillStyle = '#ffd23f'; for (let x = 10; x < W; x += 60) c.fillRect(x, 259, 34, 4);
  rect(436, 296, 88, 290, '#c9c9c9'); rect(444, 296, 72, 290, '#4d4d55'); c.fillStyle = '#fff'; for (let y = 304; y < 540; y += 40) c.fillRect(478, y, 4, 22);
  NH_LOTS.forEach((lot, i) => {
    if (lot.a !== scene) return;
    if (lot.npc == null) { // an empty lot, ready for a player's house
      if (allHouses(scene).some(x => x.h.x === lot.x && x.h.y === lot.y)) return;
      c.save(); c.filter = 'hue-rotate(' + (i * 70) + 'deg)'; drawHouseExt({ x: lot.x, y: lot.y }); c.restore();
      rect(lot.x + 90, lot.y + 12, 5, 56, '#8b5a2b'); rr(lot.x + 40, lot.y - 6, 100, 36, 6, '#fff', '#c0392b'); txt('FOR SALE', lot.x + 90, lot.y + 8, 12, '#c0392b'); txt(SALE_PRICE + ' pts', lot.x + 90, lot.y + 23, 12, '#222');
      return;
    }
    const n = NPCS[lot.npc], g = npcGeo(n);
    c.save(); c.translate(g.cx, g.cy); c.scale(g.s, g.s); c.translate(-200, -264); if (n.hue) c.filter = 'hue-rotate(' + n.hue + 'deg)'; drawHouseExt({ x: 200, y: 264 }); c.restore();
    if (g.s < 1) shadowTxt('tiny home', g.cx, g.cy - 68 * g.s - 10, 12, '#fff');
    rect(g.cx + 58 * g.s, g.doorY - 8, 5, 18, '#8b5a2b'); rect(g.cx + 52 * g.s, g.doorY - 18, 18, 12, '#3a78c2');
  });
  if (scene === 'neighborhood') { rect(442, 202, 96, 8, '#0003'); rect(440, 100, 100, 100, '#e9c46a'); rect(436, 88, 108, 18, '#2a9d8f'); rect(440, 106, 100, 6, '#e63946'); rect(440, 112, 100, 6, '#fff'); rect(440, 118, 100, 6, '#2a9d8f'); rr(448, 128, 84, 18, 5, '#fff', '#2a9d8f'); txt('MEXICAMART', 490, 141, 11, '#1b5e20'); rect(468, 160, 44, 40, '#7a4a21'); rect(472, 164, 36, 36, '#8fd3ff'); rect(446, 152, 14, 14, '#8fd3ff'); rect(520, 152, 14, 14, '#8fd3ff'); }
  lamp(250, 266); lamp(710, 266);
  NH_TREES.forEach(t => tree(t[0], t[1], 1.2, true));
  if (scene === 'neighborhood3') { rect(430, 540, 100, 60, '#7b1e2e'); rect(436, 546, 88, 54, '#2b0a14'); rect(430, 534, 100, 10, '#ffd23f'); rr(436, 506, 88, 22, 6, '#7b1e2e', '#ffd23f'); txt('CASINO', 480, 521, 13, '#ffd23f'); txt('\uD83C\uDFB0', 480, 580, 16, '#fff'); }
  if (scene === 'neighborhood') { rect(430, 540, 100, 60, '#9aa4b8'); rect(436, 546, 88, 54, '#dfe4ee'); rect(430, 534, 100, 10, '#e63946'); rr(436, 506, 88, 22, 6, '#1b2a4a', '#fff'); txt('AIRPORT', 480, 521, 13, '#fff'); txt('GATE', 480, 575, 12, '#44506a'); }
  shadowTxt('The Neighborhood' + (scene === 'neighborhood' ? '' : scene === 'neighborhood2' ? ' (East)' : ' (Far East)'), 480, 44, 26, '#fff');
}
function drawNpc(n) {
  const near = Math.hypot(P.x - n.x, P.y - n.y) < 600;
  drawBlob(ctx, n.x, n.y, P.r, { hat: n.eq.hat, glasses: n.eq.glasses, shirt: n.eq.shirt, col: n.color, t: tNow + n.seed, moving: false, look: P.x < n.x ? -1 : 1 });
  shadowTxt(n.name + ' (' + n.age + ')', n.x, n.y - 42, 13, '#fff'); if (near) drawBubble(n.text, n.x, n.y - 66, n.t2);
}
function npcTick(dt) {
  if (!isNH(scene)) { if (talkNpc) closeTalk(); return; }
  for (const n of NPCS) { if (npcArea(n) !== scene) continue;
    if (n.t2 > 0) n.t2 -= dt;
    if (Math.hypot(P.x - n.x, P.y - n.y) < 170 && (n.chat -= dt) <= 0) { n.chat = 7 + Math.random() * 5; if (n.t2 <= 0) { n.text = pickRand(n.chatter); n.t2 = 3.5; } }
  }
  if (talkNpc && Math.hypot(P.x - talkNpc.x, P.y - talkNpc.y) > 230) closeTalk();
}
const npcFlCache = {};
function npcFl(n) { return npcFlCache[n.id] || (npcFlCache[n.id] = layoutFl(n.furn)); }
function layoutFl(ids) { // a nicely arranged set of furniture for a house interior
  const placed = [], out = [];
  ids.forEach(id => { if (!FDEF[id]) return; const d = fdim(id, 0);
    search: for (let y = 210 + d[1] / 2; y < 540; y += 16) for (let x = 40 + d[0] / 2; x < W - 40; x += 16) {
      const r = furnRect(id, x, y, 0); if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > W || r[1] + r[3] > H || r[1] + r[3] < 204) continue;
      if (hit2(r, [786, 86, 148, 168]) || hit2(r, [800, 254, 120, 50]) || hit2(r, [420, 540, 120, 60])) continue; if (placed.some(p => hit2(r, p))) continue;
      placed.push(r); out.push({ id, pos: [Math.round(x), Math.round(y), 'house', 0] }); break search;
    } });
  return out;
}
const SALE_PRICE = 150, SALE_FURN = ['couch', 'tv', 'bed', 'plant', 'washer', 'headphones', 'piggy', 'decor'];
function enterNpcHouse(n) {
  const now = Date.now(), g = npcGeo(n);
  if (n.open > now) toast('Come in!');
  else if (n.knockedUntil > now) { toast('Nobody answered the door. Knock again with M'); return; }
  else if (S.tmBackup != null) toast('Trespassing! (no fine in test mode)');
  else { const lost = Math.min(500, Math.floor(S.points)); S.points -= lost; save(); n.text = 'Hey! Get out of my house!'; n.t2 = 4; toast('Trespassing! ' + n.name + ' fined you ' + lost + ' points. Knock first next time (press M)'); }
  visiting = { pid: n.id, name: n.name, h: { s: npcArea(n), x: g.cx, y: g.doorY - 81 }, fl: npcFl(n) }; goto('house', 480, 510);
}
function knockNear() { // press M at a door to knock (otherwise M buries a landmine)
  if (game || modal || P.dead) return false;
  if (knockPlayerHouse()) return true;
  if (!isNH(scene)) return false;
  const n = NPCS.find(q => npcArea(q) === scene && Math.hypot(P.x - npcGeo(q).cx, P.y - npcGeo(q).doorY) < 80); if (!n) return false;
  const now = Date.now(); if (now < n.knockCd) return true; n.knockCd = now + 1200;
  if (Math.random() < 0.5) { n.open = now + 30000; n.knocks = 0; n.knockedUntil = 0; n.text = 'Come in!'; n.t2 = 4; toast('Knock knock! ' + n.name + ' opened the door: "Come in!" (walk in with Q, no fine)'); return true; }
  n.knockedUntil = now + 60000; n.knocks++;
  if (n.knocks >= 5) { n.knocks = 0; n.knockedUntil = 0; n.text = 'STOP KNOCKING!!'; n.t2 = 4; toast(n.name + ' flung the door open and yelled: "STOP KNOCKING!!"'); }
  else { n.text = '...'; n.t2 = 2; toast('Knock knock... nobody answered (' + n.knocks + ' of 5 knocks)'); }
  return true;
}
let talkNpc = null;
const talkEl = document.createElement('div');
talkEl.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:45;width:min(520px,94vw);background:#1b1730f2;border:3px solid #7a5cff;border-radius:16px;padding:12px 14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(talkEl);
function talkRender(msg) {
  const n = talkNpc, B = (a, t) => `<button data-talk="${a}" style="display:block;width:100%;text-align:left;margin:5px 0 0;padding:8px 12px;border-radius:10px;border:2px solid #7a5cff;background:#3a2f78;color:#fff;font:700 14px sans-serif;cursor:pointer">${t}</button>`;
  talkEl.innerHTML = `<div style="font-size:17px"><b>${n.name}</b> <small style="opacity:.7">age ${n.age}</small></div><div style="margin:8px 0;padding:10px 12px;border-radius:14px;background:#fff;color:#222;font-weight:700">${msg}</div>` + n.opts.map((o, i) => B(i, o.q)).join('') + B('x', 'Bye!');
}
function openTalk(n) { talkNpc = n; talkEl.style.display = 'block'; talkRender(n.greet); }
function closeTalk() { talkNpc = null; talkEl.style.display = 'none'; }
talkEl.addEventListener('click', e => { const b = e.target.closest('[data-talk]'); if (!b || !talkNpc) return; if (b.dataset.talk === 'x') return closeTalk(); talkRender(pickRand(talkNpc.opts[+b.dataset.talk].a)); });
function buyLotHouse(l) {
  if (S.points < SALE_PRICE) { toast('You need ' + SALE_PRICE + ' points'); return; }
  const had = !!S.house; S.points -= SALE_PRICE; S.house = { s: l.a, x: l.x, y: l.y };
  const set = layoutFl(SALE_FURN).slice(0, Math.max(0, 200 - S.fl.length));
  if (had) set.forEach(o => { o.pos = null; });
  S.fl.push(...set); save(); toast(had ? 'You bought the house! Your old house moved here, and the new furniture is in your furniture list (press X inside to place it)' : 'You bought a furnished house! Walk to the door and press Q');
}
function lotHouse() { // the empty lot closest to you (for placing your own house in the Neighborhood)
  let best = null, bd = 300;
  NH_LOTS.forEach(l => { if (l.a !== scene || l.npc != null) return; const h = { s: scene, x: l.x, y: l.y }, d = Math.hypot(P.x - l.x, P.y - (l.y + 81)); if (d < bd && !nearOtherHouse(scene, h)) { bd = d; best = h; } });
  return best;
}

/* ---------------- Mexicamart (Neighborhood store) ---------------- */
const IDAD = { id: 'idad', name: 'iDad', kind: 'gadget', cost: 800, desc: 'Mexicamart exclusive. Press I to use it: +10 points every second. The Wi-Fi is not always reliable!', martOnly: true };
const MART_EXTRA = [IDAD,
  { id: 'ps', name: 'PlayStation Controller', kind: 'gadget', cost: 500, desc: 'Mexicamart exclusive. Press L to play games: +4 points every second. Move to stop.', martOnly: true },
  { id: 'pong', name: 'Mini Cup Pong', kind: 'gadget', cost: 200, desc: 'Mexicamart exclusive. Press U to play: a ball is tossed every 4 seconds, and half the time it lands for +30 points. Play over 1.5 minutes and you get dizzy (reversed controls)!', martOnly: true },
  { id: 'massage', name: 'Massage Gun', kind: 'gadget', cost: 350, desc: 'Mexicamart exclusive. Press J to relax your muscles. It cures sickness!', martOnly: true },
  { id: 'speaker', name: 'Smart Speaker', kind: 'gadget', cost: 300, desc: 'Mexicamart exclusive. Plays tunes just like the Music Box Hat (press 9 to play or pause, 0 to change the tune), no hat needed!', martOnly: true },
  { id: 'flashlight', name: 'Flashlight', kind: 'gadget', cost: 120, desc: 'Mexicamart exclusive. Press 5 to turn it on and the night gets much brighter.', martOnly: true },
  { id: 'bubbles', name: 'Bubble Wand', kind: 'gadget', cost: 100, desc: 'Mexicamart exclusive. Press 6 to blow bubbles around you: +1 point every second.', martOnly: true },
  { id: 'hover', name: 'Hoverboard', kind: 'gadget', cost: 700, desc: 'Mexicamart exclusive. Press N to hop on and glide 60% faster.', martOnly: true },
  { id: 'drone', name: 'Drone', kind: 'gadget', cost: 600, desc: 'Mexicamart exclusive. Press E to launch it. It follows you and collects +3 points every second.', martOnly: true },
  { id: 'solar', name: 'Solar Panel', kind: 'gadget', cost: 400, desc: 'Mexicamart exclusive. Always on: +2 points every second during the day.', martOnly: true },
  { id: 'fan', name: 'Fan', kind: 'gadget', cost: 150, desc: 'Mexicamart exclusive. Press 7 to turn it on. You sleep better (+5 points every second asleep) and it takes 5 hits to knock you down instead of 1!', martOnly: true }];
const MART_ITEMS = () => MART_EXTRA.concat(ITEMS.filter(i => i.martOnly), ITEMS.filter(i => !i.limited && !i.martOnly));
const MART = {}; // id -> { out, rot, sale }
let martT = 0, martInit = false;
function martRoll() { // a new rotation: sold-out items come back (or stay out and eventually go on sale)
  MART_ITEMS().forEach(i => { const m = MART[i.id] || (MART[i.id] = { out: false, rot: 0, sale: false });
    if (!martInit) { m.out = Math.random() < 0.25; m.rot = m.out ? 1 : 0; return; }
    if (m.sale) return;
    if (m.out) { m.rot++; if (m.rot > 3) { m.out = false; m.sale = true; } else if (Math.random() < 0.5) { m.out = false; m.rot = 0; } }
    else if (Math.random() < 0.25) { m.out = true; m.rot = 1; } });
  martInit = true;
}
function martNewDay() { fanHits = 0; econNewDay(); if (S.nameLock) { S.name = S.nameBack || ''; S.nameLock = false; const ni = $('#nameIn'); if (ni) ni.value = S.name; save(); toast('The iDad Kid curse is over. You can pick your name again'); } Object.values(MART).forEach(m => { m.sale = false; }); }
setInterval(() => { martT++; if (martT >= 60) { martT = 0; martRoll(); if (martEl.style.display === 'block') martRender(); } }, 1000);
const martEl = document.createElement('div');
martEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(520px,94vw);max-height:86vh;overflow:auto;background:#2a1209f5;border:3px solid #ff9f1c;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(martEl);
function martPrice(i) { return MART[i.id].sale ? Math.ceil(i.cost / 2) : i.cost; }
function martRender() {
  if (!martInit) martRoll();
  const rows = MART_ITEMS().filter(i => !S.owned[i.id]).map(i => { const m = MART[i.id], p = martPrice(i);
    const btn = m.out ? '<button disabled style="padding:8px 12px;border-radius:10px;border:0;background:#555;color:#ccc;font:700 14px sans-serif">SOLD OUT</button>' : `<button data-mbuy="${i.id}" ${S.points < p ? 'disabled' : ''} style="padding:8px 12px;border-radius:10px;border:0;background:#ff9f1c;color:#222;font:800 14px sans-serif;cursor:pointer">${m.sale ? '<s style="opacity:.6">' + i.cost + '</s> ' : ''}${p} pts</button>`;
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ff9f1c44"><div style="flex:1"><b>${i.name}</b>${i.martOnly ? ' <span style="background:#2a9d8f;border-radius:6px;padding:1px 6px;font-size:12px">EXCLUSIVE</span>' : ''}${m.sale ? ' <span style="background:#e63946;border-radius:6px;padding:1px 6px;font-size:12px">ON SALE</span>' : ''}<br><small style="opacity:.75">${i.desc}</small></div>${btn}</div>`; });
  martEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1">\uD83C\uDF2E Mexicamart</b><button data-mclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div><div style="opacity:.8;margin:4px 0">Sold-out items come back every minute. Items still gone after a while go on sale for the rest of the day!</div>' + (rows.join('') || '<div style="padding:16px;text-align:center">You own everything here!</div>');
}
function martOpen() { martRender(); martEl.style.display = 'block'; modal = 'mart'; }
function martHide() { if (typeof shelfEl !== 'undefined') shelfEl.style.display = 'none'; if (typeof boxEl !== 'undefined') boxEl.style.display = 'none'; if (typeof petEl !== 'undefined') petEl.style.display = 'none'; if (typeof depotEl !== 'undefined') depotEl.style.display = 'none'; if (typeof mallEl !== 'undefined') mallEl.style.display = 'none'; if (typeof kidEl !== 'undefined') kidEl.style.display = 'none'; if (typeof drawEl !== 'undefined') drawEl.style.display = 'none'; if (typeof svEl !== 'undefined') svEl.style.display = 'none'; if (typeof phoneEl !== 'undefined') { phoneEl.style.display = 'none'; clearInterval(tikTimer); clearInterval(totiTimer); } window.__invOpen = false; martEl.style.display = 'none'; if (typeof invEl !== 'undefined') invEl.style.display = 'none'; if (typeof flyEl !== 'undefined') flyEl.style.display = 'none'; if (typeof chestEl !== 'undefined') chestEl.style.display = 'none'; if (typeof casinoEl !== 'undefined') casinoEl.style.display = 'none'; if (typeof tvEl !== 'undefined') tvEl.style.display = 'none'; if (typeof fiexaEl !== 'undefined') fiexaEl.style.display = 'none'; }
martEl.addEventListener('click', e => { if (e.target.closest('[data-mclose]')) { closeModal(); return; } const b = e.target.closest('[data-mbuy]'); if (!b) return; const i = MART_ITEMS().find(x => x.id === b.dataset.mbuy), m = MART[i.id], p = martPrice(i); if (!i || m.out) return; if (S.owned[i.id] || gadgetHeld(i.id)) { toast('You already have the ' + i.name + (S.owned[i.id] ? '' : ' (it is in a chest)')); return; } if (S.points < p) { toast('Not enough points'); return; } if (i.kind === 'gadget') { if (!addItem(i.id)) { toast(S.owned.backpack ? 'Your backpack is full! Put something in a chest first' : 'You need a Backpack to carry gadgets (shop > Items)'); return; } } else S.owned[i.id] = true; S.points -= p; if (i.kind === 'boost') S.on[i.id] = true; save(); toast('Bought ' + i.name + ' at Mexicamart!'); martRender(); });

NH_AREAS.slice(1).forEach((a, k) => {
  const prev = k === 0 ? 'parking' : NH_AREAS[k], next = NH_AREAS[k + 2];
  SC[a] = { arrows: [next ? { x: 900, y: 205, label: () => 'More houses \u2192', act: () => goto(next, 45, 260) } : null, { x: 60, y: 205, label: () => '\u2190 Back', act: () => goto(prev, 915, 260) }].filter(Boolean),
    edges: Object.assign({ left: [prev, 915, 260, 224, 296] }, next ? { right: [next, 45, 260, 224, 296] } : {}), inter: [], portals: [],
    get solids() { return nhSolids(a).concat(allHouses(a).map(x => houseRect(x.h))); },
    draw() { drawNeighborhood(); allHouses(a).forEach(x => { drawHouseExt(x.h); shadowTxt(x.own ? 'My house' : x.name + "'s house", x.h.x, x.h.y - 80, 13, '#fff'); }); } };
});
SC.neighborhood2.portals = (SC.neighborhood2.portals || []).concat([{ x: 440, y: 560, w: 80, h: 30, to: 'boxing', sx: 480, sy: 520 }]); SC.neighborhood2.arrows.push({ x: 480, y: 520, label: () => '\u2193 Boxing Arena', act: () => goto('boxing', 480, 500) });
SC.neighborhood3.portals = [{ x: 440, y: 560, w: 80, h: 30, to: 'casino', sx: 480, sy: 520 }]; SC.neighborhood3.arrows.push({ x: 480, y: 520, label: () => '\u2193 Casino', act: () => goto('casino', 480, 520) });
SC.neighborhood = {
  arrows: [{ x: 880, y: 205, label: () => 'Fiexa & parking \u2192', act: () => goto('parking', 45, 260) }, { x: 70, y: 205, label: () => '\u2190 Park', act: () => goto('park', 915, 260) }], edges: { right: ['parking', 45, 260, 224, 296], left: ['park', 915, 260, 224, 296] }, inter: [{ x: 490, y: 222, r: 60, label: 'Shop at Mexicamart', act() { martOpen(); } }], portals: [{ x: 440, y: 566, w: 80, h: 30, fly: 'hub' }],
  get solids() { return nhSolids('neighborhood').concat([[440, 90, 100, 110]], allHouses('neighborhood').map(x => houseRect(x.h))); },
  draw() { drawNeighborhood(); allHouses('neighborhood').forEach(x => { drawHouseExt(x.h); shadowTxt(x.own ? 'My house' : x.name + "'s house", x.h.x, x.h.y - 80, 13, '#fff'); }); }
};
/* ---------------- The Park (play structure) ---------------- */
let play = null, merryAng = 0, seesawA = 0;
const PLAYS = {
  swingL: { dur: 8, msg: 'Wheee! Swinging high!', end: [170, 262], pos(t) { const a = Math.sin(t * 2.6) * (0.25 + 0.55 * Math.min(1, t / 2.5)); play.a = a; return [170 + Math.sin(a) * 88, 130 + Math.cos(a) * 88 - 14]; } },
  swingR: { dur: 8, msg: 'Wheee! Swinging high!', end: [260, 262], pos(t) { const a = Math.sin(t * 2.3 + 1) * (0.25 + 0.55 * Math.min(1, t / 2.5)); play.a = a; return [260 + Math.sin(a) * 88, 130 + Math.cos(a) * 88 - 14]; } },
  slide: { dur: 4.2, msg: 'Weeeee! Down the slide!', end: [632, 262], pos(t) { if (t < 1.4) return [450 + t * 4, 262 - t / 1.4 * 112]; if (t < 2) return [456 + (t - 1.4) / 0.6 * 64, 150]; const u = (t - 2) / 2.2; return [520 + u * u * 100, 150 + u * u * 90]; } },
  seesaw: { dur: 7, msg: 'Up and down!', end: [690, 262], pos(t) { seesawA = Math.sin(t * 2.6) * 0.2; return [690, 215 - Math.sin(seesawA) * 80 - 22]; } },
  merry: { dur: 7, msg: 'Round and round!', end: [210, 500], pos(t) { play.ang = t * (1 + t * 0.35); merryAng = play.ang; return [210 + Math.cos(play.ang) * 38, 430 + Math.sin(play.ang) * 38]; } },
  sand: { dur: 5, msg: 'Building a sandcastle!', end: [500, 500], pos(t) { return [470 + Math.sin(t * 1.2) * 20, 440 + Math.abs(Math.sin(t * 5)) * -6]; } },
  bars: { dur: 5.5, msg: 'Swinging across the monkey bars!', end: [850, 480], pos(t) { return [695 + t / 5.5 * 150, 422 + Math.sin(t * 7) * 5]; } },
};
function playStart(kind) { if (play || P.dead) return; const d = PLAYS[kind]; play = { kind, t: 0, a: 0, ang: 0 }; P.sit = false; toast(d.msg + ' (move to hop off)'); }
function playTick(dt) {
  if (!play) { seesawA *= 0.9; return false; }
  const d = PLAYS[play.kind]; play.t += dt; const moveKey = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || Math.abs(joy.x) + Math.abs(joy.y) > 0.4;
  if (play.t >= d.dur || (moveKey && play.t > 0.5) || scene !== 'park' || modal) { P.x = d.end[0]; P.y = d.end[1]; play = null; P.moving = false; portalCd = 0.3; return false; }
  const p = d.pos(play.t); P.x = p[0]; P.y = p[1]; P.moving = false; return true;
}
const PARK_TREES = [[60, 80], [900, 90], [60, 540], [910, 540], [350, 60], [620, 60], [330, 540], [640, 545]];
function drawPark() {
  const c = ctx; rect(0, 0, W, H, '#79c96a'); rect(0, 224, W, 72, '#d9c79a'); rect(430, 296, 100, 300, '#d9c79a'); rect(150, 400, 120, 20, '#d9c79a');
  c.fillStyle = '#6bb85c'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 940, (i * 61) % 590, 10, 5);
  // swings
  rect(106, 126, 220, 10, '#c0392b'); rect(104, 126, 10, 140, '#8a2b20'); rect(316, 126, 10, 140, '#8a2b20'); rect(205, 134, 8, 4, '#555');
  [[170, 'swingL'], [260, 'swingR']].forEach(sw => { const a = play && play.kind === sw[1] ? play.a : Math.sin(tNow * 1.2 + sw[0]) * 0.05, x = sw[0] + Math.sin(a) * 88, y = 130 + Math.cos(a) * 88; c.strokeStyle = '#444'; c.lineWidth = 2; c.beginPath(); c.moveTo(sw[0] - 12, 130); c.lineTo(x - 12, y); c.moveTo(sw[0] + 12, 130); c.lineTo(x + 12, y); c.stroke(); rr(x - 17, y, 34, 7, 3, '#2a9d8f', '#14594f'); });
  // play structure with slide
  rect(436, 112, 90, 70, '#e9c46a'); rect(436, 104, 90, 10, '#c0392b'); rect(440, 112, 8, 150, '#8a5a2b'); rect(514, 112, 8, 76, '#8a5a2b'); rect(444, 150, 78, 6, '#8a5a2b');
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 3; for (let y = 160; y < 262; y += 14) { c.beginPath(); c.moveTo(442, y); c.lineTo(462, y); c.stroke(); }
  c.fillStyle = '#4dabf7'; c.beginPath(); c.moveTo(522, 150); c.lineTo(536, 150); c.lineTo(640, 245); c.lineTo(618, 250); c.closePath(); c.fill(); c.strokeStyle = '#1c6ea4'; c.lineWidth = 2; c.stroke();
  // seesaw
  rect(752, 214, 16, 34, '#555'); c.save(); c.translate(760, 215); c.rotate(seesawA); rect(-80, -6, 160, 10, '#e76f51'); rect(-86, -14, 12, 14, '#333'); rect(74, -14, 12, 14, '#333'); c.restore();
  // merry-go-round
  const ma = play && play.kind === 'merry' ? play.ang : (merryAng += 0.004); c.fillStyle = '#0003'; c.beginPath(); c.ellipse(210, 440, 60, 22, 0, 0, 7); c.fill(); c.fillStyle = '#ddd'; c.beginPath(); c.arc(210, 430, 56, 0, 7); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = ['#e63946', '#ffd23f', '#2a9d8f', '#4dabf7'][i]; c.beginPath(); c.moveTo(210, 430); c.arc(210, 430, 54, ma + i * Math.PI / 2, ma + (i + 1) * Math.PI / 2); c.closePath(); c.fill(); } rect(207, 405, 6, 50, '#fff0');
  c.fillStyle = '#444'; c.beginPath(); c.arc(210, 430, 7, 0, 7); c.fill();
  // sandbox
  rect(400, 408, 190, 100, '#8a5a2b'); rect(408, 416, 174, 84, '#f1dfa3'); c.fillStyle = '#d9c47e'; for (let i = 0; i < 20; i++) c.fillRect(412 + (i * 37) % 160, 420 + (i * 23) % 70, 6, 3); c.fillStyle = '#e63946'; c.fillRect(540, 450, 14, 10); rect(545, 440, 3, 12, '#8a5a2b');
  // monkey bars
  rect(690, 398, 8, 74, '#555'); rect(842, 398, 8, 74, '#555'); rect(690, 398, 160, 7, '#e9c46a'); c.fillStyle = '#e9c46a'; for (let x = 706; x < 840; x += 22) c.fillRect(x, 398, 4, 22);
  PARK_TREES.forEach(t => tree(t[0], t[1], 1.1, true));
  lamp(120, 262); lamp(820, 262);
  shadowTxt('The Park', 480, 40, 26, '#fff');
}
SC.park = {
  arrows: [{ x: 880, y: 205, label: () => 'Neighborhood \u2192', act: () => goto('neighborhood', 45, 260) }], edges: { right: ['neighborhood', 45, 260, 224, 296] }, portals: [],
  solids: [[104, 126, 12, 140], [316, 126, 12, 140], [440, 110, 84, 14], [440, 112, 8, 150], [690, 398, 8, 74], [842, 398, 8, 74], [752, 214, 16, 34]].concat(PARK_TREES.map(t => [t[0] - 8, t[1] + 6, 16, 26])),
  inter: [
    { x: 170, y: 262, r: 46, label: 'Ride the swing', act() { playStart('swingL'); } }, { x: 260, y: 262, r: 46, label: 'Ride the swing', act() { playStart('swingR'); } },
    { x: 456, y: 276, r: 50, label: 'Climb up and go down the slide', act() { playStart('slide'); } },
    { x: 690, y: 262, r: 50, label: 'Play on the seesaw', act() { playStart('seesaw'); } },
    { x: 210, y: 500, r: 70, label: 'Spin on the merry-go-round', act() { playStart('merry'); } },
    { x: 500, y: 520, r: 60, label: 'Play in the sandbox', act() { playStart('sand'); } },
    { x: 690, y: 480, r: 50, label: 'Swing on the monkey bars', act() { playStart('bars'); } },
  ],
  draw() { drawPark(); }
};

/* ---------------- iDad and cars ---------------- */
function idadToggle(kind) {
  const ps = kind === 'ps', pong = kind === 'pong';
  if (!S.owned[kind || 'idad']) { toast('Buy the ' + (ps ? 'PlayStation Controller' : pong ? 'Mini Cup Pong' : 'iDad') + ' at Mexicamart (Neighborhood)'); return; }
  if (idad) { idad = null; P.sit = false; toast('You stopped playing'); return; }
  if (P.dead || game) return;
  idad = { t: 0, total: 0, run: null, ps, pong, toss: 0 }; P.sit = true; P.couch = false;
  if (ps) toast('Gaming time: +4 points every second (move to stop)'); else if (pong) toast('Mini Cup Pong! Keep tossing (move to stop). Too much fizzy juice and you get dizzy...'); else if (Math.random() < 0.1) { idad.run = { i: 0, wp: [[60, 262], [900, 262], [P.x, P.y]] }; toast('The iDad glitched! You cannot control yourself!'); } else toast('On the iDad: +10 points every second (move to put it away)');
}
function idadTick(dt) {
  if (!idad) return false;
  if (P.dead || game || scene === 'house' || scene === 'house2') { idad = null; return false; }
  idad.t += dt;
  if (idad.run) {
    const w = idad.run.wp[idad.run.i], dx = w[0] - P.x, dy = w[1] - P.y, d = Math.hypot(dx, dy);
    if (d < 12) { if (++idad.run.i >= idad.run.wp.length) { idad.run = null; P.sit = true; toast('Back on the iDad. The Wi-Fi is still on!'); } }
    else { P.x += dx / d * 300 * dt; P.y += dy / d * 300 * dt; P.look = Math.sign(dx) || P.look; P.moving = true; P.sit = false; }
    return true;
  }
  const mv = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || Math.abs(joy.x) + Math.abs(joy.y) > 0.4;
  if (mv && idad.t > 0.6) { idad = null; P.sit = false; toast('You put the iDad away'); return false; }
  P.sit = true; P.moving = false; S.points += (idad.ps ? 4 : idad.pong ? 0 : 10) * dt; idad.total += dt;
  if (idad.pong) { idad.toss += dt; if (idad.toss >= 4) { idad.toss = 0; if (Math.random() < 0.5) { S.points += 30; toast('SPLASH! Into the cup: +30 points'); } else toast('Bounced off the rim!'); } if (idad.total >= 90) { if (dizzyUntil < Date.now()) toast('Whoa, too much fizzy juice! You are dizzy: your controls are reversed'); dizzyUntil = Date.now() + 60000; } }
  if (!idad.ps && !idad.pong && idad.total >= 360 && !S.nameLock) { S.nameBack = S.name; S.name = 'iDad Kid'; S.nameLock = true; const ni = $('#nameIn'); if (ni) ni.value = S.name; save(); toast('You spent the whole day on the iDad. Your name is now iDad Kid until tomorrow!'); }
  return true;
}
const gCd = { massage: 0 };
let fanHits = 0, dizzyUntil = 0;
const CARS = {}; const CAR_COLS = ['#e63946', '#4dabf7', '#ffd23f', '#2a9d8f', '#c56cf0'];
NH_AREAS.forEach((a, k) => { CARS[a] = [{ x: 220 + k * 40, y: 276, col: CAR_COLS[k % 5], look: 1 }, { x: 720 - k * 30, y: 246, col: CAR_COLS[(k + 2) % 5], look: -1 }]; });
function drawCar(x, y, look, col, full) {
  const c = ctx; c.save(); c.translate(x, y); c.scale(look < 0 ? -1 : 1, 1);
  if (full) { c.fillStyle = '#0004'; c.beginPath(); c.ellipse(0, 22, 44, 8, 0, 0, 7); c.fill(); rr(-30, -14, 56, 22, 8, col, '#0008'); rr(-18, -26, 34, 16, 6, '#cfefff', '#0008'); }
  rr(-42, 0, 84, 24, 9, col, '#0008'); c.fillStyle = '#ffe9a0'; c.fillRect(36, 6, 6, 6); c.fillStyle = '#e63946'; c.fillRect(-42, 6, 5, 6);
  c.fillStyle = '#222'; [-24, 24].forEach(wx => { c.beginPath(); c.arc(wx, 24, 8, 0, 7); c.fill(); });
  c.restore();
}
function carNear() { const a = CARS[scene]; if (!a) return null; let b = null, bd = 90; a.forEach(q => { const d = Math.hypot(P.x - q.x, P.y - q.y); if (d < bd) { bd = d; b = q; } }); return b; }
function startDrive(car) { if (drive || P.dead || game || modal) return; const a = CARS[scene]; a.splice(a.indexOf(car), 1); drive = { col: car.col }; P.sit = false; P.couch = false; idad = null; toast('You took the car! (WASD or arrows to drive, Esc to get out)'); }
function exitDrive(silent) { if (!drive) return; (CARS[scene] || (CARS[scene] = [])).push({ x: P.x, y: P.y, col: drive.col, look: P.look || 1 }); drive = null; if (!silent) toast('You got out of the car'); }

/* ---------------- Parking lot and Fiexa restaurant ---------------- */
CARS.parking = [[120, 350, 1], [300, 350, -1], [520, 350, 1], [740, 350, -1], [200, 500, -1], [420, 500, 1], [640, 500, -1], [820, 500, 1]].map((p, k) => ({ x: p[0], y: p[1], look: p[2], col: CAR_COLS[k % 5] }));
const DISHES = [['\uD83C\uDF2F', 'Burrito'], ['\uD83C\uDF2E', 'Tacos'], ['\uD83E\uDD6A', 'Quesadilla'], ['\uD83E\uDDC0', 'Nachos'], ['\uD83C\uDF69', 'Churros']];
const FIEXA_FEE = 10, FIEXA_EAT = 50, dishCd = {};
const fiexaEl = document.createElement('div');
fiexaEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(480px,94vw);background:#3a0d0df5;border:3px solid #ffd23f;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(fiexaEl);
function fiexaRender() {
  fiexaEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1">\uD83C\uDF7D\uFE0F Fiexa</b><button data-fclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div><div style="opacity:.8;margin:4px 0 8px">Order a dish for ' + FIEXA_FEE + ' points. Eating it gives you ' + FIEXA_EAT + ' points!</div>' +
    DISHES.map((d, i) => { const w = Math.ceil(Math.max(0, (dishCd[i] || 0) - Date.now()) / 1000); return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ffd23f44"><div style="flex:1;font-size:17px">${d[0]} <b>${d[1]}</b></div><button data-fdish="${i}" ${w || S.points < FIEXA_FEE ? 'disabled' : ''} style="padding:8px 12px;border-radius:10px;border:0;background:#ffd23f;color:#222;font:800 14px sans-serif;cursor:pointer">${w ? 'cooking ' + w + 's' : 'Eat (' + FIEXA_FEE + ' pts)'}</button></div>`; }).join('');
}
function fiexaOpen() { fiexaRender(); fiexaEl.style.display = 'block'; modal = 'fiexa'; }
setInterval(() => { if (fiexaEl.style.display === 'block') fiexaRender(); }, 1000);
fiexaEl.addEventListener('click', e => { if (e.target.closest('[data-fclose]')) { closeModal(); return; } const b = e.target.closest('[data-fdish]'); if (!b) return; const i = +b.dataset.fdish; if ((dishCd[i] || 0) > Date.now()) return; if (S.points < FIEXA_FEE) { toast('Not enough points'); return; } S.points += FIEXA_EAT - FIEXA_FEE; dishCd[i] = Date.now() + 15000; save(); toast('Yum! You ate the ' + DISHES[i][1] + ': +' + FIEXA_EAT + ' points (fee ' + FIEXA_FEE + ')'); fiexaRender(); });
function drawParking() {
  const c = ctx; rect(0, 0, W, H, '#6cc063'); rect(0, 210, W, 390, '#55555e'); rect(0, 224, W, 72, '#4a4a52'); c.fillStyle = '#ffd23f'; for (let x = 10; x < W; x += 60) c.fillRect(x, 259, 34, 4);
  c.fillStyle = '#fff'; [[80, 320], [260, 320], [480, 320], [700, 320], [160, 470], [380, 470], [600, 470], [780, 470]].forEach(p => { c.fillRect(p[0], p[1], 4, 80); c.fillRect(p[0] + 150, p[1], 4, 80); });
  rect(380, 56, 200, 142, '#c0392b'); rect(372, 44, 216, 20, '#7b1e2e'); rr(396, 70, 168, 30, 8, '#ffd23f', '#7b1e2e'); txt('FIEXA', 480, 92, 24, '#7b1e2e');
  for (let i = 0; i < 7; i++) rect(380 + i * 29, 106, 29, 12, i % 2 ? '#fff' : '#e63946'); rect(452, 140, 56, 58, '#5a2d0c'); rect(458, 146, 44, 52, isNight ? '#ffd27a' : '#ffe9a8'); rect(398, 130, 40, 34, '#8fd3ff'); rect(522, 130, 40, 34, '#8fd3ff');
  txt('\uD83C\uDF7D\uFE0F', 424, 182, 16, '#fff'); lamp(340, 250); lamp(620, 250);
  shadowTxt('Parking lot', 120, 44, 20, '#fff');
}
SC.parking = {
  arrows: [{ x: 880, y: 205, label: () => 'More houses \u2192', act: () => goto('neighborhood2', 45, 260) }, { x: 70, y: 205, label: () => '\u2190 Neighborhood', act: () => goto('neighborhood', 915, 260) }],
  edges: { right: ['neighborhood2', 45, 260, 224, 296], left: ['neighborhood', 915, 260, 224, 296] }, portals: [],
  get solids() { return [[380, 56, 200, 142]]; },
  inter: [{ x: 480, y: 214, r: 62, label: 'Eat at Fiexa', act() { fiexaOpen(); } }],
  draw() { drawParking(); }
};

/* ---------------- TV channels, speakers, taxes and rent ---------------- */
const CHANNELS = [['Rainbow Test', 0], ['Cartoon Channel', 100], ['Sports Channel', 150], ['Cooking Channel', 200], ['Space Channel', 250], ['Music TV', 300], ['Knife Shopping', 120], ['Buy It Now!', 180], ['Stunt Channel', 220], ['News Channel', 140], ['Nature Channel', 160], ['Weather Channel', 130], ['Game Show', 240], ['Robot Fights', 300], ['Fishing Channel', 170], ['Dance Party', 200], ['Magic Show', 260], ['Retro Arcade', 190], ['Haunted House', 280], ['Dino Docs', 230], ['Pet Parade', 150]];
function tvShow(c, ch) { // draws the picture of a channel inside the TV screen (110x60 at 25,5)
  c.save(); c.beginPath(); c.rect(25, 5, 110, 60); c.clip(); c.translate(25, 5); const t = tNow;
  if (ch === 1) { c.fillStyle = '#7fd0ff'; c.fillRect(0, 0, 110, 60); c.fillStyle = '#5bc15b'; c.fillRect(0, 46, 110, 14); const bx = 55 + Math.sin(t * 2) * 36, by = 40 - Math.abs(Math.sin(t * 3.4)) * 26; c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(bx, by, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - 4, by - 3, 3, 3); c.fillRect(bx + 2, by - 3, 3, 3); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(95, 12, 7, 0, 7); c.fill(); }
  else if (ch === 2) { c.fillStyle = '#2f9e44'; c.fillRect(0, 0, 110, 60); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(6, 6, 98, 48); c.beginPath(); c.moveTo(55, 6); c.lineTo(55, 54); c.stroke(); c.beginPath(); c.arc(55, 30, 9, 0, 7); c.stroke(); const bx = 55 + Math.sin(t * 1.7) * 40, by = 30 + Math.sin(t * 2.9) * 18; c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fill(); }
  else if (ch === 3) { c.fillStyle = '#ffe8c2'; c.fillRect(0, 0, 110, 60); c.fillStyle = '#444'; c.beginPath(); c.ellipse(55, 44, 30, 7, 0, 0, 7); c.fill(); c.fillRect(82, 42, 22, 4); const u = (t % 1.6) / 1.6, py = 40 - Math.sin(u * Math.PI) * 28; c.fillStyle = '#e9b44c'; c.beginPath(); c.ellipse(55, py, 15, 4, u * 6, 0, 7); c.fill(); c.fillStyle = '#e63946'; c.fillRect(8, 8, 26, 12); c.fillStyle = '#fff'; c.fillRect(10, 10, 22, 3); }
  else if (ch === 4) { c.fillStyle = '#0b0b2a'; c.fillRect(0, 0, 110, 60); c.fillStyle = '#fff'; for (let i = 0; i < 24; i++) c.fillRect((i * 47 + t * 8 * (1 + i % 3)) % 110, (i * 31) % 60, 2, 2); c.fillStyle = '#c56cf0'; c.beginPath(); c.arc(30, 40, 16, 0, 7); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.ellipse(30, 40, 24, 5, -0.3, 0, 7); c.stroke(); const rx = (t * 30) % 140 - 15; c.fillStyle = '#eee'; c.fillRect(rx, 14, 14, 6); c.fillStyle = '#ff8a1f'; c.fillRect(rx - 6, 15, 6, 4); }
  else if (ch === 5) { c.fillStyle = '#1a1033'; c.fillRect(0, 0, 110, 60); for (let i = 0; i < 12; i++) { const h = 8 + (Math.sin(t * 6 + i * 1.3) * 0.5 + 0.5) * 38; c.fillStyle = 'hsl(' + (i * 30 + t * 40) % 360 + ',80%,60%)'; c.fillRect(6 + i * 8.5, 56 - h, 6, h); } }
  else if (ch === 6) { // a guy selling knives
    c.fillStyle = '#3b2a6b'; c.fillRect(0, 0, 110, 60); c.fillStyle = '#5a45a0'; c.fillRect(0, 0, 110, 8); c.fillStyle = '#6b4a2a'; c.fillRect(0, 44, 110, 16);
    c.fillStyle = '#ffcf9e'; c.beginPath(); c.arc(30, 22, 9, 0, 7); c.fill(); c.fillStyle = '#2a8f5a'; c.fillRect(20, 31, 20, 14); c.fillStyle = '#222'; c.fillRect(24, 19, 3, 3); c.fillRect(32, 19, 3, 3); c.fillRect(26, 26, 7, Math.sin(t * 9) > 0 ? 2 : 1); c.fillStyle = '#e63946'; c.fillRect(21, 11, 18, 4);
    const k = Math.sin(t * 4), kx = 72, ky = 30 + k * 6; c.save(); c.translate(kx, ky); c.rotate(-0.3 + k * 0.15); c.fillStyle = '#e8eef5'; c.beginPath(); c.moveTo(-22, -3); c.lineTo(14, -4); c.lineTo(14, 3); c.lineTo(-22, 2); c.closePath(); c.fill(); c.fillStyle = '#3a2210'; c.fillRect(14, -4, 16, 7); c.restore();
    c.fillStyle = '#c28a4a'; c.fillRect(56, 42, 40, 4); if (Math.sin(t * 4) > 0.85) { c.fillStyle = '#fff'; c.fillRect(60 + (t * 30) % 30, 24, 3, 3); }
    c.fillStyle = Math.sin(t * 6) > 0 ? '#ffd23f' : '#fff'; c.font = 'bold 9px sans-serif'; c.fillText('SO SHARP!', 58, 12); c.fillStyle = '#e63946'; c.fillRect(0, 50, 110, 10); c.fillStyle = '#fff'; c.fillText('KNIFE SET $9.99  CALL NOW', 4 - (t * 20) % 40, 58);
  } else if (ch === 7) { // product promo
    c.fillStyle = '#ff9f1c'; c.fillRect(0, 0, 110, 60); c.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(55, 28); c.arc(55, 28, 80, i * 0.52 + t * 0.6, i * 0.52 + t * 0.6 + 0.26); c.fill(); }
    c.fillStyle = '#ffcf9e'; c.beginPath(); c.arc(22, 22, 9, 0, 7); c.fill(); c.fillStyle = '#1d3557'; c.fillRect(12, 31, 20, 29); c.fillStyle = '#222'; c.fillRect(16, 19, 3, 3); c.fillRect(25, 19, 3, 3); c.fillRect(18, 26, 8, 2 + Math.abs(Math.sin(t * 8)) * 2);
    c.save(); c.translate(68, 28 + Math.sin(t * 2) * 3); c.rotate(Math.sin(t * 1.5) * 0.25); c.fillStyle = '#2ec4b6'; c.fillRect(-14, -16, 28, 32); c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.fillText('MEGA', -11, -3); c.fillText('MOP!', -10, 8); c.restore();
    c.fillStyle = '#e63946'; c.beginPath(); c.arc(95, 12, 12 + Math.sin(t * 6) * 1.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 7px sans-serif'; c.fillText('NEW!', 88, 15);
    c.fillStyle = '#000b'; c.fillRect(0, 48, 110, 12); c.fillStyle = Math.sin(t * 7) > 0 ? '#ffd23f' : '#fff'; c.font = 'bold 9px sans-serif'; c.fillText('ONLY $' + (19.99 - (Math.floor(t / 2) % 3)).toFixed(2) + '! BUY NOW', 6, 57);
  } else if (ch === 8) { // stunt channel: a bike jumps a row of cars
    c.fillStyle = '#6fc3ff'; c.fillRect(0, 0, 110, 40); c.fillStyle = '#888'; c.fillRect(0, 40, 110, 20); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) c.fillRect(i * 20 + 4, 50, 10, 2);
    ['#e63946', '#2a9d8f', '#ffd23f'].forEach((col, i) => { c.fillStyle = col; c.fillRect(42 + i * 17, 44, 14, 7); c.fillStyle = '#111'; c.fillRect(44 + i * 17, 50, 4, 3); c.fillRect(52 + i * 17, 50, 4, 3); });
    c.fillStyle = '#b97a3e'; c.beginPath(); c.moveTo(8, 52); c.lineTo(36, 52); c.lineTo(36, 40); c.closePath(); c.fill(); c.beginPath(); c.moveTo(100, 52); c.lineTo(94, 52); c.lineTo(94, 44); c.closePath(); c.fill();
    const u = (t % 3.2) / 3.2; let bx, by, rot = 0; if (u < 0.2) { bx = 6 + u / 0.2 * 30; by = 49 - (bx - 6) * 0.4; } else if (u < 0.8) { const v = (u - 0.2) / 0.6; bx = 36 + v * 58; by = 37 - Math.sin(v * Math.PI) * 24; rot = v * 6.28; } else { bx = 94 + (u - 0.8) / 0.2 * 14; by = 49; }
    c.save(); c.translate(bx, by); c.rotate(rot); c.fillStyle = '#111'; c.fillRect(-7, 2, 14, 3); c.fillStyle = '#e63946'; c.beginPath(); c.arc(0, -5, 4, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(-7, 4, 3, 0, 7); c.arc(7, 4, 3, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#000a'; c.fillRect(0, 0, 110, 10); c.fillStyle = '#ffd23f'; c.font = 'bold 8px sans-serif'; c.fillText('STUNTS! DON\'T TRY IT', 4, 8); if (u > 0.85) { c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.fillText('WOW!', 38, 22); }
  } else if (ch >= 9) tvShow2(c, ch, t);
  c.restore();
}
function tvShow2(c, ch, t) { // channels 10-21 (drawn inside the clipped 110x60 screen)
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, O = (col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, T = (col, str, x, y, sz) => { c.fillStyle = col; c.font = 'bold ' + (sz || 8) + 'px sans-serif'; c.fillText(str, x, y); };
  const face = (x, y, skin) => { O(skin || '#ffcf9e', x, y, 8); R('#222', x - 4, y - 2, 2, 2); R('#222', x + 2, y - 2, 2, 2); };
  if (ch === 9) { // news
    R('#12305f', 0, 0, 110, 60); R('#1e4d92', 0, 0, 110, 14); face(40, 24); R('#c1121f', 32, 32, 16, 18); R('#8d99ae', 20, 42, 50, 8); R('#fff', 70, 18, 30, 20); R('#e63946', 70, 18, 30, 5); T('#fff', 'LIVE', 74, 16, 6);
    R('#e63946', 0, 50, 110, 10); T('#fff', 'BREAKING: A DUCK WEARS A HAT!   ', 110 - (t * 28) % 260, 58, 8);
  } else if (ch === 10) { // nature: frog hopping in a pond
    R('#8fd3ff', 0, 0, 110, 25); R('#3f9b4d', 0, 25, 110, 35); R('#2a7bd1', 20, 38, 70, 16); [[30, 36], [60, 34], [78, 40]].forEach(l => O('#57c76a', l[0], l[1] + 6, 6));
    const u = (t % 2) / 2, fx = 30 + Math.floor(t / 2) % 3 * 24 + u * 24, fy = 40 - Math.sin(u * Math.PI) * 14; O('#7ee08a', fx, fy, 5); R('#111', fx - 3, fy - 4, 2, 2); R('#111', fx + 1, fy - 4, 2, 2);
    O('#ffd23f', 95, 10, 6); T('#fff', 'WILD BLOBS', 4, 10, 7);
  } else if (ch === 11) { // weather
    R('#4aa3df', 0, 0, 110, 60); O('#ffd23f', 25, 20, 10 + Math.sin(t * 3) * 1.2); for (let i = 0; i < 8; i++) { const a = i * 0.785 + t; R('#ffd23f', 25 + Math.cos(a) * 15 - 1, 20 + Math.sin(a) * 15 - 1, 3, 3); }
    O('#fff', 70, 18, 9); O('#fff', 80, 20, 11); O('#fff', 90, 18, 8); R('#fff', 66, 20, 30, 9); for (let i = 0; i < 6; i++) R('#6ec6ff', 68 + i * 5, 30 + (t * 40 + i * 9) % 22, 1, 5);
    R('#000a', 0, 48, 110, 12); T('#fff', 'TODAY: SUNNY WITH SPRINKLES', 4, 57, 7);
  } else if (ch === 12) { // game show wheel
    R('#5b2a86', 0, 0, 110, 60); c.save(); c.translate(55, 30); c.rotate(t * 2.2); for (let i = 0; i < 8; i++) { c.fillStyle = ['#e63946', '#ffd23f', '#2ec4b6', '#4dabf7'][i % 4]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 24, i * 0.785, (i + 1) * 0.785); c.fill(); } c.restore();
    O('#fff', 55, 30, 4); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(55, 2); c.lineTo(50, -2); c.lineTo(60, -2); c.fill(); R('#fff', 53, 0, 4, 8); T('#ffd23f', Math.sin(t * 5) > 0 ? 'SPIN TO WIN!' : 'BIG PRIZE!', 30, 58, 8);
  } else if (ch === 13) { // robot fights
    R('#2b2d42', 0, 0, 110, 60); R('#555', 0, 46, 110, 14); const b = Math.sin(t * 5) * 6;
    [[20 + b, '#e63946', 1], [70 - b, '#4dabf7', -1]].forEach(r => { R(r[1], r[0], 26, 18, 20); R('#ddd', r[0] + 3, 18, 12, 8); R('#111', r[0] + 5, 21, 3, 3); R('#111', r[0] + 10, 21, 3, 3); R('#888', r[0] + (r[2] > 0 ? 18 : -8), 30 + Math.sin(t * 10) * 3, 8, 5); R('#222', r[0] + 1, 46, 6, 6); R('#222', r[0] + 11, 46, 6, 6); });
    if (Math.sin(t * 5) > 0.9) { T('#ffd23f', 'POW!', 44, 22, 12); } T('#fff', 'ROBOT FIGHTS', 4, 9, 7);
  } else if (ch === 14) { // fishing
    R('#8fd3ff', 0, 0, 110, 24); R('#2a6fb8', 0, 24, 110, 36); R('#8b5a2b', 0, 22, 30, 4); R('#6b4220', 4, 14, 3, 8); c.strokeStyle = '#6b4220'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, 14); c.lineTo(50, 6); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(50, 6); c.lineTo(50, 28 + Math.sin(t * 3) * 2); c.stroke(); O('#e63946', 50, 28 + Math.sin(t * 3) * 2, 2);
    const fx = (t * 18) % 140 - 15; c.fillStyle = '#ffa94d'; c.beginPath(); c.ellipse(fx, 44, 8, 4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(fx - 8, 44); c.lineTo(fx - 13, 40); c.lineTo(fx - 13, 48); c.fill(); R('#111', fx + 3, 42, 2, 2); T('#fff', 'FISH TIME', 60, 56, 7);
  } else if (ch === 15) { // dance party
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) R('hsl(' + ((i * 40 + j * 50 + t * 120) % 360) + ',80%,55%)', i * 19, 30 + j * 8, 19, 8); R('#111', 0, 0, 110, 30);
    for (let i = 0; i < 3; i++) { const x = 20 + i * 35, h = Math.abs(Math.sin(t * 6 + i)) * 8; O('hsl(' + (i * 100 + t * 80) % 360 + ',70%,60%)', x, 40 - h, 7); R('#222', x - 3, 38 - h, 2, 2); R('#222', x + 2, 38 - h, 2, 2); R('#eee', x - 6, 31 - h - 2 * Math.sin(t * 9 + i), 3, 8); R('#eee', x + 4, 31 - h + 2 * Math.sin(t * 9 + i), 3, 8); }
    O('#fff', 55, 6, 5 + Math.sin(t * 8)); T('#ff6ec7', 'DANCE PARTY', 30, 24, 8);
  } else if (ch === 16) { // magic show
    R('#3b0a45', 0, 0, 110, 60); R('#7a1f5c', 0, 48, 110, 12); R('#111', 38, 30, 34, 20); R('#111', 30, 46, 50, 5); R('#c1121f', 38, 40, 34, 3);
    const u = (t % 3) / 3; if (u > 0.4 && u < 0.9) { const h = Math.sin((u - 0.4) / 0.5 * Math.PI) * 22; O('#fff', 55, 30 - h, 6); R('#fff', 51, 22 - h, 3, 8); R('#fff', 56, 22 - h, 3, 8); R('#f4a', 54, 28 - h, 2, 2); }
    for (let i = 0; i < 8; i++) { const a = t * 3 + i; if (u > 0.4) T('#ffd23f', '*', 55 + Math.cos(a) * 24, 28 + Math.sin(a) * 14, 9); } T('#fff', 'ABRACADABRA!', 22, 10, 8);
  } else if (ch === 17) { // retro arcade
    R('#000', 0, 0, 110, 60); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = 14 + i * 14 + Math.sin(t * 2) * 8, y = 8 + r * 9; R(r === 1 ? '#ffd23f' : '#6ee26e', x, y, 8, 5); R('#000', x + 1, y + 1, 2, 2); R('#000', x + 5, y + 1, 2, 2); }
    const sx = 55 + Math.sin(t * 1.5) * 35; R('#4dabf7', sx - 5, 50, 10, 4); R('#4dabf7', sx - 1, 46, 2, 4); const by = 46 - (t * 30) % 40; R('#fff', sx, by, 1, 4); T('#fff', 'SCORE ' + (Math.floor(t * 100) % 99999), 4, 59, 6);
  } else if (ch === 18) { // haunted house
    R('#0a0a24', 0, 0, 110, 60); O('#fffbe0', 90, 12, 7); R('#1a1a1a', 15, 24, 50, 30); c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(10, 24); c.lineTo(40, 8); c.lineTo(70, 24); c.fill(); R(Math.sin(t * 7) > 0 ? '#ffd23f' : '#4a3a00', 24, 32, 8, 8); R('#ffd23f', 46, 32, 8, 8); R('#3a2a1a', 34, 42, 10, 12);
    const gy = 22 + Math.sin(t * 2) * 5, gx = 78 - (t * 6) % 70 + 30; c.fillStyle = '#ffffffcc'; c.beginPath(); c.arc(gx, gy, 7, Math.PI, 0); c.lineTo(gx + 7, gy + 10); c.lineTo(gx - 7, gy + 10); c.fill(); R('#111', gx - 3, gy - 1, 2, 3); R('#111', gx + 1, gy - 1, 2, 3); T('#c77dff', 'BOO!', 4, 58, 9);
  } else if (ch === 19) { // dino docs
    R('#bfe6ff', 0, 0, 110, 36); R('#d9b26f', 0, 36, 110, 24); [[20, 30], [100, 28]].forEach(v => { c.fillStyle = '#9d7a43'; c.beginPath(); c.moveTo(v[0] - 14, 36); c.lineTo(v[0], v[1]); c.lineTo(v[0] + 14, 36); c.fill(); });
    const dx = (t * 14) % 140 - 20; R('#4caf50', dx, 34 + Math.sin(t * 8), 24, 10); R('#4caf50', dx + 20, 26, 8, 12); R('#4caf50', dx + 24, 24, 10, 6); R('#111', dx + 29, 25, 2, 2); R('#388e3c', dx + 2, 42 + Math.sin(t * 8), 4, 8 + Math.sin(t * 8 + 3) * 2); R('#388e3c', dx + 16, 42 + Math.sin(t * 8), 4, 8 - Math.sin(t * 8 + 3) * 2); T('#5a3a14', 'DINO DOCS', 4, 10, 8);
  } else if (ch === 20) { // pet parade
    R('#a7e8a0', 0, 0, 110, 36); R('#6fbf73', 0, 36, 110, 24); [0, 1, 2].forEach(i => { const x = ((t * 16 + i * 46) % 150) - 20, by = Math.abs(Math.sin(t * 7 + i)) * 3, cat = i % 2; R(cat ? '#ff9f43' : '#c28a4a', x, 38 - by, 16, 8); O(cat ? '#ff9f43' : '#c28a4a', x + 16, 36 - by, 5); R('#111', x + 17, 34 - by, 1, 2); R('#111', x + 19, 34 - by, 1, 2); R(cat ? '#e8832a' : '#8a5a2a', x + 14, 29 - by, 3, 4); R(cat ? '#e8832a' : '#8a5a2a', x - 6, 36 - by + Math.sin(t * 9) * 2, 7, 2); R('#333', x + 2, 46 - by, 3, 4); R('#333', x + 11, 46 - by, 3, 4); });
    T('#fff', 'PET PARADE', 26, 12, 8);
  }
  if (ch >= 9) { c.fillStyle = '#000a'; c.fillRect(0, 0, 0, 0); }
}
function tvOwnsCh(i) { return i === 0 || !!(S.tvOwn && S.tvOwn[i]); }
const tvEl = document.createElement('div');
tvEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;max-height:86vh;overflow:auto;width:min(460px,94vw);background:#10182ef5;border:3px solid #4dabf7;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(tvEl);
function tvMenuRender() {
  const tb = 'padding:9px 14px;border-radius:10px;border:0;font:800 14px sans-serif;cursor:pointer;margin:8px 6px 4px 0;';
  tvEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1">\uD83D\uDCFA TV</b><button data-tclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div><div><button data-tpow="1" style="' + tb + 'background:' + (tvOn ? '#ff6b6b' : '#51cf66') + '">' + (tvOn ? 'Turn off' : 'Turn on') + '</button><button data-tnext="1" style="' + tb + 'background:#ffd23f">Next channel \u23ED</button></div>' + CHANNELS.map((ch, i) => { const own = tvOwnsCh(i), cur = (S.tvCh | 0) === i; return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #4dabf744"><div style="flex:1"><b>${i + 1}. ${ch[0]}</b></div><button data-tch="${i}" ${cur || (!own && S.points < ch[1]) ? 'disabled' : ''} style="padding:8px 12px;border-radius:10px;border:0;background:#4dabf7;color:#102;font:800 14px sans-serif;cursor:pointer">${cur ? 'Watching' : own ? 'Watch' : 'Buy ' + ch[1] + ' pts'}</button></div>`; }).join('');
}
function tvMenuOpen() { tvMenuRender(); tvEl.style.display = 'block'; modal = 'tv'; }
tvEl.addEventListener('click', e => { if (e.target.closest('[data-tclose]')) { closeModal(); return; } if (e.target.closest('[data-tpow]')) { tvOn = !tvOn; tvMenuRender(); return; } if (e.target.closest('[data-tnext]')) { let i = S.tvCh | 0; for (let n = 0; n < CHANNELS.length; n++) { i = (i + 1) % CHANNELS.length; if (tvOwnsCh(i)) break; } if (i === (S.tvCh | 0)) toast('Buy more channels below to switch'); S.tvCh = i; tvOn = true; save(); tvMenuRender(); return; } const b = e.target.closest('[data-tch]'); if (!b) return; const i = +b.dataset.tch; S.tvOwn = S.tvOwn || {}; if (!tvOwnsCh(i)) { if (S.points < CHANNELS[i][1]) { toast('Not enough points'); return; } S.points -= CHANNELS[i][1]; S.tvOwn[i] = true; toast('You bought ' + CHANNELS[i][0] + '!'); } S.tvCh = i; tvOn = true; save(); tvMenuRender(); });
function econNewDay() {
  if (Date.now() - (+S.dayT || 0) < 60000) return; S.dayT = Date.now(); // a clock jump or a quick day/night flip is not a new day // every 5 days you pay tax, every 25 days rent for a Neighborhood house
  S.dayN = (+S.dayN || 0) + 1;
  if (S.dayN % 5 === 0) { const tax = Math.floor(S.points * 0.05); S.points -= tax; toast('Tax day! You paid ' + tax.toLocaleString() + ' points (5%)'); }
  if (S.dayN % 25 === 0 && S.house && isNH(S.house.s)) { const rent = Math.min(200, Math.floor(S.points)); S.points -= rent; setTimeout(() => toast('Rent day! You paid ' + rent + ' points for your Neighborhood house'), 2500); }
  save();
}

/* ---------------- The Casino (far east end of the Neighborhood) ---------------- */
const SLOTS = [[150, 130], [310, 130], [470, 130], [630, 130], [790, 130], [230, 330], [710, 330]];
const casinoEl = document.createElement('div');
casinoEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(440px,94vw);background:#2b0a14f5;border:3px solid #ffd23f;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;text-align:center;box-shadow:0 8px 30px #000a';
document.body.appendChild(casinoEl);
let casinoSpin = false;
const cbtn = 'padding:8px 12px;margin:3px;border-radius:10px;border:0;background:#ffd23f;color:#222;font:800 14px sans-serif;cursor:pointer';
function casinoRender(msg, reels) {
  casinoEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1;text-align:left">\uD83C\uDFB0 Slot machine</b><button data-cclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Leave</button></div>' +
    '<div style="opacity:.85;margin:6px 0">50/50: win and your bet is doubled, lose and the bet is gone.</div>' +
    '<div style="font-size:44px;letter-spacing:10px;margin:8px 0">' + (reels || '\uD83C\uDF52\uD83C\uDF4B\uD83D\uDD14') + '</div>' +
    '<div>You have <b>' + Math.floor(S.points).toLocaleString() + '</b> points</div>' +
    '<div style="margin:8px 0"><input id="betIn" type="number" min="1" placeholder="Bet amount" style="width:150px;padding:8px;border-radius:8px;border:0;font:700 16px sans-serif;text-align:center"></div>' +
    '<div><button data-bet="0.1" style="' + cbtn + '">10%</button><button data-bet="0.5" style="' + cbtn + '">Half</button><button data-bet="1" style="' + cbtn + '">All in!</button></div>' +
    '<div style="margin-top:6px"><button data-spin="1" style="' + cbtn + ';background:#e63946;color:#fff;font-size:17px;padding:10px 26px" ' + (casinoSpin ? 'disabled' : '') + '>SPIN!</button></div>' +
    '<div id="casMsg" style="min-height:24px;margin-top:8px;font-size:17px">' + (msg || '') + '</div>';
}
function casinoOpen() { casinoRender(''); casinoEl.style.display = 'block'; modal = 'casino'; }
casinoEl.addEventListener('click', e => {
  if (e.target.closest('[data-cclose]')) { closeModal(); return; }
  const q = e.target.closest('[data-bet]'); if (q) { const v = Math.max(1, Math.floor(S.points * +q.dataset.bet)); const bi = $('#betIn'); if (bi) bi.value = v; return; }
  if (!e.target.closest('[data-spin]') || casinoSpin) return;
  const bi = $('#betIn'), raw = bi ? bi.value : '', bet = Math.floor(+raw);
  if (!raw || !(bet >= 1)) { casinoRender('Type a bet first (1 or more).'); return; }
  if (bet > Math.floor(S.points)) { casinoRender('You only have ' + Math.floor(S.points).toLocaleString() + ' points!'); return; }
  casinoSpin = true; const em = ['\uD83C\uDF52', '\uD83C\uDF4B', '\uD83D\uDD14', '\u2B50', '\uD83D\uDC8E', '7\uFE0F\u20E3']; let n = 0;
  const iv = setInterval(() => { const el = casinoEl.querySelector('div[style*="font-size:44px"]'); if (el) el.textContent = [0, 1, 2].map(() => pickRand(em)).join(''); if (++n >= 12) { clearInterval(iv); const win = Math.random() < 0.5; casinoSpin = false;
    if (win) { S.points += bet; save(); casinoRender('YOU WIN! +' + bet.toLocaleString() + ' points \uD83C\uDF89', '\uD83D\uDC8E\uD83D\uDC8E\uD83D\uDC8E'); } else { S.points -= bet; save(); casinoRender('You lost ' + bet.toLocaleString() + ' points. Better luck next time!', '\uD83C\uDF4B\uD83C\uDF52\uD83D\uDD14'); } } }, 90);
});
function drawSlot(x, y) { const c = ctx; rect(x - 28, y - 44, 56, 78, '#7b1e2e'); rect(x - 22, y - 38, 44, 34, '#111'); c.fillStyle = '#ffd23f'; ['\uD83C\uDF52', '7\uFE0F\u20E3', '\uD83D\uDD14'].forEach((e, i) => { c.font = '13px serif'; c.textAlign = 'center'; c.fillText(e, x - 14 + i * 14, y - 16); }); rect(x - 22, y + 4, 44, 6, '#ffd23f'); rect(x + 28, y - 30, 6, 26, '#999'); c.fillStyle = '#e63946'; c.beginPath(); c.arc(x + 31, y - 32, 6, 0, 7); c.fill(); const b = 0.5 + 0.5 * Math.sin(tNow * 5 + x); glow(x, y - 20, 50, '#ffd23f', 0.15 * b); }
SC.casino = {
  arrows: [{ x: 480, y: 555, label: () => '\u2193 Exit', act: () => goto('neighborhood3', 480, 520) }], portals: [{ x: 430, y: 580, w: 100, h: 20, to: 'neighborhood3', sx: 480, sy: 520 }],
  solids: SLOTS.map(p => [p[0] - 28, p[1] - 40, 56, 70]),
  inter: SLOTS.map(p => ({ x: p[0], y: p[1] + 40, r: 56, label: 'Play the slot machine', act() { casinoOpen(); } })),
  draw() {
    const c = ctx; rect(0, 0, W, H, '#4a0f1c'); c.fillStyle = '#5a1424'; for (let y = 0; y < H; y += 40) for (let x = ((y / 40) % 2) * 40; x < W; x += 80) c.fillRect(x, y, 40, 40);
    rect(0, 0, W, 70, '#2b0a14'); for (let i = 0; i < 24; i++) { c.fillStyle = (Math.floor(tNow * 3) + i) % 2 ? '#ffd23f' : '#e63946'; c.beginPath(); c.arc(20 + i * 40, 60, 5, 0, 7); c.fill(); }
    shadowTxt('\uD83C\uDFB0 THE CASINO \uD83C\uDFB0', 480, 40, 28, '#ffd23f'); rect(420, 470, 120, 130, '#8a1226'); SLOTS.forEach(p => drawSlot(p[0], p[1]));
    shadowTxt('Press Q at a machine. 50/50: double or nothing!', 480, 440, 16, '#fff');
  }
};

/* ---------------- Knocking on another player's door ---------------- */
const cleanKn = v => Array.isArray(v) ? v.slice(0, 3).filter(k => Array.isArray(k) && typeof k[0] === 'string' && /^[a-z0-9]{1,12}$/.test(k[0]) && Number.isInteger(k[1]) && k[1] >= 0 && k[1] < 1e6 && [1, 2, 3, 4, 5, 6, 7, 8].includes(k[2])).map(k => [k[0], k[1], k[2], Math.max(0, Math.min(1e6, k[3] | 0)), String(k[4] || '').replace(/[^\p{L}\p{N} _.\-!]/gu, '').slice(0, 16)]) : null;
let knOut = [], knPend = [], knSeen = new Set(), knMine = null, knState = new Map(); // knState: house owner pid -> { ok, until }
function knClean() { const now = Date.now(); knOut = knOut.filter(k => k.until > now); }
function knSend(to, st, amt) { knOut.push({ to, n: Math.floor(Math.random() * 900000) + 1, st, amt: amt || 0, until: Date.now() + 6000 }); if (knOut.length > 3) knOut.shift(); sendNow(); }
function knockPlayerHouse() {
  const x = allHouses(scene).find(h => !h.own && Math.hypot(P.x - h.h.x, P.y - (h.h.y + 81)) < 90); if (!x) return false;
  const v = housesSeen.get(x.pid); if (!v || !v.id) { toast('Nobody is home right now'); return true; }
  const now = Date.now(); if (knMine && now - knMine.t < 3000) return true;
  knState.delete(x.pid); const n = Math.floor(Math.random() * 900000) + 1; knMine = { to: v.id, pid: x.pid, name: x.name, n, t: now, until: now + 30000 };
  knOut.push({ to: v.id, n, st: 1, until: now + 30000 }); if (knOut.length > 3) knOut.shift(); sendNow();
  toast('Knock knock! You knocked on ' + x.name + "'s door. Waiting for an answer...");
  return true;
}
function knGate(x, v) { // returns a message if you may not walk in, else null (and may charge the fine)
  const st = knState.get(x.pid), now = Date.now();
  if (st && st.until > now) { if (st.ok) return null; return x.name + ' said no. Knock again (press M) and wait for them to accept'; }
  if (S.tmBackup != null) return null;
  const fine = Math.min(500, Math.floor(S.points)); S.points -= fine; save();
  if (v && v.id && fine > 0) knSend(v.id, 4, fine);
  setTimeout(() => toast('Trespassing! You paid ' + x.name + ' ' + fine + ' points. Knock first next time (press M at the door)'), 100);
  return null;
}
const knEl = document.createElement('div');
knEl.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:47;width:min(420px,92vw);background:#1b1730f5;border:3px solid #ffd23f;border-radius:16px;padding:14px;color:#fff;font:700 16px sans-serif;text-align:center;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(knEl);
function knShow() {
  if (!knPend.length) { knEl.style.display = 'none'; return; }
  const k = knPend[0]; knEl.style.display = 'block';
  knEl.innerHTML = '\uD83D\uDEAA <b>' + (k.name || 'Someone') + '</b> would like to enter your house.<br>Do you accept?<div style="margin-top:10px"><button data-kn="2" style="padding:9px 20px;margin:0 6px;border:0;border-radius:10px;background:#2ecc71;color:#022;font:800 15px sans-serif;cursor:pointer">Accept</button><button data-kn="3" style="padding:9px 20px;margin:0 6px;border:0;border-radius:10px;background:#e63946;color:#fff;font:800 15px sans-serif;cursor:pointer">Decline</button></div>';
}
knEl.addEventListener('click', e => { const b = e.target.closest('[data-kn]'); if (!b || !knPend.length) return; const k = knPend.shift(); knOut.push({ to: k.from, n: k.n, st: +b.dataset.kn, until: Date.now() + 8000 }); sendNow(); toast(b.dataset.kn === '2' ? 'You let ' + (k.name || 'them') + ' in' : 'You declined'); knShow(); });
function knTick() {
  const now = Date.now(), others = lobbyOthers(), me = myRid(), live = new Set(); live7.clear();
  for (const o of others) { const kn = o[6]; if (!Array.isArray(kn) || !o[3]) continue;
    for (const k of kn) { if (k[0] !== me && !((k[2] === 5 || k[2] === 7) && k[0] === myMoneyCode())) continue; const key = o[3] + ':' + k[1] + ':' + k[2];
      if (k[2] === 1) { live.add(o[3] + ':' + k[1]); if (!knSeen.has(key)) { knSeen.add(key); knPend.push({ from: String(o[3]), n: k[1], name: k[4] }); knShow(); } }
      else if (k[2] === 5) { if (!knSeen.has(key)) { knSeen.add(key); S.points += k[3]; save(); knOut.push({ to: String(o[3]), n: k[1], st: 6, until: now + 8000 }); sendNow(); toast((k[4] || 'Someone') + ' sent you ' + k[3].toLocaleString() + ' points!'); } }
      else if (k[2] === 7) { live7.add(o[3] + ':' + k[1]); if (!knSeen.has(key)) { knSeen.add(key); reqPend.push({ from: String(o[3]), n: k[1], amt: k[3], name: k[4] }); reqShow(); } }
      else if (k[2] === 8) { if (reqMine && k[1] === reqMine.n && !knSeen.has(key)) { knSeen.add(key); toast((k[4] || 'Someone') + ' has declined the money share'); reqMine = null; } }
      else if (k[2] === 6) { if (giveMine && k[1] === giveMine.n && !knSeen.has(key)) { knSeen.add(key); S.points = Math.max(0, S.points - giveMine.amt); save(); toast('Sent ' + giveMine.amt.toLocaleString() + ' points' + (/^\d+$/.test(giveMine.code) ? ' to code ' : ' to ') + giveMine.code + '!'); giveMine = null; } }
      else if (k[2] === 4) { if (!knSeen.has(key)) { knSeen.add(key); S.points += k[3]; save(); toast((k[4] || 'Someone') + ' walked into your house without knocking and paid you ' + k[3] + ' points'); } }
      else if (knMine && k[1] === knMine.n && !knSeen.has(key)) { knSeen.add(key);
        if (k[2] === 2) { knState.set(knMine.pid, { ok: true, until: now + 300000 }); toast(knMine.name + ' said "Come in!" You can walk in for free (press Q at the door)'); }
        else { knState.set(knMine.pid, { ok: false, until: now + 300000 }); toast(knMine.name + ' declined. You cannot go in until you knock again and they accept'); }
        knMine = null; } } }
  const before = knPend.length; knPend = knPend.filter(k => live.has(k.from + ':' + k.n)); if (knPend.length !== before) knShow(); // they took the knock back / left
  if (knMine && now > knMine.until) { toast('Nobody answered your knock'); knMine = null; }
  { const b7 = reqPend.length; reqPend = reqPend.filter(r => live7.has(r.from + ':' + r.n)); if (reqPend.length !== b7) reqShow(); }
  if (reqMine && now > reqMine.until) { toast('Nobody answered your money request'); reqMine = null; }
  if (giveMine && now > giveMine.until) { toast('Nobody in your lobby has the code ' + giveMine.code + '. No points were sent'); giveMine = null; }
}

/* ---------------- The Testing Grounds: a huge map, every item, infinite points ---------------- */
let camX = 0, camY = 0;
const LAB_W = 5000, LAB_H = 4000, LAB_GX = 1000, LAB_GY = 800, LAB_OX = 500, LAB_OY = 400; // a fountain + bench every 1000 x 800
const labC = (i, j) => [LAB_OX + i * LAB_GX, LAB_OY + j * LAB_GY];
const labCells = () => { const ci = Math.round((P.x - LAB_OX) / LAB_GX), cj = Math.round((P.y - LAB_OY) / LAB_GY), a = []; for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) if (i >= 0 && i < LAB_W / LAB_GX && j >= 0 && j < LAB_H / LAB_GY) a.push(labC(i, j)); return a; };
const labHash = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
SC.lab = {
  ww: LAB_W, wh: LAB_H, arrows: [], edges: {}, portals: [],
  get solids() { const a = []; for (const [cx, cy] of labCells()) { [[382, 300, 196, 60], [400, 268, 160, 124], [425, 248, 110, 164], [450, 234, 60, 192]].forEach(r => a.push([r[0] + cx - 480, r[1] + cy - 330, r[2], r[3]])); a.push([cx + 190, cy - 12, 78, 22]); } return a; },
  get inter() { const a = []; for (const [cx, cy] of labCells()) { a.push({ x: cx, y: cy, r: 150, label: 'Use the fountain (dyes)', act() { openModal('dye', false); } }); a.push({ x: cx + 229, y: cy + 4, r: 44, label: 'Sit on the bench', sit: [cx + 229, cy + 8] }); } return a; },
  draw() {
    const c = ctx, x0 = camX, y0 = camY;
    rect(x0, y0, W, H, '#5bb450');
    // dirt roads join all the fountains
    c.fillStyle = '#d8c08a';
    for (let j = 0; j < LAB_H / LAB_GY; j++) { const y = labC(0, j)[1]; if (y > y0 - 40 && y < y0 + H + 40) c.fillRect(x0, y - 22, W, 44); }
    for (let i = 0; i < LAB_W / LAB_GX; i++) { const x = labC(i, 0)[0]; if (x > x0 - 40 && x < x0 + W + 40) c.fillRect(x - 22, y0, 44, H); }
    // scattered flowers
    for (let gx = Math.floor(x0 / 90) * 90; gx < x0 + W + 90; gx += 90) for (let gy = Math.floor(y0 / 90) * 90; gy < y0 + H + 90; gy += 90) { const h = labHash(gx, gy); if (h < 0.22) flowers(gx + h * 400 % 70, gy + h * 900 % 70); }
    for (let i = 0; i < LAB_W / LAB_GX; i++) for (let j = 0; j < LAB_H / LAB_GY; j++) {
      const [cx, cy] = labC(i, j); if (cx < x0 - 320 || cx > x0 + W + 320 || cy < y0 - 320 || cy > y0 + H + 320) continue;
      c.fillStyle = '#bfc3cc'; c.beginPath(); c.arc(cx, cy, 170, 0, 7); c.fill(); c.strokeStyle = '#9a9eaa'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 170, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, 100, 0, 7); c.stroke();
      c.save(); c.translate(cx - 480, cy - 330); drawFountain(); c.restore();
      bench(cx + 190, cy - 12, 78); lamp(cx - 215, cy - 120); lamp(cx + 215, cy + 130);
      glow(cx, cy, 110, fountainColor(), 0.30 + 0.08 * Math.sin(tNow * 2));
    }
    shadowTxt('TESTING GROUNDS', labC(2, 2)[0], labC(2, 2)[1] - 215, 26, '#ffd23f');
    shadowTxt('Press 4 to leave   \u00B7   /spawn for enemies', labC(2, 2)[0], labC(2, 2)[1] - 185, 15, '#fff');
  }
};
function enterLab() {
  if (labBackup) return; if (drive) exitDrive(true); discover('lab');
  labBackup = JSON.parse(JSON.stringify(S));
  ITEMS.forEach(i => { S.owned[i.id] = true; if (i.kind === 'boost') S.on[i.id] = true; }); MART_EXTRA.forEach(i => { S.owned[i.id] = true; });
  EXCL.forEach(e => { S.owned['col_' + e[1]] = true; }); SLEEP.forEach(x => { S.owned[x[0]] = true; });
  S.owned.axe = S.owned.cleaner = S.owned.phone = true; WEAPONS.forEach(w => { S.owned['w_' + w[0]] = true; }); if (!S.weapon) S.weapon = 'sword';
  FURN.forEach(f => { if (!furnCount(f[0])) S.fl.push({ id: f[0], pos: null }); }); if (!S.plush && plushes().length) S.plush = plushes()[0][0];
  DYES.forEach(d => { S.dyes[d[0]] = 999999; }); S.dyes.rainbow = 999999; S.special = true; S.god = true; S.landmines = 999999;
  S.owned.backpack = true; S.tmBackup = 0; S.points = 1e15; monsters.length = 0;
  goto('lab', LAB_W / 2, LAB_H / 2 + 240); renderBoosts(); renderInv(); renderHud();
  toast('Testing Grounds! Infinite points, every item, invincible. Press 4 to leave, /spawn for enemies');
}
function leaveLab() {
  if (!labBackup) { goto('hub', 480, 500); return; }
  const b = labBackup; labBackup = null; Object.keys(S).forEach(k => delete S[k]); Object.assign(S, b); S.last = Date.now(); monsters.length = 0; booms.length = 0;
  goto('hub', 480, 500); save(); renderBoosts(); renderInv(); renderHud(); toast('Back in the Plaza. Your real game is just as you left it');
}

/* ---------------- Storage chests: 30 slots each ---------------- */
const chestEl = document.createElement('div');
chestEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(520px,95vw);max-height:92vh;overflow:auto;background:#1d1608f5;border:3px solid #e9b44c;border-radius:16px;padding:14px;color:#fff;font:600 14px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(chestEl);
let chestK = -1;
if (Array.isArray(S.pc) && S.pc.length) { S.pc.forEach(a => { if (Array.isArray(a)) S.fl.push({ id: a.length > 30 ? 'lchest' : 'chest', pos: null, st: a.slice(0, 60) }); }); } S.pc = []; // old pocket chests became house furniture
const chestOf = () => { const f = S.fl[chestK]; if (!f || (f.id !== 'chest' && f.id !== 'lchest')) return null; if (!Array.isArray(f.st)) f.st = []; const n = f.id === 'lchest' ? 60 : 30; while (f.st.length < n) f.st.push(null); return f.st; };
function chestRender() {
  const st = chestOf(); if (!st) { closeModal(); return; }
  const cell = (e, attr) => { const l = e && lootById(e.id); return `<button ${attr} title="${l ? l.name : 'Empty'}" style="width:48px;height:48px;border-radius:9px;border:2px solid ${l ? '#e9b44c' : '#5a4a2a'};background:#0e0c18;font-size:26px;cursor:pointer;color:#fff">${l ? l.icon : ''}</button>`; };
  chestEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1">' + (st.length > 30 ? '\uD83D\uDDC4\uFE0F Large Chest' : '\uD83E\uDDF0 Chest') + ' (' + st.filter(Boolean).length + '/' + st.length + ')</b><button data-cclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div>'
    + '<small style="opacity:.8">Click an item in the chest to take it. Click one in your backpack to store it.</small>'
    + '<div style="display:grid;grid-template-columns:repeat(6,48px);gap:6px;justify-content:center;margin:10px 0">' + st.map((e, i) => cell(e, 'data-cs="' + i + '"')).join('') + '</div>'
    + '<b>Your backpack</b><div style="display:grid;grid-template-columns:repeat(6,48px);gap:6px;justify-content:center;margin-top:6px">' + S.inv.slice(0, invSize()).map((e, i) => cell(e, 'data-ci="' + i + '"')).join('') + '</div>';
}
function chestOpen(k) { chestK = k; if (!chestOf()) return; chestRender(); chestEl.style.display = 'block'; modal = 'chest'; keys = {}; }
chestEl.addEventListener('click', e => {
  if (e.target.closest('[data-cclose]')) { closeModal(); return; }
  const st = chestOf(); if (!st) return; const a = e.target.closest('[data-ci]'), b = e.target.closest('[data-cs]');
  if (a) { const i = +a.dataset.ci, it = S.inv[i]; if (!it) return; const j = st.indexOf(null); if (j < 0) { toast('The chest is full'); return; } st[j] = it; S.inv[i] = null; }
  else if (b) { const j = +b.dataset.cs, it = st[j]; if (!it) return; const i = invFree(); if (i < 0) { toast('Your backpack is full'); return; } S.inv[i] = it; st[j] = null; }
  else return;
  save(); renderInv(); chestRender();
});

/* ---------------- Royal Purple: fly anywhere, no cutscene ---------------- */
const FLY_TO = [['Plaza', 'hub', 480, 470], ['Shop', 'shop'], ['Forest', 'forest', 480, 70], ['Beach', 'beach', 480, 70], ['Arcade', 'arcade', 45, 286], ['Stadium', 'stadium', 915, 286], ['Neighborhood', 'neighborhood', 480, 490], ['Park', 'park', 915, 260], ['Fiexa & parking', 'parking', 45, 260], ['East houses', 'neighborhood2', 45, 260], ['Far East houses', 'neighborhood3', 45, 260], ['Casino', 'casino', 480, 520]];
const flyEl = document.createElement('div');
flyEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(420px,94vw);background:#190f33f5;border:3px solid #8a3dff;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(flyEl);
function flyOpen() {
  if (scene === 'jail') { toast('You are in jail!'); return; }
  if (scene === 'house' || scene === 'house2' || scene === 'lab' || flight || P.dead) { toast('You cannot fly from here'); return; }
  flyEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:19px;flex:1">\uD83D\uDC9C Royal Purple: fly to...</b><button data-fclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' + FLY_TO.map((d, i) => '<button data-fly="' + i + '" style="padding:10px;border-radius:10px;border:2px solid #8a3dff;background:#2a1a55;color:#fff;font:700 14px sans-serif;cursor:pointer">' + d[0] + '</button>').join('') + '</div>';
  flyEl.style.display = 'block'; modal = 'fly'; keys = {};
}
flyEl.addEventListener('click', e => {
  if (e.target.closest('[data-fclose]')) { closeModal(); return; }
  const b = e.target.closest('[data-fly]'); if (!b) return; const d = FLY_TO[+b.dataset.fly]; closeModal();
  if (d[1] === 'shop') { openModal('buy', true); return; }
  flightBypass = true; goto(d[1], d[2], d[3]); flightBypass = false; portalCd = 1; toast('Whoosh! You flew to ' + d[0]);
});

/* ---------------- Sharing money: a friend gives you their money code (up to 5 digits), you send points to it ---------------- */
const myMoneyCode = () => { if (!/^\d{1,5}$/.test(S.moneyCode || '')) { S.moneyCode = String(1000 + Math.floor(Math.random() * 99000)); save(); } return S.moneyCode; };
let giveMine = null, reqMine = null, reqPend = []; const live7 = new Set();
function requestMoney(code, amt) {
  code = String(code || '').trim(); amt = Math.floor(+amt);
  if (!/^\d{1,5}$/.test(code)) { toast('A money code is 1 to 5 numbers'); return; }
  if (!(amt >= 1)) { toast('Type how many points you want'); return; }
  if (code === myMoneyCode()) { toast('That is your own code!'); return; }
  const n = Math.floor(Math.random() * 900000) + 1; reqMine = { code, amt, n, until: Date.now() + 25000 };
  knOut.push({ to: code, n, st: 7, amt, until: Date.now() + 25000 }); if (knOut.length > 3) knOut.shift(); sendNow();
  toast('Asked code ' + code + ' for ' + amt.toLocaleString() + ' points. Waiting for an answer...');
}
const reqEl = document.createElement('div');
reqEl.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:47;width:min(420px,92vw);background:#0f2a1ef5;border:3px solid #2ecc71;border-radius:16px;padding:14px;color:#fff;font:700 16px sans-serif;text-align:center;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(reqEl);
function reqShow() {
  if (!reqPend.length) { reqEl.style.display = 'none'; return; }
  const r = reqPend[0]; reqEl.style.display = 'block';
  reqEl.innerHTML = '\uD83D\uDCB0 <b>' + (r.name || 'Someone') + '</b> wants <b>' + r.amt.toLocaleString() + '</b> points from you.<br><small style="font-weight:600;opacity:.85">You have ' + Math.floor(S.points).toLocaleString() + '. If you accept, the points come out of your account.</small><div style="margin-top:10px"><button data-rq="1" style="padding:9px 20px;margin:0 6px;border:0;border-radius:10px;background:#2ecc71;color:#022;font:800 15px sans-serif;cursor:pointer">Accept</button><button data-rq="0" style="padding:9px 20px;margin:0 6px;border:0;border-radius:10px;background:#e63946;color:#fff;font:800 15px sans-serif;cursor:pointer">Decline</button></div>';
}
reqEl.addEventListener('click', e => {
  const b = e.target.closest('[data-rq]'); if (!b || !reqPend.length) return; const r = reqPend.shift();
  if (b.dataset.rq === '1') {
    if (S.tmBackup != null) { toast('Turn off test mode first. Infinite points cannot be sent'); reqPend.unshift(r); return; }
    if (r.amt > S.points) { toast('You do not have enough points'); knOut.push({ to: r.from, n: r.n, st: 8, until: Date.now() + 8000 }); }
    else { const n = Math.floor(Math.random() * 900000) + 1; giveMine = { code: r.name || 'them', amt: r.amt, n, until: Date.now() + 8000 }; knOut.push({ to: r.from, n, st: 5, amt: r.amt, until: Date.now() + 8000 }); toast('Sending ' + r.amt.toLocaleString() + ' points to ' + (r.name || 'them') + '...'); }
  } else knOut.push({ to: r.from, n: r.n, st: 8, until: Date.now() + 8000 });
  if (knOut.length > 3) knOut.shift(); sendNow(); reqShow();
});
function moneyUi() { const e = $('#moneyCode'); if (e) e.textContent = myMoneyCode(); }
function sendMoney(code, amt) {
  code = String(code || '').trim(); amt = Math.floor(+amt);
  if (!/^\d{1,5}$/.test(code)) { toast('A money code is 1 to 5 numbers'); return; }
  if (S.tmBackup != null) { toast('Turn off test mode first. Infinite points cannot be sent'); return; }
  if (!(amt >= 1)) { toast('Type how many points to send'); return; }
  if (amt > S.points) { toast('You only have ' + Math.floor(S.points).toLocaleString() + ' points'); return; }
  if (code === myMoneyCode()) { toast('That is your own code!'); return; }
  const n = Math.floor(Math.random() * 900000) + 1; giveMine = { code, amt, n, until: Date.now() + 8000 };
  knOut.push({ to: code, n, st: 5, amt, until: Date.now() + 8000 }); if (knOut.length > 3) knOut.shift(); sendNow();
  toast('Sending ' + amt.toLocaleString() + ' points to code ' + code + '...');
}
$('#reqGo').addEventListener('click', () => { requestMoney($('#reqTo').value, $('#reqAmt').value); });
$('#moneyGo').addEventListener('click', () => { sendMoney($('#moneyTo').value, $('#moneyAmt').value); });

/* ---------------- Phone: shop online, or scroll FickFok (a made-up video app) ---------------- */
const phoneEl = document.createElement('div');
phoneEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;width:min(300px,92vw);background:#0b0b12;border:4px solid #444;border-radius:28px;padding:14px;color:#fff;font:600 14px sans-serif;display:none;box-shadow:0 8px 30px #000b;text-align:center';
document.body.appendChild(phoneEl);
let tikTimer = 0, tikN = 0, tikSecs = 0, totiTimer = 0, totiStyle = 'All';
const TIK_VIDS = [['\uD83D\uDC31', 'cat does a flip', '#ff7aa8'], ['\uD83D\uDC36', 'puppy vs. vacuum', '#ffb347'], ['\uD83E\uDD84', 'unicorn dance', '#b57bff'], ['\uD83C\uDF55', 'giant pizza slice', '#ffd24a'], ['\uD83E\uDD16', 'robot learns to dance', '#5fd0ff'], ['\uD83E\uDD86', 'duck in a tiny hat', '#7ee08a'], ['\uD83D\uDE80', 'rocket in the backyard', '#ff6a6a'], ['\uD83E\uDDC1', 'cupcake art', '#ff9ad5'], ['\uD83D\uDC38', 'frog sings the blues', '#8be04a'], ['\uD83C\uDFAE', 'speedrun fails', '#7a8bff']];
const TIK_NAMES = ['@zoomy_blob', '@cat_lord', '@pizza_pal', '@dance_duck', '@fizzy_fan', '@tiny_hat'];
function phoneOpen() { modal = 'phone'; keys = {}; phoneHome(); phoneEl.style.display = 'block'; }
function phoneHome() {
  clearInterval(tikTimer); clearInterval(totiTimer); phoneEl.dataset.v = 'home';
  phoneEl.innerHTML = '<div style="font-size:22px;margin-bottom:10px">\uD83D\uDCF1 Phone</div>'
    + '<button data-ph="shop" style="display:block;width:100%;padding:12px;margin:8px 0;border-radius:14px;border:0;font:700 16px sans-serif;cursor:pointer;background:#ffd24a">\uD83D\uDECD\uFE0F Shop online</button>'
    + '<button data-ph="tok" style="display:block;width:100%;padding:12px;margin:8px 0;border-radius:14px;border:0;font:700 16px sans-serif;cursor:pointer;background:linear-gradient(90deg,#25f4ee,#fe2c55)">\uD83C\uDFB5 FickFok</button>'
    + '<button data-ph="toti" style="display:block;width:100%;padding:12px;margin:8px 0;border-radius:14px;border:0;font:700 16px sans-serif;cursor:pointer;background:linear-gradient(90deg,#7a5cff,#2ecc71)">\uD83C\uDFA7 Totitiy</button>'
    + '<button data-ph="tapple" style="display:block;width:100%;padding:12px;margin:8px 0;border-radius:14px;border:0;font:700 16px sans-serif;cursor:pointer;background:linear-gradient(90deg,#ff5f6d,#ffc371)">\uD83C\uDF4E Tapple Fusic</button>'
    + '<button data-ph="close" style="padding:8px 16px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer;margin-top:6px">Close</button>';
}
function tikCard() {
  const v = TIK_VIDS[tikN % TIK_VIDS.length], who = TIK_NAMES[(tikN * 7 + 3) % TIK_NAMES.length], likes = 100 + ((tikN * 977) % 9000);
  phoneEl.innerHTML = '<div style="display:flex;align-items:center"><b style="flex:1;text-align:left;font-size:17px">\uD83C\uDFB5 FickFok</b><button data-ph="back" style="padding:5px 10px;border-radius:9px;border:0;font:700 13px sans-serif;cursor:pointer">Back</button></div>'
    + '<div data-ph="next" style="margin:10px 0;height:230px;border-radius:18px;background:' + v[2] + ';display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:ns-resize;user-select:none"><div style="font-size:90px;animation:none">' + v[0] + '</div><div style="margin-top:8px;color:#111;font-weight:800">' + v[1] + '</div><div style="color:#222;font-size:12px;margin-top:4px">' + who + ' \u00B7 \u2764\uFE0F ' + likes + '</div></div>'
    + '<button data-ph="next" style="width:100%;padding:10px;border-radius:12px;border:0;font:700 15px sans-serif;cursor:pointer;background:#fe2c55;color:#fff">\u2B06 Scroll to the next video</button>'
    + '<div id="tikStat" style="margin-top:8px;font-size:13px"></div><small style="opacity:.6">All videos are made up. Scroll with the mouse wheel or the button.</small>';
  tikStat();
}
function tikStat() { const el = phoneEl.querySelector('#tikStat'); if (el) el.innerHTML = '\uD83E\uDD2A <b style="color:#ffd24a">Stimulated!</b> +30 points/sec on top of your buffs (now +' + rate().toFixed(0) + '/sec)'; }
function tikStart() { phoneEl.dataset.v = 'tok'; tikN = Math.floor(Math.random() * 50); tikUntil = Date.now() + 30000; tikCard(); clearInterval(tikTimer); tikTimer = setInterval(() => { tikUntil = Date.now() + 30000; tikStat(); }, 500); }

function totiNow() { const el = phoneEl.querySelector('#totiNow'); if (!el) return; const t = MUSIC.tune; el.innerHTML = (MUSIC.on ? '\u25B6 ' : '\u23F8 ') + '<b>' + t.title + '</b><br><small>' + t.artist + ' \u00B7 ' + t.style + '</small>'; const pb = phoneEl.querySelector('[data-ph="tpp"]'); if (pb) pb.textContent = MUSIC.on ? '\u23F8' : '\u25B6'; phoneEl.querySelectorAll('[data-tsel]').forEach(b => { b.style.background = +b.dataset.tsel === MUSIC.idx ? '#2b6b45' : '#1a1830'; }); }
let totiKind = 'toti';
function totiOpen(kind) {
  if (kind) { totiKind = kind; totiStyle = 'All'; } const bad = totiKind === 'tapple', LIST = MUSIC.list.map((t, i) => [t, i]).filter(x => !!x[0].bad === bad);
  phoneEl.dataset.v = 'toti'; clearInterval(tikTimer);
  const styles = ['All'].concat([...new Set(LIST.map(x => x[0].style))]);
  phoneEl.innerHTML = '<div style="display:flex;align-items:center"><b style="flex:1;text-align:left;font-size:17px">' + (bad ? '\uD83C\uDF4E Tapple Fusic' : '\uD83C\uDFA7 Totitiy') + '</b><button data-ph="back" style="padding:5px 10px;border-radius:9px;border:0;font:700 13px sans-serif;cursor:pointer">Back</button></div>'
    + '<div id="totiNow" style="margin:8px 0;min-height:38px"></div>'
    + '<div style="display:flex;gap:6px;justify-content:center;margin-bottom:6px"><button data-ph="tprev" style="padding:6px 12px;border-radius:9px;border:0;font:700 16px sans-serif;cursor:pointer">\u23EE</button><button data-ph="tpp" style="padding:6px 16px;border-radius:9px;border:0;font:700 16px sans-serif;cursor:pointer;background:#2ecc71"></button><button data-ph="tnext" style="padding:6px 12px;border-radius:9px;border:0;font:700 16px sans-serif;cursor:pointer">\u23ED</button><button data-ph="tshuf" style="padding:6px 12px;border-radius:9px;border:0;font:700 16px sans-serif;cursor:pointer">\uD83D\uDD00</button></div>'
    + '<select data-ph="tstyle" style="width:100%;padding:5px;border-radius:8px;margin-bottom:6px">' + styles.map(x => '<option' + (x === totiStyle ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>'
    + '<div style="max-height:190px;overflow:auto;text-align:left">' + LIST.map(([t, i], n) => (totiStyle === 'All' || t.style === totiStyle) ? '<button data-tsel="' + i + '" style="display:block;width:100%;text-align:left;padding:5px 8px;margin:2px 0;border-radius:8px;border:0;background:#1a1830;color:#fff;font:600 12px sans-serif;cursor:pointer">' + (n + 1) + '. ' + t.title + '<br><small style="opacity:.7">' + t.artist + ' \u00B7 ' + t.style + '</small></button>' : '').join('') + '</div>'
    + '<small style="opacity:.6">' + LIST.length + (bad ? ' songs. Warning: they are very bad on purpose.' : ' made-up songs.') + ' The music keeps playing when you close the phone.</small>';
  totiNow(); clearInterval(totiTimer); totiTimer = setInterval(totiNow, 400);
}
function totiStep(d) { const bad = totiKind === 'tapple', n = MUSIC.list.length; let i = MUSIC.idx; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!!MUSIC.list[i].bad === bad) return i; } return MUSIC.idx; }
function totiPlay(i) { totiUsed = true; if (i == null) { MUSIC.toggle(); } else MUSIC.select(i); totiNow(); }
phoneEl.addEventListener('click', e => {
  const t = e.target.closest('[data-tsel]'); if (t) { totiPlay(+t.dataset.tsel); return; } const b = e.target.closest('[data-ph]'); if (!b || b.tagName === 'SELECT') return; const a = b.dataset.ph;
  if (a === 'close') closeModal(); else if (a === 'shop') { closeModal(); openModal('buy', true); } else if (a === 'tok') tikStart(); else if (a === 'toti') totiOpen('toti'); else if (a === 'tapple') totiOpen('tapple');
  else if (a === 'tpp') totiPlay(); else if (a === 'tnext') totiPlay(totiStep(1)); else if (a === 'tprev') totiPlay(totiStep(-1)); else if (a === 'tshuf') { const L = MUSIC.list.map((t, i) => i).filter(i => !!MUSIC.list[i].bad === (totiKind === 'tapple')); totiPlay(L[Math.floor(Math.random() * L.length)]); }
  else if (a === 'back') phoneHome(); else if (a === 'next') { tikN++; tikCard(); tikUntil = Date.now() + 30000; }
});
phoneEl.addEventListener('change', e => { const b = e.target.closest('[data-ph="tstyle"]'); if (b) { totiStyle = b.value; totiOpen(); } });
phoneEl.addEventListener('wheel', e => { if (phoneEl.dataset.v === 'tok') { e.preventDefault(); tikN += e.deltaY < 0 ? -1 : 1; tikCard(); tikUntil = Date.now() + 30000; } }, { passive: false });

/* ---------------- Scroll buttons (and the Up/Down arrow keys) for any open menu ---------------- */
const scrollBtns = document.createElement('div');
scrollBtns.style.cssText = 'position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:80;display:none;flex-direction:column;gap:10px';
scrollBtns.innerHTML = ['up|\u25B2', 'down|\u25BC'].map(x => { const [d, g] = x.split('|'); return '<button data-sc="' + d + '" style="width:54px;height:54px;border-radius:14px;border:3px solid #fff;background:#4338ca;color:#fff;font:800 24px sans-serif;cursor:pointer;box-shadow:0 4px 12px #000a">' + g + '</button>'; }).join('');
document.body.appendChild(scrollBtns);
function scrollTarget() {
  const cands = [tvEl, chestEl, invEl, flyEl, phoneEl, $('#modal.open .box')];
  const vis = cands.filter(e => e && e.getClientRects().length);
  return vis.find(e => e.getClientRects().length && e.scrollHeight > e.clientHeight + 4) || null;
}
function doScroll(dir) { const t = scrollTarget(); if (t) t.scrollTop += dir * 140; }
setInterval(() => { scrollBtns.style.display = scrollTarget() ? 'flex' : 'none'; }, 300);
scrollBtns.addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) doScroll(b.dataset.sc === 'up' ? -1 : 1); });
window.addEventListener('keydown', e => { if ((e.code === 'ArrowUp' || e.code === 'ArrowDown') && modal && !game && scrollTarget()) { e.preventDefault(); doScroll(e.code === 'ArrowUp' ? -1 : 1); } }, true);

/* ---------------- Super vision: look at ANY place (the ` key, or the Look button) ---------------- */
const SV_LIST = [['Plaza', 'hub'], ['Shop entrance', 'hub', 'Shop'], ['Forest', 'forest'], ['Beach', 'beach'], ['Arcade', 'arcade'], ['Stadium', 'stadium'], ['Neighborhood', 'neighborhood'], ['East houses', 'neighborhood2'], ['Far East houses', 'neighborhood3'], ['Park', 'park'], ['Fiexa & parking', 'parking'], ['Casino', 'casino']];
const svEl = document.createElement('div');
svEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(380px,94vw);max-height:86vh;overflow:auto;background:#06223af5;border:3px solid #00b3ff;border-radius:16px;padding:14px;color:#fff;font:600 15px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(svEl);
let svIdx = -1;
function svCycle() { svIdx = peek && peek.idx != null ? peek.idx + 1 : 0; if (svIdx >= SV_LIST.length) { closePeek(); svIdx = -1; return; } const x = SV_LIST[svIdx]; openPeek('KeyR', x[1], x[2] || x[0]); peek.idx = svIdx; }
function svOpen() {
  svEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:19px;flex:1">\u25C9 Super Vision: look where?</b><button data-svx="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div>'
    + SV_LIST.map((x, i) => '<button data-sv="' + i + '" style="display:block;width:100%;margin:6px 0;padding:10px;border-radius:10px;border:0;background:#00b3ff;color:#022;font:800 15px sans-serif;cursor:pointer">' + x[0] + '</button>').join('');
  svEl.style.display = 'block'; modal = 'sv'; keys = {};
}
svEl.addEventListener('click', e => {
  if (e.target.closest('[data-svx]')) { closeModal(); return; }
  const b = e.target.closest('[data-sv]'); if (!b) return; const x = SV_LIST[+b.dataset.sv]; closeModal(); openPeek('Backquote', x[1], x[2] || x[0]);
});
const svBtn = document.createElement('button');
svBtn.textContent = '\uD83D\uDC41 Look'; svBtn.title = 'Super vision: look at any place (`)';
svBtn.style.cssText = 'position:fixed;left:12px;top:64px;z-index:30;padding:8px 12px;border-radius:12px;border:2px solid #00b3ff;background:#06223aee;color:#7fd6ff;font:800 14px sans-serif;cursor:pointer;display:none';
svBtn.addEventListener('click', () => { if (!game && !modal && !mapOpen && !paused && superVision()) svOpen(); });
document.body.appendChild(svBtn);
setInterval(() => { svBtn.style.display = superVision() && !game && !modal && !mapOpen && !peek ? 'block' : 'none'; }, 300);

/* ---------------- Full inventory window (Space or Tab once you own the Backpack) ---------------- */
const invEl = document.createElement('div');
invEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(420px,94vw);background:#161129f5;border:3px solid #7a5cff;border-radius:16px;padding:14px;color:#fff;font:600 14px sans-serif;display:none;box-shadow:0 8px 30px #000a';
document.body.appendChild(invEl);
function gadgetActive(id) {
  switch (id) {
    case 'idad': return !!idad && !idad.ps && !idad.pong; case 'ps': return !!idad && !!idad.ps; case 'pong': return !!idad && !!idad.pong;
    case 'fan': return fanOn; case 'flashlight': return flashOn; case 'bubbles': return bubOn; case 'hover': return hoverOn; case 'drone': return droneOn;
    case 'massage': return Date.now() < gCd.massage; case 'speaker': return MUSIC.on; case 'solar': return !isNight; default: return false;
  }
}
function invRender() {
  const n = invSize(), cell = (e, i) => { const l = e && lootById(e.id), act = !!(l && l.gadget && gadgetActive(l.id)); return `<button data-iv="${i}" title="${l ? l.name + (l.gadget ? (act ? ' - currently using' : ' - not in use') : '') : 'Empty'}" style="width:62px;height:62px;border-radius:10px;border:2px solid ${act ? '#2ecc71' : l ? '#7a5cff' : '#3a3560'};box-shadow:${act ? '0 0 10px #2ecc71aa' : 'none'};background:#0e0c18;font-size:30px;cursor:pointer;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1">${l ? l.icon + '<span style="font-size:9px;margin-top:2px;' + (act ? 'color:#2ecc71;font-weight:800' : 'opacity:.85') + '">' + (act ? 'USING' : l.name.slice(0, 12)) + '</span>' : ''}</button>`; };
  invEl.innerHTML = '<div style="display:flex;align-items:center"><b style="font-size:20px;flex:1">\uD83C\uDF92 ' + (S.owned.backpack ? 'Backpack' : 'Inventory') + ' (' + S.inv.slice(0, n).filter(Boolean).length + '/' + n + ')</b><button data-iclose="1" style="padding:6px 12px;border-radius:10px;border:0;font:700 14px sans-serif;cursor:pointer">Close</button></div>'
    + '<small style="opacity:.8">Click an item, or point at it and press T, to use it (gadgets turn on and off, finds cash in).' + (S.owned.backpack ? ' Swing your weapon with C or a mouse click.' : ' Buy a Backpack in the shop (Items tab) for 10 slots!') + '</small>'
    + '<div style="display:grid;grid-template-columns:repeat(5,62px);gap:8px;justify-content:center;margin-top:10px">' + S.inv.slice(0, n).map(cell).join('') + '</div>' + '<div id="invStat" style="text-align:center;margin-top:10px;min-height:20px;font-weight:700"></div>';
  invStat();
}
let invHover = -1;
function invStat() { const el = invEl.querySelector('#invStat'); if (!el) return; const e = invHover >= 0 && S.inv[invHover], l = e && lootById(e.id); if (!l) { el.textContent = ''; return; } if (!l.gadget) { el.textContent = l.name + ' (click to cash in for ' + l.value * e.n + ' points)'; return; } const a = gadgetActive(l.id); el.innerHTML = l.name + ': <span style="color:' + (a ? '#2ecc71' : '#aaa') + '">' + (a ? 'currently using' : 'not in use') + '</span>'; }
invEl.addEventListener('mouseover', e => { const b = e.target.closest('[data-iv]'); invHover = b ? +b.dataset.iv : -1; invStat(); });
invEl.addEventListener('mouseleave', () => { invHover = -1; });
function invOpen() { window.__invOpen = true; invRender(); invEl.style.display = 'block'; modal = 'invwin'; keys = {}; }
invEl.addEventListener('click', e => {
  if (e.target.closest('[data-iclose]')) { closeModal(); return; }
  const b = e.target.closest('[data-iv]'); if (!b) return; useSlot(+b.dataset.iv); invRender();
});

let flashOn = false, bubOn = false, hoverOn = false, droneOn = false;
const BASE_SOLIDS = {};
['arcade', 'stadium'].forEach(n => { // houses can also stand in the Arcade and the Stadium: they block the way and get drawn
  BASE_SOLIDS[n] = SC[n].solids.slice(); const d0 = SC[n].draw;
  Object.defineProperty(SC[n], 'solids', { get() { return BASE_SOLIDS[n].concat(allHouses(n).map(x => houseRect(x.h))); } });
  SC[n].draw = function () { d0.call(this); allHouses(n).forEach(x => { drawHouseExt(x.h); if (!x.own) shadowTxt(x.name + "'s house", x.h.x, x.h.y - 80, 13, '#fff'); }); };
});
const STADIUM_BASES = [[480, 150], [720, 340], [240, 340], [480, 340]]; // the white bases and home plate
function snapLot(sc, h) { if (!isNH(sc)) return; let b = null, bd = 1e9; NH_LOTS.forEach(l => { if (l.a !== sc || l.npc != null) return; const d = Math.hypot(P.x - l.x, P.y - (l.y + 81)); if (d < bd) { bd = d; b = l; } }); if (b && bd < 300) { h.x = b.x; h.y = b.y; } }
function houseBlocked(sc, h) {
  if (isNH(sc)) return NH_LOTS.some(l => l.a === sc && l.npc == null && l.x === h.x && l.y === h.y) ? null : 'Houses can only go on the empty lots with a FOR SALE sign'; // the Arcade and the Stadium have things in the way: machines, exits, the bases
  if (sc !== 'arcade' && sc !== 'stadium') return null;
  const r = houseRect(h);
  if (sc === 'stadium' && STADIUM_BASES.some(b => hit2(r, [b[0] - 34, b[1] - 34, 68, 68]))) return 'You cannot put a house on a base';
  if (BASE_SOLIDS[sc].some(q => hit2(r, q))) return 'Something is in the way here (a game machine)';
  if ((SC[sc].portals || []).some(p => hit2(r, [p.x - 20, p.y - 40, p.w + 40, p.h + 40]))) return 'That would block the exit';
  if ((SC[sc].inter || []).some(i => typeof i.x === 'number' && hit2(r, [i.x - 40, i.y - 40, 80, 80]))) return 'That would cover a place you press Q to play';
  return null;
}
const MAP = {
  hub: { sx: 480, sy: 470, name: 'Central Plaza', x: 480, y: 290, col: '#bfc3cc', note: 'Shop to the north' },
  arcade: { sx: 480, sy: 520, name: 'Arcade Hub', x: 790, y: 290, col: '#8e7cc3', note: 'Bubble, Mars, Streamer Rage' },
  stadium: { sx: 480, sy: 520, name: 'Sports Stadium', x: 170, y: 290, col: '#5fae5f', note: 'Baseball Challenge' },
  forest: { sx: 480, sy: 70, name: 'Whispering Forest', x: 300, y: 480, col: '#2f6b3a', note: 'Mushrooms to pick' },
  beach: { sx: 480, sy: 70, name: 'Sunny Shores', x: 660, y: 480, col: '#f3d9a0', note: 'Shells to collect' },
  neighborhood: { sx: 480, sy: 490, name: 'The Neighborhood', x: 170, y: 130, col: '#8fd18a', note: 'Houses, neighbors, Mexicamart' },
  lab: { sx: 2500, sy: 2240, name: 'Testing Grounds', x: 790, y: 130, col: '#7fb2ff', note: 'Everything unlocked, infinite points' },
};
const mapKey = sc => MAP[sc] ? sc : /^neighborhood|^park$|^parking$|^casino$/.test(sc) ? 'neighborhood' : 'hub';
function drawMap() {
  rect(0, 0, W, H, '#000b'); rr(40, 30, 880, 540, 18, '#e9d9ae', '#6b4a22');
  txt('WORLD MAP', 480, 62, 28, '#5a3a14');
  const seenN = mapAreas().filter(k => S.seen[k]).length; txt('Explored ' + seenN + ' / ' + mapAreas().length + (S.mapBonus ? '  \u2714 +500 bonus earned' : '  (explore everything for +500 points!)'), 480, 90, 15, '#7a5a2a');
  const hub = MAP.hub; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const key in MAP) { if (key === 'hub') continue; const n = MAP[key]; ctx.strokeStyle = S.seen[key] ? '#b58a4a' : '#b58a4a66'; ctx.setLineDash(S.seen[key] ? [] : [4, 14]); ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(n.x, n.y); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.strokeStyle = '#b58a4a'; ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(hub.x, 170); ctx.stroke();
  rr(450, 130, 60, 40, 6, '#e8c27a', '#6b4a22'); txt('SHOP', 480, 150, 13, '#5a3a14');
  for (const key in MAP) {
    const n = MAP[key], on = S.seen[key];
    ctx.fillStyle = on ? n.col : '#b9a77a'; ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(n.x, n.y, 46, 0, 7); ctx.fill(); ctx.stroke();
    if (on) { txt(n.name, n.x, n.y + 70, 15, '#3a2408'); txt(n.note, n.x, n.y + 88, 11, '#7a5a2a'); } else { txt('?', n.x, n.y, 40, '#7a5a2a'); txt('Unexplored', n.x, n.y + 70, 14, '#7a5a2a'); }
  }
  const c = MAP[mapKey(scene)]; const bob = Math.sin(tNow * 4) * 4;
  drawBlob(ctx, c.x, c.y - 4 + bob, 20, Object.assign(meLook(), { t: tNow, look: 1 }));
  txt('You are here', c.x, c.y - 52, 13, '#a02020');
  txt('AFK points: ' + fmtPts(S.points) + '  (+' + rate().toFixed(0) + '/sec)', 480, 520, 18, '#3a2408'); txt((purpleOn() || tpAllowed()) ? 'Click an explored area to travel there' : 'Wear Royal Purple or Neon Pink to travel from the map', 480, 497, 13, '#7a5a2a'); txt('Z, F, Q or Esc to close', 480, 550, 13, '#7a5a2a');
}
function drawArrows(sc) {
  for (const a of sc.arrows || []) {
    const text = a.label(); ctx.font = 'bold 14px sans-serif'; const w = ctx.measureText(text).width + 24;
    a.rect = [a.x - w / 2, a.y - 14, w, 28];
    const hov = m.x > a.rect[0] && m.x < a.rect[0] + w && m.y > a.rect[1] && m.y < a.rect[1] + 28;
    rr(a.rect[0], a.rect[1], w, 28, 14, hov ? '#ffd23f' : '#000b', hov ? '#fff' : '#ffd23f');
    txt(text, a.x, a.y, 14, hov ? '#222' : '#fff');
  }
}
function arrowAt() {
  for (const a of SC[scene].arrows || []) if (a.rect && m.x > a.rect[0] && m.x < a.rect[0] + a.rect[2] && m.y > a.rect[1] && m.y < a.rect[1] + a.rect[3]) return a;
  return null;
}
function drawSleeper() {
  const c = ctx, x = P.x, y = P.y, pl = SLEEP.find(z => z[0] === S.plush);
  c.fillStyle = '#0004'; c.beginPath(); c.ellipse(x, y + 20, 46, 12, 0, 0, 7); c.fill();
  c.fillStyle = '#3a5ba8'; c.strokeStyle = '#1d2f63'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 40, y - 4, 80, 30, 14); c.fill(); c.stroke();
  c.strokeStyle = '#8fb0ff'; c.beginPath(); c.moveTo(x - 20, y + 2); c.lineTo(x + 36, y + 2); c.stroke();
  drawBlob(ctx, x - 18, y - 4, P.r * 0.95, Object.assign(meLook(), { t: P.t, moving: false, look: 1 }));
  c.fillStyle = '#3a5ba8'; c.beginPath(); c.roundRect(x - 12, y + 4, 52, 22, 10); c.fill(); c.strokeStyle = '#1d2f63'; c.stroke();
  if (pl) { c.font = '26px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(pl[2], x + 30, y + 6); }
  c.fillStyle = '#fff'; c.font = 'bold ' + (14 + Math.round(Math.sin(P.t * 2) * 2)) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('Z', x + 6, y - 36 - (P.t * 14 % 14)); c.font = 'bold 11px sans-serif'; c.fillText('z', x + 22, y - 28 - (P.t * 10 % 10));
}
function drawWorld() {
  const sc = SC[scene]; if (sc.ww) { camX = clamp(P.x - W / 2, 0, sc.ww - W); camY = clamp(P.y - H / 2, 0, sc.wh - H); ctx.save(); ctx.translate(-camX, -camY); } sc.draw();
  const ents = [{ y: P.y, f: () => { if (P.dead) { ctx.save(); ctx.translate(P.x, P.y + 14); ctx.rotate(Math.PI / 2); drawBlob(ctx, 0, 0, P.r, Object.assign(meLook(), { t: 0, moving: false, look: 0, closed: true })); ctx.restore(); } else if (P.sleep) drawSleeper(); else drawBlob(ctx, P.x, P.y, P.r, Object.assign(meLook(), { t: P.t, moving: P.moving, look: P.look })); if (S.name) shadowTxt(S.name, P.x, P.y - 42, 13, '#fff'); drawBubble(me.text, P.x, P.y - (S.name ? 66 : 48), me.t); } }];
  planted.forEach(pl => { if (pl.s === scene) ents.push({ y: pl.y - 30, f: () => { const c = ctx; c.save(); c.translate(pl.x, pl.y); c.fillStyle = '#3a4a3a'; c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 10, 6, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = Math.sin(pl.t * 3) > 0 ? '#30ff60' : '#146628'; c.beginPath(); c.arc(0, -2, 2.5, 0, 7); c.fill(); c.restore(); } }); });
  mines.forEach(mi => { if (mi.s === scene) ents.push({ y: mi.y - 30, f: () => drawMine(mi) }); });
  booms.forEach(b => { if (b.s === scene) ents.push({ y: b.y + 40, f: () => drawBoom(b) }); });
  if (isNH(scene)) NPCS.filter(n => npcArea(n) === scene).forEach(n => ents.push({ y: n.y, f: () => drawNpc(n) }));
  (CARS[scene] || []).forEach(q => ents.push({ y: q.y + 10, f: () => { drawCar(q.x, q.y, q.look, q.col, true); } }));
  if (drive) ents.push({ y: P.y + 2, f: () => drawCar(P.x, P.y + 4, P.look || 1, drive.col, false) });
  if (blazeOn() && !P.dead) ents.push({ y: P.y - 2, f: () => { const c = ctx; c.save(); c.globalAlpha = 0.28 + 0.1 * Math.sin(tNow * 8); c.strokeStyle = '#ff6a00'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -tNow * 40; c.beginPath(); c.arc(P.x, P.y + 6, 120, 0, 7); c.stroke(); c.restore(); if (P.moving) shadowTxt('\uD83D\uDD25', P.x - (P.look || 1) * 22, P.y + 8 + Math.sin(tNow * 14) * 3, 18, '#fff'); } });
  if (hoverOn && S.owned.hover) ents.push({ y: P.y - 1, f: () => { const c = ctx; c.save(); c.fillStyle = '#00e5ff66'; c.beginPath(); c.ellipse(P.x, P.y + 24, 30 + Math.sin(tNow * 6) * 2, 9, 0, 0, 7); c.fill(); c.fillStyle = '#2b2f4a'; c.strokeStyle = '#00e5ff'; c.lineWidth = 2; c.beginPath(); c.roundRect(P.x - 26, P.y + 14, 52, 8, 4); c.fill(); c.stroke(); c.restore(); } });
  if (droneOn && S.owned.drone) ents.push({ y: P.y - 60, f: () => { const c = ctx, dx = P.x + 40 + Math.sin(tNow * 1.7) * 10, dy = P.y - 62 + Math.sin(tNow * 3) * 5; c.save(); c.fillStyle = '#333'; c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.roundRect(dx - 10, dy - 4, 20, 9, 4); c.fill(); c.stroke(); c.strokeStyle = '#aaa'; c.lineWidth = 3; const r = Math.sin(tNow * 40) * 9; c.beginPath(); c.moveTo(dx - 18 + r * 0.3, dy - 7); c.lineTo(dx - 4 - r * 0.3, dy - 7); c.moveTo(dx + 4 + r * 0.3, dy - 7); c.lineTo(dx + 18 - r * 0.3, dy - 7); c.stroke(); c.fillStyle = '#e63946'; c.fillRect(dx - 2, dy + 5, 4, 3); c.restore(); } });
  if (bubOn && S.owned.bubbles) ents.push({ y: P.y + 3, f: () => { const c = ctx; c.save(); c.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const ph = (tNow * 0.5 + i / 7) % 1, bx = P.x + Math.sin(i * 2.4 + tNow) * 32, by = P.y + 6 - ph * 70, r = 4 + (i % 3) * 3; c.globalAlpha = 1 - ph; c.strokeStyle = '#bff'; c.fillStyle = '#ffffff33'; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.stroke(); } c.restore(); } });
  if (fanOn) ents.push({ y: P.y + 2, f: () => shadowTxt('\uD83C\uDF00', P.x + 26, P.y - 40 + Math.sin(tNow * 8) * 2, 16, '#fff') });
  if (idad) ents.push({ y: P.y + 2, f: () => shadowTxt(idad.pong ? '\uD83E\uDD64 cup pong' : idad.ps ? '\uD83C\uDFAE +4/sec' : idad.run ? '\uD83D\uDCF1 uncontrollable!' : '\uD83D\uDCF1 +10/sec', P.x, P.y - 48, 13, '#9fe') });
  animals.forEach(a => { if (a.s === scene) ents.push({ y: a.y, f: () => drawAnimal(a) }); });
  if (scene !== 'jail' && scene !== 'lab') S.pets.forEach(p => { if (p.x != null) ents.push({ y: p.y, f: () => drawPet(p) }); });
  if (scene !== 'jail' && scene !== 'lab') S.kids.forEach(k => { if (k.x != null) ents.push({ y: k.y, f: () => drawKid(k, k.name) }); });
  if (wildKid && wildKid.scene === scene) ents.push({ y: wildKid.y, f: () => { drawKid({ x: wildKid.x, y: wildKid.y, col: wildKid.col, t: wildKid.t, look: 1 }, 'Lost kid'); if (Math.floor(wildKid.t * 2) % 2) shadowTxt('?', wildKid.x + 20, wildKid.y - 36, 16, '#fff'); } });
  monsters.forEach(mo => { if (mo.s === scene) ents.push({ y: mo.y, f: () => { drawMonster(mo); if (mo.burn > 0) shadowTxt('\uD83D\uDD25', mo.x, mo.y - 10 + Math.sin(tNow * 12) * 3, 26, '#fff'); if (mo.hp != null && mo.hp < 1) { const c = ctx; c.fillStyle = '#000a'; c.fillRect(mo.x - 14, mo.y - 36, 28, 5); c.fillStyle = '#ff4040'; c.fillRect(mo.x - 13, mo.y - 35, 26 * Math.max(0, mo.hp), 3); } if (mo.hurt > 0) { const c = ctx; c.save(); c.globalAlpha = 0.45; c.fillStyle = '#ff2020'; c.beginPath(); c.arc(mo.x, mo.y, 18, 0, 7); c.fill(); c.restore(); } } }); });
  { const w = WEAPONS.find(x => x[0] === S.weapon && S.owned['w_' + x[0]]); if (w && !P.dead && !P.sleep && canSwing(scene)) ents.push({ y: P.y + 1, f: () => { const c = ctx, l = P.look || 1, a = swingFx ? (swingFx.t / 0.25) : 0; c.save(); c.translate(P.x + l * 22, P.y - 2); c.rotate(l * (-0.5 + a * 1.6)); c.font = '22px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w[2], 0, 0); c.restore(); if (swingFx) { c.save(); c.globalAlpha = 0.7 * (1 - a); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(P.x, P.y, 44, l > 0 ? -1.0 : Math.PI - 0.6, l > 0 ? 0.6 : Math.PI + 1.0); c.stroke(); c.restore(); } } }); } 
  if (rchair && rchair.s === scene) ents.push({ y: rchair.y + 20, f: () => { const a = Math.sin(performance.now() / 380) * 0.16; ctx.save(); ctx.translate(rchair.x, rchair.y + 22); ctx.rotate(a); ctx.font = '44px serif'; ctx.textAlign = 'center'; ctx.fillText('\uD83E\uDE91', 0, 0); ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -22, 26, 0.35, Math.PI - 0.35); ctx.stroke(); ctx.restore(); } });
  pukes.forEach(q => { if (q.s === scene) ents.push({ y: q.y - 20, f: () => { const a = Math.max(0, Math.min(1, (25 - q.t) / 5)); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#8fbf3a'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 22, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#b6dd5c'; ctx.beginPath(); ctx.ellipse(q.x - 6, q.y - 2, 9, 4, 0, 0, 7); ctx.fill(); ctx.restore(); } }); });
  bots.forEach(b => { if (b.scene === scene) ents.push({ y: b.y, f: () => {
    drawBlob(ctx, b.x, b.y, P.r, { skin: b.eq.skin, hat: b.eq.hat, glasses: b.eq.glasses, shirt: b.eq.shirt, feet: b.eq.feet, col: b.eq.color, t: b.t, moving: b.moving, look: b.look });
    shadowTxt(b.name, b.x, b.y - 42, 13, '#fff'); drawBubble(b.text, b.x, b.y - 66, b.t2);
  } }); });
  remotes.forEach(r => ents.push({ y: r.y, f: () => {
    if ((r.eq.dirty | 0) & 16) { ctx.save(); ctx.translate(r.x, r.y + 14); ctx.rotate(Math.PI / 2); drawBlob(ctx, 0, 0, P.r, { closed: true, dirty: dirtyOf(r.eq.dirty | 0), skin: r.eq.skin, hat: r.eq.hat, glasses: r.eq.glasses, shirt: r.eq.shirt, feet: r.eq.feet, col: r.eq.color, t: 0, moving: 0, look: 0 }); ctx.restore(); if (r.name) shadowTxt(r.name, r.x, r.y - 30, 13, '#fff'); shadowTxt('Needs help!', r.x, r.y - 46, 12, '#ff8a8a'); return; }
    drawBlob(ctx, r.x, r.y, P.r, { dirty: dirtyOf(r.eq.dirty | 0), skin: r.eq.skin, hat: r.eq.hat, glasses: r.eq.glasses, shirt: r.eq.shirt, feet: r.eq.feet, col: r.eq.color, t: r.t, moving: r.moving, look: r.look });
    if (r.name) shadowTxt(r.name, r.x, r.y - 42, 13, '#fff'); // only players who typed a name get one
    drawBubble(r.text, r.x, r.y - (r.name ? 66 : 48), r.t2);
  } }));
  ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
  if (sc.ww) ctx.restore();
  const o = nearest();
  if (!mapOpen && !modal) drawArrows(sc);
  if (mapOpen) drawMap();
  else if (o && !modal) { const s = 'Q  ' + o.label; ctx.font = 'bold 16px sans-serif'; const w = ctx.measureText(s).width + 28; rr(480 - w / 2, 540, w, 34, 17, '#000c', '#ffd23f'); txt(s, 480, 557, 16, '#fff'); }
  rr(10, 10, 300, 26, 8, '#0008'); txt('F map  ·  ' + ({ jail: 'JAIL', hub: 'Central Plaza', forest: 'Forest', beach: 'Beach', arcade: 'Arcade Hub', stadium: 'Sports Stadium', house: 'Your House', house2: 'Your House (upstairs)', lab: 'Testing Grounds  (4 = leave  /spawn)' }[scene] || (typeof SCENE_NAMES !== 'undefined' && SCENE_NAMES[scene]) || (scene === 'park' ? 'The Park' : scene === 'neighborhood' ? 'The Neighborhood' : scene)) + '  ·  Q interact', 160, 23, 12, '#fff');
  if (S.fineOwed > 0 && scene !== 'jail') { rr(10, 42, 300, 24, 8, '#000a'); txt('Fine owed: ' + Math.ceil(S.fineOwed) + ' pts (paying ' + (S.fineRate || JAIL_PAY) + '/sec)', 160, 54, 13, '#ffb4a2'); }
}

/* ---------------- Multiplayer ---------------- */
S.name = typeof S.name === 'string' ? S.name : '';
const farPlayers = new Map(); // players in OTHER places (only filled while you have super vision)
function farSet(id, scn, x, y, name, look, moving, eq0) {
  if (typeof scn !== 'string' || scn === '_game' || !SC[scn] || scn.includes(':')) { farPlayers.delete(id); return; }
  const eq = {}; if (eq0 && typeof eq0 === 'object') { for (const k in EQV) if (EQV[k].includes(eq0[k])) eq[k] = eq0[k]; if (Number.isInteger(eq0.dirty)) eq.dirty = eq0.dirty & 31; }
  let f = farPlayers.get(id); if (!f) { f = { t: Math.random() * 9 }; farPlayers.set(id, f); }
  Object.assign(f, { id, sc: scn, x: clamp(+x || 0, 0, W), y: clamp(+y || 0, 0, H), name: typeof name === 'string' ? name.replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 16) : '', look: look === -1 ? -1 : 1, moving: moving ? 1 : 0, eq, seen: Date.now() });
}
const remotes = new Map(); // id -> { x, y, tx, ty, name, look, moving, eq, t }
let ws = null, retry = 1000, online = 0;
const setNet = (txt, ok) => { const el = $('#net'); if (el) { el.textContent = txt; el.style.color = ok ? 'var(--good)' : 'var(--dim)'; } };
/* ---- Quick chat: preset phrases only (no free typing), shown as speech bubbles ---- */
const PHRASES = ['Hi!', 'Hello!', 'Bye!', 'Thanks!', 'Good game!', 'Nice!', 'Wow!', 'Haha', 'Follow me!', 'Wait for me', 'Yes', 'No'];
// Emotes: little pictures that pop up over your head (they come after the phrases, so their numbers start at 12)
const EMOTES = ['\u2764\uFE0F', '\u26A1', '\uD83D\uDCA7', '\u274C', '\u2705', '\u2B50', '\uD83D\uDD25', '\uD83D\uDE02', '\uD83D\uDE2D', '\uD83D\uDE21', '\uD83D\uDE2E', '\uD83D\uDE0D', '\uD83D\uDE0E', '\uD83E\uDD14', '\uD83D\uDE34', '\uD83E\uDD73', '\uD83D\uDC4D', '\uD83D\uDC4E', '\uD83D\uDC4F', '\uD83D\uDE4F', '\uD83D\uDCAA', '\uD83D\uDC4B', '\uD83C\uDF89', '\uD83D\uDC80', '\uD83D\uDC7B', '\u2753', '\u2757', '\uD83D\uDCAF', '\uD83D\uDCA4', '\uD83C\uDFB5', '\u2600\uFE0F', '\uD83C\uDF08', '\uD83C\uDF40', '\uD83D\uDCB0', '\uD83C\uDF81', '\uD83D\uDC51', '\uD83D\uDC8E', '\uD83D\uDE80', '\uD83D\uDC31', '\uD83D\uDC36', '\uD83E\uDD84', '\uD83C\uDF1F', '\uD83D\uDCA5', '\u2728', '\uD83D\uDE05', '\uD83E\uDD29', '\uD83E\uDD7A', '\uD83D\uDE31', '\uD83E\uDD23', '\uD83D\uDE07', '\uD83D\uDE24', '\uD83E\uDD1D', '\uD83C\uDFC6', '\uD83D\uDEE1\uFE0F', '\u2694\uFE0F', '\uD83C\uDFC1', '\uD83D\uDC94', '\uD83D\uDCA9', '\uD83C\uDF55', '\uD83C\uDF69', '\uD83C\uDF0A'];
const EMOTE_NAMES = ['Heart', 'Lightning bolt', 'Teardrop', 'Red X', 'Green check', 'Star', 'Fire', 'Laughing', 'Crying', 'Angry', 'Surprised', 'Heart eyes', 'Cool', 'Thinking', 'Sleepy', 'Party face', 'Thumbs up', 'Thumbs down', 'Clapping', 'Please', 'Strong arm', 'Wave', 'Party popper', 'Skull', 'Ghost', 'Question mark', 'Exclamation mark', 'One hundred', 'Zzz', 'Music note', 'Sunshine', 'Rainbow', 'Lucky clover', 'Money bag', 'Gift', 'Crown', 'Diamond', 'Rocket', 'Cat', 'Dog', 'Unicorn', 'Glowing star', 'Boom', 'Sparkles', 'Nervous laugh', 'Starstruck', 'Pleading', 'Scared', 'Rolling laughing', 'Angel', 'Determined', 'Handshake', 'Trophy', 'Shield', 'Swords', 'Finish flag', 'Broken heart', 'Poop', 'Pizza', 'Donut', 'Ocean wave'];
const SAYS = PHRASES.concat(EMOTES);
const me = { say: 0, sid: 0, text: '', t: 0 };
// Secret codes (press quick chat buttons in a row): Wait for me x4 gives infinite points for testing (and turns it off again), Wait for me, Haha, Good game!, Hello! also puts your points back.
const TM_ON = [9, 9, 9, 9], TM_OFF = [9, 7, 4, 1]; // Wait for me four times (looks like one to onlookers) toggles test mode; Wait for me, Haha, Good game!, Hello! turns it off
let tmSeq = [];
const tmEnds = c => tmSeq.length >= c.length && tmSeq.slice(-c.length).join() === c.join();
function renderSaves() {
  const el = $('#savesList'); if (!el) return;
  el.innerHTML = [1, 2, 3, 4, 5].map(n => {
    let info = 'Empty \u2014 starts a new game';
    if (n === SLOT) info = (S.name ? S.name + ' \u00B7 ' : '') + fmtPts(S.points) + ' pts \u00B7 playing now';
    else { try { const d = JSON.parse(localStorage.getItem(slotKey(n)) || 'null'); if (d) info = (d.name ? d.name + ' \u00B7 ' : '') + (d.tmBackup != null ? '\u221E' : Math.floor(d.points || 0).toLocaleString()) + ' pts'; } catch (e) {} }
    return `<button data-slot-go="${n}" ${n === SLOT ? 'disabled' : ''} style="width:100%;margin-bottom:6px;text-align:left"><b>Save ${n}</b><br><small>${info}</small></button>`;
  }).join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-slot-go]'); if (!b) return; const n = +b.dataset.slotGo; if (n === SLOT) return; economyTick(); save(); try { localStorage.setItem(SLOT_KEY, n); } catch (er) {} location.reload(); });
function toggleInfinity() { if (S.tmBackup == null) { S.tmBackup = S.points; S.points = 1e15; save(); toast('Test mode: infinite points!'); } else { S.points = S.tmBackup; S.tmBackup = null; save(); toast('Test mode off: your points are back'); } secretRender(); }
/* Secret menu: open the pause menu (P) and press Z X C V B N M in a row */
const SECRET = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM']; let secSeq = [];
function secretRender() { const b = $('#secInf'); if (b) b.textContent = S.tmBackup != null ? 'Infinite points: ON (tap to turn off)' : 'Infinite points: OFF (tap to turn on)'; const n = $('#secNight'); if (n) n.textContent = isNight ? 'Change to day' : 'Change to night'; }
// On touch screens: tap the on-screen K five times (within 3 seconds) to open the pause menu with the secret menu showing
let kHits = [];
function secretTapK() { const t = performance.now(); kHits = kHits.filter(x => t - x < 3000); kHits.push(t); if (kHits.length >= 5) { kHits = []; if (!paused && !game && !modal && !mapOpen && !tpOpen) setPause(true); $('#secret').style.display = ''; secretRender(); } }
function secretKey(code) { secSeq.push(code); secSeq = secSeq.slice(-SECRET.length); if (secSeq.join() === SECRET.join()) { secSeq = []; const c = $('#secret'); c.style.display = c.style.display === 'none' ? '' : 'none'; secretRender(); } }
function sayPhrase(i) {
  me.say = i; me.sid++; me.text = SAYS[i]; me.t = i >= PHRASES.length ? 4.5 : 3.5;
  tmSeq.push(i); tmSeq = tmSeq.slice(-8);
  if (tmEnds(TM_ON)) { tmSeq = []; toggleInfinity(); }
  else if (tmEnds(TM_OFF)) { tmSeq = []; if (S.tmBackup != null) { S.points = S.tmBackup; S.tmBackup = null; save(); toast('Test mode off: your points are back'); } }
}
function applySay(r, say, sid, isNew) { // show a bubble when a remote player's counter changes
  if (!Number.isInteger(sid)) return;
  if (isNew) { r.sid = sid; return; }
  if (sid !== r.sid) { r.sid = sid; if (say === MISSILE_SAY) { missileStart(false); return; } if (Number.isInteger(say) && SAYS[say]) { r.text = SAYS[say]; r.t2 = say >= PHRASES.length ? 4.5 : 3.5; } }
}
function drawBubble(text, x, y, t) {
  if (!text || t <= 0) return;
  const a = Math.min(1, t * 2), em = EMOTES.includes(text), w = em ? 40 : Math.max(40, text.length * 8 + 22); // an emote bubble is the same size as a "Hi!" bubble
  ctx.save(); ctx.globalAlpha = a; rr(x - w / 2, y - 14, w, 26, 13, '#fff', '#222'); txt(text, x, y, em ? 16 : 14, '#222'); ctx.restore();
}
/* ---- Relay mode: no game server needed (this is how the public website works). Players swap positions through a
   free public MQTT-over-WebSocket relay, using a tiny built-in client. Local `npm start` uses the Node server instead. ---- */
const useRelay = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]relay=1/.test(location.search);
const RELAY = { urls: ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'], ns: 'idleexplorers-7f3a9c' };
/* ---- Lobbies: Public (everyone), Friends (share a link with a room code), Private (just you) ---- */
const LOBBY_KEY = 'idleExplorers.lobby';
const LOBBY = (() => {
  let l = { mode: 'public', code: '' };
  try {
    const q = new URLSearchParams(location.search).get('room');
    if (q && /^[A-Za-z0-9]{4,10}$/.test(q)) { l = { mode: 'friends', code: q.toUpperCase() }; localStorage.setItem(LOBBY_KEY, JSON.stringify(l)); return l; }
    const s = JSON.parse(localStorage.getItem(LOBBY_KEY) || 'null');
    if (s && ['public', 'friends', 'private'].includes(s.mode)) l = { mode: s.mode, code: /^[A-Z0-9]{4,10}$/.test(s.code || '') ? s.code : '' };
    if (l.mode === 'friends' && !l.code) l.mode = 'public';
  } catch (e) {}
  return l;
})();
const roomCode = LOBBY.mode === 'friends' ? LOBBY.code : '';
const lobbyLink = () => location.origin + location.pathname + '?room=' + (LOBBY.code || '');
const setLobby = (mode, code) => { try { localStorage.setItem(LOBBY_KEY, JSON.stringify({ mode, code: code || '' })); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('room'); economyTick(); save(); location.href = u.toString(); };
const newCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function renderLobby() {
  const el = $('#lobbyList'); if (!el) return;
  const b = (m, label, sub) => `<button data-lobby="${m}" ${LOBBY.mode === m ? 'disabled' : ''} style="width:100%;margin-bottom:6px;text-align:left"><b>${label}</b>${LOBBY.mode === m ? ' (you are here)' : ''}<br><small>${sub}</small></button>`;
  el.innerHTML = b('public', 'Public lobby', 'Everyone can join. You see all the other explorers.') + b('friends', 'Friends lobby', 'Only people with your link join. Send them the link.') + b('private', 'Private lobby', 'Just you. Nobody else can see you or join.')
    + (LOBBY.mode === 'friends' ? `<div class="help" style="margin-top:6px">Your link (send it to your friends):<br><input id="lobbyLinkIn" readonly value="${lobbyLink()}" style="width:100%;margin:4px 0;padding:6px;border-radius:8px;border:2px solid var(--edge);background:#0e0c18;color:#fff;font-size:12px"><button data-lobby="copy">Copy link</button> <button data-lobby="newcode">New friends lobby</button> Room code: <b>${LOBBY.code}</b></div>` : '')
    + `<div class="help" style="margin-top:6px">Have a code? <input id="lobbyCodeIn" maxlength="10" placeholder="CODE" style="width:90px;padding:4px 6px;border-radius:8px;border:2px solid var(--edge);background:#0e0c18;color:#fff;text-transform:uppercase"> <button data-lobby="join">Join</button></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lobby]'); if (!b) return; const m = b.dataset.lobby;
  if (m === 'public' || m === 'private') setLobby(m);
  else if (m === 'friends') setLobby('friends', LOBBY.code || newCode());
  else if (m === 'newcode') setLobby('friends', newCode());
  else if (m === 'join') { const c = ($('#lobbyCodeIn').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length >= 4) setLobby('friends', c); else toast('Type the room code from your friend'); }
  else if (m === 'copy') { const t = lobbyLink(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Link copied!'), () => { const i = $('#lobbyLinkIn'); if (i) { i.select(); toast('Select the link and copy it'); } }); }
});
const myId = Math.random().toString(36).slice(2, 10);
if (!/^[a-z0-9]{8}$/.test(S.pid || '')) { S.pid = (Math.random().toString(36) + '00000000').slice(2, 10); save(); } // permanent id of this save: it names your house
// Each house is its own room: players only see each other inside the same house
const netScene = () => game || scene === 'lab' || scene === 'jail' ? '_game' : (scene === 'house' || scene === 'house2') ? scene + ':' + (visiting ? visiting.pid : S.pid) : scene;
let serverId = ''; // our id when playing through server.js (the relay uses myId)
const peers = new Map(); // id -> last time we heard from them
const EQV = { color: COLOR_HEX, hat: ['pawn', 'musicbox'], glasses: ['glasses'], shirt: ['energy', 'limited'], skin: ['heart', 'brush'], feet: ['boots'] };
let rws = null, relayTry = 0, relayBuf = new Uint8Array(0), relayTick = 0, relayReady = false;
const enc = new TextEncoder(), dec = new TextDecoder();
const mqStr = x => { const b = enc.encode(x); return [b.length >> 8, b.length & 255, ...b]; };
const mqLen = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; };
const mqPkt = (first, body) => new Uint8Array([first, ...mqLen(body.length), ...body]);
function relayConnect() {
  const url = RELAY.urls[relayTry++ % RELAY.urls.length]; let sock;
  try { sock = new WebSocket(url, 'mqtt'); } catch (e) { return setTimeout(relayConnect, 3000); }
  sock.binaryType = 'arraybuffer'; rws = sock; relayBuf = new Uint8Array(0); relayReady = false; setNet('Connecting...');
  sock.onopen = () => sock.send(mqPkt(0x10, [...mqStr('MQTT'), 4, 2, 0, 30, ...mqStr('ie_' + myId)]));
  sock.onmessage = ev => { const a = new Uint8Array(ev.data), nb = new Uint8Array(relayBuf.length + a.length); nb.set(relayBuf); nb.set(a, relayBuf.length); relayBuf = nb; relayParse(sock); };
  sock.onclose = () => { if (rws === sock) { rws = null; relayReady = false; remotes.clear(); peers.clear(); setNet('Offline \u00b7 reconnecting...'); setTimeout(relayConnect, Math.min(10000, 1500 * relayTry)); } };
  sock.onerror = () => {};
}
function relayParse(sock) {
  while (relayBuf.length >= 2) {
    let i = 1, mul = 1, len = 0, b;
    do { if (i >= relayBuf.length) return; b = relayBuf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
    if (relayBuf.length < i + len) return;
    const first = relayBuf[0], body = relayBuf.slice(i, i + len); relayBuf = relayBuf.slice(i + len);
    const type = first >> 4;
    if (type === 2) { if (body[1] === 0) { relayTry = 0; relayReady = true; sock.send(mqPkt(0x82, [0, 1, ...mqStr(RELAY.ns + (roomCode ? '/r' + roomCode : '') + '/p/+'), 0])); setNet('Online', true); } else sock.close(); }
    else if (type === 3) { const tl = (body[0] << 8) | body[1], off = 2 + tl + (((first >> 1) & 3) ? 2 : 0); try { relayPeer(JSON.parse(dec.decode(body.slice(off)))); } catch (e) {} }
  }
}
function relayPublish(o) {
  if (!rws || rws.readyState !== 1 || !relayReady) return;
  rws.send(mqPkt(0x30, [...mqStr(RELAY.ns + (roomCode ? '/r' + roomCode : '') + '/p/' + myId), ...enc.encode(JSON.stringify(Object.assign({ id: myId }, o)))]));
}
function relayPeer(o) { // everything arriving from the relay is untrusted: validate and clamp it
  if (!o || typeof o.id !== 'string' || o.id === myId || o.id.length > 12 || !/^[a-z0-9]+$/.test(o.id)) return;
  if (o.gone) { peers.delete(o.id); remotes.delete(o.id); farPlayers.delete(o.id); relayInfo.delete(o.id); return; }
  if (!peers.has(o.id) && peers.size >= 60) return;
  peers.set(o.id, Date.now());
  relayInfo.set(o.id, { zz: o.zz ? 1 : 0, off: Array.isArray(o.clk) && isFinite(+o.clk[0]) ? clamp(+o.clk[0], 0, 360000) : 0, ts: Array.isArray(o.clk) && isFinite(+o.clk[1]) ? clamp(Math.floor(+o.clk[1]), 0, 4e12) : 0, sh: cleanSh(o.sh), gv: cleanGv(o.gv), kn: cleanKn(o.kn), t: Date.now() });
  if (typeof o.pid === 'string' && /^[a-z0-9]{8}$/.test(o.pid) && o.pid !== S.pid) { // remember this player's house (it may be in another room)
    const hh = o.house && typeof o.house === 'object' && HOUSE_SCENES.includes(o.house.s) ? { s: o.house.s, x: clamp(+o.house.x || 0, 0, W), y: clamp(+o.house.y || 0, 0, H) } : null;
    const nm = typeof o.name === 'string' ? o.name.replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 16) : '';
    let v = housesSeen.get(o.pid); if (!v) { v = { pid: o.pid, fl: [] }; housesSeen.set(o.pid, v); }
    v.name = nm; v.h = hh; v.t = Date.now(); v.id = String(o.id); if (Array.isArray(o.hf)) { v.fl = decodeFl(o.hf); if (visiting && visiting.pid === o.pid) visiting.fl = v.fl; }
  }
  const mine = netScene();
  if (o.scene !== mine || mine === '_game') farSet(o.id, o.scene, o.x, o.y, o.name, o.look, o.moving, o.eq); else farPlayers.delete(o.id);
  if (mine === '_game' || o.scene !== mine || typeof o.scene !== 'string' || !/^[a-z0-9]+(:[a-z0-9]{8})?$/.test(o.scene) || !SC[o.scene.split(':')[0]]) { remotes.delete(o.id); return; }
  const eq = {}; if (o.eq && typeof o.eq === 'object') { for (const k in EQV) if (EQV[k].includes(o.eq[k])) eq[k] = o.eq[k]; if (Number.isInteger(o.eq.dirty)) eq.dirty = o.eq.dirty & 31; }
  const x = clamp(+o.x || 0, 0, W), y = clamp(+o.y || 0, 0, H), name = typeof o.name === 'string' ? o.name.replace(/[^\p{L}\p{N} _.\-!]/gu, '').trim().slice(0, 16) : '';
  let r = remotes.get(o.id); if (!r) { r = { x, y, t: Math.random() * 9 }; remotes.set(o.id, r); }
  if (o.rv === myId) gotRevived();
  const isNew = !('sid' in r); Object.assign(r, { tx: x, ty: y, name, look: o.look === -1 ? -1 : 1, moving: o.moving ? 1 : 0, eq, id: o.id, rps: cleanRps(o.rps) }); applySay(r, o.say, o.sid, isNew);
}
if (useRelay) {
  setInterval(() => { // forget players we have not heard from lately, and show the head count
    const now = Date.now(); for (const [id, t] of peers) if (now - t > 4000) { peers.delete(id); remotes.delete(id); }
    if (relayReady) setNet('Online \u00b7 ' + (peers.size + 1) + (peers.size ? ' explorers' : ' explorer'), true);
  }, 1000);
  setInterval(() => { if (rws && rws.readyState === 1) rws.send(new Uint8Array([0xC0, 0])); }, 20000); // keep-alive
  addEventListener('pagehide', () => relayPublish({ gone: 1 }));
}
function netConnect() {
  if (LOBBY.mode === 'private') return setNet('Private lobby: just you');
  if (useRelay) return relayConnect();
  try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); } catch (e) { return setNet('Single player'); }
  ws.onopen = () => { retry = 1000; setNet('Online', true); };
  ws.onmessage = ev => {
    let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
    if (d.t === 'hello') { serverId = String(d.id); return; } // the id the Node server gave us
    if (d.t !== 's') return;
    if (Array.isArray(d.h)) for (const [pid, nm, hs, hx, hy, hid] of d.h) { if (typeof pid !== 'string' || pid === S.pid) continue; let v = housesSeen.get(pid); if (!v) { v = { pid, fl: [] }; housesSeen.set(pid, v); } v.name = String(nm || '').slice(0, 16); v.h = { s: hs, x: clamp(+hx || 0, 0, W), y: clamp(+hy || 0, 0, H) }; v.t = Date.now(); if (hid) v.id = String(hid); }
    if (Array.isArray(d.w)) { srvW = d.w.slice(0, 100).map(a => [a && a[0] ? 1 : 0, +(a && a[1]) || 0, +(a && a[2]) || 0, String((a && a[3]) || ''), cleanSh(a && a[4]), cleanGv(a && a[5]), cleanKn(a && a[6])]); srvWt = Date.now(); }
    if (d.hf && visiting && d.hf.pid === visiting.pid) visiting.fl = decodeFl(d.hf.fl);
    if (Array.isArray(d.f)) { const keep = new Set(); for (const a of d.f.slice(0, 60)) { if (!Array.isArray(a)) continue; keep.add(String(a[0])); farSet(String(a[0]), a[2], a[3], a[4], a[1], a[5], a[6], a[7]); } for (const k of [...farPlayers.keys()]) if (!keep.has(k)) farPlayers.delete(k); } else if (farPlayers.size) farPlayers.clear();
    online = d.n; setNet('Online \u00b7 ' + online + (online === 1 ? ' explorer' : ' explorers'), true);
    const seen = new Set();
    for (const [id, name, x, y, look, moving, eq, say, sid, rv, rp] of d.o) {
      if (rv && rv === serverId) gotRevived();
      seen.add(id); let r = remotes.get(id);
      if (!r) { r = { x, y, t: Math.random() * 9 }; remotes.set(id, r); }
      const isNew = !('sid' in r); Object.assign(r, { tx: x, ty: y, name, look, moving, eq, id, rps: cleanRps(rp) }); applySay(r, say, sid, isNew);
    }
    for (const id of [...remotes.keys()]) if (!seen.has(id)) remotes.delete(id); // left the area or the game: gone
  };
  ws.onclose = () => { remotes.clear(); online = 0; setNet('Offline \u00b7 retrying...'); setTimeout(netConnect, retry); retry = Math.min(15000, retry * 2); };
  ws.onerror = () => {};
}
const posMsg = () => Object.assign(shareOut(), { sv: superVision() ? 1 : 0, zz: iSleep() ? 1 : 0, clk: [Math.round(clkOff * 1000), clkTs], rps: rpsOut(), say: me.say, sid: me.sid, t: 'pos', scene: netScene(), x: Math.round(P.x), y: Math.round(P.y), look: P.look, moving: P.moving ? 1 : 0, eq: Object.assign({}, S.eq, { feet: isOn('boots') ? 'boots' : null, color: S.color, dirty: dirtyBits() }), name: S.name, pid: S.pid, house: S.house ? { s: S.house.s, x: Math.round(S.house.x), y: Math.round(S.house.y) } : null, hf: (useRelay || Date.now() >= hfAt) && S.house ? (hfAt = Date.now() + 2000, compactFl()) : undefined, room: roomCode, rv: Date.now() < reviveUntil ? reviveTarget : '' });
let reviveTarget = '', reviveUntil = 0, hfAt = 0;
setInterval(() => {
  if (useRelay) { if (++relayTick % 3 === 0) relayPublish(posMsg()); return; } // ~3 updates a second through the relay
  if (!ws || ws.readyState !== 1) return;
  ws.send(JSON.stringify(posMsg()));
}, 100);
function netUpdate(dt) {
  rpsTick(dt); shareTick(); knTick();
  for (const r of remotes.values()) {
    r.t += dt; if (r.t2 > 0) r.t2 -= dt; const f = Math.min(1, dt * 10), px = r.x, py = r.y;
    r.x += (r.tx - r.x) * f; r.y += (r.ty - r.y) * f; if (Math.hypot(r.x - px, r.y - py) > 0.2) r.moving = 1;
  }
}
setInterval(() => { const now = Date.now(); for (const [pid, v] of housesSeen) if (now - v.t > 8000) housesSeen.delete(pid); }, 2000);
const REMOTE_COLS = ['#ff9f43', '#4dd8ff', '#c56cf0', '#ff6b81', '#feca57', '#7bed9f', '#70a1ff'];
$('#nameIn').value = S.name;
$('#nameIn').addEventListener('input', e => { if (S.nameLock) { e.target.value = S.name; return; } S.name = e.target.value.replace(/[^\p{L}\p{N} _.\-!]/gu, '').slice(0, 16); save(); });
netConnect();

/* ---------------- Rock paper scissors: sit at a table next to a friend (or a bot) and press 8 ---------------- */
const RPS_E = ['\u270A', '\u270B', '\u270C\uFE0F'], RPS_N = ['Rock', 'Paper', 'Scissors'];
let rps = null; // { kind:'player'|'bot', who, to, name, n, phase:'ask'|'incoming'|'play'|'result'|'declined', out, pk, their, t, res }
const myRid = () => String(useRelay ? myId : serverId);
const cleanRps = v => v && typeof v === 'object' && typeof v.to === 'string' && /^[a-z0-9]{1,12}$/.test(v.to) && Number.isInteger(v.n) && v.n >= 0 && v.n < 1e6 && [1, 2, 3].includes(v.st) && Number.isInteger(v.pk) && v.pk >= -1 && v.pk <= 9999 ? { to: v.to, n: v.n, st: v.st, pk: v.pk } : null;
function rpsOut() { return rps && rps.kind === 'player' && rps.out ? { to: rps.to, n: rps.n, st: rps.out, pk: rps.pk } : undefined; }
function rpsNear() {
  let best = null, bd = 150;
  remotes.forEach(r => { const d = Math.hypot(r.x - P.x, r.y - P.y); if (d < bd) { bd = d; best = { kind: 'player', who: r, to: String(r.id), name: r.name || 'Player' }; } });
  bots.forEach(b => { if (b.scene !== scene) return; const d = Math.hypot(b.x - P.x, b.y - P.y); if (d < bd) { bd = d; best = { kind: 'bot', who: b, name: b.name }; } });
  return best;
}
function rpsStart() {
  if (game || modal || paused || mapOpen || peek || P.dead) return;
  if (rps && !['result', 'declined'].includes(rps.phase)) return;
  if (!P.sit || P.couch) { toast('Sit at a table next to a friend or a bot, then press 8 for rock paper scissors'); return; }
  const t = rpsNear(); if (!t) { toast('Nobody is sitting next to you. Sit by a friend or a bot and press 8'); return; }
  rps = Object.assign(t, { n: Math.floor(Math.random() * 99999) + 1, phase: 'choose', out: 0, pk: -1, their: -1, t: 0, res: null, arm: false });
  rpsRender();
}
function rpsEnd(msg) { if (msg) toast(msg); rps = null; rpsRender(); }
function rpsAccept() { if (!rps || rps.phase !== 'incoming') return; rps.phase = 'play'; rps.out = 2; rps.t = 0; rps.pk = rps.arm ? 0 : -1; rps.me = 0; rpsRender(); }
function rpsDecline() { if (!rps || rps.phase !== 'incoming') return; rps.phase = 'declined'; rps.out = 3; rps.t = 0; rpsRender(); }
function rpsPick(i) { if (!rps || rps.phase !== 'play' || rps.pk >= 0 || rps.t < 1.2) return; rps.pk = i; rpsRender(); }
function rpsClose() { if (!rps) return; if (rps.phase === 'incoming') rpsDecline(); else rpsEnd(); }
function rpsTick(dt) {
  if (!rps) { // someone asked us to play?
    for (const r of remotes.values()) if (r.rps && r.rps.to === myRid() && r.rps.st === 1) { rps = { kind: 'player', who: r, to: String(r.id), name: r.name || 'Player', n: r.rps.n, phase: 'incoming', out: 0, pk: -1, their: -1, t: 0, res: null, arm: r.rps.n >= 500000 }; rpsRender(); break; }
    return;
  }
  rps.t += dt; let r = null, ps = null;
  if (rps.kind === 'player') {
    for (const x of remotes.values()) if (String(x.id) === rps.to) r = x;
    if (r && r.rps && r.rps.to === myRid() && r.rps.n === rps.n) ps = r.rps;
    if (rps.phase === 'result' || rps.phase === 'declined') { // a new request from someone replaces the old result
      for (const x of remotes.values()) if (x.rps && x.rps.to === myRid() && x.rps.st === 1 && x.rps.n !== rps.n) { rps = { kind: 'player', who: x, to: String(x.id), name: x.name || 'Player', n: x.rps.n, phase: 'incoming', out: 0, pk: -1, their: -1, t: 0, res: null, arm: x.rps.n >= 500000 }; rpsRender(); return; }
    } else if (!r) return rpsEnd('Your friend left the table');
  } else if (!bots.includes(rps.who) || rps.who.scene !== scene) return rpsEnd();
  const ph = rps.phase;
  if (ph === 'ask') {
    if (rps.kind === 'bot') { if (rps.t > 1) { if (Math.random() < 0.9) { rps.phase = 'play'; rps.t = 0; rpsRender(); } else rpsEnd(rps.name + ' says no thanks'); } }
    else if (ps && ps.st === 2) { rps.phase = 'play'; rps.t = 0; rps.out = 2; rpsRender(); }
    else if (ps && ps.st === 3) rpsEnd(rps.name + ' said no thanks');
    else if (rps.t > 20) rpsEnd('No answer');
  } else if (ph === 'incoming') {
    if (!(r && r.rps && r.rps.to === myRid() && r.rps.n === rps.n && r.rps.st === 1)) rpsEnd(); // they took the request back
    else if (rps.t > 25) rpsDecline();
  } else if (ph === 'play' && rps.arm) { armPlay(dt, ps);
  } else if (ph === 'play') {
    if (rps.kind === 'bot') { if (rps.t > 2 && rps.their < 0) rps.their = Math.floor(Math.random() * 3); } else if (ps && ps.pk >= 0) rps.their = ps.pk;
    if (rps.t >= 1.2 && !rps.shown) { rps.shown = 1; rpsRender(); }
    if (rps.pk >= 0 && rps.their >= 0) { rps.phase = 'result'; rps.t = 0; rps.res = (rps.pk - rps.their + 3) % 3; rpsRender(); }
    else if (rps.t > 40) rpsEnd('Match timed out');
    else if (rps.kind === 'player' && rps.t > 6 && !ps) rpsEnd('Your friend left the match');
  } else if (ph === 'declined') { if (rps.t > 1.5) rpsEnd(); }
  else if (ph === 'result') { if (rps.t > 15) rpsEnd(); }
}
const ARM_TIME = 20, ARM_GO = 3, ARM_WIN = 100;
const armEl = document.createElement('div'); armEl.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:61;background:#2a1010ee;border:3px solid #ff9f43;border-radius:16px;padding:10px 18px;text-align:center;color:#fff;font:700 16px sans-serif;display:none;min-width:min(420px,90vw)'; document.body.appendChild(armEl);
function armPlay(dt, ps) {
  const k = rps, bot = k.kind === 'bot'; k.me = k.me || 0; k.their = Math.max(0, k.their || 0);
  if (bot) { if (k.t > ARM_GO && k.t < ARM_GO + ARM_TIME) k.aiF = (k.aiF || 0) + (3.6 + 0.8 * Math.sin(k.t * 1.7)) * dt; k.their = Math.floor(k.aiF || 0); } else if (ps && ps.pk >= 0) k.their = Math.max(k.their, ps.pk);
  k.pk = Math.min(9999, k.me);
  if (!bot && k.t > 6 && k.t < ARM_GO + ARM_TIME && !ps) { armEl.style.display = 'none'; return rpsEnd('Your friend left the match'); }
  const end = ARM_GO + ARM_TIME + 1.2, tot = Math.max(1, k.me + k.their);
  if (k.t >= end) { armEl.style.display = 'none'; const w = k.me > k.their, tie = k.me === k.their; if (w) { S.points += ARM_WIN; save(); } return rpsEnd(tie ? 'Arm wrestle: a tie ' + k.me + ' to ' + k.their + '!' : w ? 'You WON the arm wrestle ' + k.me + ' to ' + k.their + '! +' + ARM_WIN + ' points' : k.name + ' won the arm wrestle ' + k.their + ' to ' + k.me + '. Try again!'); }
  const nm = String(k.name).replace(/[<>&"]/g, ''), left = Math.max(0, ARM_GO + ARM_TIME - k.t);
  armEl.innerHTML = '\uD83D\uDCAA <b>ARM WRESTLE vs ' + nm + '</b><br>' + (k.t < ARM_GO ? 'Get ready... ' + Math.ceil(ARM_GO - k.t) : (left > 0 ? '<span style="color:#ffd23f;font-size:20px">MASH THE 5 KEY!</span> ' + Math.ceil(left) + 's' : 'Counting...')) + '<div style="margin:6px 0;height:16px;background:#c22;border-radius:8px;overflow:hidden"><div style="height:16px;width:' + Math.round(100 * k.me / tot) + '%;background:#2ecc71"></div></div>You ' + k.me + ' \u00B7 ' + nm + ' ' + k.their; armEl.style.display = 'block';
}
function armPress() { if (rps && rps.arm && rps.phase === 'play' && rps.t >= ARM_GO && rps.t < ARM_GO + ARM_TIME) { rps.me = (rps.me || 0) + 1; rps.pk = Math.min(9999, rps.me); return true; } return false; }
window.addEventListener('keydown', e => { if ((e.code === 'Digit5' || e.code === 'Numpad5') && rps && rps.arm && rps.phase === 'play') { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) armPress(); } }, true);
cv.addEventListener('pointerdown', () => { armPress(); });
const rpsEl = document.createElement('div'); rpsEl.id = 'rps';
rpsEl.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:60;background:#1b1730;border:3px solid #7a5cff;border-radius:18px;padding:16px 22px;text-align:center;color:#fff;font:600 18px sans-serif;box-shadow:0 8px 30px #000a;max-width:90vw;display:none';
document.body.appendChild(rpsEl);
function rpsRender() {
  if (!rps || rps.phase === 'declined') { rpsEl.style.display = 'none'; rpsEl.dataset.sig = ''; if (!rps) armEl.style.display = 'none'; return; }
  if (rps.arm && rps.phase === 'play') { rpsEl.style.display = 'none'; rpsEl.dataset.sig = ''; return; }
  const sig = [rps.phase, rps.pk, rps.their, rps.shown, rps.name].join('|'); if (rpsEl.dataset.sig === sig) return; rpsEl.dataset.sig = sig;
  const nm = String(rps.name).replace(/[<>&"]/g, ''), B = (a, t, c) => `<button data-rps="${a}" style="margin:6px;padding:10px 18px;border-radius:12px;border:2px solid #7a5cff;background:${c || '#3a2f78'};color:#fff;font:700 17px sans-serif;cursor:pointer">${t}</button>`;
  let h = '';
  if (rps.phase === 'choose') h = `What do you want to play with <b>${nm}</b>?<br>${B('rpsgame', '\u270A Rock Paper Scissors')}${B('armgame', '\uD83D\uDCAA Arm Wrestle')}${B('cancel', 'Cancel')}`;
  else if (rps.phase === 'ask') h = `Asking <b>${nm}</b> to ${rps.arm ? 'arm wrestle' : 'play rock paper scissors'}...<br>${B('cancel', 'Cancel')}`;
  else if (rps.phase === 'incoming') h = `<b>${nm}</b> has requested ${rps.arm ? 'an arm wrestle' : 'a rock paper scissors match'}.<br>Do you accept?<br>${B('accept', 'Accept', '#2f8a4a')}${B('decline', 'Decline', '#8a2f3a')}`;
  else if (rps.phase === 'play') {
    if (!rps.shown) h = 'Rock... paper... scissors...';
    else if (rps.pk < 0) h = `Rock paper scissors... <b>SHOOT!</b><br>` + [0, 1, 2].map(i => B('pick' + i, `<span style="font-size:34px">${RPS_E[i]}</span><br><small>${RPS_N[i]}</small>`)).join('');
    else h = `You chose ${RPS_E[rps.pk]} ${RPS_N[rps.pk]}.<br>Waiting for <b>${nm}</b>...`;
  } else if (rps.phase === 'result') h = `<span style="font-size:42px">${RPS_E[rps.pk]} vs ${RPS_E[rps.their]}</span><br>You: ${RPS_N[rps.pk]} &nbsp; ${nm}: ${RPS_N[rps.their]}<br><b style="font-size:24px">${['It is a tie!', 'You win! \uD83C\uDF89', nm + ' wins!'][rps.res]}</b><br>${B('again', 'Play again')}${B('cancel', 'Close')}`;
  rpsEl.innerHTML = h; rpsEl.style.display = 'block';
}
rpsEl.addEventListener('click', e => {
  const b = e.target.closest('[data-rps]'); if (!b) return; const a = b.dataset.rps;
  if (a === 'rpsgame' || a === 'armgame') { if (rps && rps.phase === 'choose') { rps.arm = a === 'armgame'; if (rps.arm) rps.n = 500000 + Math.floor(Math.random() * 99999); rps.phase = 'ask'; rps.out = rps.kind === 'player' ? 1 : 0; rps.t = 0; rps.me = 0; rpsRender(); } } else if (a === 'accept') rpsAccept(); else if (a === 'decline') rpsDecline(); else if (a === 'cancel') rpsClose(); else if (a === 'again') rpsStart(); else if (a.startsWith('pick')) rpsPick(+a[4]);
  const c = document.querySelector('canvas'); c && c.focus();
});

/* ---------------- Share an item: every item you own has a secret 3-letter code. A friend types it in the pause menu and you both keep the item. ---------------- */
const SH_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const shareables = () => { const a = []; ITEMS.forEach(i => a.push([i.id, i.name])); EXCL.forEach(c => a.push(['col_' + c[1], c[0] + ' color'])); SLEEP.forEach(x => a.push([x[0], x[1]])); [['axe', 'Axe'], ['cleaner', 'Cleaning Brush'], ['phone', 'Phone']].forEach(x => a.push(x)); WEAPONS.forEach(w => a.push(['w_' + w[0], w[1]])); return a; };
const shareName = k => { const f = shareables().find(x => x[0] === k); return f ? f[1] : k; };
const shareKeys = () => new Set(shareables().map(x => x[0]));
const rollCode = () => { const used = new Set(Object.values(S.shareCodes)); let c; do { c = Array.from({ length: 3 }, () => SH_LETTERS[Math.floor(Math.random() * SH_LETTERS.length)]).join(''); } while (used.has(c)); return c; };
function ensureCodes() { let ch = false; for (const [k] of shareables()) { if (S.owned[k] && !S.shareCodes[k]) { S.shareCodes[k] = rollCode(); ch = true; } else if (!S.owned[k] && S.shareCodes[k]) { delete S.shareCodes[k]; ch = true; } } if (ch) save(); }
function renderShare() {
  const el = $('#shareList'); if (!el) return; ensureCodes();
  const mine = shareables().filter(x => S.owned[x[0]]);
  el.innerHTML = mine.length ? mine.map(x => `<div class="tog"><div>${x[1]}<small>Give this code to a friend (hover to see it)</small></div><span title="Share code: ${S.shareCodes[x[0]]}" style="font:800 18px monospace;letter-spacing:3px;background:#0e0c18;border:2px solid var(--edge);border-radius:8px;padding:2px 8px">${S.shareCodes[x[0]]}</span></div>`).join('') : '<div class="help">You do not own any items yet. Buy some in the shop first.</div>';
}
let shClaim = null, shGrant = null; const shDone = new Set();
function sendNow() { try { if (useRelay) relayPublish(posMsg()); else if (ws && ws.readyState === 1) ws.send(JSON.stringify(posMsg())); } catch (e) {} } // send right away instead of waiting for the next tick
function shareOut() { knClean(); return { kn: knOut.length ? knOut.map(k => [k.to, k.n, k.st, k.amt || 0, S.name || 'Someone']) : undefined, sh: shClaim ? [shClaim.c, shClaim.n] : undefined, gv: shGrant ? [shGrant.to, shGrant.key, shGrant.n] : undefined }; }
function receiveItem(key) {
  const name = shareName(key);
  if (S.owned[key]) { toast('You already have the ' + name); return; }
  S.owned[key] = true; const it = item(key); if (it && it.kind === 'boost') S.on[key] = true; if (key.startsWith('w_') && !S.weapon) S.weapon = key.slice(2); if (key === 'phone') renderInv();
  ensureCodes(); save(); renderBoosts(); renderHud(); renderShare(); toast('Your friend shared the ' + name + ' with you! You both keep it');
}
function shareClaimCode(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 3) { toast('Type the 3 letter share code from your friend'); return; }
  if (Object.values(S.shareCodes).includes(code)) { toast('That is one of your own codes. Ask a friend for theirs'); return; }
  shClaim = { c: code, n: Math.floor(Math.random() * 999999) + 1, until: Date.now() + 5000 }; sendNow();
}
function shareTick() {
  const now = Date.now(), others = lobbyOthers(), keys = shareKeys();
  if (shClaim) {
    if (now > shClaim.until) { toast('Nobody has an item with that code right now'); shClaim = null; }
    else for (const o of others) { const g = o[5]; if (g && g[0] === myRid() && g[2] === shClaim.n && keys.has(g[1])) { shClaim = null; receiveItem(g[1]); break; } }
  }
  if (shGrant && now > shGrant.until) shGrant = null;
  if (!shGrant) for (const o of others) {
    const c = o[4]; if (!c || !o[3] || shDone.has(o[3] + ':' + c[1])) continue;
    const key = Object.keys(S.shareCodes).find(k => S.shareCodes[k] === c[0] && S.owned[k] && keys.has(k)); if (!key) continue;
    shDone.add(o[3] + ':' + c[1]); shGrant = { to: o[3], key, n: c[1], until: now + 4000 };
    sendNow(); delete S.shareCodes[key]; ensureCodes(); renderShare(); toast('You shared the ' + shareName(key) + '! You both keep it, and its code changed'); break;
  }
}
moneyUi();
$('#shareGo').addEventListener('click', () => { shareClaimCode($('#shareIn').value); $('#shareIn').value = ''; });
$('#shareIn').addEventListener('keydown', e => { if (e.key === 'Enter') { shareClaimCode($('#shareIn').value); $('#shareIn').value = ''; } });

/* ---------------- Command menu (press the backslash key): quick switches and typed commands, open to everyone ---------------- */
const cmdEl = document.createElement('div'); cmdEl.id = 'cmdMenu';
cmdEl.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:40;width:min(560px,94vw);background:#1b1730f2;border:3px solid #7a5cff;border-radius:16px;padding:12px 14px;color:#fff;font:600 14px sans-serif;box-shadow:0 8px 30px #000a;display:none';
cmdEl.innerHTML = '<div style="display:flex;gap:8px;align-items:center"><b style="font-size:16px">Command menu</b><span style="flex:1"></span><small style="opacity:.7">Esc to close</small></div><div id="cmdQuick" style="margin:8px 0"></div><input id="cmdIn" type="text" autocomplete="off" spellcheck="false" placeholder="Type a command, like: \\day  (or: \\help)" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:2px solid #7a5cff;background:#0e0c18;color:#fff;font:600 15px monospace"><div id="cmdOut" style="min-height:20px;margin-top:6px;color:#b8f5c8;white-space:pre-wrap;font:600 13px monospace"></div>';
document.body.appendChild(cmdEl);
let cmdOpen = false;
const cmdSay = t => { $('#cmdOut').textContent = t; };
const customBoosts = () => S.custom.filter(c => S.owned[c.id]).map(c => ({ id: c.id, name: 'Custom +' + fmtAmt(c.amt) }));
const myBoosts = () => ITEMS.filter(i => i.kind === 'boost' && S.owned[i.id]).map(i => ({ id: i.id, name: i.name })).concat(customBoosts());
function cmdSetBoost(b, on) { S.on[b.id] = on; save(); renderBoosts(); renderHud(); }
function cmdQuickRender() {
  const B = (a, t, on) => `<button data-cmdq="${a}" style="margin:2px;padding:5px 10px;border-radius:10px;border:2px solid #7a5cff;background:${on === true ? '#2f8a4a' : on === false ? '#4a3a6a' : '#3a2f78'};color:#fff;font:700 13px sans-serif;cursor:pointer">${t}</button>`;
  const bs = myBoosts(), ws = WEAPONS.filter(w => S.owned['w_' + w[0]]);
  $('#cmdQuick').innerHTML = (bs.length ? '<div><small>Boosts</small><br>' + bs.map(b => B('b:' + b.id, b.name + ': ' + (isOn(b.id) ? 'ON' : 'OFF'), isOn(b.id))).join('') + '</div>' : '<div><small>No boosts yet. Buy them in the shop.</small></div>')
    + '<div><small>Music</small><br>' + B('m:toggle', 'Play / pause') + B('m:next', 'Next tune') + '</div>'
    + (ws.length ? '<div><small>Weapon</small><br>' + ws.map(w => B('w:' + w[0], w[2] + ' ' + w[1], S.weapon === w[0])).join('') + '</div>' : '')
    + '<div><small>Lobby (' + LOBBY.mode + ')</small><br>' + ['public', 'friends', 'private'].map(m => B('l:' + m, m[0].toUpperCase() + m.slice(1), LOBBY.mode === m)).join('') + '</div>';
}
function cmdRun(line) {
  if (LOBBY.mode === 'public' && scene !== 'lab') return cmdClose();
  const a = line.trim().replace(/^[\\/]+/, '').toLowerCase().split(/\s+/).filter(Boolean), c = a[0]; if (!c) return;
  if (c === 'help' || c === '?') return cmdSay('Type a backslash then a command:\n\\day  \\night  \\boosts  \\boost <name|all> on/off\n\\music on/off/next  \\weapon <name>\n\\lobby public/friends/private  \\shop  \\help' + (scene === 'lab' ? '\n/spawn [zombie|ghost|dog] [how many]   /clear' : '') + (S.special ? '\n\\chair  (special ability: spawn a rocking chair)' : ''));
  if (c === 'day' || c === 'night') { const wantNight = c === 'night'; if (wantNight === isNight) return cmdSay('It is already ' + c + 'time'); setClock(wantNight ? 180 : 0); isNight = wantNight; return cmdSay('Set to ' + c + ' for everyone in your lobby'); }
  if (c === 'keva') { if (S.special) return cmdSay('You already have the special ability. Type \\chair'); S.special = true; save(); return cmdSay('Gave special ability! Type \\chair to spawn a rocking chair anywhere. Sit in it to heal instantly.'); }
  if (c === 'chair') {
    if (!S.special) return cmdSay('Unknown command "chair". Type help.');
    if (game || scene === 'arcade' && false) return cmdSay('Not here');
    rchair = { x: Math.round(P.x + 50 * (P.look || 1)), y: Math.round(P.y), s: scene }; cmdClose(); return toast('A rocking chair appeared! Walk up to it and press Q to sit and heal');
  }
  if (c === 'boosts') { const bs = myBoosts(); return cmdSay(bs.length ? bs.map(b => b.name + ': ' + (isOn(b.id) ? 'ON' : 'OFF')).join('\n') : 'You have no boosts yet.'); }
  if (c === 'boost') {
    const q = a.slice(1, a.length > 1 && ['on', 'off', 'toggle'].includes(a[a.length - 1]) ? -1 : undefined).join(' '), st = a.length > 1 && ['on', 'off', 'toggle'].includes(a[a.length - 1]) ? a[a.length - 1] : 'toggle';
    if (!q) return cmdSay('Which boost? Try: boost magnet off, or: boost all on');
    const bs = myBoosts(), hit = q === 'all' ? bs : bs.filter(b => b.name.toLowerCase().includes(q));
    if (!hit.length) return cmdSay('You do not have a boost called "' + q + '". Type boosts to see yours.');
    hit.forEach(b => cmdSetBoost(b, st === 'toggle' ? !isOn(b.id) : st === 'on')); cmdQuickRender();
    return cmdSay(hit.map(b => b.name + ': ' + (isOn(b.id) ? 'ON' : 'OFF')).join('\n'));
  }
  if (c === 'music') {
    if (!musicAllowed()) return cmdSay(S.owned.musicbox ? 'Wear the Music Box Hat to play music (Wardrobe).' : 'You need the Music Box Hat (shop) to play music.');
    if (a[1] === 'next') MUSIC.next(); else MUSIC.toggle(); return cmdSay('Music: ' + (a[1] === 'next' ? 'next tune' : 'toggled'));
  }
  if (c === 'weapon') {
    const q = a.slice(1).join(' '), w = WEAPONS.find(x => S.owned['w_' + x[0]] && (x[1].toLowerCase().includes(q) || x[0] === q));
    if (!q || !w) return cmdSay('Which weapon? You have: ' + (WEAPONS.filter(x => S.owned['w_' + x[0]]).map(x => x[1]).join(', ') || 'none yet'));
    S.weapon = w[0]; save(); cmdQuickRender(); return cmdSay('Equipped the ' + w[1]);
  }
  if (c === 'lobby') { const m = a[1]; if (!['public', 'friends', 'private'].includes(m)) return cmdSay('Lobby is ' + LOBBY.mode + '. Try: lobby public / friends / private'); if (m === LOBBY.mode) return cmdSay('You are already in the ' + m + ' lobby'); return m === 'friends' ? setLobby('friends', LOBBY.code || newCode()) : setLobby(m); }
  if (c === 'spawn' || c === 'clear') {
    if (scene !== 'lab') return cmdSay('Enemies can only be spawned in the Testing Grounds (go straight down from the Plaza fountain)');
    if (c === 'clear') { monsters.length = 0; return cmdSay('All enemies cleared'); }
    const kinds = ['zombie', 'ghost', 'dog'], kind = kinds.find(k => (a[1] || '').startsWith(k.slice(0, 3))) || (a[1] && !/^\d+$/.test(a[1]) ? null : 'random');
    if (!kind) return cmdSay('Try: /spawn   /spawn zombie 5   /spawn ghost   /spawn dog 3   /clear');
    const n = Math.max(1, Math.min(20, parseInt(a.find(x => /^\d+$/.test(x)) || '1', 10)));
    for (let i = 0; i < n && monsters.length < 40; i++) { const ang = Math.random() * 6.283, d = 220 + Math.random() * 120; monsters.push({ k: kind === 'random' ? pickRand(kinds) : kind, x: clamp(P.x + Math.cos(ang) * d, 20, SC.lab.ww - 20), y: clamp(P.y + Math.sin(ang) * d, 20, SC.lab.wh - 20), s: 'lab', t: Math.random() * 9 }); }
    cmdClose(); return toast('Spawned ' + n + ' ' + (kind === 'random' ? (n > 1 ? 'enemies' : 'enemy') : kind + (n > 1 ? 's' : '')) + '!');
  }
  if (c === 'shop') { cmdClose(); return openModal('buy', true); } // takes you to the shop
  cmdSay('Unknown command "' + c + '". Type help.');
}
function cmdToggle() { cmdOpen ? cmdClose() : cmdOpenNow(); }
function cmdOpenNow() { if (game || paused || modal || placing || P.dead) return;
  if (LOBBY.mode === 'public' && scene !== 'lab') { toast('The command menu only works in Private and Friends lobbies (pause menu > Lobby)'); return; } cmdOpen = true; cmdEl.style.display = 'block'; cmdQuickRender(); cmdSay(''); keys = {}; $('#cmdIn').value = ''; $('#cmdIn').focus(); }
function cmdClose() { cmdOpen = false; cmdEl.style.display = 'none'; const c = document.querySelector('canvas'); c && c.focus(); }
$('#cmdIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { cmdRun($('#cmdIn').value); $('#cmdIn').value = ''; } else if (e.key === 'Escape' || e.key === '\\') { e.preventDefault(); cmdClose(); } });
cmdEl.addEventListener('click', e => {
  const b = e.target.closest('[data-cmdq]'); if (!b) return; const [t, v] = b.dataset.cmdq.split(':');
  if (t === 'b') { const bb = myBoosts().find(x => x.id === v); if (bb) cmdSetBoost(bb, !isOn(v)); } else if (t === 'm') cmdRun('music ' + v); else if (t === 'w') cmdRun('weapon ' + v); else if (t === 'l') cmdRun('lobby ' + v);
  cmdQuickRender(); $('#cmdIn').focus();
});

/* ---------------- Practice bots (fake players, only you see them) ---------------- */
const bots = [];
const BOT_NAMES = ['Pixel', 'Nova', 'Biscuit', 'Zigzag', 'Echo', 'Mango', 'Turbo', 'Pebble', 'Comet', 'Waffles', 'Ziggy', 'Bubbles', 'Maple', 'Rocket', 'Sprout', 'Jinx'];
const pickRand = a => a[Math.floor(Math.random() * a.length)];
const botHit = (sc, x, y) => (SC[sc].solids || []).some(s => Math.hypot(x - clamp(x, s[0], s[0] + s[2]), y - clamp(y, s[1], s[1] + s[3])) < P.r * 0.8 + 6);
function botSpot(sc) { for (let i = 0; i < 60; i++) { const x = 60 + Math.random() * (W - 120), y = 80 + Math.random() * (H - 160); if (!botHit(sc, x, y)) return [x, y]; } return [480, 440]; }
function spawnBot() {
  if (bots.length >= 6) { toast('That\u2019s plenty of bots (max 6)'); return; }
  const free = BOT_NAMES.filter(n => !bots.some(b => b.name === n)), [x, y] = botSpot(scene);
  const eq = { color: pickRand(COLOR_HEX) };
  for (const k in EQV) if (k !== 'color' && Math.random() < 0.5) eq[k] = pickRand(EQV[k]);
  bots.push({ good: Math.random() < 0.5, name: pickRand(free.length ? free : BOT_NAMES), scene, x, y, tx: x, ty: y, wait: Math.random() * 2, look: 1, moving: 0, t: Math.random() * 9, eq });
}
const SCENE_NAMES = { neighborhood2: 'East houses', neighborhood3: 'Far East houses', casino: 'Casino', parking: 'Parking lot', park: 'Park', neighborhood: 'Neighborhood', hub: 'Plaza', forest: 'Forest', beach: 'Beach', arcade: 'Arcade', stadium: 'Stadium' };
const BOT_EXITS = { // where a bot walks to leave an area, and where it shows up on the other side
  hub: [{ to: 'forest', x: 185, y: 566, sx: 480, sy: 70 }, { to: 'beach', x: 775, y: 566, sx: 480, sy: 70 }, { to: 'arcade', x: 950, y: 286, sx: 45, sy: 286 }, { to: 'stadium', x: 10, y: 286, sx: 915, sy: 286 }],
  forest: [{ to: 'hub', x: 480, y: 12, sx: 185, sy: 525 }], beach: [{ to: 'hub', x: 480, y: 12, sx: 775, sy: 525 }],
  arcade: [{ to: 'hub', x: 480, y: 586, sx: 900, sy: 286 }], stadium: [{ to: 'hub', x: 480, y: 586, sx: 60, sy: 286 }]
};
let lastHeard = 0;
function botSay(b, i) { b.text = PHRASES[i]; b.t2 = 3.5; }
function botUpdate(dt) {
  if (me.sid !== lastHeard) { lastHeard = me.sid; // bots answer a greeting now and then
    const reply = { 0: [1, 0], 1: [0, 1], 2: [2], 3: [5], 4: [5, 6] }[me.say];
    if (reply) for (const b of bots) if (b.scene === scene && Math.random() < 0.7) setTimeout(() => botSay(b, pickRand(reply)), 700 + Math.random() * 1200);
  }
  for (const b of bots) {
    b.t += dt; if (b.t2 > 0) b.t2 -= dt;
    if (b.scene === scene && Math.random() < dt / 9) botSay(b, pickRand([0, 1, 5, 6, 7, 8, 9]));
    // every so often a bot decides to visit another area, walks to the exit and appears over there
    if (!b.go) { b.nextTrip = (b.nextTrip === undefined ? 12 + Math.random() * 20 : b.nextTrip) - dt; if (b.nextTrip <= 0) { b.go = pickRand(BOT_EXITS[b.scene]); b.stuck = 0; [b.tx, b.ty] = [b.go.x, b.go.y]; b.wait = 0; } }
    if (b.go) {
      const dx = b.go.x - b.x, dy = b.go.y - b.y, d = Math.hypot(dx, dy);
      if (d < 14 || b.stuck > 3) { // arrived at the exit (or stuck behind something): cross over
        b.scene = b.go.to; b.x = b.go.sx; b.y = b.go.sy; b.go = null; b.nextTrip = 20 + Math.random() * 30; b.wait = 1 + Math.random() * 2; b.moving = 0; b.tx = b.x; b.ty = b.y;
        if (b.scene === scene) setTimeout(() => botSay(b, pickRand([0, 1])), 600); // waves hello when it walks into your area
        continue;
      }
      const sp = 110, sx = dx / d * sp * dt, sy = dy / d * sp * dt; let moved = false;
      if (!botHit(b.scene, b.x + sx, b.y)) { b.x += sx; moved = true; } if (!botHit(b.scene, b.x, b.y + sy)) { b.y += sy; moved = true; }
      b.stuck = moved ? 0 : b.stuck + dt; b.moving = moved ? 1 : 0; if (Math.abs(dx) > 2) b.look = Math.sign(dx);
      continue;
    }
    if (b.wait > 0) { b.wait -= dt; b.moving = 0; if (b.wait <= 0) [b.tx, b.ty] = botSpot(b.scene); continue; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    if (d < 6) { b.wait = 1 + Math.random() * 3; b.moving = 0; continue; }
    const sp = 90, nx = b.x + dx / d * sp * dt, ny = b.y + dy / d * sp * dt;
    if (botHit(b.scene, nx, ny)) { b.wait = 0.2; b.moving = 0; continue; } // bumped into something: pick another spot
    b.x = nx; b.y = ny; b.moving = 1; if (Math.abs(dx) > 2) b.look = Math.sign(dx);
  }
}
const qc = $('#quickchat'); let qcTab = 'chat';
const hintSet = t => { const h = document.getElementById('emHint'); if (h) h.textContent = t; };
function qcRender() {
  qc.innerHTML = ''; qc.className = 'qc' + (qcTab === 'emote' ? ' qe' : '');
  const bar = document.createElement('div'); bar.style.cssText = 'grid-column:1/-1;display:flex;gap:6px';
  [['chat', 'Phrases'], ['emote', 'Emotes']].forEach(([k, label]) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'flex:1;' + (qcTab === k ? 'outline:2px solid #ffd23f' : 'opacity:.75'); b.addEventListener('click', () => { qcTab = k; qcRender(); }); bar.appendChild(b); });
  qc.appendChild(bar);
  if (qcTab === 'emote') { const hint = document.createElement('div'); hint.id = 'emHint'; hint.style.cssText = 'grid-column:1/-1;text-align:center;font-weight:800;min-height:20px;color:#ffd23f'; hint.textContent = 'Hover over an emote to see its name'; qc.appendChild(hint); }
  (qcTab === 'chat' ? PHRASES : EMOTES).forEach((t, n) => { const i = qcTab === 'chat' ? n : PHRASES.length + n; const b = document.createElement('button'); b.textContent = t; if (qcTab === 'emote') { b.title = EMOTE_NAMES[n]; b.setAttribute('aria-label', EMOTE_NAMES[n]); b.addEventListener('mouseenter', () => { hintSet(EMOTE_NAMES[n]); }); b.addEventListener('focus', () => { hintSet(EMOTE_NAMES[n]); }); } b.addEventListener('click', () => { sayPhrase(i); document.querySelector('canvas').focus(); }); qc.appendChild(b); });
}
qcRender();
$('#botBtn').addEventListener('click', () => { spawnBot(); const c = $('#canvas') || document.querySelector('canvas'); c && c.focus(); });
$('#botClr').addEventListener('click', () => { bots.length = 0; });

/* ---- Bot screen share: see a bot's (made-up) screen. Bots are fake, so this is generated, not real. ---- */
const ACTS_GOOD = ['chasing a high score', 'collecting shells', 'opening chests', 'winning a minigame', 'stacking up points', 'hanging out with you'];
const ACTS_BAD = ['losing a minigame', 'wandering lost', 'popping its bubble', 'just standing around', 'running out of lives', 'missing every pitch'];
const botActs = b => b.good ? ACTS_GOOD : ACTS_BAD;
let bsOpen = null; const bsc = $('#bsc'), bsx = bsc.getContext('2d');
function refreshBotList() {
  const el = $('#botlist'); el.innerHTML = '';
  if (!bots.length) { el.textContent = 'No bots yet. Press "Spawn a bot" in the Controls below first.'; return; }
  bots.forEach(b => { const x = document.createElement('button'); x.textContent = '\uD83D\uDCFA Watch ' + b.name + '\u2019s screen'; x.addEventListener('click', () => openBotScreen(b)); el.appendChild(x); });
}
function openBotScreen(b) {
  if (!b.fake) b.fake = { pts: 400 + Math.floor(Math.random() * 19000), rate: b.good ? 2.5 + Math.random() * 2 : 0.2 + Math.random() * 0.8, act: pickRand(botActs(b)), next: 6 };
  bsOpen = b; $('#bscreen').classList.add('open'); $('#bsTitle').textContent = '\uD83D\uDCFA Screen share \u2014 ' + b.name + ' (a bot)';
}
function closeBotScreen() { bsOpen = null; $('#bscreen').classList.remove('open'); }
$('#bsClose').addEventListener('click', closeBotScreen);
function drawBotScreen(dt) {
  const b = bsOpen; if (!b) return;
  if (!bots.includes(b)) return closeBotScreen();
  const f = b.fake; f.pts += f.rate * dt; if (b.go) f.act = 'heading to the ' + SCENE_NAMES[b.go.to]; else if (f.act.startsWith('heading')) f.next = 0; f.next -= dt; if (f.next <= 0) { f.act = pickRand(botActs(b)); f.next = 6 + Math.random() * 6; }
  ctx = bsx; try {
    SC[b.scene].draw();
    const ents = [], me2 = Object.assign(meLook(), { t: P.t, moving: 0, look: b.x > W / 2 ? 1 : -1 });
    const yx = clamp(b.x + (b.x < W - 140 ? 70 : -70), 40, W - 40), yy = clamp(b.y + 8, 60, H - 40);
    for (const o of bots) if (o.scene === b.scene && o !== b) ents.push({ y: o.y, f: () => { drawBlob(bsx, o.x, o.y, P.r, { skin: o.eq.skin, hat: o.eq.hat, glasses: o.eq.glasses, shirt: o.eq.shirt, feet: o.eq.feet, col: o.eq.color, t: o.t, moving: o.moving, look: o.look }); shadowTxt(o.name, o.x, o.y - 42, 13, '#fff'); } });
    ents.push({ y: yy, f: () => { drawBlob(bsx, yx, yy, P.r, Object.assign(me2, { look: yx > b.x ? -1 : 1 })); shadowTxt(S.name || 'You', yx, yy - 42, 13, '#ffd23f'); } });
    ents.push({ y: b.y, f: () => { drawBlob(bsx, b.x, b.y, P.r, { skin: b.eq.skin, hat: b.eq.hat, glasses: b.eq.glasses, shirt: b.eq.shirt, feet: b.eq.feet, col: b.eq.color, t: b.t, moving: b.moving, look: b.look }); shadowTxt(b.name, b.x, b.y - 42, 13, '#fff'); drawBubble(b.text, b.x, b.y - 66, b.t2); } });
    ents.sort((p, q) => p.y - q.y).forEach(e => e.f());
    rr(14, 12, 520, 34, 17, '#000c', '#ff5d6c'); txt('\u25CF LIVE  ' + b.name + ' is ' + f.act + '  \u00B7  ' + SCENE_NAMES[b.scene], 28, 29, 15, '#fff', 'left');
    rr(W - 230, 12, 216, 56, 12, '#000c', '#ffd23f'); txt('AFK POINTS', W - 122, 28, 12, '#ffd23f'); txt(Math.floor(f.pts).toLocaleString(), W - 122, 52, 22, '#fff');
    rr(W - 230, 76, 216, 34, 12, b.good ? '#1e8e4e' : '#a5222f', '#fff'); txt(b.good ? '\u2714 DOING GOOD' : '\u2716 DOING BAD', W - 122, 93, 17, '#fff');
  } finally { ctx = mainCtx; }
}
/* ---- Neon Pink power: press K, scroll the whole world, click to teleport ---- */
const TP_POS = { stadium: [0, 0], hub: [1, 0], arcade: [2, 0], forest: [0, 1], beach: [2, 1], neighborhood: [0, 2], neighborhood2: [1, 2], neighborhood3: [2, 2], park: [0, 3], parking: [1, 3], casino: [2, 3] }, TP_GAP = 30, TP_S = 0.6;
const TP_WW = 3 * W + 2 * TP_GAP, TP_WH = 4 * H + 3 * TP_GAP, TP_VW = W / TP_S, TP_VH = H / TP_S;
const tpc = $('#tpc'), tpx = tpc.getContext('2d'); let tpOpen = false, tpImgs = null, tpCam = { x: 0, y: 0 }, tpMouse = null, tpDrag = null;
const tpAllowed = () => scene !== 'jail' && rainbowOn() || triOn() || (S.color === '#ff2bd6' && !!S.owned['col_#ff2bd6']);
const tpTile = n => [TP_POS[n][0] * (W + TP_GAP), TP_POS[n][1] * (H + TP_GAP)];
function openTeleport() {
  tpImgs = {};
  for (const n in TP_POS) { const o = document.createElement('canvas'); o.width = W; o.height = H; ctx = o.getContext('2d'); const s0 = scene; scene = n; try { SC[n].draw(); } finally { scene = s0; ctx = mainCtx; } tpImgs[n] = o; }
  const known = !!TP_POS[scene], [tx, ty] = tpTile(known ? scene : 'hub'), px = known ? P.x : W / 2, py = known ? P.y : H / 2; tpCam.x = clamp(tx + px - TP_VW / 2, 0, TP_WW - TP_VW); tpCam.y = clamp(ty + py - TP_VH / 2, 0, TP_WH - TP_VH);
  keys = {}; tpOpen = true; $('#tp').classList.add('open');
}
function closeTeleport() { tpOpen = false; $('#tp').classList.remove('open'); keys = {}; cv.focus(); }
function tpUpdate(dt) {
  if (!tpOpen) return;
  const sp = 900 * dt; tpCam.x += ((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)) * sp; tpCam.y += ((keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)) * sp;
  tpCam.x = clamp(tpCam.x, 0, TP_WW - TP_VW); tpCam.y = clamp(tpCam.y, 0, TP_WH - TP_VH);
  tpx.fillStyle = '#0b0912'; tpx.fillRect(0, 0, W, H);
  for (const n in TP_POS) {
    const [tx, ty] = tpTile(n), dx = (tx - tpCam.x) * TP_S, dy = (ty - tpCam.y) * TP_S; if (dx > W || dy > H || dx + W * TP_S < 0 || dy + H * TP_S < 0) continue;
    tpx.drawImage(tpImgs[n], dx, dy, W * TP_S, H * TP_S); tpx.strokeStyle = '#ff2bd6'; tpx.lineWidth = 3; tpx.strokeRect(dx, dy, W * TP_S, H * TP_S);
    tpx.font = 'bold 22px "Trebuchet MS", sans-serif'; tpx.textAlign = 'left'; tpx.textBaseline = 'top'; tpx.fillStyle = '#000b'; tpx.fillRect(dx + 8, dy + 8, tpx.measureText(SCENE_NAMES[n]).width + 16, 32); tpx.fillStyle = '#ff7be8'; tpx.fillText(SCENE_NAMES[n], dx + 16, dy + 12);
    if (n === scene) { const hx = dx + P.x * TP_S, hy = dy + P.y * TP_S; tpx.fillStyle = '#ffd23f'; tpx.beginPath(); tpx.arc(hx, hy, 9, 0, 7); tpx.fill(); tpx.strokeStyle = '#000'; tpx.lineWidth = 2; tpx.stroke(); tpx.fillStyle = '#fff'; tpx.font = 'bold 13px sans-serif'; tpx.textAlign = 'center'; tpx.fillText('You', hx, hy - 24); }
  }
  if (tpMouse) { tpx.strokeStyle = '#fff'; tpx.lineWidth = 2; tpx.beginPath(); tpx.arc(tpMouse.x, tpMouse.y, 14, 0, 7); tpx.moveTo(tpMouse.x - 20, tpMouse.y); tpx.lineTo(tpMouse.x + 20, tpMouse.y); tpx.moveTo(tpMouse.x, tpMouse.y - 20); tpx.lineTo(tpMouse.x, tpMouse.y + 20); tpx.stroke(); }
}
function tpTeleport(mx, my) {
  const wx = tpCam.x + mx / TP_S, wy = tpCam.y + my / TP_S;
  for (const n in TP_POS) { const [tx, ty] = tpTile(n), x = wx - tx, y = wy - ty;
    if (x >= 0 && x <= W && y >= 0 && y <= H) {
      const cx = clamp(x, P.r, W - P.r), cy = clamp(y, P.r, H - P.r);
      if ((SC[n].solids || []).some(sd => Math.hypot(cx - clamp(cx, sd[0], sd[0] + sd[2]), cy - clamp(cy, sd[1], sd[1] + sd[3])) < P.r * 0.8)) { toast('Can\u2019t teleport there \u2014 something is in the way'); return; }
      closeTeleport(); if (scene === 'lab' && typeof leaveLab === 'function') leaveLab(); visiting = null; goto(n, cx, cy); toast('Teleported to the ' + SCENE_NAMES[n] + '!'); return;
    } }
}
const tpPos = e => { const r = tpc.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
tpc.addEventListener('pointerdown', e => { tpDrag = { ...tpPos(e), cx: tpCam.x, cy: tpCam.y, moved: false }; tpc.setPointerCapture(e.pointerId); });
tpc.addEventListener('pointermove', e => { const p = tpPos(e); tpMouse = p; if (!tpDrag) return; const dx = p.x - tpDrag.x, dy = p.y - tpDrag.y; if (Math.hypot(dx, dy) > 8) tpDrag.moved = true; if (tpDrag.moved) { tpCam.x = clamp(tpDrag.cx - dx / TP_S, 0, TP_WW - TP_VW); tpCam.y = clamp(tpDrag.cy - dy / TP_S, 0, TP_WH - TP_VH); } });
tpc.addEventListener('pointerup', e => { const d = tpDrag; tpDrag = null; if (d && !d.moved) { const p = tpPos(e); tpTeleport(p.x, p.y); } });
tpc.addEventListener('pointerleave', () => { tpMouse = null; });
tpc.addEventListener('wheel', e => { e.preventDefault(); tpCam.x = clamp(tpCam.x + (e.shiftKey ? e.deltaY : e.deltaX) / TP_S, 0, TP_WW - TP_VW); tpCam.y = clamp(tpCam.y + (e.shiftKey ? 0 : e.deltaY) / TP_S, 0, TP_WH - TP_VH); }, { passive: false });
$('#tpClose').addEventListener('click', closeTeleport);
/* ---- Music Box Hat: tunes only YOU hear (9 = play/pause, 0 = next tune). Original compositions in popular styles, made right in code. ---- */
const MUSIC = (() => {
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const P = str => str.trim().split(/\s+/).map(t => t === '.' ? null : t.split('+').map(midi));
  const bars = (...b) => P(b.join(' '));
  const TUNES = [
    { title: 'Midnight Groove', artist: 'The Velvet Funk Co.', style: 'Funk', bpm: 100, tracks: [
      { wave: 'sawtooth', vol: 0.20, len: 1.4, lp: 700, pat: bars('E2 . E2 . . E3 . E2 . . G2 . A2 . B2 .', 'A2 . A2 . . A3 . A2 . . C3 . D3 . E3 .', 'E2 . E2 . . E3 . E2 . . G2 . A2 . B2 .', 'D3 . D3 . . D3 . A2 . . B2 . C3 . D3 .') },
      { wave: 'square', vol: 0.07, len: 1, lp: 2600, pat: bars('. . E4+G4+B4+D5 . . . E4+G4+B4+D5 . . . E4+G4+B4+D5 . . . E4+G4+B4+D5 .', '. . A3+C4+E4+G4 . . . A3+C4+E4+G4 . . . A3+C4+E4+G4 . . . A3+C4+E4+G4 .', '. . E4+G4+B4+D5 . . . E4+G4+B4+D5 . . . E4+G4+B4+D5 . . . E4+G4+B4+D5 .', '. . D4+F4+A4+C5 . . . D4+F4+A4+C5 . . . D4+F4+A4+C5 . . . D4+F4+A4+C5 .') },
      { wave: 'triangle', vol: 0.16, len: 2, lp: 3000, pat: bars('. . . . B4 . . D5 . B4 . A4 . . G4 .', '. . . . E5 . . D5 . C5 . A4 . . . .', '. . . . B4 . . D5 . B4 . A4 . . G4 .', '. . . . F5 . . E5 . D5 . C5 . A4 G4 .') }],
      drums: { k: [0, 6, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hv: 0.5 } },
    { title: 'Pixel Parade', artist: '8-Bit Sunrise', style: 'Chiptune', bpm: 150, tracks: [
      { wave: 'square', vol: 0.10, len: 0.9, pat: bars('C5 E5 G5 E5 C5 E5 G5 E5 D5 F5 A5 F5 D5 F5 A5 F5', 'E5 G5 B5 G5 E5 G5 B5 G5 C5 E5 G5 E5 C5 E5 G5 C6', 'C5 E5 G5 E5 C5 E5 G5 E5 D5 F5 A5 F5 D5 F5 A5 F5', 'G4 B4 D5 B4 G4 B4 D5 G5 C5 . E5 . G5 . C6 .') },
      { wave: 'triangle', vol: 0.30, len: 1.8, pat: bars('C3 . C3 . G2 . G2 . A2 . A2 . F2 . F2 .', 'E2 . E2 . G2 . G2 . C3 . C3 . C3 . G2 .', 'C3 . C3 . G2 . G2 . A2 . A2 . F2 . F2 .', 'G2 . G2 . G2 . G2 . C3 . . . C3 . . .') }],
      drums: { k: [0, 8], s: [4, 12], h: [2, 6, 10, 14], hv: 0.35, noisy: true } },
    { title: 'Slow Tide', artist: 'Lo-Fi Harbor', style: 'Chill', bpm: 78, tracks: [
      { wave: 'triangle', vol: 0.11, len: 14, att: 0.06, lp: 1400, pat: bars('F3+A3+C4+E4 . . . . . . . . . . . . . . .', 'E3+G3+B3+D4 . . . . . . . . . . . . . . .', 'D3+F3+A3+C4 . . . . . . . . . . . . . . .', 'C3+E3+G3+B3 . . . . . . . . . . . . . . .') },
      { wave: 'sine', vol: 0.15, len: 3, att: 0.02, pat: bars('. . . . C5 . . E5 . . D5 . . . . .', '. . . . B4 . . D5 . . C5 . . . . .', '. . A4 . . . C5 . . . . . A4 . . .', '. . . . G4 . . B4 . . . . C5 . . .') },
      { wave: 'sine', vol: 0.28, len: 3, pat: bars('F2 . . . . . F2 . . . . . . . . .', 'E2 . . . . . E2 . . . . . . . . .', 'D2 . . . . . D2 . . . . . . . . .', 'C2 . . . . . C2 . . . . . . . . .') }],
      drums: { k: [0, 10], s: [8], h: [2, 6, 10, 14], hv: 0.25, soft: true } },
    { title: 'Warm Blanket', artist: 'Cozy Corner', style: 'Cozy', bpm: 66, tracks: [
      { wave: 'sine', vol: 0.20, len: 3, pat: bars('D4 F#4 A4 D5 A4 F#4 D4 F#4 G4 B4 D5 G5 D5 B4 G4 B4', 'A3 C#4 E4 A4 E4 C#4 A3 C#4 B3 D4 F#4 B4 F#4 D4 B3 D4', 'D4 F#4 A4 D5 A4 F#4 D4 F#4 G4 B4 D5 G5 D5 B4 G4 B4', 'G4 B4 D5 B4 A4 C#5 E5 C#5 D5 . . . . . . .') },
      { wave: 'triangle', vol: 0.07, len: 16, att: 0.4, lp: 900, pat: bars('D3+A3+F#4 . . . . . . . . . . . . . . .', 'A2+E3+C#4 . . . . . . . . . . . . . . .', 'G2+D3+B3 . . . . . . . . . . . . . . .', 'A2+E3+C#4 . . . . . . . . . . . . . . .') }],
      drums: {} },
    { title: 'Good Morning Loop', artist: 'Daily Beats', style: 'Daily music', bpm: 112, tracks: [
      { wave: 'triangle', vol: 0.30, len: 2, pat: bars('G2 . . G2 . . D3 . G2 . . G2 . . D3 .', 'C3 . . C3 . . G3 . C3 . . C3 . . G3 .', 'G2 . . G2 . . D3 . G2 . . G2 . . D3 .', 'D3 . . D3 . . A3 . D3 . . D3 . D3 A3 .') },
      { wave: 'square', vol: 0.06, len: 1, lp: 2200, pat: bars('. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 .', '. . C4+E4+G4 . . . C4+E4+G4 . . . C4+E4+G4 . . . C4+E4+G4 .', '. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 .', '. . D4+F#4+A4 . . . D4+F#4+A4 . . . D4+F#4+A4 . . . D4+F#4+A4 .') },
      { wave: 'triangle', vol: 0.20, len: 2, pat: bars('B4 . D5 . E5 D5 . B4 . . A4 . B4 . . .', 'C5 . E5 . G5 E5 . C5 . . D5 . C5 . . .', 'B4 . D5 . E5 D5 . B4 . . A4 . G4 . . .', 'A4 . C5 . D5 . F#5 . D5 . . . . . . .') }],
      drums: { k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], hv: 0.4 } },
    { title: 'Skip Ahead', artist: 'Fast Forward', style: 'Fast forward', bpm: 200, tracks: [
      { wave: 'sawtooth', vol: 0.07, len: 0.8, lp: 4500, pat: bars('C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6 D6 E6 G6 A6 C7', 'A3 C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6 D6 E6 G6 A6', 'D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6 E6 F#6 A6 B6 D7', 'G3 B3 D4 G4 B4 D5 G5 B5 D6 G6 B6 D7 G6 D6 B5 G5') },
      { wave: 'square', vol: 0.22, len: 0.9, lp: 900, pat: bars('C2 . C2 . C2 . C2 . C2 . C2 . C2 . C2 .', 'A1 . A1 . A1 . A1 . A1 . A1 . A1 . A1 .', 'D2 . D2 . D2 . D2 . D2 . D2 . D2 . D2 .', 'G1 . G1 . G1 . G1 . G1 . G1 . G1 . G1 .') }],
      drums: { k: [0, 4, 8, 12], s: [4, 12], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hv: 0.25 } }
  ];
  /* Tapple Fusic: 40 terrible songs, on purpose */
  (function composeBad() {
    let seed = 666; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const A = ['Buffering', 'Laggy', 'Glitchy', 'Off-Key', 'Skipping', 'Crunchy', 'Dial-Up', 'Broken', 'Scratched', 'Frozen', 'Static', 'Error 404', 'Low Battery', 'Out of Tune', 'Rusty', 'Wobbly', 'Soggy', 'Corrupted', 'Loading', 'Lost Signal'];
    const B = ['Lullaby', 'Disco', 'Blues', 'Symphony', 'Banger', 'Anthem', 'Waltz', 'Jam', 'Remix', 'Ballad', 'Polka', 'Beat', 'Song', 'Opera', 'Funk', 'Rap', 'Concerto', 'Jingle', 'Ringtone', 'Lofi'];
    const ART = ['DJ Buffering', 'The Skipping CDs', 'Lil Lag', 'MC Glitch', 'Tapple Orchestra', 'The Dropped Frames', 'Captain Crash', 'Wi-Fi Wanda', 'Sir Static', 'The Dead Pixels', 'Pat & the Packets', 'Buffer Bob'];
    const used = new Set(TUNES.map(t => t.title));
    for (let k = 0; k < 40; k++) {
      let title; do { title = pick(A) + ' ' + pick(B); } while (used.has(title)); used.add(title);
      const key = ri(0, 11), mk = (len, lo, hi, dens) => Array.from({ length: len }, () => rnd() < dens ? [ri(lo, hi) + key] : null);
      TUNES.push({ title, artist: pick(ART), style: pick(['Laggy', 'Glitchy', 'Off-key', 'Buffering', 'Crunchy']), bad: true, bpm: ri(70, 190), tracks: [
        { wave: pick(['square', 'sawtooth']), vol: 0.2, len: 1.5, lp: 0, pat: mk(64, 24, 48, 0.55) },
        { wave: pick(['sawtooth', 'square', 'triangle']), vol: 0.13, len: pick([0.6, 1.2, 3]), pat: mk(64, 60, 90, 0.6) },
        { wave: 'square', vol: 0.06, len: 2, pat: mk(64, 70, 100, 0.25) }], drums: { k: [0, ri(1, 7), 8 + ri(0, 4)], s: [ri(3, 6), 12], h: rnd() < 0.5 ? [1, 2, 5, 7, 9, 10, 13, 14, 15] : [], hv: 0.5, noisy: true } });
    }
  })();
  /* Totitiy: 48 more made-up songs, written by a little seeded composer (same songs every time) */
  (function composeMore() {
    let seed = 20240607;
    const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], penta: [0, 2, 4, 7, 9] };
    const D4 = { k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], hv: 0.4 };
    const STY = [
      { n: 'Pop', sc: 'major', bpm: [104, 124], w: ['triangle', 'square'], mw: ['triangle', 'sine'], dr: D4, dens: 0.55 },
      { n: 'Chill', sc: 'dorian', bpm: [70, 86], w: ['sine', 'triangle'], mw: ['sine'], dr: { k: [0, 10], s: [8], h: [2, 6, 10, 14], hv: 0.25, soft: true }, dens: 0.35 },
      { n: 'Funk', sc: 'dorian', bpm: [96, 112], w: ['sawtooth', 'square'], mw: ['triangle'], dr: { k: [0, 6, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hv: 0.45 }, dens: 0.6 },
      { n: 'Chiptune', sc: 'major', bpm: [136, 168], w: ['square'], mw: ['square'], dr: { k: [0, 8], s: [4, 12], h: [2, 6, 10, 14], hv: 0.3, noisy: true }, dens: 0.8 },
      { n: 'Dance', sc: 'minor', bpm: [120, 132], w: ['sawtooth', 'square'], mw: ['square', 'sawtooth'], dr: { k: [0, 4, 8, 12], s: [4, 12], h: [2, 6, 10, 14], hv: 0.5 }, dens: 0.7 },
      { n: 'Lullaby', sc: 'penta', bpm: [56, 68], w: ['sine'], mw: ['sine', 'triangle'], dr: {}, dens: 0.25 },
      { n: 'Spooky', sc: 'minor', bpm: [78, 96], w: ['sawtooth'], mw: ['triangle', 'sine'], dr: { k: [0, 8], s: [12], h: [4, 12], hv: 0.2, soft: true }, dens: 0.4 },
      { n: 'Epic', sc: 'minor', bpm: [118, 140], w: ['sawtooth', 'triangle'], mw: ['square', 'sawtooth'], dr: { k: [0, 3, 8, 11], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hv: 0.4 }, dens: 0.65 },
      { n: 'Jazzy', sc: 'dorian', bpm: [88, 108], w: ['triangle'], mw: ['triangle', 'sine'], dr: { k: [0, 10], s: [4, 12], h: [0, 3, 6, 8, 11, 14], hv: 0.3, soft: true }, dens: 0.5 },
      { n: 'Space', sc: 'lydian', bpm: [64, 82], w: ['sine', 'triangle'], mw: ['sine', 'square'], dr: { k: [0], h: [8], hv: 0.18, soft: true }, dens: 0.3 },
      { n: 'Party', sc: 'major', bpm: [124, 140], w: ['square', 'triangle'], mw: ['square', 'sawtooth'], dr: { k: [0, 4, 8, 12], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], hv: 0.45 }, dens: 0.75 },
      { n: 'Acoustic', sc: 'penta', bpm: [84, 100], w: ['triangle'], mw: ['triangle', 'sine'], dr: { k: [0, 8], s: [12], h: [4, 12], hv: 0.2, soft: true }, dens: 0.45 }
    ];
    const ADJ = ['Sleepy', 'Bouncy', 'Cosmic', 'Sparkly', 'Wobbly', 'Golden', 'Secret', 'Fuzzy', 'Turbo', 'Midnight', 'Sunny', 'Giggly', 'Frosty', 'Jelly', 'Neon', 'Tiny', 'Mighty', 'Silly', 'Dreamy', 'Rocket', 'Cheesy', 'Wild', 'Lazy', 'Super', 'Magic', 'Bubbly', 'Crispy', 'Funky', 'Royal', 'Lucky'];
    const NOUN = ['Waffles', 'Dragon', 'Parade', 'Cloud', 'Pancake', 'Robot', 'Jungle', 'Pizza', 'Comet', 'Marshmallow', 'Island', 'Dino', 'Castle', 'Pirate', 'Sneakers', 'Volcano', 'Moon', 'Taco', 'Penguin', 'Disco', 'Treehouse', 'Ninja', 'Nacho', 'Unicorn', 'Bubble', 'Blob', 'Rainbow', 'Thunder', 'Cupcake', 'Spaceship'];
    const ART = ['DJ Blobby', 'The Wobble Crew', 'Captain Crunch-Time', 'Lil Marshmallow', 'The Sneaky Snails', 'MC Pancake', 'Princess Pixel', 'The Fuzzy Dice', 'Professor Beat', 'Banana Orchestra', 'Sir Hops-a-Lot', 'The Moon Mice', 'Dino Disco Club', 'Aunt Echo', 'The Jelly Beans', 'Cosmo & the Comets'];
    const PROG = [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4], [0, 3, 4, 3], [0, 2, 5, 4], [0, 5, 1, 4], [0, 3, 5, 4]];
    const BASSP = [[0, 4, 8, 12], [0, 3, 6, 8, 11, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 6, 8, 14], [0, 8], [0, 4, 8, 10, 12]];
    const used = new Set(TUNES.map(t => t.title));
    for (let si = 0; si < STY.length; si++) for (let k = 0; k < 4; k++) {
      const st = STY[si], sc = SC[st.sc], sc7 = st.sc === 'penta' ? SC.major : sc, n = sc.length, n7 = sc7.length;
      let title; do { title = pick(ADJ) + ' ' + pick(NOUN); } while (used.has(title)); used.add(title);
      const key = ri(0, 11), prog = pick(PROG), bp = pick(BASSP);
      const deg = (d, S, N) => 12 * Math.floor(d / N) + S[((d % N) + N) % N];
      const bass = [], pad = [], mel = [];
      for (let bar = 0; bar < 4; bar++) {
        const root = prog[bar], rb = 36 + key + deg(root, sc7, n7), ch = [0, 2, 4].map(o => 60 + key + deg(root + o, sc7, n7));
        const b = new Array(16).fill(null), p = new Array(16).fill(null);
        bp.forEach(x => { b[x] = [rb + (x === 8 && rnd() < 0.3 ? 7 : 0)]; }); p[0] = ch; if (st.dens > 0.5) p[8] = ch;
        bass.push(...b); pad.push(...p);
      }
      let d = ri(2, 4); const mA = [];
      for (let bar = 0; bar < 2; bar++) for (let i = 0; i < 16; i++) {
        const strong = i % 4 === 0; let m = null;
        if (rnd() < (strong ? st.dens + 0.25 : st.dens * 0.6)) { d += pick([-2, -1, -1, 0, 1, 1, 2]); d = Math.max(0, Math.min(n * 2 - 1, d)); m = [72 + key + deg(d, sc, n)]; }
        mA.push(m);
      }
      const mB = mA.map((m, i) => (i > 26 && rnd() < 0.7) ? [72 + key + deg(ri(0, n * 2 - 1), sc, n)] : m);
      mel.push(...mA, ...mB);
      TUNES.push({ title, artist: pick(ART), style: st.n, bpm: ri(st.bpm[0], st.bpm[1]), tracks: [
        { wave: pick(st.w), vol: 0.24, len: 1.7, lp: 900, pat: bass },
        { wave: 'triangle', vol: 0.07, len: st.n === 'Lullaby' || st.n === 'Space' ? 14 : 7, att: 0.05, lp: 1800, pat: pad },
        { wave: pick(st.mw), vol: 0.14, len: st.n === 'Chiptune' ? 0.9 : 2, lp: st.n === 'Chiptune' ? 0 : 3200, pat: mel }], drums: st.dr });
    }
  })();
  let stutter = 0, stutterAt = 0;
  let ac = null, master = null, noise = null, on = false, idx = 0, step = 0, nextT = 0, timer = null, onchange = () => {};
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = 0.55; master.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function note(t, m, dur, T, cents) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = T.wave; o.frequency.value = hz(m); if (cents) o.detune.value = cents;
    const att = T.att || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(T.vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(att + 0.03, dur));
    let out = o; if (T.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = T.lp; o.connect(f); out = f; }
    out.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function drum(t, kind, v, tune) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true;
    if (kind === 's') { f.type = 'bandpass'; f.frequency.value = tune.soft ? 1200 : 1900; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (tune.soft ? 0.12 : 0.16)); }
    else { f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); }
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.2);
  }
  function schedule() {
    const T = TUNES[idx], sd = 60 / T.bpm / 4, bad = !!T.bad;
    while (nextT < ac.currentTime + 0.2) {
      let ps = step, wob = 1; // Tapple Fusic songs are LAGGY and GLITCHY: they stutter, drop notes, play wrong notes and speed up and slow down
      if (bad) { if (stutter > 0) { ps = stutterAt; stutter--; } else if (Math.random() < 0.08) { stutter = 2 + Math.floor(Math.random() * 6); stutterAt = step; } wob = Math.random() < 0.12 ? 1 + Math.random() * 1.5 : 1 + (Math.random() - 0.5) * 0.3; if (Math.random() < 0.05) drum(nextT, Math.random() < 0.5 ? 's' : 'h', 0.7, { soft: false }); }
      for (const tr of T.tracks) { const p = tr.pat[ps % tr.pat.length]; if (p) { if (bad && Math.random() < 0.12) continue; for (const m of p) note(nextT, bad && Math.random() < 0.14 ? m + Math.floor(Math.random() * 11) - 5 : m, sd * tr.len, tr, bad ? (Math.random() < 0.3 ? Math.floor(Math.random() * 120) - 60 : Math.floor(Math.random() * 40) - 20) : 0); } }
      const D = T.drums, st = step % 16, k = D.noisy ? 0.5 : 0.8;
      if (D.k && D.k.includes(st)) drum(nextT, 'k', k, D); if (D.s && D.s.includes(st)) drum(nextT, 's', D.soft ? 0.18 : 0.28, D); if (D.h && D.h.includes(st)) drum(nextT, 'h', D.hv || 0.3, D);
      step++; nextT += sd * wob;
    }
  }
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };
  const api = {
    get on() { return on; }, get tune() { return TUNES[idx]; }, get idx() { return idx; }, get list() { return TUNES; },
    select(i) { idx = ((i % TUNES.length) + TUNES.length) % TUNES.length; step = 0; if (ac) nextT = ac.currentTime + 0.08; if (!on) api.play(); else onchange(); },
    set onchange(f) { onchange = f; },
    play() { init(); ac.resume(); if (on) return; on = true; step = 0; nextT = ac.currentTime + 0.08; timer = setInterval(schedule, 50); onchange(); },
    pause() { if (!on) return; on = false; stopTimer(); onchange(); },
    toggle() { on ? api.pause() : api.play(); },
    next() { do { idx = (idx + 1) % TUNES.length; } while (TUNES[idx].bad); step = 0; if (ac) nextT = ac.currentTime + 0.08; if (!on) api.play(); else onchange(); },
    stop() { api.pause(); }
  };
  return api;
})();
let totiUsed = false;
const musicAllowed = () => (S.eq.hat === 'musicbox' && !!S.owned.musicbox) || !!S.owned.speaker || (totiUsed && !!S.owned.phone);
function musicNote() { const el = $('#nowplay'); if (!el) return; if (!musicAllowed()) { el.style.display = 'none'; return; } const t = MUSIC.tune; el.style.display = 'block'; el.textContent = (MUSIC.on ? '♪ ' : '⏸ ') + t.title + ' — ' + t.artist + '  [9 play/pause · 0 next]'; }
MUSIC.onchange = musicNote;
setInterval(() => { if (!musicAllowed() && MUSIC.on) MUSIC.stop(); musicNote(); }, 500);
/* ---- Electric Blue power: "super vision" = smoother, richer graphics ---- */
const bloomC = document.createElement('canvas'); bloomC.width = 240; bloomC.height = 150; const bloomX = bloomC.getContext('2d');
const superVision = () => rainbowOn() || (S.color === '#00b3ff' && !!S.owned['col_#00b3ff']);
function gfxPost() {
  if (!superVision()) return;
  const c = mainCtx; c.save();
  bloomX.clearRect(0, 0, 240, 150); bloomX.drawImage(cv, 0, 0, 240, 150); // soft bloom: a small blurred copy added back on top
  c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.38; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; if ('filter' in c) c.filter = 'blur(4px)'; c.drawImage(bloomC, 0, 0, W, H); c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,18,60,0.38)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'screen'; const l = c.createLinearGradient(0, 0, 0, H); l.addColorStop(0, 'rgba(130,205,255,0.16)'); l.addColorStop(1, 'rgba(255,190,140,0.07)'); c.fillStyle = l; c.fillRect(0, 0, W, H);
  c.restore();
}
/* super vision: H forest, G beach, R stadium, T shop, Y arcade */
const PEEK = { KeyH: ['forest', 'Forest'], KeyG: ['beach', 'Beach'], KeyR: ['stadium', 'Stadium'], KeyT: ['hub', 'Shop'], KeyY: ['arcade', 'Arcade'] };
const pkc = $('#pkc'), pkx = pkc.getContext('2d'), pkoff = document.createElement('canvas'); pkoff.width = W; pkoff.height = H; let peek = null;
function openPeek(code, sc, label) { peek = { code, sc: sc || PEEK[code][0], label: label || PEEK[code][1] }; $('#peek').classList.add('open'); keys = {}; }
function closePeek() { peek = null; $('#peek').classList.remove('open'); cv.focus(); }
$('#pkClose').addEventListener('click', closePeek);
function peekUpdate() {
  if (!peek) return; if (!superVision()) return closePeek();
  const n = peek.sc, shop = peek.label === 'Shop'; ctx = pkoff.getContext('2d');
  const s0 = scene; scene = n;
  try {
    SC[n].draw();
    const here = bots.filter(b => b.scene === n && (!shop || b.y < 230)), ents = here.map(b => ({ y: b.y, f: () => { drawBlob(ctx, b.x, b.y, P.r, { skin: b.eq.skin, hat: b.eq.hat, glasses: b.eq.glasses, shirt: b.eq.shirt, feet: b.eq.feet, col: b.eq.color, t: b.t, moving: b.moving, look: b.look }); shadowTxt(b.name, b.x, b.y - 42, 13, '#fff'); drawBubble(b.text, b.x, b.y - 66, b.t2); } }));
    if (n === s0 && (!shop || P.y < 230)) ents.push({ y: P.y, f: () => { drawBlob(ctx, P.x, P.y, P.r, Object.assign(meLook(), { t: P.t, moving: P.moving, look: P.look })); shadowTxt(S.name || 'You', P.x, P.y - 42, 13, '#ffd23f'); } });
    const lk = (e, x, y, t, mv, look) => ({ dirty: dirtyOf(e.dirty | 0), skin: e.skin, hat: e.hat, glasses: e.glasses, shirt: e.shirt, feet: e.feet, col: e.color, t, moving: mv, look });
    const others = [];
    if (n === s0) remotes.forEach(r => others.push({ name: r.name, x: r.x, y: r.y, t: r.t, moving: r.moving, look: r.look, eq: r.eq || {} }));
    farPlayers.forEach(f => { if (f.sc === n && Date.now() - f.seen < 4000) others.push(f); });
    for (const f of others) if (!shop || f.y < 230) ents.push({ y: f.y, f: () => { drawBlob(ctx, f.x, f.y, P.r, lk(f.eq, f.x, f.y, f.t || tNow, f.moving, f.look)); shadowTxt(f.name || 'Player', f.x, f.y - 42, 13, '#7dff9a'); } });
    ents.sort((a, b) => a.y - b.y).forEach(e => e.f());
    peek.who = here.map(b => b.name).concat(others.filter(f => !shop || f.y < 230).map(f => (f.name || 'A player') + ' \uD83D\uDFE2')).concat(n === s0 && (!shop || P.y < 230) ? ['You'] : []);
  } finally { scene = s0; ctx = mainCtx; }
  if (shop) pkx.drawImage(pkoff, 240, 0, 480, 300, 0, 0, W, H); else pkx.drawImage(pkoff, 0, 0);
  pkx.fillStyle = '#000c'; pkx.fillRect(14, 12, 640, 34); pkx.font = 'bold 15px "Trebuchet MS", sans-serif'; pkx.textAlign = 'left'; pkx.textBaseline = 'middle'; pkx.fillStyle = '#00b3ff'; pkx.fillText('\u25C9 SUPER VISION  ' + peek.label + (shop ? ' entrance' : '') + (peek.who.length ? '  \u00B7  here: ' + peek.who.join(', ') : '  \u00B7  nobody here right now'), 26, 29);
}
function gfxApply() { const on = superVision(); cv.style.imageRendering = on ? 'auto' : ''; cv.style.filter = on ? 'saturate(1.25) contrast(1.08) brightness(1.03)' : ''; }
setInterval(gfxApply, 400);
/* ---- Sleeping bag: press B to sleep anywhere. Each time you go to sleep, day turns into night (or night into day). ---- */
let isNight = false, nightLevel = 0;
/* ---- Shared day/night clock: everyone in a lobby sees the same time of day.
   Sleeping works like Minecraft: the night is skipped once enough players are asleep (1 player: just you, 2 players: both, 3 or more: any 3). ---- */
let clkOff = 0, clkTs = 0, clkInit = false; // clkOff: seconds added to the wall clock; clkTs: when it was last changed (the newest change wins)
let firstDay = null; // when you spawn alone the clock starts at sunrise and the first day lasts 5 minutes (the clock waits 2 minutes)
const fdExtra = () => firstDay ? Math.min(120, (Date.now() - firstDay) / 1000) : 0;
const dayPhase = () => (Date.now() / 1000 + clkOff - fdExtra() + 360) % 360; // 0-180 day, 180-360 night
const setClock = phase => { firstDay = null; clkOff = (((phase - (Date.now() / 1000) % 360) % 360) + 360) % 360; clkTs = Date.now(); };
let srvW = [], srvWt = 0; // other players in the lobby as the Node server reports them: [asleep, clock offset in ms, clock stamp]
const relayInfo = new Map(); // same thing through the public relay: id -> { zz, off, ts, t }
const cleanSh = v => Array.isArray(v) && typeof v[0] === 'string' && /^[A-Z]{3}$/.test(v[0]) && Number.isInteger(v[1]) ? [v[0], v[1]] : null;
const cleanGv = v => Array.isArray(v) && typeof v[0] === 'string' && /^[a-z0-9]{1,12}$/.test(v[0]) && typeof v[1] === 'string' && /^[a-z0-9_]{1,24}$/.test(v[1]) && Number.isInteger(v[2]) ? [v[0], v[1], v[2]] : null;
const lobbyOthers = () => { if (useRelay) { const now = Date.now(), a = []; for (const [id, v] of relayInfo) { if (now - v.t > 6000) relayInfo.delete(id); else a.push([v.zz, v.off, v.ts, id, v.sh, v.gv, v.kn]); } return a; } return Date.now() - srvWt < 3000 ? srvW : []; };
const iSleep = () => !!(P.sleep && P.zz && !P.dead && !deathFx);
const sleepCount = () => { const o = lobbyOthers(), total = o.length + 1; return { total, need: Math.min(total, 3), asleep: (iSleep() ? 1 : 0) + o.filter(x => x[0]).length }; };
function worldTick() {
  const others = lobbyOthers(), now = Date.now();
  if (!clkInit && !others.length && !firstDay) { clkOff = (360 - (now / 1000) % 360) % 360; firstDay = now; }
  for (const [, off, ts] of others) if (ts > clkTs && ts <= now + 60000) { clkOff = off / 1000; clkTs = ts; firstDay = null; }
  if (firstDay && others.length) { clkOff = others[0][1] / 1000; firstDay = null; } // someone else is here: just follow their clock (never reset everybody's day)
  let night = dayPhase() >= 180, skipped = false;
  if (clkInit && night) { const c = sleepCount(); if (c.asleep >= c.need) { setClock(0); night = false; skipped = true; } }
  if (!clkInit) { clkInit = true; isNight = night; nightLevel = night ? 1 : 0; lastNight = night; return; }
  if (night !== isNight) {
    isNight = night;
    if (!isNight && iSleep()) { P.sleep = false; passOut = 0; } // morning: everybody wakes up
    toast(isNight ? 'Night is falling...' : skipped ? 'Everyone slept. Good morning!' : 'The sun comes up!');
  }
}
function toggleSleep() {
  if (P.sleep) { P.sleep = false; toast('You wake up and crawl out of the sleeping bag'); return; }
  if (!S.owned.sleepbag) return toast('You need a Sleeping Bag (shop > Items)');
  const pl = plushes(); if (!pl.length) return toast('You need a stuffed animal to sleep (shop > Items)');
  if (!pl.some(x => x[0] === S.plush)) S.plush = pl[0][0];
  restWasher(); P.sleep = true; P.zz = true; P.sit = false; P.moving = false; sleepToast();
}
function drawNight(dt) {
  nightLevel += ((isNight ? 1 : 0) - nightLevel) * Math.min(1, dt * 1.6); if (nightLevel < 0.01) return;
  const c = mainCtx; c.save(); c.globalAlpha = 0.62 * nightLevel * (flashOn && S.owned.flashlight ? 0.45 : 1); c.fillStyle = '#0a1040'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  if (scene === 'hub') { c.globalCompositeOperation = 'screen'; ctx = c; HUB_LAMPS.forEach(l => glow(l[0], l[1] - 10, 58, '#ffd98a', 0.40 * nightLevel)); }
  c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { c.globalAlpha = nightLevel * (0.35 + 0.35 * Math.sin(tNow * 2 + i * 7)); const sx = (i * 197) % W, sy = (i * 83) % 70 + 6; c.fillRect(sx, sy, 2, 2); }
  c.restore();
}
/* ---------------- Game plumbing ---------------- */
function startGame(g) { game = g; keys = {}; $('#quitBtn').style.display = 'block'; g.init && g.init(); }
function leaveGame() { if (game && game.exit) game.exit(); game = null; keys = {}; $('#quitBtn').style.display = 'none'; const u = $('#gameui'); u.style.display = 'none'; u.innerHTML = ''; }
const GAME_BG = (c1, c2) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
function banner(title, sub) { rr(230, 220, 500, 150, 16, '#000c', '#ffd23f'); txt(title, 480, 265, 34, '#ffd23f'); txt(sub, 480, 320, 16, '#fff'); }

/* ---------- Bubble Survival ---------- */
function Bubble() {
  // Click and HOLD to grow a bubble where you clicked (it can't be moved). Let go to claim points.
  // If a hazard pops it before you let go, you earn nothing and lose a life.
  const TOTAL = 20, GRAND = 1000, MAXR = 70;
  let lives = 3, lvl = 1, ph = 'ready', hz = [], b = { x: 0, y: 0, r: 12 }, msg = '', flash = 0;
  const target = () => Math.min(60, 24 + lvl * 1.8); // size you must reach before letting go
  const payout = () => lvl * 4 + Math.floor(b.r / 2);
  function setup() {
    hz = []; const n = 3 + Math.floor(lvl * 1.1);
    for (let i = 0; i < n; i++) {
      const r = rand(8, 13 + lvl * 0.4), x = rand(r, W - r), y = rand(r, H - r), a = rand(0, 6.28), sp = rand(60, 100) + lvl * 9;
      hz.push({ x, y, r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, j: rand(0.5, 2.2) });
    }
    ph = 'ready'; b.r = 12;
  }
  function moveHazards(dt) {
    for (const h of hz) {
      const da = rand(-1, 1) * h.j * dt * 4, c = Math.cos(da), s = Math.sin(da); [h.vx, h.vy] = [h.vx * c - h.vy * s, h.vx * s + h.vy * c];
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (h.x < h.r || h.x > W - h.r) { h.vx *= -1; h.x = clamp(h.x, h.r, W - h.r); } if (h.y < h.r || h.y > H - h.r) { h.vy *= -1; h.y = clamp(h.y, h.r, H - h.r); }
    }
  }
  return {
    init() { lives = 3; lvl = 1; setup(); msg = 'Click and HOLD in a safe spot to grow a bubble. Let go to claim your points!'; },
    down() {
      if (ph === 'ready') {
        if (hz.some(h => Math.hypot(h.x - m.x, h.y - m.y) < h.r + 26)) { msg = 'Too close to a hazard! Pick a safer spot.'; return; }
        ph = 'play'; b.x = m.x; b.y = m.y; b.r = 12; msg = '';
      } else if (ph === 'over' || ph === 'won') this.init();
    },
    q() { if (ph === 'over' || ph === 'won') leaveGame(); },
    update(dt) {
      flash = Math.max(0, flash - dt);
      if (ph !== 'ready' && ph !== 'play') return;
      moveHazards(dt);
      if (ph !== 'play') return;
      if (m.down) {
        b.r = Math.min(MAXR, b.r + (10 + lvl * 0.15) * dt);
        for (const h of hz) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r + b.r * 0.92) { // popped before claiming: nothing earned
          lives--; flash = 0.4;
          if (lives <= 0) { ph = 'over'; msg = ''; } else { msg = 'POP! You earned nothing and lost a life. Level ' + lvl + ' again.'; setup(); }
          return;
        }
      } else if (b.r >= target() - 0.01) { // let go: claim
        const got = pay(payout());
        if (lvl >= TOTAL) { S.points += GRAND; save(); ph = 'won'; toast('GRAND PRIZE: +' + GRAND + ' points!'); }
        else { lvl++; setup(); msg = 'Claimed +' + got + '! Level ' + lvl + ': click and hold again.'; }
      } else { msg = 'Too small! Hold until the bubble reaches the dashed ring, then let go.'; setup(); }
    },
    draw() {
      GAME_BG('#0b2a4a', '#08121f');
      ctx.fillStyle = '#ffffff10'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc((i * 131) % W, (i * 71 + tNow * 8 * (1 + i % 3)) % H, 3 + i % 5, 0, 7); ctx.fill(); }
      for (const h of hz) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(tNow * 2); ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, rad = i % 2 ? h.r * 0.7 : h.r * 1.25; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      if (ph === 'play') {
        const ok = b.r >= target() - 0.01;
        ctx.setLineDash([6, 6]); ctx.strokeStyle = ok ? '#55d68a' : '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, target(), 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#7fe8ff55'; ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff9'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, 0, 7); ctx.fill();
        shadowTxt(ok ? 'Let go to claim +' + payout() : 'keep holding...', b.x, b.y - Math.max(b.r, target()) - 16, 15, ok ? '#8bffb0' : '#fff');
      } else if (ph === 'ready') { ctx.strokeStyle = '#ffffff44'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(m.x, m.y, 12, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      rr(10, 10, 300, 34, 8, '#0009'); txt('Level ' + lvl + ' / ' + TOTAL, 70, 27, 16, '#ffd23f'); txt('\u2764'.repeat(Math.max(0, lives)) || 'No lives', 210, 27, 18, '#ff6b81');
      if (flash > 0) rect(0, 0, W, H, 'rgba(255,60,60,' + flash * 0.5 + ')');
      if (msg) shadowTxt(msg, 480, 560, 17, '#fff');
      if (ph === 'ready') shadowTxt('Reach the dashed ring (' + Math.round(target()) + ' px), then let go. A pop before you let go = nothing.', 480, 530, 14, '#9fe');
      if (ph === 'over') banner('GAME OVER', 'Click to try again  \u00b7  Q or Esc to leave');
      if (ph === 'won') banner('YOU WIN!', '+1,000 point grand prize!  Click to replay  \u00b7  Q to leave');
    },
  };
}

/* ---------- Mars Invaders ---------- */
function Mars() {
  let ship, bul, eb, al, dir, score, lives, wave, cd, ph, paid, inv;
  function spawn() { al = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) al.push({ x: 140 + c * 60, y: 90 + r * 46, r }); dir = 1; }
  function finish() { if (paid) return; paid = true; pay(Math.floor(score / 5)); }
  return {
    init() { ship = { x: W / 2 }; bul = []; eb = []; score = 0; lives = 3; wave = 1; cd = 0; ph = 'play'; paid = false; inv = 0; spawn(); },
    key(c) { if ((c === 'Enter') && ph === 'over') this.init(); },
    q() { if (ph === 'over') leaveGame(); },
    exit() { finish(); },
    update(dt) {
      if (ph !== 'play') return;
      cd -= dt; inv -= dt;
      ship.x = clamp(ship.x + ((k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0)) * 300 * dt, 30, W - 30);
      if (k('Space') && cd <= 0) { bul.push({ x: ship.x, y: H - 80 }); cd = 0.38; }
      bul.forEach(b => b.y -= 540 * dt); bul = bul.filter(b => b.y > -10);
      eb.forEach(b => b.y += (230 + wave * 15) * dt); eb = eb.filter(b => b.y < H + 10);
      const sp = 40 + wave * 14 + (36 - al.length) * 3; let edge = false;
      al.forEach(a => { a.x += dir * sp * dt; if (a.x < 34 || a.x > W - 34) edge = true; });
      if (edge) { dir *= -1; al.forEach(a => { a.y += 22; a.x += dir * 4; }); }
      if (al.length && Math.random() < dt * (0.9 + wave * 0.25)) { const a = al[Math.floor(Math.random() * al.length)]; eb.push({ x: a.x, y: a.y + 14 }); }
      for (const b of bul) for (const a of al) if (!a.dead && Math.abs(a.x - b.x) < 20 && Math.abs(a.y - b.y) < 16) { a.dead = true; b.y = -99; score += 10 + (3 - a.r) * 5; }
      al = al.filter(a => !a.dead);
      for (const b of eb) if (inv <= 0 && Math.abs(b.x - ship.x) < 22 && Math.abs(b.y - (H - 62)) < 18) { b.y = H + 99; lives--; inv = 1.2; if (lives <= 0) { ph = 'over'; finish(); } }
      if (al.some(a => a.y > H - 110)) { ph = 'over'; finish(); }
      if (!al.length) { wave++; score += 50; spawn(); eb = []; toast('Wave ' + wave + '!'); }
    },
    draw() {
      GAME_BG('#2a0d0a', '#a8431d');
      ctx.fillStyle = '#ffffff55'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, (i * 53) % 260, 2, 2);
      ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.arc(780, 90, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#c4a47a'; ctx.beginPath(); ctx.arc(772, 84, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a2a12'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 50 - Math.sin(x / 90) * 18); ctx.lineTo(W, H); ctx.fill();
      for (const a of al) {
        const w = Math.sin(tNow * 6 + a.x) * 3; ctx.fillStyle = ['#7dff6b', '#b8ff4d', '#6bffd2', '#d5ff7a'][a.r];
        ctx.beginPath(); ctx.ellipse(a.x, a.y, 17, 12, 0, 0, 7); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x - 6, a.y - 10); ctx.lineTo(a.x - 9, a.y - 19); ctx.moveTo(a.x + 6, a.y - 10); ctx.lineTo(a.x + 9, a.y - 19);
        ctx.moveTo(a.x - 10, a.y + 9); ctx.lineTo(a.x - 12 - w, a.y + 18); ctx.moveTo(a.x + 10, a.y + 9); ctx.lineTo(a.x + 12 + w, a.y + 18); ctx.stroke();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(a.x - 6, a.y - 1, 3, 0, 7); ctx.arc(a.x + 6, a.y - 1, 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffee58'; bul.forEach(b => ctx.fillRect(b.x - 2, b.y - 10, 4, 14)); ctx.fillStyle = '#ff3b8d'; eb.forEach(b => ctx.fillRect(b.x - 3, b.y - 6, 6, 14));
      if (ph !== 'over' && (inv <= 0 || Math.floor(tNow * 14) % 2)) { ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.moveTo(ship.x, H - 86); ctx.lineTo(ship.x + 20, H - 50); ctx.lineTo(ship.x - 20, H - 50); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#4dd8ff'; ctx.beginPath(); ctx.arc(ship.x, H - 66, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#ff6a3d'; ctx.fillRect(ship.x - 8, H - 50, 16, 5 + Math.random() * 6); }
      rr(10, 10, 420, 30, 8, '#0009'); txt('MARS INVADERS   Score ' + score + '   Wave ' + wave + '   ' + '❤'.repeat(Math.max(0, lives)), 220, 25, 15, '#ffd23f');
      shadowTxt('A/D or arrows move · Space fires · Esc to leave & bank points', 480, 583, 13, '#ffe');
      if (ph === 'over') banner('INVADED!', 'Score ' + score + ' → +' + Math.floor(score / 5) + ' pts  ·  Enter replays  ·  Q leaves');
    },
  };
}

/* ---------- Streamer Rage ---------- */
function Streamer() {
  const DUR = 30;
  const ACTS = [
    { name: 'Spam emotes', base: 3, cd: 1.0, say: ['KEKW KEKW KEKW', 'LULW x50', 'OMEGALUL', 'Clap Clap Clap'] },
    { name: 'Backseat game', base: 3.5, cd: 1.0, say: ['go left, no, LEFT', 'why not use the other gun?', 'just do it like me', 'you missed that'] },
    { name: 'Troll donation', base: 4.5, cd: 1.2, say: ['$1: "you are bad"', 'TTS: uninstall pls', '$2: nice aim (not)', '$1: try harder'] },
    { name: 'Spoil the ending', base: 6, cd: 1.5, say: ['the butler did it', 'he dies at the end', 'the cake is a lie', 'it was a dream'] },
  ];
  // easy streamer = hothead (big gains, slow calm-down); hard streamer = super calm (small gains, fast calm-down)
  const CFG = { easy: { mult: 0.45, decay: 1, chat: 3, thr: 0 }, hard: { mult: 0.2, decay: 2.5, chat: 3.2, thr: 2.5 } }; // chat: rage per point of message score; thr: score the calm streamer shrugs off
  const LINES = {
    easy: [['lol chat', 'heh, funny', 'ok ok ok'], ['hey that is annoying...', 'chat, stop it', 'seriously?'], ['STOP IT!!', 'I AM GOING TO LOSE IT', 'WHY CHAT WHY']],
    hard: [['Deep breaths.', 'Namaste.', 'Chat is just having fun.'], ['...I am fine.', 'That is... okay.', 'Interesting choice, chat.'], ['Okay now I am a little annoyed.', 'Please. Stop.', 'My patience has limits...']],
  };
  let ph = 'enter', name = '', diff = 'easy', reason = '', rage = 0, t = 0, cds, combo, comboT, last, fx, bubble, bubbleT, res = '', left = 0, reward = 0;
  const classify = s => { const l = s.toUpperCase().match(/[A-Z]/); if (!l) return ['easy', 'no letters, defaulting to easy']; return [l[0] <= 'M' ? 'easy' : 'hard', 'first letter "' + l[0] + '" is in ' + (l[0] <= 'M' ? 'A\u2013M' : 'N\u2013Z')]; };
  const btn = i => [40 + i * 225, 522, 205, 58];
  // ---- the streamer reads what you type and judges how rage-inducing it is (0-10)
  const BAIT = ['trash', 'garbage', 'bad', 'noob', 'scrub', 'uninstall', 'boring', 'cringe', 'cope', 'ratio', 'skill issue', 'git gud', 'touch grass', 'who asked', 'you suck', 'worst', 'lag', 'laggy', 'mad', 'tilted', 'quit', 'washed', 'overrated', 'fake', 'rigged', 'nerf', 'tutorial', 'dead game', 'spoiler', 'dies', 'ending', 'twist', 'butler', 'fortnite', 'minecraft', 'irrelevant', 'mid', 'l+', 'ez', 'clap', 'delete', 'refund', 'unsubscribe', 'unfollow', 'losing', 'lost', 'missed', 'lol', 'lmao', 'embarrassing', 'pathetic', 'terrible', 'awful', 'useless', 'failed', 'fail', 'stupid', 'dumb', 'ugly', 'slow'];
  const POS = ['love', 'great', 'nice', 'good', 'pog', 'thank', 'thanks', 'awesome', 'amazing', 'best', 'gg', 'cool', 'sweet', 'wholesome', 'legend', 'goat'];
  const sent = new Set();
  const norm = x => ' ' + x.toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  function rageScore(text) {
    const n = norm(text);
    if (sent.has(n)) return { score: 0, dup: true };
    const hits = BAIT.filter(w => n.includes(' ' + w + ' ')).length, pos = POS.filter(w => n.includes(' ' + w + ' ')).length;
    if (pos && !hits) return { score: 0, positive: true };
    let sc = 0.5 + Math.min(3, hits) * 2;
    const letters = text.replace(/[^a-z]/gi, ''); if (letters.length >= 4 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) sc += 2;
    sc += Math.min(2, (text.match(/[!?]/g) || []).length * 0.5);
    if (/(.)\1{3,}/.test(text)) sc += 1;
    const first = name.toLowerCase().split(/\s+/)[0]; if (first.length >= 2 && n.includes(' ' + first + ' ')) sc += 1.5;
    const words = n.trim().split(' ').length; sc += words >= 8 ? 1 : words >= 4 ? 0.5 : 0;
    return { score: Math.min(10, Math.round(sc * 10) / 10), n };
  }
  const REACT = { easy: { hi: ['WHAT DID YOU SAY?!', 'OH YOU DID NOT!', 'CHAT BAN HIM!'], lo: ['lol ok', '???', 'chat what'] }, hard: { hi: ['...Excuse me?', 'That was not kind.', 'I am choosing to ignore that. Barely.'], lo: ['Hmm.', 'Noted.', 'Peaceful.'] } };
  const pickFrom = a => a[Math.floor(Math.random() * a.length)];
  let lastSend = -9;
  function send(text) {
    text = (text || '').trim().slice(0, 80); if (ph !== 'play' || !text || t - lastSend < 0.35) return false; lastSend = t;
    const r = rageScore(text), cfg = CFG[diff]; let gain = 0, sub;
    if (r.positive) { rage = Math.max(0, rage - 3); bubble = diff === 'easy' ? 'Aww thanks chat!' : 'Thank you, that is lovely.'; sub = 'Wholesome... he calmed down'; }
    else if (r.dup) { bubble = 'Chat already said that.'; sub = 'Already sent: no effect'; }
    else {
      gain = Math.max(0, r.score - cfg.thr) * cfg.chat; rage = Math.min(100, rage + gain); sent.add(r.n);
      const lv = r.score >= 6 ? 'hi' : r.score < 2.5 ? 'lo' : null; bubble = lv ? pickFrom(REACT[diff][lv]) : pickFrom(LINES[diff][rage < 33 ? 0 : rage < 66 ? 1 : 2]);
      sub = (r.score >= 8 ? 'MAX RAGE BAIT' : r.score >= 6 ? 'Very annoying' : r.score >= 4 ? 'Annoying' : r.score >= 2 ? 'Mildly annoying' : 'Meh') + ' ' + r.score + '/10 (+' + gain.toFixed(0) + ' rage)';
    }
    bubbleT = 2.6; fx.push({ s: text, sub, y: 395, life: 4.5, col: r.positive ? '#8be8a8' : r.score >= 6 ? '#ff9a9a' : '#fffe' });
    if (rage >= 100) end(true); return true;
  }
  function buildChat() {
    const u = $('#gameui'); u.style.display = 'flex'; u.style.alignItems = ''; u.style.justifyContent = '';
    u.innerHTML = '<div class="chatbar"><input id="chatin" maxlength="80" placeholder="Type something rage-inducing and press Enter..." autocomplete="off"><button id="chatgo">Send</button></div>';
    const go = () => { const i = $('#chatin'); if (send(i.value)) i.value = ''; i.focus(); };
    $('#chatgo').onclick = go; $('#chatin').addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); setTimeout(() => { const i = $('#chatin'); if (i) i.focus(); }, 50);
  }
  function begin() {
    name = ($('#srin').value || '').trim().slice(0, 24) || 'Anonymous'; [diff, reason] = classify(name);
    const u = $('#gameui'); u.style.display = 'none'; u.innerHTML = ''; ph = 'intro';
  }
  function start() { ph = 'play'; rage = 0; t = 0; cds = [0, 0, 0, 0]; combo = 1; comboT = 0; last = -1; fx = []; bubble = diff === 'easy' ? 'Hi chat!' : 'Welcome. Breathe in...'; bubbleT = 3; sent.clear(); lastSend = -9; buildChat(); }
  function end(win) {
    const cu = $('#gameui'); cu.style.display = 'none'; cu.innerHTML = '';
    ph = 'done'; left = Math.max(0, DUR - t); reward = win ? (diff === 'easy' ? 40 + Math.floor(left * 2) : 150 + Math.floor(left * 5)) : 5;
    res = win ? name + ' RAGED!' : name + ' stayed ' + (diff === 'easy' ? 'cool' : 'perfectly calm'); pay(reward);
  }
  function act(i) {
    if (ph !== 'play' || cds[i] > 0) return;
    const a = ACTS[i]; combo = comboT > 0 ? Math.min(2.5, combo + 0.15) : 1; comboT = 1.6;
    const gain = a.base * CFG[diff].mult * combo * (last !== i ? 1.15 : 0.8); last = i;
    rage = Math.min(100, rage + gain); cds[i] = a.cd;
    if (rage >= 100) return end(true);
    fx.push({ s: a.say[Math.floor(Math.random() * a.say.length)], y: 395, life: 2.4 });
    if (Math.random() < 0.45) { const lv = rage < 33 ? 0 : rage < 66 ? 1 : 2, pool = LINES[diff][lv]; bubble = pool[Math.floor(Math.random() * pool.length)]; bubbleT = 2.2; }
  }
  return {
    init() {
      ph = 'enter'; const u = $('#gameui'); u.style.display = 'flex'; u.style.alignItems = '';
      u.innerHTML = '<div class="sr"><h3>Streamer Rage</h3><p>Type any word, letters, or a real streamer name.<br>A\u2013M = easy to rage. N\u2013Z = super calm, hard to rage.</p><input id="srin" maxlength="24" placeholder="e.g. Kai Cenat" autocomplete="off"><button id="srgo">Go live</button></div>';
      $('#srgo').onclick = begin; $('#srin').addEventListener('keydown', e => { if (e.key === 'Enter') begin(); }); setTimeout(() => { const i = $('#srin'); if (i) i.focus(); }, 50);
    },
    down() {
      if (ph === 'intro') return start();
      if (ph === 'done') return this.init();
      if (ph !== 'play') return;
      setTimeout(() => { const ci = $('#chatin'); if (ci) ci.focus(); }, 0);
      for (let i = 0; i < 4; i++) { const b = btn(i); if (m.x > b[0] && m.x < b[0] + b[2] && m.y > b[1] && m.y < b[1] + b[3]) return act(i); }
    },
    key(c) { if (ph !== 'play') return; const n = /^(Digit|Numpad)([1-4])$/.exec(c); if (n) act(+n[2] - 1); },
    state() { return { ph, rage, combo, t }; },
    chat(text) { return send(text); },
    q() { if (ph === 'done') leaveGame(); },
    update(dt) {
      if (ph !== 'play') return;
      t += dt; comboT -= dt; if (comboT <= 0) combo = 1; bubbleT -= dt;
      for (let i = 0; i < 4; i++) cds[i] = Math.max(0, cds[i] - dt);
      rage = Math.max(0, rage - CFG[diff].decay * dt);
      fx.forEach(f => { f.life -= dt; f.y -= 28 * dt; }); fx = fx.filter(f => f.life > 0);
      if (rage >= 100) end(true); else if (t >= DUR) end(false);
    },
    draw() {
      const hard = diff === 'hard', r = clamp(rage, 0, 100) / 100;
      GAME_BG(hard ? '#10243a' : '#2a1233', '#0d0a18'); rect(0, 440, W, 160, '#14102488');
      if (hard && r < 0.5) { ctx.strokeStyle = 'rgba(120,220,255,' + (0.5 - r) * 0.6 + ')'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(480, 330, 90 + i * 28 + Math.sin(tNow * 2 + i) * 4, 0, 7); ctx.stroke(); } }
      const shake = r > 0.5 ? (r - 0.5) * 12 : 0;
      const sx = 480 + rand(-shake, shake), sy = 330 + rand(-shake, shake) * 0.5, R = 70 + r * 12;
      drawBlob(ctx, sx, sy, R, { col: `rgb(${Math.floor(85 + r * 170)},${Math.floor(214 - r * 170)},${Math.floor(138 - r * 100)})`, t: tNow, look: 0 });
      ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx - R * 0.65, sy - R * 0.6 + (1 - r) * 6); ctx.lineTo(sx - R * 0.15, sy - R * 0.35 + r * 14); ctx.moveTo(sx + R * 0.65, sy - R * 0.6 + (1 - r) * 6); ctx.lineTo(sx + R * 0.15, sy - R * 0.35 + r * 14); ctx.stroke();
      if (ph === 'play' || ph === 'done') {
        rr(10, 10, 940, 36, 8, '#0009'); txt('\u25cf LIVE  ' + name + '   [' + (hard ? 'HARD \u2014 very calm' : 'EASY \u2014 hothead') + ']', 250, 28, 15, '#fff');
        txt('Time ' + Math.max(0, Math.ceil(DUR - t)) + 's', 880, 28, 16, t > DUR - 8 ? '#ff6b6b' : '#fff');
        const moods = hard ? ['ZEN', 'CALM', 'ANNOYED', 'FUMING'] : ['CALM', 'ANNOYED', 'TILTED', 'RAGING'], mood = moods[Math.min(3, Math.floor(r * 4))];
        rect(380, 58, 440, 22, '#0008'); rect(380, 58, 440 * r, 22, r > 0.7 ? '#ff3b3b' : r > 0.4 ? '#ffb13b' : '#55d68a'); ctx.strokeStyle = '#fff6'; ctx.lineWidth = 2; ctx.strokeRect(380, 58, 440, 22);
        txt('RAGE: ' + mood, 300, 69, 15, '#ffd23f');
        if (ph === 'play' && combo > 1.01) shadowTxt('COMBO x' + combo.toFixed(1), 880, 69, 18, '#ffd23f');
        rect(0, 596, W, 4, '#ffffff22'); rect(0, 596, W * clamp(t / DUR, 0, 1), 4, '#ffd23f');
      }
      if (ph === 'play' && bubbleT > 0 && bubble) { ctx.font = 'bold 16px sans-serif'; const w = ctx.measureText(bubble).width + 28; rr(sx + R * 0.5, sy - R - 40, w, 32, 12, '#fff', '#222'); txt(bubble, sx + R * 0.5 + w / 2, sy - R - 24, 16, '#222'); }
      ctx.font = 'bold 15px sans-serif';
      fx.forEach(f => {
        ctx.font = 'bold 15px sans-serif'; ctx.globalAlpha = clamp(f.life, 0, 1); const w = Math.max(ctx.measureText(f.s).width + 20, f.sub ? 190 : 0);
        rr(24, f.y - 14, w, f.sub ? 42 : 28, 8, f.col || '#fffe', '#6c3'); txt(f.s, 24 + w / 2, f.y, 15, '#222'); if (f.sub) txt(f.sub, 24 + w / 2, f.y + 16, 11, '#7a2a2a'); ctx.globalAlpha = 1;
      });
      if (ph === 'play') {
        ACTS.forEach((a, i) => {
          const b = btn(i), rdy = cds[i] <= 0;
          rr(b[0], b[1], b[2], b[3], 10, rdy ? '#5d4fc4' : '#2b2550', '#9a8dff');
          if (!rdy) { ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.roundRect(b[0], b[1], b[2] * (cds[i] / a.cd), b[3], 10); ctx.fill(); }
          txt((i + 1) + '  ' + a.name, b[0] + b[2] / 2, b[1] + b[3] / 2, 16, '#fff');
        });
        shadowTxt('Type something rage-inducing in the chat bar (Enter sends) \u2014 or use the quick troll buttons. Reach 100% in ' + DUR + 's!', 480, 514, 12, '#cbe');
      }
      if (ph === 'intro') {
        banner(diff === 'easy' ? 'EASY TO RAGE' : 'HARD TO RAGE', '');
        txt(name + ': ' + reason, 480, 305, 15, '#fff');
        txt(diff === 'easy' ? 'A total hothead. Wind him up fast!' : 'Super calm. Really hard to rage. Good luck!', 480, 330, 15, '#cbe');
        txt('Type rage-bait in the chat bar + Enter, or use the buttons.', 480, 352, 14, '#cbe'); txt('Reach 100% within ' + DUR + 's. Click to go live.', 480, 374, 14, '#cbe');
      }
      if (ph === 'done') { banner(res, ''); txt(reward > 5 ? 'Time left ' + left.toFixed(1) + 's  \u2192  +' + reward + ' pts' : 'Nice try  \u2192  +' + reward + ' pts', 480, 310, 16, '#fff'); txt('Click to play again  \u00b7  Q to leave', 480, 340, 15, '#cbe'); }
    },
  };
}

/* ---------- Baseball Challenge ---------- */
function Baseball() {
  const TOTAL = 10, PY = 470;
  let n, ph, t, wind, type, T, swingAt, res, resT, hits, pts, anim;
  function pitch() { type = Math.random() < 0.5 ? 'FASTBALL' : 'KNUCKLEBALL'; T = type === 'FASTBALL' ? rand(0.6, 0.76) : rand(1.2, 1.5); ph = 'windup'; wind = rand(0.8, 1.5); t = 0; swingAt = -1; res = ''; }
  function result(s, p) { res = s; resT = 1.2; ph = 'result'; if (p) { hits++; pts += p; pay(p); } }
  function swing() {
    if (anim > 0 && anim < 0.25) return; anim = 0.001;
    if (ph === 'windup') return result('Too early!', 0);
    if (ph !== 'pitch') return;
    const d = Math.abs(t - T);
    if (d < 0.05) result('HOME RUN!', 30); else if (d < 0.11) result('Solid hit!', 12); else if (d < 0.2) result('Foul ball', 3); else result('Swing and a miss', 0);
  }
  const pos = () => { const p = t / T, e = p + (type === 'KNUCKLEBALL' ? 0.07 * Math.sin(p * Math.PI * 3) : 0); return { x: 480 + (type === 'KNUCKLEBALL' ? (Math.sin(t * 9) * 36 + Math.sin(t * 5.3) * 18) * (1 - Math.min(1, p) * 0.6) : 0), y: 190 + (PY - 190) * e, r: 4 + 9 * Math.min(1.2, p) }; };
  return {
    init() { n = 0; hits = 0; pts = 0; anim = 0; resT = 0; pitch(); },
    key(c) { if (c === 'Space') { if (ph === 'done') this.init(); else swing(); } },
    q() { if (ph === 'done') leaveGame(); },
    update(dt) {
      if (anim > 0) { anim += dt; if (anim > 0.45) anim = 0; }
      if (ph === 'windup') { wind -= dt; if (wind <= 0) { ph = 'pitch'; t = 0; } }
      else if (ph === 'pitch') { t += dt; if (t > T + 0.25) result('Strike!', 0); }
      else if (ph === 'result') { resT -= dt; if (resT <= 0) { n++; if (n >= TOTAL) ph = 'done'; else pitch(); } }
    },
    draw() {
      GAME_BG('#4a2d7a', '#2e6b34'); rect(0, 150, W, 450, '#3f9b45');
      for (let i = 0; i < 120; i++) { ctx.fillStyle = ['#ffd23f', '#ff6b6b', '#4dd8ff', '#fff', '#c56cf0'][i % 5]; ctx.fillRect((i * 41) % W, 20 + (i * 17) % 110 + Math.sin(tNow * 3 + i) * 2, 6, 8); }
      ctx.fillStyle = '#c9a26b'; ctx.beginPath(); ctx.moveTo(480, 150); ctx.lineTo(900, 600); ctx.lineTo(60, 600); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4aa84f'; ctx.beginPath(); ctx.moveTo(480, 190); ctx.lineTo(760, 600); ctx.lineTo(200, 600); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9a26b'; ctx.beginPath(); ctx.ellipse(480, 195, 40, 12, 0, 0, 7); ctx.fill(); rect(470, 192, 20, 4, '#fff');
      drawBlob(ctx, 480, 168, 16, { col: '#ff9f43', t: tNow, hat: null });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(450, PY + 18); ctx.lineTo(510, PY + 18); ctx.lineTo(510, PY + 32); ctx.lineTo(480, PY + 46); ctx.lineTo(450, PY + 32); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff9'; ctx.lineWidth = 2; ctx.strokeRect(440, PY - 40, 80, 60);
      const bx = 410, by = PY + 4; drawBlob(ctx, bx, by, 24, Object.assign(meLook(), { t: tNow, look: 1 }));
      const a = anim > 0 ? Math.min(1, anim / 0.18) : 0, ang = 2.1 - a * 3.0;
      ctx.save(); ctx.translate(bx + 18, by - 4); ctx.rotate(ang); rect(0, -3, 62, 6, '#c98b4b'); rect(40, -5, 28, 10, '#a9742f'); ctx.restore();
      if (ph === 'pitch' || (ph === 'result' && swingAt < 0 && res === 'Strike!')) {
        const p = pos(); ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r + 2, p.r, p.r * 0.35, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#d33'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0.5, 2.6); ctx.stroke();
      }
      rr(10, 10, 440, 32, 8, '#0009'); txt('BASEBALL   Pitch ' + Math.min(n + 1, TOTAL) + '/' + TOTAL + '   Hits ' + hits + '   Points ' + pts, 230, 26, 15, '#ffd23f');
      if (ph === 'pitch') shadowTxt(type, 480, 110, 22, type === 'FASTBALL' ? '#ff6b6b' : '#4dd8ff');
      if (ph === 'windup') shadowTxt('Get ready...', 480, 110, 20, '#fff');
      if (ph === 'result') shadowTxt(res, 480, 300, 44, res.includes('HOME') ? '#ffd23f' : '#fff');
      shadowTxt('SPACE swings — hit when the ball crosses the plate · Esc to leave', 480, 585, 13, '#fff');
      if (ph === 'done') banner('GAME OVER', hits + ' hits → ' + pts + ' points  ·  Space replays  ·  Q leaves');
    },
  };
}

/* ---------------- Main loop ---------------- */
let last = performance.now();
let perfEma = 5, perfHalf = false, perfFlip = false;
function frame(now) {
  if (perfHalf && (perfFlip = !perfFlip)) { requestAnimationFrame(frame); return; } // slow device: draw every other frame (30 fps) so the game stays smooth
  const pt0 = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  netUpdate(dt); botUpdate(dt); drawBotScreen(dt); tpUpdate(dt); peekUpdate(); if (me.t > 0) me.t -= dt;
  if (cop) { copTick(dt); if (cop) drawCop(); } else if (box) { boxTick(dt); if (box) drawBox(); } else if (ms) { msTick(dt); if (ms) drawMs(); } else if (flight) { flight.t += dt; drawFlight(); if (flight && flight.t >= flight.dur) finishFlight(); } else if (game) { tNow += dt; game.update(dt); game.draw(); } else { if (!paused && !tpOpen) updateWorld(dt); drawWorld(); drawNight(dt); drawPlaceOverlay(); drawDeathFade(); }
  gfxPost();
  tap = {};
  perfEma = perfEma * 0.95 + (performance.now() - pt0) * 0.05; if (!perfHalf && perfEma > 11) perfHalf = true; else if (perfHalf && perfEma < 5) perfHalf = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

$('#secInf').addEventListener('click', toggleInfinity);
/* secret menu: make your own buff (points per second) that shows up in the shop */
const cbEl = document.createElement('div');
cbEl.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:1000;background:#1b1730;border:3px solid #7a5cff;border-radius:18px;padding:18px 22px;text-align:center;color:#fff;font:600 18px sans-serif;box-shadow:0 8px 30px #000a;max-width:90vw;display:none';
cbEl.innerHTML = 'How many AFK points per second do you want to earn with this buff?<br><input id="cbIn" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 50, 5K, 1M" style="margin:12px 0 4px;padding:8px 10px;border-radius:10px;border:2px solid #7a5cff;background:#0e0c18;color:#fff;font-size:18px;width:150px;text-align:center"><br><div id="cbErr" style="min-height:24px;margin-bottom:6px;color:#ff8a8a;font-size:16px"></div><button id="cbOk" style="padding:8px 18px;border-radius:12px;border:2px solid #7a5cff;background:#2f8a4a;color:#fff;font:700 16px sans-serif;cursor:pointer">Add buff (Enter)</button> <button id="cbNo" style="padding:8px 18px;border-radius:12px;border:2px solid #7a5cff;background:#3a2f78;color:#fff;font:700 16px sans-serif;cursor:pointer">Cancel</button>';
document.body.appendChild(cbEl);
const cbClose = () => { cbEl.style.display = 'none'; };
const cbErr = t => { $('#cbErr').textContent = t || ''; };
function cbAdd() {
  const raw = $('#cbIn').value.trim().replace(/,/g, '');
  if (!raw) { cbErr('Type a number first.'); return; }
  const mm = /^(\d*\.?\d+)\s*([kmb])?$/i.exec(raw); // K = thousand, M = million, B = billion
  if (!mm) { cbErr(/[a-z]/i.test(raw) ? 'What do you mean by text? Type a number, like 50, 5K or 1M.' : 'That is not a number. Try something like 50.'); return; }
  const v = Math.round(parseFloat(mm[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[(mm[2] || '').toLowerCase()] || 1) * 10) / 10;
  if (v > 1e9) { cbErr('Unable to: that is too much! The most is 1,000,000,000.'); return; }
  if (!(v >= 0.1)) { cbErr('Unable to: that is too small. The least is 0.1.'); return; }
  if (S.custom.length >= 30) { toast('That is plenty of custom buffs (max 30). Delete one first'); return; }
  let n = 1; while (S.custom.some(c => c.id === 'cb' + n)) n++;
  S.custom.push({ id: 'cb' + n, amt: v }); save(); cbClose(); toast('Custom buff added to the shop (Items > Upgrades): +' + fmtAmt(v) + '/sec');
}
$('#cbOk').addEventListener('click', cbAdd); $('#cbNo').addEventListener('click', cbClose);
$('#cbIn').addEventListener('input', () => cbErr(''));
$('#cbIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') cbAdd(); else if (e.key === 'Escape') cbClose(); });
$('#secBuff').addEventListener('click', () => { cbEl.style.display = 'block'; cbErr(''); $('#cbIn').value = ''; $('#cbIn').focus(); });
function autoFurnish() { // the spawned house comes with every kind of furniture, all placed on the first floor
  FURN.forEach(f => { if (FDEF[f[0]] && !furnCount(f[0])) S.fl.push({ id: f[0], pos: null }); });
  const todo = S.fl.map((o, k) => k).filter(k => !S.fl[k].pos && FDEF[S.fl[k].id]).sort((a, b) => FDEF[S.fl[b].id].w * FDEF[S.fl[b].id].h - FDEF[S.fl[a].id].w * FDEF[S.fl[a].id].h);
  let placed = 0;
  for (const k of todo) {
    const d = fdim(S.fl[k].id, 0);
    search: for (let y = 210 + d[1] / 2; y < 540; y += 16) for (let x = 40 + d[0] / 2; x < W - 40; x += 16) if (furnValid(k, Math.round(x), Math.round(y), 0, 'house')) { S.fl[k].pos = [Math.round(x), Math.round(y), 'house', 0]; placed++; break search; }
  }
  return placed;
}
const nearOtherHouse = (sc, h) => allHouses(sc).some(x => !x.own && hit2(houseRect(h), houseRect(x.h)));
$('#moveHouse').addEventListener('click', () => { // move your house (the furniture inside stays exactly as it is)
  const T = TREES[scene]; if (!S.house) { toast('You do not have a house yet. Chop some trees and build one first'); return; }
  if (!HOUSE_SCENES.includes(scene) || game) { toast('Go outside first (the Plaza, Forest, Beach, Arcade or Stadium), then move your house'); return; }
  const h = { s: scene, x: Math.round(clamp(P.x, 130, W - 130)), y: Math.round(clamp(P.y - 88, 80, H - 90)) };
  snapLot(scene, h);
  if (nearOtherHouse(scene, h)) { toast('That spot is too close to another house. Walk a bit further away and try again'); return; }
  const bl = houseBlocked(scene, h); if (bl) { toast(bl + '. Stand somewhere else and try again'); return; }
  S.house = h; if (T) T.list.forEach((t, i) => { if (hit2(houseRect(h), T.trunk(t))) cutOf(scene)[i] = true; });
  save(); setPause(false); toast('Your house moved here with everything inside it! Walk to the door and press Q');
});
$('#secHouse').addEventListener('click', () => {
  const T = TREES[scene]; if (!HOUSE_SCENES.includes(scene) || game) { toast('Go outside first (the Plaza, Forest, Beach, Arcade or Stadium), then spawn your house'); return; }
  const had = !!S.house, nh = { s: scene, x: Math.round(clamp(P.x, 130, W - 130)), y: Math.round(clamp(P.y - 88, 80, H - 90)) };
  snapLot(scene, nh);
  if (nearOtherHouse(scene, nh)) { toast('That spot is too close to another house. Walk a bit further away'); return; }
  const bl = houseBlocked(scene, nh); if (bl) { toast(bl + '. Stand somewhere else and try again'); return; }
  S.house = nh;
  if (T) T.list.forEach((t, i) => { if (hit2(houseRect(S.house), T.trunk(t))) cutOf(scene)[i] = true; });
  const n = autoFurnish(); save(); setPause(false); toast((had ? 'Your house moved here' : 'A house appeared') + ' with ' + n + ' furniture inside! Walk to the door and press Q');
});
$('#secSell').addEventListener('click', () => {
  if (!confirm('Sell EVERYTHING you own (items, colors, weapons, furniture, house) for half the points back?')) return;
  let back = 0; const sell = (key, cost) => { if (S.owned[key]) { back += Math.floor(cost / 2); S.owned[key] = false; S.on[key] = false; } };
  ITEMS.forEach(i => sell(i.id, i.cost)); MART_EXTRA.forEach(i => sell(i.id, i.cost)); fanOn = false; EXCL.forEach(e => sell('col_' + e[1], e[2])); SLEEP.forEach(x => sell(x[0], x[3])); WEAPONS.forEach(w => sell('w_' + w[0], w[3]));
  sell('backpack', BACKPACK_COST); sell('axe', AXE_COST); sell('cleaner', CLEAN_COST); sell('phone', PHONE_COST);
  S.fl.forEach(o => { const f = FURN.find(x => x[0] === o.id); if (f) back += Math.floor(f[3] / 2); }); S.fl = [];
  if (S.house) { back += Math.floor(HOUSE_COST / 2); S.house = null; }
  S.inv = S.inv.map(e => e && GADGET[e.id] ? null : e); S.eq = { hat: null, glasses: null, shirt: null, skin: null }; if (S.color && EXCL.some(e => e[1] === S.color)) S.color = null; S.weapon = null; S.plush = null; idad = null; visiting = null;
  if (scene === 'house' || scene === 'house2') goto('hub', 480, 520);
  S.points += back; save(); renderBoosts(); renderInv(); toast('Sold everything! You got ' + back.toLocaleString() + ' points back (half price)');
});
$('#secBuy').addEventListener('click', () => {
  ITEMS.forEach(i => { S.owned[i.id] = true; }); EXCL.forEach(e => { if (!e[4]) S.owned['col_' + e[1]] = true; }); SLEEP.forEach(x => { S.owned[x[0]] = true; });
  S.owned.axe = S.owned.cleaner = S.owned.phone = true; WEAPONS.forEach(w => { S.owned['w_' + w[0]] = true; }); if (!S.weapon) S.weapon = 'sword'; FURN.forEach(f => { if (!furnCount(f[0])) S.fl.push({ id: f[0], pos: null }); }); if (!S.plush && plushes().length) S.plush = plushes()[0][0];
  save(); renderBoosts(); renderInv(); toast('Bought everything in the shop!');
});
$('#secNight').addEventListener('click', () => { setClock(isNight ? 0 : 180); isNight = !isNight; secretRender(); });
const godLabel = () => { $('#secGod').textContent = S.god ? 'Invincible: ON (click to turn off)' : 'Invincible: OFF (click to turn on)'; };
$('#secGod').addEventListener('click', () => { S.god = !S.god; save(); godLabel(); toast(S.god ? 'You are invincible until you turn it off!' : 'Invincible is off'); });
godLabel();
$('#secDie').addEventListener('click', () => { setPause(false); P.dead = true; P.sit = false; P.sleep = false; P.moving = false; toast('You lie down on the ground... press G to get up'); });
$('#secDirty').addEventListener('click', () => { ['hat', 'glasses', 'shirt', 'skin'].forEach(sl => { const id = S.eq[sl]; if (id) { S.dirty[id] = true; delete S.cleanDays[id]; } }); save(); toast('The clothes you are wearing are dirty!'); });
$('#secSick').addEventListener('click', () => { S.sick = true; S.sickClock = 0; pukeT = 0; save(); toast('You feel sick... sleep in your bed to get better'); });
document.querySelectorAll('[data-secpts]').forEach(el => el.addEventListener('click', () => { const n = +el.dataset.secpts; S.points = Math.max(0, S.points + n); save(); toast((n > 0 ? '+' : '-') + Math.abs(n).toLocaleString() + ' AFK points'); }));
$('#secTri').addEventListener('click', () => { S.owned['col_#c8794a'] = true; save(); toast('Unlocked the secret Triceps color! Wear it in the Wardrobe > Colors'); });
$('#secRainbow').addEventListener('click', () => { S.dyes.rainbow = (S.dyes.rainbow || 0) + 1; save(); toast('Got a Rainbow Dye! Pour it in the fountain'); });
