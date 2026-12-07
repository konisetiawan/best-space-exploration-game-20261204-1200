import { siteById } from './world.js';

const MAP = { minX: 24, maxX: 1010, minY: 84, maxY: 696 };
const FIELD = { x: 517, y: 390, radius: 500 };

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clampSpeed(ship, maxSpeed) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    ship.vx *= scale;
    ship.vy *= scale;
  }
}

function turnTowardVelocity(ship, dt) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed <= 20) return;
  const target = Math.atan2(ship.vy, ship.vx);
  let delta = target - ship.angle;
  delta = ((delta + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  ship.angle += delta * Math.min(1, dt * 8);
}

function keepRockInField(rock, dt) {
  const dx = rock.x - FIELD.x;
  const dy = rock.y - FIELD.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= FIELD.radius || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  rock.x = FIELD.x + nx * (FIELD.radius - 1);
  rock.y = FIELD.y + ny * (FIELD.radius - 1);
  const outward = rock.vx * nx + rock.vy * ny;
  if (outward > 0) {
    rock.vx -= outward * nx;
    rock.vy -= outward * ny;
  }
  rock.vx -= nx * 40 * dt;
  rock.vy -= ny * 40 * dt;
}

export function createShip() {
  return {
    x: 140,
    y: 600,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    hull: 100,
    fuel: 100,
    thrusting: false,
    shake: 0,
  };
}

export function updateShip(state, input, dt) {
  const ship = state.ship;
  const events = [];
  const wasDocked = state.docked === true;
  const up = !!input.up;
  const down = !!input.down;
  const left = !!input.left;
  const right = !!input.right;
  const manual = up || down || left || right;

  ship.thrusting = false;

  if (manual) {
    state.autopilot = null;
    if (ship.fuel > 0) {
      let ax = (right ? 1 : 0) - (left ? 1 : 0);
      let ay = (down ? 1 : 0) - (up ? 1 : 0);
      const length = Math.hypot(ax, ay);
      if (length > 0) {
        ax /= length;
        ay /= length;
        ship.vx += ax * 240 * dt;
        ship.vy += ay * 240 * dt;
        ship.thrusting = true;
        ship.fuel = clamp(ship.fuel - 6 * dt, 0, 100);
      }
    }
  } else if (input.autopilot && ship.fuel > 0) {
    const dx = input.autopilot.x - ship.x;
    const dy = input.autopilot.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 14) {
      state.autopilot = null;
    } else {
      ship.vx += (dx / distance) * 180 * dt;
      ship.vy += (dy / distance) * 180 * dt;
      ship.thrusting = true;
      ship.fuel = clamp(ship.fuel - 2 * dt, 0, 100);
    }
  }

  const drag = Math.exp(-0.35 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship, 260);
  turnTowardVelocity(ship, dt);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  if (ship.x < MAP.minX) {
    ship.x = MAP.minX;
    if (ship.vx < 0) ship.vx *= -0.4;
  } else if (ship.x > MAP.maxX) {
    ship.x = MAP.maxX;
    if (ship.vx > 0) ship.vx *= -0.4;
  }
  if (ship.y < MAP.minY) {
    ship.y = MAP.minY;
    if (ship.vy < 0) ship.vy *= -0.4;
  } else if (ship.y > MAP.maxY) {
    ship.y = MAP.maxY;
    if (ship.vy > 0) ship.vy *= -0.4;
  }

  const cinder = siteById(state.sites, 'cinder');
  if (cinder) {
    const dockDx = ship.x - cinder.x;
    const dockDy = ship.y - cinder.y;
    const dockDist = Math.hypot(dockDx, dockDy);
    const dockSpeed = Math.hypot(ship.vx, ship.vy);
    const manualNow = input.up || input.down || input.left || input.right;

    if (dockDist < cinder.radius + 34 && dockSpeed < 50) {
      state.docked = true;
    }
    if (state.docked) {
      if (dockDist > cinder.radius + 60 || manualNow) {
        state.docked = false;
      } else {
        state.dockT += dt;
        ship.fuel = Math.min(100, ship.fuel + 40 * dt);
        ship.hull = Math.min(100, ship.hull + 5 * dt);
      }
    }
  }
  if (!wasDocked && state.docked) events.push({ type: 'dock' });
  if (wasDocked && !state.docked) events.push({ type: 'undock' });

  ship.shake = Math.max(0, ship.shake - dt * 1.5);

  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;

    const fieldX = rock.x - FIELD.x;
    const fieldY = rock.y - FIELD.y;
    const fieldDist = Math.hypot(fieldX, fieldY);
    if (fieldDist > FIELD.radius) {
      const nx = fieldX / fieldDist;
      const ny = fieldY / fieldDist;
      rock.x = FIELD.x + nx * FIELD.radius;
      rock.y = FIELD.y + ny * FIELD.radius;
      const outward = rock.vx * nx + rock.vy * ny;
      if (outward > 0) {
        rock.vx -= nx * outward;
        rock.vy -= ny * outward;
      }
      rock.vx -= nx * 40 * dt;
      rock.vy -= ny * 40 * dt;
    }

    const rockDx = ship.x - rock.x;
    const rockDy = ship.y - rock.y;
    const rockDist = Math.hypot(rockDx, rockDy);
    const lastHit = rock.hitAt || 0;
    if (rockDist < rock.r + 14 && state.time - lastHit > 1.5) {
      rock.hitAt = state.time;
      ship.hull -= 12;
      ship.shake = 1;
      const nx = rockDist > 0.001 ? rockDx / rockDist : 1;
      const ny = rockDist > 0.001 ? rockDy / rockDist : 0;
      ship.vx += nx * 120;
      ship.vy += ny * 120;
      events.push({ type: 'hit' });
    }
  }

  return events;
}
