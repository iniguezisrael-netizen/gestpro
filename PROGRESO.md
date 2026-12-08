# GestPro — Estado del Proyecto
# Actualizado: 2026-12-08

---

## Estado actual

- **SW Cache**: campers-v317 (commit 74b3f3d)
- **Último commit**: bbaaf0e — fix: preservar recFecha local cuando Firestore devuelve campo vacío
- **Fix race condition abono**: desplegado (commit 66d1847) — guard RTDB 10s + write targetizado en registrarAbonoCobranza
- **Recuperación $2,000 Juan Pablo Iñiguez NV-092**: completada vía consola (cobranza + venta actualizadas en RTDB)

---

## Fixes aplicados ✅

### Fix — Race condition en registrarAbonoCobranza (2026-12-08, commit 66d1847)
**Problema**: Guard de 2s en saveDb expiraba antes de que _rtdbWriteCollection terminara para cobranza (colección grande). El listener RTDB pisaba el dato nuevo con el dato viejo.
**Solución**: Guard extendido a 10s + write targetizado al doc específico antes de saveDb.
**Archivo**: public/index.html ~línea 16889

### Fix 1 — Dual-write RTDB en cajas (2026-11-07)
Write targetizado al doc específico: `rtdb.ref('db/cajas/' + caja.id).set(caja)` (línea ~12570).

### Fix 2 — _verificarCajasAbiertas() (2026-11-07/08)
Background: compara movimientos de cajas abiertas RTDB vs Firestore. Si Firestore tiene más → sincroniza RTDB. (línea ~1675)

### Fix 3 — Skip Firestore reads para static cols (2026-11-10, commit b2dbc4e)
Si db[colName] ya tiene datos (RTDB fast-load) → no tocar Firestore. Redujo lecturas de ~38k/día.

### Fix serverSnapshot bug (commit 74b3f3d + a4af266)
_serverSnapshot se actualizaba ANTES del write → fsWriteCollection saltaba el batch. Fix: mover actualización a DESPUÉS del write exitoso.

---

## Pendientes ⏳

### PENDIENTE — _EMPRESA datos sensibles en HTML público
RFC y datos bancarios hardcodeados en HTML público (~línea 1054). Mover a colección _config en Firestore.
Riesgo: bajo (no son credenciales de acceso).

### PENDIENTE — Verificar NV 195
Confirmar que muestra precio correcto.

### PENDIENTE — Pruebas automáticas (etapa 3, pendiente autorización)
Script tools/check-integrity.js para verificar consistencia de datos RTDB.

### PENDIENTE — Rama staging (etapa 4, pendiente autorización)
Rama dev + Firebase Hosting channel para preview antes de deploy a producción.

---

## Reglas vigentes
Ver CLAUDE.md sección "Protocolo obligatorio antes de cada modificación de código".
