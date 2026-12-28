"""Check Git index contents for location and device identifiers before publication."""
import io
import os
from pathlib import Path
import subprocess
import sys


def check(data):
    from PIL import Image

    with Image.open(io.BytesIO(data)) as image:
        exif = image.getexif()
        # GPSInfo, camera owner, body serial number and lens serial number.
        if 34853 in exif or any(tag in exif.get_ifd(34665) for tag in (42032, 42033, 42037)):
            return True
        xmp = str(image.info.get("xmp", "") or image.info.get("XML:com.adobe.xmp", ""))
        return any(key in xmp for key in ("GPSLatitude", "GPSLongitude", "SerialNumber"))


def main():
    command = ["git", "ls-files", "-z"]
    if "--staged" in sys.argv:
        command = ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]
    failed = False
    for name in os.fsdecode(subprocess.check_output(command)).split("\0"):
        if Path(name).suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".gif"}:
            continue
        data = subprocess.check_output(["git", "show", ":" + name])
        if check(data):
            print(f"{name}: remove location or camera identifiers and stage the image again.", file=sys.stderr)
            failed = True
    return failed


if __name__ == "__main__":
    sys.exit(main())
