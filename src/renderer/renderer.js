const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const versionEl = document.getElementById("version");
const updateStatusEl = document.getElementById("updateStatus");
const applyUpdateBtn = document.getElementById("applyUpdate");

const keys = new Set();

window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
});

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const world = {
  w: canvas.width,
  h: canvas.height,
  time: 0,
  score: 0,
  shake: 0,
  player: {
    x: canvas.width * 0.5,
    y: canvas.height * 0.55,
    vx: 0,
    vy: 0,
    r: 14,
    dash: 0
  },
  orbs: Array.from({ length: 10 }, () => ({
    x: rand(70, canvas.width - 70),
    y: rand(120, canvas.height - 70),
    r: rand(6, 10),
    p: rand(0, Math.PI * 2)
  }))
};

function update(dt) {
  const p = world.player;
  const accel = (keys.has("shift") ? 1650 : 980) * dt;
  const maxSpeed = keys.has("shift") ? 520 : 330;

  let ax = 0;
  let ay = 0;
  if (keys.has("arrowleft") || keys.has("a")) ax -= 1;
  if (keys.has("arrowright") || keys.has("d")) ax += 1;
  if (keys.has("arrowup") || keys.has("w")) ay -= 1;
  if (keys.has("arrowdown") || keys.has("s")) ay += 1;

  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;

  p.vx += ax * accel;
  p.vy += ay * accel;

  // A little friction so it feels game-y.
  const friction = keys.has("shift") ? 0.90 : 0.86;
  p.vx *= Math.pow(friction, dt * 60);
  p.vy *= Math.pow(friction, dt * 60);

  const speed = Math.hypot(p.vx, p.vy);
  if (speed > maxSpeed) {
    const s = maxSpeed / (speed || 1);
    p.vx *= s;
    p.vy *= s;
  }

  p.x = clamp(p.x + p.vx * dt, 30, world.w - 30);
  p.y = clamp(p.y + p.vy * dt, 80, world.h - 30);

  world.shake = Math.max(0, world.shake - dt * 2.5);

  // Orb collisions
  for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
    const o = world.orbs[i];
    o.p += dt * 1.8;
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    if (dx * dx + dy * dy < (o.r + p.r + 2) ** 2) {
      world.orbs.splice(i, 1);
      world.score += 1;
      world.shake = Math.min(1, world.shake + 0.35);
      // Respawn one elsewhere to keep the loop going.
      world.orbs.push({
        x: rand(70, canvas.width - 70),
        y: rand(120, canvas.height - 70),
        r: rand(6, 10),
        p: rand(0, Math.PI * 2)
      });
    }
  }
}

function draw() {
  const t = world.time;
  const p = world.player;

  // Screen shake
  const shakeAmp = world.shake * 8;
  const sx = (Math.random() - 0.5) * shakeAmp;
  const sy = (Math.random() - 0.5) * shakeAmp;

  ctx.save();
  ctx.clearRect(0, 0, world.w, world.h);
  ctx.translate(sx, sy);

  // Background grid
  ctx.fillStyle = "#070a18";
  ctx.fillRect(0, 0, world.w, world.h);

  ctx.globalAlpha = 0.26;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= world.w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.h);
    ctx.stroke();
  }
  for (let y = 0; y <= world.h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(world.w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Orbs
  for (const o of world.orbs) {
    const pulse = 0.5 + 0.5 * Math.sin(o.p + t * 2.2);
    const r = o.r + pulse * 3;

    const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r * 4.2);
    g.addColorStop(0, "rgba(105, 240, 255, 0.95)");
    g.addColorStop(0.25, "rgba(105, 240, 255, 0.25)");
    g.addColorStop(1, "rgba(105, 240, 255, 0)");

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 90);
  glow.addColorStop(0, "rgba(185, 255, 90, 0.28)");
  glow.addColorStop(1, "rgba(185, 255, 90, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  const ang = Math.atan2(p.vy, p.vx);
  ctx.rotate(speedToAngle(ang, p.vx, p.vy));
  roundedRect(ctx, -18, -14, 36, 28, 10);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(105,240,255,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Direction eye
  ctx.fillStyle = "rgba(7, 10, 24, 0.9)";
  ctx.beginPath();
  ctx.arc(9, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Score
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = "700 16px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial";
  ctx.fillText(`Score: ${world.score}`, 18, 34);

  ctx.restore();
}

function speedToAngle(ang, vx, vy) {
  const sp = Math.hypot(vx, vy);
  if (sp < 20) return lerp(0, ang, 0.25);
  return ang;
}

function roundedRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  world.time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

async function boot() {
  if (window.ayks?.getVersion) {
    const v = await window.ayks.getVersion();
    versionEl.textContent = `v${v}`;
  }

  // Update UI hooks (no-ops in dev; main only emits events when packaged)
  if (window.ayks?.onUpdateProgress) {
    window.ayks.onUpdateProgress((p) => {
      updateStatusEl.textContent = `Update downloading: ${Math.round(p.percent)}%`;
    });
  }
  if (window.ayks?.onUpdateDownloaded) {
    window.ayks.onUpdateDownloaded((info) => {
      updateStatusEl.textContent = `Update ready: v${info.version || "?"}`;
      applyUpdateBtn.hidden = false;
    });
  }

  applyUpdateBtn.addEventListener("click", async () => {
    applyUpdateBtn.disabled = true;
    updateStatusEl.textContent = "Restarting to apply update...";
    await window.ayks.quitAndInstall();
  });

  requestAnimationFrame(frame);
}

boot();

