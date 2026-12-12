// GestPro — FOTO del servidor (RTDB). SOLO LECTURA, no escribe nada.
// Uso: abrir la app como administrador, F12 -> Consola, pegar este archivo completo.
// Opcional antes de pegar:  window._SNAP_ETIQUETA='pre-stock-v3'
// Descarga: gestpro-SNAP-<etiqueta>-<fecha>.json  (mismo formato que los respaldos gestpro-backup-*.json)
(async function () {
  const _et = String(window._SNAP_ETIQUETA || 'snap').replace(/[^a-zA-Z0-9_-]/g, '');
  const _s = await rtdb.ref('db').once('value');
  const _raw = _s.val() || {};
  const _out = {};
  let _n = 0;
  Object.keys(_raw).forEach(function (_k) {
    if (_k.charAt(0) === '_') return;            // _ver, _ver_ids: control interno
    const _c = _raw[_k];
    _out[_k] = Array.isArray(_c)
      ? _c.filter(function (x) { return x != null; })
      : (_c && typeof _c === 'object' ? Object.keys(_c).map(function (i) { return _c[i]; }) : []);
    _n += _out[_k].length;
  });
  _out._exportadoEn = new Date().toISOString();
  _out._origen = 'rtdb-servidor';
  const _blob = new Blob([JSON.stringify(_out)], { type: 'application/json' });
  const _a = document.createElement('a');
  const _f = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
  _a.href = URL.createObjectURL(_blob);
  _a.download = 'gestpro-SNAP-' + _et + '-' + _f + '.json';
  document.body.appendChild(_a); _a.click(); _a.remove();
  console.log('Foto guardada: ' + _a.download + ' (' + _n + ' registros en ' + (Object.keys(_out).length - 2) + ' colecciones)');
})();
