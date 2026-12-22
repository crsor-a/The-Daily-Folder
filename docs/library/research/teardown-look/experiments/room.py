"""Dining room 12x9x4 m, z up, seen from inside. Voxel byte: high nibble material(1-15), low nibble shade 0-15."""
import numpy as np, ctypes, sys, time, json
R=np.random.default_rng(7)
PL,WOOD,DARK,CLOTH,CURT,BRASS,GLASSM,PORC,LEAF,FLAME,RUG,LEATH,FLOOR,STONE,FLOWER=range(1,16)
class Vol:
  def __init__(s,vx,size=(12,9,4)):
    s.vx=vx; s.n=tuple(int(round(d/vx)) for d in size); s.v=np.zeros(s.n[::-1],np.uint8)
    s.count=0
  def shade(s,shape,mat):
    return (mat<<4)|R.integers(0,16,shape,dtype=np.uint8)
  def put(s,lo,hi,f,mat):
    a=[max(0,int(np.floor(l/s.vx+1e-6))) for l in lo]; b=[min(n,int(np.ceil(h/s.vx-1e-6))) for h,n in zip(hi,s.n)]
    if any(q<=p for p,q in zip(a,b)): return
    if f is None: m=np.ones((b[2]-a[2],b[1]-a[1],b[0]-a[0]),bool)
    else:
      z,y,x=np.ogrid[a[2]:b[2],a[1]:b[1],a[0]:b[0]]; m=np.broadcast_to(f((x+.5)*s.vx,(y+.5)*s.vx,(z+.5)*s.vx),(b[2]-a[2],b[1]-a[1],b[0]-a[0]))
    t=s.v[a[2]:b[2],a[1]:b[1],a[0]:b[0]]
    if mat==0: t[m]=0
    else: t[m]=s.shade(int(m.sum()),mat)
  def box(s,lo,hi,mat): s.put(lo,hi,None,mat)
def cyl(cx,cy,r): return lambda x,y,z:(x-cx)**2+(y-cy)**2<r*r
def build(vx,relief=0.0):
  V=Vol(vx); X,Y,Z=12,9,4; T=.15; b=V.box
  b((0,0,0),(X,Y,.1),FLOOR); b((0,0,Z-.12),(X,Y,Z),PL)
  for lo,hi in [((0,0,0),(X,T,Z)),((0,Y-T,0),(X,Y,Z)),((0,0,0),(T,Y,Z)),((X-T,0,0),(X,Y,Z))]: b(lo,hi,PL)
  # wainscot with raised panels, dado and cornice
  for i in range(16):
    x=.15+i*.73
    for y0,y1,yy in ((T,T+.05,1),(Y-T-.05,Y-T,-1)):
      b((x,y0,.1),(x+.73,y1,1.1),WOOD)
      b((x+.1,y1-.025 if yy>0 else y0,.3),(x+.63,y1 if yy>0 else y0+.025,.95),0)
  for i in range(12):
    y=.15+i*.725
    b((T,y,.1),(T+.05,y+.725,1.1),WOOD); b((T+.025,y+.1,.3),(T+.05,y+.62,.95),0)
  for z,d,h in ((1.1,.08,.05),(.1,.07,.15),(3.7,.1,.06),(3.76,.16,.06),(3.82,.22,.06)):
    b((T,T,z),(X-T,T+d,z+h),DARK);b((T,Y-T-d,z),(X-T,Y-T,z+h),DARK);b((T,T,z),(T+d,Y-T,z+h),DARK);b((X-T-d,T,z),(X-T,Y-T,z+h),DARK)
  # ceiling beams
  for i in range(1,6): b((i*2-.1,T,3.62),(i*2+.1,Y-T,3.9),DARK)
  for i in range(1,4): b((T,i*2.25-.08,3.68),(X-T,i*2.25+.08,3.9),DARK)
  # window wall at y=Y: 4 tall windows with mullions + curtains
  for i in range(4):
    x=1.0+i*2.75; b((x,Y-T-.06,.4),(x+1.9,Y,3.4),0)
    for k in range(4): b((x+k*.6,Y-.1,.4),(x+k*.6+.05,Y-.05,3.4),DARK)
    for k in range(4): b((x,Y-.1,.4+k*.98),(x+1.9,Y-.05,.45+k*.98),DARK)
    b((x-.1,Y-T-.2,3.42),(x+2.0,Y-T-.1,3.5),BRASS)
    for sx in (x-.15,x+1.6):
      V.put((sx,Y-T-.32,.12),(sx+.45,Y-T-.02,3.45),lambda xx,yy,zz,sx=sx: np.abs(yy-(Y-T-.17)-.07*np.sin(xx*48)-.02*np.sin(zz*3+xx*9))<.03,CURT)
  # rug
  b((1.5,1.5,.1),(10.5,7.5,.12),RUG)
  # tables with cloth, chairs, settings
  for ty in (2.4,5.9):
    for tx in (2.4,6.0,9.6):
      V.put((tx-.75,ty-.75,.3),(tx+.75,ty+.75,.86),lambda x,y,z,tx=tx,ty=ty:(lambda r,a:((r<.6)&(z>.83)&(z<.86))|((np.abs(r-(.61+(.86-z)*.12*(1+.6*np.sin(a*14))))<.015+.0*z)&(z<.86)))(np.hypot(x-tx,y-ty),np.arctan2(y-ty,x-tx)),CLOTH)
      V.put((tx-.1,ty-.1,.1),(tx+.1,ty+.1,.83),cyl(tx,ty,.06),DARK); V.put((tx-.3,ty-.3,.1),(tx+.3,ty+.3,.18),cyl(tx,ty,.28),DARK)
      V.put((tx-.05,ty-.05,.86),(tx+.05,ty+.05,1.0),cyl(tx,ty,.035),BRASS);V.put((tx-.03,ty-.03,1.0),(tx+.03,ty+.03,1.2),cyl(tx,ty,.015),PORC);V.put((tx-.03,ty-.03,1.2),(tx+.03,ty+.03,1.24),cyl(tx,ty,.01),FLAME)
      V.put((tx+.1,ty-.12,.86),(tx+.35,ty+.13,1.3),lambda x,y,z,tx=tx,ty=ty:(x-tx-.22)**2+(y-ty)**2<np.where(z<1.05,.05,.012)**2,PORC)
      V.put((tx+.0,ty-.2,1.05),(tx+.45,ty+.2,1.4),lambda x,y,z,tx=tx,ty=ty:((x-tx-.22)**2+(y-ty)**2+(z-1.22)**2<.17**2)&(np.sin(x*90+z*40)*np.sin(y*80+x*30)*np.sin(z*85+y*30)>.25),FLOWER)
      for q in range(4):
        a=q*np.pi/2+.4; c,s_=np.cos(a),np.sin(a); px,py=tx+.42*c,ty+.42*s_
        V.put((px-.14,py-.14,.86),(px+.14,py+.14,.885),lambda x,y,z,px=px,py=py:(lambda r:(r<.13)&((z<.873)|(r>.09)))(np.hypot(x-px,y-py)),PORC)
        gx,gy=tx+.36*np.cos(a+.5),ty+.36*np.sin(a+.5)
        V.put((gx-.05,gy-.05,.86),(gx+.05,gy+.05,1.06),lambda x,y,z,gx=gx,gy=gy:(lambda r:np.where(z<.97,r<np.where(z<.87,.03,.007),np.abs(r-.035)<.007))(np.hypot(x-gx,y-gy)),GLASSM)
        cx,cy=tx+1.0*c,ty+1.0*s_
        def rot(f): 
          return lambda x,y,z,c=c,s_=s_,cx=cx,cy=cy: f((x-cx)*c+(y-cy)*s_,-(x-cx)*s_+(y-cy)*c,z)
        V.put((cx-.36,cy-.36,.1),(cx+.36,cy+.36,.48),rot(lambda u,v,z:(np.abs(np.abs(u)-.2)<.022)&(np.abs(np.abs(v)-.2)<.022)),WOOD)
        V.put((cx-.36,cy-.36,.44),(cx+.36,cy+.36,.56),rot(lambda u,v,z:((np.abs(u)/.24)**4+(np.abs(v)/.24)**4+(np.abs(z-.5)/.055)**4)<1),LEATH)
        V.put((cx-.45,cy-.45,.5),(cx+.45,cy+.45,1.08),rot(lambda u,v,z:(np.abs(u-(.21+(z-.5)*.15+.05*(1-(v/.24)**2)))<.025)&(np.abs(v)<.23*np.sqrt(np.clip(1-((z-.75)/.34)**4,0,1)))),LEATH)
  # chandeliers
  for cx in (4,8):
    cy=4.5
    V.put((cx-.02,cy-.02,2.7),(cx+.02,cy+.02,3.7),cyl(cx,cy,.015),BRASS)
    V.put((cx-.7,cy-.7,2.55),(cx+.7,cy+.7,2.75),lambda x,y,z,cx=cx:(np.hypot(x-cx,y-cy)-.6)**2+(z-2.65)**2<.025**2,BRASS)
    for k in range(4):
      if k%2: b((cx-.6,cy-.012,2.64),(cx+.6,cy+.012,2.66),BRASS)
      else: b((cx-.012,cy-.6,2.64),(cx+.012,cy+.6,2.66),BRASS)
    for k in range(12):
      a=k*np.pi/6; px,py=cx+.6*np.cos(a),cy+.6*np.sin(a)
      V.put((px-.03,py-.03,2.67),(px+.03,py+.03,2.82),cyl(px,py,.02),PORC); V.put((px-.03,py-.03,2.82),(px+.03,py+.03,2.86),cyl(px,py,.012),FLAME)
  # sideboard with bottles, fireplace, frames, plants
  b((.2,3.0,.1),(.75,6.0,1.0),DARK); 
  for k in range(4): b((.72,3.1+k*.72,.2),(.75,3.72+k*.72,.9),WOOD)
  for k in range(24):
    px,py=.35+.2*(k%2),3.15+k*.115; h=.2+.1*((k*7)%5)/5
    V.put((px-.05,py-.05,1.0),(px+.05,py+.05,1.0+h+.12),lambda x,y,z,px=px,py=py,h=h:np.hypot(x-px,y-py)<np.where(z<1+h,.04,.015),GLASSM)
  b((X-.75,3.4,.1),(X-.15,5.6,1.5),STONE); b((X-.8,3.8,.1),(X-.2,5.2,1.1),0); b((X-.85,3.25,1.5),(X-.15,5.75,1.6),STONE)
  for (yy,zz) in ((1.5,2.2),(7.2,2.2),(4.5,2.6)):
    b((X-.2,yy-.5,zz-.4),(X-.15,yy+.5,zz+.4),BRASS); b((X-.2,yy-.43,zz-.33),(X-.17,yy+.43,zz+.33),RUG)
  for (px,py) in ((.8,.8),(11.2,.8),(11.2,8.2),(.8,8.2)):
    V.put((px-.25,py-.25,.1),(px+.25,py+.25,.6),lambda x,y,z,px=px,py=py:np.hypot(x-px,y-py)<.16+.12*(z-.1),STONE)
    for k in range(60):
      a=R.uniform(0,6.28);r=R.uniform(.1,.42);h=R.uniform(.7,1.9);lx,ly=px+r*np.cos(a)*.8,py+r*np.sin(a)*.8
      V.put((lx-.1,ly-.1,h-.1),(lx+.1,ly+.1,h+.1),lambda x,y,z,lx=lx,ly=ly,h=h,a=a:(((x-lx)*np.cos(a)+(y-ly)*np.sin(a))/.09)**2+(((y-ly)*np.cos(a)-(x-lx)*np.sin(a))/.04)**2+((z-h-.3*((x-lx)*np.cos(a)+(y-ly)*np.sin(a)))/max(.008,vx*.55))**2<1,LEAF)
  if relief:  # rough stone/plaster: knock out random surface voxels of plaster and stone
    v=V.v; m=((v>>4)==PL)|((v>>4)==STONE); air=v==0; near=np.zeros_like(air)
    for ax in range(3):
      near|=np.roll(air,1,ax)|np.roll(air,-1,ax)
    v[m&near&(R.random(v.shape,dtype=np.float32)<relief)]=0
  return V
L=ctypes.CDLL(__file__.replace('room.py','mesh.so')); L.greedy.restype=ctypes.c_long
KG=np.ones(256,np.uint8); KM=(np.arange(256)>>4).astype(np.uint8); KF=np.arange(256).astype(np.uint8);KF[255]=254
K4=((np.arange(256)>>2)+1).astype(np.uint8)
def greedy(v,key,hidden=0,maxlen=30000,want=False):
  v=np.ascontiguousarray(v); N=(ctypes.c_int*3)(*v.shape[::-1]); f=ctypes.c_long()
  cap=40_000_000 if want else 0
  if want:
    f0=L.greedy(v.ctypes.data_as(ctypes.c_void_p),N,key.ctypes.data_as(ctypes.c_void_p),hidden,maxlen,None,ctypes.c_long(0),ctypes.byref(f)); cap=f0
  out=np.zeros((max(cap,1),8),np.int16)
  n=L.greedy(v.ctypes.data_as(ctypes.c_void_p),N,key.ctypes.data_as(ctypes.c_void_p),hidden,maxlen,out.ctypes.data_as(ctypes.c_void_p),ctypes.c_long(cap),ctypes.byref(f))
  return n,f.value,out[:cap]
if __name__=='__main__':
  for rel in (0,.08):
    for vx in (.1,.05,.025,.02,.01):
      if rel and vx==.01: pass
      t=time.time();V=build(vx,rel);tb=time.time()-t
      r={'relief':rel,'cm':vx*100,'dims':V.n,'Mvox':round(V.v.size/1e6,2),'solid%':round(100*float((V.v>0).mean()),1)}
      t=time.time()
      for nm,k,h in (('geom',KG,1),('mat_nohidden',KM,0),('mat_hidden',KM,1),('mat+4shades',K4,0),('mat+16shades',KF,0)):
        n,f,_=greedy(V.v,k,h); r['tris_'+nm]=2*n
      r['faces']=f; r['tris_culled']=2*f; r['s']=(round(tb,1),round(time.time()-t,1)); r['area_m2']=round(f*vx*vx)
      print(json.dumps(r),flush=True)
