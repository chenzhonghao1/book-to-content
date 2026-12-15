// 无头浏览器录屏：打开 ?auto=1 页面，按 Space 开始自动播放，记录每一步实际出现的时刻。
// 不依赖任何章节的 DOM 结构：web-video-presentation 的 useStepper 会把当前游标写进
// localStorage（键名以 presentation-cursor- 开头），这里轮询它的变化来打点。
//
// 结束判定：统计音频 ended 事件，播完的段数等于 audio-segments.json 的段数后，再等 tailMs 收尾。
//
// 用法：node record.mjs <chrome可执行文件> <页面URL> <输出目录> <audio-segments.json> [tailMs]
// 产出：<输出目录>/*.webm（无声画面）和 <输出目录>/meta.json（gateGone 与每步时刻，单位秒，键为“章节序号:步骤序号”，均从 0 开始）
// 浏览器：在本目录 npm install 后运行 npx playwright-core install chromium-headless-shell
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";

const [exe, url, outDir, segPath, tailMsArg] = process.argv.slice(2);
if (!exe || !url || !outDir || !segPath) {
  console.error("用法：node record.mjs <chrome> <url> <outDir> <audio-segments.json> [tailMs]");
  process.exit(2);
}
const total = JSON.parse(readFileSync(segPath, "utf-8")).length;
const tailMs = Number(tailMsArg ?? 1500);
const MAX_MS = 60 * 60 * 1000; // 单次录制上限 1 小时，防止页面卡死时无限等待

mkdirSync(outDir, { recursive: true });

/**
 * 启动浏览器并录制整段自动播放。
 * @returns {Promise<void>} 录制结束后写出 meta.json
 * @throws 页面打不开或浏览器启动失败时抛出
 */
async function main() {
  const browser = await chromium.launch({
    executablePath: exe,
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: outDir, size: { width: 1920, height: 1080 } },
  });
  // 每次从第一章第一步开始
  await ctx.addInitScript(() => {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith("presentation-cursor-")) localStorage.removeItem(k);
    } catch {}
  });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = {};
  let gateGone = null;
  let ended = 0;

  await page.exposeFunction("__mark", (key) => {
    if (!(key in marks)) marks[key] = (Date.now() - t0) / 1000;
  });
  await page.exposeFunction("__ended", () => {
    ended += 1;
  });
  await page.exposeFunction("__gateGone", () => {
    if (gateGone === null) gateGone = (Date.now() - t0) / 1000;
  });
  await page.addInitScript(() => {
    // 播放器用 new Audio() 创建不挂在 DOM 上的元素，ended 事件冒泡不到 document，所以在 play() 上挂监听
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      if (!this.__bcHooked) {
        this.__bcHooked = true;
        this.addEventListener("ended", () => window.__ended());
      }
      return origPlay.apply(this, a);
    };
    let started = false;
    const tick = () => {
      const gate = document.querySelector(".auto-gate");
      if (gate) started = true;
      if (started && !gate) {
        window.__gateGone();
        try {
          const k = Object.keys(localStorage).find((x) => x.startsWith("presentation-cursor-"));
          const c = k ? JSON.parse(localStorage.getItem(k)) : { chapter: 0, step: 0 };
          window.__mark(`${c.chapter}:${c.step}`);
        } catch {}
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  await page.goto(url);
  await page.waitForSelector(".auto-gate", { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.keyboard.press("Space");

  while (ended < total && Date.now() - t0 < MAX_MS) await page.waitForTimeout(250);
  if (ended < total) console.error(`⚠ 超时：只播完 ${ended}/${total} 段`);
  await page.waitForTimeout(tailMs);
  await ctx.close();
  await browser.close();
  writeFileSync(`${outDir}/meta.json`, JSON.stringify({ gateGone, marks }, null, 2));
  console.log(JSON.stringify({ gateGone, steps: Object.keys(marks).length, ended, total }));
}

main().catch((err) => {
  console.error("录制失败：", err.message);
  process.exit(1);
});
