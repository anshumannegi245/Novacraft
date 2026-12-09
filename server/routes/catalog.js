import express from 'express';
import CatalogItem from '../models/CatalogItem.js';

const router = express.Router();

// GET /api/catalog
router.get('/', async (req, res) => {
  try {
    const items = await CatalogItem.find().sort({ category: 1, name: 1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch catalog' });
  }
});

export default router;
