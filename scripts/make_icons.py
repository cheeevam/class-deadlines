from PIL import Image, ImageDraw

def draw_icon(size, path, maskable=False):
    S = 4  # supersampling
    n = size * S
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Indigo gradient background
    top = (99, 102, 241)
    bot = (67, 56, 202)
    bg = Image.new("RGBA", (n, n))
    bd = ImageDraw.Draw(bg)
    for y in range(n):
        t = y / (n - 1)
        c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,)
        bd.line([(0, y), (n, y)], fill=c)
    mask = Image.new("L", (n, n), 0)
    md = ImageDraw.Draw(mask)
    if maskable:
        md.rectangle([0, 0, n, n], fill=255)
    else:
        md.rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * 0.22), fill=255)
    img.paste(bg, (0, 0), mask)
    d = ImageDraw.Draw(img)

    # Calendar body (white)
    scale = 0.78 if maskable else 1.0
    def X(v):
        return n * (0.5 + (v - 0.5) * scale)
    left, top_, right, bottom = X(0.20), X(0.24), X(0.80), X(0.80)
    r = n * 0.06 * scale
    d.rounded_rectangle([left, top_, right, bottom], radius=r, fill=(255, 255, 255, 255))
    # Header band
    band_bottom = X(0.38)
    d.rounded_rectangle([left, top_, right, band_bottom + r], radius=r, fill=(224, 231, 255, 255))
    d.rectangle([left, band_bottom, right, band_bottom + r], fill=(255, 255, 255, 255))
    d.rectangle([left, band_bottom - 1, right, band_bottom], fill=(199, 210, 254, 255))
    # Binding rings
    ring_w = n * 0.035 * scale
    for cx in (0.34, 0.66):
        x = X(cx)
        d.rounded_rectangle([x - ring_w / 2, X(0.16), x + ring_w / 2, X(0.30)], radius=ring_w / 2, fill=(255, 255, 255, 255))
        d.rounded_rectangle([x - ring_w / 4, X(0.18), x + ring_w / 4, X(0.28)], radius=ring_w / 4, fill=(67, 56, 202, 255))
    # Checklist rows: small boxes with check marks + lines
    indigo = (79, 70, 229, 255)
    green = (16, 185, 129, 255)
    rows = [0.49, 0.60, 0.71]
    box = n * 0.06 * scale
    lw = max(2, int(n * 0.018 * scale))
    for i, ry in enumerate(rows):
        y = X(ry)
        bx = X(0.28)
        d.rounded_rectangle([bx, y - box / 2, bx + box, y + box / 2], radius=box * 0.25, outline=indigo, width=lw)
        if i < 2:
            d.line([(bx + box * 0.22, y + box * 0.02), (bx + box * 0.45, y + box * 0.25), (bx + box * 0.82, y - box * 0.22)], fill=green, width=lw, joint="curve")
        lx1 = X(0.40)
        lx2 = X(0.72 if i != 1 else 0.64)
        d.rounded_rectangle([lx1, y - lw * 0.8, lx2, y + lw * 0.8], radius=lw, fill=(165, 180, 252, 255) if i == 2 else (99, 102, 241, 255))
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path, "PNG", optimize=True)

draw_icon(192, "public/icon-192.png")
draw_icon(512, "public/icon-512.png")
draw_icon(180, "public/apple-touch-icon.png")
draw_icon(64, "public/favicon.png")
draw_icon(512, "public/icon-maskable-512.png", maskable=True)
print("icons done")
