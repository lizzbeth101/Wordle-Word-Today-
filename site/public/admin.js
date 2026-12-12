(function () {
  var $ = function (id) { return document.getElementById(id); };
  var F = ['date','puzzle','answer','difficulty','difficulty_comment','hint1','hint2','hint3','hint4','hint5','hint6','hint7','definition','part_of_speech','example'];
  var password = sessionStorage.getItem('wwt-admin-pw') || '', D = { list: [], today: '' };
  var puzzleTouched = false, editing = null, status = $('status');
  function say(t, ok) { status.textContent = t; status.style.color = ok ? 'var(--forest)' : 'var(--red)'; }
  function api(body) {
    body.password = password;
    return fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Server error (' + r.status + ')' }; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function nextNumber(date) {
    if (!D.list.length) return 1; var l = D.list[0], diff = Math.round((Date.parse(date) - Date.parse(l.date)) / 864e5);
    return diff > 0 ? l.puzzle + diff : l.puzzle + 1;
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function render() {
    $('site-today').textContent = D.today;
    $('list').innerHTML = D.list.map(function (p) {
      var fut = p.date > D.today ? ' <span class="rounded-full bg-[var(--yellow-soft)] px-2 py-0.5 text-xs font-bold">scheduled</span>' : '';
      return '<tr class="border-b border-[var(--cream-2)]"><td class="px-2 py-2 font-semibold">' + p.date + fut + '</td><td class="px-2 py-2">#' + p.puzzle + '</td><td class="px-2 py-2 font-bold tracking-widest">' + esc(p.answer) + '</td><td class="px-2 py-2">' + esc(p.difficulty) + '</td><td class="px-2 py-2 text-right whitespace-nowrap"><button data-edit="' + p.date + '" class="rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-bold text-white">Edit</button> <button data-del="' + p.date + '" class="rounded-full border border-[var(--red)] px-3 py-1 text-xs font-bold text-[var(--red)]">Delete</button></td></tr>';
    }).join('') || '<tr><td colspan="5" class="px-2 py-4 text-center text-[#777]">Nothing published yet.</td></tr>';
  }
  function reset() {
    $('f').reset(); editing = null; $('originalDate').value = ''; puzzleTouched = false;
    $('form-title').textContent = 'New puzzle'; $('btn-reset').classList.add('hidden'); $('btn-publish').textContent = 'Publish';
    $('date').value = D.today; $('puzzle').value = nextNumber(D.today);
  }
  function load() {
    return api({ op: 'list' }).then(function (j) {
      if (j.error) { throw j; } D.list = j.list; D.today = j.today; render(); if (!editing) reset();
    });
  }
  function enter() { $('login').hidden = true; $('app').hidden = false; $('pw-hidden').value = password; }
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault(); password = $('pw').value; $('login-err').textContent = 'Checking…';
    load().then(function () { sessionStorage.setItem('wwt-admin-pw', password); $('login-err').textContent = ''; enter(); })
      .catch(function (j) { $('login-err').textContent = j.error || 'Could not sign in.'; });
  });
  if (password) load().then(enter).catch(function () { sessionStorage.removeItem('wwt-admin-pw'); });

  $('puzzle').addEventListener('input', function () { puzzleTouched = true; });
  $('answer').addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('date').addEventListener('change', function () { if (!puzzleTouched && !editing) $('puzzle').value = nextNumber(this.value); });
  $('btn-reset').onclick = reset;
  $('list').addEventListener('click', function (e) {
    var ed = e.target.getAttribute('data-edit'), del = e.target.getAttribute('data-del');
    if (ed) {
      var p = D.list.filter(function (x) { return x.date === ed; })[0]; if (!p) return;
      F.forEach(function (f) { $(f).value = p[f] == null ? '' : p[f]; });
      editing = ed; $('originalDate').value = ed; $('form-title').textContent = 'Editing ' + ed + ' (#' + p.puzzle + ')';
      $('btn-reset').classList.remove('hidden'); $('btn-publish').textContent = 'Save changes'; window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (del && confirm('Delete the puzzle for ' + del + '? This cannot be undone from here.')) {
      say('Deleting…', true);
      api({ op: 'delete', date: del }).then(function (j) { if (j.ok) { say('Deleted. Site redeploys in 1–2 minutes.', true); return load(); } say(j.error || 'Delete failed', false); });
    }
  });
  $('btn-publish').onclick = function () {
    if (!$('f').reportValidity()) return;
    var pz = {}; F.forEach(function (k) { pz[k] = $(k).value; });
    say('Saving to answers.json…', true); $('btn-publish').disabled = true;
    api({ op: 'upsert', puzzle: pz, originalDate: editing || '' }).then(function (j) {
      $('btn-publish').disabled = false;
      if (j.ok) { say('Saved! Cloudflare is redeploying — the site updates in about 1–2 minutes.', true); editing = null; return load().then(reset); }
      say(j.error || 'Failed', false);
    }).catch(function () { $('btn-publish').disabled = false; say('Network error.', false); });
  };
  $('btn-import').onclick = function () {
    $('import-status').textContent = 'Importing…';
    api({ op: 'import', text: $('bulk').value }).then(function (j) {
      $('import-status').textContent = j.error ? j.error : 'Added ' + j.added + ' row(s).' + (j.problems.length ? '\n' + j.problems.join('\n') : '') + (j.more ? '\n…and ' + j.more + ' more problems' : '');
      if (j.added) load();
    });
  };
})();
