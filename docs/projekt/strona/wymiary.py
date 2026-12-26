# Po dodaniu lub podmianie obrazu w img/: python3 wymiary.py (potrzebny Pillow). Zapisuje wymiary.js.
import json, pathlib
from PIL import Image
d = pathlib.Path(__file__).parent
s = {f.stem: Image.open(f).size for f in sorted((d / 'img').glob('*.webp'))}
(d / 'wymiary.js').write_text('// Rozmiary obrazów z img/, robi je wymiary.py\nwindow.WYMIARY = ' + json.dumps(s, separators=(',', ':')) + ';\n')
