#!/usr/bin/env bash
# Procedural SFX / beds, synthesized with ffmpeg lavfi only (no samples).
#   sfx.sh <name> <out.wav> [duration_s]
#   sfx.sh list
# Output: 48 kHz stereo pcm_s16le.
#
# Ported from the tested recipes in films/teesri-dastak/audio/build_sfx.sh
# and films/ff-demo/audio/build_audio.sh.
set -euo pipefail

SR=48000
ENC=(-c:a pcm_s16le -ar "$SR" -ac 2)
FF=(-nostdin -hide_banner -nostats -v error -y)

NAMES="knock_a knock_b knock_c drone heartbeat hiss stinger roomtone fluorescent af_tick tape_clack tape_stop tape_tear distant_knock"

if [ "${1:-}" = "list" ]; then
  for n in $NAMES; do echo "$n"; done
  exit 0
fi
if [ "$#" -lt 2 ]; then
  echo "usage: sfx.sh <name> <out.wav> [duration_s]" >&2
  echo "       sfx.sh list" >&2
  exit 2
fi

NAME="$1"
OUT="$2"
DUR="${3:-}"

case " $NAMES " in
  *" $NAME "*) ;;
  *) echo "sfx: unknown sound '$NAME' (try: sfx.sh list)" >&2; exit 2 ;;
esac

mkdir -p "$(dirname "$OUT")"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/sfx.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

check_dur() {
  awk -v d="$1" 'BEGIN{exit !(d+0 > 0 && d ~ /^[0-9.]+$/)}' \
    || { echo "sfx: bad duration '$1'" >&2; exit 2; }
}

peak_db() {
  ffmpeg -nostdin -hide_banner -nostats -i "$1" -af astats=metadata=0:reset=0 -f null - 2>&1 \
    | grep 'Peak level dB' | tail -1 | awk '{print $NF}'
}
rms_db() {
  ffmpeg -nostdin -hide_banner -nostats -i "$1" -af astats=metadata=0:reset=0 -f null - 2>&1 \
    | grep 'RMS level dB' | tail -1 | awk '{print $NF}'
}

# Render a stem to $TMP, then normalise it to a target peak/RMS in dB.
norm_peak() { # src dst target_db
  local p g
  p="$(peak_db "$1")"
  if [ -z "$p" ] || [ "$p" = "-inf" ]; then g=0
  else g="$(awk -v t="$3" -v m="$p" 'BEGIN{printf "%.3f", t-m}')"; fi
  ffmpeg "${FF[@]}" -i "$1" -af "volume=${g}dB" "${ENC[@]}" "$2"
}
norm_rms() { # src dst target_db
  local r g
  r="$(rms_db "$1")"
  if [ -z "$r" ] || [ "$r" = "-inf" ]; then g=0
  else g="$(awk -v t="$3" -v m="$r" 'BEGIN{printf "%.3f", t-m}')"; fi
  ffmpeg "${FF[@]}" -i "$1" -af "volume=${g}dB" "${ENC[@]}" "$2"
}

render() { # filt_file out
  ffmpeg "${FF[@]}" -filter_complex_script "$1" "${ENC[@]}" "$2"
}

# ------------------------------------------------------------- teesri knocks --
# Woody knuckle: 180/95 Hz body + band-passed click + short room reflection.
make_knock() { # name pitch level
  local name="$1" pitch="$2" lvl="$3" f180 f95
  f180="$(awk -v p="$pitch" 'BEGIN{printf "%.3f", 180*p}')"
  f95="$(awk -v p="$pitch" 'BEGIN{printf "%.3f", 95*p}')"
  cat > "$TMP/$name.filt" <<EOF
aevalsrc='0.45*sin(2*PI*${f180}*t)*exp(-35*t)+0.62*sin(2*PI*${f95}*t)*exp(-35*t)':s=${SR}:d=0.25[body];
anoisesrc=c=white:r=${SR}:d=0.25:a=1.0,highpass=f=1500,lowpass=f=2500,volume=1.6,volume='exp(-120*t)':eval=frame[click];
[body][click]amix=inputs=2:normalize=0:dropout_transition=0,
aecho=0.6:0.4:18|37:0.25|0.15,
volume=4.6*${lvl},
atrim=0:0.25,
aformat=channel_layouts=stereo,
alimiter=limit=0.95:level=disabled
EOF
  render "$TMP/$name.filt" "$TMP/$name.wav"
}

case "$NAME" in
  knock_a) make_knock knock_a 0.92 0.95; cp "$TMP/knock_a.wav" "$OUT" ;;
  knock_b) make_knock knock_b 1.00 1.00; cp "$TMP/knock_b.wav" "$OUT" ;;
  knock_c) make_knock knock_c 1.08 0.88; cp "$TMP/knock_c.wav" "$OUT" ;;

  # ------------------------------------------------------------ drone ----
  # Dark bed: detuned low sines + brown noise under 300 Hz, slow tremolo.
  drone)
    D="${DUR:-20}"; check_dur "$D"
    cat > "$TMP/drone.filt" <<EOF
aevalsrc='0.40*sin(2*PI*41*t)+0.34*sin(2*PI*43.5*t)+0.22*sin(2*PI*82*t)':s=${SR}:d=${D}[tones];
anoisesrc=c=brown:r=${SR}:d=${D}:a=0.35,lowpass=f=300[air];
[tones][air]amix=inputs=2:normalize=0:dropout_transition=0,
tremolo=f=0.15:d=0.4,
afade=t=in:st=0:d=1.5,
aformat=channel_layouts=stereo,
alimiter=limit=0.9:level=disabled
EOF
    render "$TMP/drone.filt" "$OUT"
    ;;

  # -------------------------------------------------------- heartbeat ----
  # One lub-dub, ~0.7 s.
  heartbeat)
    cat > "$TMP/heartbeat.filt" <<EOF
aevalsrc='0.75*sin(2*PI*62*t)*exp(-20*t)+gte(t,0.26)*0.52*sin(2*PI*55*(t-0.26))*exp(-24*(t-0.26))':s=${SR}:d=0.7,
lowpass=f=220,
volume=1.4,
afade=t=out:st=0.55:d=0.15,
aformat=channel_layouts=stereo,
alimiter=limit=0.9:level=disabled
EOF
    render "$TMP/heartbeat.filt" "$OUT"
    ;;

  # ------------------------------------------------------------- hiss ----
  # Phone-recording tape hiss: pink noise > 2 kHz + 50 Hz mains hum.
  hiss)
    cat > "$TMP/hiss.filt" <<EOF
anoisesrc=c=pink:r=${SR}:d=10:a=0.30,highpass=f=2000,volume=0.55[tape];
aevalsrc='0.020*sin(2*PI*50*t)+0.007*sin(2*PI*150*t)':s=${SR}:d=10[hum];
[tape][hum]amix=inputs=2:normalize=0:dropout_transition=0,
volume=7.0,
aformat=channel_layouts=stereo,
alimiter=limit=0.6:level=disabled
EOF
    render "$TMP/hiss.filt" "$OUT"
    ;;

  # ---------------------------------------------------------- stinger ----
  # Reverse-swell riser into a deep boom at t = 2.0 s (2.5 s total).
  stinger)
    cat > "$TMP/stinger.filt" <<EOF
aevalsrc='lt(t,2)*0.32*pow(t/2,2)*sin(2*PI*(60*t+60*t*t))+lt(t,2)*0.26*pow(t/2,2.5)*(2*random(0)-1)':s=${SR}:d=2.5[riser];
aevalsrc='gte(t,2)*(0.85*sin(2*PI*45*(t-2))+0.58*sin(2*PI*38*(t-2)))*exp(-3*(t-2))+gte(t,2)*0.55*(2*random(0)-1)*exp(-9*(t-2))':s=${SR}:d=2.5,lowpass=f=500,aecho=0.7:0.5:90|180|300:0.45|0.3|0.18[boom];
[riser][boom]amix=inputs=2:normalize=0:dropout_transition=0,
atrim=0:2.5,
aformat=channel_layouts=stereo,
alimiter=limit=0.95:level=disabled
EOF
    render "$TMP/stinger.filt" "$OUT"
    ;;

  # --------------------------------------------------------- roomtone ----
  # Very quiet air: brown noise under 800 Hz, 10 s, loops cleanly.
  roomtone)
    cat > "$TMP/roomtone.filt" <<EOF
anoisesrc=c=brown:r=${SR}:d=10:a=0.20,
highpass=f=60,
lowpass=f=800,
volume=8.0,
aformat=channel_layouts=stereo,
alimiter=limit=0.9:level=disabled
EOF
    render "$TMP/roomtone.filt" "$OUT"
    ;;

  # ------------------------------------------------------- fluorescent ----
  # 120 Hz mains hum + harmonics + 2-4 kHz ballast buzz + faint 9 kHz whine.
  # 3.65 s by default; the 3.40-3.50 s flicker gap is baked in.
  fluorescent)
    D="${DUR:-3.65}"; check_dur "$D"
    cat > "$TMP/fluorescent.filt" <<EOF
aevalsrc='0.070*sin(2*PI*120*t)+0.040*sin(2*PI*240*t)+0.024*sin(2*PI*360*t)+0.014*sin(2*PI*480*t)+0.0006*sin(2*PI*9000*t)':s=${SR}:d=${D}[hum];
anoisesrc=c=white:r=${SR}:d=${D}:a=1.0:seed=101,highpass=f=2000,lowpass=f=4000,volume=0.06[buzz];
[hum][buzz]amix=inputs=2:normalize=0:dropout_transition=0,
volume='if(gte(t,3.40)*lt(t,3.50),0,1)':eval=frame,
afade=t=in:st=0:d=0.06,
aformat=channel_layouts=stereo
EOF
    render "$TMP/fluorescent.filt" "$TMP/fluorescent.raw.wav"
    norm_rms "$TMP/fluorescent.raw.wav" "$OUT" -25
    ;;

  # ------------------------------------------------------------ af_tick ----
  # 4 kHz click, 8 ms.
  af_tick)
    cat > "$TMP/tick.filt" <<EOF
aevalsrc='0.9*sin(2*PI*4000*t)*min(1,t/0.0006)*exp(-500*t)':s=${SR}:d=0.008,
aformat=channel_layouts=stereo
EOF
    render "$TMP/tick.filt" "$TMP/tick.raw.wav"
    norm_peak "$TMP/tick.raw.wav" "$OUT" -26
    ;;

  # -------------------------------------------------------- tape_clack ----
  # Power-on mechanical clack: broadband burst, high-passed, fast decay.
  tape_clack)
    cat > "$TMP/clack.filt" <<EOF
anoisesrc=c=white:r=${SR}:d=0.14:a=1.0:seed=404,highpass=f=800,
volume='exp(-70*t)':eval=frame,
aformat=channel_layouts=stereo
EOF
    render "$TMP/clack.filt" "$TMP/clack.raw.wav"
    norm_peak "$TMP/clack.raw.wav" "$OUT" -12
    ;;

  # --------------------------------------------------------- tape_stop ----
  # Motor winding down 90 -> 30 Hz over 0.15 s, final click at the end.
  tape_stop)
    cat > "$TMP/stop.filt" <<EOF
aevalsrc='0.7*sin(2*PI*(90*t-200*t*t))*min(1,(0.15-t)/0.15)':s=${SR}:d=0.17[motor];
anoisesrc=c=white:r=${SR}:d=0.17:a=1.0:seed=808,highpass=f=900,volume='gte(t,0.14)*exp(-120*(t-0.14))':eval=frame[click];
[motor][click]amix=inputs=2:normalize=0:dropout_transition=0,
aformat=channel_layouts=stereo
EOF
    render "$TMP/stop.filt" "$TMP/stop.raw.wav"
    norm_peak "$TMP/stop.raw.wav" "$OUT" -10
    ;;

  # --------------------------------------------------------- tape_tear ----
  # Short 2-6 kHz noise tear with fast fades.
  tape_tear)
    cat > "$TMP/tear.filt" <<EOF
anoisesrc=c=white:r=${SR}:d=0.08:a=1.0:seed=707,highpass=f=2000,lowpass=f=6000,
afade=t=in:st=0:d=0.004,afade=t=out:st=0.06:d=0.02,
aformat=channel_layouts=stereo
EOF
    render "$TMP/tear.filt" "$TMP/tear.raw.wav"
    norm_peak "$TMP/tear.raw.wav" "$OUT" -14
    ;;

  # ------------------------------------------------------ distant_knock ----
  # ff-demo knock: low-passed for distance with corridor reverb, peak -6 dB.
  distant_knock)
    cat > "$TMP/dknock.filt" <<EOF
aevalsrc='0.55*sin(2*PI*170*t)*exp(-30*t)+0.45*sin(2*PI*90*t)*exp(-30*t)':s=${SR}:d=0.5[body];
anoisesrc=c=white:r=${SR}:d=0.5:a=1.0:seed=606,highpass=f=1200,lowpass=f=2200,volume=0.9,volume='exp(-110*t)':eval=frame[click];
[body][click]amix=inputs=2:normalize=0:dropout_transition=0,
lowpass=f=2500,
aecho=0.8:0.7:45|95|160:0.35|0.25|0.15,
aformat=channel_layouts=stereo
EOF
    render "$TMP/dknock.filt" "$TMP/dknock.raw.wav"
    norm_peak "$TMP/dknock.raw.wav" "$OUT" -6
    ;;
esac

[ -s "$OUT" ] || { echo "sfx: $NAME produced no output" >&2; exit 1; }
echo "$OUT"
