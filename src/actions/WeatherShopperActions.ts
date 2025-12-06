import { Page, Locator, expect, test } from "@playwright/test";

export class WeatherShopperActions {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateToHomePage() {
    await test.step("Navigate to Weather Shopper home page", async () => {
      await this.page.goto("https://weathershopper.pythonanywhere.com/");
      await expect(this.page).toHaveTitle(/Current Temperature/);
      console.log("[STEP] Navigated to home page");
    });
  }

  async getCurrentTemperature(): Promise<number> {
    return await test.step("Get current temperature", async () => {
      const tempText = await this.page.locator("#temperature").innerText();
      const temp = parseInt(tempText.replace(/\D/g, ""));
      console.log("[STEP] Current temperature:", temp);
      return temp;
    });
  }

  async clickBuyMoisturizers() {
    await this._clickButton("Buy moisturizers", "moisturizer");
  }

  async clickBuySunscreens() {
    await this._clickButton("Buy sunscreens", "sunscreen");
  }

  private async _clickButton(btnText: string, expectedUrlPart: string) {
    await test.step(`Click "${btnText}" button`, async () => {
      const button = this.page.getByRole("button", { name: btnText });
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeVisible();
      await Promise.all([this.page.waitForURL(`**/*${expectedUrlPart}*`), button.click()]);
      console.log(`[STEP] Clicked ${btnText} button`);
    });
  }

  async addCheapestProduct(keyword: string) {
    await test.step(`Add cheapest product for keyword "${keyword}"`, async () => {
      const products = this.page.locator(".text-center.col-4");
      const count = await products.count();
      let minPrice = Infinity;
      let targetIndex = -1;

      for (let i = 0; i < count; i++) {
        const product = products.nth(i);
        const name = await product.locator("p").first().innerText();

        if (name.toLowerCase().includes(keyword.toLowerCase())) {
          const priceText = await product.locator("p").nth(1).innerText();
          const price = parseInt(priceText.replace(/\D/g, ""));
          if (price < minPrice) {
            minPrice = price;
            targetIndex = i;
          }
        }
      }

      if (targetIndex === -1) throw new Error(`No product found for keyword: ${keyword}`);

      console.log(`[STEP] Adding cheapest product "${keyword}" (Rs.${minPrice})`);
      await products.nth(targetIndex).locator("button").click();
    });
  }

  async goToCart() {
    await test.step("Go to Cart page", async () => {
      const cartButton = this.page.locator("button[onclick*='goToCart']");
      await cartButton.scrollIntoViewIfNeeded();
      await expect(cartButton).toBeVisible();
      await Promise.all([this.page.waitForURL("**/cart"), cartButton.click()]);
      await expect(this.page.locator("table")).toBeVisible();
      console.log("[STEP] Navigated to Cart");
    });
  }

  async verifyCartContains(keywords: string[]) {
    await test.step("Verify cart contains expected products", async () => {
      const rows = this.page.locator("table tbody tr td:first-child");
      await expect(rows).toHaveCount(keywords.length);

      const texts = await rows.allInnerTexts();
      for (const keyword of keywords) {
        const found = texts.some((t) => t.toLowerCase().includes(keyword.toLowerCase()));
        expect(found, `Cart should contain product with keyword: ${keyword}`).toBe(true);
      }

      console.log("[STEP] Cart contains all expected items");
    });
  }

  async clickPayWithCard() {
    await test.step("Click 'Pay with Card'", async () => {
      const payButton = this.page.locator("button.stripe-button-el");
      await expect(payButton).toBeVisible();
      await payButton.click();
      console.log("[STEP] Clicked 'Pay with Card'");
    });
  }

  async typeSlowly(locator: Locator, text: string, delayMs: number = 50) {
    await locator.click();
    for (const char of text) {
      await locator.type(char, { delay: delayMs });
    }
  }

  async fillPaymentDetails(): Promise<void> {
    await test.step("Fill Stripe payment details", async () => {
      const stripeFrame = this.page.frameLocator("iframe.stripe_checkout_app");

      // Fill Email first
      const email = stripeFrame.locator("#email");
      await email.waitFor({ state: "visible" });
      await this.typeSlowly(email, "test@test.com");

      // Card Number
      const cardNumber = stripeFrame.locator("#card_number");
      await cardNumber.waitFor({ state: "visible" });
      await this.typeSlowly(cardNumber, "4242424242424242");

      // Expiry
      const exp = stripeFrame.locator("#cc-exp");
      await exp.waitFor({ state: "visible" });
      await this.typeSlowly(exp, "12/34");

      // CVC
      const cvc = stripeFrame.locator("#cc-csc");
      await cvc.waitFor({ state: "visible" });
      await this.typeSlowly(cvc, "123");

      // ZIP appears only after previous fields are filled
      const zip = stripeFrame.locator("#billing-zip");
      await zip.waitFor({ state: "visible" });
      await this.typeSlowly(zip, "12345");

      // Submit
      await stripeFrame.locator("#submitButton").click();
      console.log("[STEP] Submitted payment form");
    });
  }

  async verifyPaymentResult(): Promise<void> {
    await test.step("Verify payment result", async () => {
      const success = this.page.locator("h2", { hasText: "PAYMENT SUCCESS" });
      const failed = this.page.locator("h2", { hasText: "PAYMENT FAILED" });

      const result = await Promise.race([
        success.waitFor({ state: "visible", timeout: 10000 }).then(() => "success").catch(() => null),
        failed.waitFor({ state: "visible", timeout: 10000 }).then(() => "failed").catch(() => null),
      ]);

      if (result === "success") {
        await expect(success).toHaveText("PAYMENT SUCCESS");
        console.log("[STEP] Payment SUCCESS");
        return;
      }

      if (result === "failed") {
        console.log("[STEP] Payment FAILED (5% random failure). Retrying...");
        await this.page.goBack();
        await expect(this.page.locator("table tbody tr")).toBeVisible();

        await this.clickPayWithCard();
        await this.fillPaymentDetails();
        return this.verifyPaymentResult();
      }

      throw new Error("No payment result found after waiting 10s!");
    });
  }
}
