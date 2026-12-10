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

function dibujarEncuadre(now){
  if (mode !== "cam" && mode !== "sim") return;
  const w = ENCUADRE.ancho*W, h = w*9/16, m = .012*W, x = W - w - m, y = H - h - .055*H;
  const p = problemaEncuadre();
  if (p !== _problemaTexto) { _problemaTexto = p; _problemaDesde = now; }
  const color = p ? "#ffd23f" : "#3ddc97";
  ctx.save();
  ctx.fillStyle = "rgba(5,8,20,.7)"; ctx.strokeStyle = color; ctx.lineWidth = 2*DPR;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, .015*H); ctx.fill(); ctx.stroke();
  // Silueta de palitos con los puntos de la cámara (sin el ajuste de alcance)
  const b = crudo;
  if (b) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, .015*H); ctx.clip();
    const P = (i) => [x + b[i].x*w, y + b[i].y*h], ok = (i) => b[i] && b[i].v > .5;
    ctx.strokeStyle = "#f4f6ff"; ctx.lineWidth = 2.5*DPR; ctx.lineCap = "round";
    for (const [a, c] of [[LSH,RSH],[LSH,LEL],[LEL,LWR],[RSH,REL],[REL,RWR],[LSH,LHIP],[RSH,RHIP],[LHIP,RHIP],[LHIP,LKN],[LKN,LANK],[RHIP,RKN],[RKN,RANK]])
      if (ok(a) && ok(c)) { ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(c)); ctx.stroke(); }
    if (ok(NOSE)) { ctx.fillStyle = "#f4f6ff"; ctx.beginPath(); ctx.arc(...P(NOSE), h*.07, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  // Consejo en un bocadillo a la izquierda de la ventanita, solo si el problema dura un rato
  if (p && now - _problemaDesde > ENCUADRE.esperaConsejo) {
    const S = Math.min(H, W*.56), fs = .035*S;
    ctx.font = `800 ${fs}px system-ui, sans-serif`;
    const tw = ctx.measureText(p).width, bw = tw + fs*1.4, bh = fs*2, bx = x - bw - m*.6, by = y + h - bh;
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh/2); ctx.fill();
    ctx.fillStyle = "#14182e"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p, bx + bw/2, by + bh/2);
  }
}
