// Juego: Esquiva
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 2. Esquiva ----------
// Llegan barreras: una barra alta (agáchate) o un muro con un hueco (ponte en el hueco).
const BLOQUE_ANCHO = .36;    // ancho del bloque, en fracción de pantalla (algo más de un tercio)
const MARGEN_CHOQUE = .8;    // < 1 = más permisivo: rozar el borde del bloque no cuenta como choque
const MUVI_ESCALA = .55;     // tamaño de Muvi en este juego (1 = normal)

function gameDodge(){
  return withCountdown("Esquiva", "Barra roja: agáchate. Bloque azul: apártate a un lado.", (t0) => {
    let walls = [], score = 0, lives = 3, last = t0 - 1500, hitFx = 0;
    const end = t0 + ROUND_S*1000;
    return { draw(now){
      const prog = 1 - (end-now)/(ROUND_S*1000);
      const gap = 2600 - prog*1100;
      // Centro del cuerpo en pantalla (hombros), para el choque con los bloques
      const cx = body && vis(LSH) && vis(RSH) ? (body[LSH].x + body[RSH].x)/2 : null;
      if (now - last > gap) { last = now;
        // 70 % de las veces sale justo donde estás (te obliga a dar un paso); si no, en un sitio al azar
        const yo = cx ?? .5, x = clamp(Math.random() < .7 ? yo : rand(.2, .8), BLOQUE_ANCHO/2, 1 - BLOQUE_ANCHO/2);
        walls.push(Math.random() < .45 ? { type:"duck", t:now, dur:1900 - prog*500 }
                                       : { type:"block", x, t:now, dur:1900 - prog*500 }); }
      const ducking = ACC.agachado;          // acciones.js
      drawBg("dodge", now);
      // Muvi en pequeño, abajo y medio transparente, para que se vean llegar los bloques.
      // Se encoge hacia su propio sitio en el suelo, así sigue en su carril.
      if (cx !== null) { ctx.save(); ctx.translate(cx*W, H); ctx.scale(MUVI_ESCALA, MUVI_ESCALA); ctx.translate(-cx*W, -H); }
      drawSkeleton(ducking ? "#3ddc97" : null, .55);
      if (cx !== null) ctx.restore();
      for (const w of walls) {
        const k = (now - w.t)/w.dur;            // 0 lejos, 1 llega a ti
        const s = .15 + .85*k*k;                // tamaño en perspectiva
        ctx.globalAlpha = clamp(.6 + k, 0, 1);   // visibles desde lejos
        if (w.type === "duck") {
          const y = .5 - .5*s*.55;              // barra a la altura de la cabeza
          ctx.fillStyle = "#ff4d6d"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3*DPR;
          ctx.fillRect((.5-s/2)*W, (y-.04*s)*H, s*W, .08*s*H); ctx.strokeRect((.5-s/2)*W, (y-.04*s)*H, s*W, .08*s*H);
        } else {
          // Un solo bloque, más estrecho que un carril (ocupa el 70 %)
          const bw = s*BLOQUE_ANCHO, bx = .5 + (w.x - .5)*s;   // en perspectiva: crece desde el centro
          ctx.fillStyle = "#5ab4ff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3*DPR;
          ctx.beginPath(); ctx.roundRect((bx - bw/2)*W, (.5 - s/2)*H, bw*W, s*H, .02*H); ctx.fill(); ctx.stroke();
          if (k > .3) { ctx.globalAlpha = 1; text(w.x < .5 ? "→" : "←", bx, .9, .07, "#5ab4ff"); }
        }
        ctx.globalAlpha = 1;
        if (k >= 1 && !w.done) { w.done = true;
          let ok;
          if (w.type === "duck") ok = ducking;
          else {
            // Choque con margen: solo cuenta si tu centro está bien dentro del bloque
            const centro = w.x, medio = BLOQUE_ANCHO/2;
            ok = cx !== null && Math.abs(cx - centro) > medio*MARGEN_CHOQUE;
          }
          if (ok) { score += 1; sonido("bien"); } else { lives -= 1; hitFx = now; sonido("mal"); }
        }
      }
      walls = walls.filter(w => !w.done);
      // Instrucción arriba: lo que pide el obstáculo más cercano
      const prox = walls.filter(w => (now - w.t)/w.dur > .3).sort((a, c) => (now - c.t)/c.dur - (now - a.t)/a.dur)[0];
      if (!prox) instruccion("¡Atenta!", "#c9d1f0");
      else if (prox.type === "duck") instruccion("¡Agáchate!", "#ff4d6d");
      else instruccion(prox.x < .5 ? "¡Apártate a la derecha!" : "¡Apártate a la izquierda!", "#5ab4ff");
      if (now - hitFx < 350) { ctx.fillStyle = "rgba(255,77,109,.35)"; ctx.fillRect(0,0,W,H); }
      if (!refDePie()) text("Quieto un momento: midiendo tu altura...", .5, .9, .04);
      hud(score, (end-now)/1000, "♥".repeat(Math.max(0,lives))); noBodyWarning();
      if (now >= end || lives <= 0) scene = resultScreen("Esquiva", score, gameDodge);
    }};
  }, "dodge");
}


// Aparece en el menú
JUEGOS.push({ label:"Esquiva", sub:"Agáchate y apártate", color:"#ff4d6d", make: gameDodge,
  puntos:["cabeza","hombros"], demo:"agacharse" });   // lo que se ve en la ventanita de encuadre durante el juego
