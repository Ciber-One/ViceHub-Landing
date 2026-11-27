from pathlib import Path
from urllib.request import urlopen
import shutil

from PIL import Image, ImageOps


SOURCE_URL = (
    "https://www.rockstargames.com/VI/_next/static/media/"
    "Leonida_Map_Poster.08ir77j-.26ny.jpg"
)
LEVELS = {
    0: (768, 1024),
    1: (1536, 2048),
    2: (3072, 4096),
}
TILE_SIZE = 512
OCEAN = (12, 169, 194)


def fit_to_canvas(source, width, height):
    fitted = ImageOps.contain(source, (width, height), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (width, height), OCEAN)
    canvas.paste(fitted, ((width - fitted.width) // 2, (height - fitted.height) // 2))
    return canvas


def main():
    frontend = Path(__file__).resolve().parents[1]
    public = (frontend / "public").resolve()
    source_path = public / "leonida-map-official.jpg"
    output_root = (public / "map-tiles").resolve()

    if output_root.parent != public:
        raise RuntimeError("Refusing to write map tiles outside frontend/public")

    with urlopen(SOURCE_URL) as response:
        source_path.write_bytes(response.read())

    if output_root.exists():
        shutil.rmtree(output_root)
    output_root.mkdir(parents=True)

    with Image.open(source_path) as image:
        source = image.convert("RGB")
        preview = fit_to_canvas(source, 1536, 2048)
        preview.save(public / "leonida-map-official.webp", "WEBP", quality=90, method=6)

        for level, (width, height) in LEVELS.items():
            level_dir = output_root / str(level)
            level_dir.mkdir()
            scaled = fit_to_canvas(source, width, height)

            for top in range(0, height, TILE_SIZE):
                for left in range(0, width, TILE_SIZE):
                    tile = scaled.crop((left, top, left + TILE_SIZE, top + TILE_SIZE))
                    tile.save(
                        level_dir / f"{left // TILE_SIZE}_{top // TILE_SIZE}.webp",
                        "WEBP",
                        quality=88,
                        method=6,
                    )

    print(f"Built official Leonida map tiles in {output_root}")


if __name__ == "__main__":
    main()
