// «Sombra» de ejemplo: durante la cuenta atrás, un Muvi transparente enseña el movimiento del juego.
// Para niñas que aún no leen: se ve qué hay que hacer, con una sola palabra encima.
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// Cada demo: lista de pasos { palabra, pose(f) } que se van turnando. f va de 0 a 1 dentro del paso.
// pose devuelve cambios sobre la postura de pie (en fracciones de pantalla).
const DEMOS = {
  manos: [
    { palabra:"¡Toca!", pose:(f) => ({ rwr:[.1, -.32*ida(f)], rel:[.07, -.14*ida(f)] }) },
    { palabra:"¡Toca!", pose:(f) => ({ lwr:[-.1, -.32*ida(f)], lel:[-.07, -.14*ida(f)] }) },
  ],
  agacharse: [
    { palabra:"¡Agáchate!", pose:(f) => ({ bajar:.17*ida(f) }) },
    { palabra:"¡Apártate!", pose:(f) => ({ mover:-.09*ida(f) }) },
    { palabra:"¡Apártate!", pose:(f) => ({ mover:.09*ida(f) }) },
  ],
  posturas: [
    { palabra:"¡Copia!", pose:(f) => ({ lwr:[-.02, -.42*ida(f)], rwr:[.02, -.42*ida(f)], lel:[-.02,-.2*ida(f)], rel:[.02,-.2*ida(f)] }) },
    { palabra:"¡Copia!", pose:(f) => ({ lwr:[-.14*ida(f), -.24*ida(f)], rwr:[.14*ida(f), -.24*ida(f)], lel:[-.06*ida(f),-.1*ida(f)], rel:[.06*ida(f),-.1*ida(f)] }) },
  ],
  correr: [
    { palabra:"¡Corre!", pose:(f) => ({ lkn:[0, -.1*ida(f)], lank:[0, -.12*ida(f)], rwr:[0, -.14*ida(f)], lwr:[0, .03*ida(f)] }) },
    { palabra:"¡Corre!", pose:(f) => ({ rkn:[0, -.1*ida(f)], rank:[0, -.12*ida(f)], lwr:[0, -.14*ida(f)], rwr:[0, .03*ida(f)] }) },
  ],
};
const PASO_DEMO_MS = 900;
const ida = (f) => Math.sin(Math.PI*f);              // 0 → 1 → 0: hace el gesto y vuelve

// Postura de pie de la sombra, en coordenadas de pantalla, centrada en cx
function poseSombra(cx, d){
  const P = [];
  const b = d.bajar || 0, m = d.mover || 0, c = cx + m;
  const ESC = .85 * Math.min(1, 1.8*H/W);   // en pantallas anchas se estrecha para que no salga gorda
  const put = (i, x, y) => P[i] = { x: c + (x - c)*ESC, y, v:1 };
  const add = (k, i, x, y) => { const o = d[k] || [0, 0]; put(i, x + o[0], y + o[1]); };
  put(NOSE, c, .33 + b);
  put(LSH, c - .06, .45 + b); put(RSH, c + .06, .45 + b);
  add("lel", LEL, c - .085, .57 + b); add("rel", REL, c + .085, .57 + b);
  add("lwr", LWR, c - .09, .68 + b);  add("rwr", RWR, c + .09, .68 + b);
  put(LHIP, c - .045, .68 + b*.8); put(RHIP, c + .045, .68 + b*.8);
  add("lkn", LKN, c - .05 - b*.4, .8 + b*.2); add("rkn", RKN, c + .05 + b*.4, .8 + b*.2);
  add("lank", LANK, c - .05, .93); add("rank", RANK, c + .05, .93);
  for (let i = 0; i < 33; i++) P[i] ??= { x:c, y:.5, v:0 };
  return P;
}

// Dibuja la sombra haciendo el movimiento (usa el mismo dibujo de Muvi, en blanco y transparente)
function dibujarDemo(tipo, now, cx = .78){
  const pasos = DEMOS[tipo]; if (!pasos) return;
  const n = Math.floor(now / PASO_DEMO_MS), paso = pasos[n % pasos.length], f = (now % PASO_DEMO_MS) / PASO_DEMO_MS;
  const real = body, color = { ...AV };
  body = poseSombra(cx, paso.pose(f));
  Object.assign(AV, { body:"#ffffff", dark:"#c9d1f0", light:"#ffffff" });
  drawSkeleton(null, .35, false);
  body = real; Object.assign(AV, color);
  text(paso.palabra, cx, .14, .06, "#ffd23f");
}
