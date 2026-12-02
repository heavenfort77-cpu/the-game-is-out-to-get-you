"""Side-by-side of the approved v1 hold frame and the current one, both at 3x (nearest)."""
import os
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
a = Image.open(os.path.join(D, "approved_v1", "v_logo_1x.png")).convert("RGBA")
b = Image.open(os.path.join(D, "v_logo_1x.png")).convert("RGBA")
w, h = a.size
gap = 6
out = Image.new("RGBA", (w * 2 + gap, h), (0xff, 0xf6, 0xee, 255))
out.paste(a, (0, 0))
out.paste(b, (w + gap, 0))
out.resize((out.width * 3, h * 3), Image.NEAREST).save(os.path.join(D, "crown_before_after_3x.png"), optimize=False)
