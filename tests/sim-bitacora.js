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
const nombres = ['_auditEquipo','_auditResumen','_auditUnaVez','_audit','_auditVerificarRegistro','_gcanon','_gclean','_gsinB64','_bajasDe','_marcarBaja','_baseSet','_baseBorrar','_baseSembrar','_rtdbWriteCampoGenerico','_rtdbWriteCotizPorRegistro','_rtdbWriteConsigPorCampo','round2'];
const genCols = src.match(/const _GEN_COLS = \[[^\]]*\];/)[0];
const codigo = genCols + '\n' + nombres.map(extraer).join('\n');

let fallos = 0;
function ok(c, m) { if (!c) { fallos++; console.log('  ❌', m); } else console.log('  ✅', m); }

async function escenario(nombre, fn) {
  console.log('\n' + nombre);
  // entorno limpio
  const tree = {}; const fsSets = []; const toasts = []; const pend = []; let failIf = null; const updates = [];
  const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const partes = p => p.split('/').filter(Boolean);
  const getP = p => partes(p).reduce((o, k) => (o == null ? undefined : o[k]), tree);
  const setP = (p, v) => { const a = partes(p); let o = tree; for (let i = 0; i < a.length - 1; i++) { if (typeof o[a[i]] !== 'object' || o[a[i]] === null) o[a[i]] = {}; o = o[a[i]]; } if (v === null || v === undefined) delete o[a[a.length - 1]]; else o[a[a.length - 1]] = clone(v); };
  const rtdb = { ref: p => ({ set: async v => setP(p, v), update: async o => { if (Object.values(o).some(v => v === undefined)) throw new Error('undefined en update'); if (failIf && failIf(o)) throw new Error('falla simulada'); updates.push(o); Object.keys(o).forEach(k => setP(p + '/' + k, o[k])); }, once: async () => ({ val: () => clone(getP(p)) }) }) };
  const firestore = { collection: () => ({ doc: () => ({ set: d => { fsSets.push(d); return Promise.resolve(); } }) }) };
  const ls = {}; const localStorage = { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; } };
  const env = { rtdb, firestore, localStorage, navigator: { userAgent: 'test', onLine: true }, session: { nombre: 'Israel', rol: 'admin' },
    db: { cotizaciones: [], consignacion: [] }, _toast: (m) => toasts.push(m), setTimeout: (f) => { pend.push(() => f()); return 0; }, console: { warn() {}, log() {} } };
  const g = { window: {} }; env.window = g.window;
  const f = new Function(...Object.keys(env), 'window', codigo + '\nreturn {' + nombres.join(',') + ',_GEN_COLS};');
  const api = f(...Object.values(env), env.window);
  await fn({ api, tree, fsSets, toasts, env, setP, getP, updates, setFalla: f => { failIf = f; }, correrTimers: async () => { while (pend.length) await Promise.all(pend.splice(0).map(x => x())); } });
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
    ok(c.getP('db/consignacion/Z') && c.getP('db/consignacion/Z').producto === 'nuevo', 'registro nuevo (no existe en servidor) se escribe completo');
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

  await escenario('F1: equipo con datos viejos cambia OTRO campo y NO pisa los pagos del servidor', async c => {
    const srv = { id: '1', total: 257000, estado: 'Pendiente', anticipo: 100001, saldo: 156999, pagos: [{ monto: 100000, fecha: '2026-12-10', hora: '12:15', formaPago: 'Transferencia' }, { monto: 1, fecha: '2026-12-10', hora: '12:16', formaPago: 'Transferencia' }] };
    c.setP('db/ventas/1', srv);
    const viejo = { id: '1', total: 257000, estado: 'Pendiente', anticipo: 0, saldo: 257000 };
    c.env.window._rtdbPrevData = { ventas: { '1': J(viejo) } };
    await c.api._rtdbWriteCampoGenerico('ventas', { '1': Object.assign({}, viejo, { estado: 'Reportado' }) }, c.api._bajasDe('ventas'));
    const r = c.getP('db/ventas/1');
    ok(r.estado === 'Reportado', 'el cambio propio (estado) sí se guardó');
    ok(Object.values(r.pagos).length === 2 && r.anticipo === 100001 && r.saldo === 156999, 'pagos, anticipo y saldo del servidor quedaron intactos');
    const _ud = c.updates.filter(u => Object.keys(u).some(k => k.indexOf('/') > 0 && !/^_/.test(k))); ok(_ud.length === 1 && Object.keys(_ud[0]).join() === '1/estado', 'solo se mandó 1/estado: ' + _ud.map(u => Object.keys(u).join()).join(' | '));
  });
  await escenario('F2: registro recibido por el listener recibe base y luego escribe solo lo que cambió', async c => {
    const item = { id: '5', nombre: 'Ana', tel: '123', notas: [] };
    c.setP('db/clientes/5', item);
    c.env.db.clientes = [JSON.parse(J(item))];
    c.api._baseSembrar('clientes', item);
    ok(c.env.window._rtdbPrevData && c.env.window._rtdbPrevData.clientes['5'], 'se sembró la base (memoria == servidor)');
    c.env.db.clientes[0].tel = '999';
    c.setP('db/clientes/5/nombre', 'Ana María');   // otro equipo cambió el nombre
    await c.api._rtdbWriteCampoGenerico('clientes', { '5': c.env.db.clientes[0] }, c.api._bajasDe('clientes'));
    ok(c.getP('db/clientes/5').tel === '999' && c.getP('db/clientes/5').nombre === 'Ana María', 'tel propio guardado y nombre del otro equipo respetado');
    c.env.db.clientes = [{ id: '6', nombre: 'Viejo' }]; c.setP('db/clientes/6', { id: '6', nombre: 'Nuevo en servidor' });
    c.api._baseSembrar('clientes', { id: '6', nombre: 'Nuevo en servidor' });
    ok(!c.env.window._rtdbPrevData.clientes['6'], 'si memoria != servidor NO se siembra base');
  });
  await escenario('F3: sin base — si ya existe en el servidor NO se escribe (y avisa); si es nuevo sí', async c => {
    c.setP('db/ventas/9', { id: '9', total: 10, pagos: [{ monto: 5 }] });
    c.env.window._rtdbPrevData = { ventas: {} };
    await c.api._rtdbWriteCampoGenerico('ventas', { '9': { id: '9', total: 10 }, '10': { id: '10', total: 20 } }, c.api._bajasDe('ventas'));
    ok(Object.values(c.getP('db/ventas/9').pagos).length === 1, 'el registro existente conserva sus pagos');
    ok(c.getP('db/ventas/10') && c.getP('db/ventas/10').total === 20, 'el registro nuevo se escribió completo');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:SIN_BASE_OMITIDO' && e.regId === '9'), 'rastro SIN_BASE_OMITIDO');
    ok(c.toasts.some(m => /NO se guardaron/.test(m)), 'aviso en rojo');
  });
  await escenario('F4: bajas — solo las marcadas se borran; las ausentes no; la marca se limpia', async c => {
    c.setP('db/ventas/1', { id: '1' }); c.setP('db/ventas/2', { id: '2' }); c.setP('db/ventas/3', { id: '3' });
    c.env.window._rtdbPrevData = { ventas: { '1': J({ id: '1' }), '2': J({ id: '2' }), '3': J({ id: '3' }) } };
    c.api._marcarBaja('ventas', 2);
    await c.api._rtdbWriteCampoGenerico('ventas', { '1': { id: '1' } }, c.api._bajasDe('ventas'));
    ok(!c.getP('db/ventas/2'), 'la 2 (baja explícita) se borró');
    ok(c.getP('db/ventas/3'), 'la 3 (ausente de memoria) NO se borró');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:AUSENTE_EN_MEMORIA' && e.regId === '3'), 'ausente registrada');
    ok(c.api._bajasDe('ventas').size === 0, 'la marca se limpió');
    ok(c.getP('db/_ver_ids/ventas/2') === -1, '_ver_ids = -1 para la baja');
  });
  await escenario('F5: campos undefined no rompen el guardado; vacíos equivalentes no cuentan como cambio', async c => {
    c.setP('db/reparaciones/1', { id: '1', nota: 'a' });
    c.env.window._rtdbPrevData = { reparaciones: { '1': J({ id: '1', nota: 'a' }) } };
    await c.api._rtdbWriteCampoGenerico('reparaciones', { '1': { id: '1', nota: 'b', extra: undefined, lista: [] } }, c.api._bajasDe('reparaciones'));
    ok(c.getP('db/reparaciones/1').nota === 'b', 'nota guardada pese al undefined');
    c.updates.length = 0;
    await c.api._rtdbWriteCampoGenerico('reparaciones', { '1': { id: '1', nota: 'b', otro: null, vacio: {} } }, c.api._bajasDe('reparaciones'));
    ok(c.updates.length === 0, 'null/{}/[] equivalentes a "sin valor": no se escribe nada');
  });
  await escenario('F6: si falla un registro, los demás se guardan, se avisa y la base del fallido no avanza', async c => {
    c.setP('db/vehiculos/1', { id: '1', n: 'a' }); c.setP('db/vehiculos/2', { id: '2', n: 'a' });
    c.env.window._rtdbPrevData = { vehiculos: { '1': J({ id: '1', n: 'a' }), '2': J({ id: '2', n: 'a' }) } };
    c.setFalla(o => Object.keys(o).some(k => k.startsWith('2/')));
    await c.api._rtdbWriteCampoGenerico('vehiculos', { '1': { id: '1', n: 'b' }, '2': { id: '2', n: 'b' } }, c.api._bajasDe('vehiculos'));
    ok(c.getP('db/vehiculos/1').n === 'b', 'el registro bueno sí se guardó');
    ok(c.getP('db/vehiculos/2').n === 'a', 'el fallido no cambió en el servidor');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:ESCRITURA_FALLIDA' && e.regId === '2'), 'rastro ESCRITURA_FALLIDA');
    ok(c.toasts.some(m => /No se pudo guardar/.test(m)), 'aviso en rojo');
    ok(JSON.parse(c.env.window._rtdbPrevData.vehiculos['2']).n === 'a', 'la base del fallido no avanzó (se reintenta en el próximo guardado)');
    ok(JSON.parse(c.env.window._rtdbPrevData.vehiculos['1']).n === 'b', 'la base del bueno sí avanzó');
  });
  await escenario('F7: pagos — la relectura completa por unión y recalcula anticipo/saldo', async c => {
    const p1 = { monto: 100000, fecha: '2026-12-10', hora: '12:15', formaPago: 'Transferencia' }, p2 = { monto: 1, fecha: '2026-12-10', hora: '12:16', formaPago: 'Transferencia' };
    c.env.db.ventas = [{ id: '1', folioPedido: '2858', total: 257000, pagos: [p1, p2], anticipo: 100001, saldo: 156999 }];
    c.setP('db/ventas/1', { id: '1', total: 257000, pagos: [p1], anticipo: 100000, saldo: 157000 });
    c.api._auditVerificarRegistro('ventas', '1'); await c.correrTimers();
    const r = c.getP('db/ventas/1');
    ok(Object.values(r.pagos).length === 2 && r.anticipo === 100001 && r.saldo === 156999, 'pagos completados (2), anticipo 100001, saldo 156999');
    ok(c.fsSets.some(e => e.tipo === 'AUDIT:PAGOS_NO_QUEDARON'), 'rastro PAGOS_NO_QUEDARON');
    ok(c.fsSets.filter(e => e.tipo === 'AUDIT:PAGOS_NO_QUEDARON').length === 1, 'no se repite');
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
