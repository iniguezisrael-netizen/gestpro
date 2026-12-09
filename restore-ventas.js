/**
 * restore-ventas.js
 * Restaura colección ventas desde gestpro-latest.json a Firestore
 * Uso: node restore-ventas.js
 */
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PROJECT = 'campers-la-cuesta-84ade';
const BACKUP_FILE = path.join(os.homedir(), 'Documents', 'respaldo app sistemas La Cuesta', 'gestpro-latest.json');

function readToken() {
  for (const p of [
    path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json'),
    path.join(os.homedir(), 'AppData', 'Roaming', 'configstore', 'firebase-tools.json'),
  ]) {
    if (fs.existsSync(p)) {
      const j = JSON.parse(fs.readFileSync(p, 'utf8'));
      return j.tokens?.refresh_token || j.refresh_token;
    }
  }
  throw new Error('firebase-tools.json no encontrado — ejecuta: firebase login');
}

async function getAccessToken() {
  const rt = readToken();
  const payload = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    refresh_token: rt, grant_type: 'refresh_token'
  }).toString();
  return new Promise((res, rej) => {
    const r = https.request({ hostname: 'oauth2.googleapis.com', path: '/token', method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(payload) }
    }, re => { const c = []; re.on('data', d => c.push(d)); re.on('end', () => res(JSON.parse(Buffer.concat(c).toString()))); });
    r.on('error', rej); r.write(payload); r.end();
  });
}

function jsToFsVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return { integerValue: String(v) };
    return { doubleValue: v };
  }
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(jsToFsVal) } };
  if (typeof v === 'object') {
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, val]) => [k, jsToFsVal(val)])) } };
  }
  return { nullValue: null };
}

function objToFsDoc(obj) {
  return { fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, jsToFsVal(v)])) };
}

function httpreq(method, urlPath, token, body) {
  return new Promise((resolve, reject) => {
    const bodyBuf = body ? Buffer.from(JSON.stringify(body)) : null;
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    if (bodyBuf) headers['Content-Length'] = bodyBuf.length;
    const r = https.request({
      hostname: 'firestore.googleapis.com', path: urlPath, method, headers
    }, res => {
      const c = [];
      res.on('data', d => c.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(c).toString() }));
    });
    r.on('error', reject);
    if (bodyBuf) r.write(bodyBuf);
    r.end();
  });
}

async function main() {
  console.log('📂 Leyendo backup:', BACKUP_FILE);
  if (!fs.existsSync(BACKUP_FILE)) {
    throw new Error('Archivo no encontrado: ' + BACKUP_FILE);
  }
  const data = JSON.parse(fs.readFileSync(BACKUP_FILE, 'utf8'));
  const ventas = data.ventas || [];
  console.log(`📋 Ventas en backup: ${ventas.length}`);

  console.log('🔑 Obteniendo token de Firebase...');
  const tokRes = await getAccessToken();
  if (!tokRes.access_token) throw new Error('No se pudo obtener token: ' + JSON.stringify(tokRes));
  const token = tokRes.access_token;
  console.log('✅ Token OK\n');

  let ok = 0, errors = 0;
  for (const venta of ventas) {
    const id = String(venta.id);
    if (!id || id === 'undefined' || id === 'null') {
      console.warn('⚠️  Venta sin ID, saltando:', venta.folioPedido);
      continue;
    }
    const docPath = `/v1/projects/${PROJECT}/databases/(default)/documents/ventas/${id}`;
    const fsDoc = objToFsDoc(venta);
    try {
      const res = await httpreq('PATCH', docPath, token, fsDoc);
      if (res.status === 200) {
        ok++;
        if (ok % 20 === 0) console.log(`  ...${ok}/${ventas.length} restaurados`);
      } else {
        console.error(`  ❌ Error en id=${id}: HTTP ${res.status} — ${res.body.slice(0,100)}`);
        errors++;
      }
    } catch(e) {
      console.error(`  ❌ Exception en id=${id}:`, e.message);
      errors++;
    }
  }

  console.log(`\n✅ Restaurados: ${ok} / ${ventas.length}`);
  if (errors) console.log(`❌ Errores: ${errors}`);
  console.log('\n⚠️  NOTA: Este backup es del 16 oct. Ventas posteriores NO están recuperadas.');
}

main().catch(e => { console.error('Error fatal:', e.message); process.exit(1); });
