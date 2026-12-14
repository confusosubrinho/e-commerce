import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('dist/seo-manifest.json', 'utf8')) as { paths: string[] };
const productPath = manifest.paths.find((p) => p.startsWith('/produto/'))!;
const categoryPath = manifest.paths.find((p) => p.startsWith('/categoria/'))!;

test('documentos públicos têm conteúdo e metadados sem JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const route of ['/', productPath, categoryPath, '/faq', '/sobre', '/atendimento']) {
    const response = await page.goto('http://127.0.0.1:4173' + route, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).not.toBeEmpty();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://vanessalimashoes.com.br' + route);
    expect(await page.locator('a[href]').count()).toBeGreaterThan(0);
  }
  await context.close();
});

test('navegação troca metadados e remove schemas da página anterior', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent-v2', 'declined'));
  await page.goto(productPath);
  await expect(page.locator('.store-layout')).toBeVisible();
  const productSchemas = () => page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
    scripts.map((script) => JSON.parse(script.textContent || '{}')).filter((schema) => schema['@type'] === 'Product').length);
  await expect.poll(productSchemas).toBe(1);
  const title = await page.locator('h1').textContent();
  await expect(page).toHaveTitle(`${title} | Vanessa Lima Shoes`);
  await page.locator('footer a[href="/faq"]').first().click();
  await expect(page).toHaveTitle('Perguntas Frequentes | Vanessa Lima Shoes');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://vanessalimashoes.com.br/faq');
  await expect.poll(productSchemas).toBe(0);
  await page.goto('/atendimento');
  await expect(page.locator('.store-layout')).toBeVisible();
  await expect(page.locator('main')).toContainText('Av. Manoel Ribas, 509');
  await expect(page.locator('main')).not.toContainText('Endereço não configurado');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/favicon\.png\?v=vanessa-lima-20261214$/);
});

test('aliases .html carregam o produto correto e normalizam a URL', async ({ page }) => {
  await page.goto(productPath + '.html');
  await expect(page).toHaveURL('http://127.0.0.1:4173' + productPath);
  await expect(page.locator('.store-layout')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://vanessalimashoes.com.br' + productPath);
  await expect(page.locator('main')).not.toContainText('Produto não encontrado');
});

test('rotas ausentes e produtos inexistentes recebem noindex', async ({ page }) => {
  for (const route of ['/pagina-inexistente-validacao-seo', '/produto/produto-inexistente-validacao-seo', '/blog']) {
    await page.goto(route);
    await expect(page.locator('.store-layout')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  }
});
