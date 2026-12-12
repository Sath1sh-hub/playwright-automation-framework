import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../constants/test-constants';
import type { Credentials } from '../types/user.types';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = ROUTES.login;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByTestId('username');
    this.passwordInput = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
    this.errorMessage = page.getByTestId('error');
  }

  protected get readyLocator(): Locator {
    return this.loginButton;
  }

  async login({ username, password }: Credentials): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
