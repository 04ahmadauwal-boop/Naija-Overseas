const express = require('express');
const router = express.Router();
const HomeBanner = require('../models/HomeBanner');
const { protect } = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

// GET /api/banner — public, returns the single active banner (or defaults)
router.get('/', async (req, res) => {
  try {
    const banner = await HomeBanner.findOne().sort({ updatedAt: -1 }).lean();
    // Listing a school is free. Banners saved before that change may still
    // carry the old "₦15k one-time listing fee" stat — serve the corrected one.
    if (banner?.stats) {
      banner.stats = banner.stats.map((s) =>
        /listing fee/i.test(s.label || '') ? { ...s, value: 'Free', label: 'To list your school' } : s
      );
    }
    res.json({ banner: banner || {} });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/banner — admin only, upsert the single banner document
router.put('/', protect, isAdmin, async (req, res) => {
  try {
    const { _id, __v, createdAt, updatedAt, ...fields } = req.body;
    const banner = await HomeBanner.findOneAndUpdate(
      {},
      { $set: fields },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    res.json({ banner });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
