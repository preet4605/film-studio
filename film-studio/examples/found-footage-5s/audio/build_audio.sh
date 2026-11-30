#!/usr/bin/env bash
# Soundtrack for "नियम 3" (Rule 3) - 5.0 s found-footage horror demo.
# Everything is synthesized from ffmpeg lavfi sources. No music, no samples.
# A 1990s camcorder mic in an empty hotel corridor at 3 AM: fluorescent bed,
# operator breath, three distant knocks, digital silence, tape tear, tape stop.
#
# Output: films/ff-demo/audio/mix.wav
#         48 kHz / stereo / pcm_s16le / exactly 5.000 s
#
# Run from the project root:  bash films/ff-demo/audio/build_audio.sh
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .

SR=48000
DUR=5.0
OUT=mix.wav
ENC=(-c:a pcm_s16le -ar "$SR" -ac 2)
FFQ=(-nostdin -hide_banner -nostats -v error -y)
FFI=(-nostdin -hide_banner -nostats -y)

# Serialize concurrent builds (the check may race a leftover run).
if command -v flock >/dev/null 2>&1; then
  exec 9>"./.build.lock"
  flock 9
fi

# Work outside the project tree when possible, so a stale run cannot collide.
if TMP=$(mktemp -d "${TMPDIR:-/tmp}/ff-audio.XXXXXX" 2>/dev/null); then
  :
else
  TMP=$(mktemp -d ./.audio-tmp.XXXXXX)
fi
trap 'rm -rf "$TMP"' EXIT

# ------------------------------------------------------------------ helpers --
# Render one stem (no delay, no padding) so its level can be measured.
render() { # name  filtergraph
  ffmpeg "${FFQ[@]}" -filter_complex "$2" "${ENC[@]}" "$TMP/$1.wav" \
    || ffmpeg "${FFQ[@]}" -filter_complex "$2" "${ENC[@]}" "$TMP/$1.wav"
}
rms_db() {  # -> RMS level of the whole stem
  ffmpeg "${FFI[@]}" -i "$1" -af astats=metadata=0:reset=0 -f null - 2>&1 \
    | grep 'RMS level dB' | tail -1 | awk '{print $NF}'
}
peak_db() { # -> absolute peak of the stem
  ffmpeg "${FFI[@]}" -i "$1" -af astats=metadata=0:reset=0 -f null - 2>&1 \
    | grep 'Peak level dB' | tail -1 | awk '{print $NF}'
}
gain_to() { # measured target -> gain in dB
  awk -v t="$1" -v m="$2" 'BEGIN{ if (m=="" || m=="-inf") { print "ERR"; exit } printf "%.3f", t-m }'
}
check_gain() { # name gain
  case "$2" in
    ERR|"") echo "build_audio: could not measure $1" >&2; exit 1 ;;
  esac
}

# ------------------------------------------------------------- fluorescent ---
# 120 Hz mains hum with decreasing harmonics + buzzy 2-4 kHz ballast noise +
# a very faint 9 kHz whine. 3.65 s so that, delayed 0.15 s, it dies at 3.80 s.
# The 3.55-3.65 s flicker gap is baked in (local 3.40-3.50 s).
render bed "
aevalsrc='0.070*sin(2*PI*120*t)+0.040*sin(2*PI*240*t)+0.024*sin(2*PI*360*t)+0.014*sin(2*PI*480*t)+0.0006*sin(2*PI*9000*t)':s=${SR}:d=3.65[hum];
anoisesrc=c=white:r=${SR}:d=3.65:a=1.0:seed=101,highpass=f=2000,lowpass=f=4000,volume=0.06[buzz];
[hum][buzz]amix=inputs=2:normalize=0:dropout_transition=0,
volume='if(gte(t,3.40)*lt(t,3.50),0,1)':eval=frame,
afade=t=in:st=0:d=0.06,
aformat=channel_layouts=stereo
"
BED_G=$(gain_to -25 "$(rms_db "$TMP/bed.wav")")
check_gain bed "$BED_G"

# ---------------------------------------------------------------- room tone --
# Brown noise under 400 Hz, 5 s continuous. Gated per event in the mix.
render room "
anoisesrc=c=brown:r=${SR}:d=${DUR}:a=1.0:seed=202,lowpass=f=400,highpass=f=50,
aformat=channel_layouts=stereo
"
ROOM_G=$(gain_to -40 "$(rms_db "$TMP/room.wav")")
check_gain room "$ROOM_G"

# ----------------------------------------------------------------- breathing --
# Operator breath: pink noise 500-1500 Hz, slow 0.27 Hz swell, 0.5-3.8 s.
render breath "
anoisesrc=c=pink:r=${SR}:d=3.3:a=0.8:seed=303,highpass=f=500,lowpass=f=1500,
volume='(0.30+0.70*(0.5-0.5*cos(2*PI*0.27*t)))*min(1,t/0.25)*min(1,(3.3-t)/0.25)':eval=frame,
aformat=channel_layouts=stereo
"
BREATH_G=$(gain_to -34 "$(rms_db "$TMP/breath.wav")")
check_gain breath "$BREATH_G"

# --------------------------------------------------------------- power-on ---
# Mechanical clack: broadband burst, high-passed, very fast decay.
render clack "
anoisesrc=c=white:r=${SR}:d=0.14:a=1.0:seed=404,highpass=f=800,
volume='exp(-70*t)':eval=frame,
aformat=channel_layouts=stereo
"
CLACK_G=$(gain_to -12 "$(peak_db "$TMP/clack.wav")")
check_gain clack "$CLACK_G"

# Tape-transport motor: 60-90 Hz hum + band-passed noise, fading out.
render whir "
aevalsrc='0.55*sin(2*PI*62*t)+0.35*sin(2*PI*88*t)+0.12*sin(2*PI*124*t)':s=${SR}:d=0.24[hum];
anoisesrc=c=white:r=${SR}:d=0.24:a=1.0:seed=505,bandpass=f=700:w=600,volume=0.35[mech];
[hum][mech]amix=inputs=2:normalize=0:dropout_transition=0,
afade=t=in:st=0:d=0.03,afade=t=out:st=0.06:d=0.18,
aformat=channel_layouts=stereo
"
WHIR_G=$(gain_to -20 "$(peak_db "$TMP/whir.wav")")
check_gain whir "$WHIR_G"

# ------------------------------------------------------------- AF ticks -----
# 4 kHz click, 8 ms, hard attack, fast decay.
render tick "
aevalsrc='0.9*sin(2*PI*4000*t)*min(1,t/0.0006)*exp(-500*t)':s=${SR}:d=0.008,
aformat=channel_layouts=stereo
"
TICK_G=$(gain_to -26 "$(peak_db "$TMP/tick.wav")")
check_gain tick "$TICK_G"

# Ballast "tink" when the light comes back at 3.65 s.
render tink "
aevalsrc='0.9*sin(2*PI*3000*t)*exp(-45*t)':s=${SR}:d=0.18,
aformat=channel_layouts=stereo
"
TINK_G=$(gain_to -20 "$(peak_db "$TMP/tink.wav")")
check_gain tink "$TINK_G"

# ------------------------------------------------------------------- knocks --
# Dry wooden knock: low body (170/90 Hz, exp(-30t)) + click transient
# (noise 1.2-2.2 kHz, exp(-110t)), low-passed for distance, corridor reverb.
make_knock() { # name pitch
  local name="$1" p="$2" f170 f90
  f170=$(awk -v p="$p" 'BEGIN{printf "%.2f", 170*p}')
  f90=$(awk -v p="$p" 'BEGIN{printf "%.2f", 90*p}')
  render "$name" "
aevalsrc='0.55*sin(2*PI*${f170}*t)*exp(-30*t)+0.45*sin(2*PI*${f90}*t)*exp(-30*t)':s=${SR}:d=0.5[body];
anoisesrc=c=white:r=${SR}:d=0.5:a=1.0:seed=606,highpass=f=1200,lowpass=f=2200,volume=0.9,volume='exp(-110*t)':eval=frame[click];
[body][click]amix=inputs=2:normalize=0:dropout_transition=0,
lowpass=f=2500,
aecho=0.8:0.7:45|95|160:0.35|0.25|0.15,
aformat=channel_layouts=stereo
"
  eval "KNOCK_${name}_G=\$(gain_to -6 \"\$(peak_db \"\$TMP/${name}.wav\")\")"
  eval "check_gain ${name} \"\$KNOCK_${name}_G\""
}
make_knock k1 0.94
make_knock k2 1.00
make_knock k3 1.06

# -------------------------------------------------------------- tape tear ---
render tear "
anoisesrc=c=white:r=${SR}:d=0.08:a=1.0:seed=707,highpass=f=2000,lowpass=f=6000,
afade=t=in:st=0:d=0.004,afade=t=out:st=0.06:d=0.02,
aformat=channel_layouts=stereo
"
TEAR_G=$(gain_to -14 "$(peak_db "$TMP/tear.wav")")
check_gain tear "$TEAR_G"

# --------------------------------------------------------------- tape stop --
# Motor winding down 90 -> 30 Hz over 0.15 s, then the final mechanical click
# at the end of the wind-down. Runs 4.80 -> 4.95 s; silence after that.
render stop "
aevalsrc='0.7*sin(2*PI*(90*t-200*t*t))*min(1,(0.15-t)/0.15)':s=${SR}:d=0.17[motor];
anoisesrc=c=white:r=${SR}:d=0.17:a=1.0:seed=808,highpass=f=900,volume='gte(t,0.14)*exp(-120*(t-0.14))':eval=frame[click];
[motor][click]amix=inputs=2:normalize=0:dropout_transition=0,
aformat=channel_layouts=stereo
"
STOP_G=$(gain_to -10 "$(peak_db "$TMP/stop.wav")")
check_gain stop "$STOP_G"

# ------------------------------------------------------------------- mix ----
cat > "$TMP/mix.filt" <<EOF
[0:a]adelay=150:all=1,volume=${BED_G}dB[bed];
[1:a]volume=${ROOM_G}dB,volume='if(lt(t,3.80),1,if(gte(t,4.05),if(gte(t,4.945),max(0,(4.950-t)/0.005),0.794),0))':eval=frame[room];
[2:a]adelay=500:all=1,volume=${BREATH_G}dB[breath];
[3:a]adelay=900:all=1,volume=${TICK_G}dB[tick1];
[4:a]adelay=2350:all=1,volume=${TICK_G}dB[tick2];
[5:a]adelay=20:all=1,volume=${CLACK_G}dB[clack];
[6:a]adelay=40:all=1,volume=${WHIR_G}dB[whir];
[7:a]adelay=3650:all=1,volume=${TINK_G}dB[tink];
[8:a]adelay=4050:all=1,volume=${KNOCK_k1_G}dB[k1];
[9:a]adelay=4370:all=1,volume=${KNOCK_k2_G}dB[k2];
[10:a]adelay=4690:all=1,volume=${KNOCK_k3_G}dB[k3];
[11:a]adelay=4720:all=1,volume=${TEAR_G}dB[tear];
[12:a]adelay=4800:all=1,volume=${STOP_G}dB[stop];
[bed][room][breath][tick1][tick2][clack][whir][tink][k1][k2][k3][tear][stop]amix=inputs=13:normalize=0:dropout_transition=0,
apad=whole_dur=5,atrim=0:5,
alimiter=limit=0.89:level=disabled:attack=0.1,
afade=t=out:st=4.945:d=0.005,
asplit=3[pa][pb][pc];
[pa]atrim=0:3.800,asetpts=PTS-STARTPTS[a1];
[pb]atrim=3.800:4.050,volume=0,asetpts=PTS-STARTPTS[b1];
[pc]atrim=4.050:5,asetpts=PTS-STARTPTS[c1];
[a1][b1][c1]concat=n=3:v=0:a=1,
aformat=channel_layouts=stereo
EOF

# Inputs 0-12 are the stems, in the order the graph references them.
INPUTS=()
for s in bed room breath tick tick clack whir tink k1 k2 k3 tear stop; do
  INPUTS+=(-i "$TMP/$s.wav")
done

# Render to a temp file, then move it into place, so a reader never sees a
# half-written mix.wav and a transient ffmpeg failure can be retried once.
mix() { ffmpeg "${FFQ[@]}" "${INPUTS[@]}" -filter_complex_script "$TMP/mix.filt" "${ENC[@]}" "$TMP/mix.wav"; }
mix || { echo "build_audio: mix failed, retrying once" >&2; mix; }
mv -f "$TMP/mix.wav" "$OUT"

# --------------------------------------------------------------- self-check --
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")
awk -v d="$DUR" 'BEGIN{exit !(d>4.98 && d<5.02)}' \
  || { echo "build_audio: bad duration $DUR" >&2; exit 1; }
NZ=$(ffmpeg "${FFQ[@]}" -ss 3.80 -t 0.25 -i "$OUT" -f s16le - 2>/dev/null \
  | od -An -v -td2 -w2 | awk '$1!=0{c++} END{print c+0}')
[ "$NZ" = "0" ] || { echo "build_audio: silence window not zero ($NZ samples)" >&2; exit 1; }

# ------------------------------------------------------------------ report --
echo
echo "wrote $OUT"
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,channel_layout \
  -show_entries format=duration -of default=nw=1 "$OUT"
echo
echo "--- integrated loudness (ebur128) ---"
ffmpeg "${FFI[@]}" -i "$OUT" -af ebur128 -f null - 2>&1 | grep -A5 'Summary:' | grep -E 'I:|LRA:|Peak:' || true
echo
echo "--- silence window 3.82-4.02 s (volumedetect) ---"
ffmpeg "${FFI[@]}" -ss 3.82 -t 0.2 -i "$OUT" -af volumedetect -f null - 2>&1 | grep -E 'mean_volume|max_volume' || true
