// Textos, botones de mano, menú, ajustes, pausa y resultados
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

function text(t, x, y, size, color="#f4f6ff", align="center", maxW=.92){
  const S = Math.min(H, W*.56);
  ctx.font = `800 ${size*S}px system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillText(t, x*W+3*DPR, y*H+3*DPR, maxW*W);
  ctx.fillStyle = color; ctx.fillText(t, x*W, y*H, maxW*W);
}
function roundRect(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x*W, y*H, w*W, h*H, r*H); }
function hud(score, timeLeft, extra=""){
  text(`${score}`, .04, .07, .07, "#ffd23f", "left");
  text(`${Math.max(0,Math.ceil(timeLeft))}`, .96, .07, .07, "#f4f6ff", "right");
  if (extra) text(extra, .5, .07, .045);
}
// Instrucción corta arriba en el centro: qué movimiento hay que hacer AHORA («¡Agáchate!»)
function instruccion(t, color="#ffd23f"){
  const S = Math.min(H, W*.56), fs = .05*S;
  ctx.font = `900 ${fs}px system-ui, sans-serif`;
  const bw = ctx.measureText(t).width + fs*1.6, bh = fs*1.7, bx = W/2 - bw/2, by = .15*H;
  ctx.fillStyle = "rgba(5,8,20,.75)"; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh/2); ctx.fill();
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, W/2, by + bh/2);
}
function noBodyWarning(){ if (!body) text("No te veo: colócate delante de la cámara", .5, .5, .05, "#ff4d6d"); }

// Botones que se pulsan dejando la mano encima
function holdButtons(btns, now, soloCerca = false){
  // soloCerca: en los juegos, la mano solo se dibuja al acercarla al botón (si no, flota suelta sobre el juego)
  // Solo se carga UN botón a la vez. Si ya hay uno cargándose, manda ese mientras alguna mano siga encima.
  // Si no hay ninguno, empieza el de la mano más alta (la que se ha levantado para elegir).
  const hs = handsList();
  const inside = (h, b) => h.x > b.x && h.x < b.x+b.w && h.y > b.y && h.y < b.y+b.h;
  let act = btns.find(b => b.t0 && hs.some(h => inside(h, b)));
  if (!act) {
    const mano = [...hs].sort((a, c) => a.y - c.y).find(h => btns.some(b => inside(h, b)));
    act = mano ? btns.find(b => inside(mano, b)) : null;
  }
  const cursor = act ? hs.filter(h => inside(h, act)).sort((a, c) => a.y - c.y)[0] : null;
  for (const b of btns) {
    if (b === act) b.t0 ??= now; else b.t0 = null;
    const over = b === act;
    const k = b.t0 ? clamp((now-b.t0)/HOLD_MS, 0, 1) : 0;
    roundRect(b.x, b.y, b.w, b.h, .02); ctx.fillStyle = over ? "#2e3a70" : "#1a2142"; ctx.fill();
    ctx.lineWidth = 4*DPR; ctx.strokeStyle = b.color || "#5ab4ff"; ctx.stroke();
    // (la carga se ve solo en el anillo de la mano; el botón solo se ilumina)
    text(b.label, b.x+b.w/2, b.y+b.h*(b.sub ? .38 : .5), b.size || .05, "#f4f6ff", "center", b.w*.9);
    if (b.sub) text(b.sub, b.x+b.w/2, b.y+b.h*.72, .03, "#c9d1f0", "center", b.w*.9);
    if (k >= 1) { b.t0 = null; sonido("boton"); b.onPick(); return true; }
  }
  const cerca = (h) => btns.some(b => h.x > b.x - .12 && h.x < b.x+b.w + .12 && h.y > b.y - .12 && h.y < b.y+b.h + .15);
  for (const p of hs) {
    if (soloCerca && !cerca(p)) continue;
    // Cursor de cada mano; el anillo de carga solo en la mano que está eligiendo
    const k = p === cursor && act?.t0 ? clamp((now - act.t0)/HOLD_MS, 0, 1) : 0, r = .045*H;
    ctx.globalAlpha = p === cursor || !act ? 1 : .4;
    ctx.fillStyle = "#3ddc97"; ctx.beginPath(); ctx.arc(p.x*W, p.y*H, r*.45, 0, 7); ctx.fill();
    ctx.lineWidth = 8*DPR; ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(p.x*W, p.y*H, r, 0, 7); ctx.stroke();
    if (k > 0) { ctx.strokeStyle = "#3ddc97"; ctx.beginPath(); ctx.arc(p.x*W, p.y*H, r, -Math.PI/2, -Math.PI/2 + k*2*Math.PI); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  return false;
}

// =================== Escenas ===================
let scene = null;
// Cada archivo de juegos/ añade aquí su ficha con JUEGOS.push({...})
const JUEGOS = [];

// ---------- Ajustes (se guardan en el móvil) ----------
const HOLD_OPTIONS = [["Corto", 1500], ["Normal", 2500], ["Largo", 3500]];
let holdIdx = 1;
try { holdIdx = clamp(+(localStorage.getItem("holdIdx") ?? 1), 0, 2); } catch {}
HOLD_MS = HOLD_OPTIONS[holdIdx][1];
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// Botón estándar: misma forma y tamaño en todas las pantallas
const BTN = (x, y, label, onPick, color="#5ab4ff", w=.26, h=.15, extra={}) =>
  ({ x, y, w, h, label, onPick, color, size:.05, ...extra });

function menu(){
  const games = JUEGOS;
  const btns = games.map((g,i) => ({ x:.06 + (i%2)*.46, y:.21 + Math.floor(i/2)*.3, w:.42, h:.26, label:g.label, sub:g.sub,
    color:g.color, size:.07, onPick: () => { scene = play(g.make); } }));
  btns.push(BTN(.2, .8, "Cambiar jugadora", () => { empezarSesion(); }, "#3ddc97", .28, .12));
  btns.push(BTN(.52, .8, "Ajustes", () => { scene = settings(); }, "#8a94c7", .28, .12));
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .45);
    text("Muévete", .5, .09, .08, "#ffd23f");
    if (PERFIL) text(`Juega: ${PERFIL.color}`, .04, .06, .04, AV.body, "left", .3);
    text("Mantén la mano sobre un botón hasta que se llene", .5, .16, .035, "#c9d1f0");
    holdButtons(btns, now);
  }};
}

function settings(){
  const camLabel = () => showCam ? "Imagen real: sí" : "Imagen real: no";
  const holdLabel = () => `Elegir: ${HOLD_OPTIONS[holdIdx][0]}`;
  const bCam = BTN(.2, .25, camLabel(), () => { showCam = !showCam; bCam.label = camLabel(); save("showCam", showCam ? "1" : "0"); }, "#3ddc97", .28, .14);
  const sonLabel = () => sonidoOn ? "Sonido: sí" : "Sonido: no";
  const bSon = BTN(.52, .25, sonLabel(), () => { sonidoOn = !sonidoOn; bSon.label = sonLabel(); save("sonidoOn", sonidoOn ? "1" : "0"); }, "#ff9f43", .28, .14);
  const bHold = BTN(.2, .42, holdLabel(), () => { holdIdx = (holdIdx + 1) % 3; HOLD_MS = HOLD_OPTIONS[holdIdx][1];
    bHold.label = holdLabel(); save("holdIdx", holdIdx); }, "#ffd23f", .6, .15);
  const suaveLabel = () => `Suavizado: ${SUAVIZADO[suaveIdx].name}`;
  const bSuave = BTN(.52, .42, suaveLabel(), () => { suaveIdx = (suaveIdx + 1) % 3; bSuave.label = suaveLabel(); save("suaveIdx", suaveIdx); }, "#4dabff", .28, .14);
  bHold.x = .2; bHold.w = .28; bHold.h = .14;
  const btns = [bCam, bSon, bHold, bSuave,
    BTN(.2, .6, "Volver a medir", () => { scene = calibrar(() => settings()); }, "#b68cff", .28, .14),
    BTN(.52, .6, "Borrar jugadora", () => { scene = borrarPerfil(); }, "#ff4d6d", .28, .14),
    BTN(.2, .8, "Volver", () => { scene = menu(); }, "#5ab4ff", .28, .13),
    BTN(.52, .8, "Diagnóstico", () => { scene = diagnostico(); }, "#8a94c7", .28, .13)];
  if (!PERFIL) btns.splice(4, 2);
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .45);
    text("Ajustes", .5, .12, .08, "#ffd23f");
    text("Cada vez que eliges una opción, cambia", .5, .2, .035, "#c9d1f0");
    holdButtons(btns, now);
  }};
}

function resultScreen(title, score, again){
  const AUTO_S = 20, t0 = performance.now();
  const btns = [
    BTN(.2, .6, "Otra vez", () => { scene = play(again); }, "#3ddc97"),
    BTN(.54, .6, "Menú", () => { scene = menu(); }),
  ];
  let best = score;
  try { best = Math.max(score, leerRecord(title)); } catch {}
  guardarRecord(title, best);           // récord de la jugadora actual (perfiles.js)
  if (score >= best && score > 0) sonido("record");
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .45);
    text(title, .5, .16, .06, "#c9d1f0");
    text(`${score} puntos`, .5, .3, .11, "#ffd23f");
    text(score >= best && score > 0 ? "¡Nuevo récord!" : `Récord: ${best}`, .5, .43, .045);
    const left = AUTO_S - (now - t0)/1000;
    text(`Vuelta al menú en ${Math.max(0, Math.ceil(left))} s`, .5, .86, .03, "#c9d1f0");
    if (holdButtons(btns, now)) return;
    if (left <= 0) scene = menu();
  }};
}

// ---------- Partida con pausa ----------
// Envuelve un juego: reloj propio (se congela en pausa) y botón de pausa arriba en el centro.
function play(make){
  let perdidoDesde = null, inner = make(), paused = false, pausedTotal = 0, pausedAt = 0, snap = null, lastNow = 0;
  const pauseBtn = BTN(.42, .02, "II Pausa", () => pause(), "#ffffff", .16, .1, { size:.035 });
  const pause = () => {
    if (paused) return;
    paused = true; pausedAt = lastNow;
    snap = document.createElement("canvas"); snap.width = W; snap.height = H; snap.getContext("2d").drawImage(cv, 0, 0);
  };
  const resume = () => { pausedTotal += lastNow - pausedAt; paused = false; snap = null; };
  const menuBtns = [
    BTN(.06, .55, "Seguir", resume, "#3ddc97"),
    BTN(.37, .55, "Reiniciar", () => { scene = play(make); }, "#ffd23f"),
    BTN(.68, .55, "Salir", () => { scene = menu(); }, "#ff4d6d"),
  ];
  const self = {
    pause,
    encuadrePuntos: JUEGOS.find(j => j.make === make)?.puntos || null,   // encuadre.js: ventanita pequeña
    draw(now){
      lastNow = now;
      // Si deja de verte más de 1,5 s, el juego se pausa solo (así no pierdes vidas ni puntos sin estar)
      if (!paused && mode === "cam") {
        if (body) perdidoDesde = null; else if ((perdidoDesde ??= now) && now - perdidoDesde > 1500) { perdidoDesde = null; pause(); }
      }
      if (!paused) {
        inner.draw(now - pausedTotal);
        if (scene === self) holdButtons([pauseBtn], now, true);   // el juego pudo terminar y cambiar de escena
        return;
      }
      if (snap) ctx.drawImage(snap, 0, 0);
      ctx.fillStyle = "rgba(5,8,20,.75)"; ctx.fillRect(0, 0, W, H);
      drawSkeleton(null, .5);
      text("Pausa", .5, .22, .1, "#ffd23f");
      text("Elige con la mano", .5, .34, .04, "#c9d1f0");
      holdButtons(menuBtns, now);
    }
  };
  return self;
}

// Cuenta atrás común antes de cada juego
function withCountdown(name, howTo, run, bgKind="menu"){
  let t0 = null, started = null, ultimoTic = 0;
  return { draw(now){
    t0 ??= now;
    const k = (now - t0)/1000;
    if (k < 4) {
      if (Math.ceil(4-k) !== ultimoTic) { ultimoTic = Math.ceil(4-k); sonido("tic"); }
      // Cuenta atrás: a la izquierda el nombre y el número; a la derecha la «sombra» enseña el movimiento (demo.js)
      const demo = JUEGOS.find(j => j.label === name)?.demo;
      const tx = demo ? .36 : .5, mw = demo ? .6 : .92;
      drawBg(bgKind, now); drawSkeleton(null, demo ? .5 : 1);
      if (demo) dibujarDemo(demo, now);
      text(name, tx, .3, .09, "#ffd23f", "center", mw); text(howTo, tx, .42, .038, "#f4f6ff", "center", mw);
      text(String(Math.ceil(4-k)), tx, .62, .16); return; }
    if (!started) { reiniciarAcciones(); sonido("go"); started = run(now); }
    started.draw(now);
  }};
}

