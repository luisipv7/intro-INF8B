/* Estação 2 – Nova funcionalidade: devolução com multa */
import { V, esc } from './util3d.js';
import { LX } from './world.js';
import { codeTabs, bindTabs } from './hl.js';

const CAMADAS = [['controller', 'Controller / Rota'], ['validacao', 'Validação (DTO)'], ['service', 'Service'], ['repository', 'Repository']];

export class Est2 {
  constructor(app) { this.app = app; this.id = '2'; this.i = 0; this.res = {}; this.erros = 0; }
  enter() { this.app.world.setBeacon(null, false); this.render(); this.reframe(true); }
  exit() {}
  reframe(now) { this.app.flyTo(V(LX.service - 14, 14, 18), V(LX.service - 30, 62, 120), now ? 0.01 : 0.9); }

  render() {
    const A = this.app, F = A.D.feature, P = F.passos, i = this.i, p = P[i], fim = i >= P.length;
    let body = '';
    if (!fim) {
      const r = this.res[p.id];
      if (p.tipo === 'match') {
        body = '<h4>' + (i + 1) + '. ' + esc(p.titulo) + '</h4><p>' + esc(p.pergunta) + '</p><div class="match">' + p.itens.map((it, j) => '<span>' + esc(it.t) + '</span><select id="mt' + j + '"><option value="">— camada —</option>' + CAMADAS.map(([v, n]) => '<option value="' + v + '">' + n + '</option>').join('') + '</select>').join('') + '</div>' +
          '<div class="btns"><button class="pri" data-act="match">Conferir</button></div><div id="fb"></div>';
      } else {
        body = '<h4>' + (i + 1) + '. ' + esc(p.titulo) + '</h4><p>' + esc(p.pergunta) + '</p><div class="opts">' + p.ops.map((o, j) => '<button data-act="op" data-j="' + j + '"' + (r?.ok ? ' disabled' : '') + (r && r.j === j ? ' class="' + (o.ok ? 'pass' : 'fail') + '"' : '') + '>' + (o.t.includes('\n') ? '<span class="pre">' + esc(o.t) + '</span>' : esc(o.t)) + '</button>').join('') + '</div><div id="fb">' + (r ? this.fbHTML(p.ops[r.j]) : '') + '</div>';
      }
    } else {
      body = '<div class="done">🎉 Funcionalidade desenhada! ' + (this.erros ? this.erros + ' tentativa(s) errada(s) no caminho, faz parte.' : 'Sem nenhum erro!') + '</div>' +
        (A.api.flags.devolucao ? '<div class="card ok small">✔ Rota <code>PATCH /locacoes/{id}/devolucao</code> publicada. Teste na Estação 1 (modelo "PATCH devolução") e escreva os testes na Estação 3.</div><div class="btns"><button data-act="ir1">Ir para a Estação 1 ▶</button><button class="pri" data-act="ir3">Estação 3 ▶</button></div>'
          : '<div class="btns"><button class="pri" data-act="publicar">🚀 Publicar a rota na API</button></div>') +
        '<h4>O código da funcionalidade</h4><p class="small muted">O mesmo desenho nas duas tecnologias. Na aula 2 começamos a escrever a versão FastAPI.</p>' + codeTabs(F.codigoNest, F.codigoFast, 'ct_feat') +
        '<div class="btns"><button data-act="baixar" data-l="ts">⬇ devolucao.ts</button><button data-act="baixar" data-l="py">⬇ devolucao.py</button><button data-act="refazer">↺ Refazer</button></div>';
    }
    A.panel('<h2>🧩 Estação 2 – Nova funcionalidade</h2>' +
      '<div class="quote">"' + esc(F.pedido) + '"<small>— ' + esc(F.quem) + '</small></div>' +
      '<p class="small muted">Requisito de negócio é conversa; requisito técnico é decisão. Transforme o pedido em funcionalidade, uma decisão de cada vez. Cada acerto vira um bloco da nova funcionalidade na cidade da API.</p>' +
      '<div class="steps4">' + P.map((s, k) => '<span class="' + (k < i ? 'ok' : k === i ? 'now' : '') + '">' + esc(s.bloco) + '</span>').join('') + '</div>' + body);
    if (fim) bindTabs(document.getElementById('panel'));
  }
  fbHTML(o) { return '<div class="card ' + (o.ok ? 'ok' : 'bad') + ' small"><b>' + (o.ok ? '✔ ' : '✖ ') + '</b>' + esc(o.f) + '</div>' + (o.ok ? '<div class="btns"><button class="pri" data-act="prox">Próxima decisão ▶</button></div>' : ''); }

  ok(p) {
    const A = this.app; A.world.addFeatureBlock(p.bloco, this.i); A.prog.e2 = Math.max(A.prog.e2, this.i + 1);
  }
  act(a, b) {
    const A = this.app, F = A.D.feature, p = F.passos[this.i];
    if (a === 'op') {
      const j = +b.dataset.j, o = p.ops[j]; this.res[p.id] = { j, ok: o.ok };
      if (o.ok) this.ok(p); else this.erros++;
      this.render();
    } else if (a === 'prox') { this.i++; this.render(); }
    else if (a === 'match') {
      let certos = 0; const fb = [];
      p.itens.forEach((it, j) => { const v = document.getElementById('mt' + j).value; const s = document.getElementById('mt' + j); s.style.borderColor = v === it.ok ? '#2ea043' : '#da3633'; if (v === it.ok) certos++; else if (v) fb.push('"' + it.t + '" não fica em ' + CAMADAS.find(c => c[0] === v)[1] + '.'); });
      const el = document.getElementById('fb');
      if (certos === p.itens.length) {
        this.ok(p); el.innerHTML = '<div class="card ok small">✔ Isso: o controller só recebe, a validação barra dado ruim, o service decide e o repository conversa com o banco. Cada camada pode ser testada e trocada sem quebrar as outras.</div><div class="btns"><button class="pri" data-act="prox">Concluir ▶</button></div>';
        el.querySelector('[data-act]').onclick = () => this.act('prox');
        p.itens.forEach((it, j) => { const w = A.world; w.hl(it.ok, 'ok'); }); setTimeout(() => A.world.clearHL(), 2500);
      } else { this.erros++; el.innerHTML = '<div class="card bad small">' + certos + ' de ' + p.itens.length + ' no lugar certo. ' + esc(fb.join(' ')) + '</div>'; }
    } else if (a === 'publicar') {
      A.api.flags.devolucao = true; A.world.drawRoutes();
      A.world.hl('controller', 'on'); setTimeout(() => A.world.clearHL(), 2000);
      A.toast('🚀 PATCH /locacoes/{id}/devolucao publicada! Veja no painel de rotas do controller.', 'ok', 5000);
      A.flyTo(V(LX.controller, 14, -2), V(LX.controller + 10, 40, 60)); setTimeout(() => this.reframe(), 3200);
      this.render();
    } else if (a === 'baixar') {
      const ts = b.dataset.l === 'ts', txt = ts ? F.codigoNest : F.codigoFast;
      const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); el.download = ts ? 'devolucao.ts' : 'devolucao.py'; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 2000);
    } else if (a === 'refazer') { this.i = 0; this.res = {}; this.erros = 0; A.world.clearFeature(); this.render(); }
    else if (a === 'ir1') A.open('1'); else if (a === 'ir3') A.open('3');
  }
}
