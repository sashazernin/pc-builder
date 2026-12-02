"""Convert public/favicon.ico to public/og-card.png (square, min 512px)."""
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    raise SystemExit("Pillow not installed; run: pip install Pillow")

ROOT = Path(__file__).resolve().parents[1]
ICO = ROOT / "public" / "favicon.ico"
OUT = ROOT / "public" / "og-card.png"
TARGET = 512


def largest_frame(img: Image.Image) -> Image.Image:
    if getattr(img, "n_frames", 1) > 1:
        best = img.copy()
        best_area = best.size[0] * best.size[1]
        for i in range(1, img.n_frames):
            img.seek(i)
            frame = img.copy()
            area = frame.size[0] * frame.size[1]
            if area > best_area:
                best = frame
                best_area = area
        return best.convert("RGBA")
    return img.convert("RGBA")


def to_square_og(src: Image.Image, size: int) -> Image.Image:
    w, h = src.size
    side = max(w, h, size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    ox = (side - w) // 2
    oy = (side - h) // 2
    canvas.paste(src, (ox, oy), src)
    if side != size:
        canvas = canvas.resize((size, size), Image.Resampling.LANCZOS)
    return canvas


def main() -> None:
    if not ICO.is_file():
        raise SystemExit(f"Missing {ICO}")
    with Image.open(ICO) as im:
        frame = largest_frame(im)
    out = to_square_og(frame, TARGET)
    # Flatten on white for OG (Telegram often prefers opaque)
    bg = Image.new("RGB", out.size, (255, 255, 255))
    bg.paste(out, mask=out.split()[3])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    bg.save(OUT, format="PNG", optimize=True)
    w, h = bg.size
    nbytes = OUT.stat().st_size
    print(f"Wrote {OUT}")
    print(f"dimensions={w}x{h}")
    print(f"bytes={nbytes}")


if __name__ == "__main__":
    main()