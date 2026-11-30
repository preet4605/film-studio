#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const graphemeSegmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

export function graphemeLength(str) {
  let count = 0;
  for (const _ of graphemeSegmenter.segment(str)) count++;
  return count;
}

function splitGraphemeChunks(str, maxChars) {
  const graphemes = Array.from(graphemeSegmenter.segment(str), (s) => s.segment);
  const parts = [];
  for (let i = 0; i < graphemes.length; i += maxChars) {
    parts.push(graphemes.slice(i, i + maxChars).join(''));
  }
  return parts;
}

function parseArgs(argv) {
  const opts = {
    script: null,
    out: null,
    lang: 'en',
    tts: 'auto',
    preset: '1080p',
    audio: null,
    voice: null,
    fps: 30,
    width: 1080,
    height: 1920,
    target_lufs: undefined,
    true_peak_dbtp: -1.5,
    slug: 'project',
    dryRun: false,
    json: false
  };
  let widthSet = false;
  let heightSet = false;
  let fpsSet = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--script') opts.script = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--lang') opts.lang = argv[++i];
    else if (a === '--tts') opts.tts = argv[++i];
    else if (a === '--preset') opts.preset = argv[++i];
    else if (a === '--audio') opts.audio = argv[++i];
    else if (a === '--voice') opts.voice = argv[++i];
    else if (a === '--fps') { opts.fps = Number(argv[++i]); fpsSet = true; }
    else if (a === '--width') { opts.width = Number(argv[++i]); widthSet = true; }
    else if (a === '--height') { opts.height = Number(argv[++i]); heightSet = true; }
    else if (a === '--slug') opts.slug = argv[++i];
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
  }
  if (opts.preset === 'reel-720') {
    if (!widthSet) opts.width = 720;
    if (!heightSet) opts.height = 1280;
    if (!fpsSet) opts.fps = 30;
    if (opts.target_lufs === undefined) opts.target_lufs = -14;
    opts.true_peak_dbtp = -1.5;
  }
  if (!opts.voice) {
    const l = (opts.lang || 'en').toLowerCase();
    opts.voice = (l === 'hi' || l === 'hinglish') ? 'hi-IN-MadhurNeural' : 'en-US-AndrewNeural';
  }
  return opts;
}

function parseAttrs(raw) {
  const attrs = {};
  for (const m of raw.matchAll(/(\w+)\s*=\s*([^\s\]]+)/g)) {
    let val = m[2].replace(/^["']|["']$/g, '');
    if (val === 'true') val = true;
    else if (val === 'false') val = false;
    attrs[m[1]] = val;
  }
  return attrs;
}

export function parseScript(text) {
  const scenes = [];
  let currentScene = null;
  let currentSpeaker = 'NARRATOR';

  const ensureScene = () => {
    if (!currentScene) {
      currentScene = {
        id: `scene_${scenes.length + 1}`,
        mood: 'neutral',
        ambient_motion: true,
        items: []
      };
      scenes.push(currentScene);
    }
    return currentScene;
  };

  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const sceneMatch = line.match(/^\[SCENE\s+([^\]]+)\]$/i);
    if (sceneMatch) {
      const attrs = parseAttrs(sceneMatch[1]);
      currentScene = {
        id: attrs.id || `scene_${scenes.length + 1}`,
        mood: attrs.mood || 'neutral',
        ambient_motion: attrs.ambient !== undefined ? Boolean(attrs.ambient) : true,
        items: []
      };
      scenes.push(currentScene);
      continue;
    }

    const sfxOnly = line.match(/^\[SFX\s+([^\]]+)\]$/i);
    if (sfxOnly) {
      const attrs = parseAttrs(sfxOnly[1]);
      ensureScene().items.push({ kind: 'sfx', name: attrs.name || sfxOnly[1].trim() });
      continue;
    }

    const spkMatch = line.match(/^\[(NARRATOR|CHARACTER|WHISPER)\]\s*(.*)$/i);
    if (spkMatch) {
      currentSpeaker = spkMatch[1].toUpperCase();
      line = spkMatch[2].trim();
      if (!line) continue;
    }

    // Extract inline [SFX name=...] tokens if present
    const inlineSfx = [];
    const cleanText = line.replace(/\[SFX\s+([^\]]+)\]/gi, (_, inner) => {
      const attrs = parseAttrs(inner);
      inlineSfx.push(attrs.name || inner.trim());
      return '';
    }).replace(/\s+/g, ' ').trim();

    for (const sfxName of inlineSfx) {
      ensureScene().items.push({ kind: 'sfx', name: sfxName });
    }
    if (cleanText) {
      ensureScene().items.push({ kind: 'line', speaker: currentSpeaker, text: cleanText });
    }
  }

  return { scenes };
}

export function wrapCaptionLines(text, maxChars = 42, maxLines = 2) {
  const rawWords = text.split(/\s+/).filter(Boolean);
  const tokens = [];
  for (const w of rawWords) {
    if (graphemeLength(w) <= maxChars) tokens.push(w);
    else tokens.push(...splitGraphemeChunks(w, maxChars));
  }

  const chunks = [];
  let lines = [];

  for (const tok of tokens) {
    if (lines.length === 0) {
      lines.push(tok);
      continue;
    }
    const cur = lines[lines.length - 1];
    const candidate = `${cur} ${tok}`;
    if (graphemeLength(candidate) <= maxChars) {
      lines[lines.length - 1] = candidate;
    } else if (lines.length < maxLines) {
      lines.push(tok);
    } else {
      chunks.push(lines.join('\n'));
      lines = [tok];
    }
  }
  if (lines.length > 0) chunks.push(lines.join('\n'));
  return chunks;
}

export function buildTimeline(parsed, opts = {}) {
  const lang = (opts.lang || 'en').toLowerCase();
  const fps = opts.fps || 30;
  const width = opts.width || 1080;
  const height = opts.height || 1920;
  const slug = opts.slug || 'project';
  const wpm = lang === 'en' ? 145 : 135;
  const secPerWord = 60 / wpm;

  const round3 = (n) => Math.round(n * 1000) / 1000;
  const scenesOut = [];
  const wordsOut = [];
  const captionsOut = [];
  const audioCuesOut = [];

  let cursor = 0;

  for (const sc of parsed.scenes) {
    const sceneStart = round3(cursor);
    cursor += 0.25; // scene lead-in

    for (const item of sc.items) {
      if (item.kind === 'sfx') {
        audioCuesOut.push({ type: 'sfx', name: item.name, t_s: round3(cursor), gain_db: -6 });
        continue;
      }

      const tokens = item.text.split(/\s+/).filter(Boolean);
      if (tokens.length === 0) continue;

      const captionChunks = wrapCaptionLines(item.text, 42, 2);
      const totalChars = graphemeLength(item.text);
      const wpmDur = tokens.length * secPerWord;
      const minSafeDur = totalChars / 16.0; // strictly under 18 CPS cap
      const lineDur = Math.max(wpmDur, minSafeDur, 0.8);
      const lineStart = cursor;
      const wordStep = lineDur / tokens.length;

      for (let wi = 0; wi < tokens.length; wi++) {
        const ws = round3(lineStart + wi * wordStep);
        const we = round3(lineStart + (wi + 1) * wordStep);
        wordsOut.push({ word: tokens[wi], start_s: ws, end_s: we, speaker: item.speaker });
      }

      // Split lineDur proportionally across captionChunks by grapheme length
      let capCursor = lineStart;
      const chunkTotalChars = captionChunks.reduce((acc, c) => acc + graphemeLength(c.replace(/\n/g, '')), 0) || 1;
      for (const chunk of captionChunks) {
        const cLen = graphemeLength(chunk.replace(/\n/g, ''));
        const cDur = Math.max((cLen / chunkTotalChars) * lineDur, cLen / 16.0);
        captionsOut.push({
          speaker: item.speaker,
          text: chunk,
          start_s: round3(capCursor),
          end_s: round3(capCursor + cDur),
          safe_zone: true
        });
        capCursor += cDur;
      }

      cursor = Math.max(lineStart + lineDur, capCursor) + 0.2;
    }

    cursor += 0.25; // scene tail
    const sceneEnd = round3(Math.max(cursor, sceneStart + 1.0));
    cursor = sceneEnd;

    const beatDur = round3(sceneEnd - sceneStart);
    const animProps = sc.ambient_motion
      ? ['camera.drift', 'ambient.particles', 'caption.reveal']
      : ['camera.push', 'caption.reveal'];

    scenesOut.push({
      id: sc.id,
      start_s: sceneStart,
      end_s: sceneEnd,
      mood: sc.mood || 'neutral',
      ambient_motion: Boolean(sc.ambient_motion),
      beats: [
        {
          t_s: sceneStart,
          dur_s: beatDur,
          hold: false,
          flashes_per_sec: 0,
          animated_properties: animProps
        }
      ]
    });
  }

  const defaultLufs = opts.preset === 'reel-720' ? -14 : -16;
  return {
    version: '1.0',
    slug,
    aspect: width < height ? '9:16' : width === height ? '1:1' : '16:9',
    width,
    height,
    fps,
    duration_s: round3(cursor),
    target_lufs: opts.target_lufs ?? defaultLufs,
    true_peak_dbtp: opts.true_peak_dbtp ?? -1.5,
    audio_file: opts.audio_file || null,
    scenes: scenesOut,
    words: wordsOut,
    captions: captionsOut,
    audio_cues: audioCuesOut
  };
}

function whichExists(bin) {
  try {
    const p = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    return p || null;
  } catch {
    return null;
  }
}

export function listTtsProviders() {
  return [
    { id: 'edge-tts', kind: 'cli', available: Boolean(whichExists('edge-tts')) },
    { id: 'espeak-ng', kind: 'cli', available: Boolean(whichExists('espeak-ng')) },
    { id: 'espeak', kind: 'cli', available: Boolean(whichExists('espeak')) },
    { id: 'piper', kind: 'cli', available: Boolean(whichExists('piper')) },
    { id: 'elevenlabs', kind: 'api', envVar: 'ELEVENLABS_API_KEY', available: Boolean(process.env.ELEVENLABS_API_KEY) },
    { id: 'gemini', kind: 'api', envVar: 'GEMINI_API_KEY', available: Boolean(process.env.GEMINI_API_KEY) },
    { id: 'sarvam', kind: 'api', envVar: 'SARVAM_API_KEY', available: Boolean(process.env.SARVAM_API_KEY) }
  ];
}

export function scaleTimelineToAudioDuration(timeline, audioDurationS) {
  const targetDur = Math.round(Number(audioDurationS) * 1000) / 1000;
  const origDur = Number(timeline.duration_s) || 1;
  const factor = targetDur / origDur;
  const r3 = (n) => Math.round(n * 1000) / 1000;

  const scaled = structuredClone(timeline);
  scaled.duration_s = targetDur;

  if (Array.isArray(scaled.scenes) && scaled.scenes.length > 0) {
    let prevEnd = 0;
    for (let i = 0; i < scaled.scenes.length; i++) {
      const sc = scaled.scenes[i];
      const isLast = i === scaled.scenes.length - 1;
      sc.start_s = r3(prevEnd);
      sc.end_s = isLast ? targetDur : r3(Math.max(sc.start_s + 0.05, sc.end_s * factor));
      prevEnd = sc.end_s;
      if (Array.isArray(sc.beats)) {
        for (const b of sc.beats) {
          b.t_s = r3(b.t_s * factor);
          b.dur_s = r3(Math.max(0.05, b.dur_s * factor));
        }
      }
    }
  }

  for (const w of scaled.words || []) {
    w.start_s = r3(w.start_s * factor);
    w.end_s = r3(Math.max(w.start_s + 0.01, w.end_s * factor));
  }
  for (const c of scaled.captions || []) {
    c.start_s = r3(c.start_s * factor);
    c.end_s = r3(Math.max(c.start_s + 0.05, c.end_s * factor));
  }
  for (const cue of scaled.audio_cues || []) {
    cue.t_s = r3(cue.t_s * factor);
  }

  return scaled;
}

export async function synthesizeTts({ provider, text, lang = 'en', voice = null, outPath }) {
  if (!provider || provider === 'none') {
    return { ok: false, provider: 'wpm-fallback', audio_file: null };
  }
  const resolvedVoice = voice || ((lang === 'hi' || lang === 'hinglish') ? 'hi-IN-MadhurNeural' : 'en-US-AndrewNeural');

  if (provider === 'edge-tts' && whichExists('edge-tts')) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    execFileSync('edge-tts', ['--voice', resolvedVoice, '--text', text, '--write-media', outPath], { stdio: 'pipe' });
    return { ok: true, provider: 'edge-tts', audio_file: outPath };
  }
  if ((provider === 'espeak-ng' || provider === 'espeak') && whichExists(provider)) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    execFileSync(provider, ['-w', outPath, text], { stdio: 'pipe' });
    return { ok: true, provider, audio_file: outPath };
  }
  if (provider === 'elevenlabs' && process.env.ELEVENLABS_API_KEY) {
    const voiceId = voice || '21m00Tcm4TlvDq8ikWAM';
    const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' })
    });
    if (!resp.ok) throw new Error(`ElevenLabs TTS failed: ${resp.status}`);
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(await resp.arrayBuffer()));
    return { ok: true, provider: 'elevenlabs', audio_file: outPath };
  }
  if (provider === 'sarvam' && process.env.SARVAM_API_KEY) {
    const resp = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: [text], target_language_code: 'hi-IN', speaker: voice || 'meera' })
    });
    if (!resp.ok) throw new Error(`Sarvam TTS failed: ${resp.status}`);
    const data = await resp.json();
    const b64 = data.audios?.[0];
    if (!b64) throw new Error('Sarvam TTS returned no audio');
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    return { ok: true, provider: 'sarvam', audio_file: outPath };
  }
  if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: { responseModalities: ['AUDIO'] }
        })
      }
    );
    if (!resp.ok) throw new Error(`Gemini TTS failed: ${resp.status}`);
    const data = await resp.json();
    const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) throw new Error('Gemini TTS returned no inline audio');
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    return { ok: true, provider: 'gemini', audio_file: outPath };
  }

  return { ok: false, provider: 'wpm-fallback', audio_file: null };
}

function probeAudioDuration(audioPath) {
  const localProbe = path.join(STUDIO_ROOT, 'bin', 'ffprobe');
  const ffprobe = fs.existsSync(localProbe) ? localProbe : 'ffprobe';
  const raw = execFileSync(
    ffprobe,
    ['-v', 'quiet', '-print_format', 'json', '-show_format', audioPath],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(raw);
  return Number(parsed.format?.duration);
}

function detectTTS(preference) {
  if (preference === 'none') return null;
  const providers = listTtsProviders();
  if (preference === 'auto') {
    const cliReady = providers.find((p) => p.kind === 'cli' && p.available);
    return cliReady ? { provider: cliReady.id } : null;
  }
  const match = providers.find((p) => p.id === preference && p.available);
  return match ? { provider: match.id } : null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.script || !opts.out) {
    console.error('Usage: audio_timeline.mjs --script <file> --out <dir> [--lang en|hi|hinglish] [--tts auto|none] [--preset 1080p|reel-720] [--audio <file>] [--dry-run] [--json]');
    process.exit(2);
  }

  const scriptText = fs.readFileSync(path.resolve(opts.script), 'utf8');
  const parsed = parseScript(scriptText);
  const tts = detectTTS(opts.tts);
  let timeline = buildTimeline(parsed, { ...opts, audio_file: null });
  let activeProvider = tts ? tts.provider : 'wpm-fallback';

  if (opts.audio) {
    const srcAudio = path.resolve(opts.audio);
    const dur = probeAudioDuration(srcAudio);
    const ext = path.extname(srcAudio) || '.wav';
    const relName = `voiceover${ext}`;
    if (!opts.dryRun) {
      const outDir = path.resolve(opts.out);
      fs.mkdirSync(outDir, { recursive: true });
      const destAudio = path.join(outDir, relName);
      if (path.resolve(srcAudio) !== path.resolve(destAudio)) {
        fs.copyFileSync(srcAudio, destAudio);
      }
    }
    timeline = scaleTimelineToAudioDuration(timeline, dur);
    timeline.audio_file = relName;
    activeProvider = 'external-audio';
  } else if (!opts.dryRun && tts) {
    const outDir = path.resolve(opts.out);
    const ext = tts.provider === 'edge-tts' || tts.provider === 'elevenlabs' ? '.mp3' : '.wav';
    const relName = `voiceover${ext}`;
    const outAudio = path.join(outDir, relName);
    const plainText = timeline.words.map((w) => w.word).join(' ');
    const synth = await synthesizeTts({
      provider: tts.provider,
      text: plainText,
      lang: opts.lang,
      voice: opts.voice,
      outPath: outAudio
    });
    if (synth.ok) {
      const dur = probeAudioDuration(outAudio);
      timeline = scaleTimelineToAudioDuration(timeline, dur);
      timeline.audio_file = relName;
    }
  }

  if (opts.dryRun) {
    const out = { ok: true, dryRun: true, ttsProvider: activeProvider, timeline };
    console.log(opts.json ? JSON.stringify(out, null, 2) : `DRY-RUN OK: ${timeline.scenes.length} scenes, ${timeline.duration_s}s`);
    return;
  }

  const outDir = path.resolve(opts.out);
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'timeline.json');
  fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2));

  const res = { ok: true, ttsProvider: activeProvider, timelinePath: outPath, duration_s: timeline.duration_s, scenes: timeline.scenes.length, words: timeline.words.length, captions: timeline.captions.length, audio_file: timeline.audio_file };
  console.log(opts.json ? JSON.stringify(res, null, 2) : `TIMELINE OK: ${outPath} (${timeline.duration_s}s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
