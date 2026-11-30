import json
import sys
from io import BytesIO

from PIL import Image, ImageCms

image = Image.open(BytesIO(sys.stdin.buffer.read()))
profile = image.info.get("icc_profile")
if profile:
    image = ImageCms.profileToProfile(
        image, ImageCms.ImageCmsProfile(BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB"
    )
image = image.convert("RGB")
counts = {"red": 0, "green": 0, "blue": 0}
for frequency, (red, green, blue) in image.getcolors(image.width * image.height):
    if red > 150 and red > green * 2 and red > blue * 2:
        counts["red"] += frequency
    if green > 130 and green > red * 2 and green > blue * 1.5:
        counts["green"] += frequency
    if blue > 150 and blue > red * 2 and blue > green * 2:
        counts["blue"] += frequency
print(json.dumps({"width": image.width, "height": image.height, "counts": counts}))
