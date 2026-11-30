import json
import sys
from io import BytesIO

from PIL import Image

image = Image.open(BytesIO(sys.stdin.buffer.read()))
if image.format != "PNG":
    raise ValueError("Expected actual crop PNG")
image = image.convert("RGBA")
green_pixels = sum(
    frequency
    for frequency, (red, green, blue, alpha) in image.getcolors(image.width * image.height)
    if alpha > 200 and green > 100 and green > red * 1.4 and green > blue * 1.4
)
print(json.dumps({"width": image.width, "height": image.height, "greenPixels": green_pixels}))
