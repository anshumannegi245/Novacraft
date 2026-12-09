import express from 'express';
import Design from '../models/Design.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/designs/public/:id - Read-only shareable link
router.get('/public/:id', async (req, res) => {
  try {
    const design = await Design.findOne({
      _id: req.params.id,
      $or: [{ isPublic: true }, { isTemplate: true }],
    }).populate('ownerId', 'name');

    if (!design) {
      return res.status(404).json({ message: 'Shared design not found or is private' });
    }

    res.json(design);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load shared design' });
  }
});

// GET /api/designs - User's saved designs
router.get('/', protect, async (req, res) => {
  try {
    const designs = await Design.find({
      ownerId: req.user._id,
      isTemplate: false,
    }).sort({ updatedAt: -1 });
    res.json(designs);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch designs' });
  }
});

// POST /api/designs - Create a new saved design
router.post('/', protect, async (req, res) => {
  try {
    const { title, room, rooms, items, isPublic } = req.body;
    const totalCost = Array.isArray(items)
      ? items.reduce((sum, item) => sum + (Number(item.price) || 0), 0)
      : 0;

    const design = await Design.create({
      ownerId: req.user._id,
      title: title || 'Untitled Room',
      isTemplate: false,
      isPublic: Boolean(isPublic),
      room,
      rooms: Array.isArray(rooms) ? rooms : [],
      items: items || [],
      totalCost,
    });

    res.status(201).json(design);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to save design' });
  }
});

// PUT /api/designs/:id - Update an existing saved design
router.put('/:id', protect, async (req, res) => {
  try {
    const design = await Design.findOne({
      _id: req.params.id,
      ownerId: req.user._id,
      isTemplate: false,
    });

    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    const { title, room, rooms, items, isPublic } = req.body;
    if (title !== undefined) design.title = title;
    if (room !== undefined) design.room = room;
    if (rooms !== undefined) design.rooms = rooms;
    if (items !== undefined) {
      design.items = items;
      design.totalCost = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    }
    if (isPublic !== undefined) design.isPublic = Boolean(isPublic);

    await design.save();
    res.json(design);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update design' });
  }
});

// DELETE /api/designs/:id - Delete a saved design
router.delete('/:id', protect, async (req, res) => {
  try {
    const design = await Design.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.user._id,
      isTemplate: false,
    });

    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    res.json({ message: 'Design deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete design' });
  }
});

export default router;
