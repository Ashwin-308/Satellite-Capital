/**
 * Credit policy as DATA. Lenders change numbers here (or later in the database), not code.
 * All values are demo placeholders. A real lender must set them in a signed-off credit policy.
 */
export const policy = {
  version: '2026-12-demo',
  crops: {
    paddy: { name: 'Paddy', peakMonth: 8, amplitude: 0.55, yieldTPerHa: 3.2, pricePerKg: 21 },
    wheat: { name: 'Wheat', peakMonth: 1, amplitude: 0.5, yieldTPerHa: 3.0, pricePerKg: 24 },
    maize: { name: 'Maize', peakMonth: 8, amplitude: 0.5, yieldTPerHa: 2.8, pricePerKg: 20 },
    cotton: { name: 'Cotton', peakMonth: 9, amplitude: 0.42, yieldTPerHa: 1.6, pricePerKg: 65 },
  },
  weights: { cropHealth: 40, consistency: 15, cashFlow: 25, obligations: 15, plotQuality: 5 },
  bands: [['A', 75], ['B', 62], ['C', 50], ['D', 38]], // otherwise E
  capByBand: { A: 100000, B: 75000, C: 50000, D: 25000, E: 0 },
  annualRateByBand: { A: 14, B: 16, C: 18, D: 21 },
  tenureMonths: 6,
  advanceRate: 0.5,        // share of estimated net crop income that can be lent
  safetyMargin: 0.2,       // haircut on expected price x yield
  costShare: 0.45,         // share of revenue assumed spent on cultivation
  livingAllowance: 6000,   // monthly amount kept aside before repayment capacity
  processingFee: 0.01,
  minAreaHa: 0.2,
  maxAreaHa: 5,
  consentRequired: ['satellite', 'bank_data'],
};
