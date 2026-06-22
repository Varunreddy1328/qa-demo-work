import {test} from '@playwright/test'
import {LoginPage} from '../../pages/LoginPage';

test('User Login', async ({page}) =>{

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('standard_user','secret_sauce');
    await loginPage.verifyLoginSuccess();
});


test('Invalid User Login', async ({page})=>{

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('invalid','secret_sauce');

});