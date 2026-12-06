import { test, expect } from '@playwright/test';
import { createHealingLocator } from '../src/healing-locator';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Playwright Demo Todo App (demo.playwright.dev/todomvc)
 * Entry:       https://demo.playwright.dev/todomvc
 * Happy path:  /todomvc → add todos → mark complete → filter → clear completed
 *
 * Key HTML elements & preferred selectors:
 *   - .new-todo                     Input for new todo (placeholder "What needs to be done?")
 *   - .todo-list li                 Individual todo item
 *   - .todo-list li .toggle         Checkbox to mark complete
 *   - .todo-list li label           Todo text label
 *   - .todo-list li .destroy        Delete button (appears on hover)
 *   - .filters a[href="#/active"]   Filter: Active
 *   - .filters a[href="#/completed"] Filter: Completed
 *   - .clear-completed              Clear completed button
 *   - .todo-count                   Remaining items counter
 *
 * Known dynamic / flaky regions:
 *   - .destroy buttons only visible on hover
 *   - Counter text changes frequently
 *   - Filter links change active class
 *
 * Agent / MCP notes:
 *   Prefer class + role/text strategies when data-testid is missing.
 *   This POC intentionally demonstrates auto-healing when primary selector breaks.
 *   After any mutation, wait for networkidle or specific counter update.
 * -----------------------------------------------
 */

test.describe('Auto-Healing Locators POC', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/todomvc');
  });

  test('adds a todo using primary selector', async ({ page }) => {
    const input = page.locator('.new-todo');
    await input.fill('HumanEvolution auto-heal demo');
    await input.press('Enter');

    await expect(page.locator('.todo-list li')).toHaveCount(1);
    await expect(page.locator('.todo-list li label')).toHaveText('HumanEvolution auto-heal demo');
  });

  test('auto-heals when primary selector is intentionally broken', async ({ page }) => {
    // Primary selector that does NOT exist → healing locator falls back
    const healingInput = createHealingLocator(page, {
      primary: '.this-selector-does-not-exist',
      strategies: [
        { type: 'css', value: '.new-todo' },
        { type: 'placeholder', value: 'What needs to be done?' },
        { type: 'role', value: 'textbox', name: /what needs to be done/i },
      ],
      description: 'New todo input',
    });

    await healingInput.fill('Healed locator still works');
    await healingInput.press('Enter');

    await expect(page.locator('.todo-list li')).toHaveCount(1);
    await expect(page.locator('.todo-list li label')).toHaveText('Healed locator still works');
  });

  test('heals checkbox toggle with multiple fallback strategies', async ({ page }) => {
    // Seed one todo first
    await page.locator('.new-todo').fill('Complete me');
    await page.locator('.new-todo').press('Enter');

    const healingToggle = createHealingLocator(page, {
      primary: '.broken-toggle-selector',
      strategies: [
        { type: 'css', value: '.todo-list li .toggle' },
        { type: 'role', value: 'checkbox' },
        { type: 'css', value: 'input[type="checkbox"]' },
      ],
      description: 'Todo complete checkbox',
    });

    await healingToggle.check();
    await expect(page.locator('.todo-list li.completed')).toHaveCount(1);
  });
});
