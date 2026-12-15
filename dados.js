/* =========================================================================
   Intensivo Backend 3D – INF8 · conteúdo editável
   API de locação "whitelabel" (usuarios, itens, locacoes) – a mesma do curso.
   Dados fictícios. Edite os textos à vontade; mantenha os nomes das chaves.
   ========================================================================= */
window.INF8 = {

  /* ---------- Abertura ---------- */
  trabalho: [
    { ic: '🏗️', t: 'Desenvolvo e evoluo aplicações e funcionalidades de backend com Node.js, NestJS e MongoDB, usando serviços da Microsoft Azure.', est: '1', nome: 'A viagem da requisição' },
    { ic: '🧩', t: 'Implemento novas funcionalidades alinhadas a requisitos técnicos e de negócio, com otimização de processos e evolução contínua dos sistemas.', est: '2', nome: 'Nova funcionalidade' },
    { ic: '🧪', t: 'Escrevo testes unitários com Jest para garantir qualidade, confiabilidade e facilidade de manutenção do código.', est: '3', nome: 'Fábrica de testes' },
    { ic: '🚨', t: 'Analiso, identifico e corrijo bugs, sustentando a estabilidade, o desempenho e a disponibilidade dos produtos.', est: '4', nome: 'Plantão' }
  ],
  ponte: [
    ['Linguagem', 'Node.js + TypeScript', 'Python'],
    ['Framework da API', 'NestJS', 'FastAPI'],
    ['Validação de dados', 'DTO + class-validator', 'Pydantic'],
    ['Banco de dados', 'MongoDB (documentos)', 'PostgreSQL (tabelas)'],
    ['Acesso ao banco', 'Mongoose', 'SQLAlchemy'],
    ['Testes unitários', 'Jest', 'pytest'],
    ['Nuvem', 'Microsoft Azure (App Service, Application Insights)', 'qualquer nuvem (Azure, Render, Railway…)'],
    ['Documentação da API', 'Swagger (@nestjs/swagger)', 'Swagger automático em /docs']
  ],
  roteiro: [
    { p: '1º período', t: 'Abertura (10 min): o que faz um dev backend · Estação 1 (40 min): a viagem da requisição e os desafios 1 a 5' },
    { p: '2º período', t: 'Estação 1 (15 min): desafios 6 a 8 · Estação 2 (35 min): da conversa com o cliente à funcionalidade de devolução' },
    { p: '3º período', t: 'Estação 3 (50 min): testes unitários e a caça aos mutantes' },
    { p: '4º período', t: 'Estação 4 (40 min): plantão – erro 500, lentidão e deploy · Fechamento (10 min): ponte para a aula 2 (FastAPI) e evidência' }
  ],

  /* ---------- Camadas (Estação 1) ---------- */
  camadas: {
    cliente: { nome: 'Cliente', o: 'Navegador, app ou Swagger. Monta a requisição HTTP: método, URL, cabeçalhos e corpo JSON.' },
    azure: { nome: 'Azure App Service', o: 'A nuvem recebe a requisição HTTPS e entrega para uma das instâncias da API. Se o tráfego crescer, a Azure liga mais instâncias (escala horizontal). Os logs vão para o Application Insights.' },
    middleware: { nome: 'Middleware (CORS e logs)', o: 'Roda em toda requisição, antes da rota: libera as origens permitidas (CORS) e registra o log de entrada.',
      nest: "// main.ts\napp.enableCors({ origin: ['https://loja.exemplo'] });\napp.useGlobalInterceptors(new LoggingInterceptor());",
      fast: "app.add_middleware(\n    CORSMiddleware,\n    allow_origins=[\"https://loja.exemplo\"],\n    allow_methods=[\"*\"], allow_headers=[\"*\"],\n)" },
    guard: { nome: 'Autenticação (JWT)', o: 'Confere o cabeçalho Authorization: Bearer <token>. Sem token, token vencido ou adulterado: 401. Token válido mas sem permissão: 403.',
      nest: "@UseGuards(JwtAuthGuard)\n@Post()\ncriar(@Req() req, @Body() dto: CriarLocacaoDto) {\n  return this.service.criar(req.user.id, dto);\n}",
      fast: "@router.post(\"/locacoes\", status_code=201)\ndef criar(dados: LocacaoEntrada,\n          usuario = Depends(get_current_user)):\n    return service.criar(usuario.id, dados)" },
    controller: { nome: 'Controller / Rota', o: 'Descobre qual função atende o método + caminho. Lê parâmetros do caminho (/itens/5) e da query (?status=). Não tem regra de negócio: só recebe e repassa.',
      nest: "@Controller('itens')\nexport class ItensController {\n  constructor(private service: ItensService) {}\n\n  @Get()\n  listar(@Query('status') status?: string) {\n    return this.service.listar(status);\n  }\n}",
      fast: "@router.get(\"/itens\")\ndef listar(status: Optional[str] = None):\n    return service.listar(status)" },
    validacao: { nome: 'Validação (DTO / Pydantic)', o: 'Confere se o corpo tem os campos certos, nos tipos certos. Se não tiver, a requisição volta com 422 (ou 400) e nem chega na regra de negócio.',
      nest: "export class CriarItemDto {\n  @IsString() @IsNotEmpty()\n  nome: string;\n\n  @IsNumber() @IsPositive()\n  valor_diaria: number;\n}",
      fast: "class ItemEntrada(BaseModel):\n    nome: str = Field(min_length=1)\n    valor_diaria: float = Field(gt=0)" },
    service: { nome: 'Service (regra de negócio)', o: 'O coração da API: aplica as regras do negócio (item existe? está disponível? quanto custa?). É aqui que mora a maior parte dos testes unitários.',
      nest: "async criar(usuarioId: number, dto: CriarLocacaoDto) {\n  const item = await this.itens.buscar(dto.item_id);\n  if (!item) throw new NotFoundException('Item não encontrado');\n  if (item.status !== 'disponivel')\n    throw new ConflictException('Item indisponível');\n  const dias = diasEntre(dto.data_inicio, dto.data_fim);\n  let total = dias * item.valor_diaria;\n  if (dias >= 7) total *= 0.9; // 10% de desconto\n  return this.locacoes.salvar({ ...dto, usuario_id: usuarioId, valor_total: total });\n}",
      fast: "def criar(db, usuario_id: int, dados: LocacaoEntrada):\n    item = itens_repo.buscar(db, dados.item_id)\n    if item is None:\n        raise HTTPException(404, \"Item não encontrado\")\n    if item.status != \"disponivel\":\n        raise HTTPException(409, \"Item indisponível\")\n    dias = (dados.data_fim - dados.data_inicio).days\n    total = dias * item.valor_diaria\n    if dias >= 7:\n        total *= 0.9  # 10% de desconto\n    return locacoes_repo.salvar(db, dados, usuario_id, total)" },
    repository: { nome: 'Repository (acesso a dados)', o: 'Única camada que conversa com o banco. Se um dia trocarmos MongoDB por PostgreSQL, só ela muda.',
      nest: "@Injectable()\nexport class ItensRepository {\n  constructor(@InjectModel(Item.name) private model: Model<Item>) {}\n\n  listar(filtro: object) {\n    return this.model.find(filtro).lean();\n  }\n}",
      fast: "def listar(db: Session, status: str | None):\n    q = db.query(Item)\n    if status:\n        q = q.filter(Item.status == status)\n    return q.all()" },
    banco: { nome: 'Banco de dados', o: 'Guarda os dados de verdade. No MongoDB são documentos JSON em coleções; no PostgreSQL são linhas em tabelas com chave primária e estrangeira.' }
  },

  /* ---------- Desafios da Estação 1 ---------- */
  desafios: [
    { id: 'd1', t: 'Liste todos os itens', dica: 'GET /itens' },
    { id: 'd2', t: 'Liste só os itens disponíveis (filtro na query)', dica: 'GET /itens?status=disponivel' },
    { id: 'd3', t: 'Busque um item que não existe', dica: 'GET /itens/99 → 404' },
    { id: 'd4', t: 'Tente cadastrar um item sem estar logado', dica: 'POST /itens sem token → 401' },
    { id: 'd5', t: 'Cadastre um item com valor_diaria negativo (como admin)', dica: '→ 422: a validação barra antes da regra' },
    { id: 'd6', t: 'Cadastre um item válido (como admin)', dica: 'POST /itens → 201 Created' },
    { id: 'd7', t: 'Tente alugar um item que já está locado', dica: 'POST /locacoes com item_id 2 → 409' },
    { id: 'd8', t: 'Faça uma locação de 7 dias ou mais e confira o desconto', dica: 'POST /locacoes com item 1 → 201' }
  ],

  /* ---------- Estação 2 – nova funcionalidade ---------- */
  feature: {
    pedido: 'Oi, pessoal! Os clientes estão devolvendo os equipamentos atrasados e ninguém cobra nada. Quero que o sistema registre a devolução e calcule a multa sozinho. Dá uma tolerância de 1 dia, que às vezes o pessoal chega no dia seguinte cedinho. Passou disso, cobra todos os dias de atraso, cada um pela diária mais 20%. E o item tem que voltar a ficar disponível, né?',
    quem: 'Marta, gerente da locadora (cliente)',
    passos: [
      { id: 'criterio', titulo: 'Critério de aceite', pergunta: 'Qual critério de aceite deixa a regra clara e TESTÁVEL?', bloco: 'Critério',
        ops: [
          { t: 'O sistema deve cobrar uma multa justa pelos atrasos.', ok: false, f: '"Justa" não dá para testar: quanto é justo? Um critério precisa de números.' },
          { t: 'Projetor (diária R$ 80), prazo até 10/03, devolvido em 13/03: 3 dias de atraso → multa de R$ 288,00 (3 × 96) e o item volta para "disponivel". Devolvido em 11/03 (1 dia): multa R$ 0,00.', ok: true, f: 'Isso! Exemplo concreto, com entrada e saída esperada. Vai virar teste na Estação 3.' },
          { t: 'A devolução deve ser rápida e bonita.', ok: false, f: 'Isso é desejo, não critério de aceite. Não diz o que calcular.' }
        ] },
      { id: 'endpoint', titulo: 'Endpoint', pergunta: 'Qual método e caminho combinam com "registrar a devolução de uma locação"?', bloco: 'Rota',
        ops: [
          { t: 'DELETE /locacoes/{id}', ok: false, f: 'Apagaria a locação e o histórico de cobrança! Devolver não é excluir.' },
          { t: 'GET /locacoes/{id}/devolucao', ok: false, f: 'GET só consulta, não pode alterar dados no servidor.' },
          { t: 'PATCH /locacoes/{id}/devolucao', ok: true, f: 'Certo: PATCH atualiza parte de um recurso que já existe (a locação ganha data de devolução, multa e status).' },
          { t: 'POST /itens', ok: false, f: 'Isso cria um item novo no catálogo, nada a ver com devolução.' }
        ] },
      { id: 'dto', titulo: 'Dados de entrada (DTO / schema)', pergunta: 'O que o cliente da API precisa mandar no corpo?', bloco: 'DTO',
        ops: [
          { t: '{ "data_devolucao": "2026-03-13" }', ok: true, f: 'Só isso. O id vem no caminho, o usuário vem do token e a multa é calculada pelo servidor.' },
          { t: '{ "data_devolucao": "2026-03-13", "multa": 0 }', ok: false, f: 'Perigo! Se o cliente manda a multa, ele escolhe pagar zero. Valor é sempre calculado no backend.' },
          { t: '{ "usuario_id": 2, "data_devolucao": "2026-03-13" }', ok: false, f: 'O usuário vem do token JWT. Aceitar no corpo deixaria alguém devolver a locação de outra pessoa.' }
        ] },
      { id: 'valid', titulo: 'Validações e erros', pergunta: 'Que conjunto de verificações e códigos de status está completo e correto?', bloco: 'Validação',
        ops: [
          { t: 'Sem token → 401 · locação não existe → 404 · data inválida ou antes do início → 422 · já devolvida → 409 · locação de outra pessoa → 403', ok: true, f: 'Completo! Cada erro com o código que explica de quem é a culpa.' },
          { t: 'Qualquer problema → 500', ok: false, f: '500 quer dizer "o servidor quebrou". Erros previsíveis do cliente são 4xx.' },
          { t: 'Só verificar no frontend, o backend confia', ok: false, f: 'Qualquer um chama a API direto (Postman, curl). A validação do backend é obrigatória.' }
        ] },
      { id: 'regra', titulo: 'Regra no service', pergunta: 'Qual versão da regra está certa?', bloco: 'Service',
        ops: [
          { t: 'atraso = dias(data_fim, data_devolucao)\nmulta = atraso > 1 ? atraso × diaria × 1,2 : 0\nlocação.status = "devolvida"; item.status = "disponivel"', ok: true, f: 'Exato: tolerância de 1 dia; passou disso, todos os dias com 20% a mais. E libera o item.' },
          { t: 'atraso = dias(data_fim, data_devolucao)\nmulta = (atraso − 1) × diaria × 1,2\nlocação.status = "devolvida"', ok: false, f: 'Dois erros: cobra só os dias além da tolerância (a Marta pediu todos) e esquece de liberar o item.' },
          { t: 'multa = atraso × diaria\n(calculada no controller)', ok: false, f: 'Esqueceu os 20% e colocou regra de negócio no controller, onde fica difícil de testar.' }
        ] },
      { id: 'resposta', titulo: 'Resposta', pergunta: 'O que a API devolve quando dá certo?', bloco: 'Resposta',
        ops: [
          { t: '200 OK com { id, data_devolucao, multa, status: "devolvida" }', ok: true, f: 'Isso: a locação foi atualizada e o cliente precisa ver a multa.' },
          { t: '201 Created', ok: false, f: '201 é para quando um recurso NOVO é criado. Aqui atualizamos um que já existia.' },
          { t: '204 No Content', ok: false, f: 'Sem corpo, o cliente não fica sabendo o valor da multa.' }
        ] },
      { id: 'camadas', titulo: 'Cada coisa no seu lugar', pergunta: 'Em qual camada fica cada parte da funcionalidade?', bloco: 'Camadas', tipo: 'match',
        itens: [
          { t: 'Receber PATCH /locacoes/{id}/devolucao', ok: 'controller' },
          { t: 'Conferir que data_devolucao é uma data válida', ok: 'validacao' },
          { t: 'Calcular a multa e liberar o item', ok: 'service' },
          { t: 'Salvar a locação atualizada no banco', ok: 'repository' }
        ] }
    ],
    codigoNest: "// locacoes.controller.ts\n@UseGuards(JwtAuthGuard)\n@Patch(':id/devolucao')\ndevolver(@Param('id', ParseIntPipe) id: number,\n         @Body() dto: DevolucaoDto, @Req() req) {\n  return this.service.devolver(id, dto, req.user);\n}\n\n// devolucao.dto.ts\nexport class DevolucaoDto {\n  @IsDateString()\n  data_devolucao: string;\n}\n\n// locacoes.service.ts\nasync devolver(id: number, dto: DevolucaoDto, user: Usuario) {\n  const loc = await this.repo.buscar(id);\n  if (!loc) throw new NotFoundException('Locação não encontrada');\n  if (loc.usuario_id !== user.id && user.role !== 'admin')\n    throw new ForbiddenException();\n  if (loc.status === 'devolvida') throw new ConflictException('Já devolvida');\n  const item = await this.itens.buscar(loc.item_id);\n  loc.multa = calcularMulta(diasEntre(loc.data_fim, dto.data_devolucao), item.valor_diaria);\n  loc.data_devolucao = dto.data_devolucao; loc.status = 'devolvida';\n  item.status = 'disponivel';\n  await this.itens.salvar(item);\n  return this.repo.salvar(loc);\n}\n\n// multa.ts\nexport function calcularMulta(atraso: number, diaria: number): number {\n  if (atraso <= 1) return 0;\n  return Math.round(atraso * diaria * 1.2 * 100) / 100;\n}",
    codigoFast: "# routers/locacoes.py\n@router.patch(\"/locacoes/{id}/devolucao\")\ndef devolver(id: int, dados: DevolucaoEntrada,\n             db: Session = Depends(get_db),\n             usuario = Depends(get_current_user)):\n    return service.devolver(db, id, dados, usuario)\n\n# schemas.py\nclass DevolucaoEntrada(BaseModel):\n    data_devolucao: date\n\n# services/locacoes.py\ndef devolver(db, id, dados, usuario):\n    loc = locacoes_repo.buscar(db, id)\n    if loc is None:\n        raise HTTPException(404, \"Locação não encontrada\")\n    if loc.usuario_id != usuario.id and usuario.role != \"admin\":\n        raise HTTPException(403)\n    if loc.status == \"devolvida\":\n        raise HTTPException(409, \"Já devolvida\")\n    item = itens_repo.buscar(db, loc.item_id)\n    atraso = (dados.data_devolucao - loc.data_fim).days\n    loc.multa = calcular_multa(atraso, item.valor_diaria)\n    loc.data_devolucao = dados.data_devolucao\n    loc.status = \"devolvida\"\n    item.status = \"disponivel\"\n    db.commit()\n    return loc\n\n# multa.py\ndef calcular_multa(atraso: int, diaria: float) -> float:\n    if atraso <= 1:\n        return 0.0\n    return round(atraso * diaria * 1.2, 2)"
  },

  /* ---------- Estação 3 – testes ---------- */
  testes: {
    regra: 'calcularMulta(atraso, diaria): até 1 dia de atraso não paga; a partir de 2 dias, paga todos os dias de atraso, cada um pela diária + 20%. Devolução adiantada (atraso negativo) também não paga.',
    versoes: [
      { id: 'certa', nome: 'Versão oficial', correta: true, cod: 'if (atraso <= 1) return 0;\nreturn atraso * diaria * 1.2;' },
      { id: 'm1', nome: 'Mutante 1', cod: 'if (atraso <= 2) return 0;\nreturn atraso * diaria * 1.2;', bug: 'Tolerância errada: 2 dias de atraso saem de graça.' },
      { id: 'm2', nome: 'Mutante 2', cod: 'if (atraso <= 1) return 0;\nreturn (atraso - 1) * diaria * 1.2;', bug: 'Cobra só os dias além da tolerância.' },
      { id: 'm3', nome: 'Mutante 3', cod: 'if (atraso <= 1) return 0;\nreturn atraso * diaria;', bug: 'Esqueceu os 20%.' },
      { id: 'm4', nome: 'Mutante 4', cod: 'if (atraso === 1) return 0;\nreturn atraso * diaria * 1.2;', bug: 'Devolução adiantada (atraso negativo) gera multa negativa: a locadora pagaria o cliente!' }
    ],
    inicial: [{ desc: '3 dias de atraso, projetor', atraso: 3, diaria: 80, esperado: 288 }],
    mock: "// Teste do SERVICE sem tocar no banco: o repository vira um dublê (mock)\nconst repo = { buscar: jest.fn().mockResolvedValue({ id: 1, data_fim: '2026-03-10', status: 'ativa' }), salvar: jest.fn(x => x) };\nconst service = new LocacoesService(repo as any, itensRepoMock);\n\nit('devolver calcula a multa e salva', async () => {\n  const r = await service.devolver(1, { data_devolucao: '2026-03-13' }, admin);\n  expect(r.multa).toBe(288);\n  expect(repo.salvar).toHaveBeenCalledTimes(1);\n});",
    mockPy: "# pytest: o repositório vira um dublê com unittest.mock\nfrom unittest.mock import MagicMock\n\ndef test_devolver_calcula_multa():\n    repo = MagicMock()\n    repo.buscar.return_value = Locacao(id=1, data_fim=date(2026, 3, 10), status=\"ativa\")\n    r = service.devolver(repo, 1, date(2026, 3, 13))\n    assert r.multa == 288\n    repo.salvar.assert_called_once()"
  },

  /* ---------- Estação 4 – plantão ---------- */
  plantao: {
    incidentes: [
      {
        id: 'erro500', titulo: '🔴 Erro 500 depois do deploy da devolução',
        alerta: 'Application Insights: a taxa de erros 5xx em PATCH /locacoes/{id}/devolucao subiu para 18% às 14h02.',
        logs: [
          ['INFO', '14:01:58', 'PATCH /locacoes/31/devolucao 200 43ms'],
          ['INFO', '14:02:03', 'GET /itens?status=disponivel 200 12ms'],
          ['ERROR', '14:02:07', "TypeError: Cannot read properties of undefined (reading 'split')\n    at diasEntre (src/util/datas.ts:4:22)\n    at LocacoesService.devolver (src/locacoes/locacoes.service.ts:41:18)\n    at LocacoesController.devolver (src/locacoes/locacoes.controller.ts:27:25)"],
          ['WARN', '14:02:07', 'PATCH /locacoes/33/devolucao 500 9ms  body={}'],
          ['INFO', '14:02:11', 'POST /locacoes 201 61ms'],
          ['ERROR', '14:02:15', "TypeError: Cannot read properties of undefined (reading 'split')\n    at diasEntre (src/util/datas.ts:4:22)\n    at LocacoesService.devolver (src/locacoes/locacoes.service.ts:41:18)"],
          ['WARN', '14:02:15', 'PATCH /locacoes/36/devolucao 500 7ms  body={"data":"2026-03-13"}'],
          ['INFO', '14:02:20', 'GET /locacoes 200 118ms']
        ],
        reproduzir: [
          { t: 'PATCH /locacoes/31/devolucao  { "data_devolucao": "2026-03-13" }', ok: false, f: 'Essa funciona (200). O problema aparece em outro tipo de corpo.' },
          { t: 'PATCH /locacoes/33/devolucao  { }', ok: true, f: 'Reproduzido: corpo sem data_devolucao → 500. Deveria ser 422!' },
          { t: 'GET /itens', ok: false, f: 'Essa rota nem aparece nos erros.' }
        ],
        camada: 'validacao',
        camadaFb: 'O service quebrou, mas a CAUSA é que a validação deixou passar um corpo sem data_devolucao. Erro do cliente tem que parar na validação com 422, não virar 500.',
        codigoBug: "export class DevolucaoDto {\n  @IsOptional()      // ← deixou o campo opcional!\n  @IsDateString()\n  data_devolucao?: string;\n}",
        correcoes: [
          { t: 'Envolver tudo num try/catch e devolver 200 com multa 0', ok: false, f: 'Esconde o erro e ainda dá multa zero para quem mandou dado errado. Pior que o bug!' },
          { t: 'Tornar data_devolucao obrigatória no DTO (tirar @IsOptional) → corpo vazio recebe 422', ok: true, f: 'Correção na causa. No FastAPI é declarar data_devolucao: date sem valor padrão.' },
          { t: 'Reiniciar o servidor na Azure', ok: false, f: 'O erro volta na próxima requisição igual. Reiniciar não corrige código.' },
          { t: 'Usar data_devolucao ?? hoje() no service', ok: false, f: 'Inventa uma data que o cliente não informou. Cobrança errada sem ninguém saber.' }
        ],
        testes: [
          { t: "it('devolução sem data_devolucao responde 422')", ok: true, f: 'Teste de regressão: se alguém recolocar o @IsOptional, o pipeline barra.' },
          { t: "it('a API está no ar')", ok: false, f: 'Não testa o bug corrigido.' },
          { t: 'Sem teste: o bug já foi corrigido', ok: false, f: 'Sem teste de regressão o bug pode voltar no próximo deploy.' }
        ]
      },
      {
        id: 'lento', titulo: '🐢 GET /locacoes ficou lento',
        alerta: 'Application Insights: latência p95 de GET /locacoes subiu de 120 ms para 4.800 ms. A coleção locacoes passou de 2 milhões de documentos.',
        logs: [
          ['INFO', '09:14:02', 'GET /locacoes 200 4712ms (usuario 2)'],
          ['WARN', '09:14:02', 'Consulta lenta: db.locacoes.find({ usuario_id: 2 })  planSummary: COLLSCAN  docsExamined: 2.048.311  nReturned: 14'],
          ['INFO', '09:14:05', 'GET /itens 200 15ms'],
          ['WARN', '09:14:09', 'Consulta lenta: db.locacoes.find({ usuario_id: 7 })  planSummary: COLLSCAN  docsExamined: 2.048.311  nReturned: 3'],
          ['INFO', '09:14:09', 'GET /locacoes 200 4890ms (usuario 7)']
        ],
        reproduzir: [
          { t: 'GET /locacoes como Ana (usuario 2)', ok: true, f: 'Reproduzido: 4,7 s para devolver 14 locações. O banco leu 2 milhões de documentos para achar 14.' },
          { t: 'GET /itens', ok: false, f: 'Essa continua rápida (15 ms).' }
        ],
        camada: 'banco',
        camadaFb: 'COLLSCAN quer dizer que o banco varreu a coleção inteira. No PostgreSQL o EXPLAIN mostraria "Seq Scan". Falta um índice no campo usado no filtro.',
        codigoBug: "// nenhum índice em usuario_id\nLocacaoSchema = SchemaFactory.createForClass(Locacao);",
        correcoes: [
          { t: 'Criar índice em usuario_id (e paginar a lista com ?page=&limit=)', ok: true, f: 'O banco vai direto nas 14 locações. MongoDB: createIndex({ usuario_id: 1 }) · PostgreSQL: CREATE INDEX ix_locacoes_usuario ON locacoes(usuario_id);' },
          { t: 'Aumentar a máquina na Azure (scale up)', ok: false, f: 'Paliativo caro: a varredura continua crescendo junto com a tabela.' },
          { t: 'Buscar tudo e filtrar no Node com .filter()', ok: false, f: 'Ainda pior: traz 2 milhões de documentos pela rede para a API.' }
        ],
        testes: [
          { t: 'Teste de carga: p95 de GET /locacoes abaixo de 300 ms com 2 milhões de registros', ok: true, f: 'Desempenho também se testa. E o alerta do Application Insights continua de vigia.' },
          { t: "it('lista locações') sem medir tempo", ok: false, f: 'Passaria antes e depois: não protege contra a lentidão voltar.' }
        ]
      }
    ],
    pipeline: ['git push', 'Pull request + revisão', 'CI: testes Jest', 'Build da imagem', 'Deploy no slot de homologação', 'Troca de slot (produção)'],
    fixacao: [
      'Por que um corpo sem campo obrigatório deve dar 422 e não 500?',
      'O que um índice muda na forma como o banco encontra os dados?',
      'Qual a diferença entre corrigir a causa e esconder o sintoma?'
    ]
  }
};
