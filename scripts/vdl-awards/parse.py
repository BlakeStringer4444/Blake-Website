"""Turn one VDL year (nominations, then winners) into award rows.

    python3 scripts/vdl-awards/parse.py 2025   -> report for raw/2025.txt

Usually run through add_year.py (a new year) or build.py (everything).

Each nomination is one row. Winners are matched back onto their nomination
(Gold / Silver); everyone else is Nominee. Every row is tied to a show in the
VDLDex tab (vdldex.tsv) by year + title, using the company to break ties, and
written with VDLDex's own spelling of the production and company so the two
tabs join. Nothing is guessed: anything that doesn't resolve cleanly is listed
in the report and left out of the file until it's settled.
"""
import re, sys, os, unicodedata
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
COLS = ['YEAR', 'CATEGORY', 'GENRE', 'RESULT', 'NAME', 'ROLE', 'PRODUCTION', 'COMPANY', 'AS_LISTED']

# ── VDL long company names -> VDLDex short names, where containment can't tell.
#    Grown year by year as new ones turn up.
COMPANY_ALIASES = {
    'strathmoretheatricalartsgroup': 'STAG',
    'strathmoretheatreartsgroup': 'STAG',      # 2017's wording
    # Powderkeg Players is Sunshine Community Theatre's banner: the VDL's 2015
    # caption for Powderkeg's Ruben Guthrie reads "...for Sunshine Community Theatre"
    'sunshinecommunitytheatre': 'Powderkeg Players',
    # Werribee Theatre Co. became Wyndham Theatre Company (VDLDex files its
    # 2011 'Allo 'Allo, directed by Alaine Beek, under Wyndham)
    'werribeetheatre': 'Wyndham',
    'athenaeumtheatre': 'Lilydale',               # 1998: "Athenaeum Theatre Co." = Lilydale Athenaeum
    'mansfield': 'MMUDS',
    'aspect': 'Aspect Inc',                       # 2026 misspells it "Aspect Thetare"                        # "Mansfield (MMDS)" in 2003
}

# Stylised titles fold to nothing like their plain spelling: Margaret Edson's
# play is "W;t" (VDLDex), which the VDL writes "Wit". Folded form -> folded form.
TITLE_ALIASES = {'wt': 'wit'}

# Corrections to a person's name, confirmed by Blake. Applied to nominations
# and winners alike, before anything is matched. Use it for names the VDL page
# mangled, or once a spelling has been settled for someone written two ways.
NAME_FIXES = {
    'Geraldine Clayton-Teychenn?': 'Geraldine Clayton-Teychenné',   # 2006: broken é on the VDL page
    # Spellings settled by Blake (see typos.md)
    'Colin Mortley': 'Colin Morley',
    'Tess Maurici-Ryan': 'Terese Maurici-Ryan',
    'Terese Maurici': 'Terese Maurici-Ryan',
    'Terese Maurici Ryan': 'Terese Maurici-Ryan',
    'David Collins': 'Div Collins',          # only VDL use: 2015, Aalst (Moreland)
    'David Colins': 'Div Collins',
    'Mel DeBono': 'Mel De Bono',
    'Dina Mac Namara': 'Dina MacNamara',
    'Andrew Olroyd': 'Andrew Oldroyd',
    'Andrew Olyroyd': 'Andrew Oldroyd',
    'Dawn Hinrichson': 'Dawn Hinrichsen',
    'Mark Strattford': 'Mark Stratford',
    'Maggie Mclnnes': 'Maggie McInnes',      # lower-case L for capital I
    'Margaret Bailey': 'Margaret Bayley',
    'Annie Laurensen': 'Annie Laurenson',
    'Joan Crossland': 'Joan Crosland',
    'Stelios Karagianis': 'Stelios Karagiannis',
    'Sharon Courbier': 'Sharon Corbier',
    'Ewen Crocket': 'Ewen Crockett',
    'Phil Homes': 'Phil Holmes',
    'Graham Mc Guffie': 'Graham McGuffie',
    'Robin LeBlond': 'Robin Le Blond',
    'Rachel Holt': 'Rachael Holt',
    'Joan McGory': 'Joan McGrory',
    'Murray Maclean': 'Murray McLean',
    'Judy Corderey': 'Judy Corderoy',
    'Chris Mc Lean': 'Chris McLean',
    'Tina Reitke': 'Tina Rettke',
    'Maureen Mclnnery': 'Maureen McInerney',
    'Kathy Lepan -Walker': 'Kathy Lepan-Walker',
    'Nick Opolski': 'Nicholas Opolski',
    'Frank Shrever': 'Frank Schrever',
    'Jack Miller': 'Jack Millar',
    'Julie Anne Wade': 'Julie Wade',
    'Julia Wade': 'Julie Wade',
    'Deb Keyt': 'Debbie Keyt',
    'Kate Llewlyn': 'Kate Llewelyn',
    'Kelli Grant': 'Kellie Grant',
}

# Corrections to a role, confirmed by Blake: (year, person, role as the VDL
# wrote it) -> role. Keyed this tightly because the same role name can be
# right elsewhere (Rebecca Nurse is correct for The Crucible).
ROLE_FIXES = {
    (2012, 'Xavier Ryan', 'David 0. Selznick'): 'David O. Selznick',
    (2015, 'Angelo De Cata', 'John Procter'): 'John Proctor',
    (2001, 'Ross Ditchman', 'Rhys Bums'): 'Rhys Burns',
    (2005, 'Joan Crosland', 'Rebecca Nurse'): 'The Receptionist',
}

def fold(s):
    """Lower-case, straight quotes, accents removed, punctuation gone, and "&"
    read as "and" (Mother & Son vs Mother And Son)."""
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    s = re.sub(r'\s*&\s*', ' and ', s).lower()
    # number words as digits: VDL "Twelve Angry Men" = VDLDex "12 Angry Men"
    s = re.sub(r'\b(' + '|'.join(NUMBERS) + r')\b', lambda m: str(NUMBERS.index(m.group(1)) + 1), s)
    # ...and ordinals: VDL "Summer of the 17th Doll" = VDLDex "Seventeenth"
    s = re.sub(r'\b(' + '|'.join(ORDINALS) + r')\b', lambda m: str(ORDINALS.index(m.group(1)) + 1), s)
    s = re.sub(r'\b(\d+)(st|nd|rd|th)\b', r'\1', s)
    return re.sub(r'[^a-z0-9]', '', s)

NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
           'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
           'eighteen', 'nineteen', 'twenty']
ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth',
            'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth',
            'seventeenth', 'eighteenth', 'nineteenth', 'twentieth']

def words(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return [w for w in re.split(r'[^a-z0-9]+', s) if w and w not in ('and', 'the')]

def tidy(s):
    s = s.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    return re.sub(r'\s+', ' ', s).strip()

def people(s):
    """'A, B and C' / 'A & B' -> 'A, B, C' — the VDLDex DIRECTOR column's style."""
    s = tidy(s)
    if re.fullmatch(r'[-–—]*', s): return ''          # "-": nominated, nobody named
    # "Sound & Video Design - X; Animation - Y" -> keep the people, drop the job labels
    if ';' in s or re.search(r'\s[-–]\s', s):
        s = ', '.join(re.split(r'\s[-–]\s', part)[-1] for part in s.split(';'))
    parts = re.split(r'\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*|\s*/\s*', s)
    # "Wendy Drowley & Team": keep the named people only
    parts = [p for p in (x.strip() for x in parts)
             if p and p.lower() not in ('team', 'the team', 'crew', 'cast', 'the cast', 'others', 'and others', 'various')]
    # "Pip and Robin Le Blond": a lone first name shares the next person's surname
    for i in range(len(parts) - 2, -1, -1):
        nxt = parts[i + 1].split(' ', 1)
        if ' ' not in parts[i] and len(nxt) == 2:
            parts[i] += ' ' + nxt[1]
    return ', '.join(parts)

def category(heading):
    h = heading.lower()
    # blank when the award isn't split by genre: design awards ("in a COMEDY or
    # a DRAMA"), and years with one combined category (2021: "BEST ACTRESS")
    genre = '' if 'comedy or a drama' in h else 'Comedy' if 'comedy' in h else 'Drama' if 'drama' in h else ''
    # props first: 2015's "HAND and SET PROPERTIES" is Props, not Set
    for key, cat in [('propert', 'Props'), ('props', 'Props'), ('set design', 'Set'), ('lighting', 'Lighting'),
                     ('sound', 'Sound'), ('costume', 'Costume'),
                     ('technical operation', 'Technical Operation'), ('stage management', 'Stage Management')]:   # last two from 2026
        if key in h: return cat, genre
    if re.search(r'\bset\b', h): return 'Set', genre          # 2001: plain "BEST SET"
    # 2026 words acting awards "Best Actor in a Minor Female Role": gender from
    # "Female"/"Male" as well as "Actress"/"Actor".
    sex = 'Female' if ('actress' in h or 'female' in h) else 'Male'
    if 'minor' in h:        return 'Minor Role ' + sex, genre
    if 'supporting' in h:   return 'Supporting ' + sex, genre
    if 'director' in h:     return 'Director', genre
    if 'production' in h:   return 'Production', genre
    if 'actress' in h or 'actor' in h: return 'Lead ' + sex, genre
    return '?', genre

def split_role(who):
    """'Name as Role' (2021 on) or 'Name "Role"' (2019 and earlier, sometimes
    several: 'Ben Mitchell "Skipper", "Farmer" & Others')."""
    who = tidy(who)
    if ' as ' in who:
        name, role = who.split(' as ', 1)
    elif '"' in who:
        name, role = who.split('"', 1)
        role = role.replace('"', '').replace(" '? ", ' – ')    # "'?" is a dash the VDL page mangled
    else:
        return who, ''
    # quote marks around role names go ("'Lane' , 'Merriman'" -> "Lane, Merriman");
    # apostrophes inside a name ("Mam's Doctor") stay
    role = role.replace('"', '').replace(" '? ", ' – ')    # "'?" is a dash the VDL page mangled
    # (only when the role opens with one: "Major W.H. 'Warnie' Lewis" keeps its nickname quotes)
    if role.strip().startswith("'"):
      role = re.sub(r"(?:(?<=^)|(?<=[\s,]))'|'(?=\s*,|$)", '', role.strip())
    role = re.sub(r'\s+,', ',', role)
    # 2026 repeats the actor's name after the role: "Gertrude - Emma Langridge"
    m = re.match(r'(.*\S)\s+[-–]\s+(.+)$', role)
    if m and fold(m.group(2)) == fold(name): role = m.group(1)
    return name.strip(), tidy(role)

TITLE = re.compile(r'\[([^\]]+)\]\(')
HEADING = re.compile(r'^BEST\b', re.I)

def parse(text):
    lines = [l.rstrip('\n') for l in text.splitlines()]
    try:
        ni = next(i for i, l in enumerate(lines) if l.strip().rstrip(':').upper() == 'NOMINATIONS')
        wi = next(i for i, l in enumerate(lines) if l.strip().rstrip(':').upper() == 'WINNERS')
    except StopIteration:
        sys.exit('could not find the NOMINATIONS / WINNERS headings')

    noms, heading = [], None
    i = ni + 1
    while i < wi:
        l = lines[i]
        if HEADING.match(l.strip()):
            heading = tidy(l)
        elif heading and l.strip() and ('\t[' in l or l.startswith('[') or
                                        (i + 1 < wi and '\tAuthor:' in lines[i + 1])):
            # 2013 has no links at all: an entry is whatever sits above the
            # "Company<TAB>Author:" line
            # 2018 lists production nominees as just the play link, no name column;
            # 2014 has one play with no link at all ("F.Scott Fitgerald's The Great Gatsby")
            who, rest = l.split('\t', 1) if '\t' in l else ('', l)
            m = TITLE.search(rest) or re.match(r'(.+)()', rest.strip())
            company = tidy(lines[i + 1].split('\t', 1)[0]) if i + 1 < wi else ''
            cat, genre = category(heading)
            name, role = tidy(who), ''
            if cat.startswith(('Lead', 'Supporting', 'Minor')):
                name, role = split_role(name)
            if m and name.lower().endswith(' for ' + tidy(m.group(1)).lower()):
                name = name[:-len(' for ' + tidy(m.group(1)))]     # "Mel DeBono for Theft"
            if cat == 'Production':
                name = ''            # the nominee is the production itself
            noms.append(dict(cat=cat, genre=genre, heading=heading, name=people(name) if name else '',
                             role=tidy(role), title=tidy(m.group(1)) if m else '', vdl_company=company,
                             result='Nominee'))
        i += 1

    wins, heading, tier, cur = [], None, None, {}
    for l in lines[wi + 1:]:
        s = l.strip()
        if HEADING.match(s):
            heading, tier, cur = tidy(s), None, {}
        elif re.match(r'^(Gold|Silver)\s+award', s, re.I):
            tier, cur = s.split()[0].capitalize(), {}
        elif s.startswith('Awarded To:'):
            cur['who'] = tidy(s[len('Awarded To:'):])
        elif s.startswith('Theatre Company:'):
            cur['company'] = tidy(s[len('Theatre Company:'):])
        elif s.startswith('Play:') and heading:
            m = TITLE.search(s)
            cat, genre = category(heading)
            who = cur.get('who', '')
            name = split_role(who)[0] if cat.startswith(('Lead', 'Supporting', 'Minor')) else who
            if cat == 'Production': name = ''     # 2019 names the company here; the production is the nominee
            wins.append(dict(cat=cat, genre=genre, heading=heading, tier=tier or '?',
                             name=people(name) if name else '', title=tidy(m.group(1)) if m else '',
                             vdl_company=cur.get('company', '')))
            cur = {}
    return noms, wins

def load_vdldex():
    rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(HERE, 'vdldex.tsv'), encoding='utf-8')]
    hdr = rows[0]
    return [dict(zip(hdr, r)) for r in rows[1:]]

def company_matches(short, long):
    """VDLDex short name vs the VDL's long name. Contained outright ("1812
    Theatre" in "The 1812 Theatre Ltd."), word by word for joint productions
    ("Peridot & Encore" in "Peridot Theatre Inc. and Encore Theatre Inc."),
    or through the alias table for acronyms (STAG)."""
    f = fold(long)
    for k, v in COMPANY_ALIASES.items():
        if k in f and v == short: return True
    if fold(short) in f: return True
    # acronyms: "ARC" = Amateur Repertory Company
    initials = ''.join(w[0] for w in words(long) if w not in ('inc', 'co', 'ltd', 'of'))
    if short.isupper() and len(short) >= 3 and fold(short) == initials: return True
    lw = set(words(long))
    if all(w in lw for w in words(short)): return True
    # the VDL's name is the shorter one: "The Basin" = VDLDex "Basin Theatre"
    if lw and all(w in set(words(short)) for w in lw): return True
    # abbreviated words: "The Basin Th Gp" = Basin Theatre, "Geelong Rep" = Geelong Repertory
    return all(any(w == x or (min(len(w), len(x)) >= 2 and (w.startswith(x) or x.startswith(w)))
                   for x in lw) for w in words(short))

def main(year):
    noms, wins = parse(open(os.path.join(HERE, 'raw', f'{year}.txt'), encoding='utf-8').read())
    for x in noms + wins:
        if x['name']:
            x['name'] = ', '.join(NAME_FIXES.get(nm, nm) for nm in x['name'].split(', '))
    for n in noms:
        n['role'] = ROLE_FIXES.get((year, n['name'], n['role']), n['role'])
    vdldex = load_vdldex()
    shows = [r for r in vdldex if r['YEAR'] == str(year)]
    problems, companies, recased = [], {}, set()

    # A name that differs from a VDLDex director or playwright only in its
    # capitals takes VDLDex's ("Sharon MAine" -> "Sharon Maine"), so one person
    # is spelled one way across both tabs. Anything beyond capitals — Deb vs
    # Debbie, Jen vs Jennifer — is left exactly as the VDL wrote it.
    known = {}
    for r in vdldex:
        for col in ('DIRECTOR', 'PLAYWRIGHT'):
            for nm in re.split(r',\s*', r[col]):
                nm = nm.strip()
                if nm: known.setdefault(nm.lower(), nm)
    # Same rule within the year: "simon carroll" takes the casing the VDL used
    # for him elsewhere that year ("Simon Carroll").
    for n in noms:
        for nm in n['name'].split(', '):
            if nm and nm != nm.lower(): known.setdefault(nm.lower(), nm)
    for n in noms:
        if not n['name']: continue
        parts = []
        for nm in n['name'].split(', '):
            k = known.get(nm.lower())
            if k and k != nm: recased.add(f'"{nm}" -> "{k}"'); nm = k
            parts.append(nm)
        n['name'] = ', '.join(parts)
    for w in wins:
        if w['name']:
            w['name'] = ', '.join(known.get(nm.lower(), nm) for nm in w['name'].split(', '))

    # tie each nomination to its VDLDex show
    subtitled, retitled = set(), set()
    for n in noms:
        cands = [s for s in shows if TITLE_ALIASES.get(fold(s['PRODUCTION']), fold(s['PRODUCTION'])) == fold(n['title'])]
        if not cands:
            # The VDL sometimes lists a play under its full title, subtitle and
            # all ("Puffs, or Seven Increasingly Eventful Years..."), where
            # VDLDex has the short one. Accept the short title only when what
            # follows it on the VDL starts like a subtitle.
            def is_subtitle_of(short, full):
                m = re.match(re.escape(short) + r'\s*([,:;(\-]|\bor\b)', full, re.I)
                return bool(m)
            cands = [s for s in shows if is_subtitle_of(s['PRODUCTION'], n['title'])]
            if cands: subtitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}'")
        if not cands:
            # ...and the other way round: VDL "Doubt", VDLDex "Doubt; A Parable".
            # The company has to agree, since a short title is easier to share.
            cands = [s for s in shows if is_subtitle_of(n['title'], s['PRODUCTION'])
                     and company_matches(s['COMPANY'], n['vdl_company'])]
            if len(cands) == 1: retitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}'")
        if not cands:
            # Same main title, different subtitle, same company: the VDL's
            # "It's My Party (and I'll cry if I want to)" is VDLDex's "(And I'll
            # Die If I Want To)". Accepted only with the company agreeing, and
            # reported so the VDL's wording can be checked.
            main = lambda t: fold(re.split(r'\s*[(:]|\s+-\s+', t)[0])
            cands = [s for s in shows if main(s['PRODUCTION']) == main(n['title'])
                     and company_matches(s['COMPANY'], n['vdl_company'])]
            if len(cands) == 1: retitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}'")
        if not cands:
            # A leading "The" on one side only: VDL "The Witness for the
            # Prosecution", VDLDex "Witness For The Prosecution".
            nothe = lambda t: re.sub(r'^the', '', fold(t))
            cands = [s for s in shows if nothe(s['PRODUCTION']) == nothe(n['title'])
                     and company_matches(s['COMPANY'], n['vdl_company'])]
            if len(cands) == 1: retitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}'")
        if not cands:
            # The VDL's title is longer and contains VDLDex's ("F.Scott Fitgerald's
            # The Great Gatsby"; 2026's "The Tragedy of Hamlet Prince of Denmark"),
            # and the company agrees.
            cands = [s for s in shows if company_matches(s['COMPANY'], n['vdl_company'])
                     and len(fold(s['PRODUCTION'])) >= 6 and fold(s['PRODUCTION']) in fold(n['title'])]
            if len(cands) == 1: retitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}'")
        if not cands:
            # A misspelt title ("Calender Girls"): nearly the same letters and
            # the same company. Reported alongside the subtitle cases.
            import difflib
            cands = [s for s in shows if company_matches(s['COMPANY'], n['vdl_company'])
                     and difflib.SequenceMatcher(None, fold(s['PRODUCTION']), fold(n['title'])).ratio() >= 0.85]
            if len(cands) == 1: retitled.add(f"'{n['title']}' -> '{cands[0]['PRODUCTION']}' (spelling)")
        if len(cands) > 1:
            cands = [s for s in cands if company_matches(s['COMPANY'], n['vdl_company'])]
        if len(cands) == 1:
            s = cands[0]
            n['production'], n['company'] = s['PRODUCTION'], s['COMPANY']
            if not company_matches(s['COMPANY'], n['vdl_company']):
                # held back, not written: the title matched but the company didn't
                problems.append(f"company mismatch, row held back: VDL '{n['vdl_company']}' vs VDLDex '{s['COMPANY']}' for {n['title']}")
                n['production'] = n['company'] = None
                continue
            companies[n['vdl_company']] = s['COMPANY']
        else:
            n['production'] = n['company'] = None
            problems.append(f"{'no' if not cands else 'several'} VDLDex match for '{n['title']}' ({n['vdl_company']}) in {year}")

    # mark winners on their nomination
    for w in wins:
        hits = [n for n in noms if n['cat'] == w['cat'] and n['genre'] == w['genre']
                and fold(n['title']) == fold(w['title']) and fold(n['vdl_company']) == fold(w['vdl_company'])
                and (not w['name'] or fold(n['name']) == fold(w['name']))]
        if len(hits) == 1:
            if hits[0]['result'] != 'Nominee':
                problems.append(f"two winners land on one nomination: {w}")
            hits[0]['result'] = w['tier']
        else:
            problems.append(f"winner not matched to exactly one nomination ({len(hits)}): "
                            f"{w['tier']} {w['cat']} {w['genre']} — {w['name'] or '(production)'} / {w['title']}")

    order = {'Gold': 0, 'Silver': 1, 'Nominee': 2}
    seen, out = [], []
    for n in noms:
        key = (n['cat'], n['genre'])
        if key not in seen: seen.append(key)
    # one fixed category order every year (2018's page shuffles them)
    CATS = ['Set', 'Lighting', 'Sound', 'Costume', 'Props', 'Technical Operation', 'Stage Management', 'Minor Role Female', 'Minor Role Male',
            'Supporting Female', 'Supporting Male', 'Lead Female', 'Lead Male', 'Director', 'Production']
    GEN = ['', 'Comedy', 'Drama']
    seen.sort(key=lambda k: (CATS.index(k[0]) if k[0] in CATS else 99, GEN.index(k[1]) if k[1] in GEN else 9))
    for key in seen:
        group = [n for n in noms if (n['cat'], n['genre']) == key]
        group.sort(key=lambda n: order.get(n['result'], 9))      # stable: page order within each result
        for n in group:
            if n['production'] is None: continue
            out.append([str(year), n['cat'], n['genre'], n['result'], n['name'], n['role'],
                        n['production'], n['company'], n['heading']])

    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    with open(os.path.join(HERE, 'out', f'{year}.tsv'), 'w', encoding='utf-8') as f:
        f.write('\t'.join(COLS) + '\n')
        for r in out: f.write('\t'.join(r) + '\n')

    # ── report
    from collections import Counter
    print(f'{year}: {len(noms)} nominations parsed, {len(out)} written, {len(wins)} winners read')
    print('  results:', dict(Counter(r[3] for r in out)))
    print('  categories:', len(seen), '—', ', '.join(f"{c}{' (' + g + ')' if g else ''}" for c, g in seen))
    per = Counter((r[1], r[2]) for r in out if r[3] == 'Gold')
    no_gold = [f'{c} {g}'.strip() for c, g in seen if per[(c, g)] == 0]
    tied = [f'{c} {g}'.strip() + f' ({per[(c, g)]})' for c, g in seen if per[(c, g)] > 1]
    print('  categories with no Gold:', no_gold or 'none')
    print('  tied Golds:', tied or 'none')
    print('  short title used for a subtitled VDL listing:', ', '.join(sorted(subtitled)) or 'none')
    print('  VDL title differs from VDLDex (matched with the company agreeing):', ', '.join(sorted(retitled)) or 'none')
    print('  company names mapped:')
    for k, v in sorted(companies.items()): print(f'    {k}  ->  {v}')
    print('  capitals matched to VDLDex:', ', '.join(sorted(recased)) or 'none')
    print('  problems:', 'none' if not problems else '')
    for p, n in Counter(problems).items(): print('   -', p + (f'  (x{n})' if n > 1 else ''))
    return problems

if __name__ == '__main__':
    sys.exit(1 if main(int(sys.argv[1])) else 0)
