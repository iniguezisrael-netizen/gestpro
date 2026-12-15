// Prueba de la re-sincronizacion tras pausa, con el CODIGO REAL de public/index.html (no una copia).
// Uso:  node tests/sim-resync.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
function extraer(nombre) {
  let i = src.indexOf('function ' + nombre + '(');
  if (i < 0) throw new Error('no existe ' + nombre);
  let j = src.indexOf('{', src.indexOf(')', i)), d = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) break; } }
  return src.slice(i, k + 1);
}
const genCols = src.match(/const _GEN_COLS = \[[^\]]*\];/)[0];
const codigo = genCols + '\n' + ['_gcanon', '_gsinB64', '_baseSet', '_baseBorrar', '_baseSembrar', '_startRTDBListenerForCol'].map(extraer).join('\n') +
  '\nreturn _startRTDBListenerForCol;';

let fallos = 0;
const ok = (c, m) => { if (!c) { fallos++; console.log('  ❌', m); } else console.log('  ✅', m); };
const J = x => JSON.parse(JSON.stringify(x));

// Crea un entorno: cualquier funcion no definida es un "no hace nada" (solo importa db/base/snapshot)
function entorno(col, dbCol, extra = {}) {
  const handlers = {};
  const target = {
    rtdb: { ref: () => ({ on: (ev, h) => { handlers[ev] = h; }, off: () => {} }) },
    RTDB_DUAL_WRITE: true, FS_ARRAY_COLS: ['clientesCredito'],
    db: { [col]: dbCol }, _fsTombstones: {}, _firestoreKnownIds: {}, _syncInitialized: {},
    _RENDER_DEBOUNCE: 0, currentPage: null, nextId: 1,
    save: () => {}, _touchColTs: () => {}, _saveKnownIds: () => {},
    setTimeout: () => 0, clearTimeout: () => {}, console: { warn() {}, log() {} },
    window: { _serverSnapshot: {}, _rtdbPrevData: {} }, document: { getElementById: () => null }, ...extra,
  };
  const noop = () => {};
  const env = new Proxy(target, {
    has: (t, k) => typeof k === 'string' && !['undefined', 'NaN', 'Infinity', 'Object', 'Array', 'JSON', 'String', 'Number', 'Date', 'Math', 'Set', 'Map', 'Promise', 'Error', 'Boolean', 'RegExp', 'parseInt', 'parseFloat', 'isNaN', 'Symbol'].includes(k),
    get: (t, k) => (k in t ? t[k] : (k === Symbol.unscopables ? undefined : noop)),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const f = new Function('env', 'with (env) {' + codigo + '}');
  const iniciar = f(env);
  return { env: target, handlers, iniciar };
}
const mk = (id, movs, extra = {}) => ({ id, usuario: 'Secretaria', movimientos: Array.from({ length: movs }, (_, i) => ({ id: 'm' + i, monto: 1 })), ...extra });
const nMovs = (o) => (o && o.movimientos || []).length;
const snap = v => ({ val: () => J(v), key: String(v.id) });

(async () => {
  console.log('\n1. Caja (coleccion NO generica): el servidor tiene 1 movimiento mas; llega como child_added DESPUES de la ventana de 600 ms');
  {
    const c141 = mk(7, 141), c142 = mk(7, 142);
    const e = entorno('cajas', [J(c141)]);
    e.env.window._serverSnapshot.cajas = { 7: J(c141) };       // ultimo estado que este equipo conocia del servidor
    e.iniciar('cajas');
    e.env._now = 0;
    const realNow = Date.now; Date.now = () => realNow() + 5000;  // simula que paso la ventana inicial
    e.handlers.child_added(snap(c142));
    Date.now = realNow;
    ok(nMovs(e.env.db.cajas[0]) === 142, 'la copia local queda con 142 movimientos (antes se quedaba en 141)');
  }

  console.log('\n2. Lo mismo pero llegando DENTRO de la ventana inicial (primer snapshot tras reconectar)');
  {
    const c141 = mk(7, 141), c142 = mk(7, 142);
    const e = entorno('cajas', [J(c141)]);
    e.env.window._serverSnapshot.cajas = { 7: J(c141) };
    e.iniciar('cajas');
    e.handlers.child_added(snap(c142));
    ok(nMovs(e.env.db.cajas[0]) === 142, 'tambien se aplica dentro de la ventana');
  }

  console.log('\n3. Coleccion generica (cobranza): se usa la VERSION BASE del equipo');
  {
    const v1 = { id: 5, cliente: 'A', abonos: [{ m: 1 }] }, v2 = { id: 5, cliente: 'A', abonos: [{ m: 1 }, { m: 2 }] };
    const e = entorno('cobranza', [J(v1)]);
    e.env.window._rtdbPrevData.cobranza = { 5: JSON.stringify(v1) };
    e.iniciar('cobranza');
    e.handlers.child_added(snap(v2));
    ok((e.env.db.cobranza[0].abonos || []).length === 2, 'el abono hecho en otro equipo aparece');
    console.log('   base ->', e.env.window._rtdbPrevData.cobranza[5]);
    ok(JSON.parse(e.env.window._rtdbPrevData.cobranza[5]).abonos.length === 2, 'la version base se actualiza a la del servidor (la Fase A no la ve vieja)');
  }

  console.log('\n4. Servidor sin cambios: NO se toca nada (cambios locales sin guardar se conservan)');
  {
    const v1 = { id: 5, cliente: 'A' };
    const local = { id: 5, cliente: 'A', nota: 'editando sin guardar' };
    const e = entorno('cobranza', [J(local)]);
    e.env.window._rtdbPrevData.cobranza = { 5: JSON.stringify(v1) };
    e.iniciar('cobranza');
    const ref = e.env.db.cobranza[0];
    e.handlers.child_added(snap(v1));
    ok(e.env.db.cobranza[0] === ref && e.env.db.cobranza[0].nota === 'editando sin guardar', 'la copia local sigue igual');
  }

  console.log('\n5. Mismo contenido con otro orden de campos / campos vacios: NO cuenta como cambio');
  {
    const v1 = { id: 5, a: 1, b: 'x', c: null, d: [] }, v1b = { b: 'x', a: 1, id: 5 };
    const e = entorno('cobranza', [J(v1)]);
    e.env.window._rtdbPrevData.cobranza = { 5: JSON.stringify(v1) };
    e.iniciar('cobranza');
    const ref = e.env.db.cobranza[0];
    e.handlers.child_added(snap(v1b));
    ok(e.env.db.cobranza[0] === ref, 'no se reemplaza');
  }

  console.log('\n6. Escritura propia reciente: se respeta la guarda (no se aplica)');
  {
    const c141 = mk(7, 141), c142 = mk(7, 142);
    const e = entorno('cajas', [J(c141)]);
    e.env.window._serverSnapshot.cajas = { 7: J(c141) };
    e.env.window._ownWriteUntilByCol = { cajas: Date.now() + 100000 };
    e.iniciar('cajas');
    e.handlers.child_added(snap(c142));
    ok(nMovs(e.env.db.cajas[0]) === 141, 'no se pisa mientras este equipo esta escribiendo');
  }

  console.log('\n7. Registro que NO tenia este equipo: sigue entrando como antes (despues de la ventana)');
  {
    const e = entorno('cajas', []);
    e.iniciar('cajas');
    const realNow = Date.now; Date.now = () => realNow() + 5000;
    e.handlers.child_added(snap(mk(9, 3)));
    Date.now = realNow;
    ok(e.env.db.cajas.length === 1 && nMovs(e.env.db.cajas[0]) === 3, 'se agrega');
  }

  console.log('\n8. Registro con tumba (borrado a proposito): NO reaparece');
  {
    const c1 = mk(7, 5), c2 = mk(7, 6);
    const e = entorno('cajas', [J(c1)]);
    e.env._fsTombstones = { cajas: { 7: true } };
    e.env.window._serverSnapshot.cajas = { 7: J(c1) };
    e.iniciar('cajas');
    e.handlers.child_added(snap(c2));
    ok(nMovs(e.env.db.cajas[0]) === 5, 'no se aplica un registro con tumba');
  }

  console.log(fallos ? '\n❌ FALLARON ' + fallos : '\n✅ TODO OK');
  process.exit(fallos ? 1 : 0);
})();
