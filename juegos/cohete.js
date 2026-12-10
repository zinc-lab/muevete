// Juego: Cohete
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 4. Cohete ----------
// Corre en el sitio levantando las rodillas: cada zancada alterna sube el cohete.
function gameRocket(){
  const SECS = 30;
  return withCountdown("Cohete", "Corre en el sitio (o bracea si estás cerca). ¡30 segundos!", (t0) => {
    let steps = 0, lastSide = null, alt = 0, vel = 0, stars = Array.from({length:60}, () => ({ x:rand(0,1), y:rand(0,1), s:rand(1,3) }));
    let prev = t0;
    const end = t0 + SECS*1000;
    return { draw(now){
      const dt = Math.min(.05, (now-prev)/1000); prev = now;
      // De cerca no se ven las rodillas: entonces cuenta el braceo (manos arriba y abajo alternas)
      if (body && !(vis(LKN) && vis(RKN)) && handVis(LWR) && handVis(RWR) && vis(LSH) && vis(RSH)) {
        const sw = Math.abs(body[RSH].x - body[LSH].x) || .1, d = body[LWR].y - body[RWR].y;
        const side = d < -sw*.5 ? "L" : d > sw*.5 ? "R" : null;
        if (side && side !== lastSide) { steps++; lastSide = side; vel = Math.min(vel + 1.2, 12); }
      } else if (body && vis(LKN) && vis(RKN) && vis(LHIP) && vis(RHIP)) {
        const leg = Math.abs(((body[LANK]?.y ?? body[LKN].y+.2) - body[LHIP].y)) || .4;
        const lUp = body[LHIP].y - body[LKN].y > -leg*.35, rUp = body[RHIP].y - body[RKN].y > -leg*.35;
        const side = lUp && !rUp ? "L" : rUp && !lUp ? "R" : null;
        if (side && side !== lastSide) { steps++; lastSide = side; vel = Math.min(vel + 1.2, 12); }
      }
      vel = Math.max(0, vel - dt*4); alt += vel*dt*10;
      // Fondo espacial
      ctx.drawImage(bgLayer("rocket"), 0, 0);
      for (const s of stars) { s.y += vel*dt*.03*s.s; if (s.y > 1) { s.y = 0; s.x = rand(0,1); }
        ctx.fillStyle = "#cfd8ff"; ctx.fillRect(s.x*W, s.y*H, s.s*DPR*1.5, s.s*DPR*1.5); }
      if (showCam) drawCamera(.25); drawSkeleton(null, .7);
      // Cohete
      const rx = .5*W, ry = (.62 - Math.min(vel,12)*.012)*H, sz = .09*H;
      ctx.fillStyle = "#e9ecff"; ctx.beginPath(); ctx.moveTo(rx, ry-sz); ctx.lineTo(rx+sz*.4, ry+sz*.3); ctx.lineTo(rx-sz*.4, ry+sz*.3); ctx.fill();
      ctx.fillStyle = "#b68cff"; ctx.fillRect(rx-sz*.4, ry+sz*.3, sz*.8, sz*.5);
      if (vel > .5) { ctx.fillStyle = "#ffb13f"; ctx.beginPath(); ctx.moveTo(rx-sz*.3, ry+sz*.8);
        ctx.lineTo(rx, ry+sz*(1+vel*.08)); ctx.lineTo(rx+sz*.3, ry+sz*.8); ctx.fill(); }
      const score = Math.round(alt);
      hud(score, (end-now)/1000, `${steps} zancadas`);
      text(`${score} m`, .5, .88, .06, "#b68cff"); noBodyWarning();
      if (now >= end) scene = resultScreen("Cohete", score, gameRocket);
    }};
  }, "rocket");
}


// Aparece en el menú
JUEGOS.push({ label:"Cohete", sub:"Corre o bracea para subir", color:"#b68cff", make: gameRocket });
