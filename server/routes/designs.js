import express from 'express';
import Design from '../models/Design.js';
import CatalogItem from '../models/CatalogItem.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const buildSmartFallbackDesign = (catalog, { fileName = '', hint = '', aspectRatio = 1.25 }) => {
  const text = `${fileName} ${hint}`.toLowerCase();
  const byName = Object.fromEntries(catalog.map((c) => [c.name.toLowerCase(), c]));
  const pick = (name, x, z, rotation = 0, color = null) => {
    const c = byName[name.toLowerCase()] || catalog[0];
    if (!c) return null;
    return {
      instanceId: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: c._id ? c._id.toString() : c.type,
      name: c.name,
      type: c.type,
      price: c.price,
      x,
      z,
      rotation,
      color: color || c.defaultColor,
      dimensions: { ...c.dimensions },
    };
  };

  let room = {
    width: aspectRatio >= 1 ? 5.5 : 4.5,
    length: aspectRatio >= 1 ? 4.2 : 5.2,
    wallHeight: 2.8,
    wallColor: '#f5f5f4',
    wallFinish: 'matte',
    floorType: 'wood',
    floorColor: '#d6b892',
  };
  let title = 'Imported Living Room';
  let rawItems = [];

  if (text.includes('bed') || text.includes('master') || text.includes('sleep')) {
    title = 'Imported Bedroom';
    room = { ...room, width: 4.5, length: 4.0, floorColor: '#d6b892' };
    rawItems = [
      pick('Queen Bed', 0, -0.85, 0),
      pick('Nightstand', -1.2, -1.65, 0),
      pick('Nightstand', 1.2, -1.65, 0),
      pick('Area Rug', 0, 0.35, 0),
      pick('Wardrobe', -1.85, 0.9, 90),
      pick('Floor Lamp', 1.8, -1.55, 0),
      pick('Potted Plant', 1.8, 1.4, 0),
    ];
  } else if (text.includes('office') || text.includes('study') || text.includes('desk') || text.includes('work')) {
    title = 'Imported Home Studio';
    room = { ...room, width: 4.2, length: 3.8, floorType: 'concrete', floorColor: '#cbd5e1' };
    rawItems = [
      pick('Work Desk', 0, -1.3, 0),
      pick('Office Chair', 0, -0.5, 180),
      pick('Bookshelf', -1.5, -1.45, 0),
      pick('Floor Lamp', 1.55, -1.4, 0),
      pick('Area Rug', 0, 0.45, 0),
      pick('Armchair', 1.25, 0.95, 225),
      pick('Potted Plant', -1.6, 1.3, 0),
    ];
  } else {
    rawItems = [
      pick('Area Rug', 0, 0.2, 0),
      pick('Modern Sofa', 0, 1.1, 180),
      pick('Coffee Table', 0, 0.15, 0),
      pick('Armchair', -1.75, 0.2, 90),
      pick('TV Unit', 0, -1.75, 0),
      pick('Floor Lamp', 1.75, 1.35, 0),
      pick('Potted Plant', -2.1, -1.6, 0),
    ];
  }

  return {
    title,
    room,
    items: rawItems.filter(Boolean),
  };
};

// POST /api/designs/generate-from-image - Analyze uploaded room photo or blueprint
router.post('/generate-from-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/png', fileName = '', hint = '', aspectRatio = 1.25 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ message: 'Image data is required' });
    }

    const catalog = await CatalogItem.find();
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && catalog.length > 0) {
      try {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const catalogNames = catalog.map((c) => `${c.name} (${c.dimensions.w}x${c.dimensions.d}m)`).join(', ');

        const prompt = `Analyze this room photo or architectural floor plan. Return ONLY valid JSON (no markdown fences) with this exact structure:
{
  "title": "Short Room Name",
  "room": { "width": number (3-9), "length": number (3-9), "wallColor": "#hex", "floorType": "wood|tile|concrete|carpet", "floorColor": "#hex" },
  "items": [
    { "catalogName": "one of: ${catalogNames}", "x": number (centered at 0, within -width/2..width/2), "z": number (centered at 0, within -length/2..length/2), "rotation": number (0, 90, 180, or 270), "color": "#hex" }
  ]
}`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inline_data: { mime_type: mimeType, data: cleanBase64 } },
                  ],
                },
              ],
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const w = clamp(Number(parsed.room?.width) || 5, 3, 10);
            const l = clamp(Number(parsed.room?.length) || 4, 3, 10);
            const byName = Object.fromEntries(catalog.map((c) => [c.name.toLowerCase(), c]));

            const mappedItems = (parsed.items || [])
              .map((it) => {
                const match =
                  byName[(it.catalogName || '').toLowerCase()] ||
                  catalog.find((c) => (it.catalogName || '').toLowerCase().includes(c.name.toLowerCase()));
                if (!match) return null;
                return {
                  instanceId: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                  catalogId: match._id.toString(),
                  name: match.name,
                  type: match.type,
                  price: match.price,
                  x: clamp(Number(it.x) || 0, -w / 2 + 0.5, w / 2 - 0.5),
                  z: clamp(Number(it.z) || 0, -l / 2 + 0.5, l / 2 - 0.5),
                  rotation: Number(it.rotation) || 0,
                  color: it.color || match.defaultColor,
                  dimensions: { ...match.dimensions },
                };
              })
              .filter(Boolean);

            return res.json({
              source: 'gemini',
              design: {
                title: parsed.title || 'AI Generated Room',
                room: {
                  width: w,
                  length: l,
                  wallHeight: 2.8,
                  wallColor: parsed.room?.wallColor || '#f5f5f4',
                  floorType: ['wood', 'tile', 'concrete', 'carpet'].includes(parsed.room?.floorType)
                    ? parsed.room.floorType
                    : 'wood',
                  floorColor: parsed.room?.floorColor || '#d6b892',
                },
                items: mappedItems,
              },
            });
          }
        }
      } catch {
        // Fall through to smart fallback parser
      }
    }

    const fallbackDesign = buildSmartFallbackDesign(catalog, { fileName, hint, aspectRatio });
    return res.json({
      source: 'smart-fallback',
      design: fallbackDesign,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to analyze image' });
  }
});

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
