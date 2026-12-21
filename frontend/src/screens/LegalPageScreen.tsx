import { PitchLines } from '../components/PitchLines';
import { SiteFooter, type LegalRoute } from '../components/SiteFooter';

interface LegalPageScreenProps {
  page: LegalRoute;
  onNavigateLegal: (route: LegalRoute) => void;
  onBackHome: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Preciso criar conta ou fazer login para jogar?',
    a: 'Não. O Super Torcedor foi feito para jogar em segundos. Seu clube favorito, apelido na Sala da Galera e um identificador anônimo ficam salvos apenas no navegador (localStorage).',
  },
  {
    q: 'Como funciona a pontuação de cada pergunta?',
    a: 'Cada rodada tem 2 segundos de leitura e 8 segundos para responder. Quem acerta recebe 500 pontos base mais até 500 pontos de bônus proporcionais ao tempo restante no relógio do servidor. Na 7ª rodada (ou última da Sala da Galera), o Gol do Título dobra a pontuação (2x).',
  },
  {
    q: 'O que acontece se a partida 1x1 terminar empatada?',
    a: 'Entra em cena a disputa de Pênaltis em morte súbita: ambos respondem à mesma pergunta; quem acertar enquanto o rival erra vence na hora. Se o empate persistir após 5 cobranças extras, a partida termina empatada.',
  },
  {
    q: 'Por que partidas contra o Bot valem menos pontos no ranking?',
    a: 'Para manter o ranking de torcidas justo e impedir farming artificial. Vitórias contra humanos somam +3 pontos (ou +5 em clássicos diretos como Re-Pa, Derby Paulista e El Clásico). Vitórias contra o Bot somam +1 ponto com teto de 5 pontos por dia por jogador.',
  },
  {
    q: 'O que é a aba "Aproveitamento" no ranking do dia?',
    a: 'Enquanto "Pontos" mostra o volume total da torcida no dia, "Aproveitamento" ordena clubes com pelo menos 3 partidas disputadas no dia pela taxa de vitórias (%) e média de pontos por partida.',
  },
  {
    q: 'Como funciona a Sala da Galera para grupos?',
    a: 'Qualquer pessoa pode criar uma sala de 7 ou 10 rodadas e compartilhar o link /grupo/CODIGO no WhatsApp. Até 30 jogadores entram em tempo real, acompanham o Top 5 a cada rodada e disputam o pódio final. Com 4 ou mais jogadores únicos, o clube do campeão soma +3 pontos no ranking do dia.',
  },
  {
    q: 'O que acontece se eu sair da aba durante uma pergunta?',
    a: 'O sistema aplica uma regra anti-cola justa com tolerância de 1,5 segundo (para não punir notificações rápidas no celular). Se o jogador permanecer fora da aba por mais de 1,5 segundo durante a rodada, o bônus de velocidade é zerado naquela questão.',
  },
];

export function LegalPageScreen({ page, onNavigateLegal, onBackHome }: LegalPageScreenProps) {
  return (
    <div className="stadium-backdrop min-h-screen w-full relative overflow-x-hidden">
      <PitchLines />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 py-6 md:px-8 md:py-10 flex flex-col gap-8">
        {/* Header editorial */}
        <header className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Voltar para a Home"
              className="inline-flex items-center justify-center w-10 h-10 rounded-[3px] bg-[#111827] border border-white/10 text-on-surface hover:border-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="flex flex-col">
              <span className="font-mono text-[11px] text-primary uppercase tracking-widest">
                SUPER TORCEDOR
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase leading-none">
                {page === 'regras' && 'REGRAS E REGULAMENTO'}
                {page === 'privacidade' && 'POLÍTICA DE PRIVACIDADE'}
                {page === 'termos' && 'TERMOS DE USO'}
                {page === 'parcerias' && 'PARCERIAS E MÍDIA'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-[3px] bg-primary text-on-primary font-headline text-label-md uppercase tracking-wide hover:brightness-110"
          >
            Voltar ao jogo
          </button>
        </header>

        {/* Conteúdo da página */}
        <main className="flex flex-col gap-8 text-on-surface-variant font-body text-body-md md:text-[15px] leading-relaxed">
          {page === 'regras' && (
            <>
              <section className="flex flex-col gap-3 border-l-2 border-primary pl-4">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Modos de Jogo
                </h2>
                <p>
                  O <strong className="text-on-surface">Super Torcedor</strong> reúne quatro modos de
                  disputa em tempo real sobre futebol brasileiro, sul-americano e mundial:
                </p>
                <ul className="space-y-2 list-disc list-inside">
                  <li>
                    <strong className="text-on-surface">Duelo 1x1 & Saguão de Desafios:</strong>{' '}
                    ao entrar na fila, seu desafio fica aberto no saguão por até 3 minutos para
                    outros torcedores aceitarem. Se não quiser esperar, após 8 segundos você pode
                    acionar um rival Bot calibrado imediatamente.
                  </li>
                  <li>
                    <strong className="text-on-surface">Sala Privada 1x1 (/sala/CODIGO):</strong>{' '}
                    gera um código de 4 letras válido por 20 minutos para desafiar um amigo direto,
                    sem entrada automática de Bot.
                  </li>
                  <li>
                    <strong className="text-on-surface">Sala da Galera (/grupo/CODIGO):</strong>{' '}
                    disputa simultânea estilo quiz ao vivo para 2 a 30 jogadores (7 ou 10 rodadas),
                    com placar atualizado a cada pergunta, pódio Top 3 e destaque do último colocado.
                  </li>
                  <li>
                    <strong className="text-on-surface">Desafio Diário:</strong> 5 perguntas fixas
                    iguais para todos os jogadores no mesmo dia (2 fáceis, 2 médias e 1 difícil),
                    com resultado compartilhável no WhatsApp.
                  </li>
                </ul>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Estrutura da Partida e Pontuação
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-1.5">
                    <span className="font-mono text-[12px] text-secondary uppercase">
                      Fórmula do Servidor
                    </span>
                    <p className="text-on-surface font-semibold">
                      500 + (tempo restante / 8000 ms) × 500
                    </p>
                    <p className="text-[13px]">
                      Cada rodada tem 2s de leitura (botões travados) e 8s para responder. As
                      alternativas são embaralhadas no servidor e o cálculo usa exclusivamente o
                      relógio do servidor.
                    </p>
                  </div>
                  <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-1.5">
                    <span className="font-mono text-[12px] text-primary uppercase">
                      Gol do Título (2x) e Pênaltis
                    </span>
                    <p className="text-on-surface font-semibold">
                      Última rodada vale o dobro + Morte Súbita
                    </p>
                    <p className="text-[13px]">
                      A 7ª rodada do 1x1 (e a rodada final da Sala da Galera) tem multiplicador 2x.
                      Em caso de empate no 1x1, a decisão vai para os Pênaltis em morte súbita.
                    </p>
                  </div>
                </div>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Ranking de Torcidas: Pontos vs. Aproveitamento
                </h2>
                <div className="divide-y divide-white/10 bg-[#111827] border border-white/[0.08] rounded-[3px]">
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Vitória em clássico direto (Humano × Humano)</span>
                    <span className="font-mono text-secondary tabular-nums">+5 pts</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Vitória padrão (Humano × Humano)</span>
                    <span className="font-mono text-primary tabular-nums">+3 pts</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Campeão na Sala da Galera (4+ jogadores únicos)</span>
                    <span className="font-mono text-primary tabular-nums">+3 pts</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Desafio Diário (3 ou mais acertos, 1x ao dia)</span>
                    <span className="font-mono text-primary tabular-nums">+2 pts</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Empate 1x1 (Humano × Humano)</span>
                    <span className="font-mono text-on-surface tabular-nums">+1 pt</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-on-surface">Vitória contra Bot (teto de 5 pts/dia por jogador)</span>
                    <span className="font-mono text-on-surface-variant tabular-nums">+1 pt</span>
                  </div>
                </div>
                <p className="text-[13px]">
                  A aba <strong className="text-on-surface">Aproveitamento</strong> exibe apenas
                  clubes com mínimo de 3 partidas no dia, ordenados pela porcentagem de vitórias e
                  média de pontos por jogo.
                </p>
              </section>

              <section className="flex flex-col gap-4 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Perguntas Frequentes (FAQ)
                </h2>
                <div className="divide-y divide-white/10 border-t border-b border-white/10">
                  {FAQ_ITEMS.map((item) => (
                    <article key={item.q} className="py-4 flex flex-col gap-1.5">
                      <h3 className="font-title text-title-md text-on-surface">{item.q}</h3>
                      <p className="text-[14px]">{item.a}</p>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {page === 'privacidade' && (
            <>
              <section className="flex flex-col gap-3 border-l-2 border-primary pl-4">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  1. Compromisso com a Privacidade (LGPD)
                </h2>
                <p>
                  O <strong className="text-on-surface">Super Torcedor</strong> foi projetado com
                  coleta mínima de dados pessoais, em conformidade com a Lei Geral de Proteção de
                  Dados Pessoais (LGPD — Lei nº 13.709/2018). Não exigimos criação de conta, e-mail,
                  CPF, senha ou autenticação por redes sociais para jogar.
                </p>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  2. Dados Armazenados Localmente (localStorage)
                </h2>
                <p>
                  Para oferecer continuidade entre partidas sem exigir login, gravamos apenas no
                  armazenamento local do seu navegador:
                </p>
                <ul className="space-y-2 list-disc list-inside">
                  <li>
                    <strong className="text-on-surface">Clube selecionado:</strong> lembra o time
                    que você defende no ranking diário.
                  </li>
                  <li>
                    <strong className="text-on-surface">Identificador anônimo (`client_id`):</strong>{' '}
                    um código aleatório (UUID) usado exclusivamente para aplicar o limite diário do
                    Desafio Diário (1 envio pontuado por dia) e o teto anti-farming contra o Bot.
                  </li>
                  <li>
                    <strong className="text-on-surface">Apelido e resumo do Desafio Diário:</strong>{' '}
                    salvos localmente para facilitar sua entrada na Sala da Galera e exibir seu
                    resultado do dia.
                  </li>
                </ul>
                <p>
                  Você pode apagar esses dados a qualquer momento limpando os dados de navegação do
                  site no seu navegador.
                </p>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  3. Métricas de Acesso e Publicidade (Vercel Analytics e Google AdSense)
                </h2>
                <p>
                  Utilizamos o <strong className="text-on-surface">Vercel Analytics</strong> para
                  coletar estatísticas agregadas e anônimas de visitas, desempenho de páginas e
                  estabilidade da aplicação.
                </p>
                <p>
                  Para sustentar a gratuidade do projeto, poderemos exibir anúncios fornecidos por
                  parceiros como o <strong className="text-on-surface">Google AdSense</strong>. Esses
                  parceiros podem utilizar cookies ou identificadores de navegador para veicular e
                  medir anúncios relevantes. Você pode gerenciar preferências de anúncios
                  personalizados nas configurações da sua Conta Google ou diretamente no navegador.
                </p>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  4. Direitos do Titular e Contato
                </h2>
                <p>
                  Caso tenha dúvidas sobre esta Política de Privacidade ou deseje exercer direitos
                  previstos na LGPD, entre em contato pelo e-mail{' '}
                  <a
                    href="mailto:contato@supertorcedor.com.br"
                    className="text-primary underline underline-offset-2"
                  >
                    contato@supertorcedor.com.br
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {page === 'termos' && (
            <>
              <section className="flex flex-col gap-3 border-l-2 border-secondary pl-4">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  1. Natureza Independente do Projeto
                </h2>
                <p>
                  O <strong className="text-on-surface">Super Torcedor</strong> é um projeto
                  independente de entretenimento e trivia esportiva. Não possuímos vínculo oficial,
                  licenciamento, patrocínio ou endosso de clubes de futebol, atletas, CBF, CONMEBOL,
                  UEFA ou FIFA. Nomes e cores de clubes são utilizados exclusivamente para fins
                  informativos, culturais e de entretenimento entre torcedores.
                </p>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  2. Regras de Conduta e Jogo Limpo
                </h2>
                <ul className="space-y-2 list-disc list-inside">
                  <li>
                    <strong className="text-on-surface">Anti-cola:</strong> automações, scripts de
                    resposta ou tentativas de manipulação do relógio e da pontuação são proibidos.
                    Trocas de aba superiores a 1,5 segundo durante uma rodada zeram o bônus de
                    velocidade.
                  </li>
                  <li>
                    <strong className="text-on-surface">Apelidos na Sala da Galera:</strong> é
                    proibido usar apelidos ofensivos, discriminatórios, racistas ou que violem a lei.
                  </li>
                  <li>
                    <strong className="text-on-surface">Integridade do ranking:</strong> reservamo-nos
                    o direito de ajustar ou invalidar pontuações oriundas de abuso técnico ou
                    farming automatizado.
                  </li>
                </ul>
              </section>

              <section className="flex flex-col gap-3 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  3. Disponibilidade e Atualizações
                </h2>
                <p>
                  O serviço é oferecido gratuitamente no estado em que se encontra, podendo passar
                  por manutenções, atualizações no banco de perguntas e ajustes nas regras de
                  pontuação a qualquer momento para melhorar a experiência da comunidade.
                </p>
              </section>
            </>
          )}

          {page === 'parcerias' && (
            <>
              <section className="flex flex-col gap-3 border-l-2 border-primary pl-4">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Sobre o Super Torcedor
                </h2>
                <p>
                  O <strong className="text-on-surface">Super Torcedor</strong> transforma a paixão
                  por futebol em duelos rápidos de conhecimento em tempo real — sem cadastro,
                  mobile-first e feito para viralizar em grupos de WhatsApp, comunidades de
                  torcedores e transmissões ao vivo.
                </p>
              </section>

              <section className="flex flex-col gap-4 pt-6 border-t border-white/10">
                <h2 className="font-headline text-headline-md text-on-surface uppercase">
                  Formatos de Parceria e Patrocínio
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-1.5">
                    <span className="font-mono text-[11px] text-primary uppercase">01 / CRIADORES</span>
                    <h3 className="font-title text-title-md text-on-surface">
                      Lives e Salas da Galera
                    </h3>
                    <p className="text-[13px]">
                      Disputas ao vivo com até 30 inscritos simultâneos em pré-jogos, podcasts e
                      canais esportivos no YouTube, Twitch e Instagram.
                    </p>
                  </div>
                  <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-1.5">
                    <span className="font-mono text-[11px] text-secondary uppercase">02 / PÁGINAS</span>
                    <h3 className="font-title text-title-md text-on-surface">
                      Clássicos e Desafios Temáticos
                    </h3>
                    <p className="text-[13px]">
                      Edições especiais do Desafio Diário e rankings patrocinados em semanas de
                      finais, derbies regionais e Copa do Mundo.
                    </p>
                  </div>
                  <div className="bg-[#111827] border border-white/[0.08] rounded-[3px] p-4 flex flex-col gap-1.5">
                    <span className="font-mono text-[11px] text-primary uppercase">03 / MARCAS</span>
                    <h3 className="font-title text-title-md text-on-surface">
                      Mídia e Patrocínio
                    </h3>
                    <p className="text-[13px]">
                      Presença de marca em espaços editoriais limpos, cards compartilháveis de
                      resultado e campanhas de engajamento esportivo.
                    </p>
                  </div>
                </div>
              </section>

              <section className="bg-[#111827] border border-white/[0.08] border-l-2 border-l-secondary rounded-[3px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-secondary uppercase">
                    Contato Comercial e Editorial
                  </span>
                  <p className="text-on-surface font-title text-title-md">
                    contato@supertorcedor.com.br
                  </p>
                  <p className="text-[13px]">
                    Respondemos propostas de parceria, imprensa e envio de perguntas da comunidade.
                  </p>
                </div>
                <a
                  href="mailto:contato@supertorcedor.com.br?subject=Parceria%20Super%20Torcedor"
                  className="inline-flex items-center justify-center px-5 py-3 rounded-[3px] bg-secondary text-on-secondary font-headline text-label-lg uppercase tracking-wide hover:brightness-110 shrink-0"
                >
                  Enviar mensagem
                </a>
              </section>
            </>
          )}
        </main>

        <SiteFooter onNavigateLegal={onNavigateLegal} />
      </div>
    </div>
  );
}
