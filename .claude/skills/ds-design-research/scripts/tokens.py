"""Resolve DS tokens to values and compute WCAG contrast.

  python3 tokens.py resolve packages/tokens/dist/css/base.tokens.css '--ds-toast-.*-color-.*'
  python3 tokens.py contrast '#000739' '#ffaca6' '#fae052'   # first colour against each of the rest
"""
import re,sys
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
def lum(h):
    h=h.lstrip('#'); r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    r=[c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4 for c in r]
    return .2126*r[0]+.7152*r[1]+.0722*r[2]
def cr(a,b):
    a,b=lum(a),lum(b); 
    if a<b:a,b=b,a
    return round((a+.05)/(b+.05),1)
if __name__=='__main__':
    if sys.argv[1]=='contrast':
        for b in sys.argv[3:]: print(sys.argv[2],'on',b,'=',cr(sys.argv[2],b))
    else:
        d=load(sys.argv[2])
        for k in sys.argv[3:]:
            for kk in sorted(d):
                if re.fullmatch(k,kk): print(kk,'=',res(d,d[kk]))
    assert cr('#000000','#ffffff')==21.0
