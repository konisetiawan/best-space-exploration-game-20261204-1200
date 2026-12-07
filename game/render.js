export function render(ctx, state) {
  const w = ctx.canvas.width, h = ctx.canvas.height, t = state.time || 0, tau = Math.PI * 2;
  const ship = state.ship || { x: w / 2, y: h / 2, angle: 0, shake: 0 };
  const sites = state.sites || [], asteroids = state.asteroids || [], stars = state.stars || [];

  ctx.fillStyle = "#05070f"; ctx.fillRect(0, 0, w, h);
  const nebula = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(.55, color); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save(); ctx.globalAlpha = .42; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  };
  nebula(300, 200, 260, "#2a1503"); nebula(900, 500, 280, "#03252a"); nebula(950, 120, 220, "#1a0b2e");
  for (const s of stars) {
    ctx.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + (s.tw || 0)));
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r || 1, 0, tau); ctx.fill();
  }
  ctx.globalAlpha = .05; ctx.fillStyle = "#8da4c8";
  for (let x = 0; x < w; x += 80) for (let y = 0; y < h; y += 80) ctx.fillRect(x, y, 1, 1);
  ctx.globalAlpha = 1;

  ctx.save();
  const shake = ship.shake || 0;
  if (shake > 0) ctx.translate((Math.random() * 2 - 1) * shake * 6, (Math.random() * 2 - 1) * shake * 6);

  const text = (value, x, y, size = 13, color = "#fff") => {
    ctx.font = `bold ${size}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, size * .24); ctx.strokeStyle = "rgba(0,0,0,.88)"; ctx.strokeText(value, x, y);
    ctx.fillStyle = color; ctx.fillText(value, x, y);
  };

  const station = (s, c) => {
    ctx.save(); ctx.translate(s.x, s.y); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, s.radius, 0, tau); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = t * .8 + i * tau / 6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * s.radius * .3, Math.sin(a) * s.radius * .3);
      ctx.lineTo(Math.cos(a) * s.radius * .92, Math.sin(a) * s.radius * .92); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, s.radius * .24, 0, tau); ctx.fill();
    ctx.globalAlpha = .25 + .75 * Math.abs(Math.sin(t * 4)); ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.arc(s.radius * .98, 0, 4, 0, tau); ctx.fill(); ctx.restore();
  };

  const planet = (s, c) => {
    const g = ctx.createRadialGradient(s.x, s.y, s.radius * .6, s.x, s.y, s.radius * 1.9);
    g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius * 1.9, 0, tau); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, tau); ctx.fillStyle = c; ctx.fill(); ctx.clip();
    ctx.globalAlpha = .22; ctx.fillStyle = "#1b0903";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.ellipse(s.x, s.y + (i - 1.5) * s.radius * .38, s.radius * 1.15, s.radius * .1, -.18, 0, tau); ctx.fill();
    }
    ctx.globalAlpha = .16; ctx.fillStyle = "#ffd7a3";
    ctx.beginPath(); ctx.arc(s.x - s.radius * .35, s.y - s.radius * .4, s.radius * .45, 0, tau); ctx.fill(); ctx.restore();
  };

  const moon = (s, c) => {
    ctx.save(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, tau); ctx.fill();
    ctx.strokeStyle = "rgba(220,245,255,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
    for (const [dx, dy, rr] of [[-.35, -.2, .24], [.18, .32, .18], [.3, -.28, .14]]) {
      ctx.fillStyle = "rgba(30,80,130,.35)"; ctx.beginPath(); ctx.arc(s.x + dx * s.radius, s.y + dy * s.radius, rr * s.radius, 0, tau); ctx.fill();
      ctx.strokeStyle = "rgba(190,230,255,.35)"; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  };

  const derelict = (s, c) => {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(-.25); ctx.strokeStyle = c; ctx.lineWidth = 1.5;
    ctx.fillStyle = "#7d8594"; ctx.fillRect(-20, -10, 38, 13); ctx.strokeRect(-20, -10, 38, 13);
    ctx.save(); ctx.rotate(.5); ctx.fillStyle = "#5f6673"; ctx.fillRect(-4, 3, 28, 10); ctx.strokeRect(-4, 3, 28, 10); ctx.restore();
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(18, -24); ctx.lineTo(8, -31); ctx.lineTo(14, -43); ctx.stroke();
    ctx.fillStyle = "#ff7a7a"; ctx.beginPath(); ctx.arc(14, -43, 2.5, 0, tau); ctx.fill(); ctx.restore();
  };

  const goldRock = (s, c) => {
    ctx.save(); ctx.translate(s.x, s.y); ctx.beginPath();
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * tau, rr = s.radius * (.72 + .28 * Math.abs(Math.sin(i * 2.7 + s.x * .01)));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = "#fff0a8"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(80,45,0,.55)";
    for (let i = 0; i < 8; i++) {
      const a = i * 2.13, d = s.radius * (.2 + .5 * ((i * 7) % 10) / 10);
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, i % 3 === 0 ? 2.5 : 1.5, 0, tau); ctx.fill();
    }
    ctx.restore();
  };

  const anomaly = (s, c) => {
    ctx.save(); ctx.translate(s.x, s.y);
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = .55 - i * .1; ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, s.radius * (.45 + i * .2) + Math.sin(t * 2 + i) * 5, 0, tau); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s.radius * .55);
    g.addColorStop(0, "#f4dcff"); g.addColorStop(.35, c); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s.radius * .55, 0, tau); ctx.fill();
    ctx.strokeStyle = "#e7c4ff"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = t * 1.7 + i * tau / 3; ctx.beginPath(); ctx.arc(0, 0, s.radius * .32, a, a + 1.1); ctx.stroke();
    }
    ctx.restore();
  };

  for (const s of sites) {
    const hovered = state.hoverSite === s.id || state.hoverSite === s || (state.hoverSite && state.hoverSite.id === s.id);
    ctx.save(); ctx.setLineDash([4, 7]); ctx.globalAlpha = hovered ? .34 : .12; ctx.strokeStyle = hovered ? "#ffd24a" : "#9db2d6";
    ctx.lineWidth = hovered ? 1.5 : 1; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius + 40, 0, tau); ctx.stroke(); ctx.restore();
    const c = s.locked ? "#5b536e" : s.color;
    if (s.kind === "station") station(s, c);
    else if (s.kind === "planet") planet(s, c);
    else if (s.kind === "moon") moon(s, c);
    else if (s.kind === "derelict") derelict(s, c);
    else if (s.kind === "asteroid") goldRock(s, c);
    else if (s.kind === "anomaly") anomaly(s, c);
    if (s.charted) {
      ctx.save(); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius + 6, 0, tau); ctx.stroke();
      const cx = s.x + s.radius + 10, cy = s.y - s.radius - 10;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 5, cy); ctx.lineTo(cx - 1, cy + 4); ctx.lineTo(cx + 6, cy - 5); ctx.stroke(); ctx.restore();
    }
    if (s.locked) {
      const px = s.x, py = s.y + s.radius + 18;
      ctx.save(); ctx.fillStyle = "#8b829f"; ctx.fillRect(px - 6, py - 5, 12, 10);
      ctx.strokeStyle = "#8b829f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py - 5, 4, Math.PI, 0); ctx.stroke(); ctx.restore();
      text("LOCKED — chart 4 sites", px, py + 14, 10, "#a59bb9");
    }
    text(s.name, s.x, s.y - s.radius - 26, 13, "#fff");
  }

  ctx.save(); ctx.setLineDash([3, 8]); ctx.strokeStyle = "rgba(160,180,210,.18)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(620, 380, 130, 0, tau); ctx.stroke(); ctx.restore();
  for (const rock of asteroids) {
    ctx.save(); ctx.translate(rock.x, rock.y); ctx.rotate(rock.rot || 0); ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * tau, rr = rock.r * (.68 + .32 * Math.abs(Math.sin(i * 3.1 + rock.x * .03)));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = "#4b463f"; ctx.fill(); ctx.strokeStyle = "#817463"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "rgba(220,200,170,.14)"; ctx.beginPath(); ctx.arc(-rock.r * .25, -rock.r * .2, rock.r * .32, 0, tau); ctx.fill(); ctx.restore();
  }

  if (state.flare) {
    if (state.flare.phase === "warning") {
      const pulse = .35 + .65 * Math.abs(Math.sin(t * 5));
      ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = "rgba(255,122,42,.18)"; ctx.fillRect(w / 2 - 170, 16, 340, 34);
      ctx.strokeStyle = "#ff9a3c"; ctx.lineWidth = 1.5; ctx.strokeRect(w / 2 - 170, 16, 340, 34); ctx.restore();
      text("SOLAR FLARE INCOMING", w / 2, 33, 17, "#ffb266");
    } else if (state.flare.phase === "active") {
      const bx = state.flare.bandX == null ? w / 2 : state.flare.bandX;
      const band = ctx.createLinearGradient(bx - 70, 0, bx + 70, 0);
      band.addColorStop(0, "rgba(255,122,42,0)"); band.addColorStop(.5, "rgba(255,122,42,.18)"); band.addColorStop(1, "rgba(255,122,42,0)");
      ctx.fillStyle = band; ctx.fillRect(bx - 70, 0, 140, h);
      ctx.save(); ctx.strokeStyle = "#ff9a3c"; ctx.lineWidth = 2; ctx.shadowColor = "#ff7a2a"; ctx.shadowBlur = 22;
      ctx.globalAlpha = .5 + .5 * Math.abs(Math.sin(t * 6));
      ctx.beginPath(); ctx.moveTo(bx - 70, 0); ctx.lineTo(bx - 70, h); ctx.moveTo(bx + 70, 0); ctx.lineTo(bx + 70, h); ctx.stroke(); ctx.restore();
    }
  }

  if (state.autopilot) {
    const ax = state.autopilot.x, ay = state.autopilot.y;
    ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(ax, ay); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(ax - 6, ay - 6); ctx.lineTo(ax + 6, ay + 6); ctx.moveTo(ax + 6, ay - 6); ctx.lineTo(ax - 6, ay + 6); ctx.stroke(); ctx.restore();
  }

  ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle || 0);
  if (ship.thrusting) {
    const flicker = .8 + .2 * Math.sin(t * 45), len = (13 + Math.sin(t * 37) * 4 + Math.sin(t * 19) * 3) * flicker;
    ctx.globalAlpha = .9; ctx.fillStyle = "#ff7a2a";
    ctx.beginPath(); ctx.moveTo(-18, -5); ctx.lineTo(-18 - len, 0); ctx.lineTo(-18, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.moveTo(-18, -2.5); ctx.lineTo(-18 - len * .62, 0); ctx.lineTo(-18, 2.5); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#f2e3c2"; ctx.strokeStyle = "#87693f"; ctx.lineWidth = 1.5; ctx.beginPath();
  ctx.moveTo(24, 0); ctx.quadraticCurveTo(15, -7, -2, -8); ctx.lineTo(-16, -5); ctx.quadraticCurveTo(-22, -2, -22, 0);
  ctx.quadraticCurveTo(-22, 2, -16, 5); ctx.lineTo(-2, 8); ctx.quadraticCurveTo(15, 7, 24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ff8a3c"; ctx.fillRect(-12, -1.5, 34, 3);
  ctx.fillStyle = "#4fd6ff"; ctx.strokeStyle = "#173d4d"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(8, 0, 3.5, 0, tau); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d8c49c"; ctx.strokeStyle = "#87693f";
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.rect(-8, side > 0 ? 7 : -12, 16, 5); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  if (state.docked) text("DOCKED — refuelling", ship.x, ship.y + 32, 12, "#9fffc4");

  if (state.scan) {
    const site = sites.find(s => s.id === state.scan.siteId);
    if (site) {
      const p = Math.max(0, Math.min(1, state.scan.progress || 0)), rr = site.radius + 18;
      ctx.save(); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.shadowColor = "#ffd24a"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(site.x, site.y, rr, -Math.PI / 2, -Math.PI / 2 + p * tau); ctx.stroke(); ctx.restore();
      text("SCANNING…", site.x, site.y - rr - 16, 12, "#ffe28a");
    }
  }

  const fmtTime = (seconds) => {
    const t = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0));
  const chartedSites = state.sites.filter(s => s.charted).length;
  const lightText = (s, x, y, font, color = "#fff", align = "left") => {
    ctx.font = font; ctx.textAlign = align; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(2,5,12,0.9)";
    ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  const bar = (x, y, label, value, color) => {
    const v = clamp(value);
    lightText(label, x, y + 12, "bold 11px system-ui, sans-serif", "#bdc4d0");
    ctx.fillStyle = "rgba(20,27,39,0.95)"; ctx.fillRect(x + 40, y, 200, 14);
    ctx.fillStyle = color; ctx.fillRect(x + 40, y, 200 * v / 100, 14);
    lightText(`${Math.round(v)}%`, x + 244, y + 12, "bold 11px system-ui, sans-serif", "#fff");
  };
  const wrap = (value, max = 26) => {
    const words = String(value).split(/\s+/); const lines = []; let line = "";
    for (const word of words) { if (line && (line + " " + word).length > max) { lines.push(line); line = word; } else line += (line ? " " : "") + word; }
    if (line) lines.push(line); return lines;
  };
  ctx.fillStyle = "rgba(4,8,18,0.72)"; ctx.fillRect(0, 0, 1280, 64);
  lightText("HELIUM-3", 22, 18, "11px system-ui, sans-serif", "#aab4c4");
  lightText(String(state.he3 ?? 0), 22, 49, "bold 28px system-ui, sans-serif", "#ffd24a");
  lightText(`SALVAGE ${state.salvage ?? 0}`, 142, 39, "13px system-ui, sans-serif", "#f0d98f");
  const hull = clamp(state.ship.hull), fuel = clamp(state.ship.fuel);
  bar(270, 25, "HULL", hull, hull > 50 ? "#46c26a" : hull >= 25 ? "#e0a63c" : "#d94a3c");
  bar(535, 25, "FUEL", fuel, "#46b8c2");
  lightText(`SITES ${chartedSites}/6`, 800, 41, "bold 20px system-ui, sans-serif");
  lightText(fmtTime(state.time), 1000, 41, "bold 20px system-ui, sans-serif", "#fff", "right");
  ctx.fillStyle = "rgba(4,8,18,0.78)"; ctx.fillRect(1030, 76, 230, 484);
  ctx.strokeStyle = "rgba(255,210,74,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(1030.5, 76.5, 229, 483);
  lightText("SHIP'S LOG", 1048, 99, "bold 13px system-ui, sans-serif", "#ffd24a");
  const logs = Array.isArray(state.log) ? state.log.slice(-5) : [];
  if (!logs.length) { ctx.save(); ctx.globalAlpha = 0.65; lightText("No entries yet — fly to a site and scan it.", 1048, 126, "italic 12px system-ui, sans-serif", "#c5ccd6"); ctx.restore(); }
  else {
    let ly = 122;
    logs.forEach((entry, i) => { ctx.save(); ctx.globalAlpha = i === logs.length - 1 ? 1 : 0.55;
      const value = typeof entry === "string" ? entry : (entry.text ?? entry.message ?? String(entry));
      for (const line of wrap(value)) { if (ly > 548) break; lightText(line, 1048, ly, "12px system-ui, sans-serif", "#f1f3f7"); ly += 16; }
      ly += 7; ctx.restore();
    });
  }
  lightText("WASD thrust · Click autopilot · Hold E to scan · Dock at Cinder to refuel", 640, 704, "13px system-ui, sans-serif", "#c5ccd6", "center");
  const blink = 0.4 + 0.6 * Math.abs(Math.sin((Number(state.time) || 0) * 3));
  if (state.screen === "title") {
    ctx.fillStyle = "rgba(3,5,12,0.72)"; ctx.fillRect(0, 0, 1280, 720);
    lightText("STARLIGHT TRAWLER", 640, 250, "bold 54px system-ui, sans-serif", "#ffd24a", "center");
    lightText("Harvest the Ember Belt", 640, 300, "24px system-ui, sans-serif", "#fff", "center");
    lightText("Chart six sites. Harvest the Belt. Come home.", 640, 350, "16px system-ui, sans-serif", "#e0e3eb", "center");
    ctx.save(); ctx.globalAlpha = blink; lightText("Enter / click to begin", 640, 410, "18px system-ui, sans-serif", "#fff", "center"); ctx.restore();
  } else if (state.screen === "victory") {
    ctx.fillStyle = "rgba(3,5,12,0.8)"; ctx.fillRect(0, 0, 1280, 720);
    lightText("THE BELT IS CHARTED", 640, 170, "bold 44px system-ui, sans-serif", "#ffd24a", "center");
    lightText(`Helium-3: ${state.he3 ?? 0} · Salvage: ${state.salvage ?? 0} · Time: ${fmtTime(state.time)}`, 640, 230, "20px system-ui, sans-serif", "#fff", "center");
    (Array.isArray(state.log) ? state.log.slice(-8) : []).forEach((entry, i) => lightText(wrap(typeof entry === "string" ? entry : (entry.text ?? entry.message ?? String(entry)), 72)[0], 640, 280 + i * 29, "14px system-ui, sans-serif", "#e9edf4", "center"));
    ctx.save(); ctx.globalAlpha = blink; lightText("R to fly again", 640, 580, "18px system-ui, sans-serif", "#fff", "center"); ctx.restore();
  } else if (state.screen === "dead") {
    ctx.fillStyle = "rgba(20,4,6,0.8)"; ctx.fillRect(0, 0, 1280, 720);
    lightText("THE LANTERN GOES DARK", 640, 250, "bold 40px system-ui, sans-serif", "#ff7a6a", "center");
    lightText("hull breached — the Kestrel's Lantern is adrift", 640, 310, "16px system-ui, sans-serif", "#fff", "center");
    lightText(`Sites charted: ${chartedSites}/6 — progress kept`, 640, 350, "16px system-ui, sans-serif", "#fff", "center");
    ctx.save(); ctx.globalAlpha = blink; lightText("R to relaunch from Cinder", 640, 420, "18px system-ui, sans-serif", "#fff", "center"); ctx.restore();
  }
  ctx.restore();
}
