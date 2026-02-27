# Sal Calculator Engine

Actuarial calculator engine for insurance premiums and ACC levies (NZ market, 2025/2026).

## Quick Start

```bash
# 1. Copy this entire "calculators" folder into your backend project
cp -r calculators/ your-project/src/calculators/

# 2. Install dependencies (only express is needed)
npm install express

# 3. Run tests to verify everything works
node calculators/test.js
# Expected: 591 passed, 0 failed

# 4. Mount the API routes in your Express app (see Integration below)
```

## File Structure

```
calculators/
├── package.json                        # Module metadata
├── README.md                           # This file
├── FORMULAS.md                         # All formulas documented with variables
├── test.js                             # 591 tests — run to verify
├── index.js                            # Central export — all 17 products
├── api-routes.js                       # Express routes — drop into your backend
├── shared.js                           # Constants, age interpolation, core formulas
├── data/
│   └── acc-cu-rates.json               # All 537 ACC CU codes with rates (2025/2026)
│
│── acc-coverplus.js                    # ACC CoverPlus (Standard)
│── acc-coverplus-extra.js              # ACC CoverPlus Extra (Standard + LLWC)
│── life-insurance.js                   # Life Insurance
│── trauma-insurance.js                 # Trauma Insurance
│── tpd-insurance.js                    # Total & Permanent Disability
│── cancer-insurance.js                 # Cancer Insurance
│── key-person-insurance.js             # Key Person Insurance
│── shareholder-protection.js           # Shareholder Protection
│── income-protection-agreed.js         # Income Protection (Agreed Value)
│── income-protection-indemnity.js      # Income Protection (Indemnity)
│── mortgage-protection.js              # Mortgage Protection
│── business-continuity.js              # Business Continuity Insurance
│── health-insurance.js                 # Health Insurance
│── specified-accidental-injury.js      # Specified Accidental Injury Cover
│── family-trust.js                     # Family Trust
│── will.js                             # Will (Simple & Complex)
└── epa.js                              # Enduring Power of Attorney
```

## Integration with Express Backend

### Step 1: Mount the API routes

In your main Express app file (e.g. `server.js` or `app.js`):

```js
const express = require('express');
const app = express();

app.use(express.json());

// Mount calculator routes
const calculatorRoutes = require('./calculators/api-routes');
app.use('/api/calculators', calculatorRoutes);

app.listen(3000);
```

### Step 2: Use the API endpoints

#### Calculate any product

```
POST /api/calculators/calculate
Content-Type: application/json

{
  "product": "life-insurance",
  "inputs": {
    "sumInsured": 500000,
    "age": 35,
    "gender": "male",
    "smoker": "non-smoker",
    "health": "standard"
  }
}
```

Response:
```json
{
  "success": true,
  "result": {
    "product": "Life Insurance",
    "sumInsured": 500000,
    "factors": { "age": 35, "ageFactor": 1.4, "gender": "male", ... },
    "monthly": 64.81,
    "annual": 777.72
  }
}
```

#### ACC side-by-side comparison (CoverPlus vs CPX Standard vs CPX LLWC)

```
POST /api/calculators/acc-compare
Content-Type: application/json

{
  "cuCode": "02130",
  "earnings": 49365,
  "agreedCover": 100000,
  "employmentStatus": "full-time"
}
```

#### Search CU codes

```
GET /api/calculators/acc-cu-codes?search=accounting
```

#### List all available products

```
GET /api/calculators/products
```

### Step 3: Or use directly in code (no API)

```js
const calculators = require('./calculators');

// Direct access
const result = calculators.lifeInsurance.calculate({
  sumInsured: 500000,
  age: 35,
  gender: 'male',
  smoker: 'non-smoker',
});
console.log(result.monthly); // 64.81

// Or via unified function
const result2 = calculators.calculate('acc-coverplus', {
  cuCode: '01300',
  earnings: 80000,
  employmentStatus: 'full-time',
});
```

## All 17 Products — Input Reference

### ACC CoverPlus (Standard)
```js
{ cuCode: '01300', earnings: 80000, employmentStatus: 'full-time' | 'part-time' }
```

### ACC CoverPlus Extra
```js
{ cuCode: '01300', agreedCover: 100000, policyType: 'standard' | 'llwc' }
```

### ACC Compare All (returns all 3 side by side)
```js
calculators.accCoverPlusExtra.compareAll({
  cuCode: '01300', earnings: 80000, agreedCover: 100000, employmentStatus: 'full-time'
})
```

### Life Insurance
```js
{ sumInsured: 500000, age: 35, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', health: 'standard'|'loaded', discount: 0.10 }
```

### Trauma Insurance
```js
{ sumInsured: 100000, age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', health: 'standard'|'loaded' }
```

### TPD Insurance
```js
{ sumInsured: 300000, age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', occClass: 1-5, definition: 'any-occupation'|'own-occupation', health: 'standard'|'loaded' }
```

### Cancer Insurance
```js
{ sumInsured: 100000, age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', health: 'standard'|'loaded' }
```

### Key Person Insurance
```js
{ valuationMethod: 'profit'|'revenue'|'salary', financialMetric: 200000, coverType: 'life'|'trauma'|'tpd', age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', occClass: 1-5, health: 'standard'|'loaded' }
```

### Shareholder Protection
```js
{ industry: 'accounting'|'it'|'trades'|'professional', financialMetric: 500000, equityShare: 0.50, coverType: 'life'|'tpd', age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', occClass: 1-5, health: 'standard'|'loaded' }
```

### Income Protection (Agreed Value)
```js
{ annualSalary: 100000, age: 35, smoker: 'smoker'|'non-smoker', occClass: 1-5, waitingPeriodDays: 14|30|60|90|365, benefitPeriodYears: 2|5|65|70, health: 'standard'|'loaded' }
```

### Income Protection (Indemnity)
```js
// Same inputs as Agreed Value
{ annualSalary: 100000, age: 35, smoker: 'smoker'|'non-smoker', occClass: 1-5, waitingPeriodDays: 30, benefitPeriodYears: 65, health: 'standard'|'loaded' }
```

### Mortgage Protection
```js
{ monthlyMortgage: 3000, age: 35, smoker: 'smoker'|'non-smoker', occClass: 1-5, waitingPeriodDays: 30, benefitPeriodYears: 65, health: 'standard'|'loaded' }
```

### Business Continuity
```js
{ annualFixedExpenses: 120000, indemnityPeriodMonths: 12|18|24, age: 40, smoker: 'smoker'|'non-smoker', occClass: 1-5, waitingPeriodDays: 90, health: 'standard'|'loaded' }
```

### Health Insurance
```js
{ age: 40, gender: 'male'|'female', smoker: 'smoker'|'non-smoker', excess: 0|500|1000, health: 'standard'|'loaded', addons: ['dental-optical', 'non-pharmac'] }
```

### Specified Accidental Injury
```js
{ monthlyBenefit: 2000 }
```

### Family Trust
```js
{ isNewTrust: true|false, grossIncome: 50000, netTaxableIncome: 30000, incomeType: 'standard'|'rental', capitalManaged: 0, useCorporateTrustee: false, lifeInsuranceInTrust: false }
```

### Will
```js
{ complexity: 'simple'|'complex', model: 'standard'|'subscription' }
```

### Enduring Power of Attorney
```js
{ epaType: 'health'|'property'|'both', corporateTrusteeAppointed: false, incomeType: 'standard'|'rental', managedIncome: 0 }
```

## ACC Data Source

- Work levy rates extracted from the official [ACC Levy Guidebook 2025-2026](https://www.acc.co.nz/assets/business/Levy-Guidebook-2025-2026.pdf)
- All 537 Classification Unit codes for the 2025/2026 levy year
- CU 02130 verified to the cent against the [ACC Levy Calculator](https://www.levycalculators.acc.co.nz/cpx.jsp)
- Earner's levy rates derived from ACC calculator output (flat rates: CP=$1.45/100, CPX=$1.81748/100)

## Updating for Future Levy Years

When ACC publishes new rates (annually in April):

1. Download the new Levy Guidebook PDF from acc.co.nz
2. Update the rates in `data/acc-cu-rates.json`
3. Update the thresholds in `acc-coverplus.js` and `acc-coverplus-extra.js`:
   - `MIN_EARNINGS_FULLTIME`
   - `MAX_EARNINGS`
   - `CPX_MIN_COVER`
   - `CPX_MAX_COVER`
4. Verify earner's levy rates haven't changed (check against ACC calculator)
5. Run `node test.js` and update expected values
