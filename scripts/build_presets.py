#!/usr/bin/env python3
"""Builds src/data/presets.json from official syllabus text fetched from the issuing bodies.
Inputs are plain-text extractions of the official PDFs (paths below); nothing here is typed from memory."""
import re, json, sys
D = '/tmp/'
def lines(f): return [l.rstrip() for l in open(D + f, encoding='utf-8')]
FIX = {'Calculas': 'Calculus', 'Diffrential': 'Differential'}
def clean(s):
    s = re.sub(r'\s+', ' ', s.replace('–', '-')).strip(' :.-')
    for a, b in FIX.items(): s = re.sub(a, b, s, flags=re.I)
    return s
SMALL = {'and', 'of', 'in', 'its', 'to', 'the'}
def title(s):
    ws = [w if w in ('d', 'f-', 'f', '-', 'and') else (w.lower() if w.lower() in SMALL else (w if '-' in w and w[0].islower() else w.capitalize())) for w in s.split()]
    s = s  # noqa
    return ' '.join(ws[:1] and [ws[0][:1].upper() + ws[0][1:]] + ws[1:])

def cbse_physics_xii():
    L = lines('syl_Physics.txt')[343:]; out = []; cur = None
    for l in L:
        m = re.match(r'^#*\s*Unit[\s–-]*[IVX]+\s*:\s*(.+)$', l)
        if m: cur = {'name': clean(m.group(1)), 'topics': []}; out.append(cur); continue
        m = re.match(r'^#*\s*Chapter\s*[–-]\s*\d+\s*:\s*(.+)$', l)
        if m and cur: cur['topics'].append(clean(m.group(1)))
        if re.match(r'^(Practical|PRACTICAL)', l) and out: break
    return [s for s in out if s['topics']] or [s for s in out]
def cbse_chem_xii():
    L = lines('syl_Chemistry.txt')[229:]; topics = []
    for l in L:
        m = re.match(r'^Unit\s*(\d+)\s*:\s*(.+)$', l)
        if m: topics.append(clean(m.group(2)))
        if l.strip().startswith('PRACTICAL') and topics: break
    return [{'name': 'Units', 'topics': topics}]
def cbse_maths_xii():
    L = lines('syl_Maths.txt')[199:]; out = []; cur = None
    for l in L:
        m = re.match(r'^Unit-[IVX]+\s*:\s*(.+)$', l)
        if m: cur = {'name': clean(m.group(1)), 'topics': []}; out.append(cur); continue
        m = re.match(r'^(?:#+\s*)?\d+\.\s+([A-Z][A-Za-z ,\-]{2,70})\s*$', l)
        if m and cur: cur['topics'].append(clean(m.group(1)))
    for s in out:
        if not s['topics']: s['topics'] = [s['name']]
    return out
def jee():
    L = lines('jee.txt'); end = next(i for i, l in enumerate(L) if 'Paper 2A' in l); L = L[:end]
    L = [x for l in L for x in ((['MATHEMATICS', l.strip()[len('MATHEMATICS'):].strip()]) if l.strip().startswith('MATHEMATICS ') else [l])]
    out = []; cur = None
    for l in L:
        if l.strip() in ('MATHEMATICS', 'PHYSICS', 'CHEMISTRY'): cur = {'name': l.strip().capitalize(), 'topics': []}; out.append(cur); continue
        m = re.match(r'^UNITS?\s*([0-9IVX]+)\s*:?\s*(.*)$', l.strip())
        if m and cur:
            toks = []
            for w in m.group(2).split():
                if re.search(r'[a-z]', w) and w not in ('d', 'f-', 'f', 'and', '-'): break
                toks.append(w)
            name = clean(' '.join(toks)) or clean(m.group(2))
            cur['topics'].append(title(name) if not name.startswith('d ') else name.replace('BLOCK ELEMENTS','Block Elements'))
    return [s for s in out if s['topics']]
P = [
 {'id': 'cbse-12-physics', 'name': 'CBSE Class XII Physics (Code 042)', 'sections': cbse_physics_xii(), 'source': {'name': 'CBSE Academic Unit, curriculum 2025-26', 'url': 'https://cbseacademic.nic.in/web_material/CurriculumMain26/SrSec/Physics_SrSec_2025-26.pdf', 'date': '2026-11-28'}},
 {'id': 'cbse-12-chemistry', 'name': 'CBSE Class XII Chemistry (Code 043)', 'sections': cbse_chem_xii(), 'source': {'name': 'CBSE Academic Unit, curriculum 2025-26', 'url': 'https://cbseacademic.nic.in/web_material/CurriculumMain26/SrSec/Chemistry_SrSec_2025-26.pdf', 'date': '2026-11-28'}},
 {'id': 'cbse-12-maths', 'name': 'CBSE Class XII Mathematics (Code 041)', 'sections': cbse_maths_xii(), 'source': {'name': 'CBSE Academic Unit, curriculum 2025-26', 'url': 'https://cbseacademic.nic.in/web_material/CurriculumMain26/SrSec/Maths_SrSec_2025-26.pdf', 'date': '2026-11-28'}},
 {'id': 'jee-main', 'name': 'JEE Main Paper 1 (B.E./B.Tech.)', 'sections': jee(), 'source': {'name': 'NTA syllabus for JEE (Main) 2026, jeemain.nta.nic.in', 'url': 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/10/202510311323551056.pdf', 'date': '2026-11-28'}},
]
for p in P: print(p['id'], [(s['name'], len(s['topics'])) for s in p['sections']], file=sys.stderr)
json.dump(P, open(sys.argv[1], 'w'), indent=1, ensure_ascii=False)
