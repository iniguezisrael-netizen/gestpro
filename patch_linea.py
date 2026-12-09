#!/usr/bin/env python3
import sys

path = r"C:\Users\israe\Downloads\firebase-deploy\public\index.html"
with open(path, 'r', encoding='utf-8') as f:
    html = f.read()

LINE = "doc.setDrawColor(226,232,240); doc.setLineWidth(0.4); doc.line(M, footY, W-M, footY);"
n = 0

# Pedido footer (linea)
O1 = "  // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500\n  const footY = 265;\n  const _waPng"
N1 = "  // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500\n  const footY = 265;\n  " + LINE + "\n  const _waPng"
if O1 in html:
    html = html.replace(O1, N1, 1); n += 1; print("Pedido footer: linea agregada")
else:
    print("AVISO: pedido footer no encontrado (puede ya tenerla)")

# Cotiz footer 1
O2 = "      // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500\n      const _waPngCz1"
N2 = "      // \u2500\u2500 PIE (homologado con pedido/ventas) \u2500\u2500\n      " + LINE + "\n      const _waPngCz1"
if O2 in html:
    html = html.replace(O2, N2, 1); n += 1; print("Cotiz footer 1: linea agregada")
else:
    print("AVISO: cotiz footer 1 no encontrado")

# Cotiz footer 2
O3 = "    const footY = Math.min(Math.max(_noteEndY + 6, 268), 274);\n    const _waPngCz2"
N3 = "    const footY = Math.min(Math.max(_noteEndY + 6, 268), 274);\n    " + LINE + "\n    const _waPngCz2"
if O3 in html:
    html = html.replace(O3, N3, 1); n += 1; print("Cotiz footer 2: linea agregada")
else:
    print("AVISO: cotiz footer 2 no encontrado")

if n > 0:
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f"Guardado ({n} footers)")
else:
    print("Nada que cambiar"); sys.exit(1)
