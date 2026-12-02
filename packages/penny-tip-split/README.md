# @zixtool/tip-splitter

Zero-dependency JavaScript/TypeScript integer-cent gratuity solver and bill splitter that prevents floating-point rounding drift and allocates leftover cents cleanly across diners.

> **[Try the Live Interactive Calculator → ZixTool Tip Calculator](https://zixtool.online/tip-calculator/)**

## Features

- Exact integer-cent arithmetic (`Math.round((n + Number.EPSILON) * 100)`)
- Remainder-cent distribution across `N` guests so split shares always sum exactly to the check total
- Pre-tax vs. post-tax tipping base control
- Reverse tip solver (`reverseTipPercent`) for verifying receipt totals

## Quick Start

```js
import { splitTip, reverseTipPercent } from '@zixtool/tip-splitter';

const bill = splitTip({ subtotal: 25, tipPercent: 20, guests: 7 });
// bill.perPersonSharesCents => [428, 428, 428, 429, 429, 429, 429] (sum = $30.00 exact)

const check = reverseTipPercent(60, 72);
// { tipAmount: 12, tipPercent: 20 }
```

## Related Free Web Utilities

- [Tip Calculator & Bill Splitter](https://zixtool.online/tip-calculator/)
- [Sales Tax Calculator (US / Canada / EU)](https://zixtool.online/sales-tax-calculator/)
- [Discount & Stacked Coupon Calculator](https://zixtool.online/discount-calculator/)

## License

MIT
