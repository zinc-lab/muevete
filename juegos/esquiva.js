// Juego: Esquiva
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 2. Esquiva ----------
// Llegan barreras: una barra alta (agáchate) o un muro con un hueco (ponte en el hueco).
function gameDodge(){
  return withCountdown("Esquiva", "Barra roja: agáchate. Muro: ponte en el hueco.", (t0) => {
    let walls = [], score = 0, lives = 3, last = t0 - 1500, baseNose = null, samples = [], hitFx = 0;
    const end = t0 + ROUND_S*1000;
    return { draw(now){
      const prog = 1 - (end-now)/(ROUND_S*1000);
      if (body && vis(NOSE) && samples.length < 30) { samples.push(body[NOSE].y); if (samples.length === 30) baseNose = samples.sort()[15]; }
      const gap = 2600 - prog*1100;
      if (now - last > gap) { last = now;
        walls.push(Math.random() < .45 ? { type:"duck", t:now, dur:1900 - prog*500 }
                                       : { type:"gap", hole:Math.floor(rand(0,3)), t:now, dur:1900 - prog*500 }); }
      const cx = body && vis(LSH) && vis(RSH) ? (body[LSH].x + body[RSH].x)/2 : null;
      const ducking = body && vis(NOSE) && baseNose != null && body[NOSE].y > baseNose + .1;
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
          ctx.fillStyle = "#5ab4ff";
          for (let i = 0; i < 3; i++) if (i !== w.hole) {
            const x0 = .5 - s/2 + i*s/3; ctx.fillRect(x0*W, (.5 - s/2)*H, s/3*W, s*H); }
        }
        ctx.globalAlpha = 1;
        if (k >= 1 && !w.done) { w.done = true;
          let ok;
          if (w.type === "duck") ok = ducking;
          else ok = cx != null && Math.floor(clamp(cx,0,.999)*3) === w.hole;
          if (ok) score += 1; else { lives -= 1; hitFx = now; }
        }
      }
      walls = walls.filter(w => !w.done);
      if (now - hitFx < 350) { ctx.fillStyle = "rgba(255,77,109,.35)"; ctx.fillRect(0,0,W,H); }
      if (baseNose == null) text("Quieto un momento: midiendo tu altura...", .5, .9, .04);
      hud(score, (end-now)/1000, "♥".repeat(Math.max(0,lives))); noBodyWarning();
      if (now >= end || lives <= 0) scene = resultScreen("Esquiva", score, gameDodge);
    }};
  }, "dodge");
}


// Aparece en el menú
JUEGOS.push({ label:"Esquiva", sub:"Agáchate y muévete de lado", color:"#ff4d6d", make: gameDodge });
