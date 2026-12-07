export const MAP = { w: 1280, h: 720 };

export const SITES = [
  { id: 'cinder', name: 'Cinder Station', x: 140, y: 600, radius: 46, color: '#ff9a3c', kind: 'station', log: 'Cinder Station: home. Fuel full, hull patched.', reward: null, locked: false },
  { id: 'ashen', name: 'Ashen Mire', x: 330, y: 380, radius: 52, color: '#ff7a2a', kind: 'planet', log: 'Sulphur vents sing under the crust.', reward: { he3: 40 }, locked: false },
  { id: 'frostbite', name: 'Frostbite', x: 560, y: 180, radius: 40, color: '#7ec8ff', kind: 'moon', log: 'Ice cores hide old water — and old footprints.', reward: { he3: 35 }, locked: false },
  { id: 'choir', name: 'Derelict "Hollow Choir"', x: 760, y: 470, radius: 44, color: '#b9c4d6', kind: 'derelict', log: 'The choir sang once. Its hymn book is still warm.', reward: { salvage: 25 }, locked: false },
  { id: 'motherlode', name: 'Motherlode', x: 950, y: 300, radius: 48, color: '#ffd24a', kind: 'asteroid', log: 'Helium-3 veins thick as tree roots.', reward: { he3: 60 }, locked: false },
  { id: 'pale', name: 'The Pale Signal', x: 940, y: 130, radius: 42, color: '#c07bff', kind: 'anomaly', log: 'Something out there answered the scan. It knows our name now.', reward: { he3: 50 }, locked: true },
];

export const ASTEROID_FIELD = { x: 620, y: 380, radius: 130, count: 14 };

export const FLARE = { warnSeconds: 3, sweepSeconds: 6, damage: 20, periodSeconds: 45 };

export function createAsteroids() {
  const rocks = [];
  for (let i = 0; i < ASTEROID_FIELD.count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * ASTEROID_FIELD.radius;
    const driftAngle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 8;
    rocks.push({
      x: clamp(ASTEROID_FIELD.x + Math.cos(angle) * dist, 40, 1000),
      y: ASTEROID_FIELD.y + Math.sin(angle) * dist,
      r: 8 + Math.random() * 12,
      vx: Math.cos(driftAngle) * speed,
      vy: Math.sin(driftAngle) * speed,
      rot: Math.random() * Math.PI * 2,
      vr: -0.4 + Math.random() * 0.8,
      hitAt: -99,
    });
  }
  return rocks;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function siteById(sites, id) {
  return sites.find((site) => site.id === id) ?? null;
}

export function chartedCount(sites) {
  return sites.filter((site) => site.charted === true).length;
}
