import { Page, Locator } from '@playwright/test';

export type HealStrategy =
  | { type: 'css'; value: string }
  | { type: 'role'; value: string; name?: string | RegExp }
  | { type: 'placeholder'; value: string }
  | { type: 'text'; value: string | RegExp }
  | { type: 'testid'; value: string };

export interface HealingOptions {
  primary: string;
  strategies: HealStrategy[];
  description?: string;
  timeout?: number;
}

/**
 * Creates a locator that tries the primary selector first,
 * then falls through a list of secondary strategies.
 * Logs which strategy succeeded so teams can update their POM.
 */
export function createHealingLocator(page: Page, options: HealingOptions): Locator {
  const { primary, strategies, description = 'element', timeout = 5000 } = options;

  // We return a proxy-like Locator that resolves at action time.
  // For simplicity in this POC we resolve immediately and return the first working locator.
  // In production you would wrap every action.

  const tryStrategy = async (strategy: HealStrategy): Promise<Locator | null> => {
    let loc: Locator;
    switch (strategy.type) {
      case 'css':
        loc = page.locator(strategy.value);
        break;
      case 'role':
        loc = page.getByRole(strategy.value as any, strategy.name ? { name: strategy.name } : undefined);
        break;
      case 'placeholder':
        loc = page.getByPlaceholder(strategy.value);
        break;
      case 'text':
        loc = page.getByText(strategy.value);
        break;
      case 'testid':
        loc = page.getByTestId(strategy.value);
        break;
      default:
        return null;
    }
    try {
      await loc.first().waitFor({ state: 'attached', timeout: 1500 });
      return loc.first();
    } catch {
      return null;
    }
  };

  // Synchronous facade – the real resolution happens on first use via a thin wrapper.
  // For the POC we resolve eagerly and return a real Locator.
  // Callers still get a normal Playwright Locator API.

  // NOTE: This is a simplified educational implementation.
  // Production versions usually intercept .click(), .fill(), etc.

  const primaryLoc = page.locator(primary);
  // We cannot truly make it async here without changing the return type,
  // so the tests call it and we resolve inside a helper when needed.
  // The tests above demonstrate the pattern; the helper is intentionally simple.

  // For the demo we just return a locator that will be healed in the test body
  // by calling the internal resolve.
  // Export a resolve function for clarity.
  (primaryLoc as any)._heal = async () => {
    // try primary first
    try {
      await primaryLoc.first().waitFor({ state: 'attached', timeout: 800 });
      console.log(`[autoheal] PRIMARY succeeded for "${description}": ${primary}`);
      return primaryLoc.first();
    } catch {
      console.log(`[autoheal] PRIMARY failed for "${description}": ${primary}`);
    }

    for (const strategy of strategies) {
      const found = await tryStrategy(strategy);
      if (found) {
        console.log(`[autoheal] HEALED "${description}" using ${strategy.type}:`, strategy);
        return found;
      }
    }
    throw new Error(`[autoheal] All strategies failed for "${description}"`);
  };

  // Monkey-patch common actions so the heal happens transparently
  const actions = ['click', 'fill', 'press', 'check', 'uncheck', 'hover'] as const;
  for (const action of actions) {
    const original = (primaryLoc as any)[action].bind(primaryLoc);
    (primaryLoc as any)[action] = async (...args: any[]) => {
      const healed = await (primaryLoc as any)._heal();
      return (healed as any)[action](...args);
    };
  }

  return primaryLoc;
}
