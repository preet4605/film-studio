"""master.py in.wav out.wav [target_lufs=-14] : gentle comp + two-pass linear loudnorm to the target LUFS / -1.5 dBTP; prints measured result."""
import sys, json, subprocess, re
src, dst = sys.argv[1], sys.argv[2]
TGT = float(sys.argv[3]) if len(sys.argv) > 3 else -14.0
TP = float(sys.argv[4]) if len(sys.argv) > 4 else -1.5  # lower it when AAC encoding overshoots
pre = "acompressor=threshold=-22dB:ratio=2.5:attack=5:release=200:makeup=3,alimiter=limit=0.7:attack=2:release=60:level=false"
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', pre + f",loudnorm=I={TGT}:TP={TP}:LRA=11:print_format=json", '-f', 'null', '-'], capture_output=True, text=True)
m = json.loads(re.findall(r'\{[^{}]*\}', r.stderr)[-1])
ln = (f"loudnorm=I={TGT}:TP={TP}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
# Dec 16: linear loudnorm never limits, so the TP argument did nothing (Jinn: -1.5, -2.0, -2.6 all gave -1.9 here and -0.9 dBTP
# after AAC). End with a true-peak limiter: 4x oversampled so inter-sample peaks are caught, ceiling at TP
tpl = f",aresample=192000,alimiter=limit={10 ** (TP / 20):.4f}:attack=1:release=50:level=false,aresample=48000"
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-af', pre + ',' + ln + tpl, '-ar', '48000', '-c:a', 'pcm_s16le', dst], check=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', dst, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
summ = r.stderr[r.stderr.rfind('Summary'):]
I = re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1); P = re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1)
print(json.dumps({'integrated_lufs': float(I), 'true_peak_dbfs': float(P)}))
