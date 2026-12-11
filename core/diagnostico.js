// Diagnóstico (Ajustes > Diagnóstico): la imagen entera de la cámara con Muvi y los puntos detectados encima,
// alineados, sin el ajuste de alcance. Sirve para ver si el detector te capta bien y ajustar con capturas.
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

function diagnostico(){
  const salir = BTN(.02, .02, "Volver", () => { scene = settings(); }, "#5ab4ff", .16, .1, { size:.035 });
  // Grabar: guarda los últimos 20 s de lo detectado y lo dibuja en una gráfica; al parar, la gráfica se queda congelada
  let grabando = false, hist = [];
  const grabar = BTN(.2, .02, "● Grabar", () => {
    grabando = !grabando; if (grabando) hist = [];
    grabar.label = grabando ? "■ Parar" : "● Grabar";
  }, "#ff4d6d", .16, .1, { size:.035 });
  let ultimo = null, cuenta = 0, desde = performance.now(), fps = 0;
  return { sinEncuadre: true, draw(now){
    ctx.fillStyle = "#05081a"; ctx.fillRect(0, 0, W, H);
    // Rectángulo donde cabe la imagen entera sin deformar (con bandas si no tiene la forma de la pantalla)
    const vw = video.videoWidth || 16, vh = video.videoHeight || 9, k = Math.min(W/vw, H/vh);
    const rw = vw*k, rh = vh*k, rx = (W - rw)/2, ry = (H - rh)/2;
    if (mode === "cam" && video.readyState >= 2) {
      ctx.save(); ctx.translate(rx + rw, ry); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, rw, rh); ctx.restore();   // en espejo, como los puntos
    }
    // Detecciones por segundo: cada detección nueva trae un array nuevo
    if (crudo && crudo !== ultimo) { ultimo = crudo; cuenta++; }
    if (now - desde > 1000) { fps = cuenta; cuenta = 0; desde = now; }
    const pts = rawBody;
    if (pts) {
      // Muvi dibujado sobre la imagen: se pasan los puntos al rectángulo de la imagen solo mientras se dibuja
      const guardado = body;
      body = pts.map(q => ({ x:(rx + q.x*rw)/W, y:(ry + q.y*rh)/H, v:q.v }));
      try { drawSkeleton(null, .55, false); } finally { body = guardado; }
      // Puntos: verde = bien visto, amarillo = dudoso, rojo = casi no lo ve
      for (const q of pts) {
        ctx.fillStyle = q.v > .65 ? "#3ddc97" : q.v > .5 ? "#ffd23f" : "#ff4d6d";
        ctx.beginPath(); ctx.arc(rx + q.x*rw, ry + q.y*rh, 5*DPR, 0, 7); ctx.fill();
      }
    }
    const vistos = pts ? pts.filter(q => q.v > .5).length : 0;
    const sw = crudo ? Math.hypot(crudo[RSH].x - crudo[LSH].x, crudo[RSH].y - crudo[LSH].y) : 0;
    text(`${vw}×${vh} · ${fps} detecciones/s · ${vistos}/33 puntos · hombros ${(sw*100).toFixed(0)} % del ancho`,
      .5, .95, .032, "#f4f6ff");
    text(pts ? (ACC.agachado ? "AGACHADA" : ACC.enElAire ? "EN EL AIRE" : ACC.inclinacion ? "INCLINADA" : "de pie") : "No te veo",
      .98, .06, .04, pts ? "#3ddc97" : "#ff4d6d", "right");
    if (grabando) {
      hist.push({ t:now, baj: pts ? ACC.bajada : null, sub: pts ? ACC.subida : null,
        est: !pts ? "nada" : ACC.agachado ? "ag" : ACC.enElAire ? "aire" : ACC.inclinacion ? "incl" : "pie" });
      while (hist.length && now - hist[0].t > 20000) hist.shift();
    }
    if (hist.length) grafica(hist, grabando ? now : hist[hist.length - 1].t);
    holdButtons([salir, grabar], now);
  }};
}

// Gráfica de los últimos 20 s: rojo = cuánto baja la cabeza, azul = cuánto suben los hombros (en anchos de hombros),
// con las líneas a partir de las que cuenta como agachada o salto; debajo, una franja con lo que detectó
const COLOR_EST = { pie:"#3ddc97", ag:"#ff4d6d", aire:"#5ab4ff", incl:"#ffd23f", nada:"#555c7a" };
function grafica(hist, fin){
  const x0 = .05, x1 = .95, y0 = .6, y1 = .86, vMin = -.6, vMax = 1.6;
  const X = (t) => (x0 + (x1 - x0) * (1 - (fin - t)/20000)) * W;
  const Y = (v) => (y1 - (y1 - y0) * (clamp(v, vMin, vMax) - vMin)/(vMax - vMin)) * H;
  ctx.fillStyle = "rgba(5,8,20,.8)"; ctx.fillRect(x0*W, (y0 - .02)*H, (x1 - x0)*W, (y1 - y0 + .07)*H);
  ctx.lineWidth = 2*DPR; ctx.setLineDash([8*DPR, 6*DPR]);
  for (const [v, c] of [[0, "#8a94c7"], [UMBRAL.agacharse, "#ff4d6d"], [UMBRAL.salto, "#5ab4ff"]]) {
    ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x0*W, Y(v)); ctx.lineTo(x1*W, Y(v)); ctx.stroke();
  }
  ctx.setLineDash([]); ctx.lineWidth = 3*DPR;
  for (const [k, c] of [["baj", "#ff4d6d"], ["sub", "#5ab4ff"]]) {
    ctx.strokeStyle = c; ctx.beginPath(); let dentro = false;
    for (const h of hist) { if (h[k] == null) { dentro = false; continue; }
      if (dentro) ctx.lineTo(X(h.t), Y(h[k])); else ctx.moveTo(X(h.t), Y(h[k])); dentro = true; }
    ctx.stroke();
  }
  for (let i = 1; i < hist.length; i++) {
    ctx.fillStyle = COLOR_EST[hist[i].est]; ctx.fillRect(X(hist[i-1].t), (y1 + .015)*H, X(hist[i].t) - X(hist[i-1].t) + 1, .025*H);
  }
  text("rojo: cabeza baja · azul: hombros suben · franja: verde de pie, rojo agachada, azul en el aire, amarillo inclinada",
    .5, y0, .022, "#c9d1f0");
}
