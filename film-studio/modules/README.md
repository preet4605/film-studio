# film-studio modules (one skill, read on demand)

Each folder is a complete former skill. Read only the `SKILL.md` the task needs; paths inside a module are
relative to that module's folder. Data the Instagram modules keep between sessions stays in `~/.claude/instagram/`.

| Need | Read | Source / licence |
|---|---|---|
| Listen to audio: pick music, check a mix, sync, realness; SFX from the bank | `earshot/SKILL.md` (tool install: `vendor/README.md` in the repo) | Leonxlnx/earshot, MIT |
| Realistic soundtrack from licensed recordings: cue list, sourcing, music edit, JSON mixer, QA, mastering, credits | `real-sound/SKILL.md` | Leonxlnx/earshot, MIT |
| Remotion (React video): start here, it routes to the rest | `remotion/remotion-best-practices/SKILL.md` | Remotion skills; Remotion licence (`remotion/remotion-license/`) |
| Remotion: new video / captions / render / studio preview / docs / upgrade | `remotion/remotion-{create,captions,render,studio,docs,upgrade}/SKILL.md` | as above |
| Remotion: Elements, editable markup, effects, maps, media (Mediabunny), SaaS app | `remotion/remotion-{elements,interactivity,markup,maps,multimedia,saas}/SKILL.md` | as above |
| Reel script from an idea: hooks, spoken script, on-screen text, beat sheet | `instagram/ig-reel/SKILL.md` | Jakeschincariol/instagram-agent-skill, MIT |
| Caption + hashtags / de-AI any text | `instagram/ig-caption/SKILL.md`, `instagram/ig-human/SKILL.md` | as above |
| Find what's viral in a niche, swipe file | `instagram/ig-viral/SKILL.md` | as above |
| Turn a long video/podcast into reels | `instagram/ig-repurpose/SKILL.md` | as above |
| Week plan, stories, carousel, profile score, post-mortem | `instagram/ig-{plan,story,carousel,profile,audit}/SKILL.md` | as above |
| Comments, replies, DMs | `instagram/ig-{comment,reply,dm}/SKILL.md` | as above |

Hindi/Devanagari text: never run `ig-human`'s English `humanize.py` on it (it strips conjunct joiners); use
`python3 $FS/scripts/lint_script.py --caption` instead.
