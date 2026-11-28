/* Form 12 – Admin screen for the operator scanner (scan.html / Android app)
   PIN-protected. PC/AC-wise counts, Male/Female, operator-wise, donut chart with
   PC/AC toggle, Excel (.xlsx) + PDF export, WhatsApp sharing. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PC = {}, AC = {};
  window.PB_PC.forEach(function (p) { PC[p[0]] = p; });
  window.PB_AC.forEach(function (a) { AC[a[0]] = a; });
  var pad = function (n, w) { return ('000' + n).slice(-w); };
  var url = function () { return localStorage.getItem('f12op_url') || ''; };
  var key = function () { return localStorage.getItem('f12op_key') || ''; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var COLORS = ['#0B5D3B', '#E0A100', '#1565C0', '#C62828', '#6A1B9A', '#00838F', '#EF6C00', '#2E7D32',
    '#AD1457', '#4E342E', '#5C6BC0', '#9E9D24', '#00695C', '#8D6E63', '#F06292', '#26A69A'];

  var rows = [], fetchedAt = '', mode = 'pc', pin = sessionStorage.getItem('f12_admin_pin') || '';

  // ---------------- UI ----------------
  var card = $('adminCard');
  card.innerHTML =
    '<div id="admLogin">' +
    '<b>ਐਡਮਿਨ / Admin</b>' +
    '<label>Admin PIN</label><input id="admPin" type="password" inputmode="numeric" maxlength="8" autocomplete="off">' +
    '<div class="row" style="margin-top:10px"><button class="primary" id="admOpen" type="button">Open</button>' +
    '<button class="sec" id="admBack1" type="button">Back</button></div>' +
    '<div class="msg" id="admLoginMsg"></div></div>' +
    '<div id="admMain" class="hide">' +
    '<div class="row" style="align-items:center"><b style="flex:2 1 auto">ਐਡਮਿਨ ਰਿਪੋਰਟ / Admin report</b>' +
    '<button class="sec" id="admRefresh" type="button" style="flex:0 0 auto">↻ Refresh</button>' +
    '<button class="sec" id="admBack" type="button" style="flex:0 0 auto">✕ Close</button></div>' +
    '<div class="msg" id="admAt"></div>' +
    '<div class="row" style="margin-top:8px">' +
    '<div><label>ਲੋਕ ਸਭਾ / PC</label><select id="admPc"><option value="">All PCs</option></select></div>' +
    '<div><label>ਵਿਧਾਨ ਸਭਾ / AC</label><select id="admAc"><option value="">All ACs</option></select></div></div>' +
    '<div class="tiles" id="admTiles"></div>' +
    '<div class="chartBox"><div class="toggle">' +
    '<button type="button" id="admModePc" class="on">PC-wise</button><button type="button" id="admModeAc">AC-wise</button></div>' +
    '<canvas id="admChart" width="560" height="560"></canvas><div id="admLegend"></div></div>' +
    '<b>ਆਪਰੇਟਰ ਅਨੁਸਾਰ / Operator-wise</b><div id="admOps" class="list"></div>' +
    '<b>ਐਕਸਪੋਰਟ / Export</b>' +
    '<div class="row" style="margin-top:6px"><button class="sec" id="admXls" type="button">⬇ Excel</button>' +
    '<button class="sec" id="admPdf" type="button">⬇ PDF</button></div>' +
    '<div class="row" style="margin-top:6px"><button class="wa" id="admWaText" type="button">WhatsApp: summary</button>' +
    '<button class="wa" id="admWaXls" type="button">WhatsApp: Excel</button>' +
    '<button class="wa" id="admWaPdf" type="button">WhatsApp: PDF</button></div>' +
    '<b style="display:block;margin-top:12px">ਫਾਰਮ / Forms <span id="admCount"></span></b>' +
    '<input id="admSearch" placeholder="Search name / EPIC / Form No / mobile" style="margin-top:6px">' +
    '<div style="overflow-x:auto"><table class="grid" id="admTable"></table></div>' +
    '<div class="msg" id="admMore"></div></div>';

  var st = document.createElement('style');
  st.textContent =
    '.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}' +
    '.tile{background:#f3f6f4;border-radius:10px;padding:10px;text-align:center}' +
    '.tile .n{font-size:26px;font-weight:800;color:#0B5D3B}.tile .l{font-size:13px;color:#44544b}' +
    '.tile.f .n{color:#AD1457}.tile.m .n{color:#1565C0}.tile.p .n{color:#8a6d00}.tile.r .n{color:#b3261e}' +
    '.chartBox{background:#fff;border:1px solid #cfd8d3;border-radius:12px;padding:10px;margin:6px 0 12px}' +
    '.chartBox canvas{width:100%;max-width:340px;display:block;margin:6px auto}' +
    '.toggle{display:flex;gap:0;justify-content:center}.toggle button{border-radius:0;padding:8px 18px;background:#e8f5e9;color:#0B5D3B;font-weight:600}' +
    '.toggle button:first-child{border-radius:8px 0 0 8px}.toggle button:last-child{border-radius:0 8px 8px 0}.toggle button.on{background:#0B5D3B;color:#fff}' +
    '.lg{display:flex;align-items:center;gap:8px;font-size:14px;padding:3px 0;border-bottom:1px solid #eef2ef}' +
    '.lg i{width:14px;height:14px;border-radius:3px;flex:0 0 14px}.lg span{flex:1}.lg b{min-width:70px;text-align:right}' +
    '.list div{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #eef2ef;font-size:14px}' +
    'table.grid{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}' +
    'table.grid th,table.grid td{border-bottom:1px solid #e3e9e5;padding:5px 4px;text-align:left;white-space:nowrap}' +
    'table.grid th{background:#e8f5e9}' +
    'button.wa{background:#25D366;color:#fff;font-weight:700}';
  document.head.appendChild(st);

  window.PB_PC.forEach(function (p) {
    var o = document.createElement('option'); o.value = p[0]; o.textContent = pad(p[0], 2) + ' – ' + p[1]; $('admPc').appendChild(o);
  });
  function fillAcFilter() {
    var pc = Number($('admPc').value), sel = $('admAc'), keep = sel.value;
    sel.innerHTML = '<option value="">All ACs</option>';
    window.PB_AC.filter(function (a) { return !pc || a[4] === pc; }).sort(function (x, y) { return x[0] - y[0]; })
      .forEach(function (a) { var o = document.createElement('option'); o.value = a[0]; o.textContent = pad(a[0], 3) + ' – ' + a[1]; sel.appendChild(o); });
    if (keep && [].some.call(sel.options, function (o) { return o.value === keep; })) sel.value = keep;
  }
  fillAcFilter();

  // ---------------- open / close ----------------
  window.F12Admin = {
    open: function () {
      document.querySelectorAll('main > .card').forEach(function (c) { c.classList.add('hide'); });
      card.classList.remove('hide');
      if (pin) load(); else { $('admLogin').classList.remove('hide'); $('admMain').classList.add('hide'); $('admPin').focus(); }
    }
  };
  function close() {
    card.classList.add('hide');
    ['scanCard', 'totalCard', 'recentCard'].forEach(function (id) { if ($(id)) $(id).classList.remove('hide'); });
  }
  $('admBack').onclick = close; $('admBack1').onclick = close;
  $('admOpen').onclick = function () { pin = $('admPin').value.trim(); load(); };
  $('admPin').onkeydown = function (e) { if (e.key === 'Enter') $('admOpen').onclick(); };
  $('admRefresh').onclick = load;

  function load() {
    if (!url() || !key()) { $('admLoginMsg').textContent = 'First fill URL and key in ⚙ Settings'; return; }
    $('admLoginMsg').textContent = 'Loading…'; $('admAt').textContent = 'Loading…';
    fetch(url(), { method: 'POST', body: JSON.stringify({ action: 'admin', key: key(), pin: pin }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.error);
        sessionStorage.setItem('f12_admin_pin', pin);
        rows = j.rows || []; fetchedAt = j.at || '';
        $('admLogin').classList.add('hide'); $('admMain').classList.remove('hide');
        $('admLoginMsg').textContent = '';
        render();
      })
      .catch(function (e) {
        sessionStorage.removeItem('f12_admin_pin'); pin = '';
        $('admLogin').classList.remove('hide'); $('admMain').classList.add('hide');
        $('admLoginMsg').textContent = '✖ ' + e.message;
      });
  }

  // ---------------- data ----------------
  function gKind(g) {
    g = String(g || '').toLowerCase();
    if (g.indexOf('female') === 0 || g === 'f') return 'female';
    if (g.indexOf('male') === 0 || g === 'm') return 'male';
    if (g) return 'other';
    return 'pending';
  }
  function filtered() {
    var pc = Number($('admPc').value), ac = Number($('admAc').value);
    return rows.filter(function (r) { return (!pc || r.pc === pc) && (!ac || r.ac === ac); });
  }
  function count(list) {
    var c = { total: list.length, male: 0, female: 0, other: 0, pending: 0, found: 0, notFound: 0, differs: 0, notChecked: 0 };
    list.forEach(function (r) {
      c[gKind(r.gender)]++;
      var s = String(r.status || '');
      if (!s) c.notChecked++; else if (/NOT FOUND/.test(s)) c.notFound++; else if (/DIFFER/.test(s)) { c.differs++; c.found++; } else if (/FOUND/.test(s)) c.found++;
    });
    return c;
  }
  function groupBy(list, keyFn) {
    var m = {};
    list.forEach(function (r) {
      var k = keyFn(r); if (!m[k]) m[k] = { total: 0, male: 0, female: 0, other: 0, pending: 0 };
      m[k].total++; m[k][gKind(r.gender)]++;
    });
    return m;
  }
  function pcLabel(n) { var p = PC[n]; return p ? pad(n, 2) + ' – ' + p[1] : 'PC ' + n; }
  function acLabel(n) { var a = AC[n]; return a ? pad(n, 3) + ' – ' + a[1] + (a[3] === 'SC' ? ' (SC)' : '') : 'AC ' + n; }
  function filterText() {
    var pc = $('admPc').value, ac = $('admAc').value;
    return ac ? 'AC ' + acLabel(Number(ac)) : pc ? 'PC ' + pcLabel(Number(pc)) : 'All PCs / ACs';
  }
  function chartItems(list) {
    var items;
    if (mode === 'pc') {
      var g = groupBy(list, function (r) { return r.pc; });
      items = Object.keys(g).map(function (k) { return { label: pcLabel(Number(k)), value: g[k].total, k: Number(k) }; })
        .sort(function (a, b) { return a.k - b.k; });
    } else {
      var h = groupBy(list, function (r) { return r.ac; });
      items = Object.keys(h).map(function (k) { return { label: acLabel(Number(k)), value: h[k].total, k: Number(k) }; })
        .sort(function (a, b) { return b.value - a.value || a.k - b.k; });
      if (items.length > 12) {
        var rest = items.slice(11).reduce(function (s, x) { return s + x.value; }, 0);
        items = items.slice(0, 11).concat([{ label: 'Other ACs (' + (items.length - 11) + ')', value: rest, k: 999 }]);
      }
    }
    items.forEach(function (it, i) { it.color = COLORS[i % COLORS.length]; });
    return items;
  }

  // ---------------- donut chart ----------------
  function drawDonut(cv, items, centerBig, centerSmall) {
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 10, r0 = R * 0.58;
    ctx.clearRect(0, 0, W, H);
    var total = items.reduce(function (s, x) { return s + x.value; }, 0);
    if (!total) {
      ctx.fillStyle = '#e3e9e5'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.arc(cx, cy, r0, 0, 2 * Math.PI, true); ctx.fill();
    } else {
      var a = -Math.PI / 2;
      items.forEach(function (it) {
        var sweep = 2 * Math.PI * it.value / total;
        ctx.beginPath(); ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
        ctx.arc(cx, cy, R, a, a + sweep); ctx.arc(cx, cy, r0, a + sweep, a, true); ctx.closePath();
        ctx.fillStyle = it.color; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
        if (sweep > 0.28) {   // number on the slice
          var m = a + sweep / 2, rr = (R + r0) / 2;
          ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(W / 22) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(it.value), cx + rr * Math.cos(m), cy + rr * Math.sin(m));
        }
        a += sweep;
      });
    }
    ctx.fillStyle = '#0B5D3B'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(W / 8) + 'px sans-serif'; ctx.fillText(centerBig, cx, cy - W / 28);
    ctx.fillStyle = '#44544b'; ctx.font = Math.round(W / 22) + 'px sans-serif'; ctx.fillText(centerSmall, cx, cy + W / 14);
  }

  // ---------------- render ----------------
  function render() {
    var list = filtered(), c = count(list);
    $('admAt').textContent = 'Data at ' + fetchedAt + ' · ' + filterText();
    $('admTiles').innerHTML =
      tile('', c.total, 'ਕੁੱਲ ਫਾਰਮ / Total forms') + tile('m', c.male, 'ਪੁਰਸ਼ / Male') +
      tile('f', c.female, 'ਇਸਤਰੀ / Female') + tile('p', c.pending + c.other, c.other ? 'Not checked / Other' : 'Gender not checked yet') +
      tile('', c.found, 'ECI found') + tile('r', c.notFound, 'ECI not found') +
      tile('p', c.differs, 'AC / name differs') + tile('p', c.notChecked, 'ECI not checked');
    var items = chartItems(list);
    drawDonut($('admChart'), items, String(c.total), mode === 'pc' ? 'forms · PC-wise' : 'forms · AC-wise');
    $('admLegend').innerHTML = items.map(function (it) {
      var pct = c.total ? Math.round(it.value * 1000 / c.total) / 10 : 0;
      return '<div class="lg"><i style="background:' + it.color + '"></i><span>' + esc(it.label) + '</span><b>' + it.value + ' · ' + pct + '%</b></div>';
    }).join('') || '<div class="msg">No forms yet</div>';
    var ops = groupBy(list, function (r) { return r.scannedBy || '—'; });
    $('admOps').innerHTML = Object.keys(ops).sort(function (a, b) { return ops[b].total - ops[a].total; })
      .map(function (k) { return '<div><span>' + esc(k) + '</span><b>' + ops[k].total + '</b></div>'; }).join('') || '<div class="msg">—</div>';
    renderTable(list);
  }
  function tile(cls, n, label) { return '<div class="tile ' + cls + '"><div class="n">' + n + '</div><div class="l">' + label + '</div></div>'; }
  function renderTable(list) {
    var q = $('admSearch').value.trim().toLowerCase();
    var l = q ? list.filter(function (r) { return (r.name + ' ' + r.epic + ' ' + r.formNo + ' ' + r.mobile).toLowerCase().indexOf(q) >= 0; }) : list;
    $('admCount').textContent = '(' + l.length + ')';
    var show = l.slice().reverse().slice(0, 150);
    $('admTable').innerHTML = '<tr><th>Form No</th><th>Name</th><th>EPIC</th><th>AC</th><th>Gender</th><th>Part/Sr</th><th>ECI</th><th>By</th></tr>' +
      show.map(function (r) {
        return '<tr><td><b>' + esc(r.formNo) + '</b></td><td>' + esc(r.name) + '</td><td>' + esc(r.epic) + '</td><td>' + r.ac +
          '</td><td>' + esc(r.gender || '—') + '</td><td>' + esc(r.partNo ? r.partNo + '/' + r.serialNo : '') + '</td><td>' + esc(r.status || '—') +
          '</td><td>' + esc(r.scannedBy) + '</td></tr>';
      }).join('');
    $('admMore').textContent = l.length > 150 ? 'Showing latest 150 – Excel/PDF have all ' + l.length : '';
  }
  $('admPc').onchange = function () { fillAcFilter(); render(); };
  $('admAc').onchange = render;
  $('admSearch').oninput = function () { renderTable(filtered()); };
  $('admModePc').onclick = function () { mode = 'pc'; this.classList.add('on'); $('admModeAc').classList.remove('on'); render(); };
  $('admModeAc').onclick = function () { mode = 'ac'; this.classList.add('on'); $('admModePc').classList.remove('on'); render(); };

  // ---------------- summary tables (Excel + PDF) ----------------
  function pcTable(list) {
    var g = groupBy(list, function (r) { return r.pc; });
    return Object.keys(g).map(Number).sort(function (a, b) { return a - b; })
      .map(function (k) { var x = g[k]; return [pad(k, 2), PC[k] ? PC[k][1] : '', x.total, x.male, x.female, x.pending + x.other]; });
  }
  function acTable(list) {
    var g = groupBy(list, function (r) { return r.ac; });
    return Object.keys(g).map(Number).sort(function (a, b) { return a - b; })
      .map(function (k) { var x = g[k], a = AC[k]; return [pad(k, 3), a ? a[1] : '', a ? a[3] : '', a ? pad(a[4], 2) : '', x.total, x.male, x.female, x.pending + x.other]; });
  }
  function opTable(list) {
    var g = groupBy(list, function (r) { return r.scannedBy || '—'; });
    return Object.keys(g).sort(function (a, b) { return g[b].total - g[a].total; }).map(function (k) { return [k, g[k].total]; });
  }
  var FORM_HEAD = ['Form 12 No', 'AC No', 'AC Name', 'PC No', 'PC Name', 'Name', 'Reference No', 'EPIC No', 'Mobile', 'Address',
    'Gender', 'Age', 'Part No', 'Serial No', 'ECI Status', 'Remarks', 'Scanned By', 'Scanned At', 'Entry'];
  function formRow(r) {
    return [r.formNo, r.ac, AC[r.ac] ? AC[r.ac][1] : '', r.pc, PC[r.pc] ? PC[r.pc][1] : '', r.name, r.ref, r.epic, r.mobile, r.address,
      r.gender, r.age, r.partNo, r.serialNo, r.status, r.remarks, r.scannedBy, r.scannedAt, r.entry];
  }
  function stamp() { var d = new Date(); return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + '_' + pad(d.getHours(), 2) + pad(d.getMinutes(), 2); }
  function fileBase() {
    var ac = $('admAc').value, pc = $('admPc').value;
    return 'Form12_' + (ac ? 'AC' + pad(ac, 3) : pc ? 'PC' + pad(pc, 2) : 'All') + '_' + stamp();
  }

  // ---------------- Excel (.xlsx, made in the phone) ----------------
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {   // files: [{name, text}] -> Uint8Array (stored, no compression)
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nm, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true);
      c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + data.length;
    });
    var cdSize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    var all = parts.concat(central, [new Uint8Array(e.buffer)]), len = all.reduce(function (s, p) { return s + p.length; }, 0);
    var out = new Uint8Array(len), p = 0; all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); }
  function col(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetXml(aoa, boldRows, widths) {
    var cols = widths ? '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '';
    var body = aoa.map(function (row, r) {
      return '<row r="' + (r + 1) + '">' + row.map(function (v, c) {
        var ref = col(c) + (r + 1), s = boldRows.indexOf(r) >= 0 ? ' s="1"' : '';
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
        if (v === '' || v == null) return '';
        return '<c r="' + ref + '" t="inlineStr"' + s + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      cols + '<sheetData>' + body + '</sheetData></worksheet>';
  }
  function makeXlsx() {
    var list = filtered(), c = count(list), sum = [], bold = [];
    var push = function (r, b) { if (b) bold.push(sum.length); sum.push(r); };
    push(['Form 12 – Election Duty Postal Ballot – Summary'], true);
    push(['Filter', filterText()]); push(['Data at', fetchedAt]); push([]);
    push(['Total forms', c.total], true); push(['Male', c.male]); push(['Female', c.female]); push(['Gender not checked / other', c.pending + c.other]);
    push(['ECI found', c.found]); push(['ECI not found', c.notFound]); push(['AC / name differs', c.differs]); push(['ECI not checked', c.notChecked]); push([]);
    push(['PC-wise'], true); push(['PC No', 'PC Name', 'Forms', 'Male', 'Female', 'Not checked'], true); pcTable(list).forEach(function (r) { push(r); }); push([]);
    push(['AC-wise'], true); push(['AC No', 'AC Name', 'Type', 'PC No', 'Forms', 'Male', 'Female', 'Not checked'], true); acTable(list).forEach(function (r) { push(r); }); push([]);
    push(['Operator-wise'], true); push(['Operator', 'Forms'], true); opTable(list).forEach(function (r) { push(r); });
    var forms = [FORM_HEAD].concat(list.map(formRow));
    var files = [
      { name: '[Content_Types].xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Forms" sheetId="2" r:id="rId2"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', text: sheetXml(sum, bold, [28, 30, 10, 8, 10, 10, 10, 12]) },
      { name: 'xl/worksheets/sheet2.xml', text: sheetXml(forms, [0], [12, 7, 20, 7, 16, 24, 18, 13, 12, 45, 9, 6, 8, 9, 22, 24, 14, 19, 7]) }
    ];
    return new Blob([zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---------------- PDF ----------------
  function chartImage(m, list) {
    var keep = mode; mode = m;
    var cv = document.createElement('canvas'); cv.width = 600; cv.height = 600;
    var items = chartItems(list);
    drawDonut(cv, items, String(list.length), m === 'pc' ? 'forms · PC-wise' : 'forms · AC-wise');
    mode = keep;
    return { img: cv.toDataURL('image/png'), items: items };
  }
  function makePdf() {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) throw new Error('PDF library not loaded – refresh the page');
    var list = filtered(), c = count(list);
    var doc = new J({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    var W = doc.internal.pageSize.getWidth();
    doc.setFillColor(11, 93, 59); doc.rect(0, 0, W, 54, 'F');
    doc.setTextColor(255); doc.setFontSize(18); doc.setFont('helvetica', 'bold');
    doc.text('Form 12 – Election Duty Postal Ballot – Report', 30, 34);
    doc.setTextColor(30); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('Filter: ' + filterText() + '     Data at: ' + fetchedAt + '     Printed: ' + new Date().toLocaleString('en-IN'), 30, 72);
    // tiles
    var t = [['Total forms', c.total], ['Male', c.male], ['Female', c.female], ['Gender not checked', c.pending + c.other],
      ['ECI found', c.found], ['ECI not found', c.notFound], ['AC / name differs', c.differs], ['ECI not checked', c.notChecked]];
    t.forEach(function (it, i) {
      var x0 = 30 + i * ((W - 60) / 8), w = (W - 60) / 8 - 6;
      doc.setFillColor(240, 245, 242); doc.roundedRect(x0, 84, w, 44, 4, 4, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(11, 93, 59); doc.text(String(it[1]), x0 + w / 2, 104, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(60); doc.text(it[0], x0 + w / 2, 120, { align: 'center' });
    });
    // two donuts with legends
    [['pc', 30], ['ac', W / 2 + 10]].forEach(function (z) {
      var ch = chartImage(z[0], list);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(30);
      doc.text(z[0] === 'pc' ? 'PC-wise' : 'AC-wise', z[1], 150);
      doc.addImage(ch.img, 'PNG', z[1], 158, 170, 170);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      ch.items.slice(0, 16).forEach(function (it, i) {
        var y = 166 + i * 11.5;
        var rgb = [parseInt(it.color.substr(1, 2), 16), parseInt(it.color.substr(3, 2), 16), parseInt(it.color.substr(5, 2), 16)];
        doc.setFillColor(rgb[0], rgb[1], rgb[2]); doc.rect(z[1] + 180, y - 7, 8, 8, 'F');
        doc.setTextColor(30); doc.text(it.label + '  –  ' + it.value, z[1] + 192, y);
      });
    });
    var head = { fillColor: [11, 93, 59], textColor: 255, fontStyle: 'bold' };
    doc.autoTable({ startY: 345, head: [['PC No', 'PC Name', 'Forms', 'Male', 'Female', 'Not checked']], body: pcTable(list),
      theme: 'grid', headStyles: head, styles: { fontSize: 8, cellPadding: 3 }, margin: { left: 30, right: W / 2 + 5 } });
    var y1 = doc.lastAutoTable.finalY;
    doc.autoTable({ startY: 345, head: [['Operator', 'Forms']], body: opTable(list),
      theme: 'grid', headStyles: head, styles: { fontSize: 8, cellPadding: 3 }, margin: { left: W / 2 + 10, right: 30 } });
    doc.addPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(30); doc.text('AC-wise', 30, 36);
    doc.autoTable({ startY: 44, head: [['AC No', 'AC Name', 'Type', 'PC No', 'Forms', 'Male', 'Female', 'Not checked']], body: acTable(list),
      theme: 'grid', headStyles: head, styles: { fontSize: 8, cellPadding: 3 }, margin: { left: 30, right: 30 } });
    doc.addPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Forms (' + list.length + ')', 30, 36);
    doc.autoTable({ startY: 44,
      head: [['Form No', 'Name', 'EPIC', 'AC', 'Gender', 'Age', 'Mobile', 'Address', 'Part', 'Sr', 'ECI status', 'By', 'Scanned at']],
      body: list.map(function (r) { return [r.formNo, r.name, r.epic, r.ac, r.gender, r.age, r.mobile, r.address, r.partNo, r.serialNo, r.status, r.scannedBy, r.scannedAt]; }),
      theme: 'grid', headStyles: head, styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
      columnStyles: { 7: { cellWidth: 160 } }, margin: { left: 20, right: 20 } });
    var pages = doc.internal.getNumberOfPages();
    for (var i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text('Page ' + i + ' of ' + pages, W - 30, doc.internal.pageSize.getHeight() - 14, { align: 'right' }); }
    return doc.output('blob');
  }

  // ---------------- save / share ----------------
  function toB64(blob) {
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); });
  }
  function deliver(blob, name, mime, toWhatsApp) {
    if (window.Native && window.Native.saveFile) {
      toB64(blob).then(function (b64) { if (toWhatsApp) window.Native.shareFile(b64, name, mime, true); else window.Native.saveFile(b64, name, mime); });
      return;
    }
    var file = new File([blob], name, { type: mime });
    if (toWhatsApp && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(function () { });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    if (toWhatsApp) alert('File saved in Downloads. Attach it in WhatsApp.');
  }
  function summaryText() {
    var list = filtered(), c = count(list);
    var lines = ['*Form 12 – Postal Ballot (Election Duty)*', filterText() + ' · ' + fetchedAt, '',
      'Total forms: *' + c.total + '*', 'Male: ' + c.male + ' · Female: ' + c.female + ' · Not checked: ' + (c.pending + c.other),
      'ECI found: ' + c.found + ' · Not found: ' + c.notFound + ' · Differs: ' + c.differs, ''];
    lines.push(mode === 'pc' && !$('admAc').value ? '*PC-wise*' : '*AC-wise*');
    (mode === 'pc' && !$('admAc').value ? pcTable(list).map(function (r) { return r[0] + ' ' + r[1] + ': ' + r[2] + ' (M ' + r[3] + ', F ' + r[4] + ')'; })
      : acTable(list).map(function (r) { return r[0] + ' ' + r[1] + ': ' + r[4] + ' (M ' + r[5] + ', F ' + r[6] + ')'; }))
      .forEach(function (l) { lines.push(l); });
    return lines.join('\n');
  }
  function busy(btn, fn) {
    var t = btn.textContent; btn.textContent = '…'; btn.disabled = true;
    setTimeout(function () { try { fn(); } catch (e) { alert(e.message); } btn.textContent = t; btn.disabled = false; }, 30);
  }
  var XMIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  $('admXls').onclick = function () { var b = this; busy(b, function () { deliver(makeXlsx(), fileBase() + '.xlsx', XMIME, false); }); };
  $('admPdf').onclick = function () { var b = this; busy(b, function () { deliver(makePdf(), fileBase() + '.pdf', 'application/pdf', false); }); };
  $('admWaXls').onclick = function () { var b = this; busy(b, function () { deliver(makeXlsx(), fileBase() + '.xlsx', XMIME, true); }); };
  $('admWaPdf').onclick = function () { var b = this; busy(b, function () { deliver(makePdf(), fileBase() + '.pdf', 'application/pdf', true); }); };
  $('admWaText').onclick = function () {
    var t = summaryText();
    if (window.Native && window.Native.shareText) window.Native.shareText(t, true);
    else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  };

  // test hook (not used by the page)
  window.F12Admin._test = { setRows: function (r, at) { rows = r; fetchedAt = at || ''; $('admLogin').classList.add('hide'); $('admMain').classList.remove('hide'); render(); }, makeXlsx: makeXlsx, makePdf: makePdf, summaryText: summaryText };
})();
