// Fondos ilustrados de cada juego
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- Fondos ilustrados ----------
const bgCache = {};
function bgLayer(kind){
  const key = kind + W + "x" + H;
  if (bgCache[key]) return bgCache[key];
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const grad = (stops) => { const l = g.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => l.addColorStop(o, col)); return l; };
  const hills = (y, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += W/40) g.lineTo(x, y*H + Math.sin(x/W*6 + seed)*amp*H + Math.sin(x/W*15 + seed*2)*amp*.4*H);
    g.lineTo(W, H); g.fill(); };
  if (kind === "stars" || kind === "menu") {
    g.fillStyle = grad([[0, "#0b1a4a"], [.6, "#3b2a6e"], [1, "#6b3a73"]]); g.fillRect(0, 0, W, H);
    g.fillStyle = "#fff6d6"; g.beginPath(); g.arc(W*.82, H*.2, H*.07, 0, 7); g.fill();
    hills(.78, .04, "#2a1f55", 1); hills(.86, .03, "#1a1440", 3);
  } else if (kind === "dodge") {
    g.fillStyle = grad([[0, "#12062b"], [.5, "#2b0f4d"], [1, "#12062b"]]); g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,77,170,.55)"; g.lineWidth = 2*DPR;
    for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(W/2, H*.5); g.lineTo(W/2 + i*W*.15, H); g.stroke();
      g.globalAlpha = .4; g.beginPath(); g.moveTo(W/2, H*.5); g.lineTo(W/2 + i*W*.15, 0); g.stroke(); g.globalAlpha = 1; }
    for (let k = 1; k < 9; k++) { const y = H*.5 + H*.5*Math.pow(k/8, 2); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  } else if (kind === "poses") {
    g.fillStyle = grad([[0, "#3a1d14"], [1, "#6e3a22"]]); g.fillRect(0, 0, W, H);
    g.fillStyle = "#8b1e2d";
    for (const side of [0, 1]) { const x0 = side ? W : 0, d = side ? -1 : 1; g.beginPath();
      g.moveTo(x0, 0); g.lineTo(x0 + d*W*.16, 0); g.quadraticCurveTo(x0 + d*W*.08, H*.5, x0 + d*W*.12, H); g.lineTo(x0, H); g.fill(); }
    g.fillStyle = "#b02a3d"; g.fillRect(0, 0, W, H*.06);
    g.fillStyle = "#2a1610"; g.fillRect(0, H*.9, W, H*.1);
    const spot = g.createRadialGradient(W/2, H*.88, 0, W/2, H*.88, W*.3);
    spot.addColorStop(0, "rgba(255,236,170,.45)"); spot.addColorStop(1, "rgba(255,236,170,0)");
    g.fillStyle = spot; g.fillRect(0, 0, W, H);
    g.fillStyle = "#d9c9a8"; g.beginPath(); g.ellipse(W/2, H*.93, W*.16, H*.035, 0, 0, 7); g.fill();
  } else if (kind === "rocket") {
    g.fillStyle = grad([[0, "#03040d"], [1, "#0d1838"]]); g.fillRect(0, 0, W, H);
    g.fillStyle = "#c06a3a"; g.beginPath(); g.arc(W*.15, H*.25, H*.12, 0, 7); g.fill();
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.arc(W*.13, H*.22, H*.03, 0, 7); g.fill();
    g.beginPath(); g.arc(W*.19, H*.3, H*.02, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,220,180,.5)"; g.lineWidth = 3*DPR; g.beginPath(); g.ellipse(W*.15, H*.25, H*.2, H*.04, -.3, 0, 7); g.stroke();
  }
  return bgCache[key] = c;
}
const twinkle = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random()*.7, p: Math.random()*6 }));
function drawBg(kind, now){
  ctx.drawImage(bgLayer(kind), 0, 0);
  if (kind === "stars" || kind === "menu") {
    ctx.fillStyle = "#fff";
    for (const t of twinkle) { ctx.globalAlpha = .4 + .6*Math.abs(Math.sin(now/700 + t.p)); ctx.fillRect(t.x*W, t.y*H, 2*DPR, 2*DPR); }
    ctx.globalAlpha = 1;
  } else if (kind === "dodge") {
    const k = (now/900) % 1; ctx.strokeStyle = "rgba(90,180,255,.6)"; ctx.lineWidth = 3*DPR;
    const y = H*.5 + H*.5*k*k; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  if (showCam) drawCamera(.35);
}

