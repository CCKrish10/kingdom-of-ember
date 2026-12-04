import math
N=40
C=dict(K='#24101c',G='#ffd84a',g='#c8861a',r='#e0303a',D='#7a1e2a',d='#521220',Y='#fff4b0',O='#ffa23a',R='#e8452a',
       w='#ffffff',S='#d6cfe2',s='#a69cbc',t='#6e6484',L='#f2f6ff',l='#a8b4c8',m='#6c7890',B='#7a4a2a',b='#4e2e1a',V='#3a2a40')
class Layer:
    def __init__(s): s.p={}
    def set(s,x,y,c):
        if 0<=x<N and 0<=y<N: s.p[(x,y)]=c
    def rect(s,x0,y0,x1,y1,c):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1): s.set(x,y,c)
    def seg(s,a,b,r,c):
        (ax,ay),(bx,by)=a,b; dx,dy=bx-ax,by-ay; L2=dx*dx+dy*dy
        for y in range(N):
            for x in range(N):
                px,py=x+.5,y+.5; t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/(L2 or 1)))
                if math.hypot(px-ax-t*dx,py-ay-t*dy)<=r: s.set(x,y,c)
    def flame(s,cx,top,bot,W0,col,sway=1.2,ph=0):
        for y in range(top,bot+1):
            t=(y-top)/max(1,bot-top)
            hw=W0*(t/0.65)**1.1 if t<0.65 else W0*math.sqrt(max(0,1-((t-0.65)/0.37)**2))
            o=math.sin(t*3.2+ph)*sway*(1-t)
            for x in range(N):
                if abs(x+.5-(cx+o))<=hw: s.set(x,y,col)
    def fire(s,cx,top,bot,W0,sway=1.2,ph=0):
        h=bot-top
        s.flame(cx,top,bot,W0,'R',sway,ph); s.flame(cx,top+int(h*.25),bot,W0*.68,'O',sway,ph); s.flame(cx,top+int(h*.5),bot-1,W0*.38,'Y',sway,ph)
def outline(L):
    out=Layer(); out.p=dict(L.p)
    for (x,y) in L.p:
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+dx,y+dy)
            if q not in L.p and 0<=q[0]<N and 0<=q[1]<N: out.p[q]='K'
    return out
def compose(layers, embers=()):
    g={}
    for L in layers: g.update(outline(L).p)
    for x,y,c in embers:
        if (x,y) not in g: g[(x,y)]=c
    return g
def svg(g,path):
    rects=[]
    for y in range(N):
        x=0
        while x<N:
            c=g.get((x,y))
            if c is None: x+=1; continue
            s0=x
            while x<N and g.get((x,y))==c: x+=1
            rects.append(f'<rect x="{s0}" y="{y}" width="{x-s0}" height="1" fill="{C[c]}"/>')
    open(path,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" width="{N*8}" height="{N*8}" shape-rendering="crispEdges"><title>Kingdom of Ember</title>{"".join(rects)}</svg>\n')
def sword(L,hilt,tip,guard_half=4):
    (hx,hy),(tx,ty)=hilt,tip; d=math.hypot(tx-hx,ty-hy); ux,uy=(tx-hx)/d,(ty-hy)/d
    gx,gy=hx+ux*4,hy+uy*4
    L.seg((gx,gy),(tx,ty),1.5,'l'); L.seg((gx,gy),(tx-ux*1,ty-uy*1),0.6,'L')
    L.seg((hx,hy),(gx,gy),1.0,'B')
    L.seg((gx-uy*guard_half,gy+ux*guard_half),(gx+uy*guard_half,gy-ux*guard_half),1.0,'G')
    L.seg((hx-ux*.5,hy-uy*.5),(hx-ux*.5,hy-uy*.5),1.3,'G')
def big_sword(L,hilt,tip,guard_half=6):
    (hx,hy),(tx,ty)=hilt,tip; d=math.hypot(tx-hx,ty-hy); ux,uy=(tx-hx)/d,(ty-hy)/d
    gx,gy=hx+ux*5.5,hy+uy*5.5
    # blade: straight edges that taper to a sharp point, two-tone bevel so it reads as an edge
    Lb=math.hypot(tx-gx,ty-gy); W=2.4; T=10.0
    for y in range(N):
        for x in range(N):
            px_,py_=x+.5-gx,y+.5-gy
            al=px_*ux+py_*uy; pe=-px_*uy+py_*ux
            if al<-0.5 or al>Lb: continue
            w=W if al<Lb-T else W*(Lb-al)/T
            if abs(pe)>w: continue
            if w-abs(pe)<0.9 and al<Lb-T*0.6: c='m'
            elif pe<0: c='L'
            else: c='l'
            L.set(x,y,c)
    L.seg((hx,hy),(gx,gy),1.6,'B')
    L.seg((gx-uy*guard_half,gy+ux*guard_half),(gx+uy*guard_half,gy-ux*guard_half),1.7,'G')
    L.seg((gx-uy*guard_half,gy+ux*guard_half),(gx+uy*guard_half,gy-ux*guard_half),0.6,'g')
    L.seg((hx-ux*.8,hy-uy*.8),(hx-ux*.8,hy-uy*.8),2.0,'G'); L.set(int(gx),int(gy),'r')
