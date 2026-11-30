import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const BUILTIN_SFX_NAMES = [
  'pop',
  'whoosh',
  'thud',
  'stamp_slam',
  'heartbeat',
  'chime',
  'riser'
];

const SFX_ALIASES = {
  slam: 'stamp_slam',
  stamp: 'stamp_slam',
  hit: 'thud',
  impact: 'thud',
  boom: 'thud',
  reveal: 'chime',
  ding: 'chime',
  bell: 'chime',
  sweep: 'whoosh',
  swoosh: 'whoosh',
  pulse: 'heartbeat',
  heart: 'heartbeat',
  rise: 'riser',
  swell: 'riser',
  drone_hit: 'thud'
};

const SFX_FILTERS = {
  pop: 'aevalsrc=0.6*sin(2*PI*(620-380*t/0.14)*t)*exp(-22*t):s=48000:d=0.14',
  whoosh: 'anoisesrc=c=pink:r=48000:d=0.35:a=0.45,bandpass=f=900:w=700,afade=t=in:st=0:d=0.12,afade=t=out:st=0.18:d=0.17',
  thud: 'aevalsrc=0.8*sin(2*PI*(95-50*t/0.3)*t)*exp(-10*t):s=48000:d=0.30',
  stamp_slam: 'aevalsrc=(0.75*sin(2*PI*(120-70*t/0.28)*t)+0.3*sin(2*PI*420*t)*exp(-40*t))*exp(-11*t):s=48000:d=0.28',
  heartbeat: "aevalsrc='(0.75*sin(2*PI*62*t)*exp(-18*t)+0.55*sin(2*PI*54*(t-0.22))*exp(-18*max(0,t-0.22))*gte(t,0.22))':s=48000:d=0.65",
  chime: 'aevalsrc=(0.45*sin(2*PI*1046.5*t)+0.25*sin(2*PI*1568*t))*exp(-7*t):s=48000:d=0.45',
  riser: 'aevalsrc=0.45*sin(2*PI*(180+700*t*t)*t)*(t/0.7):s=48000:d=0.70,afade=t=out:st=0.62:d=0.08'
};

export function resolveSfxName(name) {
  const key = String(name || 'pop').toLowerCase().trim();
  if (SFX_FILTERS[key]) return key;
  if (SFX_ALIASES[key]) return SFX_ALIASES[key];
  return 'pop';
}

export function synthesizeSfxWav(ffmpegBin, name, outPath) {
  const canonical = resolveSfxName(name);
  const lavfiExpr = SFX_FILTERS[canonical];
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  execFileSync(
    ffmpegBin,
    ['-y', '-f', 'lavfi', '-i', lavfiExpr, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outPath],
    { stdio: 'pipe' }
  );
  return { name: canonical, outPath };
}

export function generateBgmBed(ffmpegBin, { mood = 'horror', durationS = 10, outPath }) {
  const dur = Math.max(0.5, Number(durationS) || 10);
  const m = String(mood || 'horror').toLowerCase();

  let expr;
  if (m === 'science-doc') {
    expr = `aevalsrc=(0.35*sin(2*PI*110*t)+0.22*sin(2*PI*165*t))*(0.65+0.35*sin(2*PI*2.0*t)):s=48000:d=${dur}`;
  } else if (m === 'editorial-light' || m === 'energetic') {
    expr = `aevalsrc=(0.30*sin(2*PI*220*t)+0.20*sin(2*PI*330*t))*(0.55+0.45*sin(2*PI*2.5*t)):s=48000:d=${dur}`;
  } else if (m === 'vintage-warm' || m === 'calm') {
    expr = `aevalsrc=(0.32*sin(2*PI*196*t)+0.20*sin(2*PI*293.6*t))*(0.8+0.2*sin(2*PI*0.6*t)):s=48000:d=${dur}`;
  } else {
    // horror / suspense default
    expr = `aevalsrc=(0.42*sin(2*PI*55*t)+0.26*sin(2*PI*82.4*t))*(0.7+0.3*sin(2*PI*0.45*t)):s=48000:d=${dur}`;
  }

  const fadeOutStart = Math.max(0, dur - 0.5).toFixed(3);
  const lavfi = `${expr},lowpass=f=1800,afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOutStart}:d=0.5`;

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  execFileSync(
    ffmpegBin,
    ['-y', '-f', 'lavfi', '-i', lavfi, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outPath],
    { stdio: 'pipe' }
  );
  return { mood: m, durationS: dur, outPath };
}

export function buildAudioMixFilterGraph({
  voiceInputIdx = null,
  bgmInputIdx = null,
  sfxEntries = [],
  bgmGainDb = -16,
  targetLufs = -16,
  truePeak = -1.5,
  lra = 11,
  vocalPreset = false
} = {}) {
  const chains = [];
  const mixInputs = [];

  if (voiceInputIdx !== null && voiceInputIdx !== undefined) {
    const voFilter = vocalPreset
      ? `[${voiceInputIdx}:a]acompressor=threshold=-18dB:ratio=3:attack=5:release=60,aformat=sample_rates=48000:channel_layouts=stereo`
      : `[${voiceInputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo`;

    if (bgmInputIdx !== null && bgmInputIdx !== undefined) {
      chains.push(`${voFilter},asplit=2[vo_mix][vo_sc]`);
      mixInputs.push('[vo_mix]');
      chains.push(`[${bgmInputIdx}:a]volume=${bgmGainDb}dB,aformat=sample_rates=48000:channel_layouts=stereo[bgm_lvl]`);
      chains.push('[bgm_lvl][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[bgm_duck]');
      mixInputs.push('[bgm_duck]');
    } else {
      chains.push(`${voFilter}[vo_mix]`);
      mixInputs.push('[vo_mix]');
    }
  } else if (bgmInputIdx !== null && bgmInputIdx !== undefined) {
    chains.push(`[${bgmInputIdx}:a]volume=${bgmGainDb}dB,aformat=sample_rates=48000:channel_layouts=stereo[bgm_duck]`);
    mixInputs.push('[bgm_duck]');
  }

  sfxEntries.forEach((entry, i) => {
    const ms = Math.max(0, Math.round((entry.t_s || 0) * 1000));
    const gainDb = entry.gain_db ?? -4;
    const label = `[sfx_${i}]`;
    chains.push(`[${entry.inputIdx}:a]adelay=${ms}|${ms},volume=${gainDb}dB,aformat=sample_rates=48000:channel_layouts=stereo${label}`);
    mixInputs.push(label);
  });

  if (mixInputs.length === 0) {
    throw new Error('buildAudioMixFilterGraph requires at least one audio bus (voice, bgm, or sfx)');
  }

  if (mixInputs.length === 1) {
    chains.push(`${mixInputs[0]}loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}[aout]`);
  } else {
    chains.push(`${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:normalize=0[mixed]`);
    chains.push(`[mixed]loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}[aout]`);
  }

  return {
    filterComplex: chains.join(';'),
    mapAudioLabel: '[aout]'
  };
}
