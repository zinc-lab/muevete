// Autotest del detector de movimientos (core/acciones.js) con cuerpos inventados.
// Uso: node pruebas/acciones.test.js
const fs = require("fs"), vm = require("vm"), assert = require("assert");

const ctx = { NOSE:0, LSH:11, RSH:12, LWR:15, RWR:16, LHIP:23, RHIP:24, LKN:25, RKN:26, LANK:27, RANK:28,
  clamp:(v,a,b) => Math.max(a, Math.min(b, v)), CAL:null, crudo:null, body:null, Math, Set };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../core/acciones.js", "utf8") + "\nthis.ACC = ACC;", ctx);

// Cuerpo de frente: centro cx, hombros a la altura y, ancho de hombros w. giro 0..1 estrecha los hombros (girarse).
function cuerpo(cx, y, w, giro = 0){
  const b = [], p = (x, y) => ({ x, y, v:1 }), sw = w * (1 - giro);
  b[0] = p(cx, y - w*.9);                                   // nariz
  b[11] = p(cx - sw/2, y); b[12] = p(cx + sw/2, y);          // hombros
  b[23] = p(cx - w*.3, y + w*1.5); b[24] = p(cx + w*.3, y + w*1.5);   // caderas
  return b;
}
let t = 0;
const frames = (n, b) => { for (let i = 0; i < n; i++) { ctx.crudo = b; t += 33; ctx.actualizarAcciones(t); } };

// 1. De pie: nada
frames(60, cuerpo(.5, .4, .15));
assert(!ctx.ACC.agachado && !ctx.ACC.enElAire, "de pie no debe contar como gesto");

// 2. Agacharse (la cabeza baja 1 ancho de hombros) se detecta
frames(5, cuerpo(.5, .55, .15));
assert(ctx.ACC.agachado, "debe detectar agacharse");
frames(10, cuerpo(.5, .4, .15));
assert(!ctx.ACC.agachado, "al levantarse deja de estar agachada");

// 3. Girarse (hombros al 50 %) no cambia la unidad: se sostiene con el tronco
const u0 = ctx.ACC._u;
frames(30, cuerpo(.5, .4, .15, .5));
assert(Math.abs(ctx.ACC._u - u0) / u0 < .1, `la unidad no debe encoger al girarse (${u0} -> ${ctx.ACC._u})`);
frames(30, cuerpo(.5, .4, .15));

// 4. Dar un paso hacia atrás (más pequeña y más abajo en la imagen): al principio parece agacharse,
//    pero a los 4 s se reaprende la postura de pie y deja de estarlo
frames(10, cuerpo(.5, .55, .11));
assert(ctx.ACC.agachado, "justo después del paso parece agachada (esperado)");
frames(130, cuerpo(.5, .55, .11));
assert(!ctx.ACC.agachado, "tras 4 s en el sitio nuevo debe reaprender la postura de pie");
frames(5, cuerpo(.5, .66, .11));
assert(ctx.ACC.agachado, "en el sitio nuevo sigue detectando agacharse");

console.log("acciones.js: todo bien");
