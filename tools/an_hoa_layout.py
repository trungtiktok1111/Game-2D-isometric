"""Draw and validate the exact walkable plan for An Hòa Thôn.

The PNG is a construction drawing. The 240x240 tile data, bridge masks,
building footprints, corridors, NPCs and monster packs share one source JSON.
"""
import json
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "design/maps/an-hoa-thon-layout.json"
P = json.loads(SRC.read_text())
W, H = P["grid"]
RIVER = P["terrain"]["river"]
BRIDGES = P["terrain"]["bridges"]
ROADS = P["terrain"]["roads"]
PLAZA = P["terrain"]["plaza"]
FIELDS = P["terrain"]["fields"]
POND = P["terrain"]["pond"]
SAFE = P["safe"]

def segment_dist(x, y, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = min(1.0, max(0.0, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)))
    return ((x-a[0]-dx*t)**2 + (y-a[1]-dy*t)**2)**0.5

def near_path(x, y, points):
    return min(segment_dist(x, y, a, b) for a, b in zip(points, points[1:]))

def in_rect(x, y, rect):
    a, b, w, h = rect
    return a <= x < a+w and b <= y < b+h

terrain = [[0]*W for _ in range(H)]  # 0 grass, 1 road, 2 water, 3 bridge, 4 plaza, 5 rice, 6 blocked building
roads = set()
water = set()
bridge = set()
for y in range(H):
    for x in range(W):
        pt = (x, y)
        if any(in_rect(x, y, f) for f in FIELDS):
            terrain[y][x] = 5
        if near_path(x, y, RIVER) <= P["terrain"]["river_width"]/2 or in_rect(x, y, POND):
            terrain[y][x] = 2
            water.add(pt)
        if any(near_path(x, y, r["points"]) <= r["width"]/2 for r in ROADS):
            roads.add(pt)
        if in_rect(x, y, PLAZA):
            roads.add(pt)
        if any(in_rect(x, y, b) for b in BRIDGES):
            bridge.add(pt)

crossings = roads & water - bridge
assert not crossings, f"Road falls into water outside bridge at {sorted(crossings)[:12]}"
for x, y in roads:
    terrain[y][x] = 4 if in_rect(x, y, PLAZA) else 1
for x, y in bridge:
    terrain[y][x] = 3

blocked = set()
for b in P["buildings"]:
    if b["id"] == "west_gate":
        continue  # open archway; no collision across the entrance
    x, y, w, h = b["rect"]
    for yy in range(y, y+h):
        for xx in range(x, x+w):
            assert (xx, yy) not in roads | bridge | water, f"{b['id']} overlaps route/water at {(xx, yy)}"
            terrain[yy][xx] = 6
            blocked.add((xx, yy))

def walkable(pt):
    x, y = pt
    return 0 <= x < W and 0 <= y < H and terrain[y][x] not in (2, 6)

def neighbors(pt):
    x, y = pt
    for q in ((x+1,y), (x-1,y), (x,y+1), (x,y-1)):
        if walkable(q):
            yield q

# Every destination has a visible side path to a designated road. A BFS over
# walkable tiles avoids houses and the river; crossings are bridge-only.
targets = [(f"house:{b['id']}", tuple(b["entrance"])) for b in P["buildings"]]
targets += [(f"npc:{n['id']}", tuple(n["at"])) for n in P["npcs"]]
targets += [(f"pack:{group['name']}:{i}", tuple(pack[:2]))
            for group in P["hunting"] for i, pack in enumerate(group["packs"])]
targets += [("portal", tuple(P["portal"]["at"]))]
trail = set()
for name, start in targets:
    assert walkable(start), f"{name} on obstacle {start}"
    if start in roads | bridge | trail:
        continue
    q, prev, seen = deque([start]), {}, {start}
    found = None
    while q:
        at = q.popleft()
        if at in roads | bridge | trail:
            found = at
            break
        for nxt in neighbors(at):
            if nxt not in seen:
                seen.add(nxt); prev[nxt] = at; q.append(nxt)
    assert found is not None, f"No access to {name}"
    cur = found
    while cur != start:
        trail.add(cur)
        cur = prev[cur]
    trail.add(start)

for x, y in trail:
    if terrain[y][x] in (0, 5):
        terrain[y][x] = 1

# Validate the road network itself, plus normal four-neighbour foot navigation.
def flood(start, eligible):
    reached, q = {start}, deque([start])
    while q:
        x, y = q.popleft()
        for pt in ((x+1,y), (x-1,y), (x,y+1), (x,y-1)):
            if pt not in reached and eligible(pt):
                reached.add(pt); q.append(pt)
    return reached

spawn = tuple(P["spawn"])
route_tiles = roads | bridge | trail
assert spawn in route_tiles
road_reached = flood(spawn, lambda pt: pt in route_tiles)
foot_reached = flood(spawn, walkable)
for name, pt in targets:
    assert pt in road_reached, f"{name} is disconnected from marked roads: {pt}"
    assert pt in foot_reached, f"{name} cannot be walked to: {pt}"
for bridge_rect in BRIDGES:
    bx, by, bw, bh = bridge_rect
    assert any((x, y) in road_reached for x in range(bx, bx+bw) for y in range(by, by+bh))
assert all(not in_rect(x, y, SAFE) for group in P["hunting"] for x, y, level in group["packs"])
report = {
    "grid": [W, H], "safe_zone": SAFE, "bridges": len(BRIDGES),
    "road_tiles_connected": len(road_reached),
    "walkable_tiles_connected": len(foot_reached),
    "destinations_reached_on_roads": len(targets),
    "monster_packs_reached": sum(len(g["packs"]) for g in P["hunting"]),
    "water_crossings_outside_bridges": len(crossings),
    "building_overlap_with_roads": 0,
}
(ROOT / "design/maps/an-hoa-thon-validation.json").write_text(
    json.dumps(report, ensure_ascii=False, indent=2)+"\n")

# An annotated navigation drawing, deliberately top-down so every exact tile
# and connection can be inspected. Gameplay keeps the game's isometric camera.
S = 5
OX, OY = 130, 205
CW, CH = 2150, 1535
img = Image.new("RGB", (CW, CH), "#202a25")
d = ImageDraw.Draw(img)
def fnt(size):
    for path in ("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()
fonts = {22:fnt(22), 26:fnt(26), 36:fnt(36), 52:fnt(52)}
colors = ("#52764d", "#b89665", "#397d8a", "#786044", "#a3a099", "#a2a95b", "#64554a")
for y in range(H):
    start = 0
    while start < W:
        v = terrain[y][start]
        end = start+1
        while end < W and terrain[y][end] == v:
            end += 1
        d.rectangle((OX+start*S, OY+y*S, OX+end*S-1, OY+(y+1)*S-1), fill=colors[v])
        start = end

def pxy(pt):
    return OX+pt[0]*S, OY+pt[1]*S
sx, sy, sw, sh = SAFE
d.rectangle((OX+sx*S, OY+sy*S, OX+(sx+sw)*S, OY+(sy+sh)*S),
            outline="#f1d386", width=3)
for x, y, w, h in BRIDGES:
    X, Y = pxy((x,y))
    for i in range(0, w*S, 12):
        d.line((X+i,Y,X+i,Y+h*S), fill="#b49669", width=2)
for group in P["hunting"]:
    x, y, w, h = group["region"]
    d.rectangle((OX+x*S,OY+y*S,OX+(x+w)*S,OY+(y+h)*S),
                outline="#a6bd7d", width=2)
    for px, py, level in group["packs"]:
        X, Y = pxy((px,py))
        d.ellipse((X-8,Y-8,X+8,Y+8), fill="#bf5543", outline="#ffe2aa", width=2)
        d.text((X+10,Y-15), str(level), font=fonts[22], fill="#ffead0")

for b in P["buildings"]:
    x, y, w, h = b["rect"]
    if b["id"] != "west_gate":
        X, Y = pxy((x,y))
        d.rectangle((X,Y,X+w*S,Y+h*S), fill="#725947", outline="#e4c99c", width=2)
    X, Y = pxy(b["entrance"])
    d.ellipse((X-4,Y-4,X+4,Y+4), fill="#e9d28c")
for n in P["npcs"]:
    X, Y = pxy(n["at"])
    d.ellipse((X-6,Y-6,X+6,Y+6), fill="#f5dc9b", outline="#473e2f", width=2)
for name, pt in [("CỔNG ĐẾN LỤC THỦY CỐC", P["portal"]["at"])]:
    X, Y = pxy(pt)
    d.ellipse((X-11,Y-11,X+11,Y+11), fill="#f2d293", outline="#332a21", width=3)
X, Y = pxy(P["spawn"])
d.polygon([(X,Y-12),(X+10,Y+10),(X-10,Y+10)], fill="#f7f7dd", outline="#41413b")

d.text((125,42),"AN HÒA THÔN  ·  MẶT BẰNG ĐƯỜNG ĐI",font=fonts[52],fill="#f5e4ba")
d.text((127,113),"240 × 240 ô  |  lõi an toàn 96 × 96  |  đường và mặt nước đúng ô va chạm",font=fonts[26],fill="#c9d6ba")
d.text((155,OY+120*S+30),"Lối chính",font=fonts[22],fill="#fce4ac")
d.text((OX+105*S,OY+108*S),"SÂN ĐÌNH",font=fonts[22],fill="#262b24")
d.text((OX+85*S,OY+78*S),"XÓM NHÀ",font=fonts[22],fill="#f7eac8")
d.text((OX+88*S,OY+152*S),"RUỘNG",font=fonts[22],fill="#24321f")
d.text((OX+140*S,OY+117*S),"CHỢ",font=fonts[22],fill="#f5eacb")

right = OX+W*S+50
d.text((right,226),"5 BÃI QUÁI",font=fonts[36],fill="#f5dfb3")
for i,g in enumerate(P["hunting"]):
    y=296+i*75
    d.ellipse((right,y+12,right+19,y+31),fill="#bf5543")
    d.text((right+35,y),g["name"],font=fonts[26],fill="#e7ebd5")
    d.text((right+35,y+34),f"Lv {g['level']}  ·  {len(g['packs'])} cụm",font=fonts[22],fill="#b6c4a6")
d.text((right,732),"LỘ TRÌNH",font=fonts[36],fill="#f5dfb3")
for i,line in enumerate(("Cổng Tây / sân đình / chợ / cầu",
                          "Đường vòng nối Bắc, Đông, Nam, Tây",
                          "Nhánh nhỏ dẫn tới từng cụm quái",
                          "3 cầu là các điểm qua sông hợp lệ")):
    d.text((right,798+i*48),line,font=fonts[22],fill="#e2e9ce")
d.text((right,1080),"KIỂM TRA TỪ DỮ LIỆU",font=fonts[26],fill="#f5dfb3")
for i,line in enumerate((f"{len(targets)} đích đến được nối bằng đường",
                          f"{len(P['hunting'])} bãi · {report['monster_packs_reached']} cụm quái",
                          "0 đường xuyên nước ngoài cầu",
                          "0 công trình đè lên đường")):
    d.text((right,1134+i*38),line,font=fonts[22],fill="#dce9c9")
d.text((OX,1450),"BẢN VẼ KỸ THUẬT NHÌN TỪ TRÊN: để kiểm chứng đường đi. Cảnh game vẫn dựng bằng tile và sprite 2D isometric.",font=fonts[22],fill="#dce1c9")
dest = ROOT / "design/maps/an-hoa-thon-topology.png"
img.save(dest, optimize=True)
print(json.dumps(report,ensure_ascii=False))
print(dest)
