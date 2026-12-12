import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '../constants/test-constants';
import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  protected readonly path = ROUTES.dashboard;
  readonly timeAtWorkWidget: Locator;

  constructor(page: Page) {
    super(page);
    this.timeAtWorkWidget = page.getByText('Time at Work');
  }

  protected get readyLocator(): Locator {
    return this.header.title.filter({ hasText: 'Dashboard' });
  }
}
