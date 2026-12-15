import type { CSSProperties, ReactNode } from "react";
import type { ChapterStepProps } from "../../registry/types";
import "./Coldopen.css";

/* ───────────────────────── 文字揭示 ───────────────────────── */

/**
 * 从左到右的遮罩揭示，用 CSS keyframes 实现（挂载即播放）。
 * 共享组件 MaskReveal 基于 transition，首次挂载时不会触发，所以章节内单独实现。
 * @param props.delay 延迟毫秒数
 * @param props.children 被揭示的内容
 * @returns 带揭示动画的行内块
 */
function Wipe({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  return (
    <span className="co-wipe" style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </span>
  );
}

/* ───────────────────────── 一万个点的点阵 ───────────────────────── */

const COLS = 125;
const ROWS = 80; // 125 × 80 = 10000
const CELL = 7.2;
const FIELD_W = COLS * CELL; // 900
const FIELD_H = ROWS * CELL; // 576

/**
 * 生成确定性的伪随机数序列（mulberry32），保证每次渲染的"出局一半"位置一致。
 * @param seed 随机种子
 * @returns 每次调用返回 [0, 1) 之间的下一个伪随机数
 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 把一万个格点随机分成两组各 5000 个，并编码成两条 SVG path（每个点是一段零长度圆头线段）。
 * 用 path 而不是一万个 circle，渲染开销小。
 * @returns stay 为留下的一半，out 为出局的一半
 */
function buildDotPaths(): { stay: string; out: string } {
  const rand = mulberry32(20261215);
  const idx = Array.from({ length: COLS * ROWS }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j]!, idx[i]!];
  }
  const half = idx.length / 2;
  let stay = "";
  let out = "";
  idx.forEach((cellIndex, order) => {
    const x = (cellIndex % COLS) * CELL + CELL / 2;
    const y = Math.floor(cellIndex / COLS) * CELL + CELL / 2;
    const seg = `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    if (order < half) stay += seg;
    else out += seg;
  });
  return { stay, out };
}

/** 模块加载时生成一次，所有 step 共用同一套随机分组 */
const DOT_PATHS = buildDotPaths();

type FieldMode = "fill" | "gray" | "ink";

/**
 * 一万个基金经理的点阵。
 * @param props.mode fill=逐行铺满；gray=全部褪成同一种灰；ink=墨色静止
 * @returns 点阵 SVG
 */
function DotField({ mode }: { mode: FieldMode }) {
  const { stay, out } = DOT_PATHS;
  return (
    <div className={`co-field co-field--${mode}`}>
      <svg
        viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
        width={FIELD_W}
        height={FIELD_H}
        role="img"
        aria-label="一万个点，每个点代表一个虚构的基金经理"
      >
        <path className="co-dots co-dots--stay" d={stay} />
        <path className="co-dots co-dots--out" d={out} />
      </svg>
    </div>
  );
}

/* ───────────────────────── 示意业绩曲线 ───────────────────────── */

/** 五年业绩示意点（无刻度、无真实数据，只表达"每年都在涨"） */
const CURVE_PTS: Array<[number, number]> = [
  [60, 470],
  [230, 392],
  [400, 330],
  [570, 268],
  [740, 170],
  [910, 92],
];

/**
 * 连续五年向上的示意业绩曲线，曲线逐段画出，每年末亮起一个盈利标记。
 * @returns 曲线 SVG
 */
function FiveYearCurve() {
  const d = CURVE_PTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  return (
    <svg
      className="co-curve"
      viewBox="0 0 980 560"
      width={980}
      height={560}
      role="img"
      aria-label="示意：一条连续五年向上的业绩曲线"
    >
      <line className="co-curve-base" x1={40} y1={500} x2={960} y2={500} />
      <path className="co-curve-line" d={d} pathLength={1} />
      {CURVE_PTS.slice(1).map(([x, y], i) => (
        <g key={x} className="co-curve-pt" style={{ animationDelay: `${600 + i * 520}ms` }}>
          <circle cx={x} cy={y} r={11} />
          <text x={x} y={y - 30} textAnchor="middle" className="co-curve-plus">
            +
          </text>
          <text x={x} y={548} textAnchor="middle" className="co-curve-year">
            第{i + 1}年
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ───────────────────────── 硬币 ───────────────────────── */

/**
 * 一枚硬币，正面"正"、反面"反"。
 * @param props.flip 是否播放抛起翻转动画
 * @param props.size 直径（px）
 * @returns 硬币元素
 */
function Coin({ flip, size }: { flip: boolean; size: number }) {
  return (
    <div className={`co-coin${flip ? " is-tossed" : ""}`} style={{ width: size, height: size }}>
      <div className={`co-coin-inner${flip ? " is-flip" : ""}`}>
        <div className="co-coin-face co-coin-face--front">正</div>
        <div className="co-coin-face co-coin-face--back">反</div>
      </div>
    </div>
  );
}

/* ───────────────────────── 章节 ───────────────────────── */

/**
 * 第 1 章 coldopen：五年稳赚，你敢投吗。
 * 5 步：示意曲线提问 → 书与一万个点 → 全员零本事 + 抛硬币 → 赚赔规则与出局 → 索罗斯的话。
 * @param props.step 当前章节内 step（0..4）
 * @returns 当前 step 的整屏画面
 */
export default function Coldopen({ step }: ChapterStepProps) {
  /* step 0 — 连续五年都赚钱，你敢把钱交给他吗？ */
  if (step === 0) {
    return (
      <div key={step} className="co-scene scene-pad">
        <div className="co-s0">
          <div className="co-s0-text">
            <div className="co-lede">一个基金经理</div>
            <div className="co-s0-hero">
              <span className="serif-cn co-s0-pre">连续</span>
              <span className="hero-num co-s0-num">5</span>
              <span className="serif-cn co-s0-pre">年</span>
            </div>
            <div className="serif-cn co-s0-sub">
              <Wipe delay={900}>
                都在赚钱
              </Wipe>
            </div>
            <div className="co-s0-ask">
              <Wipe delay={3600}>
                <span className="serif-cn">你敢把钱交给他吗？</span>
              </Wipe>
              <hr className="rule-accent co-s0-ask-rule" />
            </div>
          </div>
          <div className="co-s0-chart">
            <FiveYearCurve />
            <div className="co-note">示意曲线 · 无真实数据</div>
          </div>
        </div>
      </div>
    );
  }

  /* step 1 — 出处 + 一万个虚构经理人铺满 */
  if (step === 1) {
    return (
      <div key={step} className="co-scene scene-pad">
        <div className="co-split">
          <div className="co-split-text">
            <div className="co-lede">实验出自</div>
            <h1 className="serif-cn co-book">
              <Wipe>随机漫步的傻瓜</Wipe>
            </h1>
            <div className="co-author">
              <Wipe delay={500}>
                纳西姆 · 尼古拉斯 · 塔勒布
              </Wipe>
            </div>
            <div className="co-chapter">第九章 · 买卖证券比煎蛋容易</div>
            <hr className="rule co-split-rule" />
            <div className="co-count">
              <span className="hero-num co-count-num">10,000</span>
              <span className="serif-cn co-count-unit">个虚构的基金经理</span>
              <span className="co-count-how">用蒙特卡罗发生器模拟</span>
            </div>
          </div>
          <DotField mode="fill" />
        </div>
      </div>
    );
  }

  /* step 2 — 全员零本事，每年就是抛一次硬币 */
  if (step === 2) {
    return (
      <div key={step} className="co-scene scene-pad">
        <div className="co-split">
          <div className="co-split-text">
            <div className="co-lede">这一万个人</div>
            <div className="co-zero">
              <span className="serif-cn co-zero-label">本事</span>
              <span className="serif-cn co-zero-eq">=</span>
              <span className="hero-num co-zero-num">0</span>
            </div>
            <hr className="rule co-split-rule" />
            <div className="serif-cn co-yearly">
              <Wipe delay={3200}>
                每年年底，抛一次硬币
              </Wipe>
            </div>
          </div>
          <div className="co-field-wrap">
            <DotField mode="gray" />
            <div className="co-coin-slot">
              <Coin flip size={240} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* step 3 — 正面赚一万、反面赔一万；亏一年就出局 */
  if (step === 3) {
    return (
      <div key={step} className="co-scene scene-pad">
        <div className="co-s3">
          <div className="co-s3-faces">
            <div className="co-s3-face co-s3-face--win">
              <Coin flip={false} size={220} />
              <div className="co-s3-label">正面 · 50%</div>
              <div className="hero-num co-s3-money co-s3-money--win">+ $10,000</div>
            </div>
            <div className="co-s3-or serif-cn">或</div>
            <div className="co-s3-face co-s3-face--lose">
              <div className="co-s3-back">
                <Coin flip={false} size={220} />
              </div>
              <div className="co-s3-label">反面 · 50%</div>
              <div className="hero-num co-s3-money co-s3-money--lose">− $10,000</div>
            </div>
          </div>
          <div className="co-s3-rule">
            <div className="co-s3-rule-title serif-cn">规则：只要亏一年</div>
            <div className="co-years">
              {[1, 2, 3, 4, 5].map((y) => (
                <div key={y} className={`co-year${y === 1 ? " is-loss" : " is-void"}`}>
                  <span className="co-year-n">第{y}年</span>
                  <span className="co-year-v">{y === 1 ? "亏" : ""}</span>
                </div>
              ))}
            </div>
            <div className="co-out">
              <div className="co-stamp serif-cn">出局</div>
              <div className="co-out-note">祝他余生好运</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* step 4 — "明年你们有一半的人会出局。" */
  return (
    <div key={step} className="co-scene scene-pad">
      <div className="co-split">
        <div className="co-split-text co-quote-col">
          <div className="co-qmark serif-it">“</div>
          <blockquote className="serif-cn co-quote">
            <Wipe>明年你们</Wipe>
            <br />
            <Wipe delay={500}>
              有<span className="co-quote-em">一半</span>的人
            </Wipe>
            <br />
            <Wipe delay={1000}>
              会出局。
            </Wipe>
          </blockquote>
          <div className="co-quote-by">—— 据说是索罗斯开会时对手下经理人说的</div>
          <div className="co-quote-note">原书注：带着东欧口音</div>
        </div>
        <div className="co-field-wrap">
          <DotField mode="ink" />
          <div className="co-field-cap">这一万个人，谁会留下？</div>
        </div>
      </div>
    </div>
  );
}
