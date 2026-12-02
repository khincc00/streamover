// Render src/scene.html frame by frame into a silent MP4 (or stills for checking).
//
//   node scripts/render.cjs h                 -> build/video_h.mp4 (1920x1080, 30 fps)
//   node scripts/render.cjs v                 -> build/video_v.mp4 (1080x1920, 30 fps)
//   node scripts/render.cjs h --still 1,5,12  -> build/still_h_1.00.png ...
//   node scripts/render.cjs h --cues          -> script/cues.json (SFX moments for the mix)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const fmt = process.argv[2] === 'v' ? 'v' : 'h';
const args = process.argv.slice(3);
const timing = JSON.parse(fs.readFileSync(path.join(ROOT, 'script/timing.json'), 'utf8'));
const [W, H] = fmt === 'h' ? [1920, 1080] : [1080, 1920];
const FPS = timing.fps;
const FRAMES = Math.round(timing.total * FPS);

async function main() {
  fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((t) => { window.TIMING = t; }, timing);
  await page.goto('file://' + path.join(ROOT, 'src/scene.html') + '?fmt=' + fmt);
  await page.waitForFunction(() => window.sceneReady === true, null, { timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);

  if (args[0] === '--cues') {
    const cues = await page.evaluate(() => window.getCues());
    fs.writeFileSync(path.join(ROOT, 'script/cues.json'), JSON.stringify(cues, null, 1) + '\n');
    console.log(`cues: ${cues.length}`);
  } else if (args[0] === '--still') {
    for (const t of args[1].split(',').map(Number)) {
      await page.evaluate((x) => window.render(x), t);
      const out = path.join(ROOT, `build/still_${fmt}_${t.toFixed(2)}.png`);
      await page.screenshot({ path: out });
      console.log(out);
    }
  } else {
    const out = path.join(ROOT, `build/video_${fmt}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const started = Date.now();
    for (let i = 0; i < FRAMES; i++) {
      await page.evaluate((x) => window.render(x), i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(`${fmt}: frame ${i}/${FRAMES} (${((Date.now() - started) / 1000).toFixed(0)}s)`);
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error('ffmpeg exit ' + c)))));
    console.log('done', out);
  }
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
