// Juego: Estatuas
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 3. Estatuas ----------
// Sale una postura; tienes 3 segundos para copiarla y mantenerla medio segundo.
const POSES = [
  { name:"Brazos arriba", test: (b) => b[LWR].y < b[NOSE].y && b[RWR].y < b[NOSE].y },
  { name:"Avión (brazos en cruz)", test: (b) => {
      const sw = Math.abs(b[RSH].x - b[LSH].x);
      return Math.abs(b[LWR].y - b[LSH].y) < .09 && Math.abs(b[RWR].y - b[RSH].y) < .09 &&
             Math.abs(b[LWR].x - b[RWR].x) > sw*2.5; } },
  { name:"Mano izquierda arriba", test: (b) => b[LWR].y < b[NOSE].y && b[RWR].y > b[RSH].y },
  { name:"Mano derecha arriba", test: (b) => b[RWR].y < b[NOSE].y && b[LWR].y > b[LSH].y },
  { name:"Manos abajo, firmes", test: (b) => { const sw = Math.abs(b[RSH].x - b[LSH].x);
      return b[LWR].y > b[LSH].y + sw*1.3 && b[RWR].y > b[RSH].y + sw*1.3; } },
];
function gamePoses(){
  return withCountdown("Estatuas", "Copia la postura antes de que se acabe el tiempo.", (t0) => {
    let score = 0, cur = null, curT = 0, holdT = null, result = null, resT = 0, lastIdx = -1;
    const end = t0 + ROUND_S*1000;
    const next = (now) => { let i; do i = Math.floor(rand(0, POSES.length)); while (i === lastIdx); lastIdx = i;
      cur = POSES[i]; curT = now; holdT = null; result = null; };
    next(t0);
    return { draw(now){
      const prog = 1 - (end-now)/(ROUND_S*1000), limit = 3200 - prog*1200;
      drawBg("poses", now);
      const need = [NOSE, LSH, RSH, LWR, RWR];
      const ok = body && need.every(i => body[i]) && !result && cur.test(body);
      drawSkeleton(ok ? "#3ddc97" : null);
      if (!result) {
        if (ok) { holdT ??= now; if (now - holdT > 500) { result = "ok"; resT = now; sonido("bien"); score += 1 + Math.round((limit - (now-curT))/1000); } }
        else holdT = null;
        if (!result && now - curT > limit) { result = "fail"; resT = now; sonido("mal"); }
        instruccion(cur.name, "#3ddc97");
        const k = clamp((now-curT)/limit, 0, 1);
        ctx.fillStyle = "#2e3760"; ctx.fillRect(.25*W, .28*H, .5*W, .02*H);
        ctx.fillStyle = k > .7 ? "#ff4d6d" : "#3ddc97"; ctx.fillRect(.25*W, .28*H, .5*W*(1-k), .02*H);
      } else {
        text(result === "ok" ? "¡Bien!" : "¡Tiempo!", .5, .25, .1, result === "ok" ? "#3ddc97" : "#ff4d6d");
        if (now - resT > 700) next(now);
      }
      hud(score, (end-now)/1000); noBodyWarning();
      if (now >= end) scene = resultScreen("Estatuas", score, gamePoses);
    }};
  }, "poses");
}


// Aparece en el menú
JUEGOS.push({ label:"Estatuas", sub:"Copia la postura a tiempo", color:"#3ddc97", make: gamePoses,
  puntos:["cabeza","hombros","brazos"], demo:"posturas" });   // lo que se ve en la ventanita de encuadre durante el juego
