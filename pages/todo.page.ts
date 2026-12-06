import { Page, Locator } from '@playwright/test';
import { createHealingLocator } from '../src/healing-locator';

export class TodoPage {
  readonly page: Page;
  readonly newTodoInput: Locator;
  readonly todoItems: Locator;

  constructor(page: Page) {
    this.page = page;

    // Example of wiring the healing locator into a classic Page Object
    this.newTodoInput = createHealingLocator(page, {
      primary: '[data-testid="new-todo"]', // intentionally missing on the demo site
      strategies: [
        { type: 'css', value: '.new-todo' },
        { type: 'placeholder', value: 'What needs to be done?' },
        { type: 'role', value: 'textbox' },
      ],
      description: 'New todo input (POM)',
    });

    this.todoItems = page.locator('.todo-list li');
  }

  async goto() {
    await this.page.goto('/todomvc');
  }

  async addTodo(text: string) {
    await this.newTodoInput.fill(text);
    await this.newTodoInput.press('Enter');
  }
}
