# SEO e buscas com IA

## Documentos públicos

`scripts/public-prerender.ts`, registrado no Vite, gera HTML legível com conteúdo,
título, descrição, canonical, Open Graph e JSON-LD. Usa somente o catálogo público
Shopify e as tabelas públicas do snapshot. Não consulta pedidos, clientes ou avisos
de reposição. O mesmo documento é entregue a qualquer visitante, sem distinguir bots.
O React substitui esse conteúdo inicial ao montar a aplicação.

Cada rota tem `<path>/index.html` para hospedagens que resolvem índices de diretório
e `<path>.html` para compatibilidade com links antigos. O canonical aponta sempre
para a URL sem extensão e sem barra final (exceto `/`). O boot do cliente normaliza
essas variantes antes de buscar os produtos. O sitemap final em `dist/sitemap.xml`
vem da mesma lista de documentos; inclui produtos sem estoque ainda publicados na
Shopify e exclui blog desativado, rascunhos e páginas privadas.

O build falha se a Shopify não devolver um catálogo completo. Isso evita publicar
silenciosamente um sitemap vazio ou remover todas as páginas de produto em uma
indisponibilidade da API. Timeout de rede: 20 segundos por chamada.
`npm run build` também valida a estrutura de todos os documentos gerados.
`npm run typecheck` verifica explicitamente os projetos da aplicação e do Vite.

Os documentos representam o catálogo no momento do build. Após mudar produtos,
preços ou coleções, fazer novo build e Publish → Update. A aplicação continua
consultando a Shopify para preços e disponibilidade atuais; o checkout confirma as
condições comerciais. Publicar apenas conteúdo no admin não reconstrói o sitemap.

## Conteúdo e identidade

`src/lib/seo.ts` compartilha os canonicals e schemas entre build e aplicação.
`SiteIdentitySEO` usa nome, contato, CNPJ e endereço configurados no snapshot, sem
inventar CEP, avaliações, material ou horários de uma loja física. O Product usa a
variante disponível que também é exibida na página; breadcrumbs descrevem os links.
Os guias de tamanho, material e compra não presumem composição ou medidas ausentes.

O favicon padrão é o arquivo original `Logo Vanessa Lima em fundo branco.png`,
copiado para `public/favicon.png`. A URL tem uma versão para renovar o cache.
`ThemeProvider` ignora o antigo `/placeholder.svg`, mas preserva a possibilidade
de configurar um favicon válido no admin, incluindo URLs com parâmetros.

`mergeContentSnapshots` impede que um Storage desatualizado reverta uma linha mais
recente já incluída no build. Compara `updated_at` de linhas com o mesmo `id`.
Uma edição futura no admin vence por sua data; linhas excluídas remotamente não
são recriadas. Apenas as tabelas autorizadas no snapshot local são consideradas.

O endereço e o limite de R$ 399 já estavam corretos na view pública do banco em
14/12/2026, mas o Storage estava antigo. O snapshot local foi atualizado da view.
FAQ e Sobre foram corrigidos localmente para não generalizar couro legítimo nem
afirmar atendimento exclusivamente virtual. Para sincronizar essas duas páginas
com o editor do admin, executar `supabase/migration-target/011_seo_content_consistency.sql`
no SQL Editor e clicar em **Publicar no site**. A conexão MCP não autorizou SQL
nesta sessão; o arquivo não foi executado remotamente.

## Erros e hospedagem

Rotas inexistentes, produtos ausentes e blog desativado recebem `noindex` no React.
Há um `dist/404.html` com noindex já no HTML. O build gera `_redirects` com rotas
públicas, exceções para a SPA privada e fallback 404 para hosts que interpretam
esse formato. Não presumir que a Lovable interpreta `_redirects`.

O status HTTP depende da hospedagem. Não é possível alterar uma resposta HTTP 200
já recebida usando React. Na Lovable, confirmar o status de uma URL inexistente
depois de publicar. Se o fallback continuar retornando 200, o noindex protege a
indexação após renderização; exigir HTTP 404 real requer suporte/configuração da
hospedagem. Não declarar esse ponto resolvido em produção sem verificá-lo.

A Lovable documenta pré-renderização para crawlers verificados em apps React/Vite:
https://docs.lovable.dev/features/hosting. Um fetch comum não comprova o que um
Googlebot verificado recebe. Esta geração estática melhora também o acesso comum.

## Validação de publicação

- `npm run build`, `npx tsc -p tsconfig.app.json --noEmit`,
  `npx tsc -p tsconfig.node.json --noEmit`, `npm run test`, `npm run test:responsive`.
- `npm run test:seo` valida todos os documentos e executa os testes no build,
  com e sem JavaScript, sem seed e sem acesso administrativo.
- Na revisão desta entrega, o lint completo encontrou 94 erros legados (em sua
  maioria tipos `any`); os módulos novos de SEO passaram no lint. Isso continua
  sendo uma limitação do CI geral e não foi tratado como parte da correção de SEO.
- Conferir todos os documentos de `dist/seo-manifest.json`: conteúdo no main,
  um H1, um canonical, JSON-LD válido e metadados específicos.
- Abrir produto, categoria e institucional com JavaScript desativado; depois
  testar a navegação com JavaScript e conferir a substituição dos metadados.
- Após Publish → Update, verificar as mesmas URLs públicas sem extensão e a 404.
- No Google Search Console, inspecionar uma URL de cada tipo, conferir o HTML
  renderizado e enviar `https://vanessalimashoes.com.br/sitemap.xml`.
  Verificação de propriedade e cobertura dependem da conta do proprietário.

Não há promessa de prazo de indexação, ranking ou citações em IA. `llms.txt` e
marcação especial para IA não são requisitos de indexação do Google.
