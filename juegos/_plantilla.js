// Plantilla para un juego nuevo. Copia este archivo, cambia los nombres y añádelo en index.html.
// Lee docs/GUIA-JUEGOS.md antes de empezar.
// (Este archivo no se carga: no aparece en el menú.)

function gameNuevo(){
  return withCountdown("Nombre del juego", "Frase corta que explica cómo se juega.", (t0) => {
    let score = 0;
    const end = t0 + ROUND_S*1000;          // la partida dura ROUND_S segundos
    // Aquí van las variables del juego (objetos, vidas, etc.)

    return { draw(now){
      drawBg("menu", now);                   // fondo: "menu", "stars", "dodge", "poses" o "rocket"
      drawSkeleton();                        // Muvi copiando al jugador

      // Lógica: por ejemplo, sumar un punto si alguna mano está en la mitad de arriba
      for (const mano of handsList()) if (mano.y < .5) score += 0;

      hud(score, (end - now)/1000);
      noBodyWarning();
      if (now >= end) scene = resultScreen("Nombre del juego", score, gameNuevo);
    }};
  }, "menu");
}

// Ficha para el menú
JUEGOS.push({ label:"Nombre", sub:"Qué hay que hacer", color:"#5ab4ff", make: gameNuevo,
  puntos:["hombros","manos"], demo:"manos" });   // partes del cuerpo que usa (ventanita de encuadre): cabeza, hombros, brazos, manos, piernas
