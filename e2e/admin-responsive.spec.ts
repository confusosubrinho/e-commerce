import { test, expect, type Page } from '@playwright/test';
import { mockAdmin } from './helpers/admin-responsive-fixtures';

const routes = ['', 'personalizacao', 'banners', 'banners-destaque', 'tema', 'redes-sociais', 'paginas', 'blog', 'galeria', 'configuracoes', 'equipe', 'configuracoes/codigo', 'ajuda', 'super', 'avisos-reposicao'];

async function expectFits(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  const clipped = await page.locator('main').evaluate(main => [...main.querySelectorAll('button, input, [role="tab"]')].filter(element => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (!rect.width || !rect.height || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    if (rect.left >= -1 && rect.right <= innerWidth + 1) return false;
    for (let parent = element.parentElement; parent && parent !== main; parent = parent.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(parent).overflowX)) return false;
    }
    return true;
  }).map(element => element.getAttribute('aria-label') || element.textContent || element.tagName));
  expect(clipped).toEqual([]);
}

for (const width of [320, 768, 1440]) {
  test(`15 telas administrativas cabem em ${width}px sem gravações remotas`, async ({ page }) => {
    test.setTimeout(60000);
    const writes = await mockAdmin(page);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(`/admin${route ? `/${route}` : ''}`);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main')).not.toContainText('Carregando...');
      await expectFits(page);
    }
    expect(errors).toEqual([]);
    expect(writes).toEqual([]);
  });
}

test('abas do editor ficam separadas do conteúdo e acessíveis em 320px', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/admin/personalizacao');
  const tabs = page.locator('main > div > [data-orientation] > [role="tablist"]');
  await expect(tabs).toBeVisible();
  const labels = ['Construtor', 'Cabeçalho e categorias', 'Seções Produtos', 'Recursos', 'Inspire-se', 'Avaliações', 'Rodapé'];
  for (const name of labels) {
    await tabs.getByRole('tab', { name, exact: true }).click();
    const panel = page.locator('main [role="tabpanel"][data-state="active"]').first();
    await expect(panel).toBeVisible();
    await expect(panel).not.toContainText('Carregando...');
    await expectFits(page);
    const tabBox = await tabs.boundingBox();
    const panelBox = await panel.boundingBox();
    expect(panelBox!.y).toBeGreaterThanOrEqual(tabBox!.y + tabBox!.height);
  }
  expect(writes).toEqual([]);
});

test('modal de banner cabe em tela baixa e permite alcançar cancelar', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/admin/banners');
  await page.getByRole('button', { name: 'Novo Banner', exact: true }).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  const box = await modal.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.width).toBeLessThanOrEqual(320);
  expect(box!.height).toBeLessThanOrEqual(480);
  await modal.getByRole('button', { name: 'Cancelar', exact: true }).scrollIntoViewIfNeeded();
  await expect(modal.getByRole('button', { name: 'Cancelar', exact: true })).toBeInViewport();
  await modal.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(modal).not.toBeVisible();
  expect(writes).toEqual([]);
});

test('menu de tablet pode ser percorrido e fecha ao navegar', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.setViewportSize({ width: 768, height: 480 });
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Abrir menu administrativo' }).click();
  const menu = page.getByRole('dialog');
  await menu.getByRole('link', { name: 'Central de Ajuda', exact: true }).scrollIntoViewIfNeeded();
  await menu.getByRole('link', { name: 'Central de Ajuda', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/ajuda$/);
  await expect(menu).not.toBeVisible();
  await expectFits(page);
  expect(writes).toEqual([]);
});

test('modo escuro alcança os modais sem mudar dados', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.goto('/admin/banners');
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
  await page.getByRole('button', { name: 'Novo Banner', exact: true }).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  expect(await modal.evaluate(element => !!element.closest('.dark'))).toBe(true);
  await modal.getByRole('button', { name: 'Cancelar', exact: true }).click();
  expect(writes).toEqual([]);
});

test('login cabe em tela pequena sem enviar credenciais', async ({ page }) => {
  const writes = await mockAdmin(page, false);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/admin/login');
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect(writes).toEqual([]);
});

test('abas das configurações mantêm campos e ações dentro da tela', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/admin/configuracoes');
  for (const name of ['Geral', 'Contato', 'Footer', 'Segurança']) {
    await page.getByRole('tab', { name, exact: true }).click();
    await expectFits(page);
  }
  expect(writes).toEqual([]);
});

test('seletor de mídia aninhado cabe em paisagem e volta ao formulário', async ({ page }) => {
  const writes = await mockAdmin(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/admin/banners');
  await page.getByRole('button', { name: 'Novo Banner', exact: true }).click();
  const form = page.getByRole('dialog');
  await form.getByRole('button', { name: 'Escolher do banco', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Escolher imagem do banco' });
  await expect(picker).toBeVisible();
  const box = await picker.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.height).toBeLessThanOrEqual(390);
  await page.keyboard.press('Escape');
  await expect(picker).not.toBeVisible();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  expect(writes).toEqual([]);
});
