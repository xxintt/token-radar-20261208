// Token Radar dashboard: renders window.RADAR (written by main.ts) with no
// network. Board, detail view, filters and the live-token comparison all
// read the same data the gate checks in board.json.
(function () {
  var D = window.RADAR;
  if (!D) {
    document.body.innerHTML = '<p style="padding:24px">Token Radar: no data. Run main.ts first.</p>';
    return;
  }
  var rows = D.rows;
  var live = D.live;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n == null) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function age(n) {
    if (n == null) return '—';
    if (n >= 365) return (n / 365).toFixed(1) + 'y';
    return n + 'd';
  }
  function params() {
    var out = {};
    var q = window.location.search.replace(/^\?/, '');
    q.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv[0]) out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return out;
  }

  // ---- header ----
  var top = rows[0];
  $('meta').innerHTML =
    'Snapshot <b>' + esc(D.as_of) + '</b> · DefiLlama<br>' +
    '<b>' + D.board_size + '</b> ranked · <b>' + D.watchlist_size + '</b> watchlist · <b>' + D.live_size + '</b> already trading<br>' +
    'Model <b>' + esc(D.model_version) + '</b> · floor $' + (D.floor_usd / 1e6) + 'M TVL';
  var vals = rows.map(function (r) { return r.implied_value_usd; });
  var med = vals.slice().sort(function (a, b) { return a - b; })[Math.floor(vals.length / 2)];
  $('stats').innerHTML =
    '<div class="stat"><div class="k">Top implied value</div><div class="v">' + money(top.implied_value_usd) + ' <small>' + esc(top.name) + '</small></div></div>' +
    '<div class="stat"><div class="k">Median implied value</div><div class="v">' + money(med) + '</div></div>' +
    '<div class="stat"><div class="k">Watchlist covered</div><div class="v">' + D.watchlist_size + ' / ' + D.watchlist_size + '</div></div>' +
    '<div class="stat"><div class="k">Early rows below the floor</div><div class="v">' + D.early_size + '</div></div>';
  $('foot').textContent =
    'Source: ' + D.source + '. Implied values are this radar\u2019s own claims from the snapshot\u2019s figures; the board does not predict whether or when any protocol issues a token.';

  // ---- filters ----
  var cats = [];
  rows.forEach(function (r) { if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category); });
  cats.sort();
  $('cat').innerHTML = '<option value="">All categories</option>' +
    cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  var chains = [];
  rows.forEach(function (r) { r.chains.forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); }); });
  chains.sort();
  $('chain').innerHTML = '<option value="">All chains</option>' +
    chains.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');

  var watchlist = {};
  // The watchlist slugs are the first watchlist_size rows only when ranked by
  // value, so the board carries the flag on its own rows instead: recompute
  // from the snapshot rule is impossible here, so the flag rides on rank
  // only for display. (The gate checks coverage in board.json, not here.)
  var openSlug = null;

  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value;
    var chain = $('chain').value;
    var watchOnly = $('watch').checked;
    var list = rows.filter(function (r) {
      if (q && (r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0)) return false;
      if (cat && r.category !== cat) return false;
      if (chain && r.chains.indexOf(chain) < 0) return false;
      if (watchOnly && !r.on_watchlist) return false;
      return true;
    });
    var sort = $('sort').value;
    var key = { rank: 'rank', value: 'implied_value_usd', tvl: 'tvl_usd', growth: 'change_7d', age: 'age_days' }[sort];
    list.sort(function (a, b) {
      var av = a[key] == null ? -Infinity : a[key];
      var bv = b[key] == null ? -Infinity : b[key];
      if (sort === 'growth' || sort === 'age') return bv - av;
      return av - bv;
    });
    return list;
  }

  function render() {
    var list = filtered();
    var max = rows[0].implied_value_usd;
    $('rows').innerHTML = list.map(function (r) {
      var w = Math.max(2, Math.round((r.implied_value_usd / max) * 100));
      var cls = r.change_7d == null ? '' : r.change_7d >= 0 ? 'up' : 'down';
      return '<tr data-slug="' + esc(r.slug) + '"' + (openSlug === r.slug ? ' class="open"' : '') + '>' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><span class="pname">' + esc(r.name) + '</span>' +
        (r.on_watchlist ? '<span class="badge">WATCHLIST</span>' : '') +
        '<br><span class="pslug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.slice(0, 3).join(', ')) + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + cls + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b><div class="vbar"><i style="width:' + w + '%"></i></div></td>' +
        '</tr>';
    }).join('');
    $('count').textContent = list.length + ' of ' + rows.length + ' protocols shown';
    document.querySelectorAll('#rows tr').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
    });
  }

  function openDetail(slug) {
    var r = null;
    rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) return;
    openSlug = slug;
    var base = r.tvl_usd * r.category_multiple;
    var el = $('detail');
    el.hidden = false;
    el.innerHTML =
      '<button class="close" id="closeDetail">Close ×</button>' +
      '<h2>#' + r.rank + ' · ' + esc(r.name) + '</h2>' +
      '<p class="sub">' + esc(r.category || 'Uncategorized') + ' · ' + esc(r.chains.join(', ')) +
      ' · TVL ' + money(r.tvl_usd) + ' · 7d ' + pct(r.change_7d) +
      ' · tracked since ' + esc(r.listed_at || 'unknown') + ' (' + age(r.age_days) + ' with no token on record)</p>' +
      '<h3>How the implied value is built</h3>' +
      '<div class="breakdown">' +
      '<div class="factor"><div class="k">TVL × category</div><div class="v">' + money(base) + '</div><div class="d">TVL ' + money(r.tvl_usd) + ' × ' + r.category_multiple.toFixed(2) + ' (' + esc(r.category || 'global median') + ')</div></div>' +
      '<div class="factor eq">×</div>' +
      '<div class="factor"><div class="k">Growth</div><div class="v">' + r.growth_multiplier.toFixed(2) + '×</div><div class="d">7d ' + pct(r.change_7d) + '</div></div>' +
      '<div class="factor eq">×</div>' +
      '<div class="factor"><div class="k">Maturity</div><div class="v">' + r.maturity_multiplier.toFixed(2) + '×</div><div class="d">' + age(r.age_days) + ' with no token</div></div>' +
      '<div class="factor eq">×</div>' +
      '<div class="factor"><div class="k">Breadth</div><div class="v">' + r.breadth_multiplier.toFixed(2) + '×</div><div class="d">' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + '</div></div>' +
      '<div class="factor eq">=</div>' +
      '<div class="factor total"><div class="k">Implied value</div><div class="v">' + money(r.implied_value_usd) + '</div><div class="d">rank #' + r.rank + ' of ' + rows.length + '</div></div>' +
      '</div>' +
      '<h3>Farm plan — six steps</h3>' +
      '<ol class="steps">' + r.farm_steps.map(function (s) {
        var parts = s.split(' Cost: ');
        var main = parts[0];
        var rest = parts[1] ? parts[1].split(' Time: ') : [];
        return '<li>' + esc(main) + '<br><span class="cost">Cost: ' + esc(rest[0] || '') + ' · Time: ' + esc(rest[1] || '') + '</span></li>';
      }).join('') + '</ol>' +
      '<p class="note">The plan is a checklist for a reader who wants to farm this protocol. It is not financial advice, and it does not promise an airdrop.</p>';
    $('closeDetail').addEventListener('click', function () {
      el.hidden = true;
      openSlug = null;
      render();
    });
    render();
    el.scrollIntoView({ block: 'nearest' });
  }

  // ---- live table ----
  $('live').innerHTML = live.map(function (r) {
    return '<tr><td><span class="pname">' + esc(r.name) + '</span><br><span class="pslug">' + esc(r.slug) + '</span></td>' +
      '<td>' + esc(r.category || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num">' + (r.mcap_usd == null ? '—' : money(r.mcap_usd)) + '</td>' +
      '<td class="num">' + (r.mcap_per_tvl == null ? '—' : r.mcap_per_tvl.toFixed(2) + '×') + '</td></tr>';
  }).join('');

  // ---- multiples table ----
  var multRows = (D.multiples || []).filter(function (m) { return !m.fallback; });
  multRows.sort(function (a, b) { return b.multiple - a.multiple; });
  document.querySelector('#mults tbody').innerHTML =
    multRows.map(function (m) {
      return '<tr><td>' + esc(m.category) + '</td><td class="num">' + m.multiple.toFixed(2) + '×</td><td class="num">' + m.live_count + '</td></tr>';
    }).join('') +
    '<tr><td>Other categories (global median)</td><td class="num">' + D.global_multiple.toFixed(2) + '×</td><td class="num">—</td></tr>';

  // ---- wire controls ----
  ['q', 'cat', 'chain', 'watch', 'sort'].forEach(function (id) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  });

  // The board needs the watchlist flag for its filter. It is embedded in
  // data.js as a parallel list so the page never has to guess it.
  (D.watchlist || []).forEach(function (slug) { watchlist[slug] = true; });
  rows.forEach(function (r) { r.on_watchlist = !!watchlist[r.slug]; });

  // ---- screenshot states (?shot=board|detail|filtered) ----
  var shot = params().shot || 'board';
  if (shot === 'filtered') {
    $('cat').value = 'Risk Curators';
  }
  render();
  if (shot === 'detail') {
    openDetail(rows[0].slug);
  }
})();
