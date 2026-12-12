(function () {
  var D = JSON.parse(document.getElementById('admin-data').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var F = ['date','puzzle','answer','difficulty','difficulty_comment','hint1','hint2','hint3','hint4','hint5','hint6','hint7','definition','part_of_speech','example'];
  var puzzleTouched = false, editing = null, status = $('status');
  function say(t, ok) { status.textContent = t; status.style.color = ok ? 'var(--forest)' : 'var(--red)'; }
  $('puzzle').addEventListener('input', function () { puzzleTouched = true; });
  $('answer').addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('date').addEventListener('change', function () {   // auto-number from the newest entry unless edited by hand
    if (puzzleTouched || editing || !D.list.length) return;
    var l = D.list[0], diff = Math.round((Date.parse(this.value) - Date.parse(l.date)) / 864e5);
    $('puzzle').value = diff > 0 ? l.puzzle + diff : l.puzzle + 1;
  });
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function render() {
    $('list').innerHTML = D.list.map(function (p) {
      var fut = p.date > D.today ? ' <span class="rounded-full bg-[var(--yellow-soft)] px-2 py-0.5 text-xs font-bold">scheduled</span>' : '';
      return '<tr class="border-b border-[var(--cream-2)]"><td class="px-2 py-2 font-semibold">' + p.date + fut + '</td><td class="px-2 py-2">#' + p.puzzle + '</td><td class="px-2 py-2 font-bold tracking-widest">' + esc(p.answer) + '</td><td class="px-2 py-2">' + esc(p.difficulty) + '</td><td class="px-2 py-2 text-right whitespace-nowrap"><button data-edit="' + p.date + '" class="rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-bold text-white">Edit</button> <button data-del="' + p.date + '" class="rounded-full border border-[var(--red)] px-3 py-1 text-xs font-bold text-[var(--red)]">Delete</button></td></tr>';
    }).join('') || '<tr><td colspan="5" class="px-2 py-4 text-center text-[#777]">Nothing published yet.</td></tr>';
  }
  function startEdit(date) {
    var p = D.list.filter(function (x) { return x.date === date; })[0]; if (!p) return;
    F.forEach(function (f) { $(f).value = p[f] == null ? '' : p[f]; });
    editing = date; $('originalDate').value = date; $('form-title').textContent = 'Editing ' + date + ' (#' + p.puzzle + ')';
    $('btn-reset').classList.remove('hidden'); $('btn-publish').textContent = 'Save changes'; window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function reset() { $('f').reset(); editing = null; $('originalDate').value = ''; $('form-title').textContent = 'New puzzle'; $('btn-reset').classList.add('hidden'); $('btn-publish').textContent = 'Publish'; puzzleTouched = false; $('date').value = D.today; $('puzzle').value = D.nextPuzzle; }
  $('btn-reset').onclick = reset;
  $('list').addEventListener('click', function (e) {
    var ed = e.target.getAttribute('data-edit'), del = e.target.getAttribute('data-del');
    if (ed) startEdit(ed);
    if (del && confirm('Delete the puzzle for ' + del + '? This cannot be undone.')) {
      fetch('/api/admin/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: del }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (j.ok) location.reload(); else say(j.error || 'Delete failed', false); });
    }
  });
  $('btn-publish').onclick = function () {
    var f = $('f'); if (!f.reportValidity()) return;
    var body = { originalDate: editing || '' }; F.forEach(function (k) { body[k] = $(k).value; });
    say('Publishing…', true); $('btn-publish').disabled = true;
    fetch('/api/admin/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { $('btn-publish').disabled = false; if (x.ok) { say('Live! Reloading…', true); setTimeout(function () { location.reload(); }, 600); } else say(x.j.error || 'Failed', false); })
      .catch(function () { $('btn-publish').disabled = false; say('Network error.', false); });
  };
  $('btn-import').onclick = function () {
    $('import-status').textContent = 'Importing…';
    fetch('/api/admin/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: $('bulk').value }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        $('import-status').textContent = j.error ? j.error : 'Added ' + j.added + ' row(s).' + (j.problems.length ? '\n' + j.problems.join('\n') : '') + (j.moreProblems ? '\n…and ' + j.moreProblems + ' more problems' : '');
        if (j.added) setTimeout(function () { location.reload(); }, 1800);
      });
  };
  render();
})();
