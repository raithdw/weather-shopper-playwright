# Weather Shopper Automation Tests

Automated test framework using **Playwright + TypeScript** for the [Weather Shopper](https://weathershopper.pythonanywhere.com/) website.

## Description
This project automates shopping on the Weather Shopper website based on current temperature:
- Buys **moisturizers** if temperature < 19°C.
- Buys **sunscreens** if temperature > 34°C.
- No action if temperature is moderate.

The framework uses **Page Object pattern** and logs steps and assertions for better test reporting. Payments are handled through Stripe in a step-by-step manner to ensure reliability.

## Features
- Playwright with TypeScript
- Page Object / Actions separation
- Step logging and detailed console output
- Handles Stripe 5% random payment failure scenario
- Fully automated cart verification and checkout

## How to Run
```bash
npm install
npx playwright install
npx playwright test
