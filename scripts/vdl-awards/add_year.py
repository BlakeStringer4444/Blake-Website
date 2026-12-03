"""Add one year of VDL results.

    python3 scripts/vdl-awards/add_year.py 2026 /path/to/paste.txt

The paste is the year's VDL awards page copied as text: the NOMINATIONS list
followed by the WINNERS list, exactly as the site shows them. This script

  1. tidies the paste and saves it as raw/<year>.txt (see clean() for what is
     dropped),
  2. parses it and prints the year's report, and
  3. rebuilds data/vdl-awards.tsv from every year in raw/.

Before running it for a new year, make sure vdldex.tsv includes that year's
shows: every award row has to match a show there.
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

KEEP_IN_WINNERS = re.compile(r'^(BEST\b|Gold award|Silver award|\(\d+ tied|Awarded To:|Theatre Company:|Play:)', re.I)

def clean(text):
    """Keep only what the parser reads, so the saved file holds no agents,
    donors, trophy names, presenters or photo credits."""
    lines = text.replace('\r\n', '\n').split('\n')
    try:
        wi = next(i for i, l in enumerate(lines) if l.strip().rstrip(':').upper() == 'WINNERS')
    except StopIteration:
        sys.exit('could not find the WINNERS heading in the paste')
    ni = next((i for i, l in enumerate(lines) if l.strip().rstrip(':').upper() == 'NOMINATIONS'), None)
    if ni is None or ni > wi:
        sys.exit('could not find the NOMINATIONS heading before WINNERS in the paste')
    out = []
    for l in lines[ni:wi]:                                             # anything above NOMINATIONS is dropped
        s = l.strip()
        if re.match(r'^(Agent:|Donated by|Picture by)', s, re.I): continue
        if re.match(r'^(Gold|Silver) award\b', s, re.I): continue      # trophy names
        out.append(l.rstrip())
    out.append('WINNERS')
    for l in lines[wi + 1:]:
        s = l.strip()
        if not KEEP_IN_WINNERS.match(s): continue
        m = re.match(r'^((Gold|Silver) award(\s+\d{4})?)', s, re.I)
        out.append(m.group(1) if m else s)                             # drop ": The ... Trophy"
    return '\n'.join(out).strip() + '\n'

if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    year, paste = int(sys.argv[1]), sys.argv[2]
    os.makedirs(os.path.join(HERE, 'raw'), exist_ok=True)
    raw = os.path.join(HERE, 'raw', f'{year}.txt')
    open(raw, 'w', encoding='utf-8').write(clean(open(paste, encoding='utf-8').read()))
    print(f'saved {os.path.relpath(raw)}\n')

    import parse, build
    problems = parse.main(year)
    print()
    build.build()
    if problems:
        sys.exit(f'\n{year} has unresolved rows (listed above); they are not in the file yet.')
