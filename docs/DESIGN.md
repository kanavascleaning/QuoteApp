=== DESIGN SPEC ===

COLOURS (define as CSS variables / theme tokens, and use ONLY these):
- ink (header bar, total bar): #0F1B26
- heading text: #0A141C
- body text: #0F1B26
- muted text (helper text, labels, dates): #4A5967
- page background: #E7ECF0
- surface (rows, fields, nav): #FFFFFF
- row border: #C3CDD6
- field border: #AEBAC5
- divider / nav border: #B9C4CE
- accent (primary buttons, links, active nav): #1F6FC4
- accent hover/pressed: #1A5FA8
- accent on dark backgrounds (small text on ink): #8FB4DA
- tag background: #DCE8F4, tag text: #144F8F
- success dot: #4FB286
- danger text/border: #A32D2D
- No gradients. No shadows. No decorative circles or patterns.
- Every heading and label must have an explicit colour from this list.
  Never rely on inherited or default colours (a heading was previously
  too faint to read).

SHAPE:
- Corner radius 4px on buttons, fields, rows, and cards. 3px on tags.
  No pill shapes, no large rounded cards.
- 1px borders. Rows in a list share borders (no gaps between rows).

TYPE:
- Fonts: IBM Plex Sans (400 and 500 only) and IBM Plex Mono (400 and 500).
  Self-host them with @fontsource packages (not Google Fonts links) so the
  app looks identical offline. Remove the old Fraunces, DM Sans, DM Mono
  and Inter fonts and their links/imports.
- Page title: 22px, weight 500, colour heading text, line-height 1.25
- Section heading: 16px, weight 500
- Body: 14px. Helper text: 13px muted. Labels above fields: 12px,
  weight 500, muted. Minimum text size anywhere: 12px.
- All prices, quantities and totals use IBM Plex Mono, weight 500, with
  tabular numbers.
- No uppercase or letter-spaced "eyebrow" labels. No negative letter
  spacing anywhere (words were previously running together).
- Remove every eyebrow line such as "Clearpane / 01", "Clearpane / 02",
  "Clearpane / archive", "Clearpane / saved quote".

SPACING (4px grid):
- Screen side padding 16px. Space between sections 28px.
- List rows: padding 13px 16px. Field height 42-46px.
- Minimum tap target 44px. Primary buttons 50-52px high, full width.
- Space between a label and its field 8px. Between stacked fields 16px.
- Enough bottom padding on every screen that the last element is never
  hidden behind the navigation bar or any docked bar.

HEADER (all screens):
- Full-width ink (#0F1B26) bar, padding 14px 16px.
- Left: the logo icon at 30x30, then "CleanerPane" (15px, weight 500,
  #EAF0F5), then a 1px divider (#3A4C5C) with 8px spacing either side,
  then "Quoting" (13px, #8FB4DA). Keep them on one line with clear gaps.
- Right: keep the existing "Ready" status indicator, restyled: 12px
  #8FB4DA text with a 7px success-colour dot.

BOTTOM NAVIGATION (all screens):
- Full-width flat bar fixed to the bottom, white, 1px top border
  (#B9C4CE). NOT a floating pill. Respect the device safe area inset.
- Two items, each equal width: "Quotes" (document icon, goes to the
  current Home route) and "Settings" (cog icon). Label 12px, icon 20px.
- Active item: accent colour text and a 3px accent bar along its top
  edge. Inactive: muted text.
- Both items must be fully visible on a narrow phone screen. (Previously
  the Settings tab was cut off at the right edge in screenshots, so test
  at 360px width.)

BUTTONS:
- Primary: accent fill, white text, 15px weight 500, 4px radius.
- Secondary: white fill, 1px accent border, accent text.
- Destructive: white fill, 1px #C3CDD6 border, #A32D2D text.
- Every button has an icon (18-20px) to the left of its label.

ICONS: use the icon set already in the project (lucide) at consistent
sizes and stroke widths.

=== END DESIGN SPEC ===
