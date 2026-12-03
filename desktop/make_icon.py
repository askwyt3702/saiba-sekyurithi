"""CYBER LABYRINTH 用のサイバーシールド .ico アイコンを標準ライブラリだけで生成する。"""
from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path


def _png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + chunk_type + data + struct.pack(">I", crc)


def _encode_png(width: int, height: int, rgba: bytearray) -> bytes:
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba[y * stride : (y + 1) * stride])
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", ihdr)
        + _png_chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + _png_chunk(b"IEND", b"")
    )


def _render_emblem(size: int) -> bytes:
    buf = bytearray(size * size * 4)
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    scale = size / 2.0

    for y in range(size):
        ny = (y - cy) / scale
        for x in range(size):
            nx = (x - cx) / scale
            r = math.hypot(nx, ny)
            idx = (y * size + x) * 4

            # 外側の角丸背景（深いネイビー）
            if max(abs(nx), abs(ny)) > 0.94 or (abs(nx) > 0.72 and abs(ny) > 0.72 and math.hypot(abs(nx) - 0.72, abs(ny) - 0.72) > 0.22):
                continue

            # 背景グラデーション
            bg_r = int(8 + max(0.0, 1.0 - r) * 14)
            bg_g = int(18 + max(0.0, 1.0 - r) * 32)
            bg_b = int(38 + max(0.0, 1.0 - r) * 52)
            pr, pg, pb, pa = bg_r, bg_g, bg_b, 255

            # 外周シアンリング
            if 0.76 <= r <= 0.86:
                pr, pg, pb = 56, 189, 248

            # 六角形フレーム（正六角形距離）
            ax, ay = abs(nx), abs(ny)
            hex_d = max(ax * 0.8660254 + ay * 0.5, ay)
            if 0.54 <= hex_d <= 0.62:
                pr, pg, pb = 125, 211, 252

            # 中央シールド形状
            in_shield = False
            if -0.44 <= ny <= 0.48:
                if ny <= 0.05:
                    width_at_y = 0.36
                else:
                    t = (ny - 0.05) / 0.43
                    width_at_y = 0.36 * max(0.0, 1.0 - t * t)
                if ax <= width_at_y:
                    in_shield = True
                    edge = width_at_y - ax
                    if edge < 0.055 or abs(ny + 0.44) < 0.055:
                        pr, pg, pb = 165, 243, 252
                    else:
                        pr, pg, pb = 14, 116, 144

            # コアの光点（鍵穴モチーフ）
            if in_shield:
                core_r = math.hypot(nx, ny + 0.06)
                if core_r <= 0.10:
                    pr, pg, pb = 224, 242, 254
                elif abs(nx) <= 0.045 and 0.02 <= ny <= 0.24:
                    pr, pg, pb = 224, 242, 254

            buf[idx] = pr
            buf[idx + 1] = pg
            buf[idx + 2] = pb
            buf[idx + 3] = pa

    return _encode_png(size, size, buf)


def build_ico(output_path: Path) -> None:
    sizes = [16, 32, 48, 256]
    images = [_render_emblem(s) for s in sizes]
    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    entries = bytearray()
    for size, png_bytes in zip(sizes, images):
        w = 0 if size == 256 else size
        h = 0 if size == 256 else size
        entries.extend(struct.pack("<BBBBHHII", w, h, 0, 0, 1, 32, len(png_bytes), offset))
        offset += len(png_bytes)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(header + bytes(entries) + b"".join(images))


if __name__ == "__main__":
    target = Path(__file__).resolve().parent / "app_icon.ico"
    build_ico(target)
    print(f"Generated icon: {target} ({target.stat().st_size} bytes)")
