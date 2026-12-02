export interface BodyFatInput {
  gender?: 'male' | 'female';
  unit?: 'imperial' | 'metric';
  age?: number;
  height: number;
  weight: number;
  neck: number;
  waist: number;
  hip?: number;
}

export interface BodyFatResult {
  navyPercent: number;
  armyOneSitePercent: number;
  armyRoundedPercent: number;
  armyMaxLimit: number;
  armyPasses: boolean;
  bmi: number;
  bmiBodyFatPercent: number;
  fatMass: number;
  leanMass: number;
}

export function calculateBodyFat(input: BodyFatInput): BodyFatResult;
