"""Keep the supplied level readable when opening index.html over file://."""
import json
from pathlib import Path
here=Path(__file__).resolve().parent
level=json.loads((here.parent/"inputs"/"route.json").read_text(encoding="utf-8"))
ids=[s["tag"] for s in level["surfaces"]]
assert len(ids)==len(set(ids))
assert len(level["letters"])==len(level["fireflies"])==3
script='"use strict";\nconst route = '+json.dumps(level,ensure_ascii=False,sort_keys=True,separators=(",",":"))+';\nif (typeof module !== "undefined") module.exports = route;\n'
(here/"route.js").write_text(script,encoding="utf-8")
print("route.js generated •",len(ids),"surfaces")
