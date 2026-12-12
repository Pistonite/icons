"""
Generate PNG test fixtures covering the PNG color type / bit depth combinations
and tRNS transparency, encoded with Pillow.

Usage: uv run generate.py

Outputs (next to this script):
- <name>.png       the encoded PNG
- expected.json    { "<name>.png": { width, height, rgba } }

`rgba` is the expected decode result as a Uint32Array of width * height pixels
(row-major), base64-encoded. Each pixel is packed as 0xAABBGGRR (same as
RgbaArray), and the array bytes are little-endian, so the bytes are in R, G, B, A
order and it can be loaded with:

    new Uint32Array(Buffer.from(rgba, "base64").buffer)

The expected values are computed from the source samples (not by decoding the
PNG), with these rules:
- 16-bit samples are reduced to 8-bit with `v >> 8`
- 1/2/4-bit greyscale samples are scaled to 8-bit with `v * 255 / (2^depth - 1)`
- greyscale/truecolor tRNS: a pixel exactly equal to the key color (compared on
  the raw samples) gets alpha 0, its color is kept
- indexed tRNS: palette entries past the end of tRNS get alpha 255

Not covered, because Pillow cannot write them: 16-bit truecolor, 16-bit
truecolor + alpha, 16-bit greyscale + alpha, and Adam7 interlacing.

Everything is deterministic: no randomness is used.
"""

import base64
import json
import struct
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

OUT_DIR = Path(__file__).resolve().parent
type Pixel = tuple[int, ...]
type Pattern = Callable[[int, int], Pixel]


def main() -> None:
    gen_png_test_data()


def gen_png_test_data() -> None:
    png_test_dir = OUT_DIR / "png_test"
    png_test_dir.mkdir(exist_ok=True)
    for old in png_test_dir.glob("*.png"):
        old.unlink()
    expected = {}
    for img in all_images():
        name = img.name
        assert name not in expected, f"duplicate image name {name}"
        img.save(png_test_dir / name)
        expected[name] = {
            "width": img.width,
            "height": img.height,
            "rgba": expected_rgba(img),
        }
    with open(png_test_dir / "expected.json", "w") as f:
        json.dump(expected, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"generated {len(expected)} images")


@dataclass
class TestImage:
    kind: str  # grey, rgb, indexed, greyalpha, rgba
    depth: int
    width: int
    height: int
    # pixels[y][x] = tuple of raw PNG samples
    pixels: list[list[Pixel]]
    palette: list[tuple[int, int, int]] = field(default_factory=list)
    # indexed: alpha per palette entry; grey/rgb: key color as raw samples
    trns: Pixel | None = None

    @property
    def name(self) -> str:
        parts = [self.kind, str(self.depth)]
        if self.trns is not None:
            parts.append("trns")
        parts.append(f"{self.width}x{self.height}")
        return "_".join(parts) + ".png"

    def flat(self) -> list[Pixel]:
        return [px for row in self.pixels for px in row]

    def save(self, path: Path) -> None:
        size = (self.width, self.height)
        options: dict = {"optimize": False, "compress_level": 9}
        match self.kind:
            case "grey" if self.depth == 16:
                im = Image.new("I;16", size)
                im.putdata([px[0] for px in self.flat()])
            case "grey":
                # Pillow takes 8-bit L values and packs them to `bits`
                im = Image.new("L", size)
                im.putdata([to8(px[0], self.depth) for px in self.flat()])
                if self.depth != 8:
                    options["bits"] = self.depth
            case "rgb":
                im = Image.new("RGB", size)
                im.putdata(self.flat())
            case "indexed":
                # PNG bit depth is chosen by Pillow from the palette length
                im = Image.new("P", size)
                im.putpalette([c for rgb in self.palette for c in rgb])
                im.putdata([px[0] for px in self.flat()])
            case "greyalpha":
                im = Image.new("LA", size)
                im.putdata(self.flat())
            case "rgba":
                im = Image.new("RGBA", size)
                im.putdata(self.flat())
            case _:
                raise ValueError(self.kind)
        if self.trns is not None:
            match self.kind:
                case "indexed":
                    options["transparency"] = bytes(self.trns)
                case "grey":
                    options["transparency"] = self.trns[0]  # raw sample value
                case _:
                    options["transparency"] = self.trns
        im.save(path, "PNG", **options)


def to8(v: int, depth: int) -> int:
    if depth == 16:
        return v >> 8
    if depth == 8:
        return v
    return v * 255 // ((1 << depth) - 1)


def expected_pixel(img: TestImage, px: Pixel) -> tuple[int, int, int, int]:
    d = img.depth
    match img.kind:
        case "indexed":
            (i,) = px
            r, g, b = img.palette[i]
            a = img.trns[i] if img.trns is not None and i < len(img.trns) else 255
            return r, g, b, a
        case "grey":
            g = to8(px[0], d)
            return g, g, g, 0 if px == img.trns else 255
        case "rgb":
            r, g, b = (to8(s, d) for s in px)
            return r, g, b, 0 if px == img.trns else 255
        case "greyalpha":
            g = to8(px[0], d)
            return g, g, g, to8(px[1], d)
        case _:
            r, g, b, a = (to8(s, d) for s in px)
            return r, g, b, a


def expected_rgba(img: TestImage) -> str:
    values = []
    for px in img.flat():
        r, g, b, a = expected_pixel(img, px)
        values.append((a << 24) | (b << 16) | (g << 8) | r)
    raw = struct.pack(f"<{len(values)}I", *values)
    return base64.b64encode(raw).decode("ascii")


# ---------------------------------------------------------------------------
# Test images (deterministic patterns)
# ---------------------------------------------------------------------------


def grid(w: int, h: int, f: Pattern) -> list[list[Pixel]]:
    return [[f(x, y) for x in range(w)] for y in range(h)]


def grey_pattern(depth: int) -> Pattern:
    if depth < 8:
        return lambda x, y: ((x + 2 * y) % (1 << depth),)
    if depth == 8:
        return lambda x, y: ((x * 4 + y * 3) & 0xFF,)
    return lambda x, y: ((x * 1031 + y * 517 + 0x1234) & 0xFFFF,)


def make_palette(n: int) -> list[tuple[int, int, int]]:
    return [((i * 37) & 0xFF, (i * 91 + 13) & 0xFF, (i * 53 + 101) & 0xFF) for i in range(n)]


def grey(depth: int, w: int, h: int, trns: bool = False) -> TestImage:
    pixels = grid(w, h, grey_pattern(depth))
    key = pixels[min(5, h - 1)][min(3, w - 1)] if trns else None
    return TestImage("grey", depth, w, h, pixels, trns=key)


def rgb(w: int, h: int, trns: bool = False) -> TestImage:
    pixels = grid(w, h, lambda x, y: ((x * 4) & 0xFF, (y * 4) & 0xFF, ((x ^ y) * 4) & 0xFF))
    key = pixels[min(3, h - 1)][min(5, w - 1)] if trns else None
    return TestImage("rgb", 8, w, h, pixels, trns=key)


def indexed(depth: int, w: int, h: int, trns: bool = False, palette_size: int | None = None) -> TestImage:
    n = palette_size or (1 << depth)
    pixels = grid(w, h, lambda x, y: ((x + y * 3) % n,))
    # tRNS shorter than the palette, so trailing entries default to opaque
    alphas = tuple((i * 67) & 0xFF for i in range(n // 2 + 1)) if trns else None
    return TestImage("indexed", depth, w, h, pixels, make_palette(n), alphas)


def grey_alpha(w: int, h: int) -> TestImage:
    return TestImage("greyalpha", 8, w, h, grid(w, h, lambda x, y: ((x * 4 + y) & 0xFF, (y * 8 + x) & 0xFF)))


def rgba(w: int, h: int) -> TestImage:
    return TestImage("rgba", 8, w, h, grid(w, h, lambda x, y: ((x * 4) & 0xFF, (y * 4) & 0xFF, 128, (x * y) & 0xFF)))


def all_images() -> list[TestImage]:
    images: list[TestImage] = []

    # greyscale: every depth, odd width to test sub-byte row padding
    for d in (1, 2, 4):
        images.append(grey(d, 37, 29))
        images.append(grey(d, 37, 29, trns=True))
    for d in (8, 16):
        images.append(grey(d, 64, 64))
        images.append(grey(d, 64, 64, trns=True))

    # truecolor
    images.append(rgb(64, 64))
    images.append(rgb(64, 64, trns=True))

    # indexed: every depth, with and without tRNS
    for d in (1, 2, 4):
        images.append(indexed(d, 37, 29))
        images.append(indexed(d, 37, 29, trns=True))
    images.append(indexed(8, 64, 64, palette_size=200))  # palette smaller than 256
    images.append(indexed(8, 64, 64, trns=True, palette_size=200))

    # greyscale + alpha, truecolor + alpha
    images.append(grey_alpha(64, 64))
    images.append(rgba(64, 64))

    # edge-case dimensions
    images.append(rgba(1, 1))
    images.append(indexed(1, 64, 1))
    images.append(grey(4, 1, 64))
    images.append(rgb(63, 64))

    # larger than 64x64, including non-square and odd sizes
    images.append(rgba(200, 120))
    images.append(rgb(129, 65, trns=True))
    images.append(grey(16, 100, 257))
    images.append(indexed(4, 257, 33, trns=True))
    images.append(indexed(8, 128, 128))
    images.append(grey(1, 513, 3))

    return images


if __name__ == "__main__":
    main()
