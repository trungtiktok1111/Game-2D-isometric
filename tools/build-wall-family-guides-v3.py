"""Exact orthographic 2D construction guides (not game art or approved geometry)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, math
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/assets/wall-family-v3'
S=3
SIZE_FACTOR=2
# coordinate unit: ground cell; z: screen pixels at the actual city scale
TOP=148; CAP=158; MERLON=174
def rect(x0,y0,x1,y1,z0,z1,role='stone'):
 return {'box':[x0,y0,x1,y1,z0,z1],'role':role}
def rotate(box):
 x0,y0,x1,y1,z0,z1=box['box']
 return dict(box,box=[-y1,x0,-y0,x1,z0,z1])
def make_wall_x():
 parts=[rect(-1,-1,1,1,0,TOP)]
 # both crenellated rail bands on the two sides; end half-merlons meet cleanly at sockets
 for y0,y1 in [(-1,-.75),(.75,1)]:
  parts.append(rect(-1,y0,1,y1,TOP,CAP,'cap'))
  for x0,x1 in [(-1,-.75),(-.25,.25),(.75,1)]:
   parts.append(rect(x0,y0,x1,y1,CAP,MERLON,'cap'))
 return parts
def corner():
 p=[rect(-1,-1,1,1,0,TOP)]
 # canonical sockets on +X and +Y; no transverse rail blocking those exits
 strips=[(-1,-1,1,-.75),(-1,-.75,-.75,1),(.75,.75,1,1)]
 for x0,y0,x1,y1 in strips:p.append(rect(x0,y0,x1,y1,TOP,CAP,'cap'))
 for a,b in [(-1,-.75),(-.25,.25),(.75,1)]:
  p.append(rect(a,-1,b,-.75,CAP,MERLON,'cap'))
  if a>=-.75:p.append(rect(-1,a,-.75,b,CAP,MERLON,'cap'))
 p.append(rect(.75,.75,1,1,CAP,MERLON,'cap'))
 return p
def tower():
 p=[rect(-1,-1,1,1,0,TOP),rect(-1,-1,1,1,TOP,CAP,'cap'),rect(-.82,-.82,.82,.82,CAP,218,'tower'),rect(-1,-1,1,1,218,228,'cap')]
 # top battlements: perimeter; one layer and corner posts, no overlapping rectangles
 for x,y in [(-1,-1),(-1,.75),(.75,-1),(.75,.75)]:
  p.append(rect(x,y,x+.25,y+.25,228,246,'cap'))
 for x in [-.25]:
  for y in [-1,.75]:p.append(rect(x,y,x+.5,y+.25,228,246,'cap'))
 for y in [-.25]:
  for x in [-1,.75]:p.append(rect(x,y,x+.25,y+.5,228,246,'cap'))
 return p
def gate_x():
 # full 6-cell opening; piers occupy the adjoining existing wall/tower locations.
 # Beam bottom is 126 above grade. Geometry has no foot within the entrance.
 p=[rect(-5,-1,-3,1,0,TOP),rect(3,-1,5,1,0,TOP),
 rect(-5,-1,5,1,126,TOP,'stone'),
 rect(-5,-1,5,1,TOP,CAP,'cap'),
 rect(-4.65,-.75,4.65,.75,CAP,192,'wood'),
 rect(-5,-1,5,1,192,200,'roof')]
 return p
specs={
 'ht_tuong_u':dict(parts=make_wall_x(),span=[2,2],yaw=0,sockets=[['X-',-1,0],['X+',1,0]],foot=[[-1,-1,1,1]],description='straight X axis, open rampart along X'),
 'ht_tuong_v':dict(parts=[rotate(b) for b in make_wall_x()],span=[2,2],yaw=90,sockets=[['Y-',0,-1],['Y+',0,1]],foot=[[-1,-1,1,1]],description='straight Y axis, open rampart along Y'),
 'ht_tuong_goc':dict(parts=corner(),span=[2,2],yaw=0,sockets=[['X+',1,0],['Y+',0,1]],foot=[[-1,-1,1,1]],description='right angle connects positive X and positive Y; other orientations not created yet'),
 'ht_thap_tuong':dict(parts=tower(),span=[2,2],yaw=0,sockets=[['X-',-1,0],['X+',1,0],['Y-',0,-1],['Y+',0,1]],foot=[[-1,-1,1,1]],description='tower on 2 by 2 blocked square; common face at wall base and cap, no claim of walkable top'),
 'ht_cong_thanh_u':dict(parts=gate_x(),span=[10,2],yaw=0,sockets=[['X-',-5,0],['X+',5,0]],foot=[[-5,-1,-3,1],[3,-1,5,1]],opening=[-3,-1,3,1],description='gate X, six clear cells between piers, 126px overhead underside; piers replace existing adjoining towers only after migration'),
 'ht_cong_thanh_v':dict(parts=[rotate(b) for b in gate_x()],span=[2,10],yaw=90,sockets=[['Y-',0,-5],['Y+',0,5]],foot=[[-1,-5,1,-3],[-1,3,1,5]],opening=[-1,-3,1,3],description='gate Y, six clear cells between piers, 126px overhead underside; piers replace existing adjoining towers only after migration'),
}
# Double the normalized legacy module in world space, not the old (incorrect) raster rectangle.
for s in specs.values():
 for part in s['parts']:part['box']=[x*SIZE_FACTOR for x in part['box']]
 for k in ['span','opening']:
  if k in s:s[k]=[x*SIZE_FACTOR for x in s[k]]
 s['foot']=[[x*SIZE_FACTOR for x in box] for box in s['foot']]
 s['sockets']=[[name,x*SIZE_FACTOR,y*SIZE_FACTOR] for name,x,y in s['sockets']]
 s['description'] = s['description'].replace('2 by 2','4 by 4').replace('six clear cells','twelve clear cells').replace('126px','252px') + '; geometry multiplied 2x in all three dimensions; draft needs map migration'
def xyz(p):x,y,z=p;return (32*(x-y),16*(x+y)-z)
def vertices(b):
 x0,y0,x1,y1,z0,z1=b['box'];return [(x,y,z) for x in [x0,x1] for y in [y0,y1] for z in [z0,z1]]
COL={'stone':('#95968e','#777a73','#646960'),'cap':('#a6aaa0','#898d82','#74796e'),'tower':('#929488','#6f746b','#596159'),'wood':('#9c7257','#835c47','#644838'),'roof':('#65756e','#50635c','#41554d')}
def draw(id_,s):
 verts=[xyz(v) for b in s['parts'] for v in vertices(b)]
 # simple hipped roof guide: exact ridge and straight lower edge in the same world axes
 roof=[] 
 if id_.startswith('ht_cong'):
  roof=[(-5,-1,200),(5,-1,200),(5,1,200),(-5,1,200),(-4.3,0,226),(4.3,0,226)]
  if s['yaw']==90:roof=[(-y,x,z) for x,y,z in roof]
  roof=[tuple(c*SIZE_FACTOR for c in p) for p in roof]
  verts.extend(map(xyz,roof))
 lo=(math.floor(min(p[0] for p in verts)),math.floor(min(p[1] for p in verts)))
 hi=(math.ceil(max(p[0] for p in verts)),math.ceil(max(p[1] for p in verts)))
 ox,oy= -lo[0]+12,-lo[1]+12
 W,H=hi[0]-lo[0]+24,hi[1]-lo[1]+24
 im=Image.new('RGB',(W*S,H*S),'#dcded8'); d=ImageDraw.Draw(im)
 def pt(p):x,y=xyz(p);return ((x+ox)*S,(y+oy)*S)
 def poly(ps,col):
  pts=list(map(pt,ps));d.polygon(pts,fill=col);d.line(pts+[pts[0]],fill='#424c44',width=2)
 def box(b):
  x0,y0,x1,y1,z0,z1=b['box'];t,l,r=COL[b['role']]
  poly([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)],l)
  poly([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],r)
  poly([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],t)
 # ordered by height bands within the structure, then local depth of like-level pieces.
 for b in sorted(s['parts'],key=lambda b:(b['box'][4],sum(b['box'][:4]))):box(b)
 if roof:
  a,b,c,e,f,g=roof
  if s['yaw']==0: 
   poly([b,c,g],'#4b6159');poly([c,e,f,g],'#687d71')
  else:
   poly([a,b,g,f],'#4b6159');poly([b,c,g],'#687d71')
 # record exact projected base vertices separately from raster guide. Full geometry is supplied by boxes.
 s.update(guide_file=f'guides/{id_}-guide.png',guide_scale=S,guide_canvas_px=list(im.size),projection_1x_bounds_px=[hi[0]-lo[0],hi[1]-lo[1]],guide_anchor_px_1x=[ox,oy],projected_vertices_bounds_1x=[list(lo),list(hi)],roof_vertices_local=roof,
  source_target_min_visible_px=[3*(hi[0]-lo[0]),3*(hi[1]-lo[1])])
 im.save(OUT/s['guide_file'])
for id_,s in specs.items():draw(id_,s)
contract={'status':'DRAFT proposed 2x enlarged geometry, not runtime registration','baseline_commit':'d28445372163093ac91db567a0c2ef5154839e4d','runtime_tile_px':[64,32],'axes_px_1x':[[32,16],[-32,16],[0,-1]],'units':'x/y ground cells, z screen px at render 1x','size_factor':SIZE_FACTOR,'legacy_normalized_city_placement_step_cells':2,'proposed_placement_step_cells':4,'common_wall_height_px':TOP*SIZE_FACTOR,'common_cap_height_px':CAP*SIZE_FACTOR,'merlon_top_px':MERLON*SIZE_FACTOR,'socket_profile':{'ground_width_cells':4,'base_top_z_px':TOP*SIZE_FACTOR,'cap_height_px':CAP*SIZE_FACTOR,'parapet_thickness_cells':.5,'snap_step_cells':4,'no_auto_join':True},'legacy_migration':'Proposed 2x enlargement compared to normalized old city geometry (not old incorrect raster dimensions). Existing city s=2 fp=2; wall step changes 2 to 4, gates clear aperture 6 to 12 cells. Map paths, gate towers, colliders, heights, pivot, sockets and layer need explicit redesign/migration. Existing roads stay unchanged until that migration is approved/tested; never place this directly in old city. Corner yaw 90/180/270 not generated. Tower top not walkable pending separate system.','assets':specs}
(OUT/'wall-family-proposed-geometry.json').write_text(json.dumps(contract,ensure_ascii=False,indent=2)+'\n')
print({k:(v['projection_1x_bounds_px'],v['source_target_min_visible_px']) for k,v in specs.items()})
