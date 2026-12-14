"""Resolve DS tokens to values and compute WCAG contrast.

  python3 tokens.py resolve packages/tokens/dist/css/base.tokens.css '--ds-toast-.*-color-.*'
  python3 tokens.py contrast '#000739' '#ffaca6' 'rgb(250, 224, 82)'   # first colour against each of the rest
  python3 tokens.py contrast --min 3 '#656ea8' '#ffffff'                # threshold: default 4.5 and 3

Colours: #rgb, #rrggbb, rgb(), rgba(). A ratio is floored to two decimals, never rounded up.
"""
import math,re,sys
def load(f):
    d={}
    for k,v in re.findall(r'(--[a-z0-9-]+):\s*([^;]+);',open(f).read()): d[k]=v.strip()
    return d
def res(d,v,n=0):
    while n<20:
        m=re.search(r'var\((--[a-z0-9-]+)\)',v)
        if not m: break
        v=v.replace(m.group(0),d.get(m.group(1),'?'+m.group(1))); n+=1
    return v
def rgb(c):
    c=c.strip().lower()
    m=re.fullmatch(r'#([0-9a-f]{3}|[0-9a-f]{6})',c)
    if m:
        h=m.group(1)
        if len(h)==3: h=''.join(x*2 for x in h)
        return [int(h[i:i+2],16) for i in (0,2,4)],1.0
    m=re.fullmatch(r'rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)',c)
    if m:
        a=m.group(4)
        a=1.0 if a is None else float(a[:-1])/100 if a.endswith('%') else float(a)
        return [float(m.group(i)) for i in (1,2,3)],a
    raise ValueError(f'not a colour: {c}')
def lum(c):
    r=[v/255 for v in c]
    r=[v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in r]
    return .2126*r[0]+.7152*r[1]+.0722*r[2]
def cr(a,b):
    (a,aa),(b,ba)=rgb(a),rgb(b)
    if aa!=1 or ba!=1: return None
    a,b=lum(a),lum(b)
    if a<b:a,b=b,a
    return math.floor((a+.05)/(b+.05)*100)/100
if __name__=='__main__':
    if sys.argv[1]=='contrast':
        args=sys.argv[2:]; mins=[4.5,3]
        if args[0]=='--min': mins=[float(args[1])]; args=args[2:]
        for b in args[1:]:
            r=cr(args[0],b)
            if r is None: print(args[0],'on',b,'= alpha, not computed'); continue
            print(args[0],'on',b,'=',f'{r:.2f}',' '.join(f"{'PASS' if r>=m else 'FAIL'} {m:g}" for m in mins))
    else:
        d=load(sys.argv[2])
        for k in sys.argv[3:]:
            for kk in sorted(d):
                if re.fullmatch(k,kk): print(kk,'=',res(d,d[kk]))
    assert cr('#000000','#ffffff')==21.0
