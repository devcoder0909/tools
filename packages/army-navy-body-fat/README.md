# @zixtool/army-navy-body-fat

Zero-dependency JavaScript/TypeScript body composition library implementing:

1. **2023+ U.S. Army Directive 2023-11 (AR 600-9)** one-site abdominal tape equation + age-bracket compliance thresholds.
2. **Hodgdon & Beckett U.S. Navy 495** multi-site body density equation (automatically scaled cleanly for both `imperial` inches/lbs and `metric` cm/kg).
3. **Deurenberg BMI** approximation alongside fat mass and lean body mass breakdown.

> **[Try the Live Interactive Calculator → ZixTool Body Fat Percentage Calculator](https://zixtool.online/body-fat-percentage-calculator/)**

## Installation

```bash
npm install @zixtool/army-navy-body-fat
```

## Quick Start

```js
import { calculateBodyFat } from '@zixtool/army-navy-body-fat';

const result = calculateBodyFat({
  gender: 'male',
  unit: 'imperial',
  age: 25,
  height: 70,
  weight: 170,
  neck: 15,
  waist: 34,
});

console.log(result.navyPercent.toFixed(1)); // 17.4%
console.log(result.armyRoundedPercent);      // 20% (Passes <= 22% limit)
```

## Official Formulas Used

- **Army Directive 2023-11 (Male):** `-26.97 - (0.12 * weightLbs) + (1.99 * abdomenIn)`
- **Army Directive 2023-11 (Female):** `-9.15 - (0.015 * weightLbs) + (1.27 * abdomenIn)`
- **U.S. Navy (Metric 495 Density):** Siri body density transform calibrated in centimeters with zero unit-drift error.

## Related Open Web Tools

- [Body Fat Percentage Calculator (Live UI)](https://zixtool.online/body-fat-percentage-calculator/)
- [BMI Calculator](https://zixtool.online/bmi-calculator/)
- [Percentage Calculator](https://zixtool.online/percentage-calculator/)

## License

MIT
