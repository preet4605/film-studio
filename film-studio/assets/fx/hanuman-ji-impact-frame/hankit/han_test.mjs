import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas';
import { hanumanImpact } from '/root/work/bore2/hanuman.mjs';
const out = createCanvas(1080*3/2, 1920/2); const o = out.getContext('2d');
[0.02, 0.15, 0.6].forEach((k, i) => { const c = createCanvas(1080, 1920), x = c.getContext('2d'); hanumanImpact(x, { t: 70 + k, k }); o.drawImage(c, i*540, 0, 540, 960); });
fs.writeFileSync('/tmp/han.png', out.toBuffer('image/png'));
