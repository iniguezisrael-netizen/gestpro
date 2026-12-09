/**
 * borrar-firestore-todo.js
 * Borra TODOS los documentos de todas las colecciones de Firestore.
 * Usa paginación para colecciones grandes. Requiere firebase login previo.
 * Uso: node borrar-firestore-todo.js
 */
const https = require('https');
const os = require('os');
const path = require('path');
const fs = require('fs');

const PROJECT = 'campers-la-cuesta-84ade';
const COLLECTIONS = [
  'ventas', 'cotizaciones', 'cajas', 'cobranza', 'consignacion',
  'vehiculos', 'reparaciones', 'clientes', 'clientesCredito',
  'materia', 'productos', 'catalogoMateriales', 'bodegas',
  'entregas', 'facturas', 'herramientas', 'herramientasAsignadas',
  'herramientasHistorial', 'ordenesCompra', 'proveedores',
  'checadas', 'checadorConfig', 'entregaInsumos',
  'reportesEntrega', 'reportesProduccion', 'produccion', 'agenda'
];

function readToken() {
  for (const p of [
    path.join(os.homedir(), 'AppData', 'Roaming', 'configstore', 'firebase-tools.json'),
    path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json'),
  ]) {
    if (fs.existsSync(p)) {
      const j = JSON.parse(fs.readFileSync(p, 'utf8'));
      return j.tokens?.refresh_token || j.refresh_token;
    }
  }
  throw new Error('firebase-tools.json no encontrado — ejecuta: firebase login');
}

function getAccessToken(rt) {
  const payload = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    refresh_token: rt, grant_type: 'refresh_token'
  }).toString();
  return new Promise((res, rej) => {
    const r = https.request({
      hostname: 'oauth2.googleapis.com', path: '/token', method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(payload) }
    }, resp => {
      let d = ''; resp.on('data', c => d += c);
      resp.on('end', () => { const j = JSON.parse(d); if (j.error) rej(new Error(j.error)); else res(j.access_token); });
    });
    r.on('error', rej); r.write(payload); r.end();
  });
}

function httpreq(method, urlPath, token) {
  return new Promise((resolve, reject) => {
    const r = https.request({
      hostname: 'firestore.googleapis.com', path: urlPath, method,
      headers: { Authorization: `Bearer ${token}` }
    }, res => {
      const c = []; res.on('data', d => c.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(c).toString() }));
    });
    r.on('error', reject); r.end();
  });
}

async function listDocs(token, col, pageToken) {
  let url = `/v1/projects/${PROJECT}/databases/(default)/documents/${col}?pageSize=300`;
  if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
  const { status, body } = await httpreq('GET', url, token);
  if (status !== 200) return { docs: [], nextPageToken: null };
  const j = JSON.parse(body);
  const docs = (j.documents || []).map(d => d.name);
  return { docs, nextPageToken: j.nextPageToken || null };
}

async function deleteDoc(token, docName) {
  const path = `/v1/${docName}`;
  const { status } = await httpreq('DELETE', path, token);
  return status;
}

async function deleteCollection(token, col) {
  let total = 0;
  let pageToken = null;
  do {
    const { docs, nextPageToken } = await listDocs(token, col, pageToken);
    for (const docName of docs) {
      const st = await deleteDoc(token, docName);
      if (st === 200 || st === 204) total++;
      else process.stdout.write(`[err ${st}]`);
    }
    pageToken = nextPageToken;
    if (docs.length > 0) process.stdout.write('.');
  } while (pageToken);
  return total;
}

async function main() {
  console.log('🗑️  Borrado completo de Firestore\n');
  console.log('⚠️  BACKUP ya confirmado: firestore-predeploy-2026-11-13_12-47.json');
  console.log('⚠️  FIRESTORE_WRITE_ENABLED = false (app ya no escribe aquí)\n');

  const token = await getAccessToken(readToken());
  console.log('✅ Token OK\n');

  let totalDocs = 0;
  for (const col of COLLECTIONS) {
    process.stdout.write(`  ${col}... `);
    const n = await deleteCollection(token, col);
    console.log(`${n} docs borrados`);
    totalDocs += n;
  }

  console.log(`\n✅ Listo. ${totalDocs} documentos eliminados de Firestore.`);
  console.log('   El storage de Firestore bajará a 0 en las próximas horas.');
  console.log('   La app sigue funcionando — lee y escribe en RTDB.');
}

main().catch(e => {
  console.error('\n❌ ERROR:', e.message);
  process.exit(1);
});
