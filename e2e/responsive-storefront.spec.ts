import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const snapshot = JSON.parse(readFileSync(new URL('../src/data/contentSnapshot.json', import.meta.url), 'utf8'));

const money = { amount: '379.00', currencyCode: 'BRL' };
const product = (id: number) => ({
  id: `gid://shopify/Product/${id}`,
  handle: `sandalia-teste-${id}`,
  title: `Sandália Soft Tiras Entrelaçadas ${id}`,
  description: 'Sandália de couro com tiras entrelaçadas.',
  descriptionHtml: '<p>Sandália de couro com tiras entrelaçadas.</p>',
  vendor: 'Vanessa Lima Shoes', productType: 'Sandália', tags: [], availableForSale: true,
  priceRange: { minVariantPrice: money, maxVariantPrice: money },
  compareAtPriceRange: { minVariantPrice: money, maxVariantPrice: money },
  images: { edges: Array.from({ length: 8 }, (_, image) => ({ node: { url: `/placeholder.svg?product=${id}&image=${image}`, altText: 'Sandália' } })) },
  options: [{ name: 'Cor', values: ['Marrom'] }, { name: 'Tamanho', values: ['38'] }],
  variants: { edges: [{ node: {
    id: `gid://shopify/ProductVariant/${id}`, title: 'Marrom / 38', availableForSale: true,
    price: money, selectedOptions: [{ name: 'Cor', value: 'Marrom' }, { name: 'Tamanho', value: '38' }],
  } }] },
});
const products = [product(1), product(2), product(3)];
const collection = { id: 'collection-1', handle: 'papete', title: 'Papete', description: 'Calçados femininos', image: null, products: { edges: products.map(node => ({ node })) } };
const cartItem = {
  product: { id: products[0].id, handle: products[0].handle, title: products[0].title, image: null },
  variantId: products[0].variants.edges[0].node.id, lineId: null, variantTitle: 'Marrom / 38',
  selectedOptions: products[0].variants.edges[0].node.selectedOptions, price: money, quantity: 1,
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent-v2', 'declined'));
  await page.route('**/storage/v1/object/public/site-content/content-snapshot.json', route => route.fulfill({ json: { tables: snapshot } }));
  await page.route('**/*.myshopify.com/api/**/graphql.json', async route => {
    expect(route.request().postDataJSON().query).not.toMatch(/\bmutation\b/);
    await route.fulfill({ json: { data: {
      product: products[0], products: { edges: products.map(node => ({ node })) },
      collection, collections: { edges: ['Papete', 'Rasteiras', 'Sandália de Salto', 'Sapatilha', 'Slingback', 'Mule', 'Botas', 'Mocassim'].map((title, i) => ({ node: { ...collection, id: `collection-${i}`, handle: `categoria-${i}`, title } })) },
      productRecommendations: products,
    } } });
  });
});

async function expectNoOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
}

for (const width of [320, 390, 768, 844, 1024, 1440]) {
  test(`produto, galeria e carrinho preenchido cabem em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 844 });
    await page.goto('/produto/sandalia-teste-1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(products[0].title);
    await expectNoOverflow(page);
    const gallery = page.getByRole('button', { name: 'Imagem 8', exact: true });
    await gallery.scrollIntoViewIfNeeded();
    await gallery.click();
    await expectNoOverflow(page);
    await page.evaluate(item => {
      localStorage.setItem('shopify-cart', JSON.stringify({ state: { cartId: null, checkoutUrl: null, items: [item] }, version: 0 }));
    }, cartItem);
    await page.goto('/carrinho');
    await expect(page.getByRole('heading', { name: 'Meu carrinho' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Finalizar Compra', exact: true })).toBeVisible();
    await expectNoOverflow(page);
    await page.getByRole('button', { name: /Carrinho de compras, 1 item/ }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('button', { name: 'Finalizar Compra', exact: true })).toBeInViewport();
    const controls = drawer.getByRole('button', { name: /quantidade|Fechar/ });
    for (const control of await controls.all()) {
      const rect = await control.boundingBox();
      expect(rect?.width).toBeGreaterThanOrEqual(44);
      expect(rect?.height).toBeGreaterThanOrEqual(44);
    }
  });
}

test('filtros têm rolagem e fechamento acessível em uma tela baixa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 390 });
  await page.goto('/categoria/papete');
  await page.getByRole('button', { name: 'Filtros', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: /Ver \d+ produtos/ })).toBeInViewport();
  const scrollArea = dialog.locator('.overflow-y-auto');
  await scrollArea.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect.poll(() => scrollArea.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await expect(dialog.getByText('Lançamentos', { exact: true })).toBeInViewport();
  await dialog.getByRole('button', { name: /Ver \d+ produtos/ }).click();
  await expect(dialog).not.toBeVisible();
});

test('menu de tablet abre por toque e menu desktop por teclado', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/categoria/papete');
  await page.getByRole('button', { name: 'Abrir menu de navegação' }).click();
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Sandália de Salto', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.mouse.move(0, 0);
  const button = page.getByRole('button', { name: 'Todas Categorias' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#header-category-links')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
});

test('hover muda apenas uma foto e não apaga a imagem em janela estreita', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/categoria/papete');
  const cards = page.locator('.card-product');
  await cards.first().hover();
  await expect(cards.first().locator('img').nth(1)).toHaveCSS('opacity', '1');
  await expect(cards.nth(1).locator('img').nth(1)).toHaveCSS('opacity', '0');
  await page.setViewportSize({ width: 390, height: 844 });
  await cards.first().hover();
  await expect(cards.first().locator('img').first()).toHaveCSS('opacity', '1');
});

test('cookies não cobrem a barra de compra e WhatsApp não cobre a vitrine mobile', async ({ page }) => {
  await page.goto('/produto/sandalia-teste-1');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    localStorage.removeItem('cookie-consent-v2');
    window.dispatchEvent(new CustomEvent('cookie-consent:change'));
  });
  const cookies = page.getByRole('dialog', { name: 'Preferências de cookies' });
  await expect(cookies).toBeVisible();
  const bar = page.locator('[data-mobile-buy-bar]');
  await expect(bar).toBeVisible();
  await expect.poll(async () => {
    const cookieRect = await cookies.boundingBox();
    const barRect = await bar.boundingBox();
    return cookieRect!.y + cookieRect!.height <= barRect!.y;
  }).toBe(true);
  await expect(page.getByRole('link', { name: 'Falar no WhatsApp', exact: true })).toBeHidden();
  await cookies.getByRole('button', { name: 'Recusar', exact: true }).click();
  await expect(cookies).not.toBeVisible();
  await expect(page.locator('footer').getByRole('link', { name: 'Fale pelo WhatsApp' })).toBeVisible();
});
