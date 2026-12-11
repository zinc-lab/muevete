// Juego: Estrellas
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// ---------- 1. Estrellas ----------
function gameStars(){
  return withCountdown("Estrellas", "Toca las estrellas con las manos. Las bombas restan.", (t0) => {
    let items = [], fx = [], score = 0, last = 0, prev = t0;
    const end = t0 + ROUND_S*1000;
    return { draw(now){
      const dt = Math.min(.05, (now-prev)/1000); prev = now;
      const prog = 1 - (end-now)/(ROUND_S*1000);
      if (now - last > 750 - prog*350) { last = now;
        items.push({ x:rand(.08,.92), y:-.05, vy:rand(.17,.3)+prog*.15, bomb: Math.random() < .2 + prog*.1, r:.045, rot:rand(0,6) }); }
      const hs = handsList(), asp = W/H;
      for (const it of items) { it.y += it.vy*dt; it.rot += dt*2;
        for (const h of hs) if (Math.hypot((it.x-h.x)*asp, it.y-h.y) < it.r + .06) {
          it.dead = true; score += it.bomb ? -3 : 1; sonido(it.bomb ? "mal" : "bien"); fx.push({ x:it.x, y:it.y, t:now, good:!it.bomb }); break; }
        if (it.y > 1.1) it.dead = true; }
      items = items.filter(i => !i.dead); fx = fx.filter(f => now - f.t < 450);
      drawBg("stars", now); drawSkeleton();
      for (const it of items) {
        const x = it.x*W, y = it.y*H, r = it.r*H;
        if (it.bomb) { ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.arc(x, y, r*.85, 0, 7); ctx.fill(); text("✕", it.x, it.y, .04, "#111"); }
        else { ctx.fillStyle = "#ffd23f"; ctx.beginPath();
          for (let i = 0; i < 10; i++) { const a = it.rot + i*Math.PI/5, rr = i%2 ? r*.45 : r; ctx.lineTo(x+Math.cos(a)*rr, y+Math.sin(a)*rr); }
          ctx.fill(); }
      }
      for (const h of hs) { ctx.strokeStyle = "#3ddc97"; ctx.lineWidth = 5*DPR; ctx.beginPath(); ctx.arc(h.x*W, h.y*H, .06*H, 0, 7); ctx.stroke(); }
      for (const f of fx) { const k = (now-f.t)/450; ctx.globalAlpha = 1-k; text(f.good ? "+1" : "−3", f.x, f.y-k*.08, .06, f.good ? "#3ddc97" : "#ff4d6d"); ctx.globalAlpha = 1; }
      const bombaCerca = items.some(it => it.bomb && it.y > .15 && hs.some(h => Math.hypot((it.x-h.x)*asp, it.y-h.y) < .3));
      instruccion(bombaCerca ? "¡Cuidado, bomba!" : "¡Atrapa las estrellas!", bombaCerca ? "#ff4d6d" : "#ffd23f");
      hud(score, (end-now)/1000); noBodyWarning();
      if (now >= end) scene = resultScreen("Estrellas", score, gameStars);
    }};
  }, "stars");
}


// Aparece en el menú
JUEGOS.push({ label:"Estrellas", sub:"Toca estrellas, evita bombas", color:"#ffd23f", make: gameStars,
  puntos:["hombros","manos"], demo:"manos" });   // lo que se ve en la ventanita de encuadre durante el juego
