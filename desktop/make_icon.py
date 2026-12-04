"""DECK BREACH ロゴ画像(frontend/public/assets/story/intro/deck_breach_logo.png)から
Windows アプリ用アイコン(desktop/app_icon.ico)と Web ファビコン(frontend/public/favicon.ico, icon.png)を
標準ライブラリのみで生成する。
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path


def _decode_png_rgba(path: Path) -> tuple[int, int, bytearray]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"PNG ではありません: {path}")
    pos = 8
    width = height = bit_depth = color_type = 0
    idat = bytearray()
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype = data[pos + 4 : pos + 8]
        chunk = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type = struct.unpack(">IIBB", chunk[:10])
        elif ctype == b"IDAT":
            idat.extend(chunk)
        elif ctype == b"IEND":
            break

    if bit_depth != 8 or color_type not in (2, 6):
        raise ValueError(f"未対応のPNG形式です: bit={bit_depth}, color_type={color_type}")
    bpp = 4 if color_type == 6 else 3
    stride = width * bpp
    raw = zlib.decompress(bytes(idat))

    def paeth(a: int, b: int, c: int) -> int:
        p = a + b - c
        pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
        if pa <= pb and pa <= pc:
            return a
        if pb <= pc:
            return b
        return c

    recon = bytearray(height * stride)
    src = 0
    for y in range(height):
        ftype = raw[src]
        src += 1
        row_start = y * stride
        prev_start = (y - 1) * stride
        for x in range(stride):
            v = raw[src]
            src += 1
            a = recon[row_start + x - bpp] if x >= bpp else 0
            b = recon[prev_start + x] if y > 0 else 0
            c = recon[prev_start + x - bpp] if (y > 0 and x >= bpp) else 0
            if ftype == 0:
                val = v
            elif ftype == 1:
                val = (v + a) & 0xFF
            elif ftype == 2:
                val = (v + b) & 0xFF
            elif ftype == 3:
                val = (v + ((a + b) >> 1)) & 0xFF
            elif ftype == 4:
                val = (v + paeth(a, b, c)) & 0xFF
            else:
                raise ValueError(f"Unknown PNG filter: {ftype}")
            recon[row_start + x] = val

    if bpp == 4:
        return width, height, recon
    rgba = bytearray(width * height * 4)
    for i in range(width * height):
        rgba[i * 4 : i * 4 + 3] = recon[i * 3 : i * 3 + 3]
        rgba[i * 4 + 3] = 255
    return width, height, rgba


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


def _crop_bbox(w: int, h: int, rgba: bytearray) -> tuple[int, int, bytearray]:
    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            if rgba[(y * w + x) * 4 + 3] > 20:
                min_x = min(min_x, x)
                max_x = max(max_x, x)
                min_y = min(min_y, y)
                max_y = max(max_y, y)
    return _crop_rect(w, h, rgba, min_x, min_y, max_x, max_y)


def _crop_rect(w: int, h: int, rgba: bytearray, x0: int, y0: int, x1: int, y1: int) -> tuple[int, int, bytearray]:
    cw, ch = x1 - x0 + 1, y1 - y0 + 1
    out = bytearray(cw * ch * 4)
    for y in range(ch):
        src = ((y0 + y) * w + x0) * 4
        dst = y * cw * 4
        out[dst : dst + cw * 4] = rgba[src : src + cw * 4]
    return cw, ch, out


def _blit_scaled(
    dst_w: int,
    dst_h: int,
    dst: bytearray,
    src_w: int,
    src_h: int,
    src: bytearray,
    ox: int,
    oy: int,
    tw: int,
    th: int,
) -> None:
    for y in range(th):
        dy = oy + y
        if dy < 0 or dy >= dst_h:
            continue
        sy = min(src_h - 1, int(y * src_h / th))
        for x in range(tw):
            dx = ox + x
            if dx < 0 or dx >= dst_w:
                continue
            sx = min(src_w - 1, int(x * src_w / tw))
            si = (sy * src_w + sx) * 4
            sa = src[si + 3]
            if sa == 0:
                continue
            di = (dy * dst_w + dx) * 4
            if sa == 255 or dst[di + 3] == 0:
                dst[di : di + 4] = src[si : si + 4]
            else:
                a = sa / 255.0
                inv = 1.0 - a
                dst[di] = int(src[si] * a + dst[di] * inv)
                dst[di + 1] = int(src[si + 1] * a + dst[di + 1] * inv)
                dst[di + 2] = int(src[si + 2] * a + dst[di + 2] * inv)
                dst[di + 3] = min(255, int(sa + dst[di + 3] * inv))


def _make_rounded_tile(size: int) -> bytearray:
    buf = bytearray(size * size * 4)
    radius = size * 0.16
    border = max(1.0, size * 0.028)
    for y in range(size):
        for x in range(size):
            cx = min(max(x, radius), size - 1 - radius)
            cy = min(max(y, radius), size - 1 - radius)
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if dist > radius:
                continue
            idx = (y * size + x) * 4
            if dist > radius - border:
                buf[idx : idx + 4] = bytes([56, 189, 248, 255])
            else:
                buf[idx : idx + 4] = bytes([4, 8, 16, 255])
    return buf


def _render_icon_256(logo_path: Path) -> bytearray:
    cw, ch, cropped = _decode_png_rgba(logo_path)
    white_rows = [
        y
        for y in range(ch)
        if any(
            cropped[(y * cw + x) * 4 + 3] > 180
            and cropped[(y * cw + x) * 4] > 200
            and cropped[(y * cw + x) * 4 + 1] > 200
            and cropped[(y * cw + x) * 4 + 2] > 200
            for x in range(cw)
        )
    ]
    ty0, ty1 = min(white_rows), max(white_rows)
    deck_xs = [
        x
        for y in range(ty0, ty1 + 1)
        for x in range(cw)
        if cropped[(y * cw + x) * 4 + 3] > 180
        and cropped[(y * cw + x) * 4] > 200
        and cropped[(y * cw + x) * 4 + 1] > 200
        and cropped[(y * cw + x) * 4 + 2] > 200
    ]
    dx0, dx1 = min(deck_xs), max(deck_xs)
    breach_xs = [
        x
        for y in range(ty0, ty1 + 1)
        for x in range(dx1 + 10, cw)
        if cropped[(y * cw + x) * 4 + 3] > 128
    ]
    bx0, bx1 = min(breach_xs), max(breach_xs)

    top_w, top_h, top_bar = _crop_bbox(*_crop_rect(cw, ch, cropped, 0, 0, cw - 1, ty0 - 4))
    bot_w, bot_h, bot_bar = _crop_bbox(*_crop_rect(cw, ch, cropped, 0, ty1 + 4, cw - 1, ch - 1))
    dw, dh, deck_img = _crop_rect(cw, ch, cropped, dx0, ty0, dx1, ty1)
    bw, bh, breach_img = _crop_rect(cw, ch, cropped, bx0, ty0, bx1, ty1)

    canvas = _make_rounded_tile(256)
    scale = 208 / bw
    b_tw, b_th = round(bw * scale), round(bh * scale)
    d_tw, d_th = round(dw * scale * 1.12), round(dh * scale * 1.12)
    bar_tw = 212
    top_th = max(14, round(top_h * (bar_tw / top_w) * 1.35))
    bot_th = max(14, round(bot_h * (bar_tw / bot_w) * 1.35))
    gap_bar = 14
    gap_mid = 16
    total_h = top_th + gap_bar + d_th + gap_mid + b_th + gap_bar + bot_th
    cur_y = (256 - total_h) // 2

    _blit_scaled(256, 256, canvas, top_w, top_h, top_bar, (256 - bar_tw) // 2, cur_y, bar_tw, top_th)
    cur_y += top_th + gap_bar
    _blit_scaled(256, 256, canvas, dw, dh, deck_img, (256 - d_tw) // 2, cur_y, d_tw, d_th)
    cur_y += d_th + gap_mid
    _blit_scaled(256, 256, canvas, bw, bh, breach_img, (256 - b_tw) // 2, cur_y, b_tw, b_th)
    cur_y += b_th + gap_bar
    _blit_scaled(256, 256, canvas, bot_w, bot_h, bot_bar, (256 - bar_tw) // 2, cur_y, bar_tw, bot_th)
    return canvas


def _downsample_box(src_size: int, src: bytearray, dst_size: int) -> bytearray:
    if src_size == dst_size:
        return bytearray(src)
    out = bytearray(dst_size * dst_size * 4)
    scale = src_size / dst_size
    for y in range(dst_size):
        sy0, sy1 = int(y * scale), max(int(y * scale) + 1, int((y + 1) * scale))
        for x in range(dst_size):
            sx0, sx1 = int(x * scale), max(int(x * scale) + 1, int((x + 1) * scale))
            r = g = b = a = count = 0
            for sy in range(sy0, min(src_size, sy1)):
                for sx in range(sx0, min(src_size, sx1)):
                    i = (sy * src_size + sx) * 4
                    alpha = src[i + 3]
                    r += src[i] * alpha
                    g += src[i + 1] * alpha
                    b += src[i + 2] * alpha
                    a += alpha
                    count += 1
            di = (y * dst_size + x) * 4
            if a > 0:
                out[di] = min(255, round(r / a))
                out[di + 1] = min(255, round(g / a))
                out[di + 2] = min(255, round(b / a))
                out[di + 3] = min(255, round(a / count))
    return out


def _write_ico(output_path: Path, master_256: bytearray, sizes: list[int]) -> None:
    images = [_encode_png(s, s, _downsample_box(256, master_256, s)) for s in sizes]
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


def build_all_icons() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    logo_path = repo_root / "frontend" / "public" / "assets" / "story" / "intro" / "deck_breach_logo.png"
    master_256 = _render_icon_256(logo_path)

    desktop_ico = repo_root / "desktop" / "app_icon.ico"
    favicon_ico = repo_root / "frontend" / "public" / "favicon.ico"
    web_icon_png = repo_root / "frontend" / "public" / "icon.png"

    _write_ico(desktop_ico, master_256, [16, 32, 48, 64, 128, 256])
    _write_ico(favicon_ico, master_256, [16, 32, 48])
    web_icon_png.write_bytes(_encode_png(256, 256, master_256))

    print(f"Generated desktop icon: {desktop_ico} ({desktop_ico.stat().st_size} bytes)")
    print(f"Generated web favicon:  {favicon_ico} ({favicon_ico.stat().st_size} bytes)")
    print(f"Generated web icon PNG: {web_icon_png} ({web_icon_png.stat().st_size} bytes)")


if __name__ == "__main__":
    build_all_icons()
