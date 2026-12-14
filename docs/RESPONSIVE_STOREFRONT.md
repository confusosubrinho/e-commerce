# Responsividade da vitrine

Correções de 14/12/2026 após auditoria da home, categoria, produto, busca,
carrinho, favoritos, atendimento, FAQ, trocas, pagamento, rastreio e blog.

- Produto: coluna única explícita no celular, filhos da galeria e informações
  com `min-w-0`; as miniaturas rolam dentro da coluna, sem alargar a página.
- Carrinho: itens e resumo têm colunas limitadas; preço e quantidade podem
  quebrar linha. A gaveta ocupa a largura disponível no celular, com ações
  fora da área rolável e altura `100dvh` para telas baixas.
- Cabeçalho: menu compacto abaixo de 1280 px; desktop aceita mouse, clique,
  teclado e Escape. Gatilhos informam o estado com `aria-expanded`.
- Filtros: cabeçalho e ação de fechar fixos no painel, conteúdo interno rolável,
  botão de resultados no rodapé. IDs de filtros são únicos entre sidebar e painel.
- Áreas de toque: fechar, quantidade, favoritos, compra rápida, busca e opções
  de tamanho/cor têm pelo menos 44 px nos controles corrigidos.
- A foto alternativa só aparece em ponteiros com hover e precisão fina, a partir
  de 768 px. O hover pertence a cada card, sem herdar o grupo do carrossel.
- No celular/tablet abaixo de 1024 px, WhatsApp permanece no menu e no rodapé,
  sem atalho flutuante sobre os produtos. No desktop, o flutuante é ocultado
  enquanto o aviso de cookies está aberto.
- `useElementCssHeight` mede cabeçalho, barra de compra e aviso de cookies.
  A altura da barra posiciona o aviso acima dela e reserva espaço no layout;
  o aviso fica temporariamente oculto enquanto um painel modal está aberto.
- Valores de PIX/parcelamento nos cards usam pelo menos 12 px.
- O rodapé agrupa pagamentos/segurança em uma faixa e dados da empresa/copyright
  em outra. A partir de 768 px, os blocos se alinham à esquerda e à direita;
  abaixo disso, ficam empilhados. O atalho genérico de preferências saiu do rodapé.

## Verificação

`npm run test:responsive` usa configuração própria, sem o seed do banco da suíte
E2E geral. Shopify e snapshot são simulados; os testes não criam carrinho remoto,
não enviam formulários e não iniciam checkout. Cobrem 320, 390, 768, 844, 1024
e 1440 px, galeria longa, carrinho preenchido, hover isolado, filtros em tela baixa,
menu e sobreposição de cookies/barra de compra.

A auditoria com conteúdo real cobre também 360 e 1920 px. A validação em navegador
Chromium/Edge não substitui uma conferência posterior em aparelhos Safari/Android.

## Publicação de conteúdo

A meta do banco foi confirmada em R$ 399, mas o snapshot remoto ainda informava
R$ 299 na auditoria. É necessário “Publicar no site” no admin; o deploy do frontend
não substitui o snapshot publicado no Storage. Não adicionar leituras do banco
à vitrine nem sobrepor os dados remotos com valores fixos para contornar isso.
