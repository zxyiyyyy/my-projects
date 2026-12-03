"use strict";

/* ============================================================
 * 数学能力提升 —— 四则运算模块
 * 出题规则沿用 math_quiz/generator.py：
 *   0~100 的整数、每一步中间值合法、除法必须整除、可选小括号
 * 在原有「直接计算」题型之上，新增：
 *   填空求缺数 / 比较大小 / 生活应用题
 * ============================================================ */

const OPS_DISPLAY = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const PRECEDENCE = { "+": 1, "-": 1, "*": 2, "/": 2 };

// 答案范围约束：最终结果与每一步中间结果都限定在 0~100 的整数
const ANSWER_MIN = 0;
const ANSWER_MAX = 100;

// 数字上限按运算种类分档，难度再决定取哪几档
const DIFFS = {
  easy: { muldiv: [9], addsub: [9], div: [9], cap: 9, label: "简单" },
  medium: { muldiv: [9, 12, 20], addsub: [12, 20], div: [12, 20], cap: 20, label: "中等" },
  hard: { muldiv: [20, 50], addsub: [50, 80], div: [50, 100], cap: 50, label: "挑战" },
};
const TWO_TERM_RATE = 0.25;

function inRange(value) {
  return value >= ANSWER_MIN && value <= ANSWER_MAX && Number.isInteger(value);
}

function apply(left, op, right) {
  let result;
  if (op === "+") result = left + right;
  else if (op === "-") result = left - right;
  else if (op === "*") result = left * right;
  else if (op === "/") {
    if (right < 2 || left === right || left % right !== 0) return null;
    result = Math.floor(left / right);
  } else return null;
  if (!inRange(result)) return null;
  return result;
}

// 括号内必须是正整数：不能负数、小数、分数
function applyInner(left, op, right) {
  const result = apply(left, op, right);
  if (result === null || result < 1) return null;
  return result;
}

// 先乘除后加减：把序列里的 * / 先合并，再合并 + -
function evaluatePlain(nums, ops) {
  const values = [nums[0]];
  const addOps = [];
  for (let i = 0; i < ops.length; i++) {
    if (ops[i] === "*" || ops[i] === "/") {
      const merged = apply(values.pop(), ops[i], nums[i + 1]);
      if (merged === null) return null;
      values.push(merged);
    } else {
      values.push(nums[i + 1]);
      addOps.push(ops[i]);
    }
  }
  let total = values[0];
  for (let i = 0; i < addOps.length; i++) {
    const merged = apply(total, addOps[i], values[i + 1]);
    if (merged === null) return null;
    total = merged;
  }
  return total;
}

// bracket: "none" | "left"（前两个数先算）| "right"（最后两个数先算）
function evaluate(nums, ops, bracket = "none") {
  let workNums = nums.slice();
  let workOps = ops.slice();
  if (bracket === "left") {
    const inner = applyInner(workNums[0], workOps[0], workNums[1]);
    if (inner === null) return null;
    workNums = [inner, ...workNums.slice(2)];
    workOps = workOps.slice(1);
  } else if (bracket === "right") {
    const last = workNums.length - 2;
    const inner = applyInner(workNums[last], workOps[last], workNums[last + 1]);
    if (inner === null) return null;
    workNums = [...workNums.slice(0, last), inner];
    workOps = workOps.slice(0, last);
  }
  return evaluatePlain(workNums, workOps);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickMaxNumber(ops, diff) {
  const d = DIFFS[diff] || DIFFS.medium;
  const caps = ops.every((op) => op === "/") ? d.div : ops.some((op) => op === "*" || op === "/") ? d.muldiv : d.addsub;
  return pick(caps);
}

/* ---------- 表达式生成与渲染 ---------- */

// 按运算符逐个「喂」数字：让 × 的积、÷ 的整除、− 的非负都尽量一次成立，
// 否则纯拒绝采样会严重偏向加减（选了乘除却几乎不出乘除）
function buildNums(ops, diff) {
  const maxFor = (op) => pickMaxNumber([op], diff);
  const nums = [];

  // 第一个运算符：两个操作数一起挑，避免出现 7÷7 这类平凡题
  const first = ops[0];
  const cap = maxFor(first);
  if (first === "+") {
    const a = randomInt(1, Math.min(cap, 60));
    const room = ANSWER_MAX - a;
    if (room < 1) return null;
    nums.push(a, randomInt(1, Math.min(cap, room)));
  } else if (first === "-") {
    const a = randomInt(2, Math.min(cap, 80));
    nums.push(a, randomInt(1, a));
  } else if (first === "*") {
    const a = randomInt(2, Math.min(cap, 30));
    const room = Math.floor(ANSWER_MAX / a);
    if (room < 2) return null;
    nums.push(a, randomInt(2, Math.min(cap, room)));
  } else {
    const divisor = randomInt(2, Math.min(cap, 12));
    const room = Math.floor(ANSWER_MAX / divisor);
    if (room < 2) return null;
    nums.push(divisor * randomInt(2, Math.min(cap, room)), divisor);
  }

  // 第三个数：按当前累计值挑，保证这一步运算合法
  for (let i = 1; i < ops.length; i++) {
    const op = ops[i];
    const maxNum = maxFor(op);
    const current = evaluate(nums, ops.slice(0, i));
    if (current === null) return null;
    if (op === "+") {
      const room = ANSWER_MAX - current;
      if (room < 1) return null;
      nums.push(randomInt(1, Math.min(maxNum, room)));
    } else if (op === "-") {
      if (current < 1) return null;
      nums.push(randomInt(1, Math.min(maxNum, current)));
    } else if (op === "*") {
      const room = Math.floor(ANSWER_MAX / Math.max(current, 1));
      if (room < 2) return null;
      nums.push(randomInt(2, Math.min(maxNum, room)));
    } else {
      const divisors = [];
      for (let d = 2; d <= Math.min(maxNum, current - 1); d++) {
        if (current % d === 0) divisors.push(d);
      }
      if (!divisors.length) return null;
      nums.push(pick(divisors));
    }
  }
  return nums;
}

function generateExpression(operators, opts) {
  const { withBracket = false, diff = "medium" } = opts || {};
  if (!operators.length) throw new Error("至少选择一种运算");
  for (let attempt = 0; attempt < 5000; attempt++) {
    const termCount = Math.random() < TWO_TERM_RATE ? 2 : 3;
    const ops = Array.from({ length: termCount - 1 }, () => pick(operators));
    const nums = buildNums(ops, diff);
    if (!nums) continue;
    const bracket = withBracket && termCount > 2 ? (Math.random() < 0.5 ? "left" : "right") : "none";
    const answer = evaluate(nums, ops, bracket);
    if (answer !== null) return { nums, ops, bracket, answer };
  }
  throw new Error("无法生成符合规则的题目，请换一组运算或调整选项再试");
}

// tokens 里可以是数字，也可以是 "□"
function fmtTokens(tokens, ops) {
  let text = String(tokens[0]);
  for (let i = 0; i < ops.length; i++) text += ` ${OPS_DISPLAY[ops[i]]} ${tokens[i + 1]}`;
  return text;
}

function formatProblem(problem) {
  return formatTokens(problem.nums, problem.ops, problem.bracket);
}

function formatTokens(tokens, ops, bracket) {
  if (bracket === "left") {
    const inner = fmtTokens(tokens.slice(0, 2), ops.slice(0, 1));
    let rest = "";
    for (let i = 1; i < ops.length; i++) rest += ` ${OPS_DISPLAY[ops[i]]} ${tokens[i + 1]}`;
    return `(${inner})${rest}`;
  }
  if (bracket === "right") {
    const open = tokens.length - 2;
    const head = fmtTokens(tokens.slice(0, open), ops.slice(0, open - 1));
    const inner = fmtTokens(tokens.slice(open), ops.slice(open));
    return `${head} ${OPS_DISPLAY[ops[open - 1]]} (${inner})`;
  }
  return fmtTokens(tokens, ops);
}

/* ---------- 四种题型 ---------- */

// 1) 直接计算
function makeCalc(operators, opts) {
  const p = generateExpression(operators, opts);
  return {
    kind: "calc",
    prompt: `${formatProblem(p)} = ?`,
    answer: String(p.answer),
    review: `${formatProblem(p)} = ${p.answer}`,
  };
}

// 2) 填空求缺数：把一个数换成 □，让结果保持已知
function makeBlank(operators, opts) {
  const p = generateExpression(operators, opts);
  const hide = randomInt(0, p.nums.length - 1);
  const tokens = p.nums.map((n, i) => (i === hide ? "□" : n));
  const shown = formatTokens(tokens, p.ops, p.bracket);
  return {
    kind: "blank",
    prompt: `${shown} = ${p.answer}`,
    answer: String(p.nums[hide]),
    review: `□ = ${p.nums[hide]}（${formatProblem(p)} = ${p.answer}）`,
  };
}

// 3) 比较大小：左右各算一个式子，比较结果
function makeCompare(operators, opts) {
  for (let i = 0; i < 40; i++) {
    const left = generateExpression(operators, opts);
    const right = generateExpression(operators, opts);
    const sign = left.answer > right.answer ? ">" : left.answer < right.answer ? "<" : "=";
    // 让「=」少出现一些，避免答案过于单一
    if (sign === "=" && Math.random() < 0.7) continue;
    return {
      kind: "compare",
      prompt: `${formatProblem(left)}   ○   ${formatProblem(right)}`,
      answer: sign,
      review: `${formatProblem(left)} ${sign} ${formatProblem(right)}`,
    };
  }
  const left = generateExpression(operators, opts);
  const right = generateExpression(operators, opts);
  const sign = left.answer > right.answer ? ">" : left.answer < right.answer ? "<" : "=";
  return {
    kind: "compare",
    prompt: `${formatProblem(left)}   ○   ${formatProblem(right)}`,
    answer: sign,
    review: `${formatProblem(left)} ${sign} ${formatProblem(right)}`,
  };
}

// 4) 生活应用题：购物 / 平均分 / 书架 / 绳子
const WORD_KINDS = ["shop", "group", "shelf", "rope"];

function buildWord(kind, cap) {
  if (kind === "shop") {
    const n = randomInt(2, 6);
    const price = randomInt(2, Math.max(3, Math.floor(cap / 3)));
    const extra = randomInt(1, 15);
    const total = n * price + extra;
    if (total > ANSWER_MAX) return null;
    return {
      text: `妈妈买了 ${n} 支笔，每支 ${price} 元，又买了一个 ${extra} 元的笔记本，一共花了多少元？`,
      answer: total,
      unit: "元",
    };
  }
  if (kind === "group") {
    const groups = randomInt(2, 8);
    const per = randomInt(2, Math.min(9, Math.floor(cap / 2)));
    const total = groups * per;
    if (total > ANSWER_MAX) return null;
    return {
      text: `班里有 ${total} 名同学，平均分成 ${groups} 组，每组有多少人？`,
      answer: per,
      unit: "人",
    };
  }
  if (kind === "shelf") {
    const start = randomInt(20, 60);
    const borrow = randomInt(3, start - 1);
    const back = randomInt(1, 20);
    const left = start - borrow + back;
    if (left < 0 || left > ANSWER_MAX) return null;
    return {
      text: `书架上有 ${start} 本书，借走 ${borrow} 本，又还回 ${back} 本，现在书架上有多少本书？`,
      answer: left,
      unit: "本",
    };
  }
  const length = randomInt(20, 80);
  const cut1 = randomInt(3, 20);
  const cut2 = randomInt(2, Math.max(3, length - cut1 - 1));
  const rest = length - cut1 - cut2;
  if (rest < 0 || rest > ANSWER_MAX) return null;
  return {
    text: `一根绳子长 ${length} 米，第一次剪去 ${cut1} 米，第二次剪去 ${cut2} 米，还剩多少米？`,
    answer: rest,
    unit: "米",
  };
}

function makeWord(operators, opts) {
  const cap = (DIFFS[opts && opts.diff] || DIFFS.medium).cap;
  for (let i = 0; i < 300; i++) {
    const built = buildWord(pick(WORD_KINDS), cap);
    if (built) {
      return {
        kind: "word",
        prompt: built.text,
        answer: String(built.answer),
        review: `${built.text} → ${built.answer} ${built.unit}`,
      };
    }
  }
  return makeCalc(operators, opts);
}

const MAKERS = { calc: makeCalc, blank: makeBlank, compare: makeCompare, word: makeWord };

// 同一份练习里尽量不出现重复题目
function generateQuiz(operators, count, opts) {
  const kinds = (opts && opts.kinds && opts.kinds.length ? opts.kinds : ["calc"]).filter((k) => MAKERS[k]);
  const problems = [];
  const seen = new Set();
  let tries = 0;
  while (problems.length < count && tries < count * 30) {
    tries += 1;
    const kind = pick(kinds);
    const problem = MAKERS[kind](operators, opts);
    if (seen.has(problem.prompt)) continue;
    seen.add(problem.prompt);
    problems.push(problem);
  }
  while (problems.length < count) {
    problems.push(MAKERS[pick(kinds)](operators, opts));
  }
  return problems;
}

/* ---------- 界面交互 ---------- */

const setupView = document.getElementById("setup-view");
const quizView = document.getElementById("quiz-view");
const resultView = document.getElementById("result-view");
const setupError = document.getElementById("setup-error");
const questionCountInput = document.getElementById("question-count");
const startBtn = document.getElementById("start-btn");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const problemText = document.getElementById("problem-text");
const answerRow = document.getElementById("answer-row");
const answerInput = document.getElementById("answer-input");
const choiceRow = document.getElementById("choice-row");
const feedbackEl = document.getElementById("feedback");
const submitBtn = document.getElementById("submit-btn");
const statCorrect = document.getElementById("stat-correct");
const statTotal = document.getElementById("stat-total");
const statRate = document.getElementById("stat-rate");
const reviewList = document.getElementById("review-list");
const retryBtn = document.getElementById("retry-btn");
const homeBtn = document.getElementById("home-btn");
const bracketToggle = document.getElementById("bracket-toggle");

let session = { problems: [], index: 0, results: [] };
let difficulty = "medium";

function show(view) {
  setupView.hidden = view !== "setup";
  quizView.hidden = view !== "quiz";
  resultView.hidden = view !== "result";
}

function getSelectedOperators() {
  return [...document.querySelectorAll('input[name="op"]:checked')].map((el) => el.value);
}

function getSelectedKinds() {
  return [...document.querySelectorAll('input[name="kind"]:checked')].map((el) => el.value);
}

function clampCount(raw) {
  const n = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(n) || n < 1) return 10;
  return Math.min(n, 100);
}

function startQuiz() {
  setupError.hidden = true;
  const operators = getSelectedOperators();
  if (!operators.length) {
    setupError.textContent = "请至少选择一种运算。";
    setupError.hidden = false;
    return;
  }
  const kinds = getSelectedKinds();
  if (!kinds.length) {
    setupError.textContent = "请至少选择一种题型。";
    setupError.hidden = false;
    return;
  }

  const count = clampCount(questionCountInput.value);
  questionCountInput.value = String(count);

  try {
    const opts = {
      withBracket: bracketToggle ? bracketToggle.checked : false,
      diff: difficulty,
      kinds,
    };
    session = { problems: generateQuiz(operators, count, opts), index: 0, results: [] };
  } catch (err) {
    setupError.textContent = err instanceof Error ? err.message : "出题失败";
    setupError.hidden = false;
    return;
  }

  show("quiz");
  renderQuestion();
}

function renderQuestion() {
  const { problems, index } = session;
  const total = problems.length;
  const problem = problems[index];

  progressText.textContent = `第 ${index + 1} / ${total} 题 · ${difficultyLabel(problem)}`;
  progressFill.style.width = `${((index + 1) / total) * 100}%`;
  problemText.textContent = problem.prompt;
  problemText.classList.toggle("long", problem.kind === "word");

  feedbackEl.hidden = true;

  if (problem.kind === "compare") {
    answerRow.hidden = true;
    choiceRow.hidden = false;
  } else {
    choiceRow.hidden = true;
    answerRow.hidden = false;
    answerInput.value = "";
    answerInput.focus();
  }
  submitBtn.textContent = index === total - 1 ? "提交并查看结果" : "提交";
}

function difficultyLabel(problem) {
  const names = { calc: "计算", blank: "填空", compare: "比大小", word: "应用题" };
  return names[problem.kind] || "计算";
}

function recordAnswer(rawGuess) {
  const problem = session.problems[session.index];
  const correct = String(rawGuess).trim() === problem.answer;
  session.results.push({ correct, userAnswer: String(rawGuess).trim() });

  if (session.index >= session.problems.length - 1) {
    showResults();
    return;
  }
  session.index += 1;
  renderQuestion();
}

function submitAnswer() {
  const problem = session.problems[session.index];
  if (problem.kind === "compare") return;
  const raw = answerInput.value.trim();
  if (raw === "") {
    feedbackEl.textContent = "请输入整数答案。";
    feedbackEl.className = "feedback error";
    feedbackEl.hidden = false;
    return;
  }
  if (!/^-?\d+$/.test(raw)) {
    feedbackEl.textContent = "请输入整数答案。";
    feedbackEl.className = "feedback error";
    feedbackEl.hidden = false;
    return;
  }
  recordAnswer(raw);
}

function showResults() {
  const total = session.problems.length;
  const correctCount = session.results.filter((r) => r.correct).length;
  const rate = total === 0 ? 0 : Math.round((correctCount / total) * 1000) / 10;

  statCorrect.textContent = String(correctCount);
  statTotal.textContent = String(total);
  statRate.textContent = `${rate}%`;

  reviewList.replaceChildren();
  const head = document.createElement("li");
  head.className = "rv-head";
  ["", "题目", "你的答案", "正确答案"].forEach((text) => {
    const cell = document.createElement("span");
    cell.textContent = text;
    head.appendChild(cell);
  });
  reviewList.appendChild(head);

  session.problems.forEach((problem, i) => {
    const result = session.results[i];
    const li = document.createElement("li");
    li.className = result.correct ? "ok" : "bad";
    const mark = document.createElement("span");
    mark.className = "rv-mark";
    mark.textContent = result.correct ? "✓" : "✗";

    const expr = document.createElement("span");
    expr.className = "rv-expr";
    expr.textContent = problem.review;

    const yours = document.createElement("span");
    yours.className = "rv-num rv-yours";
    yours.textContent = String(result.userAnswer);

    const right = document.createElement("span");
    right.className = "rv-num rv-right";
    right.textContent = String(problem.answer);

    li.append(mark, expr, yours, right);
    reviewList.appendChild(li);
  });

  show("result");
}

startBtn.addEventListener("click", startQuiz);

document.querySelectorAll(".count-presets .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    questionCountInput.value = chip.dataset.count;
    document.querySelectorAll(".count-presets .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
  });
});

document.querySelectorAll(".diff-row .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    difficulty = chip.dataset.diff;
    document.querySelectorAll(".diff-row .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
  });
});

questionCountInput.addEventListener("input", () => {
  document.querySelectorAll(".count-presets .chip").forEach((c) =>
    c.classList.toggle("active", c.dataset.count === questionCountInput.value.trim())
  );
});

submitBtn.addEventListener("click", submitAnswer);
answerInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitAnswer();
});

document.querySelectorAll(".choice-row .choice-btn").forEach((btn) => {
  btn.addEventListener("click", () => recordAnswer(btn.dataset.value));
});

retryBtn.addEventListener("click", () => show("setup"));
if (homeBtn) homeBtn.addEventListener("click", () => (window.location.href = "index.html"));

show("setup");
