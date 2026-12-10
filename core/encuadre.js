// Ventanita de encuadre: en la esquina de abajo a la derecha se ve tu silueta tal cual la ve la cámara,
// para saber de un vistazo si estás bien colocada. Si algo falla un rato, sale un consejo al lado.
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

const ENCUADRE = { ancho: .11, esperaConsejo: 1500 };   // ancho de la ventanita y ms antes de dar el consejo
let _problemaDesde = 0, _problemaTexto = "";

// Qué le pasa al encuadre ahora mismo ("" = todo bien)
function problemaEncuadre(){
  const b = crudo, ok = (i) => b && b[i] && b[i].v > .5;
  if (!ok(NOSE) || !ok(LSH) || !ok(RSH)) return "No te veo: ponte delante del móvil";
  const sw = Math.hypot(b[RSH].x - b[LSH].x, b[RSH].y - b[LSH].y), c = (b[LSH].x + b[RSH].x)/2;
  if (sw > .32) return "Da un paso hacia atrás";
  if (sw < .07) return "Acércate un poco";
  if (c < .25) return "Muévete un poco al centro  →";
  if (c > .75) return "←  Muévete un poco al centro";
  if (b[NOSE].y < .04) return "Se te corta la cabeza: aléjate un poco";
  return "";
}

// Partes del cuerpo que se pueden mostrar. En los juegos solo se ven las que el juego usa (JUEGOS[].puntos).
const PARTES = {
  cabeza:  { puntos:[NOSE] },
  hombros: { lineas:[[LSH,RSH]] },
  brazos:  { lineas:[[LSH,LEL],[LEL,LWR],[RSH,REL],[REL,RWR]], puntos:[LWR,RWR] },
  manos:   { puntos:[LWR,RWR] },
  piernas: { lineas:[[LHIP,LKN],[LKN,LANK],[RHIP,RKN],[RKN,RANK]], puntos:[LKN,RKN] },
  tronco:  { lineas:[[LSH,LHIP],[RSH,RHIP],[LHIP,RHIP]] },
};
const TODO = ["cabeza","hombros","brazos","tronco","piernas"];

function dibujarEncuadre(now){
  if (mode !== "cam" && mode !== "sim") return;
  // En menús: abajo a la derecha, con la silueta entera. En juegos: más pequeña, abajo a la izquierda,
  // y solo con las partes que usa ese juego.
  const enJuego = !!scene.encuadrePuntos, partes = scene.encuadrePuntos || TODO;
  const w = (enJuego ? .075 : ENCUADRE.ancho)*W, h = w*9/16, m = .012*W;
  const x = enJuego ? m : W - w - m, y = H - h - .055*H;
  const p = problemaEncuadre();
  if (p !== _problemaTexto) { _problemaTexto = p; _problemaDesde = now; }
  const color = p ? "#ffd23f" : "#3ddc97";
  ctx.save(); if (enJuego) ctx.globalAlpha = .75;
  ctx.fillStyle = "rgba(5,8,20,.7)"; ctx.strokeStyle = color; ctx.lineWidth = 2*DPR;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, .015*H); ctx.fill(); ctx.stroke();
  // En los menús se ve también, muy tenue, lo que ve la cámara: así se nota si apunta a otro sitio
  if (!enJuego && mode === "cam" && video.readyState >= 2) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, .015*H); ctx.clip();
    ctx.globalAlpha = .45; ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, w, h); ctx.restore();
  }
  // Silueta con los puntos de la cámara (sin el ajuste de alcance)
  const b = crudo;
  if (b) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, .015*H); ctx.clip();
    const P = (i) => [x + b[i].x*w, y + b[i].y*h], ok = (i) => b[i] && b[i].v > .5;
    ctx.strokeStyle = ctx.fillStyle = "#f4f6ff"; ctx.lineWidth = (enJuego ? 2 : 2.5)*DPR; ctx.lineCap = "round";
    for (const nombre of partes) { const parte = PARTES[nombre]; if (!parte) continue;
      for (const [a, c] of parte.lineas || []) if (ok(a) && ok(c)) { ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(c)); ctx.stroke(); }
      for (const i of parte.puntos || []) if (ok(i)) { ctx.beginPath(); ctx.arc(...P(i), h*(i === NOSE ? .07 : .045), 0, 7); ctx.fill(); }
    }
  }
  ctx.restore();
  // Consejo en un bocadillo al lado de la ventanita, solo si el problema dura un rato
  if (p && now - _problemaDesde > ENCUADRE.esperaConsejo) {
    const S = Math.min(H, W*.56), fs = .035*S;
    ctx.font = `800 ${fs}px system-ui, sans-serif`;
    const tw = ctx.measureText(p).width, bw = tw + fs*1.4, bh = fs*2;
    const bx = enJuego ? x + w + m*.6 : x - bw - m*.6, by = y + h - bh;
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh/2); ctx.fill();
    ctx.fillStyle = "#14182e"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p, bx + bw/2, by + bh/2);
  }
}
