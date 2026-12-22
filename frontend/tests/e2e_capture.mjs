import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const BASE_URL = 'http://127.0.0.1:5173';
const SHOT_DIR = path.resolve('..', 'docs', 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const shot = async (page, name) => {
  await page.waitForTimeout(700);
  const full = path.join(SHOT_DIR, name);
  await page.screenshot({ path: full, fullPage: true });
  console.log('SAVED:', name);
};

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const consoleErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});

try {
  // 1. Login page
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await shot(page, '01-login.png');

  // Switch to Register and create test user
  const email = `e2e_${Date.now()}@routeninja.test`;
  await page.getByRole('button', { name: 'Register' }).click();
  await page.fill('#auth-name', 'E2E Demo Planner');
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', 'Password123!');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  await shot(page, '02-dashboard.png');

  // 2. Route Planner before calculation
  await page.getByRole('link', { name: 'Route Planner', exact: true }).click();
  await page.waitForURL('**/planner');
  await shot(page, '03-planner-before.png');

  // 3. Geocode & build real OSRM matrix
  await page.getByRole('button', { name: /1\. Geocode & Matrix/i }).click();
  await page.waitForSelector('.alert-success', { timeout: 45000 });

  // 4. Optimize route & fetch real road geometry
  await page.getByRole('button', { name: /2\. Optimize Route/i }).click();
  await page.waitForSelector('text=Ordered Route Sequence', { timeout: 45000 });
  await page.waitForTimeout(1800); // let Leaflet OpenStreetMap tiles render
  await shot(page, '04-planner-optimized-map.png');

  // 5. Save route to workspace
  await page.getByRole('button', { name: 'Save Route to Workspace' }).click();
  await page.waitForSelector('.alert-success', { timeout: 15000 });

  // 6. Metrics
  await page.getByRole('link', { name: 'Metrics' }).click();
  await page.waitForURL('**/metrics');
  await shot(page, '05-metrics.png');

  // 7. Explanations
  await page.getByRole('link', { name: 'Explanations' }).click();
  await page.waitForURL('**/explanations');
  await shot(page, '06-explanations.png');

  // 8. Alternatives
  await page.getByRole('link', { name: 'Alternatives' }).click();
  await page.waitForURL('**/alternatives');
  await page.getByRole('button', { name: 'Generate Alternatives' }).first().click();
  await page.waitForSelector('text=Select & Save Route', { timeout: 30000 });
  await shot(page, '07-alternatives.png');

  // 9. Human Comparison
  await page.getByRole('link', { name: 'Human Comparison' }).click();
  await page.waitForURL('**/comparisons');
  await page.getByRole('button', { name: 'Compare Routes' }).click();
  await page.waitForSelector('text=Difference', { timeout: 20000 });
  await shot(page, '08-comparison.png');

  // 10. Vehicles & INR Cost Analysis
  await page.getByRole('link', { name: 'Vehicles & Cost' }).click();
  await page.waitForURL('**/vehicles');
  await page.fill('input[placeholder*="Delivery Van"]', 'City Diesel Van');
  await page.getByRole('button', { name: 'Add Vehicle' }).click();
  await page.waitForSelector('text=Estimate Cost', { timeout: 15000 });
  await page.getByRole('button', { name: 'Estimate Cost' }).first().click();
  await page.waitForSelector('text=Cost / km', { timeout: 15000 });
  await shot(page, '09-vehicles-cost.png');

  // 11. Saved Routes & History
  await page.getByRole('link', { name: 'Saved Routes' }).click();
  await page.waitForURL('**/saved-routes');
  await page.waitForSelector('text=Bengaluru Delivery Tour', { timeout: 15000 });
  await shot(page, '10-saved-routes-history.png');

  // 12. Logout & verify protected route redirects
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/login', { timeout: 10000 });

  console.log('E2E_FLOW_COMPLETE');
  console.log('CONSOLE_ERRORS:', consoleErrors.length, consoleErrors);
} finally {
  await browser.close();
}
