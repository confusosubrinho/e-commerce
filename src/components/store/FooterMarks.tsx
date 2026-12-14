import { Barcode, LockKeyhole, ShieldCheck } from 'lucide-react';

const paymentLogos: Record<string, string> = {
  visa: 'visa',
  mastercard: 'mastercard',
  elo: 'elo',
  hipercard: 'hipercard',
  amex: 'american-express',
  'american express': 'american-express',
  pix: 'pix',
  boleto: 'boleto',
};

export function PaymentMark({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  const logo = paymentLogos[name.trim().toLowerCase()];
  const src = imageUrl || (logo ? `/images/footer/${logo}.svg` : null);

  return src ? (
    <span className="flex h-9 w-14 items-center justify-center rounded bg-white p-1.5">
      <img src={src} alt={name} width={44} height={24} loading="lazy" className="h-full w-full object-contain" />
    </span>
  ) : (
    <span className="flex h-9 items-center gap-1.5 rounded bg-secondary-foreground/10 px-2.5 text-xs font-medium">
      <Barcode aria-hidden="true" className="h-4 w-4" />{name}
    </span>
  );
}

export function SecurityMark({ title }: { title: string | null }) {
  const name = title?.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim() || 'Segurança';
  const isGoogle = /google safe/i.test(name);
  const Icon = /ssl/i.test(name) ? LockKeyhole : ShieldCheck;

  return (
    <span className="flex min-h-11 items-center gap-2 rounded bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800">
      {isGoogle ? (
        <img src="/images/footer/google-safe-browsing.svg" alt="" width={22} height={32} loading="lazy" className="h-8 w-6 object-contain" />
      ) : (
        <Icon aria-hidden="true" className="h-6 w-6 shrink-0 text-emerald-700" strokeWidth={1.75} />
      )}
      {isGoogle ? 'Google Safe Browsing' : name}
    </span>
  );
}
