#!/usr/bin/env python3
# Patch: pie cotizacion jsPDF homologado con pedido
import os, sys

WA_B64 = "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"

path = r"C:\Users\israe\Downloads\firebase-deploy\public\index.html"

with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

OLD = """  // ── PIE ──
  const footY = 271;
  doc.setDrawColor(226,232,240); doc.setLineWidth(0.4);
  doc.line(M, footY, W-M, footY);
  doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor(100,116,139);
  doc.text('Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitlán, Jalisco, México', W/2, footY+5, {align:'center'});
  doc.text('Tel: 378-70-100-90  ·  WhatsApp: 378-710-5467  ·  ventas@camperslacuesta.com  ·  www.camperslacuesta.com', W/2, footY+11, {align:'center'});
  const _secPed = (_rolesParaCaja||[]).find(u => u.nombre === vt.usuario && u.rol === 'secretaria');
  if (_secPed) { doc.setFontSize(7); doc.text('Elaborado por: ' + vt.usuario + '  ·  adriana@camperslacuesta.com', W/2, footY+19, {align:'center'}); }"""

NEW = f"""  // ── PIE (homologado con pedido/ventas) ──
  const footY = 265;
  const _waPng = '{WA_B64}';
  doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(30,41,59);
  const _pieTxt = 'Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitlán, Jalisco, México  ·  ventas@camperslacuesta.com  ·  www.camperslacuesta.com';
  const _pieLines = doc.splitTextToSize(_pieTxt, W-M*2);
  let _pieY = footY + 5;
  _pieLines.forEach(ln => {{ doc.text(ln, W/2, _pieY, {{align:'center'}}); _pieY += 4.5; }});
  _pieY += 1;
  doc.setFont('helvetica','bold');
  const _telTxt = 'Tel: 378-70-100-90  · ';
  const _numTxt = '  378-710-5467';
  const _telW = doc.getTextWidth(_telTxt);
  const _numW = doc.getTextWidth(_numTxt);
  const _iSz = 4;
  const _fx = W/2 - (_telW + _iSz + _numW)/2;
  doc.text(_telTxt, _fx, _pieY);
  doc.addImage(_waPng, 'PNG', _fx+_telW, _pieY-3.5, _iSz, _iSz);
  doc.text(_numTxt, _fx+_telW+_iSz, _pieY);
  const _secPed = (_rolesParaCaja||[]).find(u => u.nombre === vt.usuario && u.rol === 'secretaria');
  if (_secPed) {{ doc.setFont('helvetica','normal'); doc.setFontSize(7); doc.setTextColor(100,116,139); doc.text('Elaborado por: ' + vt.usuario + '  ·  adriana@camperslacuesta.com', W/2, _pieY+7, {{align:'center'}}); }}"""

if OLD in content:
    content = content.replace(OLD, NEW, 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("OK - footer actualizado")
elif '_waPng' in content:
    print("Ya tiene el nuevo footer - no se requiere cambio")
else:
    print("ERROR: bloque no encontrado")
    sys.exit(1)

# Bump SW
sw_path = r"C:\Users\israe\Downloads\firebase-deploy\public\sw.js"
with open(sw_path, 'r', encoding='utf-8') as f:
    sw = f.read()
if "'campers-v359'" in sw:
    sw = sw.replace("'campers-v359'", "'campers-v360'", 1)
    with open(sw_path, 'w', encoding='utf-8') as f:
        f.write(sw)
    print("SW bumped v359 -> v360")
elif "'campers-v360'" in sw:
    print("SW ya en v360")
else:
    print("AVISO: version SW no encontrada")
