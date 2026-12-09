import sys

path = "/sessions/rcw-01wtkkkpffefrpmgcmqxxhai/mnt/firebase-deploy/public/index.html"
with open(path, 'r', encoding='utf-8') as f:
    src = f.read()

original_len = len(src)
changes = []

# ─── 1. Rec filter: add 'mios' case ───────────────────────────────────────────
old1 = ".filter(c => { const fr=window._czFiltroRec||''; if(!fr)return true; if(fr==='vencidas')return c.recFecha && !c.recHecho && c.recFecha <= today(); if(fr==='proximas')return c.recFecha && !c.recHecho && c.recFecha > today(); return true; });"
new1 = ".filter(c => { const fr=window._czFiltroRec||''; if(!fr)return true; if(fr==='mios')return (c.recUsuario||c.usuario)===session.nombre&&c.recFecha&&!c.recHecho; if(fr==='vencidas')return c.recFecha && !c.recHecho && c.recFecha <= today(); if(fr==='proximas')return c.recFecha && !c.recHecho && c.recFecha > today(); return true; });"
if old1 in src:
    src = src.replace(old1, new1, 1); changes.append("1. rec filter mios")
else:
    print("MISS 1")

# ─── 2. Rec visibility logic: replace _adminVerTodos ──────────────────────────
old2 = "    const esMiRec = (c.recUsuario || c.usuario) === session.nombre;\n    const mostrarRec = puedeVerRec && (esAdmin ? (window._adminVerTodos || esMiRec) : esMiRec);"
new2 = "    const esMiRec = (c.recUsuario || c.usuario) === session.nombre;\n    const _czFiltroRecVal = window._czFiltroRec || '';\n    const mostrarRec = puedeVerRec && (esAdmin ? (_czFiltroRecVal === 'mios' ? esMiRec : true) : esMiRec);"
if old2 in src:
    src = src.replace(old2, new2, 1); changes.append("2. mostrarRec logic")
else:
    print("MISS 2")

# ─── 3. Row template: merge rec into cliente td, remove rec td ─────────────────
old3 = '      <td style="white-space:nowrap">#${c.folio||c.id}</td><td style="white-space:nowrap">${fechaCorta(c.fecha)}</td><td><strong>${esc(c.cliente)}</strong>${c.ctEmpresa&&c.ctEmpresa!==\'No aplica\'?`<div style="font-size:0.78rem;color:#64748b;margin-top:2px">🏢 ${esc(c.ctEmpresa)}</div>`:\'\'}</td>\n      ${puedeVerRec ? `<td>${mostrarRec && c.recFecha && !recPend ? `\n        <div style="font-size:0.72rem">\n          <div style="display:flex;align-items:center;gap:3px;flex-wrap:wrap">\n            <span class="badge ${recVencido?\'badge-red\':recHoy?\'badge-yellow\':\'badge-blue\'}" style="font-size:0.68rem">${recVencido?\'⚠️ Vencido\':recHoy?\'📅 Hoy\':\'🔔 \'+fechaCorta(c.recFecha)}</span>\n            ${c.recHora&&c.recHora!==\'Todo el día\'?`<span style="color:#64748b;font-size:0.68rem">${fmtRecHora(c.recHora)}</span>`:\'\'}\n            <button onclick="editarRecordatorio(${c.id})" title="Editar" style="background:none;border:none;cursor:pointer;font-size:0.7rem;color:#94a3b8;padding:0;line-height:1" onmouseover="this.style.color=\'#3b82f6\'" onmouseout="this.style.color=\'#94a3b8\'">✏️</button>\n          </div>\n          ${!c.recHecho?`<button onclick="marcarRecHecho(${c.id})" style="margin-top:3px;background:#16a34a;color:white;border:none;border-radius:5px;padding:1px 6px;font-size:0.68rem;cursor:pointer">✓ Hecho</button>`:`<button onclick="desmarcarRecHecho(${c.id})" style="margin-top:3px;background:#e2e8f0;color:#475569;border:none;border-radius:5px;padding:1px 6px;font-size:0.68rem;cursor:pointer" title="Clic para desmarcar">✓ Listo</button>`}\n        </div>` : `<button onclick="editarRecordatorio(${c.id})" title="Agregar recordatorio" style="background:none;border:1px dashed #cbd5e1;cursor:pointer;font-size:0.68rem;color:#94a3b8;padding:2px 5px;border-radius:5px;white-space:nowrap" onmouseover="this.style.borderColor=\'#3b82f6\';this.style.color=\'#3b82f6\'" onmouseout="this.style.borderColor=\'#cbd5e1\';this.style.color=\'#94a3b8\'">+ Rec.</button>`}\n      </td>` : \'\'}\n      <td><button class="btn btn-outline btn-sm" onclick="verCotiz(${c.id})">⋯</button></td>'

new3 = '      <td style="white-space:nowrap">#${c.folio||c.id}</td><td style="white-space:nowrap">${fechaCorta(c.fecha)}</td><td><strong>${esc(c.cliente)}</strong>${c.ctEmpresa&&c.ctEmpresa!==\'No aplica\'?`<div style="font-size:0.78rem;color:#64748b;margin-top:2px">🏢 ${esc(c.ctEmpresa)}</div>`:``}${puedeVerRec?`<div style="margin-top:4px">${mostrarRec && c.recFecha && !recPend ? `\n        <div style="font-size:0.72rem">\n          <div style="display:flex;align-items:center;gap:3px;flex-wrap:wrap">\n            <span class="badge ${recVencido?\'badge-red\':recHoy?\'badge-yellow\':\'badge-blue\'}" style="font-size:0.68rem">${recVencido?\'⚠️ Vencido\':recHoy?\'📅 Hoy\':\'🔔 \'+fechaCorta(c.recFecha)}</span>\n            ${c.recHora&&c.recHora!==\'Todo el día\'?`<span style="color:#64748b;font-size:0.68rem">${fmtRecHora(c.recHora)}</span>`:\'\'}\n            <button onclick="editarRecordatorio(${c.id})" title="Editar" style="background:none;border:none;cursor:pointer;font-size:0.7rem;color:#94a3b8;padding:0;line-height:1" onmouseover="this.style.color=\'#3b82f6\'" onmouseout="this.style.color=\'#94a3b8\'">✏️</button>\n          </div>\n          ${!c.recHecho?`<button onclick="marcarRecHecho(${c.id})" style="margin-top:3px;background:#16a34a;color:white;border:none;border-radius:5px;padding:1px 6px;font-size:0.68rem;cursor:pointer">✓ Hecho</button>`:`<button onclick="desmarcarRecHecho(${c.id})" style="margin-top:3px;background:#e2e8f0;color:#475569;border:none;border-radius:5px;padding:1px 6px;font-size:0.68rem;cursor:pointer" title="Clic para desmarcar">✓ Listo</button>`}\n        </div>` : `<button onclick="editarRecordatorio(${c.id})" title="Agregar recordatorio" style="background:none;border:1px dashed #cbd5e1;cursor:pointer;font-size:0.68rem;color:#94a3b8;padding:2px 5px;border-radius:5px;white-space:nowrap" onmouseover="this.style.borderColor=\'#3b82f6\';this.style.color=\'#3b82f6\'" onmouseout="this.style.borderColor=\'#cbd5e1\';this.style.color=\'#94a3b8\'">+ Rec.</button>`}</div>`:\'\'}</td>\n      <td><button class="btn btn-outline btn-sm" onclick="verCotiz(${c.id})">⋯</button></td>'

if old3 in src:
    src = src.replace(old3, new3, 1); changes.append("3. row template")
else:
    print("MISS 3")
    key = "puedeVerRec ? `<td>${mostrarRec && c.recFecha"
    pos = src.find(key)
    print(f"  Key search: pos={pos}")

# ─── 4. Empty row colspan ──────────────────────────────────────────────────────
old4 = ': `<tr><td colspan="${puedeVerRec?(esAdmin?9:8):(esAdmin?8:7)}" class="td-empty">Sin cotizaciones registradas.</td></tr>`;'
new4 = ': `<tr><td colspan="${esAdmin?8:7}" class="td-empty">Sin cotizaciones registradas.</td></tr>`;'
if old4 in src:
    src = src.replace(old4, new4, 1); changes.append("4. empty colspan")
else:
    print("MISS 4")

# ─── 5. Remove rec <th> from table header ─────────────────────────────────────
rec_th_marker = "${puedeVerRec?`<th style=\"white-space:nowrap\">🔔<select onchange=\"window._czFiltroRec"
pos = src.find(rec_th_marker)
if pos >= 0:
    end_marker = "`:''}\n      <th>Acciones</th>"
    end_pos = src.find(end_marker, pos)
    if end_pos >= 0:
        old5 = src[pos:end_pos + len(end_marker)]
        new5 = "      <th>Acciones</th>"
        src = src.replace(old5, new5, 1); changes.append("5. remove rec th")
    else:
        print("MISS 5 - end marker not found")
        print(repr(src[pos:pos+300]))
else:
    print("MISS 5 - marker not found")

# ─── 6. Filter bar: replace chips with dropdowns ──────────────────────────────
chips_marker = "['','hoy','semana','mes','mesant'].map(f=>"
pos = src.find(chips_marker)
if pos >= 0:
    div_start = src.rfind('      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">', 0, pos)
    div_end = src.find('      </div>', pos)
    if div_start >= 0 and div_end >= 0:
        old6 = src[div_start:div_end+12]
        new6 = '''      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
        <select onchange="window._czFiltroFecha=this.value;window._pgState['cotiz']=0;renderCotizaciones(true)" style="font-size:0.77rem;padding:3px 10px;border-radius:20px;font-weight:600;border:1.5px solid ${(window._czFiltroFecha||'')?'var(--primary)':'var(--border)'};background:${(window._czFiltroFecha||'')?'var(--primary)':'transparent'};color:${(window._czFiltroFecha||'')?'white':'var(--text-light)'};cursor:pointer"><option value="" ${!(window._czFiltroFecha||'')?'selected':''}>📅 Todas las fechas</option><option value="hoy" ${(window._czFiltroFecha||'')==='hoy'?'selected':''}>Hoy</option><option value="semana" ${(window._czFiltroFecha||'')==='semana'?'selected':''}>Esta semana</option><option value="mes" ${(window._czFiltroFecha||'')==='mes'?'selected':''}>Este mes</option><option value="mesant" ${(window._czFiltroFecha||'')==='mesant'?'selected':''}>Mes pasado</option></select>
        ${_czUsuarios.length > 1 ? `<select onchange="window._cotizFiltroUsuario=this.value;window._pgState['cotiz']=0;renderCotizaciones(true)" title="Filtrar por usuario" style="font-size:0.77rem;padding:3px 10px;border-radius:20px;font-weight:600;border:1.5px solid ${window._cotizFiltroUsuario?'var(--primary)':'var(--border)'};background:${window._cotizFiltroUsuario?'var(--primary)':'transparent'};color:${window._cotizFiltroUsuario?'white':'var(--text-light)'};cursor:pointer"><option value="">👤 Todos</option>${_czUsuarios.map(u=>`<option value="${esc(u)}" ${window._cotizFiltroUsuario===u?'selected':''}>${esc(u)}</option>`).join('')}</select>` : ''}
        ${puedeVerRec ? `<select onchange="window._czFiltroRec=this.value;window._pgState['cotiz']=0;renderCotizaciones(true)" style="font-size:0.77rem;padding:3px 10px;border-radius:20px;font-weight:600;border:1.5px solid ${(window._czFiltroRec||'')?'var(--primary)':'var(--border)'};background:${(window._czFiltroRec||'')?'var(--primary)':'transparent'};color:${(window._czFiltroRec||'')?'white':'var(--text-light)'};cursor:pointer"><option value="" ${!(window._czFiltroRec||'')?'selected':''}>🔔 Recordatorios</option>${esAdmin?`<option value="mios" ${(window._czFiltroRec||'')==='mios'?'selected':''}>Solo míos</option>`:''}<option value="vencidas" ${(window._czFiltroRec||'')==='vencidas'?'selected':''}>⚠️ Vencidas</option><option value="proximas" ${(window._czFiltroRec||'')==='proximas'?'selected':''}>🔔 Próximas</option></select>` : ''}
      </div>'''
        src = src.replace(old6, new6, 1); changes.append("6. filter bar")
    else:
        print(f"MISS 6 - div_start={div_start} div_end={div_end}")
else:
    print("MISS 6 - chips marker not found")

# ─── 7. Remove _adminVerTodos initialization ──────────────────────────────────
old7 = "  if (typeof window._adminVerTodos === 'undefined') window._adminVerTodos = false;\n"
new7 = ""
if old7 in src:
    src = src.replace(old7, new7, 1); changes.append("7. remove adminVerTodos init")
else:
    print("MISS 7: _adminVerTodos init")

print(f"\nChanges applied: {len(changes)}/7")
for c in changes:
    print(f"  v {c}")
print(f"Size delta: {len(src)-original_len:+d} chars")

with open(path, 'w', encoding='utf-8') as f:
    f.write(src)
print("Saved OK.")
