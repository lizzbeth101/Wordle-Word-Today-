(function () {
  var board = document.getElementById('g-board'), msg = document.getElementById('g-msg'), over = document.getElementById('g-over');
  var POOL = [], answer = '', guesses = [], cur = '', done = false, stats = { played: 0, wins: 0, streak: 0, best: 0 };
  try { var s = JSON.parse(localStorage.getItem('wwt-unlimited-stats') || 'null'); if (s && typeof s.played === 'number') stats = s; } catch (e) {}
  function saveStats() { try { localStorage.setItem('wwt-unlimited-stats', JSON.stringify(stats)); } catch (e) {} ['played', 'wins', 'streak', 'best'].forEach(function (k) { document.getElementById('s-' + k).textContent = stats[k]; }); }
  function evaluate(g, a) {
    var res = ['absent', 'absent', 'absent', 'absent', 'absent'], c = {};
    a.split('').forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    g.split('').forEach(function (x, i) { if (x === a[i]) { res[i] = 'correct'; c[x]--; } });
    g.split('').forEach(function (x, i) { if (res[i] !== 'correct' && c[x] > 0) { res[i] = 'present'; c[x]--; } });
    return res;
  }
  var cls = { correct: 'tile-revealed tile-flip', present: 'tile-yellow tile-flip', absent: 'tile-gray tile-flip' };
  function draw() {
    board.innerHTML = '';
    for (var r = 0; r < 6; r++) {
      var row = document.createElement('div'); row.className = 'grid grid-cols-5 gap-1.5';
      var g = guesses[r], isCur = r === guesses.length && !done, word = g ? g.word : isCur ? cur : '';
      for (var c = 0; c < 5; c++) {
        var t = document.createElement('div'), ch = word[c] || '';
        t.className = 'tile tile-md ' + (g ? cls[g.res[c]] : ch ? 'tile-filled tile-pop' : ''); t.textContent = ch; row.appendChild(t);
      }
      board.appendChild(row);
    }
    var rank = { correct: 3, present: 2, absent: 1 }, best = {};
    guesses.forEach(function (g) { g.word.split('').forEach(function (ch, i) { if (!best[ch] || rank[g.res[i]] > rank[best[ch]]) best[ch] = g.res[i]; }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (b) {
      var k = b.getAttribute('data-key'), st = best[k];
      b.classList.remove('!bg-[var(--wordle-green)]', '!bg-[var(--yellow)]', '!bg-[#787C7E]', '!text-white');
      if (st) b.classList.add(st === 'correct' ? '!bg-[var(--wordle-green)]' : st === 'present' ? '!bg-[var(--yellow)]' : '!bg-[#787C7E]', '!text-white');
    });
  }
  function newGame() {
    var next = answer; while (next === answer && POOL.length > 1) next = POOL[Math.floor(Math.random() * POOL.length)];
    answer = next; guesses = []; cur = ''; done = false; over.hidden = true; msg.textContent = 'New word ready. Good luck!'; draw();
  }
  function finish(won) {
    done = true; stats.played++;
    if (won) { stats.wins++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
    saveStats();
    over.hidden = false; over.innerHTML = '<strong>' + (won ? 'Nice work.' : 'Round complete.') + '</strong> The word was <strong>' + answer + '</strong>. <button id="g-again" class="font-bold text-[var(--forest)] underline">Play another word</button>';
    document.getElementById('g-again').onclick = newGame;
  }
  function press(k) {
    if (done || !answer) return; msg.textContent = '';
    if (k === 'ENTER') {
      if (cur.length < 5) { msg.textContent = 'Not enough letters — enter 5 letters.'; board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake'); return; }
      var res = evaluate(cur, answer); guesses.push({ word: cur, res: res }); var w = cur; cur = '';
      if (w === answer) { msg.textContent = 'You got it in ' + guesses.length + (guesses.length === 1 ? ' guess!' : ' guesses!'); draw(); finish(true); return; }
      if (guesses.length >= 6) { msg.textContent = 'Out of guesses. The word was ' + answer + '.'; draw(); finish(false); return; }
      msg.textContent = 'Guess ' + guesses.length + ' of 6 locked in.';
    } else if (k === 'BACK') cur = cur.slice(0, -1);
    else if (/^[A-Z]$/.test(k) && cur.length < 5) cur += k;
    draw();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-key]'); if (b) press(b.getAttribute('data-key')); });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
    if (e.key === 'Enter') { e.preventDefault(); press('ENTER'); } else if (e.key === 'Backspace') { e.preventDefault(); press('BACK'); }
    else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toUpperCase());
  });
  document.getElementById('g-new').onclick = newGame;
  saveStats(); draw(); msg.textContent = 'Loading words…';
  // Random word list is a static file, completely separate from the daily puzzle data.
  fetch('/words.json').then(function (r) { return r.json(); }).then(function (w) { POOL = w; newGame(); msg.textContent = 'Round 1 • Guess 1 of 6'; })
    .catch(function () { msg.textContent = 'Could not load the word list. Please refresh.'; });
})();
