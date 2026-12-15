/* Motor simulado da API de locação (whitelabel): devolve o resultado e o rastro por camada */
export const LAYERS = ['cliente', 'azure', 'middleware', 'controller', 'guard', 'validacao', 'service', 'repository', 'banco'];
export const STATUS = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Entity', 500: 'Internal Server Error' };
export const TOKENS = {
  nenhum: { nome: 'Sem token' },
  ana: { nome: 'Ana (cliente)', user: 2, jwt: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIyIiwiZXhwIjoxOTk5OTk5OTk5fQ.k3Yp' },
  admin: { nome: 'Admin', user: 1, jwt: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwiZXhwIjoxOTk5OTk5OTk5fQ.Qx8a' },
  vencido: { nome: 'Ana (token vencido)', jwt: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIyIiwiZXhwIjoxNzAwMDAwMDAwfQ.Zr2m', erro: 'Token expirado (exp no passado)' }
};
const ENUM = ['disponivel', 'locado', 'manutencao'];
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
export const diasEntre = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
export const r2 = (x) => Math.round(x * 100) / 100;
export function calcularMulta(atraso, diaria) { if (atraso <= 1) return 0; return r2(atraso * diaria * 1.2); }

export class ApiSim {
  constructor() { this.flags = { devolucao: false, bugDevolucao: false, lento: false }; this.reset(); }
  reset() {
    this.db = {
      usuarios: [{ id: 1, nome: 'Admin', email: 'admin@locadora.exemplo', role: 'admin' }, { id: 2, nome: 'Ana', email: 'ana@exemplo.com', role: 'cliente' }, { id: 3, nome: 'Bruno', email: 'bruno@exemplo.com', role: 'cliente' }],
      itens: [
        { id: 1, nome: 'Projetor', valor_diaria: 80, status: 'disponivel' },
        { id: 2, nome: 'Notebook', valor_diaria: 120, status: 'locado' },
        { id: 3, nome: 'Caixa de som', valor_diaria: 45, status: 'disponivel' },
        { id: 4, nome: 'Câmera', valor_diaria: 150, status: 'manutencao' },
        { id: 5, nome: 'Tripé', valor_diaria: 20, status: 'disponivel' }
      ],
      locacoes: [
        { id: 1, usuario_id: 2, item_id: 2, data_inicio: '2026-03-01', data_fim: '2026-03-10', valor_total: 972, status: 'ativa' },
        { id: 2, usuario_id: 3, item_id: 3, data_inicio: '2026-02-01', data_fim: '2026-02-03', valor_total: 90, status: 'devolvida', data_devolucao: '2026-02-03', multa: 0 }
      ]
    };
  }
  nextId(t) { return Math.max(0, ...this.db[t].map(x => x.id)) + 1; }

  handle(req) {
    const T = [], out = { trace: T, status: 0, body: null, ms: 0, db: null, changed: null };
    const step = (layer, note, ok = true, ms = 2) => { T.push({ layer, note, ok }); out.ms += ms; };
    const fail = (layer, status, detail, note) => { step(layer, note || detail, false, 1); out.status = status; out.body = { statusCode: status, message: detail }; out.failAt = layer; return out; };
    const done = (status, body) => { out.status = status; out.body = body; return out; };
    const method = (req.method || 'GET').toUpperCase();
    const [rawPath, qs] = String(req.path || '/').trim().split('?');
    const path = rawPath.replace(/\/+$/, '') || '/';
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    const tok = TOKENS[req.token || 'nenhum'];
    step('cliente', method + ' ' + req.path + (tok.jwt ? ' com Authorization: Bearer …' : ' sem cabeçalho Authorization'), true, 0);
    step('azure', 'HTTPS recebido pela Azure e entregue a uma instância da API', true, 8);
    step('middleware', 'CORS liberado · log: "' + method + ' ' + path + '"', true, 1);

    // ---------- roteamento ----------
    const seg = path.split('/').filter(Boolean);
    let route = null, params = {};
    const R = (m, pattern, name, extra) => {
      const ps = pattern.split('/').filter(Boolean); if (ps.length !== seg.length) return false;
      const pr = {}; for (let i = 0; i < ps.length; i++) { if (ps[i][0] === ':') pr[ps[i].slice(1)] = seg[i]; else if (ps[i] !== seg[i]) return false; }
      return { m, name, params: pr, extra };
    };
    const table = [
      ['GET', '/itens', 'listarItens'], ['POST', '/itens', 'criarItem'],
      ['GET', '/itens/:id', 'buscarItem'], ['PUT', '/itens/:id', 'substituirItem'], ['DELETE', '/itens/:id', 'excluirItem'],
      ['GET', '/locacoes', 'listarLocacoes'], ['POST', '/locacoes', 'criarLocacao'],
      ['PATCH', '/locacoes/:id/devolucao', 'devolver', 'devolucao']
    ];
    const matches = table.map(([m, p, n, f]) => (!f || this.flags[f]) && R(m, p, n)).filter(Boolean);
    route = matches.find(r => r.m === method);
    if (!matches.length) {
      if (seg[0] === 'locacoes' && seg[2] === 'devolucao' && !this.flags.devolucao) return fail('controller', 404, 'Cannot ' + method + ' ' + path, 'Nenhuma rota atende ' + path + '. A devolução ainda não existe: ela é construída na Estação 2.');
      return fail('controller', 404, 'Cannot ' + method + ' ' + path, 'Nenhuma rota atende ' + method + ' ' + path);
    }
    if (!route) return fail('controller', 405, 'Method Not Allowed', 'O caminho existe, mas não aceita ' + method + ' (aceita: ' + matches.map(m => m.m).join(', ') + ')');
    params = route.params;
    step('controller', 'Rota encontrada: ' + route.m + ' ' + table.find(t => t[2] === route.name)[1] + ' → ' + route.name + '()', true, 1);

    // ---------- autenticação ----------
    const publica = ['listarItens', 'buscarItem'].includes(route.name);
    const soAdmin = ['criarItem', 'substituirItem', 'excluirItem'].includes(route.name);
    let user = null;
    if (publica) step('guard', 'Rota pública: não exige token', true, 0);
    else {
      if (!tok.jwt) return fail('guard', 401, 'Unauthorized', 'Sem cabeçalho Authorization: Bearer <token> → 401');
      if (tok.erro) return fail('guard', 401, 'Unauthorized', tok.erro + ' → 401');
      user = this.db.usuarios.find(u => u.id === tok.user);
      if (soAdmin && user.role !== 'admin') return fail('guard', 403, 'Forbidden', 'Token válido de ' + user.nome + ', mas a rota é só para admin → 403');
      step('guard', 'JWT válido: assinatura e validade (exp) conferidas · usuário ' + user.nome + ' (' + user.role + ')', true, 2);
    }

    // ---------- validação ----------
    let body = null;
    const precisaCorpo = ['criarItem', 'substituirItem', 'criarLocacao', 'devolver'].includes(route.name);
    if (precisaCorpo) {
      try { body = req.body && req.body.trim() ? JSON.parse(req.body) : {}; } catch (e) { return fail('validacao', 400, 'JSON malformado', 'O corpo não é um JSON válido (confira aspas e vírgulas) → 400'); }
      if (typeof body !== 'object' || Array.isArray(body) || body === null) return fail('validacao', 422, 'O corpo deve ser um objeto JSON', 'O corpo deve ser um objeto { … } → 422');
    }
    const erros = [];
    const idNum = (v) => /^\d+$/.test(v) ? +v : null;
    if (params.id !== undefined && idNum(params.id) === null) erros.push('id deve ser um número inteiro');
    if (route.name === 'listarItens' && q.status && !ENUM.includes(q.status)) erros.push('status deve ser: ' + ENUM.join(', '));
    if (route.name === 'criarItem' || route.name === 'substituirItem') {
      if (typeof body.nome !== 'string' || !body.nome.trim()) erros.push('nome: texto obrigatório');
      if (typeof body.valor_diaria !== 'number') erros.push('valor_diaria: número obrigatório');
      else if (body.valor_diaria <= 0) erros.push('valor_diaria: deve ser maior que 0');
      if (route.name === 'substituirItem' && body.status === undefined) erros.push('status: obrigatório no PUT (substitui o item inteiro)');
      if (body.status !== undefined && !ENUM.includes(body.status)) erros.push('status deve ser: ' + ENUM.join(', '));
    }
    if (route.name === 'criarLocacao') {
      if (!Number.isInteger(body.item_id)) erros.push('item_id: número inteiro obrigatório');
      if (!isDate(body.data_inicio)) erros.push('data_inicio: data AAAA-MM-DD obrigatória');
      if (!isDate(body.data_fim)) erros.push('data_fim: data AAAA-MM-DD obrigatória');
      if (isDate(body.data_inicio) && isDate(body.data_fim) && diasEntre(body.data_inicio, body.data_fim) <= 0) erros.push('data_fim deve ser depois de data_inicio');
    }
    if (route.name === 'devolver' && !this.flags.bugDevolucao) {
      if (!isDate(body.data_devolucao)) erros.push('data_devolucao: data AAAA-MM-DD obrigatória');
    }
    if (erros.length) return fail('validacao', 422, erros, 'Dados inválidos: ' + erros.join('; ') + ' → 422');
    step('validacao', precisaCorpo ? 'Corpo válido: campos e tipos conferidos' : (params.id !== undefined || q.status ? 'Parâmetros válidos' : 'Nada a validar'), true, 1);

    // ---------- service + repository + banco ----------
    const D = this.db, id = params.id !== undefined ? +params.id : null;
    const query = (mongo, sql) => { out.db = { mongo, sql }; };
    const repo = (note, ms = 3) => step('repository', note, true, ms);
    const banco = (note, ms = 4) => step('banco', note, true, ms);
    const svc = (note) => step('service', note, true, 2);
    step('service', 'O controller chama ' + route.name + '() no service', true, 1);
    switch (route.name) {
      case 'listarItens': {
        svc(q.status ? 'Repassa o filtro status=' + q.status : 'Sem filtro: lista tudo');
        const filtro = q.status ? { status: q.status } : {};
        query('db.itens.find(' + JSON.stringify(filtro).replace(/"(\w+)":/g, '$1: ') + ')', 'SELECT * FROM itens' + (q.status ? " WHERE status = '" + q.status + "'" : '') + ';');
        repo('Monta a consulta'); const r = D.itens.filter(i => !q.status || i.status === q.status); banco(r.length + ' registro(s) encontrados');
        return done(200, r);
      }
      case 'buscarItem': {
        query('db.itens.findOne({ id: ' + id + ' })', 'SELECT * FROM itens WHERE id = ' + id + ';');
        repo('Busca por id'); const it = D.itens.find(i => i.id === id); banco(it ? '1 registro' : '0 registros');
        if (!it) return fail('service', 404, 'Item não encontrado', 'Item ' + id + ' não existe → 404 (quem decide é o service)');
        svc('Item encontrado'); return done(200, it);
      }
      case 'criarItem': {
        const novo = { id: this.nextId('itens'), nome: body.nome.trim(), valor_diaria: body.valor_diaria, status: body.status || 'disponivel' };
        svc('Novo item com status "' + novo.status + '"');
        query('db.itens.insertOne(' + JSON.stringify(novo) + ')', "INSERT INTO itens (nome, valor_diaria, status) VALUES ('" + novo.nome + "', " + novo.valor_diaria + ", '" + novo.status + "');");
        repo('Insere'); D.itens.push(novo); banco('Gravado com id ' + novo.id, 6); out.changed = 'itens';
        return done(201, novo);
      }
      case 'substituirItem': {
        const it = D.itens.find(i => i.id === id);
        if (!it) return fail('service', 404, 'Item não encontrado', 'Item ' + id + ' não existe → 404');
        svc('Substitui o item inteiro (PUT)'); Object.assign(it, { nome: body.nome.trim(), valor_diaria: body.valor_diaria, status: body.status });
        query('db.itens.replaceOne({ id: ' + id + ' }, …)', 'UPDATE itens SET nome = …, valor_diaria = …, status = … WHERE id = ' + id + ';');
        repo('Atualiza'); banco('1 registro alterado', 5); out.changed = 'itens'; return done(200, it);
      }
      case 'excluirItem': {
        const it = D.itens.find(i => i.id === id);
        if (!it) return fail('service', 404, 'Item não encontrado', 'Item ' + id + ' não existe → 404');
        if (D.locacoes.some(l => l.item_id === id && l.status === 'ativa')) return fail('service', 409, 'Item tem locação ativa', 'O item ' + it.nome + ' tem locação ativa: excluir deixaria a locação "órfã" (no PostgreSQL, a chave estrangeira recusa) → 409');
        svc('Pode excluir'); query('db.itens.deleteOne({ id: ' + id + ' })', 'DELETE FROM itens WHERE id = ' + id + ';');
        repo('Remove'); D.itens = D.itens.filter(i => i.id !== id); banco('1 registro removido'); out.changed = 'itens'; return done(204, null);
      }
      case 'listarLocacoes': {
        const admin = user.role === 'admin';
        svc(admin ? 'Admin vê todas as locações' : 'Cliente vê só as próprias (usuario_id = ' + user.id + ', tirado do token)');
        query('db.locacoes.find(' + (admin ? '{}' : '{ usuario_id: ' + user.id + ' }') + ')', 'SELECT * FROM locacoes' + (admin ? '' : ' WHERE usuario_id = ' + user.id) + ';');
        repo('Monta a consulta');
        const r = D.locacoes.filter(l => admin || l.usuario_id === user.id);
        if (this.flags.lento) { banco('COLLSCAN: varreu 2.048.311 documentos para achar ' + r.length, 4700); out.slow = true; }
        else banco(r.length + ' registro(s)' + (this.flags.indice ? ' via índice em usuario_id' : ''));
        return done(200, r);
      }
      case 'criarLocacao': {
        query('db.itens.findOne({ id: ' + body.item_id + ' })', 'SELECT * FROM itens WHERE id = ' + body.item_id + ';');
        repo('Busca o item'); const it = D.itens.find(i => i.id === body.item_id); banco(it ? 'Item encontrado' : '0 registros');
        if (!it) return fail('service', 404, 'Item não encontrado', 'Item ' + body.item_id + ' não existe → 404');
        if (it.status !== 'disponivel') return fail('service', 409, 'Item indisponível (' + it.status + ')', it.nome + ' está "' + it.status + '": regra de negócio impede a locação → 409');
        const dias = diasEntre(body.data_inicio, body.data_fim); let total = dias * it.valor_diaria; const desc = dias >= 7;
        if (desc) total *= 0.9; total = r2(total);
        svc(dias + ' dia(s) × R$ ' + it.valor_diaria + (desc ? ' − 10% (7 dias ou mais)' : '') + ' = R$ ' + total.toFixed(2));
        const loc = { id: this.nextId('locacoes'), usuario_id: user.id, item_id: it.id, data_inicio: body.data_inicio, data_fim: body.data_fim, valor_total: total, status: 'ativa' };
        query('db.locacoes.insertOne(…) + db.itens.updateOne({ id: ' + it.id + ' }, { $set: { status: "locado" } })', 'INSERT INTO locacoes (…) VALUES (…); UPDATE itens SET status = \'locado\' WHERE id = ' + it.id + ';');
        repo('Insere a locação e marca o item como locado'); D.locacoes.push(loc); it.status = 'locado'; banco('Gravado com id ' + loc.id, 7); out.changed = 'locacoes';
        return done(201, loc);
      }
      case 'devolver': {
        query('db.locacoes.findOne({ id: ' + id + ' })', 'SELECT * FROM locacoes WHERE id = ' + id + ';');
        repo('Busca a locação'); const loc = D.locacoes.find(l => l.id === id); banco(loc ? '1 registro' : '0 registros');
        if (!loc) return fail('service', 404, 'Locação não encontrada', 'Locação ' + id + ' não existe → 404');
        if (loc.usuario_id !== user.id && user.role !== 'admin') return fail('service', 403, 'Forbidden', 'A locação é de outra pessoa → 403');
        if (loc.status === 'devolvida') return fail('service', 409, 'Locação já devolvida', 'Essa locação já foi devolvida → 409');
        if (this.flags.bugDevolucao && !isDate(body.data_devolucao)) {
          step('service', "TypeError: Cannot read properties of undefined (reading 'split') em diasEntre()", false, 1);
          out.status = 500; out.body = { statusCode: 500, message: 'Internal server error' }; out.failAt = 'service'; out.crash = true; return out;
        }
        if (diasEntre(loc.data_inicio, body.data_devolucao) < 0) return fail('service', 422, 'data_devolucao antes do início da locação', 'Devolução antes do início da locação → 422');
        const it = D.itens.find(i => i.id === loc.item_id);
        const atraso = diasEntre(loc.data_fim, body.data_devolucao), multa = calcularMulta(atraso, it.valor_diaria);
        svc('Atraso de ' + atraso + ' dia(s) → multa R$ ' + multa.toFixed(2) + (atraso <= 1 ? ' (tolerância de 1 dia)' : ' (' + atraso + ' × R$ ' + r2(it.valor_diaria * 1.2) + ')') + ' · item volta para "disponivel"');
        Object.assign(loc, { data_devolucao: body.data_devolucao, multa, status: 'devolvida' }); it.status = 'disponivel';
        query('db.locacoes.updateOne({ id: ' + id + ' }, { $set: { … } })', "UPDATE locacoes SET data_devolucao = '" + body.data_devolucao + "', multa = " + multa + ", status = 'devolvida' WHERE id = " + id + ';');
        repo('Atualiza a locação e o item'); banco('2 registros alterados', 6); out.changed = 'locacoes';
        return done(200, { id: loc.id, data_devolucao: loc.data_devolucao, multa, status: loc.status });
      }
    }
    return done(500, { message: 'rota sem implementação' });
  }
}
