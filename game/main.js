import { SITES, createAsteroids, FLARE, siteById, chartedCount } from './world.js';
import { createShip, updateShip } from './ship.js';
import { render } from './render.js';
import { ensureAudio, playSound, setThrust } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
let scanPing = 0;

function createState() {
  return {
    screen: 'title', time: 0, ship: createShip(), sites: SITES.map((s) => ({ ...s, charted: false })),
    he3: 0, salvage: 0, log: ["Rook Vane, Kestrel's Lantern: the Ember Belt awaits. Six sites to chart."],
    scan: null, asteroids: createAsteroids(), flare: { phase: 'idle', t: 0, nextIn: 40, bandX: 0, hitDone: false },
    autopilot: null, docked: false, dockT: 0, winAt: 0, deadAt: 0,
    stars: Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.5 + Math.random() * 1.3, tw: Math.random() * Math.PI * 2 })),
    keys: {}, idleT: 0, mouse: { x: 0, y: 0 }, hoverSite: null,
  };
}

let state = createState();
let last = performance.now();

function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > 8) state.log.splice(0, state.log.length - 8);
}

function nearestSiteTo(state, x, y) {
  let best = null, bestDist = Infinity;
  for (const site of state.sites) {
    const dist = Math.hypot(x - site.x, y - site.y);
    if (dist < site.radius + 40 && dist < bestDist) { best = site; bestDist = dist; }
  }
  return best;
}

const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e']);

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (MOVE_KEYS.has(key)) state.keys[key] = true;
  if (key === 'enter' && state.screen === 'title') { state.screen = 'play'; playSound('click'); }
  if (key === 'r' && state.screen === 'victory') { state = createState(); state.screen = 'play'; }
  else if (key === 'r' && state.screen === 'dead') respawn();
  if (key.startsWith('arrow')) event.preventDefault();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (MOVE_KEYS.has(key)) state.keys[key] = false;
});

function mousePos(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * (W / rect.width), y: (event.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener('mousemove', (event) => {
  state.mouse = mousePos(event);
  state.hoverSite = nearestSiteTo(state, state.mouse.x, state.mouse.y);
});
canvas.addEventListener('click', (event) => {
  ensureAudio();
  if (state.screen === 'title') { state.screen = 'play'; playSound('click'); return; }
  if (state.screen !== 'play') return;
  state.mouse = mousePos(event);
  state.autopilot = { x: state.mouse.x, y: state.mouse.y };
  state.docked = false;
  playSound('click');
});

function respawn() {
  state.ship = createShip(); state.screen = 'play';
  state.flare = { phase: 'idle', t: 0, nextIn: 40, bandX: 0, hitDone: false };
  state.asteroids = createAsteroids(); state.autopilot = null; state.scan = null;
  state.docked = false; state.dockT = 0; state.idleT = 0; state.keys = {};
  addLog(state, "Rook Vane reignites the Lantern. Back to the Belt.");
}

function updateScan(state, dt) {
  const near = nearestSiteTo(state, state.ship.x, state.ship.y);
  const canScan = near && !near.charted && !near.locked;
  if (canScan && (state.keys.e || state.idleT > 2)) {
    if (!state.scan || state.scan.siteId !== near.id) { state.scan = { siteId: near.id, progress: 0 }; scanPing = 0; }
    state.scan.progress += dt / 2;
    scanPing += dt;
    if (scanPing >= 0.5) { scanPing -= 0.5; playSound('ping'); }
    if (state.scan.progress >= 1) {
      near.charted = true;
      state.he3 += near.reward?.he3 || 0;
      state.salvage += near.reward?.salvage || 0;
      addLog(state, 'Found: ' + near.log);
      playSound('chime');
      state.scan = null;
      if (near.id === 'pale') addLog(state, 'The Pale Signal answers. The Belt is charted.');
      if (chartedCount(state.sites) === 4) {
        const pale = siteById(state.sites, 'pale');
        if (pale) { pale.locked = false; addLog(state, 'The Pale Signal stirs. Something out there is listening.'); }
      }
    }
    return;
  }
  if (state.scan) {
    const target = siteById(state.sites, state.scan.siteId);
    const inRange = target && Math.hypot(state.ship.x - target.x, state.ship.y - target.y) < target.radius + 40;
    if (!inRange || (!state.keys.e && state.idleT <= 2)) state.scan = null;
  }
}

function updateFlare(state, dt) {
  const f = state.flare;
  if (f.phase === 'idle') {
    if ((f.nextIn -= dt) <= 0) {
      f.phase = 'warning'; f.t = 0;
      playSound('alarm');
      addLog(state, 'SOLAR FLARE INCOMING — clear the sweep path!');
    }
    return;
  }
  f.t += dt;
  if (f.phase === 'warning') {
    if (f.t >= FLARE.warnSeconds) { f.phase = 'active'; f.t = 0; f.bandX = -80; f.hitDone = false; }
    return;
  }
  f.bandX = -80 + (1280 + 160) * (f.t / FLARE.sweepSeconds);
  if (!f.hitDone && Math.abs(state.ship.x - f.bandX) < 70) {
    f.hitDone = true;
    state.ship.hull -= FLARE.damage;
    state.ship.shake = 1;
    playSound('hit');
    addLog(state, 'Solar flare washed over the hull. −20% hull.');
  }
  if (f.t >= FLARE.sweepSeconds) { f.phase = 'idle'; f.t = 0; f.nextIn = FLARE.periodSeconds; }
}

const clock = { last: performance.now() };
function trawlerFrame(now) {
  const dt = Math.min(0.05, (now - clock.last) / 1000);
  clock.last = now;
  if (state.screen === 'play') {
    state.time += dt;
    const k = state.keys;
    const events = updateShip(state, {
      up: !!(k.w || k.arrowup), down: !!(k.s || k.arrowdown),
      left: !!(k.a || k.arrowleft), right: !!(k.d || k.arrowright),
      autopilot: state.autopilot,
    }, dt) || [];
    for (const ev of events) {
      if (ev.type === 'hit') { playSound('hit'); addLog(state, 'Hull struck by an asteroid. −12% hull.'); }
      else if (ev.type === 'dock') { playSound('dock'); addLog(state, 'Docked at Cinder Station. Fuel and hull restoring.'); }
      else if (ev.type === 'undock') { addLog(state, 'Undocked. The Belt is waiting.'); }
    }
    setThrust(state.ship.thrusting && state.ship.fuel > 0);
    state.idleT = Math.hypot(state.ship.vx, state.ship.vy) < 12 ? state.idleT + dt : 0;
    state.dockT = state.docked ? state.dockT + dt : 0;
    updateScan(state, dt);
    updateFlare(state, dt);
    if (state.ship.hull <= 0) {
      state.screen = 'dead'; state.deadAt = state.time;
      setThrust(false); playSound('alarm');
      addLog(state, 'Hull breached. The Lantern goes dark.');
    } else if (chartedCount(state.sites) === 6 && state.docked) {
      state.screen = 'victory'; state.winAt = state.time;
      setThrust(false); playSound('victory');
      addLog(state, "THE BELT IS CHARTED. Rook Vane brings the Kestrel's Lantern home.");
    }
  }
  render(ctx, state);
  requestAnimationFrame(trawlerFrame);
}
requestAnimationFrame(trawlerFrame);

window.__trawler = {
  get state() { return state; },
  shot(name) {
    const welcome = "Rook Vane, Kestrel's Lantern: the Ember Belt awaits. Six sites to chart.";
    const clear = () => { state.keys = {}; state.autopilot = null; state.docked = false; };
    if (name === 'cover') {
      state.screen = 'play'; state.time = 95; state.he3 = 40; state.salvage = 0;
      Object.assign(state.ship, { x: 640, y: 360, vx: 0, vy: 0, angle: -Math.PI / 2 });
      state.sites = SITES.map(s => ({ ...s, charted: s.id === 'ashen' }));
      state.log = [welcome, 'Found: Sulphur vents sing under the crust.'];
      state.scan = null;
      state.flare = { phase: 'idle', t: 0, nextIn: 40, bandX: 0, hitDone: false };
      clear();
    } else if (name === 'scan') {
      state.screen = 'play'; state.time = 40; state.he3 = 0;
      Object.assign(state.ship, { x: 400, y: 380, vx: 0, vy: 0 });
      state.scan = { siteId: 'ashen', progress: 0.55 };
      state.log = [welcome];
      clear();
    } else if (name === 'hazard') {
      state.screen = 'play'; state.time = 130;
      Object.assign(state.ship, { x: 620, y: 380, vx: 0, vy: 0, hull: 78 });
      state.flare = { phase: 'warning', t: 1.2, nextIn: 0, bandX: 0, hitDone: false };
      state.log = [welcome, 'SOLAR FLARE INCOMING — clear the sweep path!'];
      state.scan = null;
      clear();
    } else if (name === 'victory') {
      state.screen = 'victory'; state.time = 412; state.winAt = 412;
      state.he3 = 185; state.salvage = 25; state.docked = true;
      Object.assign(state.ship, { x: 140, y: 600 });
      state.sites = SITES.map(s => ({ ...s, charted: true, locked: false }));
      state.log = [
        'Docked at Cinder Station. Fuel and hull restoring.',
        ...state.sites.filter(s => s.id !== 'cinder').map(s => 'Found: ' + s.log),
        "THE BELT IS CHARTED. Rook Vane brings the Kestrel's Lantern home.",
      ];
      state.scan = null; state.keys = {}; state.autopilot = null;
    }
  },
};
