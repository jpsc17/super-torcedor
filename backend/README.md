# Super Torcedor — Backend (FastAPI + WebSockets + PostgreSQL)

Backend em tempo real do jogo web 1v1 de perguntas de futebol **Super Torcedor**.

## Estrutura

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py          # App FastAPI, CORS, rotas REST e WebSockets
│   ├── database.py      # Pool assíncrono PostgreSQL (asyncpg)
│   ├── models.py        # Modelos e schemas Pydantic
│   ├── matchmaking.py   # Fila 1v1, salas privadas (4 letras) e fallback para Bot (5s)
│   └── game_engine.py   # Motor de 7 rodadas + Gol do Título (2x) + Pênaltis
├── seed/
│   ├── schema.sql       # Tabelas clubs, questions, matches e club_daily_stats
│   └── seed_data.py     # Seed idempotente (16 clubes + 30 perguntas)
├── .env.example
├── requirements.txt
└── README.md
```

## Como rodar localmente

1. Entre na pasta `backend/` e crie um ambiente virtual:

```bash
cd backend
python -m venv .venv
```

Ative o ambiente virtual:
- **Windows (PowerShell):** `.venv\Scripts\Activate.ps1`
- **Linux / macOS:** `source .venv/bin/activate`

2. Instale as dependências:

```bash
pip install -r requirements.txt
```

3. Configure o `.env` a partir do exemplo:

```bash
cp .env.example .env
```

Ajuste a `DATABASE_URL` no `.env` para apontar para o seu PostgreSQL local (ex.: `postgresql://postgres:postgres@localhost:5432/super_torcedor`).

4. Aplique o schema e popule os dados iniciais (16 clubes e 30 perguntas):

```bash
python -m seed.seed_data
```

5. Inicie o servidor com Uvicorn:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

A documentação interativa (Swagger) ficará disponível em: `http://localhost:8000/docs`.

## Rotas REST

- `GET /health` — verificação simples de status.
- `GET /api/clubs` — lista todos os clubes cadastrados.
- `GET /api/ranking/today` — retorna o Top 10 do ranking de torcidas do dia.
- `POST /api/rooms` — cria uma sala privada e retorna o código de 4 letras (`code`, `ws_path`).

## WebSockets

- `ws://localhost:8000/ws/matchmaking` — fila 1v1 aleatória (fallback para Bot após 5s).
- `ws://localhost:8000/ws/room/{CODE}` — sala privada por código de 4 letras (fallback para Bot após 5s).

### Eventos Cliente → Servidor

```json
{ "type": "join_queue", "club_id": 1, "player_name": "João" }
{ "type": "submit_answer", "round": 1, "selected_index": 2, "tab_hidden": false }
```

### Eventos Servidor → Cliente

- `match_found`: dados dos jogadores, clubes, modo e se é contra Bot.
- `round_start`: pergunta e 4 alternativas **embaralhadas** no servidor (**sem** `correct_index`), com `read_phase_ms: 2000`, `answer_phase_ms: 8000` e `reveal_phase_ms: 2000`.
- `opponent_answered`: aviso de que o adversário já respondeu na rodada.
- `round_result`: `correct_index`, explicação, acerto/erro, pontos ganhos e placar acumulado.
- `match_end`: resultado final (`win`/`loss`/`draw`), placar, pênaltis e pontos atribuídos no ranking diário (+3 vitória / +1 empate).
