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

---

## Sesion 14-15 dic 2026 — perdidas de datos y protocolo (LEER AL INICIO)

### Aplicado y desplegado
- aa31e27, d7fc2a8 (agenda): calendario vuelve a usar _getSegRec; recordatorios nuevos y de "Todo el dia" visibles. Causa: el commit 744c1eb quito sin querer el arreglo 358fad4.
- d8bbdeb (cotizaciones): escritura RTDB por registro (_rtdbWriteCotizPorRegistro); nunca borra por ausencia; borrado solo explicito (window._czBorrar en delCotiz / eliminarCotizSeleccionadas / eliminarCotizTodas).
- 68969ba (consignacion): escritura RTDB por campo (_rtdbWriteConsigPorCampo); borrado solo explicito (window._consigBorrar en delConsig).
- NO TOCAR ni revertir esos tres sin analisis: son los que protegen contra la perdida de datos.

### Causa comun COMPROBADA en codigo
Guardado viejo = rtdb.ref('db/<col>').set(coleccion completa desde la memoria de ESE equipo) + borrado por ausencia (_ver_ids = -1) + childRemovedHandler sin guarda. Un equipo con memoria vieja puede revertir o borrar datos de otros.

### Sigue ABIERTO
- Agenda personal (recordatoriosPersonales), ventas, clientes y demas colecciones siguen con el guardado viejo.
- Cotizaciones: si dos equipos editan la MISMA cotizacion, gana el ultimo. Consignacion se protege por campo.
- Modo dev (gp_dev_no_sync, commits 9f9c069, c2461b9, 6ee691c): solo apaga listeners; sigue ESCRIBIENDO en produccion con memoria vieja; el toggle sale para cualquier usuario. Pendiente decision de Israel.

### Causas NO demostradas (no afirmar nada sin bitacora)
- Quien quito la cotizacion de Roman (#187, id 54037375): restaurada desde Firestore. Oscar paso de #187 a #188 (confirmar que se ejecuto; no deben existir folios repetidos).
- Fotos del camper id 46995764 (folio ter1162195950): desaparecieron varias veces; ningun respaldo del 4 al 14 dic las tiene hasta las 17:55 del 14.
- Recordatorio de Mauricio (cotizacion 14497223): se revirtio a version vieja entre 10-dic 09:00 y 11:00.
- Si algo desaparece otra vez: NO restaurar de inmediato; avisar primero para revisar rastro.
- _chSnaps (cargador incremental): verificado, NO se perdio; 744c1eb lo movio a respaldo (fallback).

### Protocolo (puntos 1 y 2 APLICADOS el 15-dic, commit del verificador; 3-5 siguen pendientes)
1. [APLICADO] Pre-commit: verificar-index.py lista las lineas BORRADAS del cambio; bloquea si son >40 salvo GP_OK_BORRADO=1; prueba: python3 verificar-index.py --rango <commit>^ <commit>. Mostrar lineas BORRADAS del diff y justificar cada una. (744c1eb borro 9 sin que nadie lo notara.)
2. [APLICADO] Agregados a PATRONES_FIXES de verificar-index.py (ahora 11 patrones): _getSegRec, _rtdbWriteCotizPorRegistro, _rtdbWriteConsigPorCampo. (Hoy hay 0 de agenda/cotizaciones/consignacion.)
3. Etiqueta git restore/AAAA-MM-DD-pre-xxx ANTES de cada cambio (no se hizo el 14-dic; solo .bak). Un cambio por despliegue; commits NO mezclados.
4. Bitacora: logActividad existe pero NO tiene llamadas; conectarla a bajas de cotizaciones y cambios de fotos de consignacion; releer fotos tras Guardar y avisar en rojo si faltan.
5. Proyecto Firebase de pruebas con copia de respaldos (no existe; un canal preview usa la MISMA base de produccion).
- Mientras tanto: sin funciones nuevas; solo lo que Israel pida.

### Reglas de Israel (vigentes)
Nunca suponer: analizar y confirmar; decir exactamente que cambia antes de aplicar; respuestas breves y honestas; no repetirle pruebas en varias computadoras.

### Respaldos de esta sesion
index.html.bak_20261214, _b, _c, _d; tag restore/2026-12-12-pre-sombra. Recordatorio: mie 16-dic 12:00 leer _rtdbSombraResumen() en las 3 computadoras (solo mide colecciones con guardado viejo).
