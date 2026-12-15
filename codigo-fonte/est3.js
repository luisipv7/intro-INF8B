/* Estação 3 – Fábrica de testes (Jest / pytest) e caça aos mutantes */
import * as THREE from 'three';
import { V, esc, box, mat, canvasTex, text } from './util3d.js';
import { FX, FZ } from './world.js';
import { codeTabs, bindTabs, hl } from './hl.js';
import { r2 } from './api.js';

const IMPL = {
  certa: (a, d) => a <= 1 ? 0 : a * d * 1.2,
  m1: (a, d) => a <= 2 ? 0 : a * d * 1.2,
  m2: (a, d) => a <= 1 ? 0 : (a - 1) * d * 1.2,
  m3: (a, d) => a <= 1 ? 0 : a * d,
  m4: (a, d) => a === 1 ? 0 : a * d * 1.2
};
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'caso';

export class Est3 {
  constructor(app) { this.app = app; this.id = '3'; this.casos = app.D.testes.inicial.map(c => ({ ...c })); this.res = null; this.crates = []; }
  enter() { this.app.world.setBeacon(null, false); this.render(); this.reframe(true); }
  exit() { this.clearCrates(); }
  reframe(now) { this.app.flyTo(V(FX, 8, FZ), V(FX, 52, FZ + 108), now ? 0.01 : 0.9); }
  pickables() { return this.app.world.machines.map(m => m.g); }
  hoverText(o) { const m = this.mOf(o); return m ? m.v.nome + ' (ver código)' : null; }
  onPick(o) {
    const m = this.mOf(o); if (!m) return;
    this.app.modal('<h2>' + (m.v.correta ? '✔ ' : '🧟 ') + esc(m.v.nome) + '</h2><pre class="code hl">' + hl('function calcularMulta(atraso, diaria) {\n  ' + m.v.cod.replace(/\n/g, '\n  ') + '\n}') + '</pre>' +
      (m.v.correta ? '<p class="small">A versão que está em produção.</p>' : '<p class="small muted">Um "mutante" é uma cópia com um pequeno defeito. Bons testes reprovam o mutante. ' + (this.morto(m.v.id) ? '<b>Defeito: ' + esc(m.v.bug) + '</b>' : 'Descubra qual é o defeito escrevendo um caso de teste que ele erra.') + '</p>') +
      '<div class="btns"><button class="pri" data-close>Fechar</button></div>');
  }
  mOf(o) { for (let x = o; x; x = x.parent) { const m = this.app.world.machines.find(mm => mm.g === x); if (m) return m; } return null; }
  morto(id) { return this.res && this.res.porVersao[id]?.falhas > 0; }

  render() {
    const A = this.app, T = A.D.testes, R = this.res;
    const cell = (i, id) => { if (!R) return ''; const r = R.casos[i]?.[id]; if (!r) return ''; return '<td class="res" title="obtido: ' + r.obtido + '">' + (r.ok ? '🟢' : '🔴') + '</td>'; };
    const vers = T.versoes;
    A.panel('<h2>🧪 Estação 3 – Fábrica de testes</h2>' +
      '<div class="card small"><b>Regra:</b> ' + esc(T.regra) + '</div>' +
      '<p class="small muted">Cada linha é um teste unitário: entrada → saída esperada. A esteira roda cada teste nas 5 versões da função. Um bom conjunto de testes <b>passa na versão oficial</b> e <b>reprova os 4 mutantes</b>.</p>' +
      '<p class="small muted">Na esteira, 🔴 = a versão reprovou naquele teste. Mutante reprovado tomba: está eliminado 💥. Clique numa máquina para ver o código dela.</p><table class="tests"><tr><th>Descrição</th><th>atraso</th><th>diária</th><th>esperado</th>' + (R ? vers.map(v => '<th title="' + esc(v.nome) + '">' + (v.correta ? '✔' : v.id.toUpperCase()) + '</th>').join('') : '') + '<th></th></tr>' +
      this.casos.map((c, i) => '<tr><td><input data-c="' + i + '" data-f="desc" value="' + esc(c.desc) + '"></td><td class="n"><input data-c="' + i + '" data-f="atraso" type="number" step="1" value="' + c.atraso + '"></td><td class="n"><input data-c="' + i + '" data-f="diaria" type="number" step="0.01" value="' + c.diaria + '"></td><td class="n"><input data-c="' + i + '" data-f="esperado" type="number" step="0.01" value="' + c.esperado + '"></td>' + vers.map(v => cell(i, v.id)).join('') + '<td><button class="mini" data-act="del" data-i="' + i + '" title="Remover">✖</button></td></tr>').join('') + '</table>' +
      '<div class="btns"><button data-act="add">+ Caso de teste</button><button class="pri" data-act="run">▶ Rodar a esteira</button></div>' +
      (R ? this.resumo() : '') +
      '<h4>O arquivo de testes</h4>' + codeTabs(this.jest(), this.pytest(), 'ct_tests').replace('NestJS (TypeScript)', 'Jest (multa.spec.ts)').replace('FastAPI (Python)', 'pytest (test_multa.py)') +
      '<div class="btns"><button data-act="baixar" data-l="ts">⬇ multa.spec.ts</button><button data-act="baixar" data-l="py">⬇ test_multa.py</button></div>' +
      '<details><summary>E quando o service depende do banco? (mock)</summary><p class="small">Teste unitário não usa o banco de verdade: o repository é trocado por um dublê (mock) que devolve dados prontos. Assim o teste é rápido e testa só a regra.</p>' + codeTabs(T.mock, T.mockPy, 'ct_mock').replace('NestJS (TypeScript)', 'Jest').replace('FastAPI (Python)', 'pytest') + '</details>');
    const P = document.getElementById('panel'); bindTabs(P);
    P.querySelectorAll('input[data-c]').forEach(inp => inp.oninput = () => { const c = this.casos[+inp.dataset.c], f = inp.dataset.f; c[f] = f === 'desc' ? inp.value : (inp.value === '' ? '' : +inp.value); });
    P.querySelectorAll('input[data-c]').forEach(inp => inp.onchange = () => this.refreshCode());
  }
  refreshCode() { const ts = document.querySelector('#ct_tests pre[data-c=nest]'), py = document.querySelector('#ct_tests pre[data-c=fast]'); if (ts) ts.innerHTML = hl(this.jest()); if (py) py.innerHTML = hl(this.pytest()); }
  resumo() {
    const R = this.res, A = this.app, vers = A.D.testes.versoes, of = R.porVersao.certa;
    const mut = vers.filter(v => !v.correta), mortos = mut.filter(v => R.porVersao[v.id].falhas > 0);
    let h = '<div class="mut">' + vers.map(v => { const pv = R.porVersao[v.id]; const cls = v.correta ? (pv.falhas ? 'fail' : 'dead') : (pv.falhas ? 'dead' : 'alive'); return '<div class="' + cls + '"><b>' + (v.correta ? (pv.falhas ? '⚠️' : '✔') : (pv.falhas ? '💥' : '🧟')) + '</b>' + esc(v.nome) + '<br><small>' + (v.correta ? (pv.falhas ? pv.falhas + ' falha(s)' : 'passou em tudo') : (pv.falhas ? 'eliminado' : 'escapou')) + '</small></div>'; }).join('') + '</div>';
    if (of.falhas) h += '<div class="card bad small">⚠️ A versão oficial falhou em ' + of.falhas + ' teste(s). Quando o código certo reprova, quem está errado é o <b>teste</b>: confira o valor esperado (lembre os 20%: diária × 1,2 por dia).</div>';
    else if (mortos.length === mut.length) h += '<div class="done">🎉 Todos os mutantes eliminados com ' + this.casos.length + ' teste(s)! Esse conjunto protege a regra de verdade.</div>';
    else {
      const dicas = { m1: 'Teste o limite: 2 dias de atraso já pagam.', m2: 'Confira um atraso de 3 ou mais dias: todos os dias são cobrados, não só os que passam da tolerância.', m3: 'O valor esperado tem os 20%? Um teste com valor exato pega quem esqueceu.', m4: 'E se a pessoa devolver ADIANTADO (atraso negativo, ex.: −2)?' };
      h += '<div class="card warn small">🧟 ' + (mut.length - mortos.length) + ' mutante(s) passaram nos seus testes, ou seja, os testes não perceberiam esse defeito. Dica: ' + esc(dicas[mut.find(v => !R.porVersao[v.id].falhas).id]) + '</div>';
    }
    return h;
  }
  jest() {
    return "import { calcularMulta } from './multa';\n\ndescribe('calcularMulta', () => {\n" + this.casos.map(c => "  it('" + String(c.desc).replace(/'/g, "\\'") + "', () => {\n    expect(calcularMulta(" + c.atraso + ', ' + c.diaria + ')).toBeCloseTo(' + c.esperado + ', 2);\n  });').join('\n\n') + '\n});';
  }
  pytest() {
    return 'from pytest import approx\nfrom multa import calcular_multa\n\n' + this.casos.map(c => 'def test_' + slug(String(c.desc)) + '():\n    assert calcular_multa(' + c.atraso + ', ' + c.diaria + ') == approx(' + c.esperado + ')').join('\n\n\n');
  }
  run() {
    const A = this.app, vers = A.D.testes.versoes;
    const bad = this.casos.findIndex(c => [c.atraso, c.diaria, c.esperado].some(v => v === '' || isNaN(v)));
    if (bad >= 0) { A.toast('Preencha atraso, diária e esperado do caso ' + (bad + 1) + '.', 'warn'); return; }
    const porVersao = {}, casos = [];
    vers.forEach(v => porVersao[v.id] = { falhas: 0 });
    this.casos.forEach((c, i) => {
      casos[i] = {};
      vers.forEach(v => { const ob = r2(IMPL[v.id](c.atraso, c.diaria)); const ok = Math.abs(ob - c.esperado) < 0.005; casos[i][v.id] = { ok, obtido: ob }; if (!ok) porVersao[v.id].falhas++; });
    });
    this.res = { porVersao, casos };
    const mortos = vers.filter(v => !v.correta && porVersao[v.id].falhas).length;
    if (!porVersao.certa.falhas) A.prog.e3 = Math.max(A.prog.e3, mortos);
    A.testesTxt = this.casos.map(c => '  - ' + c.desc + ': calcularMulta(' + c.atraso + ', ' + c.diaria + ') = ' + c.esperado).join('\n');
    this.animate(); this.render();
  }
  clearCrates() { const g = this.app.world.factoryG; this.crates.forEach(c => g.remove(c)); this.crates = []; }
  animate() {
    const W = this.app.world, g = W.factoryG; this.clearCrates();
    W.machines.forEach(m => { m.lamp.material.color.set(0x555555); this.morte(m, false); });
    this.casos.forEach((c, i) => {
      const t = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#c69c6d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a6a44'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); text(x, c.atraso + 'd', w / 2, 44, 34, '#3b2a14'); text(x, 'R$' + c.diaria, w / 2, 88, 26, '#3b2a14'); });
      const cr = box(6, 6, 6, mat(0xffffff, { map: t })); cr.position.set(-72 - i * 12, 7.2, 0); cr.userData.i = i; g.add(cr); this.crates.push(cr);
    });
    this.anim = { t: 0 };
  }
  morte(m, morto) {
    m.g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && o !== m.lamp) { if (o.userData.c0 === undefined) o.userData.c0 = o.material.color.getHex(); o.material.color.set(morto ? 0x4b5563 : o.userData.c0); } });
    m.g.rotation.z = morto ? 0.18 : 0; m.g.position.y = morto ? -1.5 : 0;
  }
  tick(dt) {
    if (!this.anim || !this.res) return;
    const W = this.app.world, vers = this.app.D.testes.versoes; let vivos = 0;
    for (const cr of this.crates) {
      if (cr.position.x > 75) { cr.visible = false; continue; }
      vivos++; const old = cr.position.x; cr.position.x += dt * 26; cr.rotation.y += dt;
      W.machines.forEach((m, k) => { const mx = m.g.position.x; if (old < mx && cr.position.x >= mx) { const r = this.res.casos[cr.userData.i][m.v.id]; m.lamp.material.color.set(r.ok ? 0x3fb950 : 0xf85149); } });
    }
    if (!vivos) {
      this.anim = null;
      W.machines.forEach(m => { const f = this.res.porVersao[m.v.id].falhas; m.lamp.material.color.set(f ? 0xf85149 : (m.v.correta ? 0x3fb950 : 0xa371f7)); if (!m.v.correta) this.morte(m, f > 0); });
    }
  }
  act(a, b) {
    if (a === 'add') { this.casos.push({ desc: 'novo caso', atraso: 0, diaria: 80, esperado: 0 }); this.render(); }
    else if (a === 'del') { this.casos.splice(+b.dataset.i, 1); if (!this.casos.length) this.casos.push({ desc: 'novo caso', atraso: 0, diaria: 80, esperado: 0 }); this.res = null; this.render(); }
    else if (a === 'run') this.run();
    else if (a === 'baixar') { const ts = b.dataset.l === 'ts'; const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([ts ? this.jest() : this.pytest()], { type: 'text/plain;charset=utf-8' })); el.download = ts ? 'multa.spec.ts' : 'test_multa.py'; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 2000); }
  }
}
