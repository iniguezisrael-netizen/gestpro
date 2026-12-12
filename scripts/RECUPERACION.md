# GestPro — Hacer un cambio con red de seguridad y recuperar rápido

Los scripts de esta carpeta NO tocan `index.html` ni se despliegan (hosting solo publica `public/`).
Las fotos se toman desde la consola del navegador con tu sesión de administrador: no hay contraseñas en ningún archivo.

## A. Cada vez que se cambie algo (código o datos)

1. **Foto ANTES** (solo lectura): abre la app como admin → F12 → Consola →
   `window._SNAP_ETIQUETA='pre-<que-cambiamos>'` → Enter → pegar `snapshot-consola.js`.
   Se descarga `gestpro-SNAP-pre-...json` en Descargas.
2. Cambio + deploy como siempre (CLAUDE.md: `.bak`, tag `restore/...`, confirmación).
3. Dejar que la gente trabaje un rato (30–60 min) y tomar **foto DESPUÉS** igual (`'post-<...>'`).
4. Comparar (lo corre Claude, o: `python3 -I scripts/comparar_snapshots.py ANTES DESPUES --esperadas cotizaciones --viejo <respaldo viejo>`):
   - `INESPERADO`: cambió una colección que no tocamos.
   - `REVERTIDO`: registros que volvieron al estado de la foto vieja (firma del incidente del 11-dic).
   - Si la gente trabajó entre las dos fotos habrá cambios legítimos: se revisan, no se asumen.

## B. Si se dañó el CÓDIGO
- Rápido: Firebase Console → Hosting → historial de versiones → revertir a la anterior. (No probado todavía en este proyecto.)
- Por git: `git checkout restore/<tag> -- public/index.html public/sw.js`, subir `CACHE_VERSION` en `sw.js`, `firebase deploy --only hosting`.
- Después: todos los equipos recargan con Ctrl+Shift+R.

## C. Si se dañaron DATOS (registros revertidos, borrados o cambiados)
1. Avisar que NADIE use la app y que los equipos abiertos se recarguen (un equipo con datos viejos puede volver a sobrescribir).
2. Foto ACTUAL del servidor (`snapshot-consola.js`, etiqueta `actual`).
3. Elegir la foto BUENA: el último respaldo antes del daño (`Descargas\gestpro-backup-*.json`, hora en UTC dentro del archivo: `_exportadoEn`; México = UTC-6) o una foto `pre-...`.
4. Comparar BUENA contra ACTUAL para ver qué registros difieren.
5. Generar el script: `python3 -I scripts/restaurar_generar.py BUENA ACTUAL ventas:<id> cobranza:<id> ... -o PEGAR_EN_CONSOLA.txt`
6. Pegar en consola: primero VISTA PREVIA (no escribe). Solo restaura lo que el servidor aún tiene igual que ACTUAL; lo que cambió después lo omite.
7. Aplicar: `window._APLICAR_RESTAURA=true` y pegar de nuevo. Verificar en pantalla y recargar.
- No restaura registros que no existan en la foto BUENA (no borra ni inventa).

## D. Respaldos automáticos: dónde están y cómo revisarlos
Verificado el 12-dic-2026 (logs en `Documents\respaldo app sistemas La Cuesta\backups\rtdb-snapshots\rtdb-daemon.log`):
- Cada 2 h (9, 11, 13, 15, 17 h...) se guarda `rtdb-YYYY-MM-DD_HH-mm.json` (~10 MB, base completa, 7 días) y se sube a R2. Los logs mostraban OK hasta el 11-dic 17:00.
- Diario 17:00: carpeta `backups\YYYY-MM-DD_17-00\` (app, firestore, fotos, rtdb).
- No hay corridas de la noche: la computadora está apagada o dormida a esa hora. Lo que se edite fuera del horario de la PC solo queda en los respaldos horarios de `Descargas` (si la app del admin está abierta) y en la Cloud Function de la 1 am.
- Los archivos `rtdb-*.json` y `gestpro-*.json` tienen formato distinto (el comparador acepta ambos, pero compara siempre del mismo tipo para evitar diferencias falsas, p. ej. `catConsig` solo existe en el de RTDB).
- Estado de las tareas de Windows (PowerShell):
```
Get-ScheduledTask | Where-Object { $_.TaskName -match 'gestpro|backup|rtdb' } | Get-ScheduledTaskInfo | Select TaskName,LastRunTime,LastTaskResult,NextRunTime
```
`LastTaskResult` 0 = bien. El respaldo horario de `Descargas` solo existe mientras la app del admin esté abierta.

## Límites (honestos)
- Esto detecta y recupera; NO evita que un equipo con datos viejos sobrescriba colecciones completas. Eso requiere cambiar la app (guardar solo registros modificados) y se hace aparte.
- Una foto por consola descarga toda la base de RTDB (hasta ~10 MB, que cuentan como descarga facturable). Tómala solo antes/después de un cambio, no en bucle.

## Hueco conocido de respaldos
La computadora de Israel se apaga al terminar el día. Si alguien trabaja en la app después, ese tramo solo se cubre con la Cloud Function de la 1 am (`dailyBackup`; tenía un fallo `.trim()` anotado, sin verificar si ya se corrigió) y con el respaldo horario de Descargas (solo si la app del admin está abierta).
