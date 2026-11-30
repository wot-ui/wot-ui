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
    raise ValueError("Invalid normalized canvas region")
image = image.crop((round(left * image.width), round(top * image.height), round(right * image.width), round(bottom * image.height)))
counts = {"red": 0, "left": 0, "right": 0, "track": 0}
for y in range(image.height):
    for x in range(image.width):
        red, green, blue = image.getpixel((x, y))
        if abs(red - 237) <= 8 and abs(green - 17) <= 8 and abs(blue - 34) <= 8:
            counts["red"] += 1
            counts["left" if x < image.width / 2 else "right"] += 1
        if max(abs(red - 170), abs(green - 170), abs(blue - 170)) <= 8:
            counts["track"] += 1
print(json.dumps({"width": image.width, "height": image.height, **counts}))
