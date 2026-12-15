/* Intensivo Backend 3D (INF8) – aplicação principal */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { V, esc, sign, at, box, mat, cyl, disposeTree } from './util3d.js';
import { World } from './world.js';
import { ApiSim } from './api.js';
import { Est1 } from './est1.js';
import { Est2 } from './est2.js';
import { Est3 } from './est3.js';
import { Est4 } from './est4.js';

const $ = (s) => document.querySelector(s);

class Home {
  constructor(app) { this.app = app; this.id = 'inicio'; }
  enter() {
    const A = this.app, D = A.D, P = A.prog;
    A.flyTo(V(25, 0, 0), V(-30, 250, 345), 0.01);
    A.world.clearHL(); A.world.setBeacon(null, false);
    const st = { '1': P.e1.size + '/' + D.desafios.length, '2': P.e2 + '/' + D.feature.passos.length, '3': P.e3 + '/4 mutantes', '4': P.e4.size + '/' + D.plantao.incidentes.length };
    A.panel('<h2>⚡ Intensivo Backend · INF8</h2><p class="muted">Uma aula para entender <b>o dia a dia de quem trabalha com backend</b>, antes de construirmos a nossa API de locação com FastAPI a partir da aula 2. Os exemplos reais são em NestJS + MongoDB + Azure; a ponte para o Python aparece em todas as estações.</p>' +
      '<h4>O trabalho de um dev backend</h4>' + D.trabalho.map(w => '<button class="mission" data-go="' + w.est + '"><span class="ic">' + w.ic + '</span><span><b>Estação ' + w.est + ' – ' + w.nome + ' <span class="pill">' + st[w.est] + '</span></b><small>"' + w.t + '"</small></span></button>').join('') +
      '<details><summary>Na empresa × no nosso curso</summary><table class="areas"><tr><th></th><th>Na empresa</th><th>No curso</th></tr>' + D.ponte.map(r => '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('') + '</table></details>' +
      '<details><summary>Roteiro da aula (4 períodos)</summary><ol class="small">' + D.roteiro.map(r => '<li><b>' + r.p + ':</b> ' + r.t + '</li>').join('') + '</ol></details>' +
      '<h4>Minha evidência</h4><div class="form"><label class="full">Nome (ou dupla)<input id="evNome" placeholder="ex.: Ana e Bruno"></label></div><div class="btns"><button class="pri" data-act="evid">⬇ Baixar evidência (.txt)</button></div>' +
      '<div class="tipbox small">🎓 Links diretos: <code>?aula=1</code> a <code>?aula=4</code>. O progresso fica salvo enquanto a aba estiver aberta.</div>');
    document.querySelectorAll('#panel [data-go]').forEach(b => b.onclick = () => A.open(b.dataset.go));
    const n = document.getElementById('evNome'); n.value = A.nome || ''; n.oninput = () => A.nome = n.value;
  }
  act(a) { if (a === 'evid') this.app.evidencia(); }
  reframe() { this.app.flyTo(V(25, 0, 0), V(-30, 250, 345)); }
  tick() {}
  exit() {}
}

class App {
  constructor() {
    this.D = window.INF8;
    this.api = new ApiSim();
    this.prog = { e1: new Set(), e2: 0, e3: 0, e4: new Set(), log: [] };
    this.initThree();
    this.world = new World(this);
    this.world.drawDb(this.api.db, 'mongo');
    this.mods = { inicio: new Home(this), '1': new Est1(this), '2': new Est2(this), '3': new Est3(this), '4': new Est4(this) };
    document.querySelectorAll('#tabs [data-go]').forEach(b => b.onclick = () => this.open(b.dataset.go));
    $('#btnHelp').onclick = () => this.help();
    $('#btnCam').onclick = () => this.cur?.reframe?.();
    window.addEventListener('keydown', e => { if (e.key === 'Escape') this.closeModal(); });
    const q = new URLSearchParams(location.search).get('aula');
    this.open(this.mods[q] ? q : 'inicio');
    $('#loading')?.remove();
  }
  initThree() {
    const stage = $('#view');
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    stage.prepend(r.domElement);
    this.labels = new CSS2DRenderer(); this.labels.domElement.className = 'labels'; stage.insertBefore(this.labels.domElement, r.domElement.nextSibling);
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x0a0f18); s.fog = new THREE.Fog(0x0a0f18, 380, 800);
    s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x202833, 0.7); s.add(this.hemi);
    const d = new THREE.DirectionalLight(0xffffff, 1.2); d.position.set(-200, 300, 200); s.add(d); this.sun = d;
    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 4000);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true; c.dampingFactor = 0.08; c.maxPolarAngle = Math.PI * 0.49; c.minDistance = 15; c.maxDistance = 600; c.screenSpacePanning = true;
    c.addEventListener('start', () => { this.camTween = null; });
    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2(); this.clock = new THREE.Clock();
    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h); this.labels.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
    this.resize = resize; window.addEventListener('resize', resize); new ResizeObserver(resize).observe(stage); resize();
    let down = null; const el = r.domElement;
    el.addEventListener('pointerdown', e => down = { x: e.clientX, y: e.clientY });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) this.click(e); down = null; });
    el.addEventListener('pointermove', e => { this.move = e; });
    this.loop();
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.05), t = this.clock.elapsedTime;
    if (this.camTween) {
      const k = this.camTween; k.k = Math.min(1, k.k + dt / k.dur); const e = 1 - Math.pow(1 - k.k, 3);
      this.camera.position.lerpVectors(k.p0, k.p1, e); this.controls.target.lerpVectors(k.t0, k.t1, e);
      if (k.k >= 1) this.camTween = null;
    }
    if (this.move) { this.hover(this.move); this.move = null; }
    this.world?.tick(dt, t);
    this.cur?.tick?.(dt, t);
    this.controls.update();
    this.renderer.render(this.scene, this.camera); this.labels.render(this.scene, this.camera);
  }
  flyTo(target, pos, dur = 0.9) {
    if (dur <= 0.02) { this.camera.position.copy(pos); this.controls.target.copy(target); this.camTween = null; return; }
    this.camTween = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: pos.clone(), t1: target.clone(), k: 0, dur };
  }
  pick(e) {
    const objs = this.cur?.pickables?.() || []; if (!objs.length) return null;
    const rc = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const h = this.ray.intersectObjects(objs, true).find(x => { for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return true; });
    return h || null;
  }
  click(e) { const h = this.pick(e); if (h) this.cur?.onPick?.(h.object, h); }
  hover(e) {
    const h = this.pick(e), tip = $('#tip');
    const label = h && this.cur?.hoverText?.(h.object);
    this.renderer.domElement.style.cursor = h ? 'pointer' : 'grab';
    if (label) { const rc = $('#view').getBoundingClientRect(); tip.textContent = label; tip.hidden = false; tip.style.left = (e.clientX - rc.left + 14) + 'px'; tip.style.top = (e.clientY - rc.top + 12) + 'px'; }
    else tip.hidden = true;
  }
  open(id) {
    this.cur?.exit?.(); this.closeModal();
    this.cur = this.mods[id];
    document.body.dataset.aula = id;
    document.querySelectorAll('#tabs [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === id));
    const u = new URL(location.href); if (id === 'inicio') u.searchParams.delete('aula'); else u.searchParams.set('aula', id); history.replaceState(null, '', u);
    document.getElementById('panel').scrollTop = 0;
    this.cur.enter();
    setTimeout(() => this.resize(), 30);
  }
  label(txt, cls = 'lbl') { const d = document.createElement('div'); d.className = cls; d.innerHTML = txt; return new CSS2DObject(d); }
  panel(html, root = '#panel') {
    const el = $(root); el.innerHTML = html;
    el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', (ev) => { ev.preventDefault(); this.cur?.act?.(b.dataset.act, b); }));
    return el;
  }
  toast(msg, kind = 'info', ms = 3800) {
    const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = msg; $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
  }
  modal(html, wide) {
    const m = $('#modal'); m.innerHTML = '<div class="box ' + (wide ? 'wide' : '') + '">' + html + '</div>'; m.hidden = false;
    m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => this.closeModal());
    m.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.cur?.act?.(b.dataset.act, b));
    return m;
  }
  closeModal() { $('#modal').hidden = true; }
  help() {
    this.modal('<h2>Como usar</h2><ul><li><b>Girar:</b> arraste • <b>Zoom:</b> rodinha ou pinça • <b>Mover:</b> botão direito ou dois dedos • 🎥 reenquadra a cena.</li>' +
      '<li><b>Estação 1:</b> monte a requisição no painel e clique em Enviar. Clique em um prédio para ver o que ele faz e o código em NestJS e em FastAPI.</li>' +
      '<li><b>Estação 2:</b> transforme o pedido da cliente em funcionalidade, decisão por decisão. No fim, a rota nova aparece na API da Estação 1.</li>' +
      '<li><b>Estação 3:</b> escreva casos de teste e rode a esteira: um bom conjunto de testes passa na versão oficial e reprova todos os mutantes.</li>' +
      '<li><b>Estação 4:</b> investigue os alertas como em um plantão de verdade: logs, reprodução, causa, correção, teste e deploy.</li></ul>' +
      '<p class="muted">A API é simulada no próprio navegador: nada é enviado para a internet.</p><div class="btns"><button class="pri" data-close>Entendi</button></div>');
  }
  evidencia() {
    const D = this.D, P = this.prog, nome = this.nome || '(sem nome)';
    const linhas = ['INTENSIVO BACKEND – INF8 · Evidência', 'Aluno(s): ' + nome, 'Data: ' + new Date().toLocaleString('pt-BR'), '',
      'Estação 1 – A viagem da requisição: ' + P.e1.size + '/' + D.desafios.length + ' desafios',
      ...D.desafios.map(d => '  [' + (P.e1.has(d.id) ? 'x' : ' ') + '] ' + d.t),
      'Estação 2 – Nova funcionalidade (devolução): ' + P.e2 + '/' + D.feature.passos.length + ' decisões' + (this.api.flags.devolucao ? ' · rota publicada' : ''),
      'Estação 3 – Testes: ' + P.e3 + '/4 mutantes eliminados' + (this.testesTxt ? '\n' + this.testesTxt : ''),
      'Estação 4 – Plantão: ' + P.e4.size + '/' + D.plantao.incidentes.length + ' incidentes resolvidos', '',
      'Últimas requisições:', ...P.log.slice(-12).map(l => '  ' + l)];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([linhas.join('\n')], { type: 'text/plain;charset=utf-8' }));
    a.download = 'Evidencia_Intensivo_Backend_' + nome.replace(/[^\wÀ-ú]+/g, '_') + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL indisponível');
    window.APILAB = new App();
  } catch (err) {
    console.error(err);
    const l = document.getElementById('loading'); if (l) l.innerHTML = '<div class="box"><h2>Não foi possível abrir o 3D</h2><p>' + esc(err.message) + '. Use um navegador atualizado (Chrome, Edge ou Firefox).</p></div>';
  }
});
