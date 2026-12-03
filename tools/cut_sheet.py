"""Cut a 2x2 Canva sticker sheet into four app stickers.

Usage: python3 tools/cut_sheet.py SHEET.png TL TR BL BR [--out beta/assets/creatures]
Example: python3 tools/cut_sheet.py sheetA.png dulcimelle cinnabunksy ferggazen brumystica

Each quadrant becomes a 512x512 transparent .webp. Works whether Canva gave a
transparent background or a plain white one (then the die-cut border is rebuilt).
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

def largest_blob(mask):
    lab, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    keep = 1 + int(np.argmax(sizes))
    # keep the main sticker plus any piece at least 3% of its size (sparkles, a cup)
    big = [i + 1 for i, s in enumerate(sizes) if s >= 0.03 * sizes[keep - 1]]
    return np.isin(lab, big)

def sticker_from(tile):
    rgba = np.asarray(tile.convert("RGBA")).astype(int)
    alpha = rgba[..., 3]
    if (alpha < 16).mean() > 0.05:                      # Canva gave transparency: trust it
        m = largest_blob(alpha > 16)
        out = tile.convert("RGBA")
        a = np.asarray(out).copy(); a[..., 3] = np.where(m, a[..., 3], 0)
        out = Image.fromarray(a.astype(np.uint8))
    else:                                               # white background: rebuild the die-cut
        rgb = rgba[..., :3]
        subj = ndimage.binary_opening(rgb.min(axis=2) < 225, iterations=1)
        subj = largest_blob(subj)
        r = max(6, tile.width // 48)
        yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
        m = ndimage.binary_fill_holes(ndimage.binary_dilation(subj, structure=(xx**2 + yy**2) <= r * r))
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) > 127
        rgb = rgb.copy(); rgb[m & ~subj] = np.maximum(rgb[m & ~subj], 248)
        ring = m & ~ndimage.binary_erosion(m, iterations=2); rgb[ring] = [196, 202, 214]
        out = Image.fromarray(rgb.astype(np.uint8)).convert("RGBA")
        out.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9)))
    out = out.crop(out.getbbox())
    s = int(max(out.size) * 1.03)
    sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.paste(out, ((s - out.width) // 2, (s - out.height) // 2))
    return sq.resize((512, 512), Image.LANCZOS)

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out_dir = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "beta/assets/creatures"
    if "--out" in sys.argv: args.remove(out_dir)
    sheet, names = Image.open(args[0]), args[1:5]
    w, h = sheet.size
    boxes = [(0, 0, w // 2, h // 2), (w // 2, 0, w, h // 2), (0, h // 2, w // 2, h), (w // 2, h // 2, w, h)]
    for name, box in zip(names, boxes):
        if name in ("-", "skip"): continue
        sticker_from(sheet.crop(box)).save(os.path.join(out_dir, f"{name}.webp"), quality=90)
        print("saved", name)

if __name__ == "__main__":
    main()
