# Voice Direction (Kalpa TTS)

Render scripted Hindi/Hinglish lines with beat pauses, multiple takes, tempo scaling, and ffmpeg emotion post-FX via `scripts/voice.py directed`.

## Recommended Recipe

- **temperature 0.9–1.2, 3 takes for key lines, pick best** (`0.9` is Kalpa's default; `1.0–1.2` adds expressive variation without breaking pronunciation; `takes: 3` writes `<id>_t1.wav`, `<id>_t2.wav`, `<id>_t3.wav` and copies take 1 to `<id>.wav`).
- Synthesize each pause-separated beat independently so Kalpa does not swallow dramatic pauses.

## Spec Format (`lines.json`)

Provide a JSON list of line objects (or `{"lines": [...]}`). Each item supports:

- `id` (required): output stem (`<out-dir>/<id>.wav`)
- `voice` (required): Hindi voice name (`Kiara`, `Sana`, `Arjun`, `Aman`, `Nikhil`, `Dev`) or Kalpa UUID
- `beats` (list of strings) **or** `text` (directed string):
  - In `text`, `|` inserts the default `250 ms` gap and `||300ms||` sets an explicit gap.
- `gaps_ms` (list of numbers, optional): gap in ms between beats (default `250` per gap)
- `temperature` (float `0.0–1.5`, default `0.9`)
- `takes` (int `>= 1`, default `1`)
- `fx` (list of preset names, applied in order, default `[]`)
- `pre_sfx` / `post_sfx` (optional WAV paths prepended/appended before `rate` and `fx`)
- `rate` (float tempo multiplier via `atempo`, default `1.0`)

```json
[
  {
    "id": "l1",
    "voice": "Kiara",
    "text": "दरवाज़ा मत खोलो ||400ms|| कोई बाहर खड़ा है।",
    "temperature": 1.1,
    "takes": 3,
    "fx": ["whisper"]
  },
  {
    "id": "l2",
    "voice": "Arjun",
    "beats": ["हेल्लो?", "आवाज़ आ रही है?"],
    "gaps_ms": [300],
    "temperature": 1.0,
    "fx": ["shout", "radio"],
    "rate": 1.05
  }
]
```

Run:

```bash
python3 skill/film-studio/scripts/voice.py directed --spec lines.json --out-dir voice/directed --dry-run
python3 skill/film-studio/scripts/voice.py directed --spec lines.json --out-dir voice/directed
```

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
- **Aman** (`1eb6c010-34e0-477c-9d24-e915f853359e`): Steady first-person male narrator / POV protagonist
- **Arjun** (`18c26f49-9f9c-400c-bec9-7467f28e1db5`): Intense or authoritative male lead, `shout` / `radio` calls
- **Nikhil** (`13604d2a-7a9e-4524-b3b7-32d6372f0e56`): Younger conversational friend / casual dialogue
- **Dev** (`bc22cae9-0935-4420-bd31-1fd360fc5e71`): Deep/older male voice, antagonist, eerie warning
