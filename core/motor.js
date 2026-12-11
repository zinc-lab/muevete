// Motor: configuración, pantalla, cámara, detección del cuerpo y modo prueba
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// =================== Configuración ===================
const MP_VERSION = "1.3.0";
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
let HOLD_MS = 2500;       // tiempo con la mano encima para pulsar un botón (se cambia en Ajustes)
const ROUND_S = 60;

// Índices de MediaPipe Pose
const NOSE=0, LSH=11, RSH=12, LEL=13, REL=14, LWR=15, RWR=16, LHIP=23, RHIP=24, LKN=25, RKN=26, LANK=27, RANK=28;
const LINKS = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];

const $ = (id) => document.getElementById(id);
const cv = $("cv"), ctx = cv.getContext("2d"), video = $("video");
let W=0, H=0, DPR=1;
function resize(){ DPR = Math.min(devicePixelRatio||1, 1.5); W = cv.width = innerWidth*DPR; H = cv.height = innerHeight*DPR; }
addEventListener("resize", resize); resize();
const say = (t) => { $("status").textContent = t; };
const rand = (a,b) => a + Math.random()*(b-a);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

// =================== Entrada: cámara o simulación ===================
let mode = null, landmarker = null, lastVT = -1;
let body = null;          // 33 puntos {x,y,v} en coordenadas 0..1, ya en espejo
let mouse = { x:.5, y:.4 }, keys = {};
addEventListener("pointermove", e => { mouse = { x:e.clientX/innerWidth, y:e.clientY/innerHeight }; });
addEventListener("keydown", e => { keys[e.key.toLowerCase()] = true; if (e.key === "Escape") { if (scene?.pause) scene.pause(); else scene = menu(); } });
addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

async function listCameras(){
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video:true }); s.getTracks().forEach(t=>t.stop());
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
    const sel = $("cam"); sel.innerHTML = "";
    // Nombres normales en vez de «camera2 1, facing front»: Cámara frontal, Cámara trasera, Cámara trasera 2...
    const tipo = (l) => /front|user|frontal|delantera/i.test(l) ? "Cámara frontal"
      : /back|rear|environment|trasera/i.test(l) ? "Cámara trasera"
      : /droid|iriun|ivcam|virtual|obs/i.test(l) ? "Cámara del móvil (por el PC)" : "Cámara";
    const cuenta = {}, total = {};
    devs.forEach(d => { const t = tipo(d.label); total[t] = (total[t] || 0) + 1; });
    let elegida = null;
    devs.forEach(d => { const o = document.createElement("option"), t = tipo(d.label);
      cuenta[t] = (cuenta[t] || 0) + 1;
      o.value = d.deviceId; o.textContent = total[t] > 1 && (cuenta[t] > 1 || t === "Cámara") ? `${t} ${cuenta[t]}` : t;
      // Por defecto: la del móvil por el PC si la hay; si no, la frontal (la que mira a la jugadora)
      if (!elegida && t === "Cámara del móvil (por el PC)") elegida = o;
      if (!elegida && t === "Cámara frontal") elegida = o;
      sel.appendChild(o); });
    // Si ya elegiste una cámara otra vez, se usa esa (la que de verdad te mira)
    const guardada = localStorage.getItem("camara");
    const previa = [...sel.options].find(o => o.value === guardada);
    if (previa) previa.selected = true; else if (elegida) elegida.selected = true;
    say(`${devs.length} cámara(s) encontradas.`);
  } catch(e){ say("No se pudo acceder a la cámara: " + e.message); }
}
async function startCamera(){
  const id = $("cam").value;
  if (id) save("camara", id);
  const st = await navigator.mediaDevices.getUserMedia({ audio:false,
    // 16:9 como la pantalla: con 4:3 Muvi salía deformado (cabeza separada del cuerpo)
    video:{ deviceId: id ? { exact:id } : undefined, width:{ ideal:1280 }, height:{ ideal:720 }, frameRate:{ ideal:30 } } });
  // Para salones pequeños: el campo de visión más amplio que permita la cámara (zoom al mínimo)
  try {
    const track = st.getVideoTracks()[0], caps = track.getCapabilities?.() || {};
    if (caps.zoom && caps.zoom.min < (track.getSettings().zoom ?? 1)) await track.applyConstraints({ advanced:[{ zoom: caps.zoom.min }] });
  } catch {}
  video.srcObject = st; await video.play();
}
async function loadPose(){
  say("Cargando detector de pose (la primera vez tarda unos segundos)...");
  const { PoseLandmarker, FilesetResolver } = await import(`${MP_BASE}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
  const o = (delegate) => ({ baseOptions:{ modelAssetPath:MODEL_URL, delegate }, runningMode:"VIDEO", numPoses:1 });
  try { landmarker = await PoseLandmarker.createFromOptions(files, o("GPU")); }
  catch { landmarker = await PoseLandmarker.createFromOptions(files, o("CPU")); }
}

// Esqueleto simulado para probar sin cámara:
// ratón = cabeza · A = brazo izq. arriba · D = brazo der. arriba · S = brazos en cruz · espacio = alternar rodillas · C = agacharse · J = saltar
let simKnee = 0, simSpaceWas = false;
function simBody(){
  const cx = mouse.x, crouch = keys["c"] ? .15 : 0, jump = keys["j"] ? -.08 : 0, hy = clamp(mouse.y,.05,.6) + crouch + jump;
  const p = Array.from({length:33}, () => ({ x:cx, y:hy, v:1 }));
  const sh = hy + .12, hip = sh + .25, kn = hip + .17, an = kn + .17;
  const set = (i,x,y) => { p[i] = { x, y, v:1 }; };
  set(NOSE, cx, hy); set(LSH, cx-.07, sh); set(RSH, cx+.07, sh); set(LHIP, cx-.05, hip); set(RHIP, cx+.05, hip);
  const both = keys["s"];
  const arm = (shI, elI, wrI, side, up) => {
    const sx = p[shI].x;
    if (both) { set(elI, sx+side*.1, sh); set(wrI, sx+side*.2, sh); }
    else if (up) { set(elI, sx+side*.03, sh-.12); set(wrI, sx+side*.04, sh-.24); }
    else { set(elI, sx+side*.02, sh+.12); set(wrI, sx+side*.03, sh+.23); }
  };
  arm(LSH, LEL, LWR, -1, keys["a"]); arm(RSH, REL, RWR, +1, keys["d"]);
  if (keys[" "] && !simSpaceWas) simKnee = 1 - simKnee; simSpaceWas = !!keys[" "];
  const lUp = keys[" "] && simKnee === 0, rUp = keys[" "] && simKnee === 1;
  set(LKN, cx-.05, lUp ? hip-.02 : kn); set(RKN, cx+.05, rUp ? hip-.02 : kn);
  set(LANK, cx-.05, lUp ? kn : an); set(RANK, cx+.05, rUp ? kn : an);
  // En modo prueba, el ratón también es la mano derecha para el menú y Estrellas
  if (!keys["a"] && !keys["d"] && !both) set(RWR, mouse.x, mouse.y);
  return p;
}

// ---------- Suavizado anti-temblor ----------
// La cámara da cada punto con un pequeño temblor. Este filtro ("One Euro") lo suaviza mucho
// cuando estás quieta y poco cuando te mueves rápido, para que Muvi no tiemble ni vaya con retraso.
// Más suave: bajar minCutoff. Más rápido al moverse: subir beta.
const SUAVIZADO = [
  { name:"Bajo",   minCutoff:3.0, beta:8 },
  { name:"Normal", minCutoff:1.0, beta:6 },
  { name:"Alto",   minCutoff:0.4, beta:4 },
];
let suaveIdx = 1;
try { suaveIdx = Math.max(0, Math.min(2, +(localStorage.getItem("suaveIdx") ?? 1))); } catch {}
function filtroEuro(){
  let x = null, dx = 0, t0 = 0;
  const alpha = (cutoff, dt) => { const r = 2*Math.PI*cutoff*dt; return r/(r+1); };
  return (v, t) => {
    if (x === null || t - t0 > 500) { x = v; dx = 0; t0 = t; return v; }   // primer dato o te perdió de vista
    const dt = Math.max(.001, (t - t0)/1000); t0 = t;
    const { minCutoff, beta } = SUAVIZADO[suaveIdx];
    dx += alpha(1, dt) * ((v - x)/dt - dx);
    x += alpha(minCutoff + beta*Math.abs(dx), dt) * (v - x);
    return x;
  };
}
const filtros = Array.from({ length:33 }, () => ({ x:filtroEuro(), y:filtroEuro() }));
const suavizar = (pts, t) => pts.map((q, i) => ({ x: filtros[i].x(q.x, t), y: filtros[i].y(q.y, t), v: q.v }));

// Si la cámara pierde a la jugadora un instante (parpadeo, mano rápida, poca luz), se mantiene la
// última postura este tiempo en vez de hacerla desaparecer.
const TOLERANCIA_PERDIDA_MS = 400;
let lastSeen = -1e9;
let rawBody = null;        // puntos tal cual los ve la cámara (sin el ajuste de alcance), ya suavizados
let crudo = null;          // los mismos puntos SIN suavizar: los usa el detector de movimientos (más rápido)
// ¿Es una postura creíble? Si estás fuera de cuadro, el modelo a veces «se inventa» un cuerpo
// (al revés, encogido...). Eso no se usa: se trata igual que si no te viera.
function posturaFiable(p){
  const ok = (i) => p[i].v > .6;
  if (!ok(NOSE) || !ok(LSH) || !ok(RSH)) return false;
  const shY = (p[LSH].y + p[RSH].y)/2, sw = Math.hypot(p[RSH].x - p[LSH].x, p[RSH].y - p[LSH].y);
  if (sw < .06 || sw > .7) return false;                       // demasiado pequeña (lejos o falsa) o imposible
  const cx = (p[LSH].x + p[RSH].x)/2;
  if (cx < .06 || cx > .94) return false;                      // pegada al borde: suele ser una detección a medias
  if (p[NOSE].y > shY - sw*.15) return false;                  // la cabeza no está encima de los hombros
  if (p[LSH].x > p[RSH].x + sw*.2) return false;               // hombros cruzados: cuerpo «del revés»
  if (p[LHIP].v > .6 && p[RHIP].v > .6 && (p[LHIP].y + p[RHIP].y)/2 < shY) return false;   // caderas por encima
  return true;
}
function readBody(now){
  if (mode === "sim") { rawBody = crudo = simBody(); body = rawBody.map(mapPoint); return; }
  if (mode === "cam" && landmarker && video.readyState >= 2 && video.currentTime !== lastVT) {
    lastVT = video.currentTime;
    const r = landmarker.detectForVideo(video, now);
    const lm = r.landmarks && r.landmarks[0];
    // Puntos fuera de la imagen cuentan como no vistos (si no, Muvi estira brazos y piernas hacia fuera)
    const pts = lm && lm.map(q => { const x = 1-q.x, y = q.y, fuera = x < -.02 || x > 1.02 || y < -.02 || y > 1.02;
      return { x, y, v: fuera ? 0 : (q.visibility ?? 1) }; });
    if (pts && posturaFiable(pts)) {
      crudo = pts;
      rawBody = suavizar(crudo, now);   // el suavizado es para que Muvi y el cursor no tiemblen
      body = rawBody.map(mapPoint);   // mapPoint (calibrar.js) adapta la pantalla a tu alcance
      lastSeen = now;
    } else if (now - lastSeen > TOLERANCIA_PERDIDA_MS) {
      rawBody = crudo = body = null;   // solo se da por perdida si falta más de un momento
    }                                 // si es un parpadeo corto, se mantiene la última postura
  }
}
const vis = (i) => body && body[i] && body[i].v > .5;
// Las manos escondidas (detrás de la espalda) salen con visibilidad baja: se exige más
const handVis = (i) => body && body[i] && body[i].v > .65;
// Si la mano se sale de la pantalla, el puntero se queda pegado al borde (así siempre sabes dónde está)
const handsList = () => body ? [LWR, RWR].filter(handVis).map(i => ({ ...body[i], x: clamp(body[i].x, .01, .99), y: clamp(body[i].y, .01, .99) })) : [];
// "Mano activa" para el menú: la más alta de las dos

// =================== Dibujo común ===================
function drawCamera(alpha=.4){
  if (!showCam || mode !== "cam" || video.readyState < 2) return;
  ctx.save(); ctx.translate(W,0); ctx.scale(-1,1);
  const vr = video.videoWidth/video.videoHeight, cr = W/H;
  let sw = video.videoWidth, sh = video.videoHeight, sx = 0, sy = 0;
  if (vr > cr) { sw = sh*cr; sx = (video.videoWidth-sw)/2; } else { sh = sw/cr; sy = (video.videoHeight-sh)/2; }
  ctx.globalAlpha = alpha; ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H); ctx.restore(); ctx.globalAlpha = 1;
}
