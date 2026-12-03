"use strict";

/* ============================================================
 * 数学能力提升 —— 数独模块
 * 4×4 / 6×6 / 9×9 三种规格，随机生成完整解后挖洞，
 * 每挖一个洞都用回溯求解器验证「解唯一」，保证题目可推。
 * ============================================================ */

const LEVELS = {
  easy: { size: 4, bw: 2, bh: 2, blanks: 8, budget: 600, name: "4×4 入门" },
  medium: { size: 6, bw: 3, bh: 2, blanks: 16, budget: 1200, name: "6×6 进阶" },
  hard: { size: 9, bw: 3, bh: 3, blanks: 42, budget: 2600, name: "9×9 标准" },
};

const gridEl = document.getElementById("sudoku-grid");
const keypadEl = document.getElementById("sudoku-keypad");
const timerEl = document.getElementById("sudoku-timer");
const hintsEl = document.getElementById("sudoku-hints");
const progressEl = document.getElementById("sudoku-progress");
const loadingEl = document.getElementById("sudoku-loading");
const msgEl = document.getElementById("sudoku-msg");

const hintBtn = document.getElementById("sudoku-hint");
const checkBtn = document.getElementById("sudoku-check");
const newBtn = document.getElementById("sudoku-new");

let level = "easy";
let cfg = LEVELS.easy;
let solution = [];
let board = [];
let given = [];      // 是否为题目初始数字
let selected = -1;
let hintsUsed = 0;
let startedAt = 0;
let elapsed = 0;
let timerId = null;
let finished = false;
let cellEls = [];

/* ---------------- 生成 ---------------- */

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function boxStart(index, config) {
  const size = config.size;
  const row = Math.floor(index / size);
  const col = index % size;
  return [Math.floor(row / config.bh) * config.bh, Math.floor(col / config.bw) * config.bw];
}

function conflicts(grid, index, value, config) {
  const size = config.size;
  const row = Math.floor(index / size);
  const col = index % size;
  for (let i = 0; i < size; i++) {
    if (i !== col && grid[row * size + i] === value) return true;
    if (i !== row && grid[i * size + col] === value) return true;
  }
  const [br, bc] = boxStart(index, config);
  for (let r = 0; r < config.bh; r++) {
    for (let c = 0; c < config.bw; c++) {
      const pos = (br + r) * size + (bc + c);
      if (pos !== index && grid[pos] === value) return true;
    }
  }
  return false;
}

// 随机回溯生成一个完整解
function generateSolution(config) {
  const size = config.size;
  const grid = new Array(size * size).fill(0);

  function fill(pos) {
    if (pos === grid.length) return true;
    for (const value of shuffle(Array.from({ length: size }, (_, i) => i + 1))) {
      if (conflicts(grid, pos, value, config)) continue;
      grid[pos] = value;
      if (fill(pos + 1)) return true;
      grid[pos] = 0;
    }
    return false;
  }

  fill(0);
  return grid;
}

// 回溯求解器：最多数到 limit 个解（用 MRV 选空格，速度足够快）
function countSolutions(grid, config, limit) {
  const size = config.size;
  const work = grid.slice();
  let count = 0;

  function candidates(pos) {
    const used = new Set();
    const row = Math.floor(pos / size);
    const col = pos % size;
    for (let i = 0; i < size; i++) {
      used.add(work[row * size + i]);
      used.add(work[i * size + col]);
    }
    const [br, bc] = boxStart(pos, config);
    for (let r = 0; r < config.bh; r++) {
      for (let c = 0; c < config.bw; c++) used.add(work[(br + r) * size + (bc + c)]);
    }
    const out = [];
    for (let v = 1; v <= size; v++) if (!used.has(v)) out.push(v);
    return out;
  }

  function search() {
    if (count >= limit) return;
    let best = -1;
    let bestCands = null;
    for (let pos = 0; pos < work.length; pos++) {
      if (work[pos] !== 0) continue;
      const cands = candidates(pos);
      if (cands.length === 0) return;
      if (best === -1 || cands.length < bestCands.length) {
        best = pos;
        bestCands = cands;
        if (cands.length === 1) break;
      }
    }
    if (best === -1) {
      count += 1;
      return;
    }
    for (const value of bestCands) {
      work[best] = value;
      search();
      work[best] = 0;
      if (count >= limit) return;
    }
  }

  search();
  return count;
}

// 挖洞：只在「仍然唯一解」时保留空洞
function makePuzzle(config) {
  const sol = generateSolution(config);
  const puz = sol.slice();
  const deadline = performance.now() + config.budget;
  let removed = 0;

  for (const pos of shuffle(Array.from({ length: sol.length }, (_, i) => i))) {
    if (removed >= config.blanks) break;
    if (performance.now() > deadline) break;
    const backup = puz[pos];
    puz[pos] = 0;
    if (countSolutions(puz, config, 2) === 1) {
      removed += 1;
    } else {
      puz[pos] = backup;
    }
  }
  return { solution: sol, puzzle: puz };
}

/* ---------------- 渲染 ---------------- */

function boardSize() {
  return cfg.size;
}

function renderGrid() {
  const size = cfg.size;
  gridEl.style.setProperty("--size", String(size));
  gridEl.replaceChildren();
  cellEls = [];

  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.index = String(i);
    const row = Math.floor(i / size);
    const col = i % size;
    if (col % cfg.bw === cfg.bw - 1 && col !== size - 1) cell.classList.add("box-right");
    if (row % cfg.bh === cfg.bh - 1 && row !== size - 1) cell.classList.add("box-bottom");
    cell.addEventListener("click", () => selectCell(i));
    gridEl.appendChild(cell);
    cellEls.push(cell);
  }
  paint();
}

function renderKeypad() {
  keypadEl.replaceChildren();
  for (let v = 1; v <= cfg.size; v++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "key";
    btn.textContent = String(v);
    btn.addEventListener("click", () => inputValue(v));
    keypadEl.appendChild(btn);
  }
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "key key-clear";
  clear.textContent = "清除";
  clear.addEventListener("click", () => inputValue(0));
  keypadEl.appendChild(clear);
}

function paint() {
  const size = cfg.size;
  let filled = 0;
  cellEls.forEach((cell, i) => {
    const value = board[i];
    cell.textContent = value ? String(value) : "";
    cell.classList.toggle("given", Boolean(given[i]));
    cell.classList.remove("selected", "same", "conflict", "wrong", "hinted");
    if (value) filled += 1;
  });

  // 高亮：选中的格子、同行同列同宫、冲突数字
  if (selected >= 0) {
    const selValue = board[selected];
    const [br, bc] = boxStart(selected, cfg);
    const selRow = Math.floor(selected / size);
    const selCol = selected % size;
    cellEls.forEach((cell, i) => {
      const row = Math.floor(i / size);
      const col = i % size;
      const sameBox = row >= br && row < br + cfg.bh && col >= bc && col < bc + cfg.bw;
      if (i === selected) cell.classList.add("selected");
      else if (row === selRow || col === selCol || sameBox) cell.classList.add("same");
      if (selValue && board[i] === selValue && i !== selected) cell.classList.add("same");
    });
  }

  board.forEach((value, i) => {
    if (value) {
      const cell = cellEls[i];
      // 只标「同行/同列/同宫重复」，是否填错交给「检查」按钮，避免直接泄题
      if (conflicts(board, i, value, cfg)) cell.classList.add("conflict");
    }
  });

  const total = size * size;
  progressEl.textContent = `已填 ${filled} / ${total}`;
  hintsEl.textContent = String(hintsUsed);
}

function selectCell(index) {
  if (finished) return;
  selected = index;
  paint();
}

function inputValue(value) {
  if (finished || selected < 0) return;
  if (given[selected]) return;
  if (value === 0) {
    board[selected] = 0;
    cellEls[selected].classList.remove("hinted");
  } else {
    board[selected] = value;
  }
  msgEl.hidden = true;
  paint();
  checkFinished();
}

/* ---------------- 计时与判定 ---------------- */

function fmtTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function startTimer() {
  if (timerId) clearInterval(timerId);
  elapsed = 0;
  startedAt = Date.now();
  timerEl.textContent = "00:00";
  timerId = setInterval(() => {
    if (finished) return;
    elapsed = Math.floor((Date.now() - startedAt) / 1000);
    timerEl.textContent = fmtTime(elapsed);
  }, 500);
}

function checkFinished() {
  const size = cfg.size;
  const full = board.every((v) => v > 0);
  if (!full) return;
  const correct = board.every((v, i) => v === solution[i]);
  if (!correct) {
    msgEl.textContent = "还有填错的格子，点「检查」看看红色的位置。";
    msgEl.className = "feedback error";
    msgEl.hidden = false;
    return;
  }
  finished = true;
  if (timerId) clearInterval(timerId);
  msgEl.textContent = `完成！用时 ${fmtTime(elapsed)}${hintsUsed ? `，使用提示 ${hintsUsed} 次` : ""}。`;
  msgEl.className = "feedback ok";
  msgEl.hidden = false;
}

function useHint() {
  if (finished) return;
  let target = selected;
  if (target < 0 || given[target] || board[target] === solution[target]) {
    target = board.findIndex((v, i) => !given[i] && v !== solution[i]);
  }
  if (target < 0) {
    msgEl.textContent = "没有可提示的格子了。";
    msgEl.className = "feedback error";
    msgEl.hidden = false;
    return;
  }
  board[target] = solution[target];
  hintsUsed += 1;
  selected = target;
  paint();
  cellEls[target].classList.add("hinted");
  hintsEl.textContent = String(hintsUsed);
  checkFinished();
}

function checkBoard() {
  if (finished) return;
  let wrong = 0;
  let empty = 0;
  board.forEach((value, i) => {
    if (!value) empty += 1;
    else if (value !== solution[i]) {
      wrong += 1;
      cellEls[i].classList.add("wrong");
    }
  });
  if (wrong === 0 && empty === 0) {
    checkFinished();
    return;
  }
  msgEl.textContent = wrong === 0 ? `目前填写的都正确，还剩 ${empty} 格。` : `有 ${wrong} 格填错了（已标红）。`;
  msgEl.className = wrong === 0 ? "feedback ok" : "feedback error";
  msgEl.hidden = false;
}

/* ---------------- 新题 ---------------- */

function newPuzzle(nextLevel) {
  if (nextLevel && LEVELS[nextLevel]) level = nextLevel;
  cfg = LEVELS[level];
  finished = false;
  selected = -1;
  hintsUsed = 0;
  msgEl.hidden = true;
  loadingEl.hidden = false;
  gridEl.classList.add("loading");

  setTimeout(() => {
    const built = makePuzzle(cfg);
    solution = built.solution;
    board = built.puzzle.slice();
    given = built.puzzle.map((v) => v > 0);
    renderGrid();
    renderKeypad();
    loadingEl.hidden = true;
    gridEl.classList.remove("loading");
    startTimer();
  }, 30);
}

document.querySelectorAll(".level-row .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".level-row .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    newPuzzle(chip.dataset.level);
  });
});

hintBtn.addEventListener("click", useHint);
checkBtn.addEventListener("click", checkBoard);
newBtn.addEventListener("click", () => newPuzzle());

document.addEventListener("keydown", (event) => {
  if (finished) return;
  if (event.key === "Backspace" || event.key === "Delete") {
    inputValue(0);
    return;
  }
  if (/^[1-9]$/.test(event.key)) {
    const value = Number(event.key);
    if (value <= cfg.size) inputValue(value);
  }
  if (event.key === "ArrowRight") selectCell(Math.min(selected + 1, board.length - 1));
  if (event.key === "ArrowLeft") selectCell(Math.max(selected - 1, 0));
});

newPuzzle();
