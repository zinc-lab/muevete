// Perfiles de jugador: cada niña elige su color de Muvi y se guarda su ajuste de alcance y sus récords.
// Todo se guarda en el propio móvil (localStorage). No hace falta escribir nada: se elige con la mano.
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

const COLORES = [
  { name:"Verde",    body:"#39c6b0", dark:"#1f8f7e", light:"#8ff0df" },
  { name:"Morada",   body:"#a77bff", dark:"#6b45c9", light:"#d9c8ff" },
  { name:"Rosa",     body:"#ff7eb6", dark:"#c9457f", light:"#ffc6de" },
  { name:"Naranja",  body:"#ffa94d", dark:"#c46a12", light:"#ffd9ad" },
  { name:"Azul",     body:"#4dabff", dark:"#1f6fc0", light:"#b9dcff" },
  { name:"Amarilla", body:"#ffd23f", dark:"#b8901a", light:"#fff0b0" },
];
const MAX_PERFILES = 4;

let PERFILES = [], PERFIL = null;     // lista de perfiles y el que está jugando
try { PERFILES = JSON.parse(localStorage.getItem("perfiles") || "[]"); } catch {}
const guardarPerfiles = () => save("perfiles", JSON.stringify(PERFILES));
const colorDe = (p) => COLORES.find(c => c.name === p.color) || COLORES[0];

let calPendiente = null;   // medida hecha antes de saber quién juega (se guarda al elegir jugadora)

function usarPerfil(p){
  PERFIL = p;
  Object.assign(AV, colorDe(p));     // Muvi toma el color del perfil
  if (calPendiente) { p.cal = calPendiente; calPendiente = null; guardarPerfiles(); }
  CAL = p.cal || null;
  save("perfilActual", p.id);
}

// Lo llama calibrar.js al terminar: el ajuste queda guardado en el perfil
function guardarCalibracion(cal){
  if (!PERFIL) { calPendiente = cal; return; }
  PERFIL.cal = cal; guardarPerfiles();
}

// Récords por perfil y juego
function leerRecord(juego){
  const k = PERFIL ? `${PERFIL.id}_${juego}` : juego;
  return PERFIL?.records?.[juego] ?? +(localStorage.getItem("best_" + k) || 0);
}
function guardarRecord(juego, puntos){
  if (!PERFIL) { save("best_" + juego, puntos); return; }
  PERFIL.records ??= {}; PERFIL.records[juego] = puntos; guardarPerfiles();
}

// Empezar (al abrir y con «Cambiar jugadora»): primero se mide a quien está delante, luego dice quién es
function empezarSesion(){
  PERFIL = null; calPendiente = null;
  scene = calibrar(() => quienJuega());
}

// Pantalla «¿Quién juega?»
function quienJuega(){
  const n = PERFILES.length, cols = Math.min(MAX_PERFILES, n + (n < MAX_PERFILES ? 1 : 0));
  const w = .2, gap = .03, x0 = .5 - (cols*w + (cols-1)*gap)/2;
  const btns = PERFILES.map((p, i) => BTN(x0 + i*(w+gap), .35, p.color, () => {
      usarPerfil(p);                                     // se queda con la medida que se acaba de hacer
      scene = CAL ? menu() : calibrar(() => menu());     // si no hay ninguna, se mide ahora
    }, colorDe(p).body, w, .32, { size:.055 }));
  if (n < MAX_PERFILES) btns.push(BTN(x0 + n*(w+gap), .35, "+ Nueva", () => { scene = nuevoPerfil(); }, "#c9d1f0", w, .32, { size:.055, sub:"Elige color" }));
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .4);
    text("¿Quién juega?", .5, .14, .09, "#ffd23f");
    text(n ? "Mantén la mano sobre tu color" : "Crea tu jugadora: mantén la mano en «+ Nueva»", .5, .24, .038, "#c9d1f0");
    holdButtons(btns, now);
  }};
}

// Crear perfil: elegir un color libre y medir el alcance
function nuevoPerfil(){
  const usados = new Set(PERFILES.map(p => p.color));
  const libres = COLORES.filter(c => !usados.has(c.name));
  const w = .26, h = .2;
  const btns = libres.map((c, i) => BTN(.08 + (i%3)*(w+.04), .3 + Math.floor(i/3)*(h+.05), c.name, () => {
      const p = { id: "p" + Date.now(), color: c.name, cal: null, records: {} };
      PERFILES.push(p); guardarPerfiles(); usarPerfil(p);
      scene = CAL ? menu() : calibrar(() => menu());
    }, c.body, w, h, { size:.06 }));
  btns.push(BTN(.37, .82, "Volver", () => { scene = quienJuega(); }, "#8a94c7", .26, .12));
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .4);
    text("Elige tu color", .5, .14, .09, "#ffd23f");
    holdButtons(btns, now);
  }};
}

// Borrar el perfil actual (desde Ajustes, pidiendo confirmación)
function borrarPerfil(){
  const btns = [
    BTN(.2, .55, "Sí, borrar", () => {
      PERFILES = PERFILES.filter(p => p !== PERFIL); guardarPerfiles();
      empezarSesion();
    }, "#ff4d6d"),
    BTN(.54, .55, "No", () => { scene = settings(); }, "#3ddc97"),
  ];
  return { draw(now){
    drawBg("menu", now); drawSkeleton(null, .4);
    text(`¿Borrar la jugadora ${PERFIL?.color ?? ""}?`, .5, .2, .07, "#ffd23f");
    text("Se pierden sus récords y su ajuste", .5, .32, .04, "#c9d1f0");
    holdButtons(btns, now);
  }};
}

// Al abrir la app se recuerda quién jugó la última vez
// (el color de Muvi del último perfil se usa ya en la pantalla de medir)
try { const id = localStorage.getItem("perfilActual"); const p = PERFILES.find(q => q.id === id); if (p) Object.assign(AV, colorDe(p)); } catch {}
