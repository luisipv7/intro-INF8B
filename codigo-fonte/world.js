/* A "cidade da API": cliente, Azure, camadas, banco, monitoramento, pipeline e fábrica de testes */
import * as THREE from 'three';
import { V, mat, box, cyl, at, canvasTex, text, wrap, sign, roundRect } from './util3d.js';

export const LX = { cliente: -128, azure: -80, middleware: -56, controller: -32, guard: -8, validacao: 16, service: 42, repository: 66, banco: 108 };
export const TRACK_Z = 13, PY = 6.5, FX = 270, FZ = 30;
const COR = { azure: 0x2f81f7, middleware: 0x8957e5, controller: 0x1f6feb, guard: 0xd29922, validacao: 0x3fb950, service: 0xdb6d28, repository: 0x0ea5a4, banco: 0x2ea043, cliente: 0x8b949e };

export class World {
  constructor(app) {
    this.app = app; const s = this.scene = app.scene;
    this.root = new THREE.Group(); s.add(this.root);
    this.b = {}; this.labels = {}; this.anim = null; this.speed = 1;
    this.ground(); this.client(); this.platform(); this.buildings(); this.database(); this.monitor(); this.pipeline(); this.factory(); this.featureSite();
    this.packet = this.makePacket(); this.root.add(this.packet); this.packet.visible = false;
  }
  L(txt, cls, p) { const l = this.app.label(txt, cls); l.position.copy(p); this.root.add(l); return l; }

  ground() {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1000, 600), mat(0x0f1722, { rough: 0.95 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.05; this.root.add(g);
    const grid = new THREE.GridHelper(1000, 100, 0x1e2a3a, 0x162030); grid.position.y = 0.01; this.root.add(grid);
  }
  client() {
    const c = new THREE.Group(), x = LX.cliente;
    c.add(at(box(30, 2, 18, mat(0x6e5a44)), 0, 14, 0)); for (const sx of [-13, 13]) c.add(at(box(2, 14, 16, mat(0x30363d)), sx, 7, 0));
    c.add(at(box(18, 0.8, 12, mat(0x2b3038, { metal: 0.5 })), 0, 15.4, 2));
    const scr = new THREE.Group(); scr.position.set(0, 15.8, -4); scr.rotation.x = -0.25; c.add(scr);
    scr.add(at(box(18, 12, 0.6, mat(0x2b3038, { metal: 0.5 })), 0, 6, 0));
    this.laptopTex = canvasTex(512, 320, () => { });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 10.4), new THREE.MeshBasicMaterial({ map: this.laptopTex, toneMapped: false })); sm.position.set(0, 6, 0.31); scr.add(sm);
    c.position.set(x, 0, TRACK_Z - 4); this.root.add(c); this.b.cliente = c;
    this.laptop('GET /itens', '');
    this.labels.cliente = this.L('💻 Cliente', 'lbl big', V(x, 34, TRACK_Z - 4));
  }
  laptop(l1, l2, color = '#79c0ff') {
    const g = this.laptopTex.userData.ctx; g.fillStyle = '#0d1117'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#161b22'; g.fillRect(0, 0, 512, 40); text(g, 'Cliente HTTP', 16, 20, 20, '#8b98a8', 'left');
    text(g, l1, 256, 140, 34, color, 'center', 'bold', 'Consolas, monospace'); if (l2) wrap(g, l2, 256, 220, 470, 30, 24, '#e6edf3', 'center', 'normal');
    this.laptopTex.needsUpdate = true;
  }
  platform() {
    const p = new THREE.Group();
    const slab = at(box(182, 2.4, 66, mat(0x0b2a5c, { rough: 0.6, emissive: 0x05183a, ei: 0.4 })), -6, 1.2, 0); p.add(slab);
    const edge = at(box(182.4, 0.6, 66.4, new THREE.MeshBasicMaterial({ color: 0x2f81f7 })), -6, 2.5, 0); edge.scale.y = 0.3; p.add(edge);
    const s = sign('☁️ Microsoft Azure · App Service (a API roda aqui)', 70, 5, { bg: '#0b2a5c', color: '#cfe3ff', size: 30 }); s.position.set(-6, 1.3, 33.3); p.add(s);
    // nuvem
    const cm = mat(0xffffff, { opacity: 0.85, rough: 0.9 });
    [[0, 0, 0, 9], [9, -1, 2, 7], [-9, -2, 1, 7], [4, 4, -1, 7], [-4, 3, 2, 6]].forEach(([x, y, z, r]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), cm); sp.position.set(x, y, z); this.cloud = this.cloud || new THREE.Group(); this.cloud.add(sp); });
    this.cloud.position.set(-80, 58, -14); p.add(this.cloud);
    // trilho
    const tr = at(box(LX.banco - LX.cliente + 10, 0.5, 3, new THREE.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: 0.55 })), (LX.banco + LX.cliente) / 2, 2.8, TRACK_Z); p.add(tr);
    this.root.add(p);
    // plataforma do banco
    const db = at(box(46, 2.4, 50, mat(0x0d2b1a, { rough: 0.6, emissive: 0x062010, ei: 0.4 })), LX.banco, 1.2, 0); this.root.add(db);
    const s2 = sign('🗄️ Banco de dados (Azure Cosmos DB / MongoDB · ou PostgreSQL)', 44, 4.4, { bg: '#0d2b1a', color: '#aff5b4', size: 24 }); s2.position.set(LX.banco, 1.3, 25.3); this.root.add(s2);
  }
  building(id, w, h, d, icon, nome, extra) {
    const g = new THREE.Group(), c = COR[id];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, { rough: 0.45, metal: 0.15, emissive: c, ei: 0.05 })); body.position.y = h / 2 + 2.4; g.add(body);
    const roof = at(box(w + 1, 1, d + 1, mat(0x161b22)), 0, h + 2.9, 0); g.add(roof);
    const fs = sign(icon + ' ' + nome, w * 0.92, 5, { bg: '#0d1117', color: '#fff', size: 26 }); fs.position.set(0, h * 0.72 + 2.4, d / 2 + 0.05); g.add(fs);
    const door = at(box(w * 0.35, 6, 0.4, new THREE.MeshBasicMaterial({ color: 0x9ecbff })), 0, 5.4, d / 2 + 0.2); g.add(door);
    const ring = new THREE.Mesh(new THREE.RingGeometry(w * 0.62, w * 0.72, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 2.6, 0); g.add(ring);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); beacon.position.y = h + 5.5; beacon.visible = false; g.add(beacon);
    g.position.set(LX[id], 0, -8); this.root.add(g);
    g.userData = { id, body, door, ring, beacon, base: c };
    g.traverse(o => { o.userData.layer = id; });
    this.b[id] = g;
    if (extra) extra(g);
    return g;
  }
  buildings() {
    this.building('azure', 18, 14, 14, '☁️', 'Azure', g => {
      for (const sz of [-6, 6]) g.add(at(box(2.4, 18, 2.4, mat(0x2f81f7, { metal: 0.4 })), 0, 9, 21 + sz));
      g.add(at(box(2.4, 2.4, 15, mat(0x2f81f7, { metal: 0.4 })), 0, 18, 21));
      const s = sign('HTTPS :443', 12, 2.2, { bg: '#0b2a5c', size: 22 }); s.position.set(0, 20.6, 22.3); g.add(s);
    });
    this.building('middleware', 16, 10, 14, '🧭', 'Middleware', g => {
      [['CORS', -4], ['LOG', 4]].forEach(([t, x]) => { g.add(at(cyl(0.3, 10, mat(0xc9d1d9)), x, 17, 0)); const f = sign(t, 5, 2.6, { bg: '#8957e5', size: 22 }); f.position.set(x + 2.6, 20.5, 0); g.add(f); });
    });
    this.building('controller', 18, 22, 14, '🧭', 'Controller / Rotas', g => {
      this.routesTex = canvasTex(512, 384, () => { });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 11.25), new THREE.MeshBasicMaterial({ map: this.routesTex, toneMapped: false })); m.position.set(0, 13.5, 7.06); g.add(m);
    });
    this.building('guard', 16, 12, 14, '🔐', 'Autenticação JWT', g => {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1, 6), mat(0xffd33d, { metal: 0.6, rough: 0.3 })); shield.rotation.x = Math.PI / 2; shield.position.set(0, 19, 0); g.add(shield);
      // cancela sobre o trilho
      g.add(at(box(1.6, 7, 1.6, mat(0xd29922)), 0, 5.9, 27));
      const arm = new THREE.Group(); arm.position.set(0, 9.2, 27); const bar = at(box(0.9, 0.9, 13, mat(0xffffff, { emissive: 0xff3b30, ei: 0.4 })), 0, 0, -6.5); arm.add(bar); g.add(arm); this.arm = arm;
    });
    this.building('validacao', 16, 12, 14, '✅', 'Validação (DTO)', g => {
      const fr = new THREE.Group(); fr.position.set(0, 0, 21);
      for (const sz of [-6, 6]) fr.add(at(box(1.6, 14, 1.6, mat(0x30363d)), 0, 9.4, sz));
      fr.add(at(box(1.6, 1.6, 13.6, mat(0x30363d)), 0, 16.4, 0));
      this.scanBar = at(box(0.6, 0.6, 11, new THREE.MeshBasicMaterial({ color: 0x3fb950 })), 0, 15.2, 0); fr.add(this.scanBar); g.add(fr);
    });
    this.building('service', 22, 26, 16, '⚙️', 'Service (regras)', g => {
      this.gears = [];
      [[-5, 17, 3.2], [3.5, 20, 2.4], [5, 13, 2]].forEach(([x, y, r]) => { const ge = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.3, 8, 10), mat(0xffd8a8, { metal: 0.7, rough: 0.3 })); ge.position.set(x, y, 8.1); g.add(ge); this.gears.push(ge); });
    });
    this.building('repository', 16, 16, 14, '🔌', 'Repository', g => {
      const pm = mat(0x9be9e8, { metal: 0.6, rough: 0.3 });
      const p1 = cyl(1.2, LX.banco - LX.repository - 16, pm, 12); p1.rotation.z = Math.PI / 2; p1.position.set((LX.banco - LX.repository) / 2 - 1, 8, 0); g.add(p1);
      this.flow = []; for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5eead4 })); d.position.set(0, 8, 0); d.visible = false; g.add(d); this.flow.push(d); }
    });
    this.labels.list = {};
    const curto = { azure: '☁️ Azure', middleware: '🧭 Middleware', controller: '🚦 Rota', guard: '🔐 Auth JWT', validacao: '✅ Validação', service: '⚙️ Service', repository: '🔌 Repository' };
    ['azure', 'middleware', 'controller', 'guard', 'validacao', 'service', 'repository'].forEach((id, i) => {
      const g = this.b[id]; const h = g.userData.body.geometry.parameters.height;
      this.labels.list[id] = this.L(curto[id], 'lbl', V(LX[id], Math.max(h, 16) + 8 + (i % 2) * 7, -8));
    });
    this.drawRoutes();
  }
  drawRoutes() {
    const g = this.routesTex.userData.ctx; g.fillStyle = '#0d1117'; g.fillRect(0, 0, 512, 384);
    text(g, 'Rotas', 256, 30, 30, '#79c0ff');
    const rows = [['GET', '/itens'], ['GET', '/itens/{id}'], ['POST', '/itens'], ['PUT', '/itens/{id}'], ['DELETE', '/itens/{id}'], ['GET', '/locacoes'], ['POST', '/locacoes']];
    if (this.app.api?.flags.devolucao) rows.push(['PATCH', '/locacoes/{id}/devolucao']);
    const col = { GET: '#3fb950', POST: '#e3b341', PUT: '#79c0ff', DELETE: '#f85149', PATCH: '#d2a8ff' };
    rows.forEach(([m, p], i) => { text(g, m, 24, 72 + i * 39, 22, col[m], 'left', 'bold', 'Consolas, monospace'); text(g, p, 140, 72 + i * 39, 22, '#e6edf3', 'left', 'normal', 'Consolas, monospace'); });
    this.routesTex.needsUpdate = true;
  }
  database() {
    const g = new THREE.Group(), x = LX.banco;
    for (let i = 0; i < 3; i++) {
      const c = cyl(9, 6, mat(0x2ea043, { metal: 0.3, rough: 0.4, emissive: 0x2ea043, ei: 0.05 }), 40); c.position.y = 5.8 + i * 7; g.add(c);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(9, 0.4, 8, 40), mat(0xaff5b4)); rim.rotation.x = Math.PI / 2; rim.position.y = 8.8 + i * 7; g.add(rim);
    }
    const body = g.children[0]; g.position.set(x, 0, -8); this.root.add(g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(11, 12.5, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 2.6; g.add(ring);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); beacon.position.y = 30; beacon.visible = false; g.add(beacon);
    g.userData = { id: 'banco', body, ring, beacon, base: 0x2ea043, door: null };
    g.traverse(o => { o.userData.layer = 'banco'; }); g.userData = { id: 'banco', body, ring, beacon, base: 0x2ea043, door: null };
    this.b.banco = g;
    this.dbTex = canvasTex(640, 512, () => { });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshBasicMaterial({ map: this.dbTex, toneMapped: false, transparent: true })); pl.position.set(x, 22, 12); this.root.add(pl); this.dbPanel = pl;
    this.labels.banco = this.L('🗄️ Banco', 'lbl', V(x, 36, -8));
  }
  drawDb(db, modo = 'mongo', destaque) {
    const g = this.dbTex.userData.ctx, W = 640, H = 512;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(13,17,23,.92)'; roundRect(g, 0, 0, W, H, 18); g.fill();
    g.strokeStyle = '#2ea043'; g.lineWidth = 3; roundRect(g, 2, 2, W - 4, H - 4, 18); g.stroke();
    if (modo === 'mongo') {
      text(g, 'MongoDB · coleção itens (documentos)', W / 2, 26, 22, '#aff5b4');
      db.itens.slice(-6).forEach((it, i) => {
        const x = 16 + (i % 2) * 308, y = 52 + Math.floor(i / 2) * 150;
        g.fillStyle = destaque === it.id ? '#1f3a2a' : '#161b22'; roundRect(g, x, y, 296, 138, 10); g.fill();
        ['{', '  id: ' + it.id + ',', '  nome: "' + it.nome + '",', '  valor_diaria: ' + it.valor_diaria + ',', '  status: "' + it.status + '"', '}'].forEach((l, j) => text(g, l, x + 12, y + 16 + j * 21, 17, j === 4 ? (it.status === 'disponivel' ? '#7ee787' : it.status === 'locado' ? '#e3b341' : '#ffa198') : '#c9d1d9', 'left', 'normal', 'Consolas, monospace'));
      });
    } else {
      text(g, 'PostgreSQL · tabela itens (linhas)', W / 2, 26, 22, '#aff5b4');
      const cols = [['id (PK)', 16], ['nome', 120], ['valor_diaria', 330], ['status', 480]];
      g.fillStyle = '#1f6feb'; g.fillRect(12, 48, W - 24, 34); cols.forEach(([c, x]) => text(g, c, x, 65, 18, '#fff', 'left'));
      db.itens.slice(-10).forEach((it, i) => {
        const y = 84 + i * 40; g.fillStyle = destaque === it.id ? '#1f3a2a' : i % 2 ? '#161b22' : '#0d1117'; g.fillRect(12, y, W - 24, 40);
        [[String(it.id), 16], [it.nome, 120], [it.valor_diaria.toFixed(2), 330], [it.status, 480]].forEach(([v, x], j) => text(g, v, x, y + 20, 19, j === 3 ? (it.status === 'disponivel' ? '#7ee787' : it.status === 'locado' ? '#e3b341' : '#ffa198') : '#e6edf3', 'left', 'normal', 'Consolas, monospace'));
      });
    }
    text(g, 'locacoes: ' + db.locacoes.length + ' ' + (modo === 'mongo' ? 'documentos' : 'linhas') + ' · usuarios: ' + db.usuarios.length, W / 2, H - 22, 17, '#8b98a8', 'center', 'normal');
    this.dbTex.needsUpdate = true;
  }
  monitor() {
    const g = new THREE.Group();
    for (const sx of [-40, 40]) g.add(at(box(3, 30, 3, mat(0x30363d)), sx, 15, 0));
    g.add(at(box(92, 40, 2, mat(0x161b22)), 0, 50, 0));
    this.dashTex = canvasTex(1024, 440, () => { });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(88, 37.8), new THREE.MeshBasicMaterial({ map: this.dashTex, toneMapped: false })); scr.position.set(0, 50, 1.05); g.add(scr);
    g.position.set(60, 0, -58); this.root.add(g); this.monitorG = g;
    this.L('📈 Azure Application Insights (monitoramento)', 'lbl small', V(60, 74, -58));
    this.series = { rpm: [], err: [], lat: [], disp: [] }; for (let i = 0; i < 40; i++) this.pushMetric({ rpm: 220 + Math.sin(i / 4) * 30, err: 0.3, lat: 120, disp: 99.98 });
    this.drawDash();
  }
  pushMetric(m) { for (const k in m) { this.series[k].push(m[k]); if (this.series[k].length > 40) this.series[k].shift(); } }
  drawDash(alerta) {
    const g = this.dashTex.userData.ctx, W = 1024, H = 440; g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    text(g, 'Application Insights · api-locacao (produção)', 20, 24, 22, '#8b98a8', 'left');
    if (alerta) { g.fillStyle = '#3a1416'; g.fillRect(560, 6, 450, 36); text(g, '⚠ ' + alerta, 785, 24, 18, '#ffa198'); }
    const charts = [['Requisições/min', 'rpm', '#79c0ff', v => Math.round(v), 0, 400], ['Erros 5xx (%)', 'err', '#f85149', v => v.toFixed(1) + '%', 0, 25], ['Latência p95 (ms)', 'lat', '#e3b341', v => Math.round(v) + ' ms', 0, 5200], ['Disponibilidade (%)', 'disp', '#3fb950', v => v.toFixed(2) + '%', 97, 100]];
    charts.forEach(([nome, k, c, f, mn, mx], i) => {
      const x = 16 + (i % 2) * 504, y = 52 + Math.floor(i / 2) * 192, w = 488, h = 180, s = this.series[k], last = s[s.length - 1];
      g.fillStyle = '#161b22'; roundRect(g, x, y, w, h, 10); g.fill();
      text(g, nome, x + 14, y + 20, 18, '#c9d1d9', 'left', 'normal'); text(g, f(last), x + w - 14, y + 22, 26, c, 'right');
      g.strokeStyle = c; g.lineWidth = 3; g.beginPath();
      s.forEach((v, j) => { const px = x + 14 + j * (w - 28) / 39, py = y + h - 14 - (Math.min(mx, Math.max(mn, v)) - mn) / (mx - mn) * (h - 56); j ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
    });
    this.dashTex.needsUpdate = true;
  }
  pipeline() {
    const g = new THREE.Group(); this.pipePads = [];
    const steps = this.app.D.plantao.pipeline;
    steps.forEach((t, i) => {
      const x = -128 + i * 22;
      const pad = at(box(16, 2, 10, mat(0x30363d, { emissive: 0x000000 })), x, 1, 0); g.add(pad); this.pipePads.push(pad);
      const s = sign(t, 17, 6, { bg: '#161b22', size: 30 }); s.position.set(x, 6.5, 0); s.rotation.x = -0.35; g.add(s);
      if (i) { const a = at(box(6, 0.6, 1, mat(0x8b949e)), x - 11, 1.6, 0); g.add(a); }
    });
    this.commit = at(box(4, 4, 4, mat(0xd2a8ff, { emissive: 0x8957e5, ei: 0.5 })), -128, 4, 0); this.commit.visible = false; g.add(this.commit);
    g.position.set(-150, 0, -20); this.root.add(g); this.pipeG = g;
    this.L('🚀 Pipeline CI/CD (GitHub → Azure)', 'lbl small', V(-223, 12, -20));
  }
  factory() {
    const g = new THREE.Group(); this.machines = [];
    g.add(at(box(140, 2, 8, mat(0x22272e)), 0, 3, 0));
    for (let i = 0; i < 28; i++) g.add(at(box(0.6, 0.4, 8.2, mat(0x30363d)), -69 + i * 5, 4.1, 0));
    this.app.D.testes.versoes.forEach((v, i) => {
      const x = -48 + i * 24, m = new THREE.Group();
      m.add(at(box(14, 3, 12, mat(v.correta ? 0x1f6feb : 0x6e40c9)), 0, 1.5, -10));
      for (const sx of [-6, 6]) m.add(at(box(2, 14, 10, mat(v.correta ? 0x1f6feb : 0x6e40c9, { metal: 0.3 })), sx, 7, 0));
      m.add(at(box(14, 3, 10, mat(v.correta ? 0x1f6feb : 0x6e40c9, { metal: 0.3 })), 0, 15.5, 0));
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x555555 })); lamp.position.set(0, 19.5, 0); m.add(lamp);
      const s = sign((v.correta ? '✔ ' : '🧟 ') + v.nome, 14, 3, { bg: v.correta ? '#0b2a5c' : '#2a1a4a', size: 22 }); s.position.set(0, 13, 5.05); m.add(s);
      m.position.set(x, 0, 0); g.add(m); this.machines.push({ g: m, lamp, v });
    });
    g.position.set(FX, 0, FZ); g.rotation.y = 0; this.root.add(g); this.factoryG = g;
    this.crates = [];
    this.L('🧪 Fábrica de testes (cada máquina é uma versão de calcularMulta)', 'lbl small', V(FX, 26, FZ));
  }
  featureSite() {
    const g = new THREE.Group(); g.position.set(LX.service - 22, 2.4, TRACK_Z + 12); this.root.add(g); this.featG = g; this.featBlocks = [];
    g.add(at(box(18, 0.4, 14, mat(0x3d2c12)), 0, 0.2, 0));
    this.featLbl = this.L('🧩 Nova funcionalidade', 'lbl small', V(LX.service - 22, 6, TRACK_Z + 12)); this.featLbl.visible = false;
  }
  addFeatureBlock(txt, i) {
    const cols = [0xe3b341, 0xd2a8ff, 0x79c0ff, 0x3fb950, 0xdb6d28, 0x58a6ff, 0xf778ba];
    const b = new THREE.Group(); const m = box(14, 3.4, 10, mat(cols[i % 7], { rough: 0.4 })); b.add(m);
    const s = sign(txt, 13, 2.8, { bg: '#0d1117', size: 24 }); s.position.set(0, 0, 5.05); b.add(s);
    b.position.set(0, 60, 0); b.userData.targetY = 2.1 + i * 3.6; this.featG.add(b); this.featBlocks.push(b);
    this.featLbl.visible = true; this.featLbl.position.y = 9 + (i + 1) * 3.6;
  }
  clearFeature() { this.featBlocks.forEach(b => this.featG.remove(b)); this.featBlocks = []; this.featLbl.visible = false; }

  makePacket() {
    const g = new THREE.Group();
    this.pkTex = canvasTex(256, 128, () => { });
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 5), [mat(0x1f6feb), mat(0x1f6feb), mat(0x1f6feb), mat(0x1f6feb), new THREE.MeshBasicMaterial({ map: this.pkTex, toneMapped: false }), mat(0x1f6feb)]);
    g.add(m); g.userData.mesh = m;
    const glow = new THREE.PointLight(0x79c0ff, 30, 30, 2); g.add(glow); g.userData.glow = glow;
    return g;
  }
  packetLabel(t, color = '#1f6feb') {
    const g = this.pkTex.userData.ctx; g.fillStyle = color; g.fillRect(0, 0, 256, 128);
    wrap(g, t, 128, 64, 236, 40, t.length > 14 ? 30 : 40, '#fff', 'center', 'bold');
    this.pkTex.needsUpdate = true;
    this.packet.userData.mesh.material.forEach((mm, i) => { if (i !== 4) mm.color.set(color); }); this.packet.userData.glow.color.set(color);
  }

  /* ---------- realce ---------- */
  hl(id, state) {
    const g = this.b[id]; if (!g || !g.userData.ring) return;
    const c = state === 'fail' ? 0xf85149 : state === 'ok' ? 0x3fb950 : state === 'on' ? 0xffffff : null;
    g.userData.ring.material.opacity = c ? 0.9 : 0; if (c) g.userData.ring.material.color.set(c);
    if (g.userData.body?.material?.emissiveIntensity !== undefined) g.userData.body.material.emissiveIntensity = state === 'on' ? 0.35 : state === 'fail' ? 0.25 : 0.05;
    if (state === 'fail' && g.userData.body) g.userData.body.material.emissive.set(0xf85149); else if (g.userData.body) g.userData.body.material.emissive.set(g.userData.base);
  }
  clearHL() { for (const id in this.b) this.hl(id, null); }
  setBeacon(id, on) { for (const k in this.b) if (this.b[k].userData.beacon) this.b[k].userData.beacon.visible = on && k === id; }

  /* ---------- animação da requisição ---------- */
  send(res, label, onStep, onDone) {
    const pts = []; const tr = res.trace;
    tr.forEach((s, i) => pts.push({ x: LX[s.layer], layer: s.layer, i, ok: s.ok }));
    const back = []; const lastX = pts[pts.length - 1].x;
    // volta: passa pelas camadas em ordem inversa até o cliente
    const order = ['banco', 'repository', 'service', 'validacao', 'guard', 'controller', 'middleware', 'azure', 'cliente'];
    order.forEach(l => { if (LX[l] < lastX) back.push({ x: LX[l], layer: l, back: true }); });
    this.anim = { pts, back, k: 0, i: 0, phase: 'go', t: 0, res, label, onStep, onDone };
    this.clearHL(); this.packet.visible = true; this.packet.position.set(LX.cliente, PY, TRACK_Z); this.packetLabel(label);
    if (this.arm) this.arm.rotation.x = 0;
  }
  skip() { if (!this.anim) return; const a = this.anim; while (this.anim === a) this.tick(1, 0); }
  tick(dt, t) {
    if (this.gears) this.gears.forEach((g, i) => g.rotation.z += dt * (i % 2 ? -1 : 1) * (this.anim ? 3 : 0.4));
    if (this.cloud) this.cloud.position.y = 58 + Math.sin(t * 0.6) * 1.5;
    for (const b of this.featBlocks) b.position.y += (b.userData.targetY - b.position.y) * Math.min(1, dt * 5);
    for (const k in this.b) { const bc = this.b[k].userData.beacon; if (bc?.visible) bc.material.color.setHSL(0, 1, 0.35 + 0.25 * Math.sin(t * 8)); }
    const a = this.anim; if (!a) return;
    const DW = 0.32 / this.speed, MV = 0.3 / this.speed;
    a.t += dt;
    if (a.phase === 'go') {
      const p = a.pts[a.i];
      const from = a.i ? a.pts[a.i - 1].x : LX.cliente;
      const dur = Math.abs(p.x - from) < 0.1 ? 0.01 : MV;
      const k = Math.min(1, a.t / dur); this.packet.position.x = from + (p.x - from) * k; this.packet.position.y = PY + Math.sin(k * Math.PI) * 2;
      if (k >= 1 && !a.arrived) {
        a.arrived = true; this.hl(p.layer, p.ok ? 'on' : 'fail'); a.onStep?.(p.i);
        if (p.layer === 'guard' && p.ok && this.arm) a.lift = true;
        if (p.layer === 'validacao' && this.scanBar) this.scanBar.material.color.set(p.ok ? 0x3fb950 : 0xf85149);
        if (p.layer === 'repository' || p.layer === 'banco') this.flowT = 1;
      }
      if (a.lift && this.arm) this.arm.rotation.x = Math.min(1.3, this.arm.rotation.x + dt * 6);
      if (a.arrived && a.t >= dur + DW) {
        if (p.layer !== 'cliente') this.hl(p.layer, p.ok ? 'ok' : 'fail');
        a.i++; a.t = 0; a.arrived = false;
        if (a.i >= a.pts.length) {
          a.phase = 'back'; a.i = 0; const st = a.res.status;
          this.packetLabel(st + ' ' + (st < 300 ? '✔' : st < 500 ? '✖' : '💥'), st < 300 ? '#2ea043' : st < 500 ? '#d29922' : '#da3633');
        }
      }
    } else {
      const from = a.i ? a.back[a.i - 1].x : a.pts[a.pts.length - 1].x;
      const p = a.back[a.i];
      if (!p) { this.anim = null; this.packet.position.x = LX.cliente; a.onDone?.(); return; }
      const k = Math.min(1, a.t / (MV * 0.6)); this.packet.position.x = from + (p.x - from) * k; this.packet.position.y = PY + Math.sin(k * Math.PI) * 1.2;
      if (k >= 1) { a.i++; a.t = 0; }
    }
    if (this.flowT > 0) { this.flowT -= dt; this.flow.forEach((d, i) => { d.visible = this.flowT > 0; d.position.x = ((t * 30 + i * 8) % 40); }); }
  }
}
