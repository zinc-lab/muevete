// Arranque: bucle principal, pantalla completa y botones de inicio
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.

// =================== Bucle principal ===================
function loop(now){
  readBody(now);
  actualizarAcciones(now);          // acciones.js: agacharse, saltar, correr...
  ctx.clearRect(0,0,W,H);
  scene.draw(now);
  if (!scene.sinEncuadre) dibujarEncuadre(now);   // encuadre.js: ventanita con tu silueta
  if (innerHeight > innerWidth) {
    ctx.fillStyle = "rgba(5,8,20,.88)"; ctx.fillRect(0, 0, W, H);
    text("Gira el móvil", .5, .42, .09, "#ffd23f");
    text("Los juegos van en horizontal", .5, .52, .05);
  }
  requestAnimationFrame(loop);
}
function start(m){
  mode = m; empezarSesion();   // primero se mide a quien está delante y luego elige quién es
  $("setup").classList.add("hidden");
  const help = $("help"); help.classList.remove("hidden");
  help.textContent = m === "sim"
    ? "Modo prueba: ratón = cabeza y mano · A/D = brazo izq./der. arriba · S = brazos en cruz · C = agacharse · J = saltar · espacio repetido = correr · Esc = pausa"
    : "Toca la pantalla o usa el botón Pausa para salir de un juego";
  requestAnimationFrame(loop);
}
// Pantalla completa: hay que pedirla justo al tocar, antes de esperar a la cámara
function goFullscreen(){
  if (document.fullscreenElement) return;
  const el = document.documentElement;
  el.requestFullscreen?.({ navigationUI:"hide" }).then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => {});
}
// Mantener la pantalla encendida mientras la página está abierta (si no, se corta el Chromecast)
let wakeLock = null;
async function keepAwake(){
  try { if ("wakeLock" in navigator && !wakeLock) {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = null; });
  } } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });
document.addEventListener("pointerdown", keepAwake);
keepAwake();
// Si se sale de pantalla completa, un toque en el juego la recupera
document.addEventListener("pointerdown", goFullscreen);
cv.addEventListener("pointerdown", () => { if (mode === "cam" && scene?.pause) scene.pause(); });
$("btnCams").onclick = listCameras;
$("btnSim").onclick = () => { goFullscreen(); start("sim"); };
$("btnCam").onclick = async () => {
  goFullscreen();
  try { await startCamera(); if (!landmarker) await loadPose(); say(""); start("cam"); }
  catch(e){ say("Error al arrancar: " + e.message); }
};
