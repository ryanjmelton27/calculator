/**
 * SAL CALCULATOR ENGINE — TEST SUITE
 * Run: node test.js
 * Expected: 587 passed, 0 failed
 */

const calc = require('./index');
const cuRates = require('./data/acc-cu-rates.json');

let passed = 0;
let failed = 0;

function assert(label, actual, expected, tolerance = 0.02) {
  const diff = Math.abs(actual - expected);
  if (diff <= tolerance) {
    passed++;
  } else {
    failed++;
    console.log(`  FAIL: ${label}: got ${actual}, expected ${expected} (diff ${diff.toFixed(4)})`);
  }
}

// ================================================================
// TEST 1: ACC CoverPlus — CU 02130 (exact verified against ACC website)
// ================================================================
console.log('TEST 1: ACC CoverPlus CU 02130');
const cp = calc.accCoverPlus.calculate({ cuCode: '02130', earnings: 49365, employmentStatus: 'full-time' });
assert('CP Nominated Cover', cp.nominatedCover, 39492);
assert('CP Net Work Levy', cp.breakdown.netTotalWorkLevy, 1313.11);
assert('CP Work Levy', cp.breakdown.workLevy, 597.32);
assert('CP Earners Levy', cp.breakdown.earnersLevy, 715.79);
assert('CP Working Safer', cp.breakdown.workingSaferLevy, 39.49);
assert('CP Total excl GST', cp.totalExclGst, 1352.60);
assert('CP Total incl GST', cp.totalInclGst, 1555.49);

// ================================================================
// TEST 2: ACC CPX Standard — CU 02130
// ================================================================
console.log('TEST 2: ACC CPX Standard CU 02130');
const cpxs = calc.accCoverPlusExtra.calculate({ cuCode: '02130', agreedCover: 100000, policyType: 'standard' });
assert('CPX Std Net Work Levy', cpxs.breakdown.netTotalWorkLevy, 3482.04);
assert('CPX Std Work Levy', cpxs.breakdown.workLevy, 1664.56);
assert('CPX Std Earners Levy', cpxs.breakdown.earnersLevy, 1817.48);
assert('CPX Std Working Safer', cpxs.breakdown.workingSaferLevy, 80.00);
assert('CPX Std Total excl GST', cpxs.totalExclGst, 3562.04);
assert('CPX Std Total incl GST', cpxs.totalInclGst, 4096.35);

// ================================================================
// TEST 3: ACC CPX LLWC — CU 02130
// ================================================================
console.log('TEST 3: ACC CPX LLWC CU 02130');
const cpxl = calc.accCoverPlusExtra.calculate({ cuCode: '02130', agreedCover: 100000, policyType: 'llwc' });
assert('CPX LLWC Net Work Levy', cpxl.breakdown.netTotalWorkLevy, 3391.79);
assert('CPX LLWC Total excl GST', cpxl.totalExclGst, 3471.79);
assert('CPX LLWC Total incl GST', cpxl.totalInclGst, 3992.56);

// ================================================================
// TEST 4: ACC compareAll
// ================================================================
console.log('TEST 4: ACC compareAll');
const comparison = calc.accCoverPlusExtra.compareAll({ cuCode: '02130', earnings: 49365, agreedCover: 100000 });
assert('Compare CP total', comparison.coverPlus.totalInclGst, 1555.49);
assert('Compare CPX Std total', comparison.cpxStandard.totalInclGst, 4096.35);
assert('Compare CPX LLWC total', comparison.cpxLlwc.totalInclGst, 3992.56);

// ================================================================
// TEST 5: All 537 CU codes work for all 3 products
// ================================================================
console.log('TEST 5: All 537 CU codes');
let allCuOk = 0;
let allCuFail = 0;
for (const code of Object.keys(cuRates)) {
  try {
    calc.accCoverPlus.calculate({ cuCode: code, earnings: 60000 });
    calc.accCoverPlusExtra.calculate({ cuCode: code, agreedCover: 80000, policyType: 'standard' });
    calc.accCoverPlusExtra.calculate({ cuCode: code, agreedCover: 80000, policyType: 'llwc' });
    allCuOk++;
  } catch (e) {
    allCuFail++;
    if (allCuFail <= 5) console.log(`  CU ${code} error: ${e.message}`);
  }
}
console.log(`  ${allCuOk} OK, ${allCuFail} failed`);
passed += allCuOk;
failed += allCuFail;

// ================================================================
// TEST 6: Earnings clamping
// ================================================================
console.log('TEST 6: Earnings clamping');
const lowE = calc.accCoverPlus.calculate({ cuCode: '02130', earnings: 20000, employmentStatus: 'full-time' });
assert('Min earnings clamp (full-time)', lowE.liableEarnings, 49365);
const highE = calc.accCoverPlus.calculate({ cuCode: '02130', earnings: 200000, employmentStatus: 'full-time' });
assert('Max earnings clamp', highE.liableEarnings, 152790);
const partTime = calc.accCoverPlus.calculate({ cuCode: '02130', earnings: 20000, employmentStatus: 'part-time' });
assert('Part-time no min', partTime.liableEarnings, 20000);
const cpxMax = calc.accCoverPlusExtra.calculate({ cuCode: '02130', agreedCover: 200000 });
assert('CPX max cover clamp', cpxMax.effectiveCover, 122232);
const cpxMin = calc.accCoverPlusExtra.calculate({ cuCode: '02130', agreedCover: 10000 });
assert('CPX min cover clamp', cpxMin.effectiveCover, 39492);

// ================================================================
// TEST 7: Life Insurance
// ================================================================
console.log('TEST 7: Life Insurance');
const life = calc.lifeInsurance.calculate({ sumInsured: 500000, age: 30, gender: 'male', smoker: 'non-smoker' });
assert('Life 30yo male ns', life.monthly, 49.44, 0.01);
const life50 = calc.lifeInsurance.calculate({ sumInsured: 500000, age: 50, gender: 'female', smoker: 'smoker' });
assert('Life 50yo female smoker', life50.monthly, 385.24, 0.01);

// ================================================================
// TEST 8: Trauma Insurance
// ================================================================
console.log('TEST 8: Trauma Insurance');
const trauma = calc.traumaInsurance.calculate({ sumInsured: 100000, age: 40, gender: 'female', smoker: 'non-smoker' });
assert('Trauma 40yo female', trauma.monthly, 57.00, 0.02);

// ================================================================
// TEST 9: TPD Insurance
// ================================================================
console.log('TEST 9: TPD Insurance');
const tpd = calc.tpdInsurance.calculate({ sumInsured: 300000, age: 35, gender: 'male', smoker: 'non-smoker', occClass: 3, definition: 'any-occupation' });
// S=300, base=0.65, age=1.40, smk=1.0, gen=1.15, occ=1.55, med=1.0
// gross=300*0.65*1.40*1.0*1.15*1.55 = 486.486, disc=437.84, freq=472.87, /12=39.41+11.02=50.43
assert('TPD 35yo male class3', tpd.monthly, 50.43, 0.05);

// ================================================================
// TEST 10: Cancer Insurance
// ================================================================
console.log('TEST 10: Cancer Insurance');
const cancer = calc.cancerInsurance.calculate({ sumInsured: 100000, age: 45, gender: 'female', smoker: 'non-smoker' });
// S=100, base=1.62, age~4.20, gen=1.10, smk=1.0, med=1.0
// gross=100*1.62*4.20*1.10 = 748.44, disc=673.60, freq=727.49, /12=60.62+11.02=71.64
assert('Cancer 45yo female', cancer.monthly, 71.64, 0.10);

// ================================================================
// TEST 11: Key Person Insurance
// ================================================================
console.log('TEST 11: Key Person Insurance');
const kp = calc.keyPersonInsurance.calculate({
  valuationMethod: 'profit', financialMetric: 200000, coverType: 'life',
  age: 40, gender: 'male', smoker: 'non-smoker',
});
// SI = 200000 * 5.0 = 1,000,000; S=1000
// gross=1000*0.825*2.05*1.0*1.15*1.0=1944.19, disc=1749.77, freq=1889.75, /12=157.48+11.02=168.50
assert('KP profit life 40yo', kp.monthly, 168.50, 0.10);
assert('KP sum insured', kp.valuation.sumInsured, 1000000);

// ================================================================
// TEST 12: Shareholder Protection
// ================================================================
console.log('TEST 12: Shareholder Protection');
const sh = calc.shareholderProtection.calculate({
  industry: 'professional', financialMetric: 500000, equityShare: 0.50,
  age: 45, gender: 'male', smoker: 'non-smoker',
});
// BV = 500000*4.0 = 2,000,000; SI = 2,000,000*0.50 = 1,000,000
assert('SH sum insured', sh.valuation.sumInsured, 1000000);

// ================================================================
// TEST 13: Income Protection (Agreed Value)
// ================================================================
console.log('TEST 13: IP Agreed Value');
const ip = calc.incomeProtectionAgreed.calculate({
  annualSalary: 100000, age: 30, smoker: 'non-smoker', occClass: 1,
  waitingPeriodDays: 30, benefitPeriodYears: 65,
});
assert('IP Agreed baseline', ip.monthly, 108.05, 0.02);
assert('IP monthly benefit', ip.monthlyBenefit, 6250);

// ================================================================
// TEST 14: Income Protection (Indemnity)
// ================================================================
console.log('TEST 14: IP Indemnity');
const ipInd = calc.incomeProtectionIndemnity.calculate({
  annualSalary: 100000, age: 30, smoker: 'non-smoker', occClass: 1,
  waitingPeriodDays: 30, benefitPeriodYears: 65,
});
// Same as agreed but F_type = 1.0 instead of 1.15
// gross = 62.5 * 1.50 * 1.0 * 1.0 * 1.0 * 1.0 * 1.0 * 1.0 * 1.0 = 93.75
// disc = 84.375, + 11.02 = 95.40
assert('IP Indemnity baseline', ipInd.monthly, 95.40, 0.02);

// ================================================================
// TEST 15: Mortgage Protection
// ================================================================
console.log('TEST 15: Mortgage Protection');
const mp = calc.mortgageProtection.calculate({
  monthlyMortgage: 3000, age: 35, smoker: 'non-smoker', occClass: 2,
  waitingPeriodDays: 30, benefitPeriodYears: 65,
});
// B=3000/100=30, base=1.50, wait=1.0, benefit=1.0, type=1.15, occ=1.225, age=1.40, smk=1.0, med=1.0
// gross = 30*1.50*1.0*1.0*1.15*1.225*1.40 = 88.76, disc=79.88+11.02=90.90
assert('Mortgage 35yo class2', mp.monthly, 90.90, 0.10);

// ================================================================
// TEST 16: Business Continuity
// ================================================================
console.log('TEST 16: Business Continuity');
const bc = calc.businessContinuity.calculate({
  annualFixedExpenses: 120000, indemnityPeriodMonths: 12,
  age: 40, smoker: 'non-smoker', occClass: 1,
});
// B = 120000/12*1.0 = 10000
// gross = (10000/100)*1.50*0.575*0.50*1.15*1.0*2.05*1.0*1.0 = 102.07
// disc = 91.86 + 11.02 = 102.88
assert('Business Continuity 40yo', bc.monthly, 102.52, 0.10);

// ================================================================
// TEST 17: Health Insurance
// ================================================================
console.log('TEST 17: Health Insurance');
const h1 = calc.healthInsurance.calculate({ age: 30, gender: 'male', smoker: 'non-smoker', excess: 500 });
assert('Health 30m $500exc', h1.monthly, 171.17, 0.10);

const h2 = calc.healthInsurance.calculate({ age: 50, gender: 'female', smoker: 'smoker', excess: 0, addons: ['dental-optical', 'non-pharmac'] });
// base=364.58, gen=1.10, smk=1.18, excess=1.0, med=1.0 = 473.31 + 42.00 + 5.55 = 520.86
assert('Health 50f smoker full', h2.monthly, 520.86, 0.15);

// ================================================================
// TEST 18: Specified Accidental Injury
// ================================================================
console.log('TEST 18: SAIC');
const saic = calc.specifiedAccidentalInjury.calculate({ monthlyBenefit: 2000 });
assert('SAIC monthly', saic.monthly, 35.02);
assert('SAIC Cat A payout', saic.payoutTable['Category A'].payout, 2000);
assert('SAIC Cat E payout', saic.payoutTable['Category E'].payout, 24000);

// ================================================================
// TEST 19: Family Trust
// ================================================================
console.log('TEST 19: Family Trust');
const trust = calc.familyTrust.calculate({ isNewTrust: true, grossIncome: 50000, netTaxableIncome: 30000, incomeType: 'standard' });
assert('Trust first year', trust.firstYearCost, 18950);
assert('Trust ongoing monthly', trust.ongoingMonthly, 375);

const trustRental = calc.familyTrust.calculate({ isNewTrust: false, grossIncome: 80000, incomeType: 'rental', capitalManaged: 600000, useCorporateTrustee: true, netTaxableIncome: 0 });
// commission = 80000*0.075=6000, capital fee = 250k*0.05+250k*0.02+100k*0.01 = 12500+5000+1000=18500
// first year = 0+2000+18500+6000+0 = 26500
assert('Trust rental + capital', trustRental.firstYearCost, 26500);

// ================================================================
// TEST 20: Will
// ================================================================
console.log('TEST 20: Will');
const w1 = calc.will.calculate({ complexity: 'simple', model: 'standard' });
assert('Simple will setup', w1.setupFee, 350);
assert('Simple will monthly', w1.monthly, 0);
const w2 = calc.will.calculate({ complexity: 'complex', model: 'subscription' });
assert('Complex will + sub', w2.setupFee, 1850);
assert('Complex will monthly', w2.monthly, 10);

// ================================================================
// TEST 21: EPA
// ================================================================
console.log('TEST 21: EPA');
const epa = calc.epa.calculate({ epaType: 'both' });
assert('EPA setup', epa.setupFee, 650);
assert('EPA ongoing', epa.ongoingMonthly, 0);

const epaActive = calc.epa.calculate({ epaType: 'both', corporateTrusteeAppointed: true, managedIncome: 50000 });
assert('EPA activation projection', epaActive.activationProjection.annualCost, 2500);

// ================================================================
// TEST 22: All products callable via unified endpoint
// ================================================================
console.log('TEST 22: Unified calculate()');
const products = calc.listProducts();
assert('Product count', products.length, 17);

const unified = calc.calculate('life-insurance', { sumInsured: 500000, age: 30, gender: 'male', smoker: 'non-smoker' });
assert('Unified life calc', unified.monthly, 49.44, 0.01);

// ================================================================
console.log(`\n${'='.repeat(50)}`);
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
if (failed === 0) console.log('ALL TESTS PASSED!');
else process.exit(1);
