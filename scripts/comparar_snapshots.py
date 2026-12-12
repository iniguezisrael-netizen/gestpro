#!/usr/bin/env python3
"""Compara dos fotos/respaldos de GestPro (formato {coleccion:[registros]}).
Uso: python3 -I comparar_snapshots.py ANTES DESPUES [--esperadas ventas,cotizaciones] [--viejo FOTO_VIEJA] [--detalle 15]
Muestra por coleccion: registros nuevos, borrados y modificados. Marca:
  INESPERADO  -> cambio en una coleccion que no estaba en --esperadas
  REVERTIDO   -> (solo con --viejo) registro que DESPUES quedo igual a la foto VIEJA y distinto de ANTES:
                 firma de un equipo con datos viejos sobrescribiendo (lo que paso el 11-dic-2026).
                 Nota: _updatedAt NO sirve para detectarlo (en el incidente real no cambio).
Ojo: si otras personas trabajaron entre las dos fotos, habra cambios legitimos; revisa, no asumas.
Codigo de salida: 0 sin alertas, 1 con INESPERADO o REVERTIDO."""
import json, sys, argparse

def cargar(ruta):
    with open(ruta, encoding='utf-8-sig') as f:
        d = json.load(f)
    # Respaldo de RTDB (backup-rtdb-2h): {"db": {col: {id: rec}}, ...} -> {col: [rec]}
    if isinstance(d.get('db'), dict):
        d = d['db']
    out = {}
    for k, v in d.items():
        if k.startswith('_'):
            out[k] = v
        elif isinstance(v, dict):
            out[k] = list(v.values())
        elif isinstance(v, list):
            out[k] = [x for x in v if x is not None]
    return out

def indexar(lista):
    r = {}
    for it in lista:
        if isinstance(it, dict) and it.get('id') is not None:
            r[str(it['id'])] = it
    return r

def canon(rec, ignorar=()):
    return json.dumps({k: v for k, v in rec.items() if k not in ignorar},
                      sort_keys=True, ensure_ascii=False, separators=(',', ':'))

def etiqueta(rec):
    for k in ('folioPedido', 'folio', 'numero', 'nombre', 'cliente', 'producto', 'descripcion'):
        if rec.get(k):
            return str(rec[k])[:40]
    return ''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('antes'); ap.add_argument('despues')
    ap.add_argument('--esperadas', default='')
    ap.add_argument('--detalle', type=int, default=15)
    ap.add_argument('--viejo', default='')
    a = ap.parse_args()
    esperadas = {x.strip() for x in a.esperadas.split(',') if x.strip()}
    A, B = cargar(a.antes), cargar(a.despues)
    V = cargar(a.viejo) if a.viejo else None
    print('ANTES  :', a.antes.split('/')[-1], A.get('_exportadoEn', '?'))
    print('DESPUES:', a.despues.split('/')[-1], B.get('_exportadoEn', '?'))
    alertas = 0
    for col in sorted(set(A) | set(B)):
        if col.startswith('_') or not isinstance(A.get(col, B.get(col)), list):
            continue
        ia, ib = indexar(A.get(col, [])), indexar(B.get(col, []))
        nuevos = [i for i in ib if i not in ia]
        borrados = [i for i in ia if i not in ib]
        mod, solo_ts, retro = [], 0, []
        iv = indexar(V.get(col, [])) if V else {}
        for i in ia.keys() & ib.keys():
            if canon(ia[i]) == canon(ib[i]):
                continue
            if canon(ia[i], ('_updatedAt',)) == canon(ib[i], ('_updatedAt',)):
                solo_ts += 1
                continue
            mod.append(i)
            if i in iv and canon(ib[i]) == canon(iv[i]):
                retro.append(i)
        if not (nuevos or borrados or mod or solo_ts):
            continue
        marca = ''
        if esperadas and col not in esperadas:
            marca += '  ⚠ INESPERADO'; alertas += 1
        if retro:
            marca += '  ⚠ REVERTIDO a estado viejo (%d)' % len(retro); alertas += 1
        print('\n== %s: +%d nuevos, -%d borrados, ~%d modificados, %d solo marca de hora%s' %
              (col, len(nuevos), len(borrados), len(mod), solo_ts, marca))
        for titulo, ids in (('NUEVO', nuevos), ('BORRADO', borrados), ('MODIFICADO', mod)):
            for i in ids[:a.detalle]:
                base = ib.get(i) or ia.get(i)
                extra = ''
                if titulo == 'MODIFICADO':
                    ks = sorted(k for k in set(ia[i]) | set(ib[i]) if k != '_updatedAt' and ia[i].get(k) != ib[i].get(k))
                    extra = ' campos: ' + ','.join(ks[:6]) + ('…' if len(ks) > 6 else '')
                    if i in retro:
                        extra += '  [REVERTIDO]'
                print('   %-10s %-12s %-40s%s' % (titulo, i, etiqueta(base), extra))
            if len(ids) > a.detalle:
                print('   … y %d más de %s' % (len(ids) - a.detalle, titulo))
    print('\n' + ('⚠ HAY ALERTAS: revisar antes de seguir' if alertas else 'Sin alertas (aun así, revisa que los cambios sean los que esperabas)'))
    sys.exit(1 if alertas else 0)

if __name__ == '__main__':
    main()
