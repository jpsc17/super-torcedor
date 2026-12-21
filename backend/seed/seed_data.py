"""Script idempotente para aplicar o schema e popular clubes e perguntas."""

import asyncio
import json
import os
from pathlib import Path

import asyncpg
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
SCHEMA_PATH = BASE_DIR / "seed" / "schema.sql"

CLUBS = [
    # Principais do Brasil (incluindo Paysandu e Remo)
    {
        "name": "Paysandu",
        "short_name": "PAY",
        "slug": "paysandu",
        "country": "Brasil",
        "primary_color": "#0089CF",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "Remo",
        "short_name": "REM",
        "slug": "remo",
        "country": "Brasil",
        "primary_color": "#0B1D3A",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "Flamengo",
        "short_name": "FLA",
        "slug": "flamengo",
        "country": "Brasil",
        "primary_color": "#C52613",
        "secondary_color": "#000000",
        "badge_url": None,
    },
    {
        "name": "Palmeiras",
        "short_name": "PAL",
        "slug": "palmeiras",
        "country": "Brasil",
        "primary_color": "#006437",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "Corinthians",
        "short_name": "COR",
        "slug": "corinthians",
        "country": "Brasil",
        "primary_color": "#000000",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "São Paulo",
        "short_name": "SAO",
        "slug": "sao-paulo",
        "country": "Brasil",
        "primary_color": "#FE0000",
        "secondary_color": "#000000",
        "badge_url": None,
    },
    {
        "name": "Grêmio",
        "short_name": "GRE",
        "slug": "gremio",
        "country": "Brasil",
        "primary_color": "#0D80BF",
        "secondary_color": "#000000",
        "badge_url": None,
    },
    {
        "name": "Atlético Mineiro",
        "short_name": "CAM",
        "slug": "atletico-mineiro",
        "country": "Brasil",
        "primary_color": "#000000",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "Cruzeiro",
        "short_name": "CRU",
        "slug": "cruzeiro",
        "country": "Brasil",
        "primary_color": "#003A8F",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    {
        "name": "Botafogo",
        "short_name": "BOT",
        "slug": "botafogo",
        "country": "Brasil",
        "primary_color": "#000000",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    # Gigantes sul-americanos
    {
        "name": "Boca Juniors",
        "short_name": "BOC",
        "slug": "boca-juniors",
        "country": "Argentina",
        "primary_color": "#0033A0",
        "secondary_color": "#FFD100",
        "badge_url": None,
    },
    {
        "name": "River Plate",
        "short_name": "RIV",
        "slug": "river-plate",
        "country": "Argentina",
        "primary_color": "#EB1C24",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
    # Gigantes europeus
    {
        "name": "Real Madrid",
        "short_name": "RMA",
        "slug": "real-madrid",
        "country": "Espanha",
        "primary_color": "#FFFFFF",
        "secondary_color": "#FEBE10",
        "badge_url": None,
    },
    {
        "name": "Barcelona",
        "short_name": "BAR",
        "slug": "barcelona",
        "country": "Espanha",
        "primary_color": "#A50044",
        "secondary_color": "#004D98",
        "badge_url": None,
    },
    {
        "name": "Manchester City",
        "short_name": "MCI",
        "slug": "manchester-city",
        "country": "Inglaterra",
        "primary_color": "#6CABDD",
        "secondary_color": "#1C2C5B",
        "badge_url": None,
    },
    {
        "name": "Liverpool",
        "short_name": "LIV",
        "slug": "liverpool",
        "country": "Inglaterra",
        "primary_color": "#C8102E",
        "secondary_color": "#FFFFFF",
        "badge_url": None,
    },
]

QUESTIONS = [
    # 10 fáceis
    {
        "difficulty": "easy",
        "category": "Clássicos",
        "prompt": "Como é conhecido o clássico paraense entre Paysandu e Remo?",
        "options": ["Re-Pa", "Ba-Vi", "Gre-Nal", "Fla-Flu"],
        "correct_index": 0,
        "explanation": "Re-Pa é um dos clássicos mais tradicionais e disputados do futebol mundial.",
    },
    {
        "difficulty": "easy",
        "category": "Copa do Mundo",
        "prompt": "Quantas Copas do Mundo a Seleção Brasileira masculina conquistou?",
        "options": ["4", "5", "6", "3"],
        "correct_index": 1,
        "explanation": "O Brasil é pentacampeão mundial: 1958, 1962, 1970, 1994 e 2002.",
    },
    {
        "difficulty": "easy",
        "category": "Estádios",
        "prompt": "Qual é o nome do estádio do Paysandu em Belém?",
        "options": ["Baenão", "Mangueirão", "Curuzu", "Frasqueirão"],
        "correct_index": 2,
        "explanation": "O Estádio Leônidas Sodré de Castro é popularmente conhecido como Curuzu.",
    },
    {
        "difficulty": "easy",
        "category": "Estádios",
        "prompt": "Qual é o apelido do estádio Evandro Almeida, casa do Clube do Remo?",
        "options": ["Baenão", "Curuzu", "Castelão", "Arruda"],
        "correct_index": 0,
        "explanation": "O Baenão fica no bairro do Marco, em Belém do Pará.",
    },
    {
        "difficulty": "easy",
        "category": "Champions League",
        "prompt": "Qual clube é o maior vencedor da UEFA Champions League?",
        "options": ["Milan", "Barcelona", "Real Madrid", "Bayern de Munique"],
        "correct_index": 2,
        "explanation": "O Real Madrid lidera com folga o ranking de títulos europeus.",
    },
    {
        "difficulty": "easy",
        "category": "Regras",
        "prompt": "Qual cartão resulta na expulsão imediata de um jogador em campo?",
        "options": ["Amarelo", "Azul", "Verde", "Vermelho"],
        "correct_index": 3,
        "explanation": "O cartão vermelho expulsa o jogador diretamente da partida.",
    },
    {
        "difficulty": "easy",
        "category": "Futebol Brasileiro",
        "prompt": "Qual é o mascote oficial do Flamengo?",
        "options": ["Raposa", "Urubu", "Galo", "Leão"],
        "correct_index": 1,
        "explanation": "O urubu foi adotado pela torcida rubro-negra no fim da década de 1960.",
    },
    {
        "difficulty": "easy",
        "category": "América do Sul",
        "prompt": "Em qual estádio histórico o Boca Juniors manda seus jogos?",
        "options": ["Monumental", "Centenario", "La Bombonera", "Maracanã"],
        "correct_index": 2,
        "explanation": "O Estádio Alberto J. Armando é mundialmente conhecido como La Bombonera.",
    },
    {
        "difficulty": "easy",
        "category": "Copa do Mundo",
        "prompt": "Quem foi o capitão do Brasil na conquista do penta em 2002?",
        "options": ["Ronaldo", "Cafu", "Rivaldo", "Roberto Carlos"],
        "correct_index": 1,
        "explanation": "Cafu ergueu a taça em Yokohama e se tornou o único jogador a disputar três finais seguidas.",
    },
    {
        "difficulty": "easy",
        "category": "Futebol Europeu",
        "prompt": "Qual é o lema histórico do Liverpool?",
        "options": ["Més que un club", "Hala Madrid", "You'll Never Walk Alone", "Forza Milan"],
        "correct_index": 2,
        "explanation": "You'll Never Walk Alone é cantado pela torcida em Anfield antes das partidas.",
    },
    # 10 médias
    {
        "difficulty": "medium",
        "category": "Libertadores",
        "prompt": "Em qual ano o Paysandu venceu o Boca Juniors dentro de La Bombonera pela Libertadores?",
        "options": ["2001", "2002", "2003", "2004"],
        "correct_index": 2,
        "explanation": "Em 2003, Iarley marcou o gol histórico na vitória por 1 a 0 em La Bombonera.",
    },
    {
        "difficulty": "medium",
        "category": "Libertadores",
        "prompt": "Qual clube brasileiro conquistou a Libertadores de forma invicta em 2012?",
        "options": ["Santos", "Corinthians", "Atlético Mineiro", "São Paulo"],
        "correct_index": 1,
        "explanation": "O Corinthians venceu o Boca Juniors na final e terminou a campanha invicto.",
    },
    {
        "difficulty": "medium",
        "category": "Futebol Brasileiro",
        "prompt": "Qual clube paraense conquistou o título da Série C do Campeonato Brasileiro em 2005?",
        "options": ["Paysandu", "Remo", "Ipatinga", "Náutico"],
        "correct_index": 1,
        "explanation": "O Clube do Remo conquistou o título da Série C de 2005 com grande campanha.",
    },
    {
        "difficulty": "medium",
        "category": "Copa do Mundo",
        "prompt": "Qual seleção venceu a primeira Copa do Mundo da história em 1930?",
        "options": ["Brasil", "Itália", "Argentina", "Uruguai"],
        "correct_index": 3,
        "explanation": "O Uruguai sediou e venceu a edição inaugural em Montevidéu.",
    },
    {
        "difficulty": "medium",
        "category": "Champions League",
        "prompt": "Qual técnico comandou o Barcelona no histórico sextete em 2009?",
        "options": ["Frank Rijkaard", "Pep Guardiola", "Luis Enrique", "Johan Cruyff"],
        "correct_index": 1,
        "explanation": "Pep Guardiola conquistou todos os seis títulos disputados em 2009.",
    },
    {
        "difficulty": "medium",
        "category": "Futebol Brasileiro",
        "prompt": "Quantas vezes o São Paulo conquistou a Copa Libertadores até 2024?",
        "options": ["2", "3", "4", "1"],
        "correct_index": 1,
        "explanation": "O Tricolor paulista venceu em 1992, 1993 e 2005.",
    },
    {
        "difficulty": "medium",
        "category": "Futebol Brasileiro",
        "prompt": "Qual jogador marcou o gol do título do Flamengo na final da Libertadores de 2019 (virada)?",
        "options": ["Bruno Henrique", "Arrascaeta", "Gabigol", "Éverton Ribeiro"],
        "correct_index": 2,
        "explanation": "Gabigol marcou duas vezes nos minutos finais contra o River Plate em Lima.",
    },
    {
        "difficulty": "medium",
        "category": "Futebol Europeu",
        "prompt": "Qual clube venceu a Premier League 2022–23 junto com a tríplice coroa?",
        "options": ["Arsenal", "Liverpool", "Manchester City", "Chelsea"],
        "correct_index": 2,
        "explanation": "O Manchester City venceu Premier League, FA Cup e Champions League na temporada 2022–23.",
    },
    {
        "difficulty": "medium",
        "category": "América do Sul",
        "prompt": "Em que estádio europeu foi disputado o jogo de volta da final da Libertadores de 2018?",
        "options": ["Camp Nou", "Santiago Bernabéu", "Wembley", "San Siro"],
        "correct_index": 1,
        "explanation": "A decisão entre River Plate e Boca Juniors foi transferida para o Santiago Bernabéu, em Madri.",
    },
    {
        "difficulty": "medium",
        "category": "Futebol Brasileiro",
        "prompt": "Qual clube é conhecido como o 'Rei de Copas' no Brasil por suas conquistas de Copa do Brasil?",
        "options": ["Grêmio", "Cruzeiro", "Palmeiras", "Internacional"],
        "correct_index": 1,
        "explanation": "O Cruzeiro é o maior vencedor da história da Copa do Brasil, com 6 títulos.",
    },
    # 10 difíceis
    {
        "difficulty": "hard",
        "category": "História do Pará",
        "prompt": "Em qual ano o Paysandu derrotou o poderoso Peñarol por 3 a 0 em Belém?",
        "options": ["1965", "1973", "1980", "1991"],
        "correct_index": 0,
        "explanation": "Em 18 de julho de 1965, o Paysandu derrotou o poderoso Peñarol por 3 a 0 em Belém.",
    },
    {
        "difficulty": "hard",
        "category": "Futebol Brasileiro",
        "prompt": "Qual goleiro detém o recorde histórico de mais gols marcados por um arqueiro no futebol mundial?",
        "options": ["José Luis Chilavert", "Rogério Ceni", "René Higuita", "Hans-Jörg Butt"],
        "correct_index": 1,
        "explanation": "Rogério Ceni marcou 131 gols oficiais defendendo o São Paulo.",
    },
    {
        "difficulty": "hard",
        "category": "Copa do Mundo",
        "prompt": "Quem marcou o gol mais rápido da história das Copas do Mundo masculinas (11 segundos)?",
        "options": ["Hakan Şükür", "Clint Dempsey", "Pelé", "Kylian Mbappé"],
        "correct_index": 0,
        "explanation": "O turco Hakan Şükür marcou aos 11 segundos contra a Coreia do Sul na Copa de 2002.",
    },
    {
        "difficulty": "hard",
        "category": "Champions League",
        "prompt": "Qual clube venceu a final da Champions League de 2005 após estar perdendo por 3 a 0 no intervalo?",
        "options": ["Porto", "Liverpool", "Manchester United", "Barcelona"],
        "correct_index": 1,
        "explanation": "No 'Milagre de Istambul', o Liverpool buscou o 3 a 3 contra o Milan e venceu nos pênaltis.",
    },
    {
        "difficulty": "hard",
        "category": "Futebol Brasileiro",
        "prompt": "Em que ano o Paysandu conquistou a Copa dos Campeões garantindo vaga na Libertadores?",
        "options": ["2001", "2002", "2003", "2004"],
        "correct_index": 1,
        "explanation": "Em 2002, o Paysandu derrotou o Cruzeiro nos pênaltis na final da Copa dos Campeões.",
    },
    {
        "difficulty": "hard",
        "category": "Futebol Europeu",
        "prompt": "Qual jogador marcou o gol da vitória do Real Madrid na final da Champions League de 2014 (La Décima)?",
        "options": ["Sergio Ramos", "Gareth Bale", "Cristiano Ronaldo", "Ángel Di María"],
        "correct_index": 1,
        "explanation": "Sergio Ramos empatou aos 92:48, e Gareth Bale fez o gol da virada por 2 a 1 na prorrogação (final 4 a 1).",
    },
    {
        "difficulty": "hard",
        "category": "América do Sul",
        "prompt": "Qual treinador argentino comandou o River Plate em dois títulos da Libertadores (2015 e 2018)?",
        "options": ["Ramón Díaz", "Marcelo Bielsa", "Marcelo Gallardo", "Diego Simeone"],
        "correct_index": 2,
        "explanation": "Marcelo Gallardo marcou uma das eras mais vitoriosas da história do River Plate.",
    },
    {
        "difficulty": "hard",
        "category": "Futebol Brasileiro",
        "prompt": "Qual clube brasileiro venceu o Campeonato Brasileiro de 1996 com o artilheiro Paulo Nunes?",
        "options": ["Palmeiras", "Portuguesa", "Grêmio", "Vasco"],
        "correct_index": 2,
        "explanation": "O Grêmio superou a Portuguesa na final de 1996 pelo critério da melhor campanha.",
    },
    {
        "difficulty": "hard",
        "category": "Futebol Brasileiro",
        "prompt": "Contra qual clube o Botafogo conquistou sua primeira Copa Libertadores em 2024?",
        "options": ["Palmeiras", "São Paulo", "Atlético Mineiro", "Peñarol"],
        "correct_index": 2,
        "explanation": "Mesmo com um jogador a menos desde o primeiro minuto, o Botafogo venceu o Atlético Mineiro por 3 a 1.",
    },
    {
        "difficulty": "hard",
        "category": "História",
        "prompt": "Qual seleção conquistou a Eurocopa de 2004 surpreendendo todos os favoritos?",
        "options": ["Dinamarca", "Grécia", "República Tcheca", "Croácia"],
        "correct_index": 1,
        "explanation": "A Grécia bateu Portugal na final em Lisboa e protagonizou uma das maiores zebras da história.",
    },
]


async def run_seed() -> None:
    load_dotenv(BASE_DIR / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL não configurada no arquivo .env.")

    conn = await asyncpg.connect(database_url)
    try:
        schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
        await conn.execute(schema_sql)

        for club in CLUBS:
            await conn.execute(
                """
                INSERT INTO clubs (name, short_name, slug, country, primary_color, secondary_color, badge_url)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (slug) DO UPDATE SET
                    name = EXCLUDED.name,
                    short_name = EXCLUDED.short_name,
                    country = EXCLUDED.country,
                    primary_color = EXCLUDED.primary_color,
                    secondary_color = EXCLUDED.secondary_color,
                    badge_url = EXCLUDED.badge_url;
                """,
                club["name"],
                club["short_name"],
                club["slug"],
                club["country"],
                club["primary_color"],
                club["secondary_color"],
                club["badge_url"],
            )

        for q in QUESTIONS:
            await conn.execute(
                """
                INSERT INTO questions (difficulty, category, prompt, options, correct_index, explanation)
                VALUES ($1, $2, $3, $4::jsonb, $5, $6)
                ON CONFLICT (prompt) DO UPDATE SET
                    difficulty = EXCLUDED.difficulty,
                    category = EXCLUDED.category,
                    options = EXCLUDED.options,
                    correct_index = EXCLUDED.correct_index,
                    explanation = EXCLUDED.explanation;
                """,
                q["difficulty"],
                q["category"],
                q["prompt"],
                json.dumps(q["options"], ensure_ascii=False),
                q["correct_index"],
                q["explanation"],
            )

        club_count = await conn.fetchval("SELECT COUNT(*) FROM clubs;")
        q_count = await conn.fetchval("SELECT COUNT(*) FROM questions;")
        print(f"Seed concluído com sucesso! Clubes: {club_count} | Perguntas: {q_count}")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(run_seed())
