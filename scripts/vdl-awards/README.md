# VDL awards

Builds `data/vdl-awards.tsv`, a table of every Victorian Drama League nomination and award, 1997 onwards (there were no awards in 2020). Each row joins to a show in the VDLDex tab by year, production and company.

## Adding a new year (e.g. 2026)

1. **Add the year's shows to VDLDex first.** Every award row has to match a show in `vdldex.tsv`. That file is a snapshot of the VDLDex sheet tab with these columns:

   ```
   YEAR	PRODUCTION	COMPANY	GENRE	DIRECTOR	PLAYWRIGHT
   ```

   To refresh it, copy the tab and save it over `vdldex.tsv`, keeping it tab-separated with the header row.
2. **Copy the year's VDL awards page** as text, with the NOMINATIONS list followed by the WINNERS list, and save it to a file.
3. **Run:**

   ```
   python3 scripts/vdl-awards/add_year.py 2026 path/to/paste.txt
   ```

   The script tidies the paste into `raw/2026.txt`, prints the year's report and rebuilds `data/vdl-awards.tsv`.
4. **Read the report.** A row only goes into the file when it resolves cleanly. Anything else is listed under *problems* and left out, for example:
   - a title that isn't in VDLDex,
   - a company that doesn't agree with VDLDex,
   - a winner that can't be matched to its nomination.

   Fix the cause and run the command again. Usually the fix is a VDLDex row or a new entry in one of the tables at the top of `parse.py`.
5. Paste the updated `data/vdl-awards.tsv` into the awards tab of the sheet.

## Other commands

| Command | What it does |
|---|---|
| `python3 scripts/vdl-awards/parse.py 2015` | Shows one year's report |
| `python3 scripts/vdl-awards/build.py` | Rebuilds the whole file from `raw/` |
| `python3 scripts/vdl-awards/build.py --check` | Reports whether a rebuild would change the file. Run it after editing `parse.py`: a change meant for one year shouldn't move any other. |

## Columns

| Column | Meaning |
|---|---|
| YEAR | Festival year |
| CATEGORY | One of: Production, Director, Lead Female, Lead Male, Supporting Female, Supporting Male, Minor Role Female, Minor Role Male, Set, Lighting, Sound, Costume, Props |
| GENRE | Comedy or Drama; blank when the award wasn't split (design awards, every award in 2021, and everything from 2001 back) |
| RESULT | Gold, Silver or Nominee. Ties are kept. |
| NAME | The people, comma-separated; blank when the award went to the production (always for Production, and for technical awards in 1997–2000) |
| ROLE | The character(s), for acting awards when the VDL lists them |
| PRODUCTION, COMPANY | VDLDex's spelling, so the two tabs join |
| AS_LISTED | The VDL's own heading for the award |

Agents, donors, trophy names, presenters and adjudicator awards are not captured, and `add_year.py` removes them from the saved raw text.

## Tables in `parse.py` worth knowing

| Table | What it's for | Example |
|---|---|---|
| `COMPANY_ALIASES` | VDL company names that can't be matched automatically | "Werribee Theatre Co." → Wyndham |
| `TITLE_ALIASES` | Stylised titles | *W;t* = *Wit* |
| `NAME_FIXES` | Confirmed corrections to people's names, applied in every year | Colin Mortley → Colin Morley |
| `ROLE_FIXES` | Confirmed corrections to a role, keyed by year, person and role | 2005 Joan Crosland: Rebecca Nurse → The Receptionist |

`typos.md` records every spelling decision made so far.
