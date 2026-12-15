"""Assemble the offline edition with inline scripts pinned by SHA-256."""
from pathlib import Path
import hashlib,base64,sys
root = Path(__file__).resolve().parent
text = lambda f: (root/f).read_text('utf-8')
b64 = lambda b: base64.b64encode(b).decode('ascii')
html=text('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+text('style.css')+'</style>')
integrity=[]
for f in ['tools.js','app.js']:
    js=text(f)
    if f=='app.js':
        companion='checklist/checklist-evidence-viewer.html'
        assert companion in js
        js=js.replace('href="'+companion+'" target="_blank"', 'download="checklist-evidence-viewer.html" href="data:text/html;base64,'+b64((root/companion).read_bytes())+'"').replace('Open the Checklist Evidence Viewer ↗','Save offline Checklist Evidence Viewer')
    assert '</script' not in js.lower()
    integrity.append("'sha256-"+b64(hashlib.sha256(js.encode()).digest())+"'")
    html=html.replace('<script src="'+f+'"></script>','<script>'+js+'</script>')
html=html.replace("script-src 'self'",'script-src '+' '.join(integrity))
Path(sys.argv[1] if len(sys.argv)>1 else '../research-toolbox.html').write_text(html,encoding='utf-8')
