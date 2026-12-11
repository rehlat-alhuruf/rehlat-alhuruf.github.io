# يصنع audio/list.json (مسار ← بصمة) ليحدّث العامل الأصوات المعدّلة وحدها. شغّله بعد إضافة أي صوت:  python3 tools/audio-list.py
import os, hashlib, json
out = {}
for d, _, fs in os.walk('audio'):
    for f in fs:
        if f.endswith('.json'): continue
        p = os.path.join(d, f); out[os.path.relpath(p, 'audio')] = hashlib.md5(open(p, 'rb').read()).hexdigest()[:10]
json.dump(dict(sorted(out.items())), open('audio/list.json', 'w'), separators=(',', ':'))
print(len(out), 'files')
