# Intensivo Backend 3D – INF8

Aula intensiva (4 períodos, ~3h20) sobre **o dia a dia de quem trabalha com backend**, antes de começarmos a construir a API de locação com **FastAPI** na aula 2. Tudo acontece numa "cidade da API" em 3D: o cliente, a nuvem Azure, as camadas da API (middleware, rota, autenticação JWT, validação, service, repository), o banco de dados, o painel de monitoramento e o pipeline de deploy.

O domínio é o mesmo do curso: a **API de locação whitelabel** (`usuarios`, `itens`, `locacoes`). Os exemplos reais vêm de NestJS + MongoDB + Azure + Jest e cada trecho de código tem o equivalente em **FastAPI + Pydantic + SQLAlchemy + pytest**. A API é simulada no próprio navegador: nada vai para a internet.

## As 4 estações (uma para cada parte do trabalho)

| Estação | Frase da descrição de vaga | O que o aluno faz |
|---|---|---|
| 1 – A viagem da requisição (`?aula=1`) | "Desenvolvo e evoluo aplicações de backend com Node.js, NestJS e MongoDB, usando a Azure" | Monta requisições (método, caminho, token JWT, corpo JSON) e acompanha o pacote atravessando as camadas. Vê onde cada erro é barrado (401, 403, 404, 405, 409, 422) e o 201/200 de sucesso. Alterna o banco entre MongoDB (documentos) e PostgreSQL (tabelas) e vê a consulta executada. 8 desafios. Clicar num prédio mostra o código em NestJS e em FastAPI. |
| 2 – Nova funcionalidade (`?aula=2`) | "Implemento novas funcionalidades alinhadas a requisitos técnicos e de negócio" | Transforma o pedido da cliente (devolução com multa por atraso) em 7 decisões: critério de aceite, endpoint, DTO, validações, regra, resposta e camadas. No fim publica `PATCH /locacoes/{id}/devolucao`, que passa a funcionar na Estação 1, e baixa o código (.ts e .py). |
| 3 – Fábrica de testes (`?aula=3`) | "Escrevo testes unitários com Jest" | Escreve casos de teste para `calcularMulta`. A esteira roda cada caso na versão oficial e em 4 mutantes (versões com defeito). Objetivo: passar na oficial e eliminar todos os mutantes (limite de 2 dias, devolução adiantada, os 20%…). Gera `multa.spec.ts` (Jest) e `test_multa.py` (pytest). Inclui o conceito de mock. |
| 4 – Plantão (`?aula=4`) | "Analiso, identifico e corrijo bugs, sustentando estabilidade, desempenho e disponibilidade" | Dois alertas do Application Insights: erro 500 após o deploy da devolução (causa: validação deixou passar corpo sem `data_devolucao`) e lentidão em `GET /locacoes` (causa: falta de índice). Para cada um: logs → reproduzir → causa → correção → teste de regressão → deploy pelo pipeline CI/CD. O painel de métricas volta ao normal. |

## Roteiro sugerido (4 períodos)

1. Abertura (10 min): o que faz um dev backend (tela Início) · Estação 1 (40 min): desafios 1 a 5.
2. Estação 1 (15 min): desafios 6 a 8 · Estação 2 (35 min).
3. Estação 3 (50 min).
4. Estação 4 (40 min) · Fechamento (10 min): ponte para a aula 2 e download da evidência na tela Início.

Na tela **Início** os alunos colocam o nome e baixam a **evidência (.txt)** com o progresso de cada estação e as últimas requisições.

## Usar e publicar

- Offline: abra `index.html` com dois cliques (Chrome ou Edge atualizados, com WebGL).
- GitHub Pages: envie todo o conteúdo desta pasta para um repositório e ative *Settings → Pages → Deploy from a branch (main, /root)*.
- Links diretos: `index.html?aula=1` a `?aula=4`.

## Editar

Textos, desafios, a fala da cliente, as decisões da funcionalidade, os mutantes e os incidentes ficam em `dados.js` (não precisa recompilar). O código-fonte está em `codigo-fonte/`; para recompilar: `cd codigo-fonte && npm install && npm run build`. Feito com [three.js](https://threejs.org/) (licença MIT em `js/LICENSE-three.js.txt`).
