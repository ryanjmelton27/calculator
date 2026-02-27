# Sal Calculator Engine — Formula Reference

All formulas, variables, and data tables used by the calculator engine.

---

## Level vs Stepped Premiums

### Stepped Premium
The premium re-prices every policy year based on the client's **current age**.
- Cheaper at younger ages; increases significantly each year as age rises.
- Default for all products unless `premiumType: 'level'` is specified.

### Level Premium
The premium is **fixed at entry** and does not increase with age (until the policy expiry age).
The insurer calculates a single blended rate that covers expected claims across the full policy term.

**How the level rate is derived — PV annuity equivalence:**
```
steppedRisk(a) = (S/1000) × R_base × F_age(a) × F_smk × F_gen × F_occ × L_med × (1 - D_disc)
                 — annual risk premium at age a (no fee, no freq loading)

LevelAnnualRisk = Σ(t=0..T-1) [ steppedRisk(entryAge + t) × v^t ]
                / Σ(t=0..T-1) [ v^t ]
                where v = 1 / (1 + r),  r = 0.05 (5% p.a. discount rate)
                and   T = expiryAge − entryAge

P_monthly (level) = LevelAnnualRisk × (1 + L_freq) / 12 + Fee_policy
```

| Product             | Default level expiry age | Notes                              |
|---------------------|--------------------------|-------------------------------------|
| Life Insurance      | 80                       | Some insurers use 85                |
| Trauma Insurance    | 65                       | Some insurers offer 70              |
| TPD Insurance       | 65                       |                                     |
| Cancer Insurance    | 65                       |                                     |
| Key Person (Life)   | 80                       |                                     |
| Key Person (Trauma/TPD) | 65                   |                                     |
| Shareholder (Life)  | 80                       |                                     |
| Shareholder (TPD)   | 65                       |                                     |

**Override:** Pass `expiryAge` to any calculator to use a non-default expiry.

**Not levelled:** Income Protection, Mortgage Protection, Business Continuity, Health Insurance,
ACC CoverPlus/Extra, Specified Accidental Injury — these use community or stepped-only structures.

---

## Shared Constants

| Constant | Value | Description |
|---|---|---|
| `POLICY_FEE_MONTHLY` | $11.02 | Monthly admin fee ($132.26/yr / 12) |
| `DISCOUNT_STANDARD` | 0.10 | 10% bundling/multi-policy discount |
| `FREQ_LOADING_MONTHLY` | 0.08 | 8% loading for monthly vs annual payment |
| `GST_RATE` | 0.15 | 15% NZ GST |

## Age Factor Tables

Age factors use **log-linear interpolation** between data points (not just the 4 points at 30/40/50/60). This gives smooth curves for any age.

### Mortality Curve (Life, TPD, Key Person, Shareholder, IP, Mortgage, Business Continuity)

| Age | Factor |
|---|---|
| 20 | 0.60 |
| 25 | 0.80 |
| 30 | 1.00 |
| 35 | 1.40 |
| 40 | 2.05 |
| 45 | 3.40 |
| 50 | 5.60 |
| 55 | 9.80 |
| 60 | 16.20 |
| 65 | 25.00 |

### Trauma/Cancer Curve (steeper progression)

| Age | Factor |
|---|---|
| 20 | 0.55 |
| 25 | 0.75 |
| 30 | 1.00 |
| 35 | 1.55 |
| 40 | 2.40 |
| 45 | 4.20 |
| 50 | 6.85 |
| 55 | 12.50 |
| 60 | 20.00 |
| 65 | 30.00 |

## Occupation Classes

| Class | Description | IP/Mortgage/BC Factor | TPD Factor |
|---|---|---|---|
| 1 | Professional/Executive | 1.00 | 1.00 |
| 2 | Clerical/Admin | 1.225 | 1.25 |
| 3 | Light Trades/Electrician | 1.55 | 1.55 |
| 4 | Heavy Manual/Builder | 2.05 | 2.05 |
| 5 | Hazardous/Roofer | 3.00 | 3.00 |

---

## 1. ACC CoverPlus (Standard)

**Formula:**
```
Y_capped = clamp(earnings, MIN_FULLTIME, MAX)     // full-time: min $49,365, max $152,790
                                                    // part-time: no minimum
Nominated_Cover = Y_capped × 0.80

Work_Levy     = (Y_capped / 100) × R_work_cp[CU]         // CU-specific work levy rate
Earners_Levy  = (Y_capped / 100) × 1.45                   // flat earner's levy
Net_Work_Levy = Work_Levy + Earners_Levy                   // combined (shown on invoice)
Working_Safer = (Y_capped / 100) × 0.08                   // flat

Total_excl_GST = Net_Work_Levy + Working_Safer
Total_incl_GST = Total_excl_GST × 1.15
P_monthly      = Total_incl_GST / 12
```

**Data source:** 537 CU codes with work levy rates from ACC Levy Guidebook 2025-2026.

**Thresholds (2025/2026):**
- Min liable earnings (full-time): $49,365
- Max liable earnings: $152,790
- CoverPlus cover = 80% of liable earnings

---

## 2. ACC CoverPlus Extra

**Formula:**
```
C_capped = clamp(agreed_cover, $39,492, $122,232)

Work_Levy     = (C_capped / 100) × R_work_cpx[CU]        // CU-specific, differs from CoverPlus
Earners_Levy  = (C_capped / 100) × 1.81748                // flat CPX earner's rate
Net_Work_Levy = Work_Levy + Earners_Levy
Working_Safer = (C_capped / 100) × 0.08

Total_excl_GST = Net_Work_Levy + Working_Safer
Total_incl_GST = Total_excl_GST × 1.15
P_monthly      = Total_incl_GST / 12
```

**Two policy options with different work levy rates per CU:**
- **Standard:** Higher rate, guarantees agreed weekly compensation with no reduction
- **LLWC:** Lower rate, reduced compensation if business continues generating income

**Thresholds (2025/2026):**
- Min cover: $39,492
- Max cover: $122,232

**Key differences from original formula:**
1. Earner's levy is $1.45 (CP) or $1.81748 (CPX), NOT $1.67
2. Work levy rate varies per CU code (537 unique rates), NOT 4 generic classes
3. Standard and LLWC have different work levy rates per CU

---

## 3. Life Insurance

**Formula:**
```
S = sumInsured / 1000

P_monthly = (1/12) × (S × 0.825 × F_age × F_smk × F_gen × 1.00 × L_med)
            × (1 - 0.10) × (1 + 0.08) + $11.02
```

| Variable | Values |
|---|---|
| R_base | 0.825 per 1,000 |
| F_smk | Non-smoker: 1.00, Smoker: 2.00 |
| F_gen | Male: 1.15, Female: 1.00 |
| F_occ | 1.00 (flat, all occupations) |
| L_med | Standard: 1.00, Loaded: 1.25 |

---

## 4. Trauma Insurance

**Formula:**
```
S = sumInsured / 1000

P_monthly = (1/12) × (S × 2.15 × F_age × F_smk × F_gen × 1.00 × L_med)
            × (1 - 0.10) × (1 + 0.08) + $11.02
```

| Variable | Values |
|---|---|
| R_base | 2.15 per 1,000 (higher claim incidence than Life) |
| F_age | Uses trauma curve (steeper than mortality) |
| F_smk | Non-smoker: 1.00, Smoker: 1.75 |
| F_gen | Male: 1.00, Female: 1.10 (breast/cervical cancer) |
| F_occ | 1.00 (biological diagnosis, not occupational) |
| L_med | Standard: 1.00, Loaded: 1.25 |

---

## 5. TPD Insurance

**Formula:**
```
S = sumInsured / 1000

P_monthly = (1/12) × (S × R_base × F_age × F_smk × F_gen × F_occ × L_med)
            × (1 - 0.10) × (1 + 0.08) + $11.02
```

| Variable | Values |
|---|---|
| R_base | Any Occupation: 0.65, Own Occupation: 0.80 |
| F_smk | Non-smoker: 1.00, Smoker: 1.55 |
| F_gen | Male: 1.15, Female: 1.00 |
| F_occ | Class 1: 1.00, Class 2: 1.25, Class 3: 1.55, Class 4: 2.05, Class 5: 3.00 |
| L_med | Standard: 1.00, Loaded: 1.25 |

---

## 6. Cancer Insurance

**Formula:**
```
S = sumInsured / 1000

P_monthly = (1/12) × (S × 1.62 × F_age × F_smk × F_gen × 1.00 × L_med)
            × (1 - 0.10) × (1 + 0.08) + $11.02
```

| Variable | Values |
|---|---|
| R_base | 1.62 (75% of Trauma's 2.15) |
| F_age | Uses trauma curve |
| F_smk | Non-smoker: 1.00, Smoker: 1.75 |
| F_gen | Male: 1.00, Female: 1.10 |
| F_occ | 1.00 (biological) |

---

## 7. Key Person Insurance

**Step 1 — Valuation:**
```
S = financial_metric × M_method

M_profit  = 5.0  (× net profit)
M_revenue = 2.0  (× gross revenue)
M_salary  = 10.0 (× annual salary)
```

**Step 2 — Premium:** Uses Life, Trauma, or TPD formula depending on cover type selected.

---

## 8. Shareholder Protection

**Step 1 — Valuation:**
```
Business_Value = financial_metric × M_industry
S = Business_Value × equity_share

M_accounting    = 1.25 × Revenue
M_it            = 1.40 × Revenue
M_trades        = 3.00 × Profit
M_professional  = 4.00 × Profit
```

**Step 2 — Premium:** Uses Life or TPD formula.

---

## 9. Income Protection (Agreed Value)

**Formula:**
```
Monthly_Benefit = salary × 0.75 / 12      // 75% income cap, locked at application
B = Monthly_Benefit / 100

P_monthly = (B × 1.50 × F_wait × F_benefit × 1.15 × F_occ × F_age × F_smk × L_med)
            × (1 - 0.10) + $11.02
```

| Variable | Values |
|---|---|
| R_base | 1.50 per $100 |
| F_type_agreed | 1.15 (15% loading — benefit locked, immune to income drops) |
| F_wait | 14d: 1.475, 30d: 1.00, 60d: 0.80, 90d: 0.575, 1-2yr: 0.275 |
| F_benefit | 2yr: 0.50, 5yr: 0.75, to 65: 1.00, to 70: 1.175 |
| F_occ | Class 1-5 (see table above) |
| F_smk | Non-smoker: 1.00, Smoker: 1.30 |

---

## 10. Income Protection (Indemnity)

Same as Agreed Value except **F_type = 1.00** (no loading). Payout subject to income verification at claim time.

---

## 11. Mortgage Protection

Same formula as IP Agreed Value except:
- **Benefit = monthly mortgage repayment** (no 75% income cap)
- **F_type = 1.15** (hardcoded Agreed Value — benefit locked to mortgage amount)

---

## 12. Business Continuity Insurance

**Step 1 — Valuation:**
```
Monthly_Benefit = (Annual_Fixed_Expenses / 12) × M_indemnity

M_indemnity: 12 months = 1.0, 18 months = 1.5, 24 months = 2.0
```

**Step 2 — Premium:** Same formula as IP with:
- F_benefit locked at 0.50 (2-year benefit period)
- F_type locked at 1.15 (Agreed Value)
- Default wait: 90 days (F_wait = 0.575)

---

## 13. Health Insurance

**Formula:**
```
P_monthly = (B_age_band × F_gen × F_smk × F_excess × L_med) + Fee_addons
```

### Age Band Premiums (monthly, $0 excess)

| Age | Premium |
|---|---|
| 20 | $155.00 |
| 25 | $178.00 |
| 30 | $201.38 |
| 35 | $238.50 |
| 40 | $277.77 |
| 45 | $320.00 |
| 50 | $364.58 |
| 55 | $430.00 |
| 60 | $560.00 |
| 65 | $729.16 |
| 70 | $850.00 |
| 75 | $980.00 |

Linear interpolation between bands.

| Variable | Values |
|---|---|
| F_gen | Male: 1.00, Female: 1.10 |
| F_smk | Non-smoker: 1.00, Smoker: 1.18 |
| F_excess | $0: 1.00, $500: 0.85, $1000: 0.72 |
| L_med | Standard: 1.00, Loaded: 1.25 |
| Dental/Optical addon | +$42.00/month |
| Non-PHARMAC addon | +$5.55/month |

---

## 14. Specified Accidental Injury Cover

**Premium:**
```
P_monthly = (Monthly_Benefit / 100 × 1.20) + $11.02
```

**Payout table:**

| Category | Multiplier | Examples |
|---|---|---|
| A (Minor) | 1× | Jaw, skull, forearm fracture |
| B (Moderate) | 2× | Upper arm, vertebrae, kneecap |
| C (Major) | 3× | Pelvis, hip, femur |
| D (Severe) | 6× | >20% burns, blindness in one eye |
| E (Catastrophic) | 12× | Paralysis, total blindness, loss of 2+ limbs |

---

## 15. Family Trust

**First Year:**
```
Cost = Fee_setup + Fee_admin + Fee_capital + (I_gross × R_commission) + (I_net × R_tax)
```

**Ongoing Monthly:**
```
Cost = (Fee_admin + I_gross × R_commission) / 12
```

| Variable | Value |
|---|---|
| Fee_setup | $2,750 (new trust only) |
| Fee_admin | $2,000/year |
| R_commission | Standard: 5%, Rental: 7.5% |
| R_tax | 39% of net taxable income |
| Capital fee (tiered) | 5% on first $250k, 2% on next $250k, 1% over $500k |

---

## 16. Will

| Type | Setup Fee | Ongoing |
|---|---|---|
| Simple (standard) | $350 | $0 |
| Complex (standard) | $1,850 | $0 |
| Simple (subscription) | $350 | $120/yr ($10/mo) |
| Complex (subscription) | $1,850 | $120/yr ($10/mo) |

Subscription model includes up to $10,000 estate administration coverage.

---

## 17. Enduring Power of Attorney

| Item | Cost |
|---|---|
| Setup (Health + Property) | $650 |
| Ongoing | $0 (until activation) |
| Activation (corporate trustee) | 5% of gross income (7.5% if rental) |
