// Detector común de movimientos. Todos los juegos usan estas mismas definiciones,
// ajustadas al tamaño de cada jugadora (medido en la pantalla «Colócate»).
// Archivo normal de JavaScript (no módulo): todo lo de arriba del todo se comparte entre archivos.
//
// Cómo usarlo en un juego (se actualiza solo en cada fotograma):
//   ACC.agachado          true mientras está agachada
//   ACC.enElAire          true mientras está en el aire (saltando)
//   ACC.inclinacion       -1 = inclinada a la izquierda, 0 = recta, 1 = a la derecha
//   ACC.carril            0, 1 o 2: tercio de la pantalla donde está (izquierda, centro, derecha)
//   ACC.brazosArriba      true con las dos manos por encima de la cabeza
//   ACC.pasos, ACC.ritmo  pasos dados corriendo en el sitio y pasos por segundo (últimos 2 s)
//   ACC.evento("salto")   true solo en el fotograma en que ocurre: "salto", "agacharse", "paso"

// Umbrales, en «anchos de hombros» de la jugadora (así sirven para cualquier tamaño)
const UMBRAL = {
  agacharse: .7,      // la cabeza baja 0,7 anchos de hombros respecto a estar de pie
  salto: .3,          // los hombros suben 0,3 anchos de hombros
  inclinarse: .45,    // la cabeza se aparta 0,45 anchos de hombros del centro de los hombros
  braceo: .35,        // diferencia de altura entre manos para contar un paso con los brazos
  salida: .6,         // histéresis: para «dejar de estar» agachada o en el aire hay que volver al 60 % del umbral
  banda: .25,         // dentro de esto (arriba o abajo) cuenta como «de pie»: la postura de pie la sigue despacio
  reaprenderMs: 4000, // fuera de banda 4 s seguidos = se ha cambiado de sitio (no es una sentadilla de 4 s)
  pasoMinMs: 180,    // dos pasos no pueden estar más cerca que esto (evita contar doble al correr braceando)
  fotogramas: 2,      // anti-falsos positivos: el gesto debe verse en 2 fotogramas seguidos
};

const ACC = {
  agachado:false, enElAire:false, inclinacion:0, carril:1, brazosArriba:false, pasos:0, ritmo:0,
  _ev:new Set(), _nAg:0, _nAire:0, _lado:null, _tiempos:[], _ref:null, _refDe:undefined, _enBanda:0, _prop:0, _u:0,
  evento(nombre){ return this._ev.has(nombre); },
};

// Postura de pie de referencia (altura de nariz y hombros). Empieza en la medida de Colócate (CAL.ref) o, si no hay,
// en el primer fotograma, y luego se reaprende sola (idea de Romp): ver actualizarAcciones.
function refDePie(){ return ACC._ref; }

function actualizarAcciones(now){
  const b = crudo, ev = ACC._ev;   // sin suavizar: el suavizado frena los gestos rápidos (correr, bracear)
  ev.clear();
  const ok = (i) => b && b[i] && b[i].v > .5;
  if (!ok(NOSE) || !ok(LSH) || !ok(RSH)) return;
  const shY = (b[LSH].y + b[RSH].y)/2, shX = (b[LSH].x + b[RSH].x)/2;
  const sw = Math.hypot(b[RSH].x - b[LSH].x, b[RSH].y - b[LSH].y) || .1;

  // Unidad: ancho de hombros que no encoge al girarse (idea de Romp). El tronco (hombros-caderas) no cambia al girar:
  // mirando de frente se aprende la proporción hombros/tronco (un máximo que se olvida despacio) y se usa la mayor de
  // las dos medidas. Al girarte sostiene el tronco; al doblarte hacia delante el tronco encoge y sostienen los hombros.
  let ancho = sw;
  if (ok(LHIP) && ok(RHIP)) {
    const tronco = Math.hypot(shX - (b[LHIP].x + b[RHIP].x)/2, shY - (b[LHIP].y + b[RHIP].y)/2) || 1e-6;
    ACC._prop = Math.max(ACC._prop * .9995, Math.min(1.3, sw / tronco));
    ancho = Math.max(sw, tronco * ACC._prop);
  }
  ACC._u = ACC._u ? ACC._u + (ancho - ACC._u) * .2 : ancho;   // algo suavizada: su temblor se multiplica en todo
  const u = ACC._u;                                            // se mide en cada fotograma: si te acercas, crece contigo

  // Postura de pie: nueva al cambiar de jugadora o de calibración
  if (CAL?.ref !== ACC._refDe) { ACC._refDe = CAL?.ref; ACC._ref = CAL?.ref ? { noseY:CAL.ref.noseY, shY:CAL.ref.shY } : null; }
  ACC._ref ??= { noseY:b[NOSE].y, shY };
  const ref = ACC._ref;

  // Agacharse y saltar (comparando con la postura de pie)
  {
    // Con histéresis (entrar cuesta más que salir) y confirmación en varios fotogramas seguidos
    const bajada = (b[NOSE].y - ref.noseY) / u, subida = (ref.shY - shY) / u;
    ACC.bajada = bajada; ACC.subida = subida;   // para la gráfica de Diagnóstico
    // Se reaprende sola: de pie la sigue despacio; 4 s seguidos fuera de banda = te has movido de sitio, se toma la de ahora
    if (Math.abs(bajada) < UMBRAL.banda && Math.abs(subida) < UMBRAL.banda) {
      ref.noseY += (b[NOSE].y - ref.noseY) * .02; ref.shY += (shY - ref.shY) * .02; ACC._enBanda = now;
    } else if (now - ACC._enBanda > UMBRAL.reaprenderMs) { ref.noseY = b[NOSE].y; ref.shY = shY; ACC._enBanda = now; }
    ACC._nAg = bajada > UMBRAL.agacharse ? ACC._nAg + 1 : 0;
    if (!ACC.agachado && ACC._nAg >= UMBRAL.fotogramas) { ACC.agachado = true; ev.add("agacharse"); }
    else if (ACC.agachado && bajada < UMBRAL.agacharse*UMBRAL.salida) ACC.agachado = false;
    ACC._nAire = subida > UMBRAL.salto ? ACC._nAire + 1 : 0;
    if (!ACC.enElAire && ACC._nAire >= UMBRAL.fotogramas) { ACC.enElAire = true; ev.add("salto"); }
    else if (ACC.enElAire && subida < UMBRAL.salto*UMBRAL.salida) ACC.enElAire = false;
  }

  // Inclinarse a un lado
  const off = (b[NOSE].x - shX) / u;
  ACC.inclinacion = off < -UMBRAL.inclinarse ? -1 : off > UMBRAL.inclinarse ? 1 : 0;

  // Carril: en qué tercio de la pantalla está (con el ajuste de alcance)
  if (body && body[LSH] && body[RSH]) ACC.carril = Math.floor(clamp((body[LSH].x + body[RSH].x)/2, 0, .999) * 3);

  // Brazos arriba
  ACC.brazosArriba = ok(LWR) && ok(RWR) && b[LWR].y < b[NOSE].y && b[RWR].y < b[NOSE].y;

  // Correr en el sitio (rodillas alternas) O bracear (manos alternas): vale cualquiera de los dos.
  // Cada uno lleva su propia cuenta; si los dos cambian a la vez (correr moviendo los brazos) cuenta un solo paso.
  let pierna = null, brazo = null;
  if (ok(LKN) && ok(RKN) && ok(LHIP) && ok(RHIP)) {
    const largo = Math.abs((ok(LANK) ? b[LANK].y : b[LKN].y + .2) - b[LHIP].y) || .4;
    const lUp = b[LHIP].y - b[LKN].y > -largo*.35, rUp = b[RHIP].y - b[RKN].y > -largo*.35;
    pierna = lUp && !rUp ? "L" : rUp && !lUp ? "R" : null;
  }
  if (ok(LWR) && ok(RWR) && b[LWR].v > .65 && b[RWR].v > .65) {
    const d = (b[LWR].y - b[RWR].y) / u;
    brazo = d < -UMBRAL.braceo ? "L" : d > UMBRAL.braceo ? "R" : null;
  }
  let cambio = false;
  if (pierna && pierna !== ACC._lado) { ACC._lado = pierna; cambio = true; }
  if (brazo && brazo !== ACC._ladoBrazo) { ACC._ladoBrazo = brazo; cambio = true; }
  if (cambio && now - (ACC._ultimoPaso || 0) > UMBRAL.pasoMinMs) {
    ACC.pasos++; ev.add("paso"); ACC._tiempos.push(now); ACC._ultimoPaso = now;
  }
  ACC._tiempos = ACC._tiempos.filter(t => now - t < 2000);
  ACC.ritmo = ACC._tiempos.length / 2;
}

// Al empezar cada partida se ponen los contadores a cero
function reiniciarAcciones(){ ACC._ladoBrazo = null; ACC._ultimoPaso = 0; ACC._nAg = ACC._nAire = 0; ACC.agachado = ACC.enElAire = false; ACC.pasos = 0; ACC._tiempos = []; ACC._lado = null; }
