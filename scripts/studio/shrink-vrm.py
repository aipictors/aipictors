"""
VRM（GLB）の中の画像を小さくして書き出す（3Dスタジオの人物モデルをスマホでも読みやすい大きさにする）

使い方: python3 -I scripts/studio/shrink-vrm.py <元の.vrm> <出力の.vrm>
macOS の sips で縮める。色の画像は 1024px、法線は 512px、サムネイルは 256px まで
"""
import json
import os
import struct
import subprocess
import sys
import tempfile


def max_size(name: str) -> int:
    lower = (name or "").lower()
    if "thumbnail" in lower:
        return 256
    if "nml" in lower or "nm_" in lower or "normal" in lower:
        return 512
    return 1024


def shrink(data: bytes, size: int) -> bytes:
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "src.png")
        with open(src, "wb") as f:
            f.write(data)
        subprocess.run(
            ["sips", "-Z", str(size), src, "--out", src],
            check=True,
            capture_output=True,
        )
        with open(src, "rb") as f:
            out = f.read()
    return out if len(out) < len(data) else data


def main(src_path: str, out_path: str) -> None:
    raw = open(src_path, "rb").read()
    json_len = struct.unpack("<I", raw[12:16])[0]
    gltf = json.loads(raw[20 : 20 + json_len])
    bin_start = 20 + json_len + 8
    bin_len = struct.unpack("<I", raw[20 + json_len : 24 + json_len])[0]
    binary = raw[bin_start : bin_start + bin_len]

    replaced = {}
    for image in gltf.get("images", []):
        view_index = image["bufferView"]
        view = gltf["bufferViews"][view_index]
        start = view.get("byteOffset", 0)
        data = binary[start : start + view["byteLength"]]
        replaced[view_index] = shrink(data, max_size(image.get("name", "")))

    out = bytearray()
    for index, view in enumerate(gltf["bufferViews"]):
        start = view.get("byteOffset", 0)
        data = replaced.get(index, binary[start : start + view["byteLength"]])
        while len(out) % 4 != 0:
            out.append(0)
        view["byteOffset"] = len(out)
        view["byteLength"] = len(data)
        out.extend(data)
    while len(out) % 4 != 0:
        out.append(0)
    gltf["buffers"][0]["byteLength"] = len(out)

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode()
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    total = 12 + 8 + len(json_bytes) + 8 + len(out)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(out), 0x004E4942))
        f.write(out)
    print(f"{src_path}: {len(raw)} -> {total}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
