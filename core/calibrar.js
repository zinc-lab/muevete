// Calibración: detecta al jugador, le guía a buena distancia y mide su alcance
// para que la pantalla entera quede al alcance de sus manos (sirve para niñas y adultos).
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// CAL = zona de alcance medida, en coordenadas de cámara. null = sin calibrar (se usa la imagen tal cual).
let CAL = null;
try { CAL = JSON.parse(localStorage.getItem("cal") || "null"); } catch {}

// Convierte un punto de cámara a pantalla según el alcance medido
function mapPoint(q){
  if (!CAL) return q;
  return { x: (q.x - CAL.x0) / (CAL.x1 - CAL.x0), y: (q.y - CAL.y0) / (CAL.y1 - CAL.y0), v: q.v };
}

function calibrar(next = () => menu()){
  const HOLD = 1200;                 // tiempo que hay que mantener cada postura
  let step = 0, holdT = null, doneT = null;
  let span = 0, cx = .5, shY = .4, sw = .1, ref = null, hipY = null;
  CAL = null;                        // durante la calibración se trabaja con la imagen sin ajustar
  const raw = () => rawBody;
  const ok = (i) => { const b = raw(); return b && b[i] && b[i].v > .5; };
  const swNow = () => { const b = raw(); return Math.hypot(b[RSH].x - b[LSH].x, b[RSH].y - b[LSH].y); };

  // Paso 1: que se le vea bien. Devuelve el consejo a mostrar, o "" si está bien colocado.
  const placeHint = () => {
    const b = raw();
    if (!b || !ok(NOSE) || !ok(LSH) || !ok(RSH)) return "No te veo: ponte delante del móvil";
    const w = swNow(), c = (b[LSH].x + b[RSH].x) / 2;
    if (w > .32) return "Da un paso hacia atrás";
    if (w < .07) return "Acércate un poco";
    if (c < .3) return "Muévete hacia el centro  →";
    if (c > .7) return "←  Muévete hacia el centro";
    if (!ok(LWR) || !ok(RWR)) return "Que se te vean las dos manos";
    return "";
  };
  const tpose = () => { const b = raw(); if (!b || !ok(LWR) || !ok(RWR) || !ok(LSH) || !ok(RSH)) return false;
    const w = swNow();
    return Math.abs(b[LWR].y - b[LSH].y) < w*.7 && Math.abs(b[RWR].y - b[RSH].y) < w*.7 && Math.abs(b[LWR].x - b[RWR].x) > w*2.3; };
  const armsUp = () => { const b = raw(); return b && ok(LWR) && ok(RWR) && ok(NOSE) && b[LWR].y < b[NOSE].y && b[RWR].y < b[NOSE].y; };

  const steps = [
    { title:"Colócate", check: () => placeHint() === "", hint: placeHint,
      // De pie y quieta: es la postura de referencia para agacharse y saltar (acciones.js)
      record: () => { const b = raw(); ref = { noseY: b[NOSE].y, shY: (b[LSH].y + b[RSH].y)/2, sw: swNow() }; } },
    { title:"Abre los brazos en cruz", check: tpose, hint: () => "Como un avión, y quieta un momento",
      record: () => { const b = raw(); span = Math.abs(b[LWR].x - b[RWR].x); cx = (b[LWR].x + b[RWR].x) / 2;
        shY = (b[LSH].y + b[RSH].y) / 2; sw = swNow();
        hipY = ok(LHIP) && ok(RHIP) ? (b[LHIP].y + b[RHIP].y) / 2 : null; } },
    { title:"Ahora, ¡brazos arriba!", check: armsUp, hint: () => "Estira las manos lo más alto que puedas",
      record: () => { const b = raw(); const top = Math.min(b[LWR].y, b[RWR].y);
        // Abajo: manos en la cintura = borde de la pantalla. Si se ven las caderas se usa su altura real; si no, se estima
        const bottom = Math.min(.98, hipY !== null ? hipY + .02 : shY + (shY - top) * .95);
        const half = span * .55;
        CAL = { x0: cx - half, x1: cx + half, y0: top - .03, y1: bottom, ref };
        guardarCalibracion(CAL); } },          // perfiles.js lo guarda en la jugadora actual
  ];

  const PREP_S = 5;                   // segundos para colocarse antes de empezar a medir
  let prepT = null;
  return { sinEncuadre: true, draw(now){
    drawBg("menu", now);
    drawSkeleton(null, .9);
    prepT ??= now;
    const prep = PREP_S - (now - prepT)/1000;
    if (prep > 0) {
      text("Prepárate", .5, .16, .08, "#ffd23f");
      text("Ponte de pie a 1,5 o 2 metros del móvil, mirando a la pantalla", .5, .27, .04);
      text(String(Math.ceil(prep)), .5, .55, .2, "#ffffff");
      return;
    }
    if (doneT) {
      text("¡Listo!", .5, .3, .12, "#3ddc97");
      text("Ahora llegas con las manos a toda la pantalla", .5, .44, .04);
      if (now - doneT > 1500) scene = next();
      return;
    }
    const st = steps[step];
    const good = st.check();
    text(`Paso ${step + 1} de ${steps.length}`, .5, .07, .03, "#c9d1f0");
    text(st.title, .5, .16, .08, "#ffd23f");
    const h = st.hint();
    if (h) text(h, .5, .27, .045, good ? "#3ddc97" : "#ffffff");
    // Barra de progreso mientras se mantiene la postura
    if (good) holdT ??= now; else holdT = null;
    const k = holdT ? clamp((now - holdT) / HOLD, 0, 1) : 0;
    ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(.3*W, .92*H, .4*W, .025*H);
    ctx.fillStyle = "#3ddc97"; ctx.fillRect(.3*W, .92*H, .4*W*k, .025*H);
    if (k >= 1) { st.record?.(); holdT = null; step++; if (step >= steps.length) doneT = now; }
  }};
}
