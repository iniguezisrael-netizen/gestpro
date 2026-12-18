# GestPro — Estado del Proyecto
# Actualizado: 2026-12-15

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

### 15-dic (tarde) — Bitacora y relectura APLICADAS (commit 697f5db; requiere deploy)
- _audit(...) guarda en Firestore coleccion 'bitacora' (solo admin lee) con tipo 'AUDIT:*': BAJA, AUSENTE_EN_MEMORIA (registro que el servidor tiene y este equipo ya no), FOTOS_BAJAN/FOTOS_SUBEN, SIN_BASE, FOTOS_BASE64_DESCARTADAS, REMOVIDO_EN_SERVIDOR, NO_ESTA_EN_SERVIDOR, FOTOS_NO_QUEDARON. Cada aviso lleva usuario, rol, equipo (gp_equipo_id), navegador y hora. Solo cubre cotizaciones y consignacion.
- _auditVerificarRegistro: tras guardar consignacion/cotizacion relee el servidor a los 6 s, 1 min y 5 min; si falta el registro o las fotos avisa en rojo y lo reescribe (fotos por UNION). logActividad NUNCA funciono (usa window.session y window._firestoreDb, que no existen): no usarla.
- Leer la bitacora (consola, como admin): firestore.collection('bitacora').orderBy('ts','desc').limit(60).get().then(s=>console.table(s.docs.map(d=>d.data()).filter(x=>String(x.tipo).startsWith('AUDIT')).map(x=>({fecha:x.fechaISO,tipo:x.tipo,col:x.col,reg:x.regId,usuario:x.usuario,equipo:x.equipo,detalle:x.detalle}))))
- Pruebas con el codigo real: node tests/sim-bitacora.js (8 escenarios, todos pasan). verificar-index.py: 15 patrones.

### 15-dic — Perdida de depositos del pedido 2858 (venta id 54036575, Abigail Noguez)
- COMPROBADO (respaldos del navegador, hora UTC): 18:14 existe (creada por Auxiliar, total 250000, sin pagos); 18:44 tiene 2 pagos por transferencia 12:15 local (100000 y 1, recibidoPor Administrador), anticipo 100001, total 257000 con IVA incluido; 18:53 vuelve a ser IDENTICA a la version de creacion (solo fotos [] -> null); respaldo del servidor de las 13:00 local ya sin pagos. En ese intervalo la venta 46992867 se marco Reportado por Secretaria.
- NO COMPROBADO: que equipo la pisó (coincidencia de horario con Secretaria). Candidatos en codigo: (1) ventas sigue con guardado viejo (set de toda la coleccion desde memoria del equipo); (2) equipo en modo dev gp_dev_no_sync: startRealtimeSync hace return y no recibe cambios; (3) childChangedHandler descarta cambios ajenos mientras dura la ventana de escritura propia (_ownWriteUntil) y no los reaplica.
- Restauracion: comando de consola con guarda (solo si el servidor no tiene pagos) que escribe pagos/anticipo/saldo y sube _ver_ids y _ver.
- PENDIENTE (mismo patron): proteger VENTAS por registro/campo y cubrirlas con la bitacora; pedir a Israel confirmacion antes.


## Fase A - escritura por campo (15 dic 2026) - APLICADO, pendiente de verificar en pantalla
- Tag de respaldo: restore/2026-12-15-pre-faseA (backup public/index.html.bak_20261215_faseA).
- Nuevo escritor `_rtdbWriteCampoGenerico(col, dataObj, bajasSet)` para: cotizaciones, consignacion, ventas, clientes, cobranza, reparaciones, produccion, vehiculos, agenda, recordatoriosPersonales. `_rtdbWriteCotizPorRegistro` y `_rtdbWriteConsigPorCampo` ahora delegan en el.
- Solo manda los CAMPOS que cambiaron respecto a la ultima version vista del servidor (base `_rtdbPrevData`). Nunca borra por ausencia: solo ids marcados con `_marcarBaja(col,id)` (ventas x4, clientes, cobranza x3, reparaciones, vehiculos, produccion, y `fsDeleteFromCollection`).
- La base se actualiza desde los listeners (`child_changed`/`child_added` aplicados, `child_removed`, `_rtdbDeleteFromCollection`) y se siembra en `child_added` si memoria == servidor (`_baseSembrar`).
- Registro sin base: si NO existe en el servidor se escribe completo (nuevo); si existe NO se escribe, queda `SIN_BASE_OMITIDO` en bitacora y toast rojo (recargar con Ctrl+Shift+R y repetir).
- Si un update falla se reintenta por registro; el fallido deja `ESCRITURA_FALLIDA`, toast rojo y su base no avanza.
- Auditoria nueva: PAGOS_BAJAN, LISTA_ENCOGE, FOTOS_BAJAN/SUBEN (todas las cols), SIN_BASE_OMITIDO, ESCRITURA_FALLIDA, PAGOS_NO_QUEDARON (relectura de ventas tras registrarPago: completa pagos por union y recalcula anticipo/saldo).
- Arreglado: `eliminarCliente` llamaba `guardarDB()` (no existe) -> ahora `saveDb('clientes')` con baja explicita.
- NO cubiertas (siguen con escritura de coleccion completa): cajas, materia, productos, bodegas, catalogoMateriales, herramientas*, entregas, ordenesCompra, proveedores, checadas, entregaInsumos, reportes*, catConsig.
- Limite conocido: un campo-lista (pagos, items, movimientos) que dos equipos cambian a la vez sigue siendo "el ultimo gana" -> Fase B.
- Pruebas: `node tests/sim-bitacora.js` (codigo real; F1-F7 nuevas) todas OK. NO probado en pantalla real.


## 15-dic (noche) - Facturas, Cobranza y metodo de trabajo (todo DESPLEGADO)
- Producción y main = commit e01029a (incluye Fase A 700c218). Desplegado desde la carpeta `_deploy_aislado_4`, armada con `git archive e01029a public` (identica al commit).
- 239fc2f: Facturas, busqueda global (sin mes) por concepto ignora acentos (`_htmlTablaFacturasMeta`, `_tc`/`_hc` con `_normSearch`). SW v385.
- 0655906: Facturas, primera barra (cliente/RFC/folio) ignora acentos en `_htmlTablaFacturasMeta` y en `_filtrarLista`. SW v386. Causa: el arreglo del 14-dic solo cubria `_filtrarLista` (con mes); sin mes se usa `_htmlTablaFacturasMeta`, que seguia con toLowerCase.
- 9f487ab: Cobranza > Creditos, al dar Editar/Guardar/✕ la lista ya no vuelve arriba. Nuevo `_cobRenderConScroll()` (guarda y restaura scrollTop de `#tbl-cob-cred`); lo usan `_cobToggleEditar` y `_cobGuardarCredito`. SW v387. Causa: `renderCobranza()` reconstruye el DOM.
- e01029a: Cobranza > Creditos, buscador "Buscar cliente...": `_cobCredBuscar` (espera 250 ms, repinta con scroll y devuelve el foco; campo con id `cob-cred-busqueda`) y filtro con `_normSearch` (acentos). SW v388.
- Ninguno de estos cambios escribe datos; solo cambian comparacion/visualizacion.
- Respaldos: public/index.html.bak_20261215, bak_20261215b, bak_20261215c, bak_20261215d.

### Metodo de commit y deploy usado hoy (por que)
- Dos conversaciones editaban index.html a la vez; el archivo cambiaba bajo los pies. REGLA: UNA SOLA conversacion hace cambios de codigo, commits y deploys de GestPro. La otra solo consulta.
- `git commit` desde el VM se cuelga en esta carpeta (miles de archivos). Se usa indice temporal: `GIT_INDEX_FILE=<tmp>`, `git read-tree HEAD`, cambiar solo los blobs necesarios (`hash-object -w` + `update-index --cacheinfo`), correr `python3 verificar-index.py` con ese indice, `git write-tree`, `git commit-tree -p HEAD`, `git update-ref refs/heads/main <nuevo> <viejo>`.
- Deploy aislado: carpeta nueva `_deploy_aislado_N` con `git archive <commit> public` + `.firebaserc` + firebase.json (solo hosting). Siempre a partir del commit que incluya TODO lo ya publicado (si no, se quitan cambios de produccion). Desde el VM no se puede borrar ni sobrescribir: cada deploy usa carpeta nueva; Israel borra las viejas (`_deploy_aislado*`).
- `git push` NO funciona desde el VM (403): lo corre Israel en PowerShell. Comandos: `cd ...\_deploy_aislado_N; firebase deploy --only hosting; cd ..\firebase-deploy; git push`.
- Candados sueltos de git renombrados como `.git/stale-*` (se pueden borrar).
- Antes de cualquier deploy: confirmar que el commit contiene Fase A y los arreglos anteriores (grep de marcadores) y que la carpeta es identica al commit.

### Pendiente
- Recordatorio programado: jueves 18-dic 12:00 (revisar bitacora de la Fase A, decidir Fase B/C, ancho de banda RTDB, gp_dev_no_sync).
- Proteger VENTAS por campo ya esta en Fase A; falta verificarlo en pantalla real. Fase B (listas pagos/items) y C sin decidir.
- Israel debe probar Cobranza > Creditos (scroll al editar y buscador con acentos) y comunicar el resultado.

### 15-dic (noche) - Revocar credito no se guardaba (commit 0447fac, DESPLEGADO, SW v389)
- Sintoma: los clientes revocados en Credito y cobranza > Creditos volvian a aparecer al recargar (3 o 4 de ayer y "jesus guerra" hoy).
- Causa: `revocarCreditoClienteUI` (L17381) solo hacia `saveDb('cobranza')`; la lista `db.clientesCredito` se cambiaba en memoria pero no se guardaba en local, Firestore ni RTDB. Presente desde el primer commit del repo; no tiene relacion con la Fase A.
- Arreglo: usa el mismo guardado que Autorizar: `save('gp_clientesCredito', ...)` + `fsWriteCollection('clientesCredito', ...)` (escribe RTDB, sube `_ver` y escribe Firestore). Cubre tambien el boton "Revocar credito" del modal de la venta (misma funcion).
- Comprobado en codigo: solo Autorizar y Revocar escriben esa lista; `saveDb()` sin argumentos no se usa en ningun lado; respaldos y exportaciones solo la leen.
- Limite conocido: un equipo con la lista vieja en memoria que autorice un credito sube su lista vieja (como Autorizar siempre). Recargar con Ctrl+Shift+R los equipos abiertos tras cada deploy.
- Pendiente: Israel revoca a "jesus guerra" a mano y confirma que no vuelve tras recargar. Los otros 3 o 4 de ayer no se identificaron (la revocacion nunca se guardo, no hay rastro); se revocan cuando se vean.
- Respaldo del index antes de este cambio: public/index.html.bak_20261215f.

### 15-dic (tarde-noche) - Pestanas desactualizadas tras pausa (commit 6adf888, DESPLEGADO, SW v390)
- Sintoma: cobro de $32,600 de la secretaria (caja 1276614, 12:09) no aparecia en la pantalla del admin.
- Comprobado en el servidor (script verificar-pago-casillas.js, solo lectura): el cobro SI estaba en RTDB. En Firestore no hay cajas abiertas. Caja con saldo guardado -79716 y 142 movimientos (campo `saldo` no coincide con lo que se ve; sin investigar).
- Comprobado en la pestana del admin (consola): conectada, listener de cajas activo, sin guardas ni tumbas; copia local 141 movimientos vs servidor 142.
- Causa en el codigo: tras pausa (inactividad 30 min / pestana oculta >5 min) la app suelta y recrea los listeners. `childAddedHandler` ignoraba los registros que ya existian en memoria (dentro de los 600 ms solo tocaba `_serverSnapshot`; despues, "ya existe" -> return). Lo cambiado mientras estaba pausada no se aplicaba nunca. Ademas a los 650 ms `_serverSnapshot` se reinicia desde `db` (borra la evidencia).
- Arreglo: al inicio de `childAddedHandler`, si el registro existe en memoria y su version en el servidor difiere de la ultima conocida (version base de la Fase A, o `_serverSnapshot` en colecciones no genericas), se aplica con `childChangedHandler` (mismo merge, respeta guarda de escritura propia y tumbas; no sube ni borra). Prueba: `node tests/sim-resync.js` (8 casos, todos OK).
- Relacion con perdidas anteriores: es una causa comprobada de equipos con memoria vieja (que luego pueden pisar datos con guardado viejo); NO se probo que explique cada perdida concreta. Revisar bitacora (AUDIT:*) y `_rtdbSombraResumen()`.
- Aviso "N registro(s) de cobranza NO se guardaron: datos desactualizados" = proteccion de la Fase A (SIN_BASE_OMITIDO), no hay perdida; recargar con Ctrl+Shift+R y repetir.
- Pendiente: confirmar en uso real (pestana admin oculta >5 min, secretaria registra movimiento, al volver debe aparecer sin recargar). `test_write` (venta de prueba de nov) reaparecio tras borrarse: sin investigar la causa. `saldo` guardado de la caja vs mostrado: sin investigar. Firestore sin cajas abiertas: sin investigar.
- Respaldos: public/index.html.bak_20261215g, public/sw.js.bak_20261215g.

## 15-dic (noche) - Candado de credito en Cobranza por empresa (SW v391)
- Sintoma: Guillermo Navarro / Avicola La Joya tenia credito permanente (lista clientesCredito = 'avícola la joya') pero Cobranza no mostraba el candado.
- Causa (verificada en codigo y en consola): al otorgar credito se guarda el nombre de la EMPRESA (_vtNombreCredito); Cobranza buscaba el candado con c.cliente (la persona).
- Cambio: funcion nueva _cobNombreCredito(c) (empresa del pedido o del cliente; excluye 'No aplica', 'Particular', 'Publico en general' igual que Ventas; si no hay empresa usa el cliente). Se usa en el candado de la tabla, el detalle y los botones Autorizar/Revocar de Cobranza. La busqueda por empresa ya existia y no se toco.
- No se toco: otorgar credito, lista clientesCredito, autorizacion remota, Directorio, Ventas.
- Efecto: Rafa (Botanas Los Coyotes) y Jose Torres (chaparral tepa) pierden el candado hasta agregar su empresa a clientesCredito (linea de consola con las funciones de la app). Guillermo ya lo tiene.
- Hallazgo: el boton 'Autorizar credito permanente' del detalle solo sale si la cobranza no tiene plazo (!c.credito); por eso no sirve para Rafa/Jose.
- Pendiente: caso 'Particular' (revisar con Israel); confirmar candados tras deploy y Ctrl+Shift+R.

## 15-dic (noche) - Credito permanente exige empresa + panel de solicitudes muestra tipo (SW v392)
- Regla (pedida por Israel): credito PERMANENTE solo si el pedido tiene empresa valida (no vacia, ni 'No aplica', 'Particular', 'Publico en general'). Credito por UNICA OCASION no la necesita (no agrega a nadie a clientesCredito).
- Si falta: ventana 'Falta el nombre de la empresa' (_avisoEmpresaCredito). Se revisa ANTES de pedir autorizacion (Autorizar en fisico, Por notificacion) y como red de seguridad en _aplicarCredito; tambien en el boton 'Autorizar credito permanente' de Cobranza.
- Los clientes que YA estan en clientesCredito (ej. 'rafa', 'jaime') no se tocan: la regla solo frena altas nuevas.
- Panel de solicitudes del admin: ahora muestra 'Credito PERMANENTE - se guardara como X' o 'Credito por unica ocasion'. El contexto de la solicitud trae unicaOcasion (las solicitudes viejas sin ese dato no muestran la linea).
- Datos: Israel agrego 'botanas los coyotes' y 'chaparral tepa' a clientesCredito (lista de 58 entradas, mezclada con la del servidor). Guillermo ya estaba ('avícola la joya').
- Decision: NO se quito el respaldo del Directorio en _cobEmpresaCredito (podria ocultar candados que hoy se ven); la regla nueva evita el desajuste en altas nuevas.
- Pendiente: 'jesus guerra' sigue en la lista (Israel iba a revocarlo); recargar todos los equipos con Ctrl+Shift+R (el filtro corre en el equipo de quien pide el credito).

## 15-dic (noche) - Rechazar solicitud de autorizacion ya no pide contrasena (SW v393)
- _responderAutorizacion (panel) y _responderDesdeModal (aviso en el pedido): solo APROBAR pide la contrasena admin; RECHAZAR no. Rechazar sigue registrando respondidoPor/respondidoEn.
- No se toco: aprobar, crear solicitudes, regla de credito permanente (v392).
- Pendiente: recargar equipos con Ctrl+Shift+R; 'jesus guerra' sigue en clientesCredito.

## 15-dic (noche) - Aviso falso de 'recordatoriosPersonales NO se guardaron' (SW v394)
- Sintoma: al posponer un recordatorio del popup salia '21 registro(s) de recordatoriosPersonales NO se guardaron'. El cambio SI quedo (el boton hace ademas un update directo a Firestore).
- Causa (verificada en codigo): recordatoriosPersonales estaba en _GEN_COLS (Fase A, escritura por campo con version base) pero es coleccion ESTATICA (FS_STATIC_COLS): una sola lectura de Firestore, sin listener RTDB y fuera de FS_COL_KEYS, asi que nunca se siembra su base. Cada guardado la marcaba como 'sin base' y omitia el registro en RTDB.
- Cambio: se quita 'recordatoriosPersonales' de _GEN_COLS (1 linea). Vuelve a guardarse como antes de la Fase A. Nada mas.
- Por verificar (NO tocado): 'vehiculos' tambien es estatica y esta en _GEN_COLS; su base solo se siembra al descargar datos nuevos. Podria dar un aviso parecido. Revisar el miercoles junto con la bitacora.
- Pendiente: Ctrl+Shift+R en los equipos para tomar v394.

## 16-dic - Modo dev (gp_dev_no_sync) solo para administrador (SW v395)
- Objetivo (Israel): entrar cada ~5 min a revisar implementaciones sin que RTDB cobre la descarga de listeners; sin afectar el funcionamiento normal de los demas usuarios.
- Cambio: funcion _devNoSyncActivo() = marca gp_dev_no_sync==='1' Y session.rol==='admin'. La usan startRealtimeSync, _ensureLazyCollections y la insignia. Al iniciar sesion un usuario no-admin, la marca se borra del navegador.
- Efecto: para admin con la marca, no se conectan listeners (arranque ni reanudacion tras pausa >5 min). Para cualquier otro rol, el modo no tiene efecto.
- Lo que el modo NO quita (verificado en codigo): loadFromFirebase sigue descargando lo que cambio desde la ultima visita (por _ver_ids; coleccion completa en el fallback; todo si no hay version local). Tampoco bloquea escrituras: lo que se guarde en modo dev va a produccion. Uso: solo mirar.
- La casilla sigue en el login (el rol no se conoce antes de autenticar); sin efecto para no-admin.
- No medido: cuanto ahorra realmente. Comparar en consola Firebase > Realtime Database > Uso (descargas/dia) con y sin modo dev.
- Propuesta pendiente de decision: modo dev de SOLO LECTURA (bloquear escrituras). Hay escrituras directas a Firestore/RTDB fuera de saveDb; requiere analizar el punto de entrada.

## 2026-12-17 (v396)
- Modo dev: la casilla "Sin sync RTDB" ya solo aparece en el login cuando el usuario escrito es `admin` (ADMIN_USERNAME). Antes salia con cualquier usuario (ej. secretaria). Solo interfaz: la proteccion real sigue en v395 (_devNoSyncActivo exige rol admin y se borra la marca al entrar con otro rol).
- Pendiente: si existe otra cuenta con rol admin y usuario distinto de `admin`, no vera la casilla. Modo dev de solo lectura sigue como propuesta.

## 2026-12-17 (v397)
- Cobranza > Creditos: la lista de clientes con credito ahora es en tarjetas (encargado, telefono, correo, plazo). Funcion nueva `_cobCredInfo(nombre)`.
- Tarjeta en ROJO = el cliente no tiene ficha en el Directorio (nombre o empresa igual al nombre del credito) ni pedido activo en Cobranza: ahi no hay donde guardar encargado/telefono/correo. Se calcula al dibujar (no se guarda). Al 17-dic eran 12 de 53.
- `_cobGuardarCredito`: ya busca el pedido activo por nombre de empresa o persona; si no hay ficha ni pedido NO guarda y avisa "No se guardo" (antes mostraba "Datos de credito actualizados" sin guardar nada).
- Encargado en blanco: L6802 y L9449 ya no ponen el nombre de quien registro (`vt.creditoEncargado || ''`). En la lista de creditos no se muestra el encargado que coincide con el usuario que registro el pedido (cobranza.usuario / venta.usuario) salvo que sea el capturado en la venta.
- No se tocaron los registros ya guardados; la pantalla principal de Cobranza (L4361) puede seguir mostrando encargados viejos por defecto.
- Pendiente: el plazo/dias del modal de otorgar credito no se guarda en `_aplicarCredito` (se leen y no se usan); el plazo por defecto se busca por persona (L6795). Sin cambios.

## 2026-12-17 (v398)
- Tarjeta de credito (Cobranza > Creditos), solo ADMIN: puede cambiar el nombre de la empresa (llave del credito) y el plazo en dias. Secretaria/auxiliar solo encargado, telefono y correo.
- Renombrar (`_cobRenombrarCredito`): cambia la llave en `clientesCredito` (y la escribe a Firestore) y la ficha del Directorio (empresa; si la ficha la creo la tarjeta, `fichaCredito:true`, cambia su nombre). Si hay pedidos con saldo pendiente o registros de Cobranza sin pedido con el nombre viejo, pregunta "¿desea mover tambien este nombre en esos pedidos?": Si = ctEmpresa del pedido / cliente del registro manual; No = solo el credito (esos pedidos dejan de contar como credito, se avisa). Bloquea nombre repetido o invalido (vacio/No aplica/Particular/Publico en general). No toca pedidos pagados, cancelados ni archivados.
- Plazo: solo admin y solo si hay pedido activo en Cobranza; se guarda como "N dias" en ese registro; la fecha limite se recalcula sola (`_fechaLimiteCobranza` = fecha del registro + dias). Los recordatorios de cobro (recFecha) no se mueven.
- Tarjeta roja (sin ficha ni pedido activo): admin -> al Guardar pregunta si crea ficha minima (nombre = nombre del credito, sin celular/correo normales para no fusionarse con pedidos, `fichaCredito:true`, datos en creditoEncargado/Tel/Correo); secretaria/auxiliar -> aviso "pidele al administrador".
- Pendiente (pedido por Israel, no hecho): revocar credito con saldo pendiente debe bloquearse y quedar "baja automatica al pagarse". Requiere guardar una marca de baja pendiente y un gancho al liquidarse el saldo; falta analizar.

## 17-dic-2026 (v399)
- Revocar crédito: si el cliente tiene saldo pendiente en Cobranza (registros no archivados con saldo > 0), avisa "tiene saldo pendiente" y no deja revocar. Sin saldo revoca como antes.
- Pestaña "Créditos" renombrada a "Directorio crédito".
- Pendiente (no hecho, por decisión): baja automática al liquidar.

## 17-dic-2026 (v400)
- Tarjeta roja (admin): la ficha nueva ahora lleva el nombre también en "empresa" (se repite a propósito). Al renombrar el crédito, nombre y empresa de esa ficha cambian juntos.

## 17-dic-2026 (v401)
- Directorio crédito: las tarjetas salen cerradas (nombre, empresa y botones). "Ver datos" / "Ocultar" muestra encargado, teléfono, correo y plazo. La roja conserva su aviso. Solo presentación.
- Pendiente por investigar: al guardar la ficha de "health me lab" desde la tarjeta roja salió el aviso "1 registro(s) de «clientes» NO se guardaron: este equipo tiene datos desactualizados" (protección de Fase A: registro sin versión base que ya existe en el servidor). Falta ver en consola cuál registro (línea [auditoria] SIN_BASE_OMITIDO).

## 17-dic-2026 (v402)
- Directorio crédito: botones Ver datos / Editar / Revocar de la tarjeta cerrada un poco más chicos (26 px de alto, letra 0.76rem, gap 5 px). Solo presentación; los botones del modo Editar no cambian.

## 17-dic-2026 (v403)
- Directorio crédito: el encabezado de la tarjeta muestra solo el nombre de la empresa (con edificio) cuando existe; si no hay empresa, muestra el nombre del crédito. El nombre del crédito sigue disponible al pasar el cursor (title) y en el campo del modo Editar. Los botones siguen actuando sobre el nombre del crédito. Riesgo conocido: dos créditos con la misma empresa se ven iguales.

## 17-dic-2026 (v404)
- Directorio crédito: encabezado con 🏢 + empresa cuando existe; 👤 + nombre del crédito cuando es persona sin empresa. Incluye lo de v402 (botones compactos) y v403 (solo empresa en el encabezado). Aprobado por Israel viendo la maqueta.

## 17-dic-2026 (v405)
- Directorio crédito: botones Ver datos / Editar / Revocar aún más compactos (21 px de alto, letra 0.6875rem, gap 3 px). Elegido por Israel viendo la maqueta. Solo presentación.

## 2026-12-17 · v406 — Facturas CFDI: lector de XML acepta formato 3.2
- Causa confirmada: los XML CFDI 3.2 (2013–2017) traen atributos en minúscula (rfc, nombre, serie…); `parsearCfdi` solo leía `Rfc`, `Nombre`… y devolvía todo vacío. Luego el PDF rellenaba los vacíos y su lector cruzaba emisor/receptor (columnas) → RFC del emisor como receptor en ~2,393 facturas (2013–2017). Desde 2018 ninguna afectada.
- Cambio (1 línea en `parsearCfdi`): `attr` prueba también el nombre con minúscula inicial solo si el de mayúscula viene vacío. 3.3, 4.0 y pagos quedan idénticos (probado con el código real y con 31 XML reales de todos los años: 11 de 3.2 cambian, 20 de 3.3/4.0 → NINGUNO).
- Solo afecta XML 3.2 que se suban de ahora en adelante. NO corrige las ya guardadas ni subir otra vez el XML (se marca duplicado).
- Tipo de comprobante en 3.2 se guarda como viene (`ingreso`, no `I`): solo cambia etiqueta de la vista previa. Decidido dejarlo así.
- Pendiente (no hecho): lector de PDF (cruce de columnas y nombres con Ñ); reparar las ~2,393 guardadas desde su XML (respaldo antes, probar con 5, solo con orden de Israel).

## 2026-12-17 — Reparación de facturas viejas (RFC receptor erróneo)
- Causa: XML CFDI 3.2 con atributos en minúscula + PDF con columnas cruzadas; 2,396 facturas del índice tenían rfcReceptor = IIGJ341223GS1.
- Las facturas 2013–2017 solo existen en `db/facturas_meta/<id>` (sin registro completo en RTDB ni Firestore). Se corrigió solo `receptor` y `rfcReceptor` ahí, vía multi-path update, más `db/_ver/facturas`.
- Hecho: 2,389 corregidas por etapas (A2068; 5; 100; 100; 5×400; 179; 4 solo RFC: A2141, A2225, A2306, A2343). Cada lote descargó su archivo `restauracion_meta_*.json` (guardados por Israel).
- Quedan 7 con el RFC de la empresa: AM338/AM413/AM416 (2022, legítimas), A503/A531/A533 (XML sin receptor, a mano), A523 (sin XML, a mano).
- Pendiente: desplegar v406 (`_deploy_aislado_22`) para que nuevos XML 3.2 se lean bien; parser de PDF (columnas/Ñ) sin arreglar.

## 2026-12-18 — v407: pedidos nuevos no llegaban tras una pausa de sincronización
- Síntoma: la secretaria no veía el pedido 2862 (creado por admin) en Ventas y Pedidos hasta recargar.
- Causa comprobada: el listener RTDB se pausa por inactividad (30 min) o pestaña oculta (>5 min) y al reanudar descartaba, en los primeros 0.6 s, los registros que el equipo no tenía (suponía carga inicial previa). En la consola de ella: varios ciclos `[vis]`/`[idle]` pausados→reconectados; comprobación de solo lectura: servidor tenía los 40 últimos pedidos y a su equipo le faltaba solo el 2862.
- Cambio (3 ediciones, solo `index.html` + `sw.js`): `_resumeSync` y `_onVisChange` marcan `window._rtdbReanudoTs`; en `_startRTDBListenerForCol`, si el listener nace <120 s tras esa marca, un registro que el equipo no tiene se aplica por la ruta normal de "registro nuevo" (respeta tombstones, sin escrituras al servidor). Login y carga inicial sin cambios. Aplica a todas las colecciones regulares (no `clientesCredito`).
- Pruebas con el código real (simulación): login idéntico a v406; reanudación agrega el faltante; tombstone no vuelve; cero escrituras al servidor.
- Límites: no cubre registros borrados por otros durante la pausa (siguen en memoria hasta recargar). `cajas`/`materia` se guardan con `set()` de toda la colección (riesgo existente si el equipo está desactualizado; este cambio lo reduce).
- Pendiente: desplegar v407 (incluye v406). Revisar en el equipo de la secretaria tras el despliegue.
