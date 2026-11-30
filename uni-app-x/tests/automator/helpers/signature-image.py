import json
import sys
from io import BytesIO

from PIL import Image

image = Image.open(BytesIO(sys.stdin.buffer.read()))
if image.format != "PNG":
    raise ValueError("Expected exported PNG")
image = image.convert("RGBA")
red_pixels = sum(
    frequency
    for frequency, (red, green, blue, alpha) in image.getcolors(image.width * image.height)
    if alpha > 200 and red > 180 and green < 100 and blue < 100
)
print(json.dumps({"width": image.width, "height": image.height, "redPixels": red_pixels}))
