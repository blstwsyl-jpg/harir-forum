#!/usr/bin/env python3
"""Embeds public/logo.jpg into src/logo.js so the Worker can serve it without an assets binding."""
import base64, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = open(os.path.join(ROOT, 'public', 'logo.jpg'), 'rb').read()
out = ('// Official forum logo (uploaded by the forum\'s deputy president, Jan 2027).\n'
       '// Replace public/logo.jpg and re-run scripts/embed_logo.py to update it.\n'
       'export const LOGO_DATA_URI = "data:image/jpeg;base64,%s";\n' % base64.b64encode(b).decode())
open(os.path.join(ROOT, 'src', 'logo.js'), 'w').write(out)
print('src/logo.js updated:', len(b), 'bytes')
