# Remotion integration (EXPERIMENTAL, not yet proven)

Status 2026-12-06: phase-1 spike. Not part of the main film-studio workflow yet.

What works
- Remotion 4.0.548 bundles our EXISTING canvas scenes unchanged: `@napi-rs/canvas` and node builtins are aliased to browser shims (`src/shim/`) in `remotion.config.ts`; `src/SceneCanvas.tsx` drives a scene's `VideoClock.setTime()/draw()` per frame.
- Remotion Studio (live preview) runs on the phone: `npx remotion studio src/index.ts --no-open --port 3123`.

What doesn't (yet)
- `remotion still` / `remotion render` cannot run on the phone: Chrome Headless Shell crashes with SIGTRAP under PRoot (see `SPIKE.md`). Renders must run on GitHub Actions (`cloud/remotion.yml`, `cloud/push_remotion.sh`, `cloud/fetch_remotion.sh`).
- The cloud speed / picture-match test has not run yet. `PLAN.md` has the go/no-go criteria.

Layout this folder expects
It was built inside a project laid out as `<project>/remotion/` (this folder), `<project>/skill/film-studio/` (the skill) and `<project>/films/<film>/` (scenes). `remotion.config.ts` resolves `../skill/film-studio/...` and `src/Root.tsx` imports `../../films/fake3d-demo/...`. Copy it to `<project>/remotion/` and the cloud scripts to `<project>/tools/cloud-render/`, then `cd remotion && npm install`.
