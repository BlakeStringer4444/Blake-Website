# Spelling decisions

This is a record of the names, roles and titles that were spelt more than one way across the VDL awards pages (1997–2025) and the VDLDex tab, and how each was settled. **All of them are settled.** People and roles are corrected through `NAME_FIXES` and `ROLE_FIXES` in `parse.py`; VDLDex spellings were corrected in the sheet and copied into `vdldex.tsv`.

When a new spelling question turns up, settle it the same way:
- **a person:** add it to `NAME_FIXES`;
- **a role:** add it to `ROLE_FIXES`;
- **a VDLDex show, director or playwright:** change it in the sheet and update `vdldex.tsv`.

Then run `build.py`.

## People (awards file)

| Used | Replaces |
|---|---|
| Andrew Oldroyd | Andrew Olroyd, Andrew Olyroyd |
| Annie Laurenson | Annie Laurensen |
| Chris McLean | Chris Mc Lean |
| Colin Morley | Colin Mortley |
| Dawn Hinrichsen | Dawn Hinrichson |
| Debbie Keyt | Deb Keyt |
| Dina MacNamara | Dina Mac Namara |
| Div Collins | David Collins, David Colins |
| Ewen Crockett | Ewen Crocket |
| Frank Schrever | Frank Shrever |
| Geraldine Clayton-Teychenné | Geraldine Clayton-Teychenn? |
| Graham McGuffie | Graham Mc Guffie |
| Jack Millar | Jack Miller |
| Joan Crosland | Joan Crossland |
| Joan McGrory | Joan McGory |
| Judy Corderoy | Judy Corderey |
| Julie Wade | Julie Anne Wade, Julia Wade |
| Kate Llewelyn | Kate Llewlyn |
| Kathy Lepan-Walker | Kathy Lepan -Walker |
| Kellie Grant | Kelli Grant |
| Maggie McInnes | Maggie Mclnnes |
| Margaret Bayley | Margaret Bailey |
| Mark Stratford | Mark Strattford |
| Maureen McInerney | Maureen Mclnnery |
| Mel De Bono | Mel DeBono |
| Murray McLean | Murray Maclean |
| Nicholas Opolski | Nick Opolski |
| Phil Holmes | Phil Homes |
| Rachael Holt | Rachel Holt |
| Robin Le Blond | Robin LeBlond |
| Sharon Corbier | Sharon Courbier |
| Stelios Karagiannis | Stelios Karagianis |
| Terese Maurici-Ryan | Tess Maurici-Ryan, Terese Maurici, Terese Maurici Ryan |
| Tina Rettke | Tina Reitke |

**Dan West is kept as Dan West.**

## Roles (awards file)

| Year | Person | Used | Replaces |
|---|---|---|---|
| 2012 | Xavier Ryan | David O. Selznick | David 0. Selznick |
| 2015 | Angelo De Cata | John Proctor | John Procter |
| 2001 | Ross Ditchman | Rhys Burns | Rhys Bums |
| 2005 | Joan Crosland | The Receptionist | Rebecca Nurse |

## VDLDex tab (changed in the sheet)

- Charles Dickens (was Dickins)
- Terrence McNally (was Terence)
- Vicki Smith (was Vicky)
- Bryan Thomas (was Brian)
- Terese Maurici-Ryan (was Terese Maurici)
- Mel De Bono (was DeBono)
- *Gas Light* (was *Gaslight*)
- *Witness For The Prosecution*, without "The"
- MMUDS for Mansfield's society (was "Mansfield" in 2023)
- 2003: *Someone Who'll Watch Over Me* (Brighton) and *Set The Traps* (Sherbrooke) separated

*Rumours* and *Rumors* are deliberately kept apart.

## VDL page errors, handled by the parser

| VDL page | Table uses |
|---|---|
| *Calender Girls* (2017) | *Calendar Girls* |
| *It's My Party (and I'll **cry** if I want to)* (2018) | *…Die If I Want To* |
| *F.Scott Fitgerald's The Great Gatsby* (2014) | *The Great Gatsby* |
| *Angels in America … Millen**i**um Approaches* (2008) | *Millennium* |
| *The Beauty Queen of Lee**h**ane* (2001) | *Leenane* |
| *The Sisters Rosen**w**eig* (1998) | *Rosensweig* |
| *Twelve Angry Men* (2014, 2019) · *Summer of the 17th Doll* (2005) | *12 Angry Men* · *Seventeenth* |
| *Wit* (2009) | *W;t* |
| *Doubt* (2010) | *Doubt; A Parable* |
| *The Witness for the Prosecution* (2021) | *Witness For The Prosecution* |
