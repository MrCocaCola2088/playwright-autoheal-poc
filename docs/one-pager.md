# Playwright Auto-Healing Locators POC

**Self-repairing selectors + MCP-ready navigation context**

---

### What it shows

- Primary selector breaks → automatic fallback strategies (CSS, role, placeholder, text, testid)
- Logs the successful heal so you can permanently update your Page Object Model
- Every test carries a rich `@site Navigation Context` block so Playwright MCP / agents understand the page graph without re-crawling

### Repo

**https://github.com/MrCocaCola2088/playwright-autoheal-poc**

### Quick start

```bash
npm i && npx playwright install chromium && npx playwright test
```

---

**Join the HumanEvolution network**  
→ https://humanevolution.online

Built by Eduardo Andrés Urzúa Udaeta · AI Consultant · Senior QA Automation Engineer
