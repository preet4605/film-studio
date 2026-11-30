// WebGL2 probe: launches the phone's headless Chrome through the chrome.sh
// wrapper (via playwright-core from the Lemo clone), draws a WebGL2 triangle in
// a constant colour, reads one pixel and prints WEBGL OK / WEBGL BROKEN.
// Expected to be BROKEN on this phone (SwiftShader draws nothing).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const LEMO_DIR = process.env.LEMO_DIR || path.join(process.env.HOME || '', 'lemo-opuscar');
const CHROME = process.env.PLAYWRIGHT_CHROME || path.join(SKILL_DIR, 'scripts', 'chrome.sh');

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require(path.join(LEMO_DIR, 'node_modules', 'playwright-core')));
} catch (e) {
  console.log(`WEBGL BROKEN (playwright-core not loadable from ${LEMO_DIR}: ${e.message})`);
  process.exit(0);
}

if (!fs.existsSync(CHROME)) {
  console.log(`WEBGL BROKEN (no chrome wrapper at ${CHROME})`);
  process.exit(0);
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  const px = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const gl = c.getContext('webgl2');
    if (!gl) return null;
    gl.viewport(0, 0, 64, 64);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, `#version 300 es
      in vec2 p;
      void main(){ gl_Position = vec4(p, 0.0, 1.0); }`);
    gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, `#version 300 es
      precision mediump float;
      out vec4 o;
      void main(){ o = vec4(0.2, 0.9, 0.4, 1.0); }`);
    gl.compileShader(fs);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new Uint8Array(4);
    gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return Array.from(out);
  });
  if (!px) {
    console.log('WEBGL BROKEN (no webgl2 context)');
  } else if (px[0] === 0 && px[1] === 0 && px[2] === 0 && px[3] === 0) {
    console.log(`WEBGL BROKEN (pixels ${px.join(',')})`);
  } else {
    console.log(`WEBGL OK (pixels ${px.join(',')})`);
  }
} catch (e) {
  console.log(`WEBGL BROKEN (launch failed: ${String(e.message || e).split('\n')[0]})`);
} finally {
  if (browser) await browser.close().catch(() => {});
}
