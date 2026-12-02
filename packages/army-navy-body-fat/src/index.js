/**
 * Compute body fat metrics using 2023+ U.S. Army Directive 2023-11 (AR 600-9),
 * Hodgdon & Beckett U.S. Navy 495 equation, and Deurenberg BMI approximation.
 * Live interactive version: https://zixtool.online/body-fat-percentage-calculator/
 */
export function calculateBodyFat({
  gender = 'male',
  unit = 'imperial',
  age = 28,
  height,
  weight,
  neck,
  waist,
  hip = 0,
}) {
  const toCm = unit === 'imperial' ? 2.54 : 1;
  const toIn = unit === 'imperial' ? 1 : 1 / 2.54;
  const toLbs = unit === 'imperial' ? 1 : 1 / 0.45359237;
  const toKg = unit === 'imperial' ? 0.45359237 : 1;

  const hCm = Math.max(1, height * toCm);
  const neckCm = Math.max(1, neck * toCm);
  const waistCm = Math.max(1, waist * toCm);
  const hipCm = Math.max(1, hip * toCm);
  const weightLbs = Math.max(1, weight * toLbs);
  const waistIn = Math.max(1, waist * toIn);
  const weightKg = Math.max(1, weight * toKg);
  const hM = hCm / 100;
  const ageVal = Number.isFinite(age) && age > 0 ? age : 28;

  let navy = 0;
  if (gender === 'male') {
    if (waistCm > neckCm) {
      const density = 1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(hCm);
      navy = density > 0 ? 495 / density - 450 : 0;
    }
  } else if (waistCm + hipCm > neckCm) {
    const density = 1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.22100 * Math.log10(hCm);
    navy = density > 0 ? 495 / density - 450 : 0;
  }
  const navyPercent = Math.max(2, Math.min(65, navy));

  const armyRaw =
    gender === 'male'
      ? -26.97 - 0.12 * weightLbs + 1.99 * waistIn
      : -9.15 - 0.015 * weightLbs + 1.27 * waistIn;
  const armyOneSitePercent = Math.max(2, Math.min(65, armyRaw));
  const armyRoundedPercent = Math.round(armyOneSitePercent);

  const armyMaxLimit =
    gender === 'male'
      ? ageVal <= 20 ? 20 : ageVal <= 27 ? 22 : ageVal <= 39 ? 24 : 26
      : ageVal <= 20 ? 30 : ageVal <= 27 ? 32 : ageVal <= 39 ? 34 : 36;

  const bmi = weightKg / (hM * hM);
  const bmiBodyFatPercent = Math.max(
    2,
    Math.min(65, 1.20 * bmi + 0.23 * ageVal - 10.8 * (gender === 'male' ? 1 : 0) - 5.4)
  );

  const fatMass = (weight * navyPercent) / 100;
  const leanMass = Math.max(0, weight - fatMass);

  return {
    navyPercent,
    armyOneSitePercent,
    armyRoundedPercent,
    armyMaxLimit,
    armyPasses: armyRoundedPercent <= armyMaxLimit,
    bmi,
    bmiBodyFatPercent,
    fatMass,
    leanMass,
  };
}
