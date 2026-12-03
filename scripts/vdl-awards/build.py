"""Rebuild data/vdl-awards.tsv from every year in raw/.

    python3 scripts/vdl-awards/build.py           rebuild the file
    python3 scripts/vdl-awards/build.py --check   rebuild in memory and say
                                                  whether the file would change

Years are written newest first, the same order as the VDLDex tab. A year with
unresolved rows is still built from the rows that did resolve; the rest are
named in the summary (run parse.py <year> for the full report).
"""
import contextlib, glob, io, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'data', 'vdl-awards.tsv'))
sys.path.insert(0, HERE)
import parse

def build(check=False):
    years = sorted((int(os.path.basename(p)[:4]) for p in glob.glob(os.path.join(HERE, 'raw', '*.txt'))), reverse=True)
    body, unresolved = [], {}
    for y in years:
        with contextlib.redirect_stdout(io.StringIO()):
            problems = parse.main(y)
        if problems: unresolved[y] = len(problems)
        body += open(os.path.join(HERE, 'out', f'{y}.tsv'), encoding='utf-8').read().splitlines()[1:]
    text = '\t'.join(parse.COLS) + '\n' + '\n'.join(body) + '\n'
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
    span = f'{len(body)} rows across {len(years)} years ({years[-1]}-{years[0]})' if years else 'no years'
    if check:
        print(f'{os.path.relpath(OUT)}: {"unchanged" if text == old else "WOULD CHANGE"} — {span}')
    else:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        open(OUT, 'w', encoding='utf-8').write(text)
        print(f'{os.path.relpath(OUT)}: {"unchanged" if text == old else "updated"} — {span}')
    for y, n in unresolved.items():
        print(f'  {y}: {n} unresolved row(s) left out — run parse.py {y} for details')
    return text == old

if __name__ == '__main__':
    same = build(check='--check' in sys.argv)
    sys.exit(0 if same or '--check' not in sys.argv else 1)
