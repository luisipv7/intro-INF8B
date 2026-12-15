/* Estação 1 – A viagem da requisição */
import { V, esc } from './util3d.js';
import { TOKENS, STATUS, LAYERS, diasEntre } from './api.js';
import { LX } from './world.js';
import { codeTabs, bindTabs, hl } from './hl.js';

const MODELOS = [
  { t: 'GET /itens', m: 'GET', p: '/itens', tok: 'nenhum' },
  { t: 'GET ?status=disponivel', m: 'GET', p: '/itens?status=disponivel', tok: 'nenhum' },
  { t: 'GET /itens/99', m: 'GET', p: '/itens/99', tok: 'nenhum' },
  { t: 'POST /itens', m: 'POST', p: '/itens', tok: 'admin', b: { nome: 'Mesa de som', valor_diaria: 60 } },
  { t: 'POST /locacoes', m: 'POST', p: '/locacoes', tok: 'ana', b: { item_id: 1, data_inicio: '2026-03-01', data_fim: '2026-03-08' } },
  { t: 'GET /locacoes', m: 'GET', p: '/locacoes', tok: 'ana' },
  { t: 'PUT /itens/4', m: 'PUT', p: '/itens/4', tok: 'admin', b: { nome: 'Câmera', valor_diaria: 150, status: 'disponivel' } },
  { t: 'DELETE /itens/2', m: 'DELETE', p: '/itens/2', tok: 'admin' },
  { t: 'PATCH devolução', m: 'PATCH', p: '/locacoes/1/devolucao', tok: 'ana', b: { data_devolucao: '2026-03-13' }, flag: 'devolucao' }
];

export class Est1 {
  constructor(app) { this.app = app; this.id = '1'; this.req = { m: 'GET', p: '/itens', tok: 'nenhum', b: '' }; this.dbModo = 'mongo'; }
  enter() { this.app.world.setBeacon(null, false); this.render(); this.reframe(true); }
  exit() { this.app.world.skip(); }
  reframe(now) { this.app.flyTo(V(-8, 2, 4), V(-8, 150, 262), now ? 0.01 : 0.9); }
  pickables() { return Object.values(this.app.world.b); }
  hoverText(o) { const l = o.userData.layer; return l ? this.app.D.camadas[l].nome + ' (clique)' : null; }
  onPick(o) { const l = o.userData.layer; if (l) this.inspect(l); }

  render() {
    const A = this.app, D = A.D, r = this.req, P = A.prog;
    const mods = MODELOS.filter(m => !m.flag || A.api.flags[m.flag]);
    A.panel('<h2>🏗️ Estação 1 – A viagem da requisição</h2>' +
      '<details class="intro"><summary>O que observar</summary><p>Toda requisição atravessa as mesmas camadas. Se algo dá errado, ela <b>volta da camada que barrou</b>, com o código de status que diz de quem é a culpa: <b>4xx</b> = quem pediu errou, <b>5xx</b> = o servidor errou. Clique em qualquer prédio para ver o código em NestJS e o equivalente em FastAPI.</p></details>' +
      '<div class="chips2">' + mods.map((m, i) => '<button class="mini" data-act="modelo" data-i="' + MODELOS.indexOf(m) + '">' + esc(m.t) + '</button>').join('') + '</div>' +
      '<div class="reqbox"><div class="reqline"><select id="rqM">' + ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => '<option' + (m === r.m ? ' selected' : '') + '>' + m + '</option>').join('') + '</select><input id="rqP" value="' + esc(r.p) + '" spellcheck="false"></div>' +
      '<label class="small">Authorization <select id="rqT">' + Object.entries(TOKENS).map(([k, v]) => '<option value="' + k + '"' + (k === r.tok ? ' selected' : '') + '>' + esc(v.nome) + '</option>').join('') + '</select></label>' +
      '<textarea id="rqB" rows="4" spellcheck="false" placeholder="Corpo JSON (POST, PUT, PATCH)">' + esc(r.b) + '</textarea>' +
      '<div class="btns"><button class="pri" data-act="enviar">Enviar ▶</button><button data-act="rapido" class="' + (A.world.speed > 1 ? 'on' : '') + '">⏩ Rápido</button><button data-act="resetdb">↺ Reiniciar banco</button></div></div>' +
      '<div id="resp"></div><div id="trace"></div>' +
      '<h4>Banco de dados</h4><div class="seg"><button data-act="db" data-m="mongo"' + (this.dbModo === 'mongo' ? ' class="on"' : '') + '>MongoDB (empresa)</button><button data-act="db" data-m="sql"' + (this.dbModo === 'sql' ? ' class="on"' : '') + '>PostgreSQL (curso)</button></div><div id="qry" class="small muted">A última consulta aparece aqui.</div>' +
      '<h4>Desafios <span class="pill' + (P.e1.size === D.desafios.length ? ' ok' : '') + '">' + P.e1.size + '/' + D.desafios.length + '</span></h4>' +
      '<div>' + D.desafios.map(d => '<div class="chk ' + (P.e1.has(d.id) ? 'ok' : '') + '"><span class="ic">' + (P.e1.has(d.id) ? '✔' : '○') + '</span><div><b>' + esc(d.t) + '</b><small>' + esc(d.dica) + '</small></div></div>').join('') + '</div>');
    const B = document.getElementById('rqB');
    B.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) this.act('enviar'); });
    document.getElementById('rqP').addEventListener('keydown', e => { if (e.key === 'Enter') this.act('enviar'); });
    this.showBody(); document.getElementById('rqM').onchange = () => this.showBody();
    if (this.last) this.showResult(this.last, true);
  }
  showBody() { const m = document.getElementById('rqM').value; document.getElementById('rqB').hidden = ['GET', 'DELETE'].includes(m); }
  readForm() { this.req = { m: document.getElementById('rqM').value, p: document.getElementById('rqP').value.trim(), tok: document.getElementById('rqT').value, b: document.getElementById('rqB').value }; }

  act(a, b) {
    const A = this.app, W = A.world;
    if (a === 'modelo') {
      const m = MODELOS[+b.dataset.i]; this.req = { m: m.m, p: m.p, tok: m.tok, b: m.b ? JSON.stringify(m.b, null, 2) : '' }; this.render();
    } else if (a === 'enviar') {
      if (W.anim) { W.skip(); }
      this.readForm(); const r = this.req;
      if (!r.p.startsWith('/')) { A.toast('O caminho começa com / (ex.: /itens)', 'warn'); return; }
      const res = A.api.handle({ method: r.m, path: r.p, token: r.tok, body: ['GET', 'DELETE'].includes(r.m) ? '' : r.b });
      this.last = { req: { ...r }, res }; this.shown = 0;
      A.prog.log.push(r.m + ' ' + r.p + ' → ' + res.status);
      W.laptop(r.m + ' ' + r.p.slice(0, 26), TOKENS[r.tok].jwt ? 'Authorization: Bearer ' + TOKENS[r.tok].jwt.slice(0, 18) + '…' : 'sem token');
      document.getElementById('resp').innerHTML = '<div class="card small muted">⏳ A requisição está viajando…</div>'; document.getElementById('trace').innerHTML = '';
      W.send(res, r.m + ' ' + r.p.split('?')[0].slice(0, 22), (i) => this.stepShown(i), () => this.finish());
    } else if (a === 'rapido') { W.speed = W.speed > 1 ? 1 : 4; b.classList.toggle('on', W.speed > 1); }
    else if (a === 'resetdb') { A.api.reset(); W.drawDb(A.api.db, this.dbModo); A.toast('Banco reiniciado com os dados de exemplo.', 'info'); }
    else if (a === 'db') { this.dbModo = b.dataset.m; document.querySelectorAll('[data-act=db]').forEach(x => x.classList.toggle('on', x === b)); W.drawDb(A.api.db, this.dbModo); this.showQuery(); }
    else if (a === 'layer') this.inspect(b.dataset.l);
  }
  stepShown(i) { this.shown = i + 1; this.renderTrace(); }
  renderTrace() {
    const el = document.getElementById('trace'); if (!el || !this.last) return;
    const T = this.last.res.trace.slice(0, this.shown);
    el.innerHTML = '<div class="trace">' + T.map((s, i) => '<div class="tr ' + (s.ok ? '' : 'bad') + '"><button class="mini" data-act="layer" data-l="' + s.layer + '">' + esc(this.app.D.camadas[s.layer].nome) + '</button><span>' + (s.ok ? '' : '✖ ') + esc(s.note) + '</span></div>').join('') + '</div>';
    el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.act(b.dataset.act, b));
  }
  finish() {
    const A = this.app, { req, res } = this.last;
    this.showResult(this.last);
    if (res.changed || res.status < 300) A.world.drawDb(A.api.db, this.dbModo, res.body && res.body.id && res.changed === 'itens' ? res.body.id : null);
    this.check(req, res);
  }
  showResult(L, again) {
    const res = L.res, el = document.getElementById('resp'); if (!el) return;
    const st = res.status, cls = st < 300 ? 'ok' : st < 500 ? 'warn' : 'bad';
    el.innerHTML = '<div class="card ' + cls + '"><div class="kv3"><span class="status s' + cls + '">' + st + ' ' + (STATUS[st] || '') + '</span><span class="muted">' + res.ms.toLocaleString('pt-BR') + ' ms</span></div>' +
      (res.body === null ? '<small class="muted">(sem corpo: 204 No Content)</small>' : '<pre class="code hl small">' + hl(JSON.stringify(res.body, null, 2)) + '</pre>') +
      (res.failAt ? '<small>Barrado em: <b>' + esc(this.app.D.camadas[res.failAt].nome) + '</b>' + (st >= 500 ? ' – erro do servidor (bug!)' : ' – erro de quem pediu') + '</small>' : '') + '</div>';
    if (again) { this.shown = res.trace.length; this.renderTrace(); }
    this.showQuery();
  }
  showQuery() {
    const el = document.getElementById('qry'); const q = this.last?.res.db; if (!el || !q) return;
    el.innerHTML = 'Consulta executada:<pre class="code hl small">' + hl(this.dbModo === 'mongo' ? q.mongo : q.sql) + '</pre>';
  }
  check(req, res) {
    const A = this.app, P = A.prog, p = req.p.split('?')[0].replace(/\/+$/, ''), qs = req.p.split('?')[1] || '';
    const ok = [];
    if (req.m === 'GET' && p === '/itens' && !qs && res.status === 200) ok.push('d1');
    if (req.m === 'GET' && p === '/itens' && /status=disponivel/.test(qs) && res.status === 200) ok.push('d2');
    if (req.m === 'GET' && /^\/itens\/\d+$/.test(p) && res.status === 404) ok.push('d3');
    if (req.m === 'POST' && p === '/itens' && res.status === 401) ok.push('d4');
    if (req.m === 'POST' && p === '/itens' && res.status === 422 && /valor_diaria/.test(JSON.stringify(res.body))) ok.push('d5');
    if (req.m === 'POST' && p === '/itens' && res.status === 201) ok.push('d6');
    if (req.m === 'POST' && p === '/locacoes' && res.status === 409) ok.push('d7');
    if (req.m === 'POST' && p === '/locacoes' && res.status === 201 && diasEntre(res.body.data_inicio, res.body.data_fim) >= 7) ok.push('d8');
    const novos = ok.filter(d => !P.e1.has(d));
    novos.forEach(d => P.e1.add(d));
    if (novos.length) { A.toast('🏅 Desafio concluído: ' + esc(A.D.desafios.find(d => d.id === novos[0]).t), 'ok'); this.render(); }
    if (P.e1.size === A.D.desafios.length && novos.length) A.toast('🎉 Estação 1 completa! Siga para a Estação 2.', 'ok', 5000);
  }
  inspect(l) {
    const C = this.app.D.camadas[l];
    this.app.modal('<h2>' + esc(C.nome) + '</h2><p>' + esc(C.o) + '</p>' + (C.nest ? codeTabs(C.nest, C.fast, 'ct_' + l) : '') +
      (l === 'banco' ? '<p class="small muted">Troque a visão no painel (MongoDB × PostgreSQL) e veja o mesmo dado como documento ou como linha de tabela.</p>' : '') +
      '<div class="btns"><button class="pri" data-close>Fechar</button></div>', true);
    bindTabs(document.getElementById('modal'));
    const W = this.app.world; W.hl(l, 'on'); setTimeout(() => W.hl(l, null), 1500);
  }
}
