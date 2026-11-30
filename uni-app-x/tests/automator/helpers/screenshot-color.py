import json
import sys
from io import BytesIO

from PIL import Image, ImageCms

expected = tuple(int(channel) for channel in sys.argv[1:4])
if len(expected) != 3 or any(channel < 0 or channel > 255 for channel in expected):
    raise ValueError("Expected three RGB channels")

image = Image.open(BytesIO(sys.stdin.buffer.read()))
if image.format != "PNG":
    raise ValueError("Expected PNG screenshot")
profile = image.info.get("icc_profile")
profile_name = "sRGB (no embedded profile)"
if profile:
    source_profile = ImageCms.ImageCmsProfile(BytesIO(profile))
    profile_name = ImageCms.getProfileDescription(source_profile).strip()
    image = ImageCms.profileToProfile(image, source_profile, ImageCms.createProfile("sRGB"), outputMode="RGB")
image = image.convert("RGB")
region = json.loads(sys.argv[4]) if len(sys.argv) > 4 else None
if region:
    if len(region) != 4 or not all(0 <= bound <= 1 for bound in region):
        raise ValueError("Expected normalized image bounds")
    if region[0] >= region[2] or region[1] >= region[3]:
        raise ValueError("Expected positive region dimensions")
    image = image.crop((round(image.width * region[0]), round(image.height * region[1]), round(image.width * region[2]), round(image.height * region[3])))
count = sum(
    frequency
    for frequency, color in image.getcolors(image.width * image.height)
    if all(abs(actual - target) <= 8 for actual, target in zip(color, expected))
)
print(json.dumps({"width": image.width, "height": image.height, "count": count, "fraction": count / (image.width * image.height), "region": region, "sourceProfile": profile_name, "comparisonProfile": "sRGB"}))
