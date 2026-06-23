# Anchor — Recovery Command Centre

A calm, private, browser-based **addiction recovery & habit-breaking** web app.
Its single goal is to help someone reduce or quit an addictive or unwanted
behaviour using behavioural psychology, relapse-aware design, self-monitoring,
trigger awareness, and immediate emergency support.

> **Anchor is a self-support tool, not treatment.** It is not a substitute for
> emergency, medical, psychological, or addiction services, and it makes no
> medical claims. If you are in crisis, contact your local emergency number or a
> qualified professional.

> ℹ️ **Repo note:** this repository also still contains an unrelated
> `server.js` / `package.json` for a "Vehicle Cost Route Planner" backend from a
> previous task. Those files are **not** part of Anchor and are not required to
> run it. Anchor is the static app described below.

---

## Features (MVP)

1. **Current run timer + personal best** — a large live counter (days · hours ·
   minutes · seconds) since last use, plus your longest run ever, framed for
   loss aversion without shame.
2. **Recovery percentage** — successful days ÷ total tracked days. A relapse
   costs a single day, never the whole journey, so the user is never "back to
   zero".
3. **Trigger tracking** — log a craving in seconds: pick a trigger, rate
   intensity 1–10, add an optional note.
4. **Relapse analysis** — calm, anti-shame questions (what happened, trigger,
   where, feeling, what could help next time). Resets the current run but
   **preserves** personal best, successful days, recovery %, relapse history and
   trigger data.
5. **Emergency mode** — a prominent "I'm struggling right now" button opens a
   calm screen with a 10-minute urge-delay timer, your reason for quitting, a
   grounding/breathing prompt, craving-surfing reminder, and clear next actions.

All data is stored **locally in your browser** (`localStorage`). No login, no
backend, no tracking.

---

## How to run

It's a zero-dependency static app. Because it uses ES modules, serve it over
HTTP (don't open `index.html` via `file://`):

```bash
# from the repository root
python3 -m http.server 8099
# then open http://localhost:8099
```

Any static server works equally well (e.g. `npx serve .`).

---

## Project structure

```
index.html              # App shell, font + stylesheet links, #app mount point
css/
  styles.css            # The full calm/premium dark design system
js/
  app.js                # Entry point + tiny screen router (teardown of timers)
  storage.js            # localStorage persistence (single source of truth)
  state.js              # Data model, mutations, relapse-aware stat computation
  ui.js                 # Safe HTML templating, formatting, icons, toast, confirm
  screens/
    onboarding.js       # First-launch flow: behaviour, reason, last use
    dashboard.js        # Home "command centre": hero timer + all cards
    craving.js          # Quick craving log (trigger + intensity + note)
    relapse.js          # Anti-shame relapse analysis + "you keep your progress"
    emergency.js        # 10-min urge delay, breathing orb, grounding, actions
```

### Data model (in `localStorage`)

```jsonc
{
  "profile":        { "behaviourName", "reasonForQuitting", "lastUseDateTime", "startDate" },
  "personalBestMs": 0,
  "cravings":       [ { "id", "datetime", "trigger", "intensity", "note" } ],
  "relapses":       [ { "id", "datetime", "trigger", "location", "emotion", "notes", "lesson" } ]
}
```

Stats (current run, personal best, successful/relapse days, recovery %, total
cravings, most-common triggers) are **derived** in `state.computeStats()` so they
can never drift out of sync with the stored events.

---

## Behavioural principles embedded

- **Progress visualisation** — live timer + successful-day count.
- **Loss aversion** — personal best is something to protect; preserved across relapses.
- **Anti-shame relapse design** — relapse is treated as data, not failure.
- **Self-monitoring** — fast craving and relapse logging.
- **Trigger awareness** — most-common triggers surfaced on the dashboard.
- **Implementation intention + craving surfing** — emergency mode helps the user
  delay and choose a better action while the urge rises, peaks, and falls.
- **Identity reinforcement** — "You are building evidence that change is possible."

---

## Recommended future improvements (intentionally out of MVP scope)

- Optional encrypted cloud sync / multi-device (would require auth — deliberately omitted).
- Trigger pattern insights over time (charts by time-of-day / weekday).
- Custom trigger and behaviour libraries.
- Export / import of personal data (JSON) for backup.
- Optional, user-controlled reminders (no push notifications in MVP).
- Curated links to professional and crisis resources by region.

Deliberately **not** built (per MVP lock): social sharing, payments, AI coach,
accountability partners, leaderboards, push notifications, native packaging,
complex auth, backend dashboards, community features, or any medical-advice engine.
