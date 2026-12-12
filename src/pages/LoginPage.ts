import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../constants/test-constants';
import type { Credentials } from '../types/user.types';
import { fillSecret } from '../utils/fillSecret';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = ROUTES.login;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  readonly requiredMessages: Locator;
  private readonly forgotPasswordLink: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.locator('.oxd-alert-content-text');
    this.requiredMessages = page.locator('.oxd-input-field-error-message');
    this.forgotPasswordLink = page.getByText('Forgot your password?');
  }

  protected get readyLocator(): Locator {
    return this.loginButton;
  }

  async login({ username, password }: Credentials): Promise<void> {
    await this.usernameInput.fill(username);
    await fillSecret(this.passwordInput, password);
    await this.loginButton.click();
  }

  async openPasswordReset(): Promise<void> {
    await this.forgotPasswordLink.click();
  }
}
