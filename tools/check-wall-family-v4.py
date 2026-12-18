"""Audit native draft resolution and visible base-edge geometry; never approve runtime."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import hashlib,json, math
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/assets/wall-family-v3'
geom=json.loads((OUT/'wall-family-proposed-geometry.json').read_text())
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def test_geometry():
 specs=geom['assets']; tests=[]
 def check(name,cond):
  tests.append({'check':name,'result':'PASS' if cond else 'FAIL'})
 for aid,s in specs.items():
  check(aid+' native target 3x',s['source_target_min_visible_px']==[n*3 for n in s['projection_1x_bounds_px']])
  check(aid+' size 2x',s['span']==([20,4] if aid=='ht_cong_thanh_u' else [4,20] if aid=='ht_cong_thanh_v' else [4,4]))
  check(aid+' ground footprint',sum((r[2]-r[0])*(r[3]-r[1]) for r in s['foot'])==(32 if 'cong' in aid else 16))
  if 'opening' in s:
   a,b,c,d=s['opening']; check(aid+' 12x4 clear opening',(c-a)*(d-b)==48 and all(max(a,f[0])>=min(c,f[2]) or max(b,f[1])>=min(d,f[3]) for f in s['foot']))
 for aid,axis in [('ht_tuong_u','X'),('ht_tuong_v','Y')]:
  s=specs[aid]; offset=(4,0) if axis=='X' else (0,4)
  neg,pos=s['sockets']; check(aid+' adjacent sockets coincide',pos[1:]==[neg[1]+offset[0],neg[2]+offset[1]])
  gate=specs['ht_cong_thanh_'+('u' if axis=='X' else 'v')];g=gate['sockets'][1]
  offset=(12,0) if axis=='X' else (0,12)
  check(aid+' gate socket matches',g[1:]==[neg[1]+offset[0],neg[2]+offset[1]])
 return tests
def image_measure(aid,p):
 s=geom['assets'][aid]; wtarget,htarget=s['projection_1x_bounds_px']; mt=s['source_target_min_visible_px']
 im=Image.open(p).convert('RGBA');a=np.asarray(im)[:,:,3]; ys,xs=np.where(a>=128); l,r,t,b=int(xs.min()),int(xs.max()),int(ys.min()),int(ys.max());w=r-l+1;h=b-t+1
 scale=wtarget/w
 lines=[]
 for label,lo,hi,expected in [('left',.05,.43,math.degrees(math.atan(.5))),('right',.57,.95,-math.degrees(math.atan(.5)))]:
  xx=np.arange(int(l+lo*w),int(l+hi*w)); yy=np.array([np.where(a[:,x]>=128)[0].max() for x in xx]); m,c=np.polyfit(xx,yy,1)
  lines.append({'edge':label,'sample_source_x_px':[int(xx[0]),int(xx[-1])],'sample_count':int(len(xx)),'angle_deg':float(math.degrees(math.atan(m))),'expected_deg':expected,'absolute_angle_error_deg':float(abs(math.degrees(math.atan(m))-expected)),'max_fit_residual_px_1x':float(np.max(np.abs(yy-(m*xx+c)))*scale),'slope':float(m),'intercept':float(c)})
 m0,c0=lines[0]['slope'],lines[0]['intercept']; m1,c1=lines[1]['slope'],lines[1]['intercept'];ix=(c1-c0)/(m0-m1);iy=m0*ix+c0
 # Uniform width registration. Independently fit visible lower edges; compare extrapolated endpoints with
 # exact guide under front-vertex y alignment. This is not an observed hidden pivot or a full landmark proof.
 cx=(l+r)/2; expected_y=iy-wtarget/4/scale
 endpoints=[math.hypot((ix-cx)*scale,0),abs((m0*l+c0-expected_y)*scale),abs((m1*r+c1-expected_y)*scale)]
 crop=im.crop((l,t,r+1,b+1)); preview=crop.resize((wtarget,round(h*scale)),Image.Resampling.LANCZOS)
 # 3x inspection is a downsample of the native master, never an upsample of the 1x preview.
 big=crop.resize((wtarget*3,round(h*scale*3)),Image.Resampling.LANCZOS)
 for tag,img in [('1x',preview),('3x',big)]:
  bg=Image.new('RGB',img.size,'#39453c');bg.paste(img,(0,0),img)
  bg.save(OUT/'evidence'/f'{aid}-{tag}.jpg',quality=96,subsampling=0)
 # Measurement overlay at 1x using actual fit, red expected edges. Preserve master separately.
 canvas=Image.new('RGBA',(wtarget+48,round(h*scale)+55),'#39453c')
 canvas.alpha_composite(preview,(24,10));d=ImageDraw.Draw(canvas)
 xmid=24+(wtarget-1)/2; yf=10+(iy-t)*scale
 d.line([(24,yf-wtarget/4),(xmid,yf),(24+wtarget-1,yf-wtarget/4)],fill='#ff5353',width=1)
 for line in lines:
  x0,x1=line['sample_source_x_px']; y0=line['slope']*x0+line['intercept'];y1=line['slope']*x1+line['intercept']
  d.line([(24+(x0-l)*scale,10+(y0-t)*scale),(24+(x1-l)*scale,10+(y1-t)*scale)],fill='#63fff3',width=1)
 d.text((8,canvas.height-35),f'{aid} | 1x: red=guide, cyan=fit',fill='white')
 d.text((8,canvas.height-20),f'base endpoint error max {max(endpoints):.2f}px',fill='white')
 canvas.convert('RGB').save(OUT/'evidence'/f'{aid}-base-fit.jpg',quality=93)
 return {'asset':aid,'file':str(p.relative_to(OUT)),'sha256':digest(p),'canvas_px':list(im.size),'alpha_bbox_source_px':[l,t,r+1,b+1],'native_visible_px':[w,h],'target_visible_px_1x':[wtarget,htarget],'required_native_visible_px':mt,'native_dimension_check':'PASS' if w>=mt[0] and h>=mt[1] else 'FAIL','uniform_1x_scale_from_width':scale,'observed_visible_height_px_1x':h*scale,'height_delta_px_1x':h*scale-htarget,'base_edges':lines,'base_endpoint_delta_px_1x':endpoints,'base_angle_subcheck':'PASS' if all(x['absolute_angle_error_deg']<=1 for x in lines) else 'FAIL','base_endpoint_subcheck':'PASS' if max(endpoints)<=1 else 'FAIL','art_approval':'NOT_APPROVED','full_geo_and_runtime':'NOT_CHECKED','sizing_note':'Native dimension threshold only; overall sharpness and seam review pending. Fitted visible lower boundary is not full observed landmark evidence.'}
tests=test_geometry()
records=[]
for aid in geom['assets']:
 p=OUT/'drafts'/f'{aid}-v1.png'
 records.append(image_measure(aid,p) if p.exists() and aid in ('ht_tuong_u','ht_tuong_v') else {'asset':aid,'status':'GUIDE_ONLY; art not produced or measured','art_approval':'NOT_APPROVED'})
summary={'theoretical_geometry_checks':tests,'draft_art_checks':records,'scope':'Draft evidence only; no asset registered, no gameplay tested.'}
(OUT/'evidence'/'size-and-edge-results.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps({'theoretical_checks':len(tests),'theoretical_pass':sum(t['result']=='PASS' for t in tests),'drafts':[{k:r[k] for k in ['asset','native_visible_px','native_dimension_check','base_angle_subcheck','base_endpoint_subcheck','base_endpoint_delta_px_1x','height_delta_px_1x'] if k in r} for r in records]},indent=2))
assert all(t['result']=='PASS' for t in tests)
