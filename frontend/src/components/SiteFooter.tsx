export type LegalRoute = 'regras' | 'privacidade' | 'termos' | 'parcerias';

interface SiteFooterProps {
  onNavigateLegal: (route: LegalRoute) => void;
}

export function SiteFooter({ onNavigateLegal }: SiteFooterProps) {
  return (
    <footer className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 pb-3 border-t border-white/10 text-center sm:text-left">
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
        <span className="font-mono text-mono-md text-on-surface-variant">supertorcedor.com.br</span>
        <span className="hidden sm:inline text-white/15">|</span>
        <span className="font-body text-[12px] text-on-surface-variant">
          Projeto independente de trivia esportiva
        </span>
      </div>

      <nav aria-label="Links institucionais" className="flex flex-wrap items-center justify-center gap-5">
        <a
          href="/regras"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('regras');
          }}
          className="font-label text-label-sm uppercase text-on-surface-variant hover:text-on-surface transition-colors rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
        >
          Regras
        </a>
        <a
          href="/privacidade"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('privacidade');
          }}
          className="font-label text-label-sm uppercase text-on-surface-variant hover:text-on-surface transition-colors rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
        >
          Privacidade
        </a>
        <a
          href="/termos"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('termos');
          }}
          className="font-label text-label-sm uppercase text-on-surface-variant hover:text-on-surface transition-colors rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
        >
          Termos
        </a>
        <a
          href="/parcerias"
          onClick={(e) => {
            e.preventDefault();
            onNavigateLegal('parcerias');
          }}
          className="font-label text-label-sm uppercase text-on-surface-variant hover:text-on-surface transition-colors rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
        >
          Parcerias
        </a>
      </nav>
    </footer>
  );
}
