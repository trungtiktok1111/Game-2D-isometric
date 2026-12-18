#!/usr/bin/env python3
"""Check measured ASSET-GEOMETRY-V3 metadata, not pixel content or runtime approval."""
import argparse
import json
import math
import sys

VERSION = "ASSET-GEOMETRY-V3"
EPS = 1e-7


def vector(v, n):
    return isinstance(v, list) and len(v) == n and all(
        isinstance(t, (int, float)) and not isinstance(t, bool) and math.isfinite(t) for t in v
    )


def number(v):
    return vector([v], 1)


def label(v):
    return isinstance(v, str) and bool(v.strip())


def rotate(x, y, deg):
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    return x*c-y*s, x*s+y*c


def project(p, yaw, tile, anchor):
    x, y = rotate(p[0], p[1], yaw)
    return [anchor[0] + (x-y)*tile[0]/2, anchor[1] + (x+y)*tile[1]/2-p[2]]


def validate(proof, tile):
    errors = []
    def require(ok, msg):
        if not ok:
            errors.append(msg)
        return ok
    if not require(vector(tile, 2) and tile[1] > 0 and abs(tile[0]/tile[1]-2) <= EPS,
                   "runtimeTilePixels must be positive 2:1"):
        return errors
    if not require(isinstance(proof, dict), "geometryProof missing or unmeasured"):
        return errors
    require(proof.get("version") == VERSION, "geometryProof version mismatch")
    cls = proof.get("shapeClass")
    require(cls in ("rectilinear_solid", "flat_tile", "organic", "actor", "other"), "shapeClass missing/invalid")
    policy = proof.get("orientationPolicy")
    require(policy in ("grid", "fixed", "radial", "diagonal", "actor8"), "orientationPolicy missing/invalid")
    yaw = proof.get("allowedYawDegrees")
    yaw_ok = require(isinstance(yaw, list) and bool(yaw) and all(number(d) and 0 <= d < 360 for d in yaw)
                     and len(set(yaw)) == len(yaw), "unique allowedYawDegrees in [0,360) required")
    if yaw_ok:
        if policy == "grid":
            require(all(d in (0,90,180,270) for d in yaw), "grid assets may only use 0/90/180/270")
        if policy in ("fixed", "radial"):
            require(len(yaw) == 1, "fixed/radial has one available yaw")
        if policy == "fixed" and cls in ("rectilinear_solid", "flat_tile"):
            require(all(d in (0,90,180,270) for d in yaw), "fixed rectilinear asset must align with grid or declare diagonal")
        if policy == "actor8":
            require(set(yaw) == set(range(0,360,45)), "actor8 requires all eight world headings")
            fmap = proof.get("facingMap")
            require(isinstance(fmap, dict) and all(label(fmap.get(str(d))) for d in yaw)
                    and len({fmap.get(str(d)) for d in yaw}) == 8, "actor8 requires eight distinct mapped direction labels")
        if policy == "diagonal":
            require(label(proof.get("diagonalReason")), "diagonal asset needs approved explicit reason")
    if policy != "radial":
        require(proof.get("canonicalFacing") == [1,0], "yaw reference is canonicalFacing +X; map native labels separately")
    placement = proof.get("placementMode")
    require(placement in ("module","independent","actor","surface"), "placementMode missing/invalid")
    snap = proof.get("snapStepCells")
    if placement == "module":
        require(snap is not None, "module needs declared lattice step")
        require(policy in ("grid","fixed","radial"), "diagonal/actor orientation not a grid module")
    fp = proof.get("footprintVerticesLocal")
    if cls in ("rectilinear_solid", "flat_tile"):
        require(isinstance(fp,list) and len(fp) >= 4 and all(vector(q,2) for q in fp),
                "rectilinear base requires ordered footprint vertices")
    if fp is not None and require(isinstance(fp,list) and all(vector(q,2) for q in fp), "bad footprint vertices"):
        if cls in ("rectilinear_solid", "flat_tile") and len(fp) >= 4:
            area = sum(fp[i][0]*fp[(i+1)%len(fp)][1]-fp[i][1]*fp[(i+1)%len(fp)][0] for i in range(len(fp)))
            require(abs(area) > EPS, "footprint area is zero")
            if policy != "diagonal":
                require(all((abs(a[0]-b[0]) <= EPS) != (abs(a[1]-b[1]) <= EPS)
                            for a,b in zip(fp,fp[1:]+fp[:1])), "rectilinear footprint edges must be X/Y and nonzero")
    if snap is not None:
        origin = proof.get("snapOriginLocal")
        valid = require(number(snap) and snap > 0 and vector(origin,2), "snap needs positive step and local origin")
        if valid and isinstance(fp,list) and all(vector(q,2) for q in fp):
            require(all(abs((p[i]-origin[i])/snap-round((p[i]-origin[i])/snap)) <= EPS
                        for p in fp for i in (0,1)), "footprint vertices off declared lattice")
    t = proof.get("tolerances") or {}
    if not isinstance(t,dict):
        t = {}
    pe, ae, ml = (t.get("maxPointErrorPx1x"), t.get("maxAngleErrorDeg"), t.get("minAngleLengthPx1x"))
    valid_tol = require(number(pe) and 0 < pe <= 1 and number(ae) and 0 < ae <= 1 and number(ml) and 0 < ml <= 32,
                        "default QA tolerances: point <=1 px, angle <=1 degree, measure edges >=32 px (or stricter)")
    if not valid_tol:
        pe, ae, ml = 1, 1, 32
    variants = proof.get("variants")
    if not require(isinstance(variants,list) and bool(variants), "no measured variants"):
        return errors
    require(all(isinstance(v,dict) for v in variants), "variant must be object")
    if not all(isinstance(v,dict) for v in variants):
        return errors
    actual = [v.get("yawDeg") for v in variants]
    if yaw_ok:
        require(all(number(d) for d in actual) and sorted(actual) == sorted(yaw), "missing, duplicate or unexpected variant yaw")
    files_seen = set()
    for v in variants:
        deg, anchor, file = v.get("yawDeg"), v.get("anchorPx1x"), v.get("file")
        prefix = f"yaw {deg}: "
        if not require(number(deg) and 0 <= deg < 360 and vector(anchor,2) and label(file), prefix+"yaw, anchor and file required"):
            continue
        if file in files_seen:
            require(label(v.get("reuseReason")), prefix+"reused variant file needs symmetry/reuse evidence")
        files_seen.add(file)
        anchor_mode = v.get("anchorMode")
        require(anchor_mode in ("visible","inferred") and label(v.get("anchorEvidence")), prefix+"anchor mode/evidence missing")
        require(isinstance(v.get("evidence"),list) and any(label(s) for s in v["evidence"]), prefix+"independent measured evidence required")
        marks = v.get("landmarks")
        if not require(isinstance(marks,list) and bool(marks), prefix+"no measured landmarks"):
            continue
        observed, expected, local, roles = {}, {}, {}, {}
        for mark in marks:
            if not require(isinstance(mark,dict), prefix+"bad landmark"):
                continue
            k,p,q,role = mark.get("id"),mark.get("localCanonical"),mark.get("observedPx1x"),mark.get("role")
            if not require(label(k) and k not in observed and vector(p,3) and vector(q,2) and label(role),
                           prefix+"landmark needs unique ID, canonical XYZ, observed UV, role"):
                continue
            ideal = project(p, deg, tile, anchor)
            delta = math.dist(ideal,q)
            require(delta <= pe+EPS, prefix+f"{k} point error {delta:.3f}px > {pe}px")
            local[k], observed[k], expected[k], roles[k] = p,q,ideal,role
            if role == "anchor":
                require(all(abs(z)<=EPS for z in p), prefix+"anchor canonical coordinate must be origin")
        if anchor_mode == "visible":
            require("anchor" in roles.values(), prefix+"measured visible anchor landmark missing")
        elif anchor_mode == "inferred":
            require("anchor" not in roles.values() and len(roles)>=2,
                    prefix+"hidden anchor requires at least two independently observed non-anchor landmarks")
        edges = v.get("edges")
        if not require(isinstance(edges,list), prefix+"edges must be list (empty only if N/A)"):
            continue
        axes = set()
        for edge in edges:
            if not require(isinstance(edge,dict), prefix+"bad edge"):
                continue
            a,b,axis = edge.get("from"),edge.get("to"),edge.get("axis")
            if not require(label(a) and label(b) and a!=b and a in local and b in local and axis in ("X","Y","Z","Other"),
                           prefix+"edge must reference two distinct measured landmarks and axis"):
                continue
            d = [local[b][i]-local[a][i] for i in range(3)]
            if axis != "Other":
                k = "XYZ".index(axis)
                ok = require(abs(d[k])>EPS and all(abs(d[i])<=EPS for i in range(3) if i!=k),
                             prefix+f"{a}-{b} not canonical {axis} edge")
                if ok:
                    axes.add(axis)
            else:
                require(label(edge.get("reason")), prefix+"Other edge needs architectural reason")
            ev = [expected[b][i]-expected[a][i] for i in range(2)]
            ov = [observed[b][i]-observed[a][i] for i in range(2)]
            if math.hypot(*ev) >= ml:
                if require(math.hypot(*ov)>EPS, prefix+"collapsed observed edge"):
                    cross = ev[0]*ov[1]-ev[1]*ov[0]
                    dot = ev[0]*ov[0]+ev[1]*ov[1]
                    diff = abs(math.degrees(math.atan2(cross, dot)))
                    require(diff <= ae+EPS, prefix+f"{a}-{b} angle error {diff:.3f}° > {ae}°")
        if cls in ("rectilinear_solid","flat_tile"):
            required = {"X","Y","Z"} if cls == "rectilinear_solid" else {"X","Y"}
            require(required <= axes, prefix+"need independently measured structural edge on each required axis")
    return errors


def example():
    tile = [64,32]
    p = {"version":VERSION, "shapeClass":"rectilinear_solid", "orientationPolicy":"grid",
         "allowedYawDegrees":[0,90,180,270],"canonicalFacing":[1,0],
         "placementMode":"module", "snapStepCells":0.25, "snapOriginLocal":[0,0],
         "footprintVerticesLocal":[[0,0],[2,0],[2,1],[0,1]],
         "tolerances":{"maxPointErrorPx1x":1,"maxAngleErrorDeg":1,"minAngleLengthPx1x":32},
         "variants":[]}
    for yaw in p["allowedYawDegrees"]:
        anchor = [128,128]
        landmarks = [("A",[0,0,0],"anchor"),("B",[2,0,0],"ground"),("D",[0,1,0],"ground"),("T",[0,0,64],"top")]
        p["variants"].append({"yawDeg":yaw,"anchorPx1x":anchor,"file":f"fixture-{yaw}.png","anchorMode":"visible","anchorEvidence":"synthetic visible pivot","evidence":["synthetic fixture only"],
            "landmarks":[{"id":k,"localCanonical":v,"observedPx1x":project(v,yaw,tile,anchor),"role":r} for k,v,r in landmarks],
            "edges":[{"from":"A","to":"B","axis":"X"},{"from":"A","to":"D","axis":"Y"},{"from":"A","to":"T","axis":"Z"}]})
    return p,tile


def self_test():
    import copy
    def scenario(name, change, expect, tile=None):
        proof,normal = example()
        change(proof)
        errors = validate(proof, tile or normal)
        assert bool(errors) != expect, (name,errors)
        print("PASS",name)
    scenario("four authored grid yaws",lambda p: None,True)
    scenario("wrong projection",lambda p: None,False,[64,40])
    scenario("wrong angle",lambda p: p["variants"][0]["landmarks"][2]["observedPx1x"].__setitem__(1,144.9),False)
    scenario("point out of place",lambda p: p["variants"][0]["landmarks"][1]["observedPx1x"].__setitem__(0,195),False)
    scenario("missing direction",lambda p: p["variants"].pop(),False)
    scenario("arbitrary screen rotation",lambda p:p["variants"][1]["landmarks"][1].__setitem__("observedPx1x",p["variants"][0]["landmarks"][1]["observedPx1x"]),False)
    scenario("diagonal forbidden for grid asset",lambda p:p["allowedYawDegrees"].append(45),False)
    scenario("off lattice",lambda p:p["footprintVerticesLocal"][1].__setitem__(0,2.1),False)
    scenario("wrong vertical edge",lambda p:p["variants"][0]["landmarks"][3]["localCanonical"].__setitem__(0,1),False)
    scenario("missing evidence",lambda p:p["variants"][0].__setitem__("evidence",[]),False)
    scenario("lax tolerance unapproved",lambda p:p["tolerances"].__setitem__("maxPointErrorPx1x",2),False)
    scenario("missing structural Y",lambda p:p["variants"][0]["edges"].pop(1),False)
    scenario("reused file without reason",lambda p:p["variants"][1].__setitem__("file",p["variants"][0]["file"]),False)
    scenario("unknown position",lambda p:p["variants"][0]["landmarks"][0].__setitem__("observedPx1x",None),False)
    scenario("module without snap",lambda p:p.__setitem__("snapStepCells",None),False)
    def hidden(p):
        v = p["variants"][0]
        v["anchorMode"]="inferred"
        v["anchorEvidence"]="synthetic inferred pivot from guide and independent visible A/B/D/T positions"
        v["landmarks"][0]["role"]="ground_contact"
    scenario("inferred anchor with independent visible landmarks",hidden,True)
    scenario("hidden anchor cannot pretend to be observed",lambda p:p["variants"][0].__setitem__("anchorMode","inferred"),False)
    print("17/17 synthetic tests PASS; not art/runtime evidence.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", nargs="?", help="JSON manifest with top-level geometryProof, or geometryProof record")
    parser.add_argument("--tile",nargs=2,type=float,metavar=("W","H"),help="actual runtime tile dimensions, required if not specified in manifest")
    parser.add_argument("--asset-id",help="select one asset record from an artist multi-asset manifest")
    parser.add_argument("--self-test",action="store_true")
    args=parser.parse_args()
    if args.self_test:
        self_test(); return 0
    if not args.manifest:
        parser.error("provide manifest or --self-test")
    try:
        with open(args.manifest,encoding="utf-8") as f:
            doc=json.load(f)
        if not isinstance(doc,dict):
            raise ValueError("expected JSON object")
        projection=doc.get("projection") or {}
        tile=args.tile or projection.get("runtimeTilePixels") or projection.get("runtime_tile_px")
        records=doc.get("asset_records")
        if isinstance(records,list):
            if args.asset_id:
                records=[r for r in records if isinstance(r,dict) and r.get("asset_id")==args.asset_id]
                if len(records)!=1:
                    raise ValueError("--asset-id must match exactly one record")
            if not records:
                raise ValueError("no asset records")
            errors=[]
            for record in records:
                if not isinstance(record,dict):
                    errors.append("asset record must be object")
                    continue
                errors.extend(f"{record.get('asset_id')}: {e}" for e in validate(record.get("geometryProof"),tile))
        else:
            proof=doc.get("geometryProof",doc if doc.get("version")==VERSION else None)
            errors=validate(proof,tile)
    except (OSError,ValueError,TypeError,AttributeError) as exc:
        print("FAIL:",exc,file=sys.stderr); return 1
    if errors:
        print("\n".join("FAIL: "+e for e in errors),file=sys.stderr)
        return 1
    print("PASS measured geometry metadata only; inspect art and test engine, do not claim runtime approval.")
    return 0

if __name__=="__main__":
    sys.exit(main())
