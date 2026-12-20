#!/usr/bin/env python3
"""Page-by-page metadata audit for Sameh Doss Lower Limb (no book text stored).
Usage: build-lower-page-audit.py /path/to/SAMEH_DOSS_LOWER_LIMB_COMPUTER_VERSION.pdf
Writes anatomy/lower-page-audit.json: per PDF page chars/words/sha256 of
normalized extracted text + lessons covering that printed page, plus summary.
Only hashes/counts are published; the book text stays on the user's device."""
import hashlib, json, re, subprocess, sys, unicodedata
from pathlib import Path
root = Path(__file__).resolve().parent.parent
pdf = Path(sys.argv[1])
raw = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], capture_output=True, check=True).stdout.decode('utf-8', 'replace')
pages = raw.split('\f')
if pages and not pages[-1].strip():
    pages.pop()
audit = json.loads((root/'anatomy/lower-audit.json').read_text())
def parse_pages(s):
    out=[]
    for part in str(s).split(','):
        part=part.strip()
        if '-' in part:
            a,b=part.split('-',1); out += list(range(int(a), int(b)+1))
        elif part.isdigit(): out.append(int(part))
    return out
cover={}
for les in audit['lessons']:
    for p in parse_pages(les['pages']): cover.setdefault(p,[]).append(les['id'])
rows=[]; total_chars=0; no_text=[]
for i,text in enumerate(pages,1):
    norm=' '.join(unicodedata.normalize('NFC',text).split())
    chars=len(norm); total_chars+=chars
    if chars==0: no_text.append(i)
    rows.append({'pdfPage':i,'printedPage':i,'chars':chars,'words':len(norm.split()) if norm else 0,
                 'textSha256':hashlib.sha256(norm.encode()).hexdigest()[:16],
                 'replacementChars':text.count('\ufffd'),
                 'lessons':cover.get(i,[]),
                 'status':'image-only' if chars==0 else ('covered' if cover.get(i) else 'front/back-matter')})
covered=[r['pdfPage'] for r in rows if r['lessons']]
summary={'pdfPages':len(rows),'totalChars':total_chars,'totalRawChars':sum(len(t) for t in pages),'pagesWithoutText':no_text,
 'coveredPrintedPages':[min(covered),max(covered)] if covered else [],
 'coveredPageCount':len(covered),
 'uncoveredContentPages':[r['pdfPage'] for r in rows if not r['lessons'] and 3<=r['pdfPage']<=134],
 'lessons':audit['summary'],
 'sourcePdfSha256':hashlib.sha256(pdf.read_bytes()).hexdigest(),
 'note':'Metadata only (counts+hashes). Display on device is the original PDF blob; no book text in repo.'}
out={'version':'lower-page-audit-v1','generated':'2026-12-20','summary':summary,'pages':rows}
(root/'anatomy/lower-page-audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
print(json.dumps(summary,ensure_ascii=False))
