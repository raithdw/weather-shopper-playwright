import { test } from "@playwright/test";
import { WeatherShopperActions } from "../src/actions/WeatherShopperActions";

test.describe("Weather Shopper", () => {
  test("Shop based on temperature", async ({ page }) => {
    const app = new WeatherShopperActions(page);

    await app.navigateToHomePage();
    const temp = await app.getCurrentTemperature();

    if (temp < 19) {
      await app.clickBuyMoisturizers();
      await shopItems(app, ["Aloe", "Almond"]);
    } else if (temp > 34) {
      await app.clickBuySunscreens();
      await shopItems(app, ["SPF-50", "SPF-30"]);
    } else {
      console.log("Moderate temperature → No shopping required.");
    }
  });
});

async function shopItems(app: WeatherShopperActions, keywords: string[]) {
  for (const k of keywords) {
    await app.addCheapestProduct(k);
  }

  await app.goToCart();
  await app.verifyCartContains(keywords);
  await app.clickPayWithCard();
  await app.fillPaymentDetails();
  await app.verifyPaymentResult();
}
