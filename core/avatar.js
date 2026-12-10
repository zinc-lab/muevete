// Avatar Muvi que copia tus movimientos
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- Avatar: "Muvi", un robotito que copia tus movimientos ----------
let showCam = false;
try { showCam = localStorage.getItem("showCam") === "1"; } catch {}
const AV = { body:"#39c6b0", dark:"#1f8f7e", light:"#8ff0df", face:"#0d1b2a", eye:"#ffffff" };
function drawSkeleton(hl=null, alpha=1){
  if (!body) return;
  const P = (i) => ({ x: body[i].x*W, y: body[i].y*H });
  const ok = (i) => vis(i);
  if (!ok(LSH) || !ok(RSH)) return;
  const ls = P(LSH), rs = P(RSH);
  // Con el ajuste de alcance la imagen se amplía: el robot se adelgaza para no tapar el juego
  const sw = Math.max(Math.hypot(ls.x-rs.x, ls.y-rs.y), .06*H) * (CAL ? .65 : 1);
  const limbW = sw*.32;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const outline = hl || AV.dark;
  const limb = (a, b, w) => { if (!ok(a) || !ok(b)) return; const p = P(a), q = P(b);
    ctx.strokeStyle = outline; ctx.lineWidth = w + 6*DPR; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
    ctx.strokeStyle = AV.body; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke(); };
  // Piernas detrás del cuerpo
  limb(LHIP, LKN, limbW*1.1); limb(LKN, LANK, limbW); limb(RHIP, RKN, limbW*1.1); limb(RKN, RANK, limbW);
  for (const a of [LANK, RANK]) if (ok(a)) { const f = P(a);
    ctx.fillStyle = outline; ctx.beginPath(); ctx.ellipse(f.x, f.y+limbW*.2, limbW*.9, limbW*.55, 0, 0, 7); ctx.fill(); }
  // Cuerpo
  const hipsOk = ok(LHIP) && ok(RHIP);
  const lh = hipsOk ? P(LHIP) : { x: ls.x, y: ls.y + sw*1.4 }, rh = hipsOk ? P(RHIP) : { x: rs.x, y: rs.y + sw*1.4 };
  const pad = sw*.18;
  ctx.fillStyle = AV.body; ctx.strokeStyle = outline; ctx.lineWidth = pad + 6*DPR;
  ctx.beginPath(); ctx.moveTo(ls.x, ls.y); ctx.lineTo(rs.x, rs.y); ctx.lineTo(rh.x, rh.y); ctx.lineTo(lh.x, lh.y); ctx.closePath();
  ctx.stroke(); ctx.lineWidth = pad; ctx.strokeStyle = AV.body; ctx.stroke(); ctx.fill();
  // Panel del pecho con luz
  const cx = (ls.x+rs.x+lh.x+rh.x)/4, cy = (ls.y+rs.y)/2*.6 + (lh.y+rh.y)/2*.4;
  ctx.fillStyle = AV.light; ctx.beginPath(); ctx.arc(cx, cy, sw*.16, 0, 7); ctx.fill();
  ctx.fillStyle = hl || "#ffd23f"; ctx.beginPath(); ctx.arc(cx, cy, sw*.08, 0, 7); ctx.fill();
  // Brazos delante
  limb(LSH, LEL, limbW); limb(LEL, LWR, limbW*.9); limb(RSH, REL, limbW); limb(REL, RWR, limbW*.9);
  for (const w of [LWR, RWR]) if (ok(w)) { const h = P(w);
    ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(h.x, h.y, limbW*.8, 0, 7); ctx.fill();
    ctx.fillStyle = AV.light; ctx.beginPath(); ctx.arc(h.x, h.y, limbW*.55, 0, 7); ctx.fill(); }
  // Cabeza: centrada sobre la nariz, inclinada según los hombros
  const nose = ok(NOSE) ? P(NOSE) : { x:(ls.x+rs.x)/2, y:(ls.y+rs.y)/2 - sw*.9 };
  const hr = sw*.55, tilt = Math.atan2(rs.y-ls.y, rs.x-ls.x);
  ctx.translate(nose.x, nose.y - hr*.15); ctx.rotate(tilt);
  ctx.strokeStyle = outline; ctx.lineWidth = 4*DPR;
  ctx.beginPath(); ctx.moveTo(0, -hr); ctx.lineTo(0, -hr*1.45); ctx.stroke();
  ctx.fillStyle = hl || "#ff4d6d"; ctx.beginPath(); ctx.arc(0, -hr*1.5, hr*.14, 0, 7); ctx.fill();
  ctx.fillStyle = AV.body; ctx.lineWidth = 6*DPR;
  ctx.beginPath(); ctx.roundRect(-hr, -hr, hr*2, hr*1.8, hr*.55); ctx.fill(); ctx.stroke();
  ctx.fillStyle = AV.face; ctx.beginPath(); ctx.roundRect(-hr*.75, -hr*.7, hr*1.5, hr*1.1, hr*.4); ctx.fill();
  const blink = (performance.now() % 3800) < 140;
  ctx.fillStyle = AV.eye;
  for (const ex of [-.32, .32]) {
    if (blink) ctx.fillRect(ex*hr - hr*.13, -hr*.2, hr*.26, hr*.06);
    else { ctx.beginPath(); ctx.arc(ex*hr, -hr*.18, hr*.13, 0, 7); ctx.fill(); } }
  ctx.strokeStyle = AV.light; ctx.lineWidth = 3*DPR; ctx.beginPath(); ctx.arc(0, hr*.05, hr*.22, .2*Math.PI, .8*Math.PI); ctx.stroke();
  ctx.restore();
}

