"""Encode oversized published images without rewriting original files."""

from io import BytesIO

HERO_LIMIT = 300_000
INLINE_LIMIT = 200_000
MAX_WIDTH = 1600  # Roughly twice the article column's CSS width.


def compress(source, destination, limit):
    from PIL import Image, ImageOps, ImageSequence

    data = source
    if source.suffix.lower() == ".svg":
        from resvg_py import svg_to_bytes
        data = BytesIO(svg_to_bytes(svg_string=source.read_text(encoding="utf-8"), width=MAX_WIDTH))

    with Image.open(data) as image:
        animated = getattr(image, "is_animated", False)
        original = image if animated else ImageOps.exif_transpose(image)
        width = min(original.width, MAX_WIDTH)
        while width:
            height = max(1, round(original.height * width / original.width))
            options = {}
            size = (width, height)
            if animated:
                frames, durations = [], []
                for frame in ImageSequence.Iterator(image):
                    frames.append(frame.convert("RGBA").resize(size, Image.Resampling.LANCZOS))
                    durations.append(frame.info.get("duration", 100))
                first = frames[0]
                options = dict(save_all=True, append_images=frames[1:], duration=durations,
                               loop=image.info.get("loop", 1))
            else:
                first = original.resize(size, Image.Resampling.LANCZOS)

            for quality in (90, 82, 74, 66):
                encoded = BytesIO()
                first.save(encoded, format="WEBP", quality=quality, **options)
                if encoded.tell() <= limit:
                    destination.write_bytes(encoded.getvalue())
                    print(f"{source.name}: {source.stat().st_size:,} → {encoded.tell():,} bytes ({width}×{height})")
                    return
            width = int(width * 0.85)
    raise ValueError(f"Could not compress {source} to {limit} bytes.")
