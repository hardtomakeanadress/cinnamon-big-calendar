# Big Calendar

A large, configurable month-view calendar for the Cinnamon desktop, with events
from the calendars already connected in Online Accounts.

![Big Calendar showing September 2026](screenshot.png)

Size, colours, layout and event display style are configurable. It reads the calendars your system already knows about, so
there is nothing to log into and no password to give it.

---

## What it does

- **Month view** with the day numbers, week numbers (ISO 8601 or North
  American), and weekends tinted in their own colour.
- **Your events**, from enabled, selected calendars in Online Accounts: Google, Nextcloud,
  Microsoft, CalDAV, or a local one. Shown as coloured dots, coloured bars, or
  the event titles themselves — whichever fits your desktop. An event that
  arrives from more than one calendar — a shared invitation, or a calendar
  subscribed twice — is drawn once; it is one thing happening once.
- **Hover tooltips** headed by the date, listing that day's events with their
  start times, each row filled with its own calendar's colour.
- **Paging** through months with the arrows or the scroll wheel, and the month
  you were on is remembered for next time. Whenever you are looking at some
  other month, a **Today** button appears in the header to bring you back.
- **Everything scales** from one setting: text size drives the whole calendar,
  from a 466×329 corner widget at 100 % up to 1754×995 at 400 %, which is
  nearly the full width of a 1920-wide screen. The default, 200 %, gives
  893×555.
- Light and dark themes both work — it starts from the Mint-Y palette and every
  colour is a setting.
- Events update when the local calendar service reports a change. The **Refresh events**
  action in the right-click menu asks that service to
  synchronize online now, without blocking the desktop.

## Event updates

Events created in a browser or on a phone first need to reach the local calendar
service. The desklet requests online synchronization every **five minutes** by
default; use **Refresh events** in the right-click menu for an earlier download. **Today** and the month arrows only change the displayed
dates and reread local data.

Once the service reports a cache change, the desklet batches notifications for
250 ms and reads the affected calendars. It redraws only if displayed events
changed. Repeated online refresh requests are limited to one batch per 30 seconds.
A sync request does not mean the download has finished. Offline or failed calendars
keep their last successfully loaded events for the displayed range.

The **Background refresh interval** controls both online sync requests and local
recovery checks. Find it under **Configure → Events → Background refresh**.
Choose **1, 5, 10, 15, 20 or 30 minutes**, or **1, 2 or 4 hours**. The default
is **5 minutes**, recommended for timely updates without excessive requests.
One minute checks more often; longer intervals reduce network activity.
Requests are asynchronous and
coalesced, and unchanged events do not trigger redraws. Provider download time
can vary; no global account synchronization settings are changed.

## Requirements

- Cinnamon 6.0 or newer.
- For events: at least one account added in **System Settings → Online
  Accounts** (or Online Accounts in the Cinnamon settings). The desklet needs
  `gir1.2-ecal-2.0`, `gir1.2-edataserver-1.2` and `gir1.2-ical-3.0`, which
  Cinnamon depends on already.

Without a connected account the calendar still works; it just has no events to
show.

## Installing

Two lines in a terminal. No root, nothing outside your home directory:

```sh
curl -fsSLO https://github.com/hardtomakeanadress/cinnamon-big-calendar/releases/latest/download/bigCalendar@adis.zip
unzip -q bigCalendar@adis.zip && ./bigCalendar@adis/install.sh
```

The calendar is on your desktop when it finishes. The installer checks that the
machine can run the desklet, copies the files into
`~/.local/share/cinnamon/desklets/`, and enables it — leaving your other
desklets alone.

Nothing is piped into a shell. The second line runs `install.sh`, which is a
readable script you can open first, and which will tell you what it found
without changing anything:

```sh
./bigCalendar@adis/install.sh --check       # report what was found, change nothing
./bigCalendar@adis/install.sh --uninstall   # remove it, keeping your settings
```

If you would rather check the download before running it, the release carries a
checksum beside the archive:

```sh
curl -fsSLO https://github.com/hardtomakeanadress/cinnamon-big-calendar/releases/latest/download/bigCalendar@adis.zip.sha256
sha256sum -c bigCalendar@adis.zip.sha256
```

From a checkout of the source the same script does the same thing, and
`./deploy.sh` uses that same installer. Both reload the running desklet so an
edit takes effect without restarting Cinnamon. Successful updates retain only the most recent hidden backup
beside the installation and honor `XDG_DATA_HOME` when set. `./deploy.sh --disable` removes it.

**To take it off the desktop and put it back**, right-click it and choose
*Remove this desklet*, or use **Menu → Desklets**. Your settings are kept, so
it returns configured as you left it — and it can be taken off whenever you
want it out of the way rather than staying there permanently. (That is not how
Cinnamon behaves by default: it deletes a desklet's settings when the desklet
is removed, and skips that only for a desklet limited to a single instance.
This one declares `max-instances` 1 for exactly that reason.)

Cinnamon's desklet dialog has no "install from a file" button — it only
downloads from the spices server — so the script is the way in. The archive is
built to the layout that server expects regardless, with a single
`bigCalendar@adis/` folder at the top.

## Privacy

The short version: **the desklet has no account, no password and no network
code of its own.** It asks your own system what your events are, and draws the
answer. The desklet sends no event data to a separate service. Choosing **Refresh events** asks EDS
to contact your existing calendar providers using their normal synchronization protocol.

Concretely:

- **It stores no credentials.** There is no OAuth client ID, no token, no
  password, and no calendar URL anywhere in this repository. Google sign-in is
  handled entirely by Online Accounts, which keeps the token in your system
  keyring under your distribution's control — the same token the Calendar
  application uses. Deleting the account in Online Accounts removes the
  desklet's access with it.
- **It talks to no server.** The only thing it contacts is
  `evolution-data-server`, over the session D-Bus on your own machine. That
  service is what actually talks to Google, refreshing tokens and caching
  results for offline use — exactly as it already does for the Calendar
  application and for GNOME's clock. The desklet is a reader of data that is on
  your machine already. **Every calendar service request is asynchronous**, so nothing it
  asks for can freeze the desktop while it waits — not even if
  `evolution-data-server` is wedged. It does its own date arithmetic on what
  comes back:
  `evolution-data-server` returns a repeating event as the single rule that
  defines it, not as the individual occurrences, so the desklet expands the
  rule itself (see `lib/calendarSource.js`).
- **It has no analytics, telemetry, update check or crash reporting.** There is
  nothing to opt out of, because there is nothing there.
- **It writes one file**: the Cinnamon settings file holding your appearance
  choices and the month you last viewed
  (`~/.config/cinnamon/spices/bigCalendar@adis/`). Event data is never written
  anywhere by the desklet.
- **It is plain, readable source.** No bundled libraries, no minified files, no
  compiled blobs. Four files of JavaScript, one stylesheet, one JSON schema.

You do not have to take any of that on trust. To check it:

```sh
# Nothing should mention a hostname, a token or an HTTP client.
grep -rniE 'https?://|soup|fetch\(|oauth|client_id|token|password' \
    desklet.js lib/ settings-schema.json

# Watch it run: the desklet opens no TCP connections of its own.
ss -tnp | grep -i cinnamon
```

The only `https://` strings in the source are the licence headers.

## Settings

All of these are in the desklet's **Configure** dialog, sorted into four pages.

Scroll with the mouse wheel or touchpad to move the page, including when the
pointer is over a slider, number field or dropdown. Change those controls by
clicking, dragging or using the keyboard.

A white outline stays visible around the desklet, including when Configure is
closed. Adjust **Appearance → Background → Border thickness / Border colour**;
set thickness to zero to hide it. Background transparency does not tint the
outline, and opening Configure no longer adds Cinnamon’s red fill behind it.

**Behaviour → Defaults → Reset all settings to defaults** restores the
desklet’s appearance, layout, events and behaviour preferences, including
five-minute background refresh. It does not change calendar accounts or events.

### Appearance

**Size and spacing**

| Setting | Key | Default |
|---|---|---|
| Text size | `font-scale` | 200 % (50–400) |
| Inner padding | `padding` | 16 px (0–80) |
| Corner roundness of day highlights | `cell-radius` | 8 px (0–40) |

**Background**

| Setting | Key | Default |
|---|---|---|
| Background colour | `bg-color` | `#303036` |
| Background opacity | `bg-opacity` | 85 % (0–100) |
| Corner radius of the calendar | `corner-radius` | 14 px (0–60) |
| Border thickness | `border-width` | 2 px (0–10; 0 hides it) |
| Border colour | `border-color` | white at 55% opacity |
| Draw grid lines between days | `show-grid-lines` | off |
| Grid line colour | `grid-line-color` | `#3c3c44` |

**Text colours**

| Setting | Key | Default |
|---|---|---|
| Day numbers | `text-color` | `#e1e1e1` |
| Month and year | `header-color` | `#ffffff` |
| Weekday headings | `weekday-color` | `#9a9a9a` |
| Weekend days | `weekend-color` | `#1f9ede` |
| Days outside this month | `other-month-color` | `#6a6a72` |
| Fade days from other months | `dim-other-months` | on |
| Fade amount | `other-month-opacity` | 35 % (0–100) |

**Today**

| Setting | Key | Default |
|---|---|---|
| Highlight today with | `today-style` | Filled background |
| Highlight colour | `today-bg-color` | `#1f9ede` |
| Today's number colour | `today-text-color` | `#ffffff` |

**Weekends**

| Setting | Key | Default |
|---|---|---|
| Tint weekend days | `tint-weekends` | on |
| Weekend tint strength | `weekend-tint-strength` | 10 % (0–60) |

### Layout

**Week**

| Setting | Key | Default |
|---|---|---|
| Week starts on | `week-start` | Match my system |
| Week numbering | `week-numbering` | ISO 8601 |
| Show week numbers | `show-week-numbers` | off |
| Week number colour | `week-number-color` | `#6a6a72` |

**Month grid**

| Setting | Key | Default |
|---|---|---|
| Rows | `rows` | Always six (fixed height) |
| Header format | `month-format` | September 2026 |

**Header**

| Setting | Key | Default |
|---|---|---|
| Show month navigation arrows | `show-navigation` | on |
| Arrow colour | `nav-color` | `#c3c3c3` |

### Events

**Calendars**

| Setting | Key | Default |
|---|---|---|
| Show events from my calendars | `show-events` | on |

**Appearance**

| Setting | Key | Default |
|---|---|---|
| Show each day's events as | `event-style` | Coloured dots |
| Most indicators per day | `event-max` | 3 (1–8) |
| Clock | `event-time-format` | Match my system |
| List a day's events on hover | `show-event-tooltips` | on |

**Refresh**

| Setting | Key | Default |
|---|---|---|
| Background refresh interval | `event-refresh` | 5 min; presets from 1 min to 4 hours |

### Behaviour

| Setting | Key | Default |
|---|---|---|
| Open on the current month | `start-on-today` | on |
| Change month with the scroll wheel | `mouse-wheel-navigation` | on |

## Known limitations

These are real and worth knowing before you rely on the desklet.

- **Calendar visibility follows the system calendar settings.** Disabled or
  deselected calendars, including calendars under disabled accounts, are hidden.
  There is no separate per-calendar selection in the desklet; `show-events`
  hides all events.
- **Some recurrence formats remain unsupported.** Expansion uses one RRULE;
  RDATE-only schedules and multiple RRULEs are not fully supported. Expansion
  starts near the visible month, so the age of a series does not matter, with
  one exception: a series limited to a number of occurrences is counted from
  its start. A safety cap of 5,000 steps can therefore still omit late
  occurrences of such a series, or of one repeating every few minutes.
- **A day shows fewer dots than `event-max` when they will not fit.** The dots
  scale with the text size and the cell is only so wide, so the desklet
  caps the row at what actually fits and counts the rest into the `+N` label —
  eight dots at the smallest text size would otherwise spill over the days on
  either side. The tooltip lists up to ten events and counts any remaining ones.
- **Dates outside years 1000–9999 are not supported consistently.** JavaScript
  treats constructor years below 100 specially, and the saved view and day-key
  ordering assume four-digit years.
- **The screenshot above shows the background fully opaque.** The default is
  85 %, so on your desktop the wallpaper shows through slightly. The opaque
  render is used only so the image reads clearly in a README.

## Development

Run the offline suite with one command:

```sh
python3 tests/run.py
```

The runner reports each suite and an aggregate **PASS / FAIL / SKIP** summary.
Exit status is **0** for complete success, **1** for any failure (including a
native crash), and **77** when verification is incomplete because a required
environment is unavailable. A skipped test never counts as a pass. Calendar
suites also use exit 77 when their GI libraries cannot be imported. Errors
loading the project's own modules remain failures.

Date suites run in UTC, Europe/Bucharest, America/New_York and America/Goose_Bay.
The last zone exercises the historical midnight rollback fixture; Bucharest
exercises the floating recurrence's spring DST transition.

Optional suites require their respective environments:

```sh
python3 tests/run.py --gui        # temporary GTK controls and real St label measurement
python3 tests/run.py --isolated   # synthetic events in a private EDS profile
python3 tests/run.py --live       # read the current user's calendar profile
```

Options can be combined. Omitted optional suites are marked **NOT REQUESTED**.
The offline suite uses native GLib timers and synthetic UI/client objects;
`--gui` adds real themed St measurements without reloading the installed desklet.

Individual suites and developer tools:

```sh
cjs -m tests/run-tests.js         # grid, formatting and indexing
cjs -m tests/timezone.js          # all-day, floating and zoned-event dates
cjs -m tests/recurrence.js        # repeating-event expansion
cjs -m tests/feed.js              # connecting, reconnecting and deduplication
cjs -m tests/refresh.js           # notifications, failures, query queue and rendering
cjs -m tests/ui.js                # input-region and tooltip regression checks
cjs -m tests/lifecycle.js         # native timer recovery and teardown
cjs -m tests/render.js            # synthetic render pipeline and interactions
cjs -m tests/query.js             # successful connections and recurrence-family fetches
python3 tests/project.py          # installation, removal, packaging, translations and screenshots in temporary directories
python3 tests/settings-ui.py     # GTK scroll routing and reset using temporary settings
python3 tests/theme.py           # real St label widths and hidden counts
bash tests/isolated-refresh.sh    # real add/edit/delete notifications in a temporary EDS profile
cjs -m tests/integration.js       # reads the real evolution-data-server on this machine
./install.sh --check              # can this machine run the desklet?
./deploy.sh                       # install and reload in the running session
./shot.sh out.png                 # screenshot the desklet as it renders; --opaque flattens the background
./tools/hover.py X Y              # move the pointer, to check hover behaviour by hand
./tools/click.py X Y              # click at a point, to drive the settings dialog
./tools/make-icon.py              # redraw icon.png from its script rather than editing the image
./tools/make-pot.sh               # regenerate po/bigCalendar@adis.pot
./tools/make-dist.sh              # build dist/bigCalendar@adis.zip to install elsewhere
./tools/make-spice.sh             # build dist/spice/ to open a pull request against the Cinnamon Spices repo
```

The unit tests need no running desktop. The refresh tests load the actual desklet
methods with UI objects stubbed. The isolated test starts its own calendar service
and uses synthetic events; it does not load your personal accounts. Together they cover the
things that are easy to get wrong and hard to notice: which civil date an
all-day event belongs to in a timezone behind UTC, whether a weekly series
survives a daylight-saving change, whether a long event stops being drawn past
its 400th day, and whether a calendar that was unreachable at startup is picked
up later.

`tests/integration.js` is the one that needs the real thing. It prints only calendar/event counts, checks timestamps, and reports failures
with a nonzero exit status. On the audited CJS/EDS combination it reads correctly
but currently crashes during native process shutdown; see `audit-report.json`.
The isolated synthetic test also previously completed its assertions and exited
139 during native shutdown. Both runs are failures, not passing integration
verification. The offline connection/family-query tests cover those paths
without starting EDS; they do not establish that native EDS teardown is fixed.

### Installer failure handling

The installer validates the enabled-desklet list before replacing files when
Cinnamon is running. If enabling fails, it restores the previous files. A reload
failure leaves the new files and recovery backup in place and exits nonzero.
Translations are installed after enabling succeeds and before reload. The file swap and
settings update are separate operations, not one atomic transaction.

Unchanged desklet lists are not rewritten. Changed lists are reread before writing,
with up to five attempts if concurrent changes are detected. GSettings has no
compare-and-swap here, so a concurrent desktop change between the last read and
write can still be lost. Avoid adding, removing or moving desklets during an
installation. Abrupt termination between file renames can still require restoring
the retained `.previous` directory manually. Successful installs/builds prune older
backups only after replacement succeeds; failed runs retain recovery material.

The recovery copy is `~/.local/share/cinnamon/.bigCalendar@adis.stage.XXXXXX.previous`,
beside the desklets folder rather than in it. Cinnamon lists every folder in there
that has a `metadata.json`, hidden or not, so a copy kept there appears as a second
Big Calendar, and uninstalling that one deletes the real desklet and its settings.
Installing or uninstalling clears away any copy an earlier version left there.

### Reloading while you work

`./deploy.sh` reloads the desklet without restarting Cinnamon. Note for anyone
editing `lib/`: GJS caches ES modules by URI for the life of the process, so a
reload alone would keep running the old copies. `loadModules()` appends each
file's modification time to its import URI, which is what makes an edit take
effect on the next reload — and what stops an installed desklet from breaking
when it is updated in place.

### Layout notes for anyone editing this

Two things about St are worth knowing before you move a length back into the
stylesheet, because both cost real time to find:

1. **An em length is resolved against whichever font a widget had when its
   theme node was built.** A desklet's first render builds nodes before the
   root's font size has been handed down, so em lengths come out against the
   default font and stay that way. Every length that has to scale is computed
   in JavaScript by `_emToPx()` and set with `set_width()` / `set_height()`.
2. **A widget's theme node is resolved lazily, on its first allocation, and for
   a desklet that is earlier than the stylesheet reaching the theme.** The
   grid's inner widgets then lose the padding their class rules give them — the
   day cells came out 68px around 70px of contents, so every row overflowed
   into the next one. Giving a widget an inline style forces its node to be
   resolved while it is still being built, and the padding comes back. Not
   every widget is affected (the title bar keeps its padding unaided), so this
   was applied where it was measured wrong rather than everywhere.

The widths, the base font size and the grid's layout paddings are therefore in
`desklet.js`, and `stylesheet.css` holds none of them — only fonts, weights,
alignment, spacing and colours.

### Holding the input region, and letting go of it

Cinnamon follows the mouse over a desklet by tracking it as "chrome", and a
tracked actor is added to the stage's *input region* (`affectsInputRegion` in
`layout.js` defaults to true). That region belongs to the compositor's own
window, which sits above every application window. It cuts both ways, and both
halves are worth knowing before changing any of this:

- **It is the only thing that delivers mouse events to the desklet at all.**
  The day tooltips hang off a cell's `motion-event`, and that arrives only
  while the desklet is in the region. A desklet that gives the claim up to be
  polite stops responding to the mouse entirely — no hover, no tooltips, no
  scroll. That mistake was made here once, which is why `_trackMouse()` keeps
  the claim rather than dropping it.
- **Held over a window, it swallows that window's clicks.** Anything under the
  desklet stops receiving them in the overlap.

Cinnamon's own guard for the second half lives in `deskletManager`, and it asks
whether a window is under the *pointer*, twice a second. The pointer is the
wrong thing to ask about: a window covering half the desklet goes on losing
clicks in that half for as long as the pointer sits on the desklet's other
half, because Cinnamon never sees a reason to let go. The settings dialog is
the same case and worse — its tab row lies inside the desklet's rectangle, so a
claim held even briefly swallows the click that was meant to switch tabs.

So `_trackMouse()` holds the region only while nothing is over the desklet, and
`_syncInputRegion()` re-checks every 200 ms — as often as this needs to be,
given that what it races is someone moving a window and then clicking in it. A
`DESKTOP` or `DOCK` window does not count as being over it: the desktop sits
below the desklet and covers the whole screen, and a dock has its own claim on
the region. Neither does a window hidden by Show Desktop, which is not
minimized, so `showing_on_its_workspace()` is the question to ask about it.

Holding the region is necessary but not sufficient, because something else can
be lying on top of the desklet and taking the events first. Cinnamon flashes a
light over a desklet's rectangle every time the desklet is added to the desktop.
That flash is a `Lightbox`, and a `Lightbox`'s actor is an `St.Bin` built with
`reactive: params.inhibitEvents` — true, for a flashspot. It takes itself down
in the `onComplete` of its own ease, and when that callback does not run, what
is left is an actor at opacity 0 that is still mapped, still reactive and still
exactly on top of the desklet. The desklet then answers nothing: no hover, no
tooltips, no scroll. It looks like the input region being lost, and it is not —
the region is held, and the events are being delivered into a sheet of glass.

`_clearStuckFlashspot()` runs on the same 200 ms tick and hides any flashspot
that both overlaps the desklet and has already faded to nothing. Only at opacity
zero, because at any other value the flash is still going and clearing it would
be wrong; hidden rather than destroyed, because that is enough to stop it being
picked and it leaves Cinnamon's own object alone.

### The day tooltip is not Cinnamon's

`Tooltips.Tooltip` is a single `St.Label`, so it can carry exactly one colour —
and the point of this tooltip is that every event keeps the colour it has in
the grid. So the day tooltip is its own small actor (`DayTooltip` in
`desklet.js`), which takes from Cinnamon's the parts a person actually notices:
the same wait before it appears, the same offset beside the pointer, and the
same flipping at the edge of the monitor so it never opens off-screen.

Things worth knowing before editing it:

- **It lives in `Main.uiGroup`, not in the desklet.** It has to be able to hang
  over the edge of the calendar, and the desklet's own actor is clipped to its
  bounds. Nothing takes it down with the desklet, so `on_desklet_removed()`
  destroys it explicitly, and every render hides it — the cells it describes
  are about to be replaced.
- **A row is filled with the event's colour — the dot's exact colour, not a
  tint of it.** Fill, not text: written into the text it was a different colour
  on every line, and a red event came out as red letters on a red ground, muddy
  exactly where it had to be read. Filled, a row's background is the same value
  the grid paints the dot with, and the pixels are identical.
- **So the text on a row is chosen per row**, which is the one place in the
  desklet where a text colour cannot be settled once for the whole surface —
  each row is a different colour. Black or white, whichever has more contrast
  against that row; the crossover is a luminance of about 0.18. See `textOn()`.
  Nothing adjusts the event's colour to suit the tooltip: a filled row does not
  need contrast against the surface behind it, because its own edges define it.
- **It is sized from the desklet's text size**, not the theme's. The tooltip
  hangs in the uiGroup, outside the desklet's actor, so nothing the desklet
  sets reaches it — without this it would render at the theme default beside
  day numbers twice as tall.

### Translating

`po/bigCalendar@adis.pot` holds every string, including the settings dialog's
descriptions and tooltips. Copy it to `po/LL.po`, translate, then:

```sh
msgfmt po/LL.po -o ~/.local/share/locale/LL/LC_MESSAGES/bigCalendar@adis.mo
```

which is the directory the desklet points gettext at by default. Create the
`LL/LC_MESSAGES` directory first, or let `./install.sh` compile translations.
For a custom `XDG_DATA_HOME`, use its `locale/` directory instead.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
