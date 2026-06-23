import { Page, expect } from '@playwright/test';

export class ProductsPage {
  constructor(private page: Page) {}

  async addBackpack() {
    await this.page
      .locator('[data-test="add-to-cart-sauce-labs-backpack"]')
      .click();
  }

  async addBikeLight() {
    await this.page
      .locator('[data-test="add-to-cart-sauce-labs-bike-light"]')
      .click();
  }

  async verifyCartCount(count: string) {
    await expect(
      this.page.locator('[data-test="shopping-cart-badge"]')
    ).toHaveText(count);
  }

  async openCart() {
    await this.page.locator('[data-test="shopping-cart-link"]').click();
  }

  async sortLowToHigh() {
  await this.page.locator('[data-test="product-sort-container"]')
    .selectOption('lohi');
}

async getFirstProductPrice() {
  const text = await this.page
    .locator('.inventory_item_price')
    .first()
    .textContent();

  return Number(text?.replace('$', ''));
}

}