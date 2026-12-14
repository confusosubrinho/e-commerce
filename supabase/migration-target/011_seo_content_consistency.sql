-- Ajuste de conteúdo público, sem mudanças de schema ou políticas.
-- Executar no SQL Editor do projeto incrfwanfvnrebztvffd e depois clicar
-- em "Publicar no site" no admin. Não usar supabase db push.
-- Os replaces preservam qualquer outra edição feita no conteúdo.
BEGIN;

UPDATE public.page_contents
SET content = replace(content,
  'feitos com couro legítimo e acabamento impecável',
  'com diferentes materiais e acabamentos. Confira a composição na descrição de cada modelo')
WHERE id = '7d20cc5c-7204-4bf0-89df-2ecc903cf3bf'
  AND page_slug = 'sobre';

UPDATE public.page_contents
SET content = replace(replace(replace(content,
  'Sim! Trabalhamos com couro legítimo de alta qualidade em grande parte dos nossos calçados. Na descrição de cada produto você encontra o material detalhado.',
  'O catálogo inclui modelos em couro legítimo e em outros materiais. Consulte a descrição de cada produto para verificar a composição. Se tiver dúvida, fale com nosso atendimento antes de comprar.'),
  'Atualmente atendemos exclusivamente pela loja virtual e WhatsApp.',
  'Você pode comprar pela loja virtual e falar com nosso atendimento pelo WhatsApp. Nosso endereço é Av. Manoel Ribas, 509 - Centro - União da Vitória. Entre em contato antes de se deslocar para confirmar as opções de atendimento presencial.'),
  'Oferecemos frete grátis para compras acima do valor mínimo configurado. O benefício é aplicado automaticamente no carrinho.',
  'O valor mínimo para acompanhar o benefício no carrinho é de R$ 399. Informe o CEP e confira a elegibilidade, o frete e as condições finais no checkout.')
WHERE id = '689e9293-0e8a-45c3-8615-8f09446ef510'
  AND page_slug = 'faq';

COMMIT;
