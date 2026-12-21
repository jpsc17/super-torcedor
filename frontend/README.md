# Super Torcedor — Frontend (React + Vite + Tailwind CSS)

Frontend mobile-first do jogo web 1v1 **Super Torcedor**, importado fielmente do projeto **Stitch** (`6753627765846918748`) e integrado ao backend FastAPI + WebSockets em `../backend`.

## Configuração

1. Copie o arquivo de variáveis de ambiente:

```powershell
Copy-Item .env.example .env
```

Variáveis disponíveis:
- `VITE_API_URL` (padrão: `http://localhost:8000`)
- `VITE_WS_URL` (padrão: `ws://localhost:8000`)

2. Instale as dependências e rode o servidor de desenvolvimento:

```powershell
npm install
npm run dev
```

3. Para gerar o build de produção:

```powershell
npm run build
```

## Telas incluídas
- **Landing Page**: Hero, seleção rápida de clube (`localStorage`), "Como Funciona", Top 5 do dia (`GET /api/ranking/today`) e clássico em alta (Paysandu × Remo).
- **Home**: Clube selecionado, botões "DESAFIAR RIVAL (1x1)" e "CRIAR SALA COM AMIGO", Top 5 ao vivo.
- **Trocar Time**: Busca e grade de todos os clubes reais vindos de `GET /api/clubs`.
- **Matchmaking / Sala Privada**: Conexão `/ws/matchmaking` ou criação via `POST /api/rooms` com código de 4 letras, botão copiar link (`/sala/ABCD`) e link para WhatsApp.
- **Arena Duel (1v1)**: Fases sincronizadas (`read_phase_ms` trava botões por 2s, barra regressiva de `answer_phase_ms`), detecção de troca de aba (`document.visibilitychange` → `tab_hidden: true`), selo "Rival já cravou!" e morte súbita (Pênaltis).
- **Match Result**: Placar real vindo de `match_end` e botão **COMPARTILHAR CARD** que gera um PNG vertical **9:16** (`1080×1920`) com `html-to-image` (escudos, placar, selo `SUPER TORCEDOR OFICIAL` e rodapé `supertorcedor.com.br`).
