// Sonidos sintetizados (sin archivos): sonido("bien"), sonido("mal"), sonido("tic"), sonido("go"), sonido("boton"), sonido("record")
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

let sonidoOn = true;
try { sonidoOn = localStorage.getItem("sonidoOn") !== "0"; } catch {}
let audioCtx = null;
// El navegador solo deja sonar después de un toque: se activa con el primero (el mismo que pone pantalla completa)
document.addEventListener("pointerdown", () => { audioCtx ??= new AudioContext(); audioCtx.resume(); });

// Notas: [frecuencia Hz, empieza en s, dura s]
const SONIDOS = {
  bien:   { tipo:"sine",     notas:[[880, 0, .08], [1320, .07, .12]] },
  mal:    { tipo:"square",   notas:[[220, 0, .12], [150, .1, .2]], vol:.12 },
  tic:    { tipo:"sine",     notas:[[660, 0, .1]] },
  go:     { tipo:"sine",     notas:[[990, 0, .3]] },
  boton:  { tipo:"triangle", notas:[[520, 0, .06], [780, .06, .1]] },
  paso:   { tipo:"triangle", notas:[[300, 0, .05]], vol:.15 },
  record: { tipo:"sine",     notas:[[523, 0, .12], [659, .12, .12], [784, .24, .12], [1047, .36, .3]] },
};

function sonido(nombre){
  if (!sonidoOn || !audioCtx || audioCtx.state !== "running") return;
  const s = SONIDOS[nombre], t = audioCtx.currentTime;
  for (const [f, ini, dur] of s.notas) {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = s.tipo; o.frequency.value = f;
    g.gain.setValueAtTime(s.vol ?? .25, t + ini);
    g.gain.exponentialRampToValueAtTime(.001, t + ini + dur);   // se apaga suave, sin chasquido
    o.connect(g).connect(audioCtx.destination);
    o.start(t + ini); o.stop(t + ini + dur);
  }
}
