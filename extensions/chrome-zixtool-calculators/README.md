# ZixTool Offline Calculators (Manifest V3)

Zero-permission Chrome, Edge, Brave, and Firefox browser extension providing instant offline calculators:

- **Tip & Split Calculator:** Pre-tax/post-tax gratuity, sales tax toggle, and penny-fair guest allocation.
- **Percentage Calculator:** `A% of B`, `A is what % of B`, `% Increase/Decrease`, and Reverse Percentage before increase.
- **Discount Calculator:** Stacked coupon math (`30% + 20% = 44%`) with sales tax.
- **Body Fat Percentage Calculator:** Dual **2023+ U.S. Army Directive 2023-11 (AR 600-9)** one-site abdomen test and **U.S. Navy** (`495/density - 450`) method in Imperial (`in`/`lbs`) or Metric (`cm`/`kg`).

## Local Load & Testing

1. Run unit tests: `node --test test/extension.test.js`
2. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `extensions/chrome-zixtool-calculators/`.

## Privacy & Permissions

`"permissions": []` — all math runs in local popup JavaScript with zero network requests, telemetry, or external scripts.

Full web editions and reference tables live on [ZixTool Calculators](https://zixtool.online/calculators/).
