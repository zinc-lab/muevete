// Juego: Esquiva
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 2. Esquiva ----------
// Llegan barreras: una barra alta (agáchate) o un muro con un hueco (ponte en el hueco).
const BLOQUE_ANCHO = .7;     // ancho del bloque respecto a un tercio de pantalla
const MARGEN_CHOQUE = .75;   // < 1 = más permisivo: rozar el borde del bloque no cuenta como choque

function gameDodge(){
  return withCountdown("Esquiva", "Barra roja: agáchate. Bloque azul: apártate a un lado.", (t0) => {
    let walls = [], score = 0, lives = 3, last = t0 - 1500, hitFx = 0;
    const end = t0 + ROUND_S*1000;
    return { draw(now){
      const prog = 1 - (end-now)/(ROUND_S*1000);
      const gap = 2600 - prog*1100;
      if (now - last > gap) { last = now;
        // El bloque sale casi siempre donde estás tú, para que tengas que apartarte
        const tuCarril = ACC.carril, lane = Math.random() < .7 ? tuCarril : Math.floor(rand(0,3));
        walls.push(Math.random() < .45 ? { type:"duck", t:now, dur:1900 - prog*500 }
                                       : { type:"block", lane, t:now, dur:1900 - prog*500 }); }
      // Centro del cuerpo en pantalla (hombros), para el choque con los bloques
      const cx = body && vis(LSH) && vis(RSH) ? (body[LSH].x + body[RSH].x)/2 : null;
      const ducking = ACC.agachado;          // acciones.js
      drawBg("dodge", now); drawSkeleton(ducking ? "#3ddc97" : null);
      for (const w of walls) {
        const k = (now - w.t)/w.dur;            // 0 lejos, 1 llega a ti
        const s = .15 + .85*k*k;                // tamaño en perspectiva
        ctx.globalAlpha = clamp(.25 + k, 0, .85);
        if (w.type === "duck") {
          const y = .5 - .5*s*.55;              // barra a la altura de la cabeza
          ctx.fillStyle = "#ff4d6d"; ctx.fillRect((.5-s/2)*W, (y-.04*s)*H, s*W, .08*s*H);
          if (k > .3) { ctx.globalAlpha = 1; text("¡AGÁCHATE!", .5, .9, .05, "#ff4d6d"); }
        } else {
          // Un solo bloque, más estrecho que un carril (ocupa el 70 %)
          const bw = s/3*BLOQUE_ANCHO, bx = .5 - s/2 + (w.lane + .5)*s/3;
          ctx.fillStyle = "#5ab4ff"; ctx.beginPath(); ctx.roundRect((bx - bw/2)*W, (.5 - s/2)*H, bw*W, s*H, .02*H); ctx.fill();
          if (k > .3) { ctx.globalAlpha = 1; text(w.lane === 0 ? "→" : w.lane === 2 ? "←" : "← →", bx, .9, .07, "#5ab4ff"); }
        }
        ctx.globalAlpha = 1;
        if (k >= 1 && !w.done) { w.done = true;
          let ok;
          if (w.type === "duck") ok = ducking;
          else {
            // Choque con margen: solo cuenta si tu centro está bien dentro del bloque
            const centro = (w.lane + .5)/3, medio = (BLOQUE_ANCHO/3)/2;
            ok = cx !== null && Math.abs(cx - centro) > medio*MARGEN_CHOQUE;
          }
          if (ok) score += 1; else { lives -= 1; hitFx = now; }
        }
      }
      walls = walls.filter(w => !w.done);
      if (now - hitFx < 350) { ctx.fillStyle = "rgba(255,77,109,.35)"; ctx.fillRect(0,0,W,H); }
      if (!refDePie()) text("Quieto un momento: midiendo tu altura...", .5, .9, .04);
      hud(score, (end-now)/1000, "♥".repeat(Math.max(0,lives))); noBodyWarning();
      if (now >= end || lives <= 0) scene = resultScreen("Esquiva", score, gameDodge);
    }};
  }, "dodge");
}


// Aparece en el menú
JUEGOS.push({ label:"Esquiva", sub:"Agáchate y apártate", color:"#ff4d6d", make: gameDodge });
