# voice-jobs

Each folder here is one TTS job for `.github/workflows/voice.yml`.
Push `voice-jobs/<id>/job.json` (and `script.txt` for build mode) and the workflow
writes `voice-out/<id>/` back to the same branch. Format: see the docstring in
`film-studio/scripts/voice_job.py`. Keys come from repo secrets `KALPA_API_KEY` and
`FISH_AUDIO_API_KEY`; never put a key in a job file.
