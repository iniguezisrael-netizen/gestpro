#!/usr/bin/env python3
"""Genera un script de consola (PEGAR_EN_CONSOLA.txt) para restaurar registros puntuales.
Uso: python3 -I restaurar_generar.py BUENO ACTUAL col:id [col:id ...] [-o salida.txt]
  BUENO  = foto/respaldo con el estado correcto
  ACTUAL = foto tomada AHORA del servidor (snapshot-consola.js)
El script generado:
  1) por defecto es SOLO VISTA PREVIA (no escribe nada)
  2) compara contra el SERVIDOR (no contra la memoria del navegador)
  3) restaura solo si el servidor sigue igual a ACTUAL; si cambio despues, OMITE
  4) para aplicar: window._APLICAR_RESTAURA=true y pegar de nuevo
Escribe por registro (db/<col>/<id>) y sube _ver_ids/_ver; conserva fotos https actuales."""
import json, sys, argparse

PLANTILLA = r"""// RESTAURAR registros puntuales. SOLO VISTA PREVIA salvo window._APLICAR_RESTAURA=true
// Bueno: __BUENO__ | Actual: __ACTUAL__
(async function(){
  const _D=__DATA__;
  const _ss=function(x){
    if(x===null||typeof x!=='object') return JSON.stringify(x);
    if(Array.isArray(x)) return '['+x.map(_ss).join(',')+']';
    return '{'+Object.keys(x).sort().filter(function(k){return x[k]!==undefined;}).map(function(k){return JSON.stringify(k)+':'+_ss(x[k]);}).join(',')+'}';
  };
  const _fp=function(x){ if(!x) return 'NOEXISTE'; const c=Object.assign({},x); delete c.fotos; return _ss(c); };
  const _rows=[], _ap=[];
  for(const d of _D){
    const _sn=await rtdb.ref('db/'+d.c+'/'+d.id).once('value');
    const _srv=_sn.val();
    const _fs=_fp(_srv);
    let _acc;
    if(_fs===_fp(d.buena)) _acc='YA ESTA BIEN';
    else if(_fs===_fp(d.mala)) _acc='RESTAURAR';
    else _acc='OMITIR (el servidor cambió después de la foto ACTUAL)';
    _rows.push({col:d.c,id:d.id,ref:d.ref,accion:_acc});
    if(_acc==='RESTAURAR') _ap.push({d:d,srv:_srv});
  }
  console.table(_rows);
  console.log('A restaurar:',_ap.length,'de',_D.length);
  if(!window._APLICAR_RESTAURA){console.log('SOLO VISTA PREVIA. Para aplicar: window._APLICAR_RESTAURA=true y pega de nuevo este script');return;}
  const _t=Date.now();
  for(const it of _ap){
    const d=it.d, rec=JSON.parse(JSON.stringify(d.buena));
    if(it.srv&&it.srv.fotos){ const fs=(Array.isArray(it.srv.fotos)?it.srv.fotos:Object.keys(it.srv.fotos).map(function(k){return it.srv.fotos[k];})).filter(function(f){return f&&String(f).indexOf('data:')!==0;}); if(fs.length) rec.fotos=fs; }
    const _a=window.db[d.c]||(window.db[d.c]=[]); const _i=_a.findIndex(function(x){return String(x.id)===String(d.id);});
    if(_i>=0) _a[_i]=rec; else _a.push(rec);
    try{ save('gp_'+d.c, window.db[d.c]); }catch(e){}
    if(!window._ownWriteUntilByCol) window._ownWriteUntilByCol={};
    window._ownWriteUntilByCol[d.c]=Date.now()+10000;
    await rtdb.ref('db/'+d.c+'/'+String(d.id)).set(rec);
    await rtdb.ref('db/_ver_ids/'+d.c+'/'+String(d.id)).set(_t);
    await rtdb.ref('db/_ver/'+d.c).set(_t);
  }
  window._APLICAR_RESTAURA=false;
  try{ if(currentPage) renderPage(currentPage); }catch(e){}
  console.log('Restaurados:',_ap.length);
})();
"""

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

def idx(lista):
    return {str(i['id']): i for i in lista if isinstance(i, dict) and i.get('id') is not None}

def ref(rec):
    for k in ('folioPedido', 'folio', 'nombre', 'cliente', 'producto'):
        if rec and rec.get(k):
            return str(rec[k])[:40]
    return ''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('bueno'); ap.add_argument('actual'); ap.add_argument('items', nargs='+')
    ap.add_argument('-o', default='PEGAR_EN_CONSOLA.txt')
    a = ap.parse_args()
    B = cargar(a.bueno)
    C = cargar(a.actual)
    data = []
    for it in a.items:
        col, _, rid = it.partition(':')
        if not rid or col not in B:
            sys.exit('Formato invalido o coleccion inexistente: ' + it + ' (usa col:id)')
        buena = idx(B[col]).get(rid)
        if buena is None:
            sys.exit('El registro %s no existe en la foto BUENA; este script no borra ni crea desde cero.' % it)
        mala = idx(C.get(col, [])).get(rid)  # None si no existe ahora
        data.append({'c': col, 'id': buena['id'], 'ref': ref(buena), 'buena': buena, 'mala': mala})
    txt = (PLANTILLA.replace('__DATA__', json.dumps(data, ensure_ascii=True, separators=(',', ':')))
           .replace('__BUENO__', a.bueno.split('/')[-1]).replace('__ACTUAL__', a.actual.split('/')[-1]))
    open(a.o, 'w', encoding='utf-8').write(txt)
    print('Generado %s con %d registros. Pegalo en la consola (primero solo vista previa).' % (a.o, len(data)))

if __name__ == '__main__':
    main()
