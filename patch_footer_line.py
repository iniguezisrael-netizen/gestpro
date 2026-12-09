#!/usr/bin/env python3
import sys

path = r"C:\Users\israe\Downloads\firebase-deploy\public\index.html"
with open(path, 'r', encoding='utf-8') as f:
    html = f.read()

OLD = '.footer-pg{position:absolute;bottom:18px;left:38px;right:38px;font-size:13px;color:#1e293b;text-align:center;padding-top:6px;font-weight:600}'
NEW = '.footer-pg{position:absolute;bottom:18px;left:38px;right:38px;font-size:13px;color:#1e293b;text-align:center;border-top:.5px solid #e2e8f0;padding-top:6px;font-weight:600}'

if OLD in html:
    html = html.replace(OLD, NEW, 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    print("OK: border-top agregado al footer-pg del pedido")
else:
    print("ERROR: texto no encontrado")
    sys.exit(1)
