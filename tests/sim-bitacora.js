// Prueba de la bitácora/auditoría con el CÓDIGO REAL de public/index.html (no una copia).
// Uso:  node tests/sim-bitacora.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
function extraer(nombre) {
  let i = src.indexOf('async function ' + nombre + '(');
  if (i < 0) i = src.indexOf('function ' + nombre + '(');
  if (i < 0) throw new Error('no existe ' + nombre);
  let j = src.indexOf('{', src.indexOf(')', i)), d = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) break; } }
  return src.slice(i, k + 1);
}
const nombres = ['_auditEquipo','_auditResumen','_auditUnaVez','_audit','_auditVerificarRegistro','_rtdbWriteCotizPorRegistro','_rtdbWriteConsigPorCampo'];
const codigo = nombres.map(extraer).join('\n');

let fallos = 0;
function ok(c, m) { if (!c) { fallos++; console.log('  ❌', m); } else console.log('  ✅', m); }

async function escenario(nombre, fn) {
  console.log('\n' + nombre);
  // entorno limpio
  const tree = {}; const fsSets = []; const toasts = []; const pend = [];
  const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const partes = p => p.split('/').filter(Boolean);
  const getP = p => partes(p).reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const setP = (p, v) => { const a = partes(p); let o = tree; for (let i = 0; i < a.length - 1; i++) { if (typeof o[a[i]] !== 'object' || o[a[i]] === null) o[a[i]] = {}; o = o[a[i]]; } if (v === null || v === undefined) delete o[a[a.length - 1]]; else o[a[a.length - 1]] = clone(v); };
  const rtdb = { ref: p => ({ set: async v => setP(p, v), update: async o => { Object.keys(o).forEach(k => setP(p + '/' + k, o[k])); }, once: async () => ({ val: () => clone(getP(p)) }) }) };
  const firestore = { collection: () => ({ doc: () => ({ set: d => { fsSets.push(d); return Promise.resolve(); } }) }) };
  const ls = {}; const localStorage = { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; } };
  const env = { rtdb, firestore, localStorage, navigator: { userAgent: 'test', onLine: true }, session: { nombre: 'Israel', rol: 'admin' },
    db: { cotizaciones: [], consignacion: [] }, _toast: (m) => toasts.push(m), setTimeout: (f) => { pend.push(() => f()); return 0; }, console: { warn() {}, log() {} } };
  const g = { window: {} }; env.window = g.window;
  const f = new Function(...Object.keys(env), 'window', codigo + '\nreturn {' + nombres.join(',') + '};');
  const api = f(...Object.values(env), env.window);
  await fn({ api, tree, fsSets, toasts, env, setP, getP, correrTimers: async () => { while (pend.length) await Promise.all(pend.splice(0).map(x => x())); } });
}
const J = JSON.stringify;

(async () => {
  await escenario('C1: cotizaciones — registro perdido de memoria NO se borra y deja rastro (una sola vez)', async c => {
    c.setP('db/cotizaciones/A', { id: 'A', folio: 187, ctNombre: 'Roman', total: 159200 }); c.setP('db/cotizaciones/B', { id: 'B', folio: 186 });
    c.env.window._rtdbPrevData = { cotizaciones: { A: J({ id: 'A', folio: 187, ctNombre: 'Roman', total: 159200 }), B: J({ id: 'B', folio: 186 }) } };
    await c.api._rtdbWriteCotizPorRegistro({ B: { id: 'B', folio: 186 } });
    ok(c.getP('db/cotizaciones/A'), 'A sigue en el servidor');
    ok(c.fsSets.filter(e => e.tipo === 'AUDIT:AUSENTE_EN_MEMORIA' && e.regId === 'A').length === 1, 'quedó 1 aviso AUSENTE_EN_MEMORIA de A');
    ok(/folio:187/.test(c.fsSets[0].detalle) && /Roman/.test(c.fsSets[0].detalle), 'el aviso incluye folio y cliente: ' + c.fsSets[0].detalle);
    await c.api._rtdbWriteCotizPorRegistro({ B: { id: 'B', folio: 186 } });
    ok(c.fsSets.filter(e => e.regId === 'A').length === 1, 'no se repite el aviso');
    ok(c.fsSets.every(e => Object.values(e).every(v => v !== undefined)), 'ningún campo undefined (Firestore lo rechazaría)');
  });
  await escenario('C2: cotizaciones — baja explícita se borra y se registra', async c => {
    c.setP('db/cotizaciones/A', { id: 'A', folio: 187 }); c.setP('db/cotizaciones/B', { id: 'B' });
    c.env.window._rtdbPrevData = { cotizaciones: { A: J({ id: 'A', folio: 187 }), B: J({ id: 'B' }) } };
    c.env.window._czBorrar = new Set(['A']);
    await c.api._rtdbWriteCotizPorRegistro({ B: { id: 'B' } });
    ok(!c.getP('db/cotizaciones/A'), 'A borrada'); ok(c.getP('db/cotizaciones/B'), 'B intacta');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:BAJA' && e.regId === 'A'), 'BAJA registrada');
    ok(!c.fsSets.some(e => e.tipo === 'AUDIT:AUSENTE_EN_MEMORIA'), 'una baja explícita no se marca como ausente');
  });
  await escenario('C3: consignación — cambios de fotos y registro sin base', async c => {
    const u = ['u1', 'u2', 'u3', 'u4'];
    c.setP('db/consignacion/X', { id: 'X', producto: 'camper', fotos: u });
    c.env.window._rtdbPrevData = { consignacion: { X: J({ id: 'X', producto: 'camper', fotos: u }), Y: J({ id: 'Y', producto: 'otro', fotos: [] }) } };
    c.setP('db/consignacion/Y', { id: 'Y', producto: 'otro' });
    await c.api._rtdbWriteConsigPorCampo({ X: { id: 'X', producto: 'camper', fotos: [] }, Y: { id: 'Y', producto: 'otro', fotos: ['n1', 'n2'] }, Z: { id: 'Z', producto: 'nuevo', fotos: ['z1'] } });
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:FOTOS_BAJAN' && e.regId === 'X' && /4 -> 0/.test(e.detalle)), 'FOTOS_BAJAN 4 -> 0 registrado');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:FOTOS_SUBEN' && e.regId === 'Y'), 'FOTOS_SUBEN registrado');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:SIN_BASE' && e.regId === 'Z'), 'SIN_BASE registrado');
    ok(c.getP('db/consignacion/Y/fotos').length === 2, 'las fotos nuevas se guardaron (el guardado sigue funcionando)');
  });
  await escenario('V1: relectura — cotización recién guardada que NO está en el servidor', async c => {
    c.env.db.cotizaciones = [{ id: 'A', folio: 187, ctNombre: 'Roman' }];
    c.api._auditVerificarRegistro('cotizaciones', 'A'); await c.correrTimers();
    ok(c.getP('db/cotizaciones/A') && c.getP('db/cotizaciones/A').folio === 187, 'se volvió a escribir en el servidor');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:NO_ESTA_EN_SERVIDOR'), 'quedó rastro NO_ESTA_EN_SERVIDOR');
    ok(c.toasts.length >= 1 && /NO está en el servidor/.test(c.toasts[0]), 'aviso en rojo mostrado');
    ok(c.getP('db/_ver_ids/cotizaciones/A') > 0 && c.getP('db/_ver/cotizaciones') > 0, 'se avisó a los otros equipos (_ver_ids y _ver)');
    ok(c.fsSets.filter(e => e.tipo === 'AUDIT:NO_ESTA_EN_SERVIDOR').length === 1, 'las lecturas siguientes (1 min, 5 min) ya lo ven bien y no repiten');
  });
  await escenario('V2: relectura — fotos que faltan se completan por UNIÓN sin quitar las de otros', async c => {
    c.env.db.consignacion = [{ id: 'X', producto: 'camper', fotos: ['u1', 'u2'] }];
    c.setP('db/consignacion/X', { id: 'X', producto: 'camper', fotos: ['u1', 'ux'] });
    c.api._auditVerificarRegistro('consignacion', 'X'); await c.correrTimers();
    const f = Object.values(c.getP('db/consignacion/X/fotos'));
    ok(f.includes('u1') && f.includes('u2') && f.includes('ux') && f.length === 3, 'servidor quedó con u1,ux,u2: ' + f.join(','));
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:FOTOS_NO_QUEDARON'), 'rastro FOTOS_NO_QUEDARON');
    ok(c.toasts.some(m => /fotos/.test(m)), 'aviso en rojo');
  });
  await escenario('V3: relectura — NO resucita fotos quitadas a propósito, ni toca lo borrado/ausente', async c => {
    c.env.db.consignacion = [{ id: 'X', producto: 'camper', fotos: ['u1'] }];
    c.setP('db/consignacion/X', { id: 'X', fotos: ['u1'] });
    c.api._auditVerificarRegistro('consignacion', 'X'); await c.correrTimers();
    ok(c.fsSets.length === 0 && c.toasts.length === 0, 'todo bien: no escribe ni avisa');
    c.env.db.consignacion = [];
    c.api._auditVerificarRegistro('consignacion', 'Q'); await c.correrTimers();
    ok(!c.getP('db/consignacion/Q'), 'registro que ya no está en este equipo: no se recrea');
    c.env.db.consignacion = [{ id: 'W', fotos: ['w1'] }]; c.env.window._consigBorrar = new Set(['W']);
    c.api._auditVerificarRegistro('consignacion', 'W'); await c.correrTimers();
    ok(!c.getP('db/consignacion/W'), 'baja explícita en curso: no se recrea');
  });
  await escenario('R1: robustez — sin Firestore, sin sesión, localStorage roto: nunca lanza y el guardado sigue', async c => {
    c.env.window._rtdbPrevData = { cotizaciones: { A: J({ id: 'A' }) } };
    // reconstruir api sin firestore/session/localStorage
    const f = new Function('rtdb', 'firestore', 'localStorage', 'navigator', 'session', 'db', '_toast', 'setTimeout', 'console', 'window', codigo + '\nreturn {_rtdbWriteCotizPorRegistro,_audit};');
    const w = { _rtdbPrevData: { cotizaciones: { A: J({ id: 'A' }) } } };
    const api2 = f({ ref: p => ({ update: async () => {}, set: async () => {}, once: async () => ({ val: () => null }) }) }, undefined, { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }, { userAgent: 'x', onLine: true }, null, { cotizaciones: [] }, () => {}, () => 0, { warn() {} }, w);
    let lanzo = false; try { await api2._rtdbWriteCotizPorRegistro({ B: { id: 'B' } }); api2._audit('X', 'c', 1, 'd'); } catch (e) { lanzo = true; console.log(e); }
    ok(!lanzo, 'no lanza excepciones');
  });
  console.log('\n' + (fallos ? '❌ FALLOS: ' + fallos : '✅ TODAS LAS PRUEBAS PASARON'));
  process.exit(fallos ? 1 : 0);
})();
