#!/usr/bin/env python3
"""Run one voice job (voice-jobs/<id>/job.json) with voice.py and collect outputs.

Used by .github/workflows/voice.yml so Kalpa / Fish Audio keys live only in GitHub
repo secrets (KALPA_API_KEY, FISH_AUDIO_API_KEY). Also runs locally.

job.json
  {
    "id": "kamra13-vo",            # optional, defaults to the folder name; [a-z0-9_-]
    "mode": "directed" | "build",  # default "directed"
    "dry_run": false,              # true: no network, plan only (secrets not required)

    # mode "directed": voice.py directed spec lines (see VOICE_DIRECTION.md)
    "lines": [{"id": "l1", "engine": "kalpa", "voice": "Arjun", "text": "..."},
              {"id": "l2", "engine": "fish_free", "fish_voice_id": "<reference_id>", "text": "..."}],

    # mode "build": script.txt next to job.json (voice.py script format)
    "voices": ["N=kalpa:arjun", "W=kalpa:arjun:whisper"],   # kalpa:<name|uuid>[...]
    "args": ["--pause-scale", "1.1"]                         # extra voice.py args (optional)
  }

Outputs go to <out>/: WAVs, words.json files (build mode), timeline.json (build mode),
render_report.json (directed mode), log.txt (secret values scrubbed) and status.json.
Exit code 0 only when status.json says "ok" or "dry_run".
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOICE_PY = HERE / "voice.py"
SECRET_FOR = {"kalpa": "KALPA_API_KEY", "fish_free": "FISH_AUDIO_API_KEY"}
ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


def load_voice_module():
    spec = importlib.util.spec_from_file_location("film_voice", VOICE_PY)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)  # main() is guarded by __name__
    return mod


def scrub(text: str) -> str:
    for key in SECRET_FOR.values():
        val = os.environ.get(key, "").strip()
        if len(val) >= 6:
            text = text.replace(val, "***")
    return text


def engines_needed(job: dict, vm) -> set[str]:
    mode = job.get("mode", "directed")
    if mode == "fish_voices":
        return {"fish_free"}
    if mode == "directed":
        return {vm.normalize_engine(line.get("engine")) for line in job.get("lines", [])} & set(SECRET_FOR)
    voices = job.get("voices") or []
    return {"kalpa"} if any("=kalpa:" in v for v in voices) else set()


def resolve_build_voices(voices: list[str], vm) -> list[str]:
    out = []
    for v in voices:
        letter, _, rest = v.partition("=")
        if rest.startswith("kalpa:"):
            parts = rest[len("kalpa:"):].split(":")
            if parts[0] not in ("HI", "EN"):
                parts[0] = vm.resolve_kalpa_voice(parts[0])
            rest = "kalpa:" + ":".join(parts)
        out.append(f"{letter}={rest}")
    return out


def run(cmd: list[str], log: list[str]) -> int:
    log.append("$ " + " ".join(cmd))
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    log.append(p.stdout)
    print(scrub(p.stdout), end="")
    return p.returncode


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("job_dir", help="folder holding job.json (and script.txt for build mode)")
    ap.add_argument("--out", required=True, help="output folder, e.g. voice-out/<id>")
    a = ap.parse_args()

    job_dir = Path(a.job_dir).resolve()
    out = Path(a.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    log: list[str] = []
    status = {"id": None, "status": "error", "error": None, "files": [], "started": time.time()}

    def finish(code: int) -> int:
        status["finished"] = time.time()
        status["files"] = sorted(p.name for p in out.iterdir() if p.name not in ("status.json",))
        (out / "log.txt").write_text(scrub("\n".join(log)) + "\n", encoding="utf-8")
        status["files"] = sorted(p.name for p in out.iterdir() if p.name != "status.json")
        (out / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"STATUS {status['status']}" + (f": {status['error']}" if status["error"] else ""))
        return code

    try:
        job = json.loads((job_dir / "job.json").read_text(encoding="utf-8"))
    except Exception as exc:
        status["error"] = f"cannot read job.json: {exc}"
        return finish(2)
    jid = str(job.get("id") or job_dir.name).strip().lower()
    status["id"] = jid
    if not ID_RE.match(jid):
        status["error"] = f"bad job id {jid!r} (use a-z, 0-9, - and _)"
        return finish(2)
    mode = job.get("mode", "directed")
    dry = bool(job.get("dry_run"))
    status["mode"], status["dry_run"] = mode, dry
    vm = load_voice_module()

    try:
        need = engines_needed(job, vm)
    except Exception as exc:
        status["error"] = f"bad job: {exc}"
        return finish(2)
    status["engines"] = sorted(need)
    missing = [SECRET_FOR[e] for e in sorted(need) if not os.environ.get(SECRET_FOR[e], "").strip()]
    if missing and not dry:
        status["error"] = ("missing repo secret(s): " + ", ".join(missing)
                           + ". Add them in GitHub: repo Settings > Secrets and variables > Actions.")
        return finish(3)
    if missing:
        log.append("dry run: secrets not set (" + ", ".join(missing) + "), continuing without network")

    if mode == "fish_voices":
        # List public Fish Audio voices (e.g. Hindi) into fish_voices.json; needs FISH_AUDIO_API_KEY.
        import urllib.parse, urllib.request
        q = {"page_size": int(job.get("page_size", 30)), "page_number": 1,
             "language": job.get("language", "hi"), "sort_by": job.get("sort_by", "task_count")}
        if job.get("title"):
            q["title"] = job["title"]
        req = urllib.request.Request("https://api.fish.audio/model?" + urllib.parse.urlencode(q),
                                     headers={"Authorization": "Bearer " + os.environ["FISH_AUDIO_API_KEY"].strip()})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read().decode("utf-8"))
        except Exception as exc:
            body = getattr(exc, "read", lambda: b"")()[:300].decode("utf-8", "replace") if hasattr(exc, "read") else ""
            status["error"] = f"fish model list failed: {exc} {body}"
            return finish(4)
        keep = [{k: m.get(k) for k in ("_id", "title", "description", "languages", "tags", "task_count", "like_count", "visibility")}
                for m in data.get("items", [])]
        (out / "fish_voices.json").write_text(json.dumps({"total": data.get("total"), "items": keep}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        status["status"] = "ok"
        return finish(0)

    if mode == "directed":
        lines = job.get("lines") or []
        if not lines:
            status["error"] = "directed job has no 'lines'"
            return finish(2)
        spec = out / "_spec.json"
        spec.write_text(json.dumps({"lines": lines}, ensure_ascii=False, indent=2), encoding="utf-8")
        cmd = [sys.executable, str(VOICE_PY), "directed", "--spec", str(spec), "--out-dir", str(out)]
        if dry:
            cmd.append("--dry-run")
        rc = run(cmd, log)
        spec.unlink(missing_ok=True)
    elif mode == "build":
        script = job_dir / "script.txt"
        if not script.is_file():
            status["error"] = "build job needs script.txt next to job.json"
            return finish(2)
        voices = resolve_build_voices(job.get("voices") or [], vm)
        if dry:
            log.append("dry run (build): would run voice.py --project <copy> " + " ".join(f"--voice {v}" for v in voices))
            status["status"] = "dry_run"
            return finish(0)
        with tempfile.TemporaryDirectory() as td:
            proj = Path(td) / jid
            proj.mkdir()
            shutil.copy2(script, proj / "script.txt")
            cmd = [sys.executable, str(VOICE_PY), "--project", str(proj)]
            for v in voices:
                cmd += ["--voice", v]
            cmd += [str(x) for x in job.get("args", [])]
            rc = run(cmd, log)
            if rc == 0:
                vdir = proj / "voice"
                if (vdir / "voice.wav").is_file():
                    shutil.copy2(vdir / "voice.wav", out / "voice.wav")
                if (proj / "timeline.json").is_file():
                    shutil.copy2(proj / "timeline.json", out / "timeline.json")
                ldir = out / "lines"
                ldir.mkdir(exist_ok=True)
                for p in sorted((vdir / "lines").glob("*")):
                    if p.suffix == ".wav" or p.name.endswith(".words.json"):
                        shutil.copy2(p, ldir / p.name)
    else:
        status["error"] = f"unknown mode {mode!r} (use 'directed' or 'build')"
        return finish(2)

    if rc != 0:
        status["error"] = f"voice.py exited {rc}; see log.txt"
        return finish(rc)
    status["status"] = "dry_run" if dry else "ok"
    return finish(0)


if __name__ == "__main__":
    sys.exit(main())
