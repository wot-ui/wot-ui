import json
import sys
from io import BytesIO

from PIL import Image, ImageCms

image = Image.open(BytesIO(sys.stdin.buffer.read()))
if image.format != "PNG":
    raise ValueError("Expected real PNG screenshot")
profile = image.info.get("icc_profile")
if profile:
    image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB")
image = image.convert("RGB")
left, top, right, bottom = json.loads(sys.argv[1])
if not (0 <= left < right <= 1 and 0 <= top < bottom <= 1):
    raise ValueError("Invalid normalized watermark region")
image = image.crop((round(left * image.width), round(top * image.height), round(right * image.width), round(bottom * image.height)))
counts = {"red": 0, "green": 0, "svg": 0, "nonwhite": 0}
bounds = []
for row in range(image.height):
    for column in range(image.width):
        color = image.getpixel((column, row))
        if min(color) < 245:
            counts["nonwhite"] += 1
        for name, expected in [("red", (237, 17, 34)), ("green", (43, 153, 57)), ("svg", (18, 184, 134))]:
            if all(abs(actual - target) <= 8 for actual, target in zip(color, expected)):
                counts[name] += 1
                if name == "red" and column < image.width / 2 and row < image.height / 2:
                    bounds.append((column, row))
box = None
if bounds:
    box = {"width": max(point[0] for point in bounds) - min(point[0] for point in bounds) + 1,
           "height": max(point[1] for point in bounds) - min(point[1] for point in bounds) + 1}
print(json.dumps({"width": image.width, "height": image.height, "firstTile": box, **counts}))
