/* Estação 4 – Plantão: logs, reprodução, causa, correção, teste de regressão e deploy */
import { V, esc } from './util3d.js';
import { ApiSim, STATUS } from './api.js';
import { LX } from './world.js';
import { hl } from './hl.js';

const ETAPAS = ['Alerta', 'Logs', 'Reproduzir', 'Causa', 'Correção', 'Teste', 'Deploy'];
const PISTA = {
  erro500: { ERROR: 'Stack trace: o erro estoura em diasEntre(), chamada por LocacoesService.devolver(). Algo chegou "undefined" até o service.', WARN: 'Repare nos corpos: body={} e body={"data": …}. Falta (ou está com nome errado) o campo data_devolucao. Mesmo assim passou da validação…', INFO: 'Linha normal: a rota responde 200 quando o corpo vem certo.' },
  lento: { WARN: 'COLLSCAN = o banco varreu a coleção inteira (2 milhões de documentos) para devolver 14. Isso é falta de índice.', INFO: 'A requisição está lenta, mas a linha não diz por quê. Procure a linha da consulta.', ERROR: '' }
};

export class Est4 {
  constructor(app) { this.app = app; this.id = '4'; this.inc = null; this.st = {}; this.mt = 0; }
  enter() { this.render(); this.reframe(true); }
  exit() { this.app.world.skip(); }
  reframe(now) { this.app.flyTo(V(10, 20, -20), V(0, 105, 160), now ? 0.01 : 0.9); }
  get I() { return this.app.D.plantao.incidentes.find(i => i.id === this.inc); }
  get S() { return this.st[this.inc]; }
  pickables() { return this.inc && this.S.k === 3 ? Object.values(this.app.world.b) : []; }
  hoverText(o) { const l = o.userData.layer; return l ? this.app.D.camadas[l].nome + ' — é aqui a causa?' : null; }
  onPick(o) { const l = o.userData.layer; if (l) this.causa(l); }

  abrir(id) {
    const A = this.app; this.inc = id;
    if (!this.st[id]) this.st[id] = { k: 0, logF: 'todos', res: {} };
    const S = this.S;
    if (!S.resolvido) {
      if (id === 'erro500') { if (!A.api.flags.devolucao) { A.api.flags.devolucao = true; A.world.drawRoutes(); A.toast('A funcionalidade de devolução (Estação 2) foi para produção.', 'info'); } A.api.flags.bugDevolucao = true; A.world.setBeacon('service', true); }
      else { A.api.flags.lento = true; A.api.flags.indice = false; A.world.setBeacon('banco', true); }
    } else A.world.setBeacon(null, false);
    this.render();
  }
  render() {
    const A = this.app, D = A.D.plantao, P = A.prog;
    let h = '<h2>🚨 Estação 4 – Plantão</h2><p class="small muted">Você está de plantão. Os alertas chegam pelo Azure Application Insights. Investigue como no trabalho de verdade: <b>ler os logs → reproduzir → achar a causa → corrigir → escrever o teste de regressão → fazer o deploy</b>.</p>' +
      '<div class="seg">' + D.incidentes.map(i => '<button data-act="inc" data-id="' + i.id + '"' + (this.inc === i.id ? ' class="on"' : '') + '>' + esc(i.titulo) + (P.e4.has(i.id) ? ' ✔' : '') + '</button>').join('') + '</div>';
    if (!this.inc) h += '<div class="card small">Escolha um alerta para começar. Dica: comece pelo erro 500.</div>';
    else {
      const I = this.I, S = this.S, k = S.k;
      h += '<div class="steps4">' + ETAPAS.map((e, j) => '<span class="' + (j < k || S.resolvido ? 'ok' : j === k ? 'now' : '') + '">' + e + '</span>').join('') + '</div>';
      h += '<div class="card ' + (S.resolvido ? 'ok' : 'bad') + ' small"><b>' + (S.resolvido ? '✔ Resolvido. ' : '🔔 ') + '</b>' + esc(I.alerta) + '</div>';
      if (k === 0) h += '<p>Antes de mexer em qualquer código: o que os logs dizem?</p><div class="btns"><button class="pri" data-act="k" data-k="1">Abrir os logs ▶</button></div>';
      if (k >= 1) {
        h += '<h4>Logs (Application Insights)</h4><div class="seg">' + ['todos', 'ERROR', 'WARN'].map(f => '<button data-act="filtro" data-f="' + f + '"' + (S.logF === f ? ' class="on"' : '') + '>' + f + '</button>').join('') + '</div>' +
          '<div class="logs">' + I.logs.map(([lv, t, m], j) => '<div class="' + lv + (S.logF !== 'todos' && S.logF !== lv ? ' hide' : '') + '" data-log="' + j + '" style="cursor:pointer">' + t + ' ' + lv + '  ' + esc(m) + '</div>').join('') + '</div>' +
          (k === 1 ? '<p class="small">👆 Clique na linha que mais ajuda a entender o problema.</p>' : '') + (S.logFb ? '<div class="card small ' + (S.logOk ? 'ok' : '') + '">' + esc(S.logFb) + '</div>' : '') +
          (k === 1 && S.logOk ? '<div class="btns"><button class="pri" data-act="k" data-k="2">Reproduzir o problema ▶</button></div>' : '');
      }
      if (k >= 2) h += this.passo('Reproduzir', 'Qual requisição reproduz o problema em homologação?', I.reproduzir, 'rep', k === 2) + (S.repRes ? this.mini(S.repRes) : '');
      if (k >= 3) {
        h += '<h4>Causa</h4><p class="small">Em qual camada está a <b>causa</b>? Clique no prédio na cidade 3D ou escolha abaixo.</p>' +
          '<div class="chips2">' + ['controller', 'guard', 'validacao', 'service', 'repository', 'banco'].map(l => '<button class="mini' + (S.causa === l ? (l === I.camada ? ' on' : '') : '') + '" data-act="causa" data-l="' + l + '"' + (k > 3 ? ' disabled' : '') + '>' + esc(A.D.camadas[l].nome) + '</button>').join('') + '</div>' +
          (S.causaFb ? '<div class="card small ' + (S.causa === I.camada ? 'ok' : 'bad') + '">' + esc(S.causaFb) + '</div>' : '');
        if (k > 3 || S.causa === I.camada) h += '<pre class="code hl small">' + hl(I.codigoBug) + '</pre>';
        if (k === 3 && S.causa === I.camada) h += '<div class="btns"><button class="pri" data-act="k" data-k="4">Escolher a correção ▶</button></div>';
      }
      if (k >= 4) h += this.passo('Correção', 'Qual correção ataca a causa (e não só o sintoma)?', I.correcoes, 'cor', k === 4);
      if (k >= 5) h += this.passo('Teste de regressão', 'Que teste garante que o problema não volta?', I.testes, 'tst', k === 5);
      if (k >= 6) {
        h += '<h4>Deploy</h4><p class="small">O pipeline roda os testes antes de publicar. Se algum falhar, nada vai para produção.</p>' +
          (S.resolvido ? '<div class="done">✔ Em produção. ' + (I.id === 'erro500' ? 'A taxa de erros 5xx voltou a ~0% e o corpo vazio agora recebe 422.' : 'A latência p95 voltou para ~110 ms.') + '</div>' + (S.depois ? this.mini(S.depois) : '')
            : '<div class="btns"><button class="pri" data-act="deploy"' + (this.deploying ? ' disabled' : '') + '>🚀 git push e acompanhar o pipeline</button></div>');
      }
    }
    h += '<details><summary>Perguntas para fixação</summary><ol>' + D.fixacao.map(q => '<li>' + esc(q) + '</li>').join('') + '</ol></details>';
    A.panel(h);
    const S0 = this.inc && this.S;
    if (S0 && S0.k !== this.lastK) { this.lastK = S0.k; const hs = document.querySelectorAll('#panel h4'); const last = hs[hs.length - 1]; if (S0.k > 1 && last) document.getElementById('panel').scrollTop = last.offsetTop - 80; }
    document.querySelectorAll('[data-log]').forEach(el => el.onclick = () => this.log(+el.dataset.log));
  }
  passo(tit, perg, ops, key, ativo) {
    const S = this.S, r = S.res[key];
    return '<h4>' + tit + '</h4><p class="small">' + esc(perg) + '</p><div class="opts">' + ops.map((o, j) => '<button data-act="op" data-key="' + key + '" data-j="' + j + '"' + (!ativo || r?.ok ? ' disabled' : '') + (r && r.j === j ? ' class="' + (o.ok ? 'pass' : 'fail') + '"' : '') + '>' + esc(o.t) + '</button>').join('') + '</div>' +
      (r ? '<div class="card small ' + (ops[r.j].ok ? 'ok' : 'bad') + '">' + esc(ops[r.j].f) + '</div>' : '');
  }
  mini(res) { const st = res.status, c = st < 300 ? 'ok' : st < 500 ? 'warn' : 'bad'; return '<div class="card ' + c + ' small"><span class="status s' + c + '">' + st + ' ' + (STATUS[st] || '') + '</span> · ' + res.ms.toLocaleString('pt-BR') + ' ms<pre class="code hl small">' + hl(JSON.stringify(res.body, null, 1).slice(0, 300)) + '</pre></div>'; }
  log(j) {
    const S = this.S, I = this.I, [lv] = I.logs[j]; if (S.k !== 1) return;
    const txt = PISTA[I.id][lv] || 'Essa linha não ajuda muito.';
    const ok = (I.id === 'erro500' && (lv === 'ERROR' || lv === 'WARN')) || (I.id === 'lento' && lv === 'WARN');
    S.logFb = txt; if (ok) S.logOk = true; this.render();
  }
  causa(l) {
    const S = this.S, I = this.I; if (S.k !== 3) return;
    S.causa = l;
    if (l === I.camada) { S.causaFb = I.camadaFb; this.app.world.setBeacon(l, true); }
    else S.causaFb = (I.id === 'erro500' && l === 'service') ? 'O erro APARECE no service, mas por que chegou até ele um corpo sem data_devolucao? Quem deveria ter barrado?' : 'Não é aqui. Releia a pista dos logs: ' + (I.id === 'erro500' ? 'que tipo de dado chegou?' : 'o que o banco fez para responder?');
    this.render();
  }
  act(a, b) {
    const A = this.app, S = this.S, I = this.I;
    if (a === 'inc') return this.abrir(b.dataset.id);
    if (a === 'k') { S.k = +b.dataset.k; this.render(); return; }
    if (a === 'filtro') { S.logF = b.dataset.f; this.render(); return; }
    if (a === 'causa') return this.causa(b.dataset.l);
    if (a === 'op') {
      const key = b.dataset.key, j = +b.dataset.j, ops = key === 'rep' ? I.reproduzir : key === 'cor' ? I.correcoes : I.testes, o = ops[j];
      S.res[key] = { j, ok: o.ok };
      if (o.ok) {
        if (key === 'rep') { S.repRes = this.reproduzir(false); S.k = 3; A.toast('Reproduzido em homologação.', 'info'); }
        if (key === 'cor') S.k = 5;
        if (key === 'tst') S.k = 6;
      }
      this.render(); return;
    }
    if (a === 'deploy') return this.deploy();
  }
  reproduzir(corrigido) {
    const api = new ApiSim(); api.flags.devolucao = true;
    if (this.inc === 'erro500') { api.flags.bugDevolucao = !corrigido; return api.handle({ method: 'PATCH', path: '/locacoes/1/devolucao', token: 'ana', body: '{}' }); }
    api.flags.lento = !corrigido; api.flags.indice = corrigido; const r = api.handle({ method: 'GET', path: '/locacoes', token: 'ana' }); if (corrigido) r.ms = 108; return r;
  }
  deploy() {
    const A = this.app, W = A.world, S = this.S, steps = A.D.plantao.pipeline;
    this.deploying = true; this.render();
    A.flyTo(V(-223, 4, -20), V(-223, 80, 118));
    W.pipePads.forEach(p => p.material.emissive.set(0x000000)); W.commit.visible = true; W.commit.position.x = -128;
    let i = 0;
    const next = () => {
      if (this.app.cur !== this) { this.deploying = false; return; }
      W.pipePads[i].material.emissive.set(0x2ea043); W.commit.position.x = -128 + i * 22;
      if (i === 2) A.toast(this.inc === 'erro500' ? 'CI: 25 testes Jest passaram ✔ (inclui o novo teste de regressão)' : 'CI: testes Jest ✔ · teste de carga ✔ (p95 = 98 ms com 2 milhões de registros)', 'ok', 2500);
      i++;
      if (i < steps.length) setTimeout(next, 750);
      else setTimeout(() => {
        W.commit.visible = false; this.deploying = false; S.resolvido = true; A.prog.e4.add(this.inc);
        if (this.inc === 'erro500') A.api.flags.bugDevolucao = false; else { A.api.flags.lento = false; A.api.flags.indice = true; }
        W.setBeacon(null, false); S.depois = this.reproduzir(true);
        A.toast('🚀 Em produção! Acompanhe o painel de monitoramento voltar ao normal.', 'ok', 4500);
        this.reframe(); this.render();
      }, 700);
    };
    setTimeout(next, 900);
  }
  tick(dt) {
    this.mt += dt; if (this.mt < 0.5) return; this.mt = 0;
    const A = this.app, W = A.world, s500 = this.st.erro500, sl = this.st.lento;
    const err = s500 && !s500.resolvido ? 15 + Math.random() * 5 : 0.2 + Math.random() * 0.3;
    const lat = sl && !sl.resolvido ? 4500 + Math.random() * 500 : 105 + Math.random() * 25;
    const disp = 100 - err * 0.12 - (lat > 1000 ? 0.4 : 0);
    W.pushMetric({ rpm: 210 + Math.random() * 40, err, lat, disp });
    W.drawDash(s500 && !s500.resolvido ? '5xx em PATCH /locacoes/{id}/devolucao' : sl && !sl.resolvido ? 'p95 de GET /locacoes acima de 4 s' : null);
  }
}
