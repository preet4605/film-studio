import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BUILTIN_SFX_NAMES,
  synthesizeSfxWav,
  generateBgmBed,
  buildAudioMixFilterGraph
} from '../lib/audio_sfx.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const FFMPEG = path.join(STUDIO_ROOT, 'bin', 'ffmpeg');
const FFPROBE = path.join(STUDIO_ROOT, 'bin', 'ffprobe');

function assertValidWav(wavPath) {
  assert.ok(fs.existsSync(wavPath), `Missing WAV: ${wavPath}`);
  const buf = fs.readFileSync(wavPath);
  assert.ok(buf.length > 1000, `WAV too small: ${buf.length}`);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');

  const raw = execFileSync(
    FFPROBE,
    ['-v', 'quiet', '-print_format', 'json', '-show_streams', wavPath],
    { encoding: 'utf8' }
  );
  const probe = JSON.parse(raw);
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  assert.ok(a, 'Expected audio stream');
  assert.equal(a.sample_rate, '48000');
}

test('synthesizeSfxWav produces valid 48 kHz WAVs for all 7 built-in SFX', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs_sfx_'));
  try {
    for (const name of BUILTIN_SFX_NAMES) {
      const outPath = path.join(tmpDir, `${name}.wav`);
      synthesizeSfxWav(FFMPEG, name, outPath);
      assertValidWav(outPath);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('generateBgmBed produces valid 3s stereo 48 kHz WAVs for horror and editorial-light', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs_bgm_'));
  try {
    for (const mood of ['horror', 'editorial-light']) {
      const outPath = path.join(tmpDir, `bgm_${mood}.wav`);
      generateBgmBed(FFMPEG, { mood, durationS: 3, outPath });
      assertValidWav(outPath);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('buildAudioMixFilterGraph wires sidechaincompress, adelay, amix, acompressor, and loudnorm', () => {
  const { filterComplex, mapAudioLabel } = buildAudioMixFilterGraph({
    voiceInputIdx: 1,
    bgmInputIdx: 2,
    sfxEntries: [
      { inputIdx: 3, t_s: 1.2, gain_db: -4 },
      { inputIdx: 4, t_s: 4.5, gain_db: -6 }
    ],
    bgmGainDb: -16,
    targetLufs: -14,
    truePeak: -1.5,
    lra: 4,
    vocalPreset: true
  });

  assert.equal(mapAudioLabel, '[aout]');
  assert.ok(filterComplex.includes('sidechaincompress'));
  assert.ok(filterComplex.includes('adelay=1200|1200'));
  assert.ok(filterComplex.includes('amix=inputs=4:duration=first:normalize=0'));
  assert.ok(filterComplex.includes('acompressor'));
  assert.ok(filterComplex.includes('loudnorm=I=-14:TP=-1.5:LRA=4'));
});

test('End-to-end master_and_qa.mjs --preset reel-vocal --bgm auto --sfx-auto on smoke-horror-hi', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs_reel_mix_'));
  const outMp4 = path.join(tmpDir, 'reel_mix.mp4');
  try {
    const raw = execFileSync(
      'node',
      [
        path.join(STUDIO_ROOT, 'scripts/master_and_qa.mjs'),
        '--project', path.join(STUDIO_ROOT, 'examples/smoke-horror-hi'),
        '--preset', 'reel-vocal',
        '--bgm', 'auto',
        '--sfx-auto',
        '--out', outMp4,
        '--json'
      ],
      { encoding: 'utf8' }
    );
    const report = JSON.parse(raw);
    assert.equal(report.ok, true);
    assert.equal(report.preset, 'reel-vocal');
    assert.equal(report.ffprobe.audio.sample_rate, '48000');
    assert.equal(report.audio_qa.pass, true);
    assert.ok(
      Math.abs(report.audio_qa.integrated_lufs - (-14)) <= 2.0,
      `Expected LUFS near -14, got ${report.audio_qa.integrated_lufs}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
