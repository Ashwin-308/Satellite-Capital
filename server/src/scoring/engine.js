import { policy as defaultPolicy } from './policy.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (n) => Math.round(n);

/**
 * Pure function: same inputs and policy version always give the same result.
 * seasons: number[][] of monthly vegetation index values (NDVI), one array per past season.
 */
export function analyse({ seasons, areaHa, crop, inflow, emi }, policy = defaultPolicy) {
  const c = policy.crops[crop];
  const w = policy.weights;
  const peaks = seasons.map((s) => Math.max(...s));
  const meanPeak = peaks.reduce((a, b) => a + b, 0) / peaks.length;
  const cv = Math.sqrt(peaks.reduce((a, b) => a + (b - meanPeak) ** 2, 0) / peaks.length) / meanPeak;

  const breakdown = {
    cropHealth: clamp((meanPeak - 0.4) / 0.4, 0, 1) * w.cropHealth,
    consistency: clamp(1 - cv * 6, 0, 1) * w.consistency,
    cashFlow: Math.min(1, inflow / 20000) * w.cashFlow,
    obligations: (1 - Math.min(1, (inflow ? emi / inflow : 1) / 0.5)) * w.obligations,
    plotQuality: areaHa >= policy.minAreaHa && areaHa <= policy.maxAreaHa ? w.plotQuality : 2,
  };
  const score = round(Object.values(breakdown).reduce((a, b) => a + b, 0));
  const band = (policy.bands.find(([, min]) => score >= min) || ['E'])[0];

  const yieldTPerHa = (c.yieldTPerHa * meanPeak) / 0.6;
  const netIncome = yieldTPerHa * areaHa * 1000 * c.pricePerKg * (1 - policy.safetyMargin) * (1 - policy.costShare);
  const repaymentCap = Math.max(0, inflow - emi - policy.livingAllowance) * policy.tenureMonths;
  const limit = Math.floor(Math.min(policy.capByBand[band], netIncome * policy.advanceRate, repaymentCap) / 1000) * 1000;

  const reasons = [];
  reasons.push(breakdown.cropHealth >= 28
    ? { sign: '+', text: 'Crops have grown well in past seasons' }
    : { sign: '-', text: 'Crop growth was weak or uneven in past seasons' });
  if (breakdown.consistency < 8) reasons.push({ sign: '-', text: 'Peak crop health varied a lot between seasons' });
  reasons.push(breakdown.cashFlow >= 15
    ? { sign: '+', text: 'Regular income is visible in bank records' }
    : { sign: '-', text: 'Limited income in bank records, so the offer is cautious' });
  reasons.push(breakdown.obligations >= 9
    ? { sign: '+', text: 'Existing loan payments leave room for a new loan' }
    : { sign: '-', text: 'Existing loan payments leave less room for a new loan' });

  const flags = [];
  if (areaHa < policy.minAreaHa) flags.push('Plot is very small for satellite data, so a field visit is needed');
  if (areaHa > policy.maxAreaHa) flags.push('Plot is larger than the product limit, so a field visit is needed');

  const rate = policy.annualRateByBand[band] || 0;
  const interest = (limit * rate) / 100 * (policy.tenureMonths / 12);
  const fee = limit * policy.processingFee;
  const due = new Date(Date.now() + policy.tenureMonths * 30.4 * 864e5).toISOString().slice(0, 10);

  return {
    policyVersion: policy.version,
    score, band, breakdown, limit, reasons, flags, seasons,
    yieldTPerHa: Number(yieldTPerHa.toFixed(2)),
    offer: { amount: limit, ratePercent: rate, tenureMonths: policy.tenureMonths, interest: round(interest), fee: round(fee), total: round(limit + interest + fee), dueDate: due },
  };
}
