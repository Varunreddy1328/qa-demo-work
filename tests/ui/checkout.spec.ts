import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { ProductsPage } from '../../pages/ProductsPage';
import { CheckoutPage } from '../../pages/CheckoutPage';

test('Complete checkout flow', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const productsPage = new ProductsPage(page);
  const checkoutPage = new CheckoutPage(page);

  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');

  await productsPage.addBackpack();
  await productsPage.addBikeLight();
  await productsPage.openCart();

  await checkoutPage.checkout('Varun', 'Reddy', '500001');
  await checkoutPage.verifySuccessMessage();
});