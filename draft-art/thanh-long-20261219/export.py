"""Technical texture projection and draft measurements; original art unchanged."""
from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,shutil
p=Path(__file__).resolve().parent
tiles=p/'tiles'; tiles.mkdir(exist_ok=True)
props=[]
geo=json.loads((p/'geometry-proposal.json').read_text())
prev=p.parent/'remaining-v4'
for r in json.loads((p/'prior-six-review.json').read_text()):
    if not (p/'masters'/Path(r['source']).name).exists(): shutil.copy2(prev/r['source'],p/'masters'/Path(r['source']).name)
    r['source']='masters/'+Path(r['source']).name
    r['collider']=[{'type':'rect','x':-r['w']/2,'y':-r['d']/2,'w':r['w'],'h':r['d']}]
    if 'tung' in r['id']: r['collider']=[{'type':'circle','x':0,'y':0,'r':.65}]
    props.append(r)
for r in geo:
    if r['kind'] in ('material','medallion'):continue
    f=p/'masters'/f"{r['id']}.png";f=f if f.exists() else p/'rejected'/f.name;im=Image.open(f).convert('RGBA');a=np.asarray(im)[:,:,3];ys,xs=np.where(a>=128)
    l,t,rr,b=xs.min(),ys.min(),xs.max()+1,ys.max()+1;vw,vh=rr-l,b-t
    s=min(r['targetRender1xPx'][0]/vw,r['targetRender1xPx'][1]/vh)
    # For masonry the nearest lower vertex locates the coordinate-origin projection;
    # organic anchors are visual estimates, not measured trunk/rock geometry.
    front=(r['w']-r['d'])*16
    fronty=(r['w']+r['d'])*8
    anchorX=(l+rr)/2
    if r['kind'] in ('wall','tower'):
        near=xs[ys>=b-4]; anchorX=np.median(near)-front/s
    anchorY=b-fronty/s
    if r['kind'] in ('organic','prop'):
        anchorY=b-min(fronty,vh*s*.14)/s
        if r['id']=='tl_flag':
            near=xs[ys>=b-8];anchorX=np.median(near)
    partial=float(np.mean((a>0)&(a<128)))
    coll=[]
    if r['kind'] in ('wall','tower'):
        coll=[dict(type='rect',x=-r['w']/2,y=-r['d']/2,w=r['w'],h=r['d'])]
    if r['id'] in ['tl_rock_tall','tl_rock_low','tl_flag','tl_tree_blossom','tl_pine_small']:
        rx,ry=r['w']*.42,r['d']*.42
        if 'tree' in r['id'] or 'pine' in r['id']:rx=ry=.34 if 'pine' in r['id'] else .56
        coll=[dict(type='ellipse',x=0,y=0,rx=rx,ry=ry)]
    edges=[]
    if r['kind'] in ('wall','tower'):
        for lo,hi in [(l+vw*.10,l+vw*.20),(l+vw*.40,l+vw*.8)]:
            X=np.arange(int(lo),int(hi)); Y=np.array([np.where(a[:,i]>=128)[0][-1] for i in X]);m,c=np.polyfit(X,Y,1);angle=np.degrees(np.arctan(m))
            edges.append(dict(rangePx=[int(lo),int(hi)],slope=float(m),angle=float(angle),deviationDeg=float(abs(abs(angle)-26.565)),rms1x=float(np.sqrt(np.mean((Y-(m*X+c))**2))*s)))
    r.update(source=str(f.relative_to(p)),canvasPx=list(im.size),visibleNativePx=[int(vw),int(vh)],alphaBoundsPx=[int(l),int(t),int(rr),int(b)],lowAlphaFraction=partial,
             native3xTargetPass=bool(vw>=r['nativeMinPx'][0] and vh>=r['nativeMinPx'][1]),
             native3xActualRenderPass=bool(s<=1/3),
             renderCanvasPx1x=[im.width*s,im.height*s],renderVisiblePx1x=[vw*s,vh*s],anchorNormalized=[float(anchorX/im.width),float(anchorY/im.height)],
             collider=coll,groundEdgeDiagnostic=edges,status='HOLD',release='Draft: manual concept match, alpha/foot anchor, occlusion, in-game acceptance not established',sourceSha256=hashlib.sha256(f.read_bytes()).hexdigest())
    if r['id']=='tl_flag':r['release']+='; extensive translucent alpha outside solid sprite'
    if r['id']=='tl_grass_tuft':r['release']+='; soft green alpha halo needs review'
    props.append(r)
# Pixel-exact diamond raster. Half-open cell coverage prevents seams at shared edges.
def coords(n=1):
    W,H=192*n,96*n;Y,X=np.mgrid[0:H,0:W];u=(X+.5-W/2)/W+(Y+.5)/H;v=(Y+.5)/H-(X+.5-W/2)/W
    return u,v,(u>=0)&(u<1)&(v>=0)&(v<1)
def sample(arr,u,v,periodic=True):
    h,w,_=arr.shape
    x=u*w-.5;y=v*h-.5
    if not periodic:x=x.clip(0,w-1);y=y.clip(0,h-1)
    xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);dx=(x-xi)[...,None];dy=(y-yi)[...,None]
    p00=arr[yi%h,xi%w];p10=arr[yi%h,(xi+1)%w];p01=arr[(yi+1)%h,xi%w];p11=arr[(yi+1)%h,(xi+1)%w]
    return np.uint8(np.round((p00*(1-dx)+p10*dx)*(1-dy)+(p01*(1-dx)+p11*dx)*dy).clip(0,255))
def rgba(rgb,a):return np.dstack([rgb,np.uint8(a)*255])
def write(name,rgb,a):Image.fromarray(rgba(rgb,a),'RGBA').save(tiles/(name+'.png'))
def src(id):return np.array(Image.open(p/'masters'/f'{id}.png').convert('RGB'))
u,v,a=coords()
g=src('tl_ground_grass');g=np.concatenate([g,g[:,::-1]],axis=1);g=np.concatenate([g,g[::-1]],axis=0)
for y in range(4):
    for x in range(4):write(f'grass_{x}_{y}',sample(g,(x+u)/4,(y+v)/4),a)
s=src('tl_ground_paving')
for y in range(10):
    for x in range(10):write(f'paving_{x}_{y}',sample(s,(x+u)/10,(y+v)/10),a)
# separate trim layers, use stone sample. Border is flat contiguous with floor, no collider.
edges={'xp':1-u,'xn':u,'yp':1-v,'yn':v}
stone=sample(s,(u+2)/10,(v+2)/10).astype(float)
for key,d in edges.items():
    shade=np.where(d<.022,.77,np.where(d<.12,1.09,.83))
    write('trim_'+key,np.uint8((stone*shade[...,None]).clip(0,255)),a&(d<.15))
# 4 corner variants each outer and inner (inner is short corner cap).
for X in ('xp','xn'):
    for Y in ('yp','yn'):
        d=np.minimum(edges[X],edges[Y]); shade=np.where(d<.022,.77,np.where(d<.12,1.09,.83));rgb=np.uint8((stone*shade[...,None]).clip(0,255))
        write('trim_outer_'+X+'_'+Y,rgb,a&(d<.15))
        write('trim_inner_'+X+'_'+Y,rgb,a&(edges[X]<.15)&(edges[Y]<.15))
m=src('tl_plaza_dragon'); U,V,A=coords(6);write('plaza_dragon_6x6',sample(m,U,V,False),A)
for y in range(6):
    for x in range(6):write(f'plaza_{x}_{y}',sample(m,(x+u)/6,(y+v)/6,False),a)
# Coverage check: exact pixel offset on x/y grid, no interior overdraw, 4x4 coverage area.
cov=np.zeros((96*4,192*4),np.uint8)
for x in range(4):
    for y in range(4):
        px=96*(3+x-y);py=48*(x+y);cov[py:py+96,px:px+192]+=a
_,_,full=coords(4)
coverage={'individualDiamondPixels':int(a.sum()),'assembled4x4Exact':bool(np.array_equal(cov,full.astype(np.uint8))),
          'overlapPixels':int((cov>1).sum()),'gapPixels':int(((cov==0)&full).sum()),'exportedPngs':len(list(tiles.glob('*.png')))}
(p/'evidence'/'asset-review.json').write_text(json.dumps(props,ensure_ascii=False,indent=2))
(p/'evidence'/'tile-coverage.json').write_text(json.dumps(coverage,indent=2))
print(coverage)
for r in props: print(r['id'],r.get('native3xTargetPass'),r.get('native3xActualRenderPass'),r.get('lowAlphaFraction'))
