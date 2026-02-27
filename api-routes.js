/**
 * Express API Routes for Sal Calculator Engine
 *
 * Drop this into your Express backend and mount it:
 *   const calculatorRoutes = require('./calculators/api-routes');
 *   app.use('/api/calculators', calculatorRoutes);
 *
 * Example requests:
 *
 *   POST /api/calculators/calculate
 *   Body: { "product": "life-insurance", "inputs": { "sumInsured": 500000, "age": 35, "gender": "male", "smoker": "non-smoker" } }
 *
 *   POST /api/calculators/acc-compare
 *   Body: { "cuCode": "02130", "earnings": 49365, "agreedCover": 100000 }
 *
 *   GET /api/calculators/products
 *
 *   GET /api/calculators/acc-cu-codes?search=accounting
 */

const express = require('express');
const router = express.Router();
const calculators = require('./index');
const cuRates = require('./data/acc-cu-rates.json');

// ============================================================
// POST /calculate - Universal calculator endpoint
// ============================================================
router.post('/calculate', (req, res) => {
  try {
    const { product, inputs } = req.body;

    if (!product) {
      return res.status(400).json({ error: 'Missing "product" field' });
    }
    if (!inputs || typeof inputs !== 'object') {
      return res.status(400).json({ error: 'Missing "inputs" object' });
    }

    const result = calculators.calculate(product, inputs);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ============================================================
// POST /acc-compare - ACC side-by-side comparison
// ============================================================
router.post('/acc-compare', (req, res) => {
  try {
    const result = calculators.accCoverPlusExtra.compareAll(req.body);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ============================================================
// GET /products - List available products
// ============================================================
router.get('/products', (req, res) => {
  res.json({ products: calculators.listProducts() });
});

// ============================================================
// GET /acc-cu-codes - Search CU codes
// ============================================================
router.get('/acc-cu-codes', (req, res) => {
  const search = (req.query.search || '').toLowerCase().trim();
  const results = [];

  for (const [code, data] of Object.entries(cuRates)) {
    if (!search || code.includes(search) || data.desc.toLowerCase().includes(search)) {
      results.push({
        code,
        description: data.desc,
        hasRates: data.cp !== null,
      });
    }
    if (results.length >= 50) break; // limit results
  }

  res.json({ results, total: results.length });
});

module.exports = router;
