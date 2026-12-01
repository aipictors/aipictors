"""
デッサン人形の GLB（1 つのスキンメッシュ・モーフ・ボーンは回転 0 の位置だけ）を numpy で読み書きする。
three.js 側（studio-doll.client.ts）はボーンの T ポーズの位置・重み・モーフだけを使う。座標は glTF（Y 上・前 +Z）。
"""

import json
import struct

import numpy as np

COMPONENT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
SIZE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read_glb(path):
    data = open(path, "rb").read()
    n = struct.unpack("<I", data[12:16])[0]
    j = json.loads(data[20 : 20 + n])
    off = 20 + n
    blen = struct.unpack("<I", data[off : off + 4])[0]
    binary = data[off + 8 : off + 8 + blen]

    def view(vi, dt, count, k, extra=0):
        v = j["bufferViews"][vi]
        start = v.get("byteOffset", 0) + extra
        return np.frombuffer(binary, dt, count=count * k, offset=start).reshape(count, k).copy()

    def acc(i):
        a = j["accessors"][i]
        dt = COMPONENT[a["componentType"]]
        k = SIZE[a["type"]]
        if "bufferView" not in a:
            arr = np.zeros((a["count"], k), dt)
            sp = a.get("sparse")
            if sp:
                ii = view(sp["indices"]["bufferView"], COMPONENT[sp["indices"]["componentType"]], sp["count"], 1, sp["indices"].get("byteOffset", 0))[:, 0]
                vv = view(sp["values"]["bufferView"], dt, sp["count"], k, sp["values"].get("byteOffset", 0))
                arr[ii.astype(np.int64)] = vv
            return arr
        v = j["bufferViews"][a["bufferView"]]
        start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = v.get("byteStride", 0)
        item = np.dtype(dt).itemsize * k
        if stride and stride != item:
            raw = np.frombuffer(binary, np.uint8, count=stride * a["count"], offset=start).reshape(a["count"], stride)
            arr = raw[:, :item].copy().view(dt).reshape(a["count"], k)
        else:
            arr = np.frombuffer(binary, dt, count=a["count"] * k, offset=start).reshape(a["count"], k).copy()
        if a.get("normalized"):
            arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr

    mesh_node = next(nd for nd in j["nodes"] if "mesh" in nd)
    mesh = j["meshes"][mesh_node["mesh"]]
    prim = mesh["primitives"][0]
    at = prim["attributes"]
    pos = acc(at["POSITION"]).astype(np.float64)
    idx = acc(prim["indices"]).reshape(-1, 3).astype(np.int64)
    joints = acc(at["JOINTS_0"]).astype(np.int64)
    weights = acc(at["WEIGHTS_0"]).astype(np.float64)
    names_t = mesh.get("extras", {}).get("targetNames", [])
    morphs = {}
    for k, t in enumerate(prim.get("targets", [])):
        morphs[names_t[k] if k < len(names_t) else f"t{k}"] = acc(t["POSITION"]).astype(np.float64)
    skin = j["skins"][mesh_node["skin"]]
    ibm = acc(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    names = [j["nodes"][i]["name"] for i in skin["joints"]]
    node_to_joint = {ni: k for k, ni in enumerate(skin["joints"])}
    parents = [-1] * len(names)
    for ni, nd in enumerate(j["nodes"]):
        for c in nd.get("children", []):
            if c in node_to_joint and ni in node_to_joint:
                parents[node_to_joint[c]] = node_to_joint[ni]
    rest = np.array([np.linalg.inv(m)[:3, 3] for m in ibm])
    return {
        "positions": pos,
        "faces": idx,
        "joints": joints,
        "weights": weights,
        "morphs": morphs,
        "names": names,
        "parents": parents,
        "rest": rest,
        "extras": mesh_node.get("extras", {}),
        "material": j["materials"][prim.get("material", 0)] if j.get("materials") else None,
        "mesh_name": mesh_node.get("name", "StudioDoll"),
    }


def vertex_normals(pos, faces):
    fn = np.cross(pos[faces[:, 1]] - pos[faces[:, 0]], pos[faces[:, 2]] - pos[faces[:, 0]])
    vn = np.zeros_like(pos)
    for k in range(3):
        np.add.at(vn, faces[:, k], fn)
    ln = np.linalg.norm(vn, axis=1, keepdims=True)
    ln[ln == 0] = 1
    return vn / ln


def dense_to_top4(dense):
    """(N, B) の重み → 上位 4 つ（JOINTS_0, WEIGHTS_0）"""
    order = np.argsort(-dense, axis=1)[:, :4]
    w = np.take_along_axis(dense, order, axis=1)
    s = w.sum(1, keepdims=True)
    s[s == 0] = 1
    w = w / s
    order[w == 0] = 0
    return order.astype(np.uint16), w.astype(np.float32)


def write_glb(path, d):
    """d: positions, faces, joints, weights（上位 4）, morphs, names, parents, rest, extras, material, mesh_name"""
    pos = d["positions"].astype(np.float32)
    faces = d["faces"].astype(np.uint32)
    nrm = vertex_normals(d["positions"], d["faces"]).astype(np.float32)
    joints = d["joints"].astype(np.uint16)
    weights = d["weights"].astype(np.float32)
    names, parents, rest = d["names"], d["parents"], np.asarray(d["rest"], np.float64)
    blob = bytearray()
    views, accessors = [], []

    def add(arr, typ, target=None, minmax=False):
        arr = np.ascontiguousarray(arr)
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": arr.nbytes, **({"target": target} if target else {})})
        blob.extend(arr.tobytes())
        ct = {np.dtype(np.float32): 5126, np.dtype(np.uint16): 5123, np.dtype(np.uint32): 5125}[arr.dtype]
        a = {"bufferView": len(views) - 1, "componentType": ct, "count": arr.shape[0], "type": typ}
        if minmax:
            a["min"] = arr.min(0).tolist()
            a["max"] = arr.max(0).tolist()
        accessors.append(a)
        return len(accessors) - 1

    attrs = {
        "POSITION": add(pos, "VEC3", 34962, True),
        "NORMAL": add(nrm, "VEC3", 34962),
        "JOINTS_0": add(joints, "VEC4", 34962),
        "WEIGHTS_0": add(weights, "VEC4", 34962),
    }
    ind = add(faces.reshape(-1), "SCALAR", 34963)
    tnames = list(d["morphs"].keys())
    def add_morph(arr):
        arr = arr.astype(np.float32)
        nz = np.where(np.abs(arr).max(1) > 1e-7)[0].astype(np.uint32)
        if len(nz) == 0:
            nz = np.array([0], np.uint32)
        if len(nz) > 0.6 * len(arr):
            return add(arr, "VEC3", 34962, True)
        # 動く点だけ（sparse）
        ii = add(nz, "SCALAR")
        vi = add(arr[nz], "VEC3")
        iv, vv = accessors[ii]["bufferView"], accessors[vi]["bufferView"]
        accessors.pop()
        accessors.pop()
        accessors.append(
            {
                "componentType": 5126,
                "count": len(arr),
                "type": "VEC3",
                "min": arr.min(0).tolist(),
                "max": arr.max(0).tolist(),
                "sparse": {"count": len(nz), "indices": {"bufferView": iv, "componentType": 5125}, "values": {"bufferView": vv}},
            }
        )
        return len(accessors) - 1

    targets = [{"POSITION": add_morph(d["morphs"][k])} for k in tnames]
    nb = len(names)
    # ボーン: 回転 0、位置は親からの差
    nodes = []
    for i in range(nb):
        p = parents[i]
        t = rest[i] - (rest[p] if p >= 0 else 0)
        nodes.append({"name": names[i], "translation": [float(x) for x in t]})
    for i in range(nb):
        ch = [k for k in range(nb) if parents[k] == i]
        if ch:
            nodes[i]["children"] = ch
    ibm = np.stack([np.eye(4) for _ in range(nb)])
    ibm[:, :3, 3] = -rest
    ibm_acc = add(ibm.transpose(0, 2, 1).reshape(nb, 16).astype(np.float32), "MAT4")
    roots = [i for i in range(nb) if parents[i] < 0]
    mesh_node = {"name": d.get("mesh_name", "StudioDoll"), "mesh": 0, "skin": 0}
    if d.get("extras"):
        mesh_node["extras"] = d["extras"]
    nodes.append(mesh_node)
    nodes.append({"name": "Armature", "children": roots + [nb]})
    mat = d.get("material") or {"name": "StudioDollSkin"}
    j = {
        "asset": {"version": "2.0", "generator": "aipictors doll_glb.py"},
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": [nb + 1]}],
        "nodes": nodes,
        "meshes": [
            {
                "name": "StudioDoll",
                "primitives": [{"attributes": attrs, "indices": ind, "material": 0, "targets": targets}],
                "weights": [0.0] * len(tnames),
                "extras": {"targetNames": tnames},
            }
        ],
        "skins": [{"joints": list(range(nb)), "inverseBindMatrices": ibm_acc, "skeleton": roots[0]}],
        "materials": [mat],
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(blob)}],
    }
    js = json.dumps(j, separators=(",", ":")).encode()
    while len(js) % 4:
        js += b" "
    while len(blob) % 4:
        blob.append(0)
    total = 12 + 8 + len(js) + 8 + len(blob)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(blob), 0x004E4942))
        f.write(bytes(blob))
