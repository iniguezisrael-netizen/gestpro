#!/usr/bin/env python3
import sys

WA = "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"

NEW1 = f"""      // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500
      const _waPngCz1 = '{WA}';
      doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(30,41,59);
      const _pieTxtCz1 = 'Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitl\u00e1n, Jalisco, M\u00e9xico  \u00b7  ventas@camperslacuesta.com  \u00b7  www.camperslacuesta.com';
      const _pieLinesCz1 = doc.splitTextToSize(_pieTxtCz1, W-M*2);
      let _pieYCz1 = footY + 5;
      _pieLinesCz1.forEach(ln => {{ doc.text(ln, W/2, _pieYCz1, {{align:'center'}}); _pieYCz1 += 4.5; }});
      _pieYCz1 += 1;
      doc.setFont('helvetica','bold');
      const _telTxtCz1 = 'Tel: 378-70-100-90  \u00b7 ';
      const _numTxtCz1 = '  378-710-5467';
      const _telWCz1 = doc.getTextWidth(_telTxtCz1);
      const _numWCz1 = doc.getTextWidth(_numTxtCz1);
      const _iSzCz1 = 4;
      const _fxCz1 = W/2 - (_telWCz1 + _iSzCz1 + _numWCz1)/2;
      doc.text(_telTxtCz1, _fxCz1, _pieYCz1);
      doc.addImage(_waPngCz1, 'PNG', _fxCz1+_telWCz1, _pieYCz1-3.5, _iSzCz1, _iSzCz1);
      doc.text(_numTxtCz1, _fxCz1+_telWCz1+_iSzCz1, _pieYCz1);
      const _secCz1 = (_rolesParaCaja||[]).find(u => u.nombre === c.usuario && u.rol === 'secretaria');
      if (_secCz1) {{ doc.setFont('helvetica','normal'); doc.setFontSize(7); doc.setTextColor(100,116,139); doc.text('Elaborado por: ' + c.usuario + '  \u00b7  adriana@camperslacuesta.com', W/2, _pieYCz1+7, {{align:'center'}}); }}"""

NEW2 = f"""    // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500
    const footY = Math.min(Math.max(_noteEndY + 6, 268), 274);
    const _waPngCz2 = '{WA}';
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(30,41,59);
    const _pieTxtCz2 = 'Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitl\u00e1n, Jalisco, M\u00e9xico  \u00b7  ventas@camperslacuesta.com  \u00b7  www.camperslacuesta.com';
    const _pieLinesCz2 = doc.splitTextToSize(_pieTxtCz2, W-M*2);
    let _pieYCz2 = footY + 5;
    _pieLinesCz2.forEach(ln => {{ doc.text(ln, W/2, _pieYCz2, {{align:'center'}}); _pieYCz2 += 4.5; }});
    _pieYCz2 += 1;
    doc.setFont('helvetica','bold');
    const _telTxtCz2 = 'Tel: 378-70-100-90  \u00b7 ';
    const _numTxtCz2 = '  378-710-5467';
    const _telWCz2 = doc.getTextWidth(_telTxtCz2);
    const _numWCz2 = doc.getTextWidth(_numTxtCz2);
    const _iSzCz2 = 4;
    const _fxCz2 = W/2 - (_telWCz2 + _iSzCz2 + _numWCz2)/2;
    doc.text(_telTxtCz2, _fxCz2, _pieYCz2);
    doc.addImage(_waPngCz2, 'PNG', _fxCz2+_telWCz2, _pieYCz2-3.5, _iSzCz2, _iSzCz2);
    doc.text(_numTxtCz2, _fxCz2+_telWCz2+_iSzCz2, _pieYCz2);
    const _secCz2 = (_rolesParaCaja||[]).find(u => u.nombre === c.usuario && u.rol === 'secretaria');
    if (_secCz2) {{ doc.setFont('helvetica','normal'); doc.setFontSize(7); doc.setTextColor(100,116,139); doc.text('Elaborado por: ' + c.usuario + '  \u00b7  adriana@camperslacuesta.com', W/2, _pieYCz2+7, {{align:'center'}}); }}"""

OLD1 = """      // \u2500\u2500 PIE \u2500\u2500
      doc.setDrawColor(226,232,240); doc.setLineWidth(0.4);
      doc.line(M,footY,W-M,footY);
      doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor(100,116,139);
      doc.text('Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitl\u00e1n, Jalisco, M\u00e9xico', W/2, footY+5, {align:'center'});
      doc.text('Tel: 378-70-100-90  \u00b7  WhatsApp: 378-710-5467  \u00b7  ventas@camperslacuesta.com  \u00b7  www.camperslacuesta.com', W/2, footY+11, {align:'center'});
      const _secCz1 = (_rolesParaCaja||[]).find(u => u.nombre === c.usuario && u.rol === 'secretaria');
      if (_secCz1) { doc.setFontSize(7); doc.text('Elaborado por: ' + c.usuario + '  \u00b7  adriana@camperslacuesta.com', W/2, footY+17, {align:'center'}); }"""

OLD2 = """    // \u2500\u2500 PIE \u2500\u2500
    const footY = Math.min(Math.max(_noteEndY + 6, 268), 274);
    doc.setDrawColor(226,232,240); doc.setLineWidth(0.4);
    doc.line(M, footY, W-M, footY);
    doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.setTextColor(100,116,139);
    doc.text('Crucero Arandas #900, Col. el Crucero de Arandas, Tepatitl\u00e1n, Jalisco, M\u00e9xico', W/2, footY+5, {align:'center'});
    doc.text('Tel: 378-70-100-90  \u00b7  WhatsApp: 378-710-5467  \u00b7  ventas@camperslacuesta.com  \u00b7  www.camperslacuesta.com', W/2, footY+11, {align:'center'});
    const _secCz2 = (_rolesParaCaja||[]).find(u => u.nombre === c.usuario && u.rol === 'secretaria');
    if (_secCz2) { doc.setFontSize(7); doc.text('Elaborado por: ' + c.usuario + '  \u00b7  adriana@camperslacuesta.com', W/2, footY+17, {align:'center'}); }"""

path = r"C:\Users\israe\Downloads\firebase-deploy\public\index.html"
with open(path, 'r', encoding='utf-8') as f:
    html = f.read()

n = 0
if OLD1 in html:
    html = html.replace(OLD1, NEW1, 1); n += 1; print("Footer 1 OK")
else:
    print("ERROR: footer 1 no encontrado")
if OLD2 in html:
    html = html.replace(OLD2, NEW2, 1); n += 1; print("Footer 2 OK")
else:
    print("ERROR: footer 2 no encontrado")

if n > 0:
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f"Guardado ({n} footers actualizados)")
else:
    print("No se guardó nada"); sys.exit(1)
