import { saida } from "./gravador.js";
var fxc = document.getElementById("fx");
var fx = fxc.getContext("2d");
var banner = document.getElementById("banner");
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
var CONFETTI = ["#e8c231", "#d4511a", "#2bb3c0", "#f5f0e8"];
var parts = [];
var raf = 0;
var hideT = 0;
var nivel = (n) => n % 500 === 0 ? 3 : n % 100 === 0 ? 2 : 1;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  fxc.width = innerWidth * d;
  fxc.height = innerHeight * d;
  fx.setTransform(d, 0, 0, d, 0, 0);
}
function spawn(tier) {
  const W2 = innerWidth, H = innerHeight, coins = [40, 80, 150][tier - 1], conf = [30, 70, 120][tier - 1];
  for (let i = 0; i < coins; i++) {
    const fromLeft = i % 2 === 0;
    parts.push({
      k: "c",
      x: fromLeft ? W2 * 0.1 : W2 * 0.9,
      y: H * 0.78,
      vx: (fromLeft ? 1 : -1) * (2 + Math.random() * 6),
      vy: -(11 + Math.random() * 10),
      r: 9 + Math.random() * 8,
      a: Math.random() * 6,
      va: 0.15 + Math.random() * 0.2,
      life: 0
    });
  }
  for (let i = 0; i < conf; i++)
    parts.push({
      k: "f",
      x: Math.random() * W2,
      y: -20 - Math.random() * H * 0.4,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      w: 6 + Math.random() * 6,
      h: 3 + Math.random() * 5,
      a: Math.random() * 6,
      va: (Math.random() - 0.5) * 0.4,
      col: CONFETTI[i % 4],
      life: 0
    });
}
function frame() {
  fx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.y < innerHeight + 40 && p.life < 260);
  for (const p of parts) {
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.a += p.va;
    if (p.k === "c") {
      p.vy += 0.5;
      const sx = Math.abs(Math.cos(p.a));
      fx.save();
      fx.translate(p.x, p.y);
      fx.scale(Math.max(sx, 0.15), 1);
      fx.fillStyle = "#e8c231";
      fx.beginPath();
      fx.arc(0, 0, p.r, 0, 7);
      fx.fill();
      fx.strokeStyle = "#a8861a";
      fx.lineWidth = 2.5;
      fx.stroke();
      fx.strokeStyle = "#fff3b0";
      fx.lineWidth = 1.5;
      fx.beginPath();
      fx.arc(0, 0, p.r * 0.6, 0, 7);
      fx.stroke();
      fx.restore();
    } else {
      p.vy += 0.06;
      p.vx *= 0.995;
      fx.save();
      fx.translate(p.x, p.y);
      fx.rotate(p.a);
      fx.fillStyle = p.col;
      fx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      fx.restore();
    }
  }
  if (parts.length) raf = requestAnimationFrame(frame);
  else {
    raf = 0;
    fx.clearRect(0, 0, innerWidth, innerHeight);
  }
}
function reels(n) {
  const box = banner.querySelector(".reels");
  box.innerHTML = "";
  [...String(n)].forEach((d, i) => {
    const cells = [], total = 14;
    for (let k = 0; k < total - 1; k++) cells.push(Math.floor(Math.random() * 10));
    cells.push(+d);
    const reel = document.createElement("div");
    reel.className = "reel";
    const strip = document.createElement("div");
    strip.className = "strip";
    strip.innerHTML = cells.map((c) => `<span>${c}</span>`).join("");
    reel.appendChild(strip);
    box.appendChild(reel);
    if (reduce) {
      strip.style.transform = `translateY(-${total - 1}em)`;
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      strip.style.transition = `transform ${1 + i * 0.28}s cubic-bezier(.15,.85,.25,1)`;
      strip.style.transform = `translateY(-${total - 1}em)`;
    }));
  });
}
function tone(a, f, t0, d, type = "triangle", v = 0.14) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(1e-4, t0 + d);
  o.connect(g);
  g.connect(saida(a));
  o.start(t0);
  o.stop(t0 + d + 0.02);
}
function som(a, tier) {
  const t = a.currentTime;
  for (let i = 0; i < 10; i++) tone(a, 300 + i * 25, t + i * 0.08, 0.03, "square", 0.04);
  const base = t + 0.85;
  const notas = [[1047, 1319, 1568], [1047, 1319, 1568, 2093, 2637], [784, 1047, 1319, 1568, 2093, 2637, 3136]][tier - 1];
  notas.forEach((f, i) => tone(a, f, base + i * 0.07, 0.4));
  for (let i = 0; i < tier * 5; i++) tone(a, 2600 + Math.random() * 1400, base + 0.3 + i * 0.06, 0.09, "sine", 0.06);
}
function celebrate(n, { actx: actx2 = null, vibrate = false, premio: premio2 = null } = {}) {
  const tier = nivel(n);
  banner.className = "t" + tier;
  banner.querySelector(".title").textContent = ["COMBO!", "JACKPOT!", "MEGA JACKPOT!"][tier - 1];
  banner.querySelector(".sub").textContent = n + " saltos";
  const pr = banner.querySelector(".premio");
  if (pr) pr.textContent = premio2 ? premio2.emoji + " " + premio2.nome : "";
  reels(n);
  banner.hidden = false;
  void banner.offsetWidth;
  banner.classList.add("show");
  clearTimeout(hideT);
  hideT = setTimeout(() => {
    banner.classList.remove("show");
    setTimeout(() => {
      banner.hidden = true;
    }, 350);
  }, 2600 + tier * 400);
  if (!reduce) {
    size();
    spawn(tier);
    if (!raf) raf = requestAnimationFrame(frame);
  }
  if (actx2) {
    try {
      som(actx2, tier);
    } catch {
    }
  }
  if (vibrate && navigator.vibrate) navigator.vibrate(tier === 1 ? [40, 40, 40] : [60, 40, 60, 40, 140]);
}

export { fxc, fx, banner, reduce, CONFETTI, parts, raf, hideT, nivel, size, spawn, frame, reels, tone, som, celebrate };
