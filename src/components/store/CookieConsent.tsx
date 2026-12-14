import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CONSENT_EVENT, getConsent, setConsent } from '@/lib/tracking';
import { useElementCssHeight } from '@/hooks/useElementCssHeight';

function CookieConsentInner(_props: Record<string, never>, ref: React.ForwardedRef<HTMLDivElement>) {
  const [visible, setVisible] = useState(false);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  useElementCssHeight(bannerRef, '--store-cookie-height', visible);

  useEffect(() => {
    const timer = getConsent() ? undefined : setTimeout(() => setVisible(true), 1500);
    const onChange = () => setVisible(getConsent() === null);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(CONSENT_EVENT, onChange);
    };
  }, []);

  const choose = (value: 'accepted' | 'declined') => {
    setConsent(value);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      ref={(element) => {
        bannerRef.current = element;
        if (typeof ref === 'function') ref(element);
        else if (ref) ref.current = element;
      }}
      data-cookie-banner
      style={{ bottom: 'calc(var(--mobile-buy-bar-height, 0px) + max(1rem, env(safe-area-inset-bottom)))' }}
      className="fixed left-4 right-4 max-h-[calc(100dvh-2rem-var(--mobile-buy-bar-height,0px))] overflow-y-auto overscroll-contain lg:left-auto lg:max-w-sm z-[9999] animate-fade-in"
      role="dialog"
      aria-label="Preferências de cookies"
    >
      <div className="bg-background border border-border rounded-xl shadow-lg p-4 space-y-3">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Usamos cookies essenciais para a loja funcionar e, com a sua permissão, cookies de análise e
          marketing para medir visitas e mostrar ofertas relevantes. Saiba mais na nossa{' '}
          <Link to="/politica-privacidade" className="text-primary underline underline-offset-2">
            Política de Privacidade
          </Link>.
        </p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => choose('accepted')} className="flex-1 min-h-11">
            Aceitar
          </Button>
          <Button size="sm" variant="outline" className="min-h-11" onClick={() => choose('declined')}>
            Recusar
          </Button>
        </div>
      </div>
    </div>
  );
}

export const CookieConsent = React.forwardRef(CookieConsentInner);
