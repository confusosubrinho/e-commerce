# Responsividade do admin

Correções de 14/12/2026, preservando autenticação, permissões e gravação de dados.

- `useAdminViewport` usa o layout compacto abaixo de 1024 px, independente do
  breakpoint da vitrine. Menu e conteúdo têm largura limitada, sem esconder
  cortes com `overflow-x-hidden`.
- A barra inferior é medida por `useElementCssHeight`; sua altura e a área segura
  ficam reservadas no conteúdo. O menu lateral tem área rolável e fecha ao navegar.
- `useAdminSurface` aplica `admin-mode` à raiz somente enquanto uma rota do painel
  está montada. `src/styles/admin-responsive.css` adapta controles e portais Radix
  sem mudar o tamanho dos botões da vitrine.
- Abas quebram linha com altura automática. Barras de ações e linhas de registros
  podem quebrar linha; grupos `admin-record-actions` ocupam outra linha no celular.
- Botões corrigidos têm área mínima de 44 px. Inputs usam 16 px; arquivos ocultos
  permanecem ocultos. Campos de cor e uploads respeitam a largura disponível.
- Modais têm largura limitada ao viewport e rolagem interna em telas baixas.
  O seletor de mídia não exige altura mínima maior que a tela. Tabelas rolam dentro
  do próprio contêiner e podem receber foco pelo teclado.
- O modo escuro também alcança os portais dos modais, restaurando a classe anterior
  da página ao sair do painel.

## Validação isolada

`npm run test:responsive` cobre a vitrine e o admin, sem executar o seed da suíte
E2E geral. `e2e/helpers/admin-responsive-fixtures.ts` fornece sessão local fictícia
e respostas simuladas; intercepta e bloqueia gravações remotas. Não contém sessão
real nem utiliza contatos reais. Os avisos de reposição continuam fora dos snapshots
públicos e dos caches persistidos.

São verificadas 15 rotas: dashboard, home/personalização, banners, destaques, tema,
redes sociais, páginas, blog, mídia, configurações, equipe, código, ajuda, super admin
e avisos de reposição. Os testes cobrem 320, 768 e 1440 px, todas as abas principais
da personalização, modal em tela baixa, menu de tablet, login e modo escuro.

A matriz de inspeção cobre também 390, 844, 1024 e 1920 px. As verificações usam
Chromium/Edge emulado; não equivalem à validação física em Safari/iOS e Android.
