"""Turns the draw Excel into the programme file of marmi.live: python3 -I program.py draw.xlsx out.json
The chip only makes the key that ties a result to its bird. The chip itself is written too, for the public search of the draw."""
import sys, json, hashlib, re, openpyxl
KIND = lambda c: 'hadad' if c == 'هدد التحدي' else 'tala' if c == 'الطلع' else 'dawo' if c.startswith('دعو') else 'saluki'
races = {}
for row in openpyxl.load_workbook(sys.argv[1], data_only=True).active.iter_rows(min_row=2, values_only=True):
    period, date, group, n, comp, ring, chip, name = row[:8]
    if not name: continue
    comp = comp.strip(); d, m, y = str(date).split('/'); key = f'{y}|{comp}|{group}'
    r = races.setdefault(key, dict(id=key, date=f'{y}-{int(m):02}-{int(d):02}', period='am' if 'الصباح' in period else 'pm', come=' '.join(re.findall('"(.+)"', period)), comp=comp, kind=KIND(comp), group=int(group), stage='first', entries=[]))
    k = hashlib.sha256(f'{comp}|{chip}|{n if not chip else ""}'.encode()).hexdigest()[:12]
    if any(e['k'] == k for e in r['entries']): k += f'-{n}'
    r['entries'].append(dict(k=k, n=int(n) if str(n).strip().isdigit() else ' '.join(str(n).split()), name=re.sub(r'\s+', ' ', str(name)).strip(), ring=str(ring or '').strip(), chip=re.sub(r'\s*/\s*', ' / ', str(chip or '').strip())))
for r in races.values(): r['groups'] = sum(1 for x in races.values() if x['comp'] == r['comp'])
E = [('2027-01-09', 'pm', 'الصقار الواعد'), ('2027-01-09', 'pm', 'تصفيات سباق السلوقي'), ('2027-01-17', 'am', 'نهائي الدعو دولي'), ('2027-01-18', 'am', 'نهائي الدعو محلي (كل الفئات)'), ('2027-01-20', 'am', 'شوط النخبة (محلي)'), ('2027-01-23', 'pm', 'نهائي سباق السلوقي'), ('2027-01-25', 'pm', 'نهائي هدد التحدي'), ('2027-01-27', 'pm', 'المزاين')]
json.dump(dict(year='2027', races=list(races.values()), events=[dict(date=a, period=b, title=c) for a, b, c in E]), open(sys.argv[2], 'w'), ensure_ascii=False)
print(len(races), 'races', sum(len(r['entries']) for r in races.values()), 'entries')
