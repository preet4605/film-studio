# Voice Direction (Kalpa, Speechify, Fish, Edge)

## Which engine (current, Dec 2026)
- **Horror narrator:** Fish Audio "Deep Horror" `faa5fe03240642f28593f994a022712c` (s3-pro) via the Fish connector, run by the coordinator session.
- **Characters:** Kalpa via GitHub Actions (`scripts/voice-remote.sh`, mode `directed`, secret `KALPA_API_KEY`).
- **Deep male alternative:** Speechify via GitHub Actions, mode `speechify` (secret `SPEECHIFY_API_KEY`). Spec lines: `{"id", "voice_id", "text" | "ssml", "model": "simba-3.5", "language": "hi-IN"}`. Hindi voices: shlok, kathan (staff picks, deep), abhay/aditya/alok (middle-aged), mihika (female). Never slowed (the slowed SSML takes were rejected). Originals run at 1.3x: wrap lines in `prosody rate="+30%"`. SSML `prosody`/`break` work; emotion/style tags are ignored on simba-3.x. Free plan ≈ 1 request/s, 3 concurrent; the job sleeps 1.2 s between calls.
- **Fallback:** Edge `hi-IN-MadhurNeural` rate +10% (1.3x pace), pitch −8 Hz.
- **Pace (user, Dec 11 2026): originals at 1.3x, built natively.** Speechify prosody rate +30%; Fish `prosody.speed` 1.3; Kalpa per-line `tempo`/`rate` 1.3 (atempo, pitch kept); gaps × 0.65; captions and picture from the 1.3x timeline. Remakes keep the creator's audio at 1.0x.
- **Emotion rule (user):** neither Kalpa nor Speechify takes emotion controls, so the cue goes into the spoken text, written to sound natural in the story: "धीमी आवाज़ में दादी ने बोला, …". See "Hindi Emotion Priming" below for trimming a primer that should not be heard.
- Keys live only in repo secrets. Never print, log, echo or commit them.


Render scripted Hindi/Hinglish lines with beat pauses, multiple takes, tempo scaling, and ffmpeg emotion post-FX via `scripts/voice.py directed`.

## Engines (`A` / `B` / `C`)

Each line spec accepts `"engine"` (default `"kalpa"` / `"C"`):

- **`C` (`kalpa`, default):** Synthesizes beats via Kalpa Labs TTS (`kalpa-tts-1`, default `48000` Hz `audio_quality: "high"`).
- **`B` (`fish_free`):** Synthesizes beats via Fish Audio free models (`POST https://api.fish.audio/v1/tts`, requires `FISH_AUDIO_API_KEY` from `/root/.config/code-video-studio/tts.env`), then passes beat WAVs through the exact same beat/gap joining, `rate`, `fx`, loudness normalization (`-16 LUFS`, linear gain under `2 s`), and `48 kHz` 24-bit `pcm_s24le` output path as Kalpa.
  - Because Fish `/v1/tts` requests are stateless HTTP calls with no cross-request context carry-over, `fish_tags` is prepended to **every** beat.
  - Retries up to 4 attempts with exponential backoff (`1s`, `2s`, `4s`) on `429`, `5xx`, `IncompleteRead`, and transient connection errors. If `s3-pro-free` exhausts retries, falls back to `s2.1-pro-free` once. Never falls back to Kalpa.
  - HTTP `402` or credit/plan errors immediately raise `FishPlanError` without retrying or falling back.
- **`A` (`studio`):** Cannot be synthesized locally. Skipped with a `SKIP [id]` message and listed in `needs_studio` inside `render_report.json` (`status: "skipped_studio"`).

### Free-Only Fish Guard

To ensure paid API credit is never spent:
- Only `s3-pro-free` (default) and `s2.1-pro-free` are allowed in `fish_model` / `_synth_fish_free`. Any other model name (e.g. `s3-pro`, `drama-3`, `s2.1-pro`, `s2-pro`, `s1`) is hard-blocked with `ValueError`.
- Each Fish TTS call is limited to **500 UTF-8 bytes** (measured after prepending `fish_tags`); longer beats raise `ValueError` before any network call.

## Recommended Recipe

- **Kalpa (`C`):** **temperature 0.9–1.2, 3 takes for key lines, pick best** (`0.9` is Kalpa's default; `1.0–1.2` adds expressive variation without breaking pronunciation; `takes: 3` writes `<id>_t1.wav`, `<id>_t2.wav`, `<id>_t3.wav` and copies take 1 to `<id>.wav`).
- **Fish (`B`):** Use `s3-pro-free` with bracketed cues in `fish_tags` (e.g. `"[whispering softly]"` or `"[nervous laugh]"`); Fish parses `[...]` and `<...>` tags silently without speaking them aloud.
- Synthesize each pause-separated beat independently so dramatic pauses are preserved.
- By default, downstream beat assembly, FX, and loudness normalization output `48000` Hz 24-bit mono WAV at `-16 LUFS`.

## Spec Format (`lines.json`)

Provide a JSON list of line objects (or `{"lines": [...]}`). Each item supports:

- `id` (required): output stem (`<out-dir>/<id>.wav`)
- `engine` (optional, default `"kalpa"`): `"A"` / `"studio"`, `"B"` / `"fish_free"`, or `"C"` / `"kalpa"`
- `voice` (required for `C`; optional for `A`/`B` when `fish_voice_id` is set): Hindi voice name (`Kiara`, `Sana`, `Arjun`, `Aman`, `Nikhil`, `Dev`) or Kalpa UUID
- `fish_voice_id` (for `B`; falls back to `voice` if omitted): Fish Audio `reference_id`
- `fish_model` (for `B`, default `"s3-pro-free"`): `"s3-pro-free"` or `"s2.1-pro-free"` only
- `fish_tags` (for `B`, optional string): inline cues prepended to each beat (e.g. `"[quiet, tired]"`)
- `beats` (list of strings) **or** `text` (directed string):
  - In `text`, `|` inserts the default `250 ms` gap and `||300ms||` sets an explicit gap.
- `gaps_ms` (list of numbers, optional): gap in ms between beats (default `250` per gap)
- `temperature` (float `0.0–1.5`, default `0.9`; clamped to `0.0–1.0` for Fish requests)
- `sample_rate` (int, default `48000`; Kalpa accepts `8000`, `16000`, `22050`, `24000`, `32000`, `44100`, `48000`)
- `audio_quality` (string `low|medium|high`, default `"high"`, Kalpa only)
- `takes` (int `>= 1`, default `1`)
- `fx` (list of preset names, applied in order, default `[]`)
- `pre_sfx` / `post_sfx` (optional WAV paths prepended/appended before `rate` and `fx`)
- `rate` (float tempo multiplier via `atempo`, default `1.0`)

```json
[
  {
    "id": "l1",
    "engine": "C",
    "voice": "Kiara",
    "text": "दरवाज़ा मत खोलो ||400ms|| कोई बाहर खड़ा है।",
    "temperature": 1.1,
    "takes": 3,
    "fx": ["whisper"]
  },
  {
    "id": "l2",
    "engine": "B",
    "fish_voice_id": "b080019dc38545f39def724726386d30",
    "fish_model": "s3-pro-free",
    "fish_tags": "[quiet, tired]",
    "beats": ["ठीक है।"],
    "temperature": 0.7
  }
]
```

## CLI Flags

```bash
python3 skill/film-studio/scripts/voice.py directed --spec lines.json --out-dir voice/directed [--dry-run] [--engine A|B|C ...] [--only-ids ID,...]
```

- `--spec`: Path to the directed JSON spec.
- `--out-dir`: Output directory for rendered WAVs and `render_report.json`.
- `--dry-run`: Print planned HTTP requests and `ffmpeg` commands without creating `--out-dir` or calling any API.
- `--engine`: Filter lines by engine (`A`, `B`, `C`, `studio`, `fish_free`, `kalpa`); accepts space/comma-separated values or repeated flags.
- `--only-ids`: Filter lines to specific IDs; accepts comma/space-separated values or repeated flags.

Every non-dry-run execution writes `<out-dir>/render_report.json` containing `counts`, `needs_studio` (all skipped `A` lines), and per-line `id`, `engine`, `engine_code`, `model`, `status` (`ok` / `skipped_studio` / `failed`), `output_path`, `attempts`, and `error`.

## FX Presets

- `whisper`: band-limited (`300–3200 Hz`), compressed, attenuated, short room reflection (`aecho`)
- `shout`: presence boost (`2.8 kHz`), tight compression, subtle bit-crush grit (`acrusher`), peak limiter
- `exhausted`: slowed (`0.88x`), slight pitch drop (`0.97`, or `atempo=0.88` fallback), muffled top, subtle breath tremolo
- `radio`: narrow band (`400–2600 Hz`), heavy compression, phaser, 8-bit crunch, slap echo
- `kid`: `+2` semitone pitch shift with preserved formants (`rubberband`, or `asetrate`/`aresample`/`atempo` fallback)

Chain presets by listing them in `fx`, e.g. `["whisper", "radio"]`.

## Suggested Hindi Voices by Character Type

- **Kiara** (`5e0c5704-590f-483b-b291-00a2415cb67e`): Female lead, dramatic/expressive dialogue
- **Sana** (`902b3219-1f67-40f2-80b9-0c2a28600615`): Soft female narrator, intimate confessional, or `kid` preset base
- **Aman** (`1eb6c010-34e0-477c-9d24-e915f853359e`): Steady first-person male character (not the narrator: the horror narrator is Fish "Deep Horror")
- **Arjun** (`18c26f49-9f9c-400c-bec9-7467f28e1db5`): Intense or authoritative male lead, `shout` / `radio` calls
- **Nikhil** (`13604d2a-7a9e-4524-b3b7-32d6372f0e56`): Younger conversational friend / casual dialogue
- **Dev** (`bc22cae9-0935-4420-bd31-1fd360fc5e71`): Deep/older male voice, antagonist, eerie warning

## Optional: Hindi Emotion Priming (Requires Trim)

`kalpa-tts-1` does **not** treat bracketed tags (`[whispering]`, `(...)`) or instructions silently — any prepended text is spoken aloud. However, **Hindi spoken instructions or narrative priming** (`धीमी आवाज़ में फुसफुसाकर बोलो: <line>`, `(पूरी ताक़त से चीख़ते हुए) <line>`, or `उसने आँखें बंद कीं और बहुत धीरे से, फुसफुसाकर कहा… <line>`) insert a clean `0.35–0.72 s` silence gap before `<line>` and measurably shift raw energy, pitch, and breathiness in the target direction (verified in `films/root-access/audition/emotion_prompt/RESULTS.md`).

To use this option manually for hero lines:
1. Synthesize the primed text via Kalpa TTS (`temperature: 0.9`, no `fx` yet).
2. Locate the silence gap immediately preceding `<line>` (`ffmpeg ... -af silencedetect=noise=-45dB:d=0.05`) and trim with a `30 ms` fade-in (`atrim=start=<cut_s>,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.030`), then normalize to `-16 LUFS` (and optionally layer `fx` presets).
3. Avoid English `[...]` tags on Hindi lines (`[screaming]` failed to lift scream energy/pitch in testing).
