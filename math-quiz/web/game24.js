/* 24 点：四张牌凑 24
 * 规则：四张牌的数字各用一次，任意加、减、乘、除与括号，结果等于 24。
 * 全部用分数精确计算，避免浮点误差（例如 8 ÷ (3 − 8/3) = 24）。
 */
(function () {
  "use strict";

  var TARGET = 24;

  /* ---------- 分数运算 ---------- */
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function frac(n, d) {
    if (d === 0) return null;
    if (d < 0) {
      n = -n;
      d = -d;
    }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function add(x, y) { return frac(x.n * y.d + y.n * x.d, x.d * y.d); }
  function sub(x, y) { return frac(x.n * y.d - y.n * x.d, x.d * y.d); }
  function mul(x, y) { return frac(x.n * y.n, x.d * y.d); }
  function div(x, y) { return y.n === 0 ? null : frac(x.n * y.d, x.d * y.n); }

  function isTarget(f) { return f && f.d === 1 && f.n === TARGET; }

  function fracText(f) {
    return f.d === 1 ? String(f.n) : f.n + "/" + f.d;
  }

  /* ---------- 求解器：任意两两合并，枚举所有括号结构 ---------- */
  function search(items, ops) {
    if (items.length === 1) return isTarget(items[0].f) ? items[0].s : null;
    for (var i = 0; i < items.length; i++) {
      for (var j = i + 1; j < items.length; j++) {
        var a = items[i], b = items[j];
        var rest = items.filter(function (_, k) { return k !== i && k !== j; });
        var combos = [];
        ops.forEach(function (op) {
          if (op === "+") combos.push([add(a.f, b.f), "(" + a.s + " + " + b.s + ")"]);
          if (op === "*") combos.push([mul(a.f, b.f), "(" + a.s + " × " + b.s + ")"]);
          if (op === "-") {
            combos.push([sub(a.f, b.f), "(" + a.s + " − " + b.s + ")"]);
            combos.push([sub(b.f, a.f), "(" + b.s + " − " + a.s + ")"]);
          }
          if (op === "/") {
            var r1 = div(a.f, b.f);
            if (r1) combos.push([r1, "(" + a.s + " ÷ " + b.s + ")"]);
            var r2 = div(b.f, a.f);
            if (r2) combos.push([r2, "(" + b.s + " ÷ " + a.s + ")"]);
          }
        });
        for (var c = 0; c < combos.length; c++) {
          if (!combos[c][0]) continue;
          var next = rest.concat([{ f: combos[c][0], s: combos[c][1] }]);
          var found = search(next, ops);
          if (found) return found;
        }
      }
    }
    return null;
  }

  function solve(nums, ops) {
    var items = nums.map(function (v) { return { f: frac(v, 1), s: String(v) }; });
    var expr = search(items, ops);
    if (!expr) return null;
    return expr.slice(1, -1).replace(/\s+/g, " ").trim();
  }

  var ALL_OPS = ["+", "-", "*", "/"];
  var EASY_OPS = ["+", "-", "*"];

  /* ---------- 出题 ---------- */
  var LEVELS = {
    easy:   { lo: 1, hi: 9,  ops: EASY_OPS, name: "入门" },
    normal: { lo: 1, hi: 10, ops: ALL_OPS,  name: "标准" },
    hard:   { lo: 1, hi: 13, ops: ALL_OPS,  name: "挑战" }
  };

  function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  function makePuzzle(levelKey) {
    var lv = LEVELS[levelKey];
    for (var t = 0; t < 600; t++) {
      var nums = [randInt(lv.lo, lv.hi), randInt(lv.lo, lv.hi), randInt(lv.lo, lv.hi), randInt(lv.lo, lv.hi)];
      if (nums[0] === nums[1] && nums[1] === nums[2] && nums[2] === nums[3]) continue;
      var solAll = solve(nums, ALL_OPS);
      if (!solAll) continue;
      if (levelKey === "easy") {
        var solEasy = solve(nums, EASY_OPS);
        if (!solEasy) continue;
        return { nums: nums, sol: solEasy };
      }
      if (levelKey === "hard") {
        if (solve(nums, EASY_OPS)) continue; /* 必须只能靠除法做出来 */
        return { nums: nums, sol: solAll };
      }
      return { nums: nums, sol: solAll };
    }
    return { nums: [4, 6, 2, 3], sol: "4 × 6 × (3 − 2)" };
  }

  /* ---------- 状态 ---------- */
  var state = {
    level: "normal",
    puzzle: null,
    tokens: [],      /* {type:'num', value, slot} | {type:'op', value} */
    used: {},        /* slot -> true */
    solvedCount: 0,
    streak: 0,
    startAt: 0,
    done: false,
    timerId: 0
  };

  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $("board");
  var exprEl = $("expr-text");
  var feedbackEl = $("feedback");
  var timerEl = $("timer");
  var solvedEl = $("solved");
  var streakEl = $("streak");

  /* ---------- 渲染 ---------- */
  function renderBoard() {
    boardEl.innerHTML = "";
    state.puzzle.nums.forEach(function (v, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card24" + (state.used[i] ? " used" : "");
      b.dataset.slot = String(i);
      b.textContent = String(v);
      b.addEventListener("click", function () { pickCard(i); });
      boardEl.appendChild(b);
    });
  }

  function renderExpr() {
    if (!state.tokens.length) {
      exprEl.textContent = "点牌和运算符组成算式";
      exprEl.classList.add("placeholder");
      return;
    }
    exprEl.classList.remove("placeholder");
    var pretty = { "*": "×", "/": "÷", "-": "−" };
    exprEl.innerHTML = state.tokens.map(function (tk) {
      if (tk.type === "num") return '<span class="tok-num">' + tk.value + "</span>";
      return '<span class="tok-op">' + (pretty[tk.value] || tk.value) + "</span>";
    }).join("");
  }

  function showFeedback(text, kind) {
    feedbackEl.textContent = text;
    feedbackEl.className = "feedback" + (kind ? " " + kind : "");
    feedbackEl.hidden = false;
  }

  function hideFeedback() {
    feedbackEl.hidden = true;
  }

  /* ---------- 交互 ---------- */
  function pickCard(slot) {
    if (state.done || state.used[slot]) return;
    var value = state.puzzle.nums[slot];
    var needParen = state.tokens.length &&
      (state.tokens[state.tokens.length - 1].type === "num" ||
       (state.tokens[state.tokens.length - 1].type === "op" && state.tokens[state.tokens.length - 1].value === ")"));
    if (needParen) return; /* 两个数字直接相邻没有意义，先点运算符 */
    state.tokens.push({ type: "num", value: value, slot: slot });
    state.used[slot] = true;
    renderBoard();
    renderExpr();
    hideFeedback();
  }

  function pushOp(op) {
    if (state.done) return;
    if (op === "clear") {
      state.tokens = [];
      state.used = {};
      renderBoard();
      renderExpr();
      hideFeedback();
      return;
    }
    if (op === "back") {
      var last = state.tokens.pop();
      if (last && last.type === "num") delete state.used[last.slot];
      renderBoard();
      renderExpr();
      return;
    }
    var top = state.tokens[state.tokens.length - 1];
    var binary = ["+", "-", "*", "/"].indexOf(op) >= 0;
    var topBinary = top && top.type === "op" && ["+", "-", "*", "/"].indexOf(top.value) >= 0;
    if (op === "(" && top && top.type === "num") return;      /* 数字后面不能直接接左括号 */
    if (binary && (!top || topBinary)) return;                /* 运算符前必须是一个数或右括号 */
    if (op === ")" && (!top || topBinary || top.value === "(")) return;
    state.tokens.push({ type: "op", value: op });
    renderExpr();
  }

  /* ---------- 表达式求值（调度场算法 + 分数） ---------- */
  var PREC = { "+": 1, "-": 1, "*": 2, "/": 2 };

  function evalTokens(tokens) {
    var out = [], ops = [];
    var numCount = 0, values = [];
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (tk.type === "num") {
        out.push(frac(tk.value, 1));
        values.push(tk.value);
        numCount++;
      } else if (tk.value === "(") {
        ops.push(tk.value);
      } else if (tk.value === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") out.push(ops.pop());
        if (!ops.length) return { error: "括号不匹配" };
        ops.pop();
      } else {
        while (ops.length && ops[ops.length - 1] !== "(" &&
               PREC[ops[ops.length - 1]] >= PREC[tk.value]) {
          out.push(ops.pop());
        }
        ops.push(tk.value);
      }
    }
    while (ops.length) {
      var op = ops.pop();
      if (op === "(") return { error: "括号不匹配" };
      out.push(op);
    }
    if (numCount !== 4) return { error: "要用满四张牌" };

    var stack = [];
    for (var k = 0; k < out.length; k++) {
      var item = out[k];
      if (item && typeof item === "object") {
        stack.push(item);
        continue;
      }
      if (stack.length < 2) return { error: "算式不完整" };
      var y = stack.pop(), x = stack.pop();
      var r = null;
      if (item === "+") r = add(x, y);
      if (item === "-") r = sub(x, y);
      if (item === "*") r = mul(x, y);
      if (item === "/") r = div(x, y);
      if (!r) return { error: "出现了除以 0" };
      stack.push(r);
    }
    if (stack.length !== 1) return { error: "算式不完整" };
    return { value: stack[0], numbers: values };
  }

  function sameMultiset(a, b) {
    if (a.length !== b.length) return false;
    var x = a.slice().sort(), y = b.slice().sort();
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }

  function submit() {
    if (state.done) return;
    var res = evalTokens(state.tokens);
    if (res.error === "要用满四张牌") {
      showFeedback("要用满四张牌，每个数字恰好一次。", "error");
      return;
    }
    if (res.error) {
      showFeedback(res.error + "，检查一下运算符和括号。", "error");
      return;
    }
    if (!sameMultiset(res.numbers, state.puzzle.nums)) {
      showFeedback("数字和牌面对不上，重新选牌。", "error");
      return;
    }
    if (!isTarget(res.value)) {
      showFeedback("结果是 " + fracText(res.value) + "，再想想。", "");
      return;
    }
    state.done = true;
    state.solvedCount++;
    state.streak++;
    stopTimer();
    solvedEl.textContent = String(state.solvedCount);
    streakEl.textContent = String(state.streak);
    showFeedback("正确！用时 " + elapsedText() + "，即将换下一题。", "ok");
    setTimeout(newPuzzle, 1600);
  }

  function hint() {
    if (state.done) return;
    var m = state.puzzle.sol.match(/\d+\s*[+\-−×÷]\s*\d+/);
    var first = m ? m[0] : state.puzzle.sol;
    showFeedback("提示：先算 " + first + " = " + evalTokensText(first) + "，再和另外两张牌凑 24。", "");
  }

  function evalTokensText(expr) {
    var parts = expr.split(/\s*([+\-−×÷])\s*/);
    var a = frac(parseInt(parts[0], 10), 1);
    var b = frac(parseInt(parts[2], 10), 1);
    var op = parts[1];
    var r = op === "+" ? add(a, b) : (op === "−" || op === "-") ? sub(a, b) : op === "×" ? mul(a, b) : div(a, b);
    return r ? fracText(r) : "?";
  }

  function revealAnswer() {
    if (state.done) return;
    state.streak = 0;
    streakEl.textContent = "0";
    showFeedback("一种解法：" + state.puzzle.sol, "");
  }

  /* ---------- 计时 ---------- */
  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function elapsedText() {
    var s = Math.max(0, Math.floor((Date.now() - state.startAt) / 1000));
    return pad2(Math.floor(s / 60)) + ":" + pad2(s % 60);
  }

  function tick() {
    timerEl.textContent = elapsedText();
  }

  function startTimer() {
    stopTimer();
    state.startAt = Date.now();
    timerEl.textContent = "00:00";
    state.timerId = setInterval(tick, 500);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = 0;
    }
  }

  /* ---------- 新题 ---------- */
  function newPuzzle() {
    state.done = false;
    state.tokens = [];
    state.used = {};
    state.puzzle = makePuzzle(state.level);
    hideFeedback();
    renderBoard();
    renderExpr();
    startTimer();
  }

  function setLevel(key) {
    state.level = key;
    Array.prototype.forEach.call(document.querySelectorAll("#level-row .chip"), function (chip) {
      chip.classList.toggle("active", chip.dataset.level === key);
    });
    state.streak = 0;
    streakEl.textContent = "0";
    newPuzzle();
  }

  /* ---------- 事件绑定 ---------- */
  $("level-row").addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (chip) setLevel(chip.dataset.level);
  });

  $("pad").addEventListener("click", function (e) {
    var key = e.target.closest(".key");
    if (key) pushOp(key.dataset.op);
  });

  $("submit-btn").addEventListener("click", submit);
  $("hint-btn").addEventListener("click", hint);
  $("answer-btn").addEventListener("click", revealAnswer);
  $("new-btn").addEventListener("click", function () {
    state.streak = 0;
    streakEl.textContent = "0";
    newPuzzle();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key >= "0" && e.key <= "9") {
      var want = parseInt(e.key, 10);
      for (var i = 0; i < state.puzzle.nums.length; i++) {
        if (state.puzzle.nums[i] === want && !state.used[i]) {
          pickCard(i);
          e.preventDefault();
          return;
        }
      }
      return;
    }
    var map = { "+": "+", "-": "-", "*": "*", "x": "*", "X": "*", "/": "/", "(": "(", ")": ")" };
    if (map[e.key]) {
      pushOp(map[e.key]);
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace") {
      pushOp("back");
      e.preventDefault();
      return;
    }
    if (e.key === "Enter") {
      submit();
      e.preventDefault();
    }
  });

  /* ---------- 调试接口（供自动化测试调用，页面本身不依赖） ---------- */
  window.Game24 = {
    solve: solve,
    makePuzzle: makePuzzle,
    evalTokens: evalTokens,
    levels: LEVELS,
    getState: function () { return state; }
  };

  /* ---------- 启动 ---------- */
  setLevel(state.level);
})();
