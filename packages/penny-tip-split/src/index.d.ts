export interface SplitTipOptions {
  subtotal: number;
  tipPercent?: number;
  guests?: number;
  taxPercent?: number;
  tipOnPreTax?: boolean;
  rounding?: 'none' | 'round-total' | 'round-person';
}

export interface SplitTipResult {
  bill: string;
  tax: string;
  tip: string;
  total: string;
  perPersonSharesCents: number[];
  effectiveTipPercent: number;
}

export function splitTip(options: SplitTipOptions): SplitTipResult;

export function reverseTipPercent(
  subtotal: number,
  totalPaid: number
): { tipAmount: number; tipPercent: number };
