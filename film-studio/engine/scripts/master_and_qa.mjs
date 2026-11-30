#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { synthesizeSfxWav, generateBgmBed, buildAudioMixFilterGraph, resolveSfxName } from '../lib/audio_sfx.mjs';

export { buildAudioMixFilterGraph };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    project: null,
    input: null,
    start: null,
    end: null,
    lufs: null,
    tp: null,
    subtitles: null,
    bgm: null,
    sfxAuto: false,
    preset: 'default',
    out: null,
    dryRun: false,
    json: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project') opts.project = argv[++i];
    else if (a === '--input') opts.input = argv[++i];
    else if (a === '--start') opts.start = Number(argv[++i]);
    else if (a === '--end') opts.end = Number(argv[++i]);
    else if (a === '--lufs') opts.lufs = Number(argv[++i]);
    else if (a === '--tp') opts.tp = Number(argv[++i]);
    else if (a === '--subtitles') opts.subtitles = argv[++i];
    else if (a === '--bgm') opts.bgm = argv[++i];
    else if (a === '--sfx-auto') opts.sfxAuto = true;
    else if (a === '--preset') opts.preset = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
  }
  return opts;
}

function escapeFilterPath(p) {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function buildAssFilter(subtitlesOpt) {
  if (!subtitlesOpt) return '';
  const resolvedSub = path.resolve(subtitlesOpt);
  const fontsDir = path.join(STUDIO_ROOT, 'fonts');
  const escapedPath = escapeFilterPath(resolvedSub);
  const escapedFontsDir = escapeFilterPath(fontsDir);
  return `,ass='${escapedPath}':fontsdir='${escapedFontsDir}'`;
}

export function evaluateMasterQa({ vStream, aStream, contactSheetExists, loud, targetLufs, truePeak }) {
  const peakPass =
    loud &&
    loud.true_peak_dbtp !== null &&
    Number.isFinite(loud.true_peak_dbtp) &&
    loud.true_peak_dbtp <= truePeak + 0.3;
  const lufsPass =
    loud &&
    loud.integrated_lufs !== null &&
    Number.isFinite(loud.integrated_lufs) &&
    (loud.integrated_lufs <= -60 || Math.abs(loud.integrated_lufs - targetLufs) <= 2.0);
  const loudPass = Boolean(peakPass && lufsPass);

  const qaPass = Boolean(
    vStream && vStream.codec_name === 'h264' && vStream.pix_fmt === 'yuv420p' &&
    aStream && aStream.codec_name === 'aac' && aStream.sample_rate === '48000' &&
    contactSheetExists &&
    loudPass
  );

  return { qaPass, loudPass, peakPass: Boolean(peakPass), lufsPass: Boolean(lufsPass) };
}

function resolveBin(name) {
  const local = path.join(STUDIO_ROOT, 'bin', name);
  return fs.existsSync(local) ? local : name;
}

export function measureLoudness(ffmpegBin, mediaPath) {
  const res = spawnSync(ffmpegBin, ['-i', mediaPath, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const log = res.stderr || '';
  const iMatches = [...log.matchAll(/I:\s*([-\d.]+)\s*LUFS/g)];
  const pMatches = [...log.matchAll(/Peak:\s*([-\d.]+)\s*dBFS/g)];

  const integrated_lufs = iMatches.length > 0 ? Number(iMatches[iMatches.length - 1][1]) : null;
  const true_peak_dbtp = pMatches.length > 0 ? Number(pMatches[pMatches.length - 1][1]) : null;
  return { integrated_lufs, true_peak_dbtp };
}

function probeMedia(ffprobeBin, mediaPath) {
  const raw = execFileSync(ffprobeBin, [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    mediaPath
  ], { encoding: 'utf8' });
  return JSON.parse(raw);
}

function runFastPath(opts, ffmpeg, ffprobe) {
  const inputPath = path.resolve(opts.input);
  const parsed = path.parse(inputPath);
  const outMp4 = opts.out ? path.resolve(opts.out) : path.join(parsed.dir, `${parsed.name}_master.mp4`);
  const outDir = path.dirname(outMp4);
  const contactSheet = path.join(outDir, 'qa_contact_sheet.png');
  const targetLufs = opts.lufs ?? -16;
  const truePeak = opts.tp ?? -1.5;
  const assFilter = buildAssFilter(opts.subtitles);

  const trimArgs = [];
  if (typeof opts.start === 'number' && !Number.isNaN(opts.start)) trimArgs.push('-ss', String(opts.start));
  if (typeof opts.end === 'number' && !Number.isNaN(opts.end)) trimArgs.push('-to', String(opts.end));

  const ffmpegEncodeArgs = [
    '-y',
    ...trimArgs,
    '-i', inputPath,
    '-vf', `format=yuv420p${assFilter}`,
    '-af', `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=11`,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'veryfast',
    '-c:a', 'aac', '-ar', '48000', '-b:a', '128k',
    '-movflags', '+faststart',
    outMp4
  ];

  if (opts.dryRun) {
    console.log(JSON.stringify({
      ok: true,
      dryRun: true,
      mode: 'fast-path',
      input: inputPath,
      outMp4,
      contactSheet,
      targetLufs,
      truePeak,
      subtitles: opts.subtitles ? path.resolve(opts.subtitles) : null,
      plannedCommand: [ffmpeg, ...ffmpegEncodeArgs]
    }, null, 2));
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });
  execFileSync(ffmpeg, ffmpegEncodeArgs, { stdio: 'pipe' });

  const probe = probeMedia(ffprobe, outMp4);
  const vStream = probe.streams.find((s) => s.codec_type === 'video');
  const aStream = probe.streams.find((s) => s.codec_type === 'audio');
  const nbFrames = Number(vStream?.nb_frames) || Math.max(6, Math.round(Number(probe.format.duration || 6) * 30));
  const tileStep = Math.max(1, Math.floor(nbFrames / 6));

  execFileSync(ffmpeg, [
    '-y',
    '-i', outMp4,
    '-vf', `select='not(mod(n,${tileStep}))',scale=360:-1,tile=3x2`,
    '-frames:v', '1',
    contactSheet
  ], { stdio: 'pipe' });

  const loud = measureLoudness(ffmpeg, outMp4);
  const { qaPass, loudPass } = evaluateMasterQa({
    vStream,
    aStream,
    contactSheetExists: fs.existsSync(contactSheet),
    loud,
    targetLufs,
    truePeak
  });

  const report = {
    ok: qaPass,
    mode: 'fast-path',
    outMp4,
    contactSheet,
    audio_qa: {
      integrated_lufs: loud.integrated_lufs,
      target_lufs: targetLufs,
      lufs_tolerance_lu: 2.0,
      true_peak_dbtp: loud.true_peak_dbtp,
      true_peak_limit_dbtp: truePeak,
      pass: loudPass
    },
    ffprobe: {
      duration: Number(probe.format.duration),
      size_bytes: Number(probe.format.size),
      video: vStream ? { codec: vStream.codec_name, pix_fmt: vStream.pix_fmt, width: vStream.width, height: vStream.height } : null,
      audio: aStream ? { codec: aStream.codec_name, sample_rate: aStream.sample_rate } : null
    }
  };

  console.log(opts.json ? JSON.stringify(report, null, 2) : `MASTER QA ${qaPass ? 'PASS' : 'FAIL'}: ${outMp4}`);
  if (!qaPass) process.exit(1);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const ffmpeg = resolveBin('ffmpeg');
  const ffprobe = resolveBin('ffprobe');

  if (opts.input) {
    return runFastPath(opts, ffmpeg, ffprobe);
  }

  if (!opts.project) {
    console.error('Usage: master_and_qa.mjs (--project <dir> | --input <video.mp4>) [--start <s>] [--end <s>] [--lufs <I>] [--tp <dBTP>] [--subtitles <file.ass>] [--out <file.mp4>] [--dry-run] [--json]');
    process.exit(2);
  }

  const projectDir = path.resolve(opts.project);
  const timeline = JSON.parse(fs.readFileSync(path.join(projectDir, 'timeline.json'), 'utf8'));
  const manifestPath = path.join(projectDir, 'cache', 'render_manifest.json');
  const hasManifest = fs.existsSync(manifestPath);

  if (!hasManifest && !opts.dryRun) {
    throw new Error(`Missing render_manifest.json at ${manifestPath}. Run render_and_lint.mjs first.`);
  }

  const manifest = hasManifest
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : {
        width: timeline.width,
        height: timeline.height,
        fps: timeline.fps,
        scenes: []
      };

  const outDir = path.join(projectDir, 'out');
  const outMp4 = opts.out ? path.resolve(opts.out) : path.join(outDir, `${timeline.slug}.mp4`);
  const contactSheet = path.join(outDir, 'qa_contact_sheet.png');

  const concatTxt = path.join(projectDir, 'cache', 'frames_concat.txt');
  const frameDur = (1 / manifest.fps).toFixed(6);
  const lines = [];
  let totalFrames = 0;
  for (const s of manifest.scenes) {
    for (let i = 0; i < s.frameCount; i++) {
      const fp = path.join(s.cacheDir, `frame_${String(i).padStart(6, '0')}.png`);
      lines.push(`file '${fp.replace(/'/g, "'\\''")}'`);
      lines.push(`duration ${frameDur}`);
      totalFrames++;
    }
  }
  if (manifest.scenes.length > 0) {
    const last = manifest.scenes[manifest.scenes.length - 1];
    const lastFp = path.join(last.cacheDir, `frame_${String(last.frameCount - 1).padStart(6, '0')}.png`);
    lines.push(`file '${lastFp.replace(/'/g, "'\\''")}'`);
  } else {
    totalFrames = Math.round(timeline.duration_s * manifest.fps);
  }

  const isReelVocal = opts.preset === 'reel-vocal';
  const targetLufs = opts.lufs ?? (isReelVocal ? -14 : (timeline.target_lufs ?? -16));
  const truePeak = opts.tp ?? (isReelVocal ? -1.5 : (timeline.true_peak_dbtp ?? -1.5));
  const lra = isReelVocal ? 4 : 11;
  const vocalPreset = isReelVocal;
  const durationS = timeline.duration_s;
  const assFilter = buildAssFilter(opts.subtitles);

  const hasAudioFile = timeline.audio_file && fs.existsSync(path.join(projectDir, timeline.audio_file));
  const useMultiTrack = Boolean(opts.bgm || opts.sfxAuto || isReelVocal);

  let ffmpegEncodeArgs;
  let bgmPath = null;
  let sfxEntries = [];

  if (!useMultiTrack) {
    const audioInputArgs = hasAudioFile
      ? ['-i', path.join(projectDir, timeline.audio_file)]
      : ['-f', 'lavfi', '-t', String(durationS), '-i', 'sine=frequency=220:sample_rate=48000'];
    const audioFilter = hasAudioFile
      ? `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}`
      : `volume=-26dB,afade=t=in:st=0:d=0.5,afade=t=out:st=${Math.max(0, durationS - 0.5)}:d=0.5,loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}`;

    ffmpegEncodeArgs = [
      '-y',
      '-f', 'concat', '-safe', '0', '-i', concatTxt,
      ...audioInputArgs,
      '-vf', `fps=${manifest.fps},format=yuv420p${assFilter}`,
      '-af', audioFilter,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'veryfast',
      '-c:a', 'aac', '-ar', '48000', '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      outMp4
    ];
  } else {
    const extraInputs = [];
    let nextInputIdx = 1;
    let voiceInputIdx = null;
    let bgmInputIdx = null;

    if (hasAudioFile) {
      extraInputs.push('-i', path.join(projectDir, timeline.audio_file));
      voiceInputIdx = nextInputIdx++;
    }

    const sfxDir = path.join(projectDir, 'cache', 'sfx');
    if (opts.bgm) {
      if (opts.bgm === 'auto') {
        const mood = (timeline.scenes && timeline.scenes[0]?.mood) || 'horror';
        bgmPath = path.join(sfxDir, `bgm_${mood}.wav`);
        if (!opts.dryRun) {
          generateBgmBed(ffmpeg, { mood, durationS, outPath: bgmPath });
        }
      } else {
        bgmPath = path.resolve(opts.bgm);
      }
      extraInputs.push('-i', bgmPath);
      bgmInputIdx = nextInputIdx++;
    }

    if (opts.sfxAuto) {
      const sfxCues = (timeline.audio_cues || []).filter(
        (c) => c.type === 'sfx' && typeof c.t_s === 'number' && c.t_s >= 0 && c.t_s <= durationS
      );
      const uniquePaths = new Map();
      for (const cue of sfxCues) {
        const canonical = resolveSfxName(cue.name);
        let wavPath = uniquePaths.get(canonical);
        if (!wavPath) {
          wavPath = path.join(sfxDir, `${canonical}.wav`);
          if (!opts.dryRun) {
            synthesizeSfxWav(ffmpeg, canonical, wavPath);
          }
          uniquePaths.set(canonical, wavPath);
        }
        extraInputs.push('-i', wavPath);
        sfxEntries.push({ inputIdx: nextInputIdx++, t_s: cue.t_s, gain_db: cue.gain_db ?? -4 });
      }
    }

    if (voiceInputIdx === null && bgmInputIdx === null && sfxEntries.length === 0) {
      extraInputs.push('-f', 'lavfi', '-t', String(durationS), '-i', 'sine=frequency=220:sample_rate=48000');
      voiceInputIdx = nextInputIdx++;
    }

    const { filterComplex, mapAudioLabel } = buildAudioMixFilterGraph({
      voiceInputIdx,
      bgmInputIdx,
      sfxEntries,
      bgmGainDb: -16,
      targetLufs,
      truePeak,
      lra,
      vocalPreset
    });

    ffmpegEncodeArgs = [
      '-y',
      '-f', 'concat', '-safe', '0', '-i', concatTxt,
      ...extraInputs,
      '-filter_complex', filterComplex,
      '-map', '0:v', '-map', mapAudioLabel,
      '-vf', `fps=${manifest.fps},format=yuv420p${assFilter}`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'veryfast',
      '-c:a', 'aac', '-ar', '48000', '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      outMp4
    ];
  }

  if (opts.dryRun) {
    console.log(JSON.stringify({
      ok: true,
      dryRun: true,
      manifestPresent: hasManifest,
      outMp4,
      contactSheet,
      totalFrames,
      targetLufs,
      truePeak,
      preset: opts.preset,
      bgm: bgmPath,
      sfxCount: sfxEntries.length,
      subtitles: opts.subtitles ? path.resolve(opts.subtitles) : null,
      plannedCommand: [ffmpeg, ...ffmpegEncodeArgs]
    }, null, 2));
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(concatTxt, lines.join('\n') + '\n');

  execFileSync(ffmpeg, ffmpegEncodeArgs, { stdio: 'pipe' });

  const tileStep = Math.max(1, Math.floor(totalFrames / 6));
  execFileSync(ffmpeg, [
    '-y',
    '-i', outMp4,
    '-vf', `select='not(mod(n,${tileStep}))',scale=360:-1,tile=3x2`,
    '-frames:v', '1',
    contactSheet
  ], { stdio: 'pipe' });

  const probe = probeMedia(ffprobe, outMp4);
  const vStream = probe.streams.find((s) => s.codec_type === 'video');
  const aStream = probe.streams.find((s) => s.codec_type === 'audio');
  const loud = measureLoudness(ffmpeg, outMp4);
  const { qaPass, loudPass } = evaluateMasterQa({
    vStream,
    aStream,
    contactSheetExists: fs.existsSync(contactSheet),
    loud,
    targetLufs,
    truePeak
  });

  const report = {
    ok: qaPass,
    outMp4,
    contactSheet,
    preset: opts.preset,
    bgm: bgmPath,
    sfxCount: sfxEntries.length,
    audio_qa: {
      integrated_lufs: loud.integrated_lufs,
      target_lufs: targetLufs,
      lufs_tolerance_lu: 2.0,
      true_peak_dbtp: loud.true_peak_dbtp,
      true_peak_limit_dbtp: truePeak,
      pass: loudPass
    },
    ffprobe: {
      duration: Number(probe.format.duration),
      size_bytes: Number(probe.format.size),
      video: vStream ? { codec: vStream.codec_name, pix_fmt: vStream.pix_fmt, width: vStream.width, height: vStream.height } : null,
      audio: aStream ? { codec: aStream.codec_name, sample_rate: aStream.sample_rate } : null
    }
  };

  console.log(opts.json ? JSON.stringify(report, null, 2) : `MASTER QA ${qaPass ? 'PASS' : 'FAIL'}: ${outMp4}`);
  if (!qaPass) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main();
}
