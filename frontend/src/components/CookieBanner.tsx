import { useState } from 'react';
import type { LegalRoute } from './SiteFooter';

const COOKIE_NOTICE_KEY = 'super_torcedor_cookie_notice_v1';

interface CookieBannerProps {
  onOpenPrivacy: (route: LegalRoute) => void;
}

export function CookieBanner({ onOpenPrivacy }: CookieBannerProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COOKIE_NOTICE_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(COOKIE_NOTICE_KEY, '1');
    } catch {
      // ignore
    }
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Aviso de privacidade e cookies"
      className="fixed inset-x-0 bottom-0 z-40 bg-[#111827] border-t border-white/10 px-4 py-2.5"
    >
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
        <p className="font-body text-[12px] leading-relaxed text-on-surface-variant">
          Usamos armazenamento local no navegador para salvar seu clube e histórico do Desafio Diário,
          além de métricas agregadas de acesso. Ao continuar, você concorda com nossa{' '}
          <a
            href="/privacidade"
            onClick={(e) => {
              e.preventDefault();
              onOpenPrivacy('privacidade');
            }}
            className="text-on-surface underline underline-offset-2 hover:text-primary"
          >
            Política de Privacidade
          </a>
          .
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3.5 py-1.5 rounded-[3px] bg-primary text-on-primary font-label text-label-sm uppercase tracking-wider shrink-0 hover:brightness-110 transition-colors"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}
