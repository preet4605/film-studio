import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseScript,
  buildTimeline,
  listTtsProviders,
  scaleTimelineToAudioDuration
} from '../scripts/audio_timeline.mjs';
import { lintTimeline } from '../scripts/render_and_lint.mjs';
import {
  isAllowedLicense,
  formatWikimediaAttribution,
  parseWikimediaResponse
} from '../scripts/fetch_wikimedia.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const FFMPEG = path.join(STUDIO_ROOT, 'bin', 'ffmpeg');

test('audio_timeline.mjs --preset reel-720 --dry-run --json produces 720x1280 @ 30fps, -14 LUFS', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs_p5_r720_'));
  const scriptPath = path.join(tmpDir, 'script.txt');
  fs.writeFileSync(scriptPath, '[SCENE id=hook mood=horror ambient=true]\n[NARRATOR] Raat ke teen baje sensor trigger hua.');
  try {
    const raw = execFileSync(
      'node',
      [
        path.join(STUDIO_ROOT, 'scripts/audio_timeline.mjs'),
        '--script', scriptPath,
        '--out', tmpDir,
        '--lang', 'hinglish',
        '--preset', 'reel-720',
        '--tts', 'none',
        '--dry-run',
        '--json'
      ],
      { encoding: 'utf8' }
    );
    const out = JSON.parse(raw);
    assert.equal(out.ok, true);
    assert.equal(out.timeline.width, 720);
    assert.equal(out.timeline.height, 1280);
    assert.equal(out.timeline.fps, 30);
    assert.equal(out.timeline.target_lufs, -14);
    assert.equal(out.timeline.true_peak_dbtp, -1.5);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('scaleTimelineToAudioDuration() scales 10s timeline to 14.5s with exact continuity', () => {
  const parsed = parseScript(`
[SCENE id=s1 mood=suspense ambient=true]
[NARRATOR] First scene narration line.
[SFX name=thud]
[SCENE id=s2 mood=energetic ambient=true]
[NARRATOR] Second scene narration line.
`);
  const base = buildTimeline(parsed, { lang: 'en', fps: 30, width: 720, height: 1280 });
  const scaled = scaleTimelineToAudioDuration(base, 14.5);

  assert.equal(scaled.duration_s, 14.5);
  assert.equal(scaled.scenes[0].start_s, 0);
  assert.equal(scaled.scenes[scaled.scenes.length - 1].end_s, 14.5);
  for (let i = 1; i < scaled.scenes.length; i++) {
    assert.equal(scaled.scenes[i].start_s, scaled.scenes[i - 1].end_s);
  }
  const lint = lintTimeline(scaled);
  assert.equal(lint.ok, true, `Lint failed after scaling: ${lint.errors.join('; ')}`);
});

test('audio_timeline.mjs --audio <3s-wav> probes duration, sets audio_file, and writes timeline.json', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs_p5_aud_'));
  const wavPath = path.join(tmpDir, 'input_vo.wav');
  const scriptPath = path.join(tmpDir, 'script.txt');
  const outDir = path.join(tmpDir, 'proj');
  execFileSync(FFMPEG, ['-y', '-f', 'lavfi', '-t', '3.0', '-i', 'sine=frequency=440:sample_rate=48000', wavPath], { stdio: 'pipe' });
  fs.writeFileSync(scriptPath, '[SCENE id=s1 mood=neutral ambient=true]\n[NARRATOR] Short audio sync test.');

  try {
    const raw = execFileSync(
      'node',
      [
        path.join(STUDIO_ROOT, 'scripts/audio_timeline.mjs'),
        '--script', scriptPath,
        '--out', outDir,
        '--audio', wavPath,
        '--preset', 'reel-720',
        '--json'
      ],
      { encoding: 'utf8' }
    );
    const res = JSON.parse(raw);
    assert.equal(res.ok, true);
    assert.ok(Math.abs(res.duration_s - 3.0) <= 0.1, `Expected ~3.0s duration, got ${res.duration_s}`);
    assert.equal(res.audio_file, 'voiceover.wav');
    assert.ok(fs.existsSync(path.join(outDir, 'timeline.json')));
    assert.ok(fs.existsSync(path.join(outDir, 'voiceover.wav')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('listTtsProviders() returns expected CLI + API provider descriptors', () => {
  const providers = listTtsProviders();
  const ids = providers.map((p) => p.id);
  for (const expected of ['edge-tts', 'espeak-ng', 'piper', 'elevenlabs', 'gemini', 'sarvam']) {
    assert.ok(ids.includes(expected), `Missing TTS provider: ${expected}`);
  }
});

test('render_and_lint.mjs --project examples/hello-15s --reel-720 --dry-run --json outputs 720x1280 @ 30fps', () => {
  const raw = execFileSync(
    'node',
    [
      path.join(STUDIO_ROOT, 'scripts/render_and_lint.mjs'),
      '--project', path.join(STUDIO_ROOT, 'examples/hello-15s'),
      '--reel-720',
      '--dry-run',
      '--json'
    ],
    { encoding: 'utf8' }
  );
  const res = JSON.parse(raw);
  assert.equal(res.ok, true);
  assert.equal(res.width, 720);
  assert.equal(res.height, 1280);
  assert.equal(res.fps, 30);
});

test('parseWikimediaResponse() & isAllowedLicense() filter CC-only and strip HTML from artist', () => {
  assert.equal(isAllowedLicense('CC BY-SA 4.0'), true);
  assert.equal(isAllowedLicense('Public domain'), true);
  assert.equal(isAllowedLicense('CC0'), true);
  assert.equal(isAllowedLicense('CC BY-NC 4.0'), false);
  assert.equal(isAllowedLicense('CC BY-ND 4.0'), false);
  assert.equal(isAllowedLicense('All rights reserved'), false);

  assert.equal(
    formatWikimediaAttribution('<a href="https://example.com">Jane Doe</a>', 'CC BY 4.0'),
    'PHOTO: Jane Doe · CC BY 4.0 · WIKIMEDIA COMMONS'
  );

  const mockApi = {
    query: {
      pages: {
        1: {
          title: 'File:Moon_1969.jpg',
          imageinfo: [{
            url: 'https://upload.wikimedia.org/moon.jpg',
            thumburl: 'https://upload.wikimedia.org/thumb/moon.jpg',
            descriptionurl: 'https://commons.wikimedia.org/wiki/File:Moon_1969.jpg',
            extmetadata: {
              Artist: { value: '<a href="https://commons.wikimedia.org/wiki/User:NASA">NASA Archive</a>' },
              LicenseShortName: { value: 'Public domain' }
            }
          }]
        },
        2: {
          title: 'File:Lab_Photo.jpg',
          imageinfo: [{
            url: 'https://upload.wikimedia.org/lab.jpg',
            extmetadata: {
              Artist: { value: '<span>Dr. Rao</span>' },
              LicenseShortName: { value: 'CC BY-SA 4.0' }
            }
          }]
        },
        3: {
          title: 'File:NonComm.jpg',
          imageinfo: [{
            url: 'https://upload.wikimedia.org/nc.jpg',
            extmetadata: {
              Artist: { value: 'Someone' },
              LicenseShortName: { value: 'CC BY-NC 4.0' }
            }
          }]
        },
        4: {
          title: 'File:NoDeriv.jpg',
          imageinfo: [{
            url: 'https://upload.wikimedia.org/nd.jpg',
            extmetadata: {
              Artist: { value: 'Someone' },
              LicenseShortName: { value: 'CC BY-ND 4.0' }
            }
          }]
        }
      }
    }
  };

  const parsed = parseWikimediaResponse(mockApi);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].artist, 'NASA Archive');
  assert.equal(parsed[1].artist, 'Dr. Rao');
  assert.equal(parsed[1].attribution, 'PHOTO: Dr. Rao · CC BY-SA 4.0 · WIKIMEDIA COMMONS');
});
