import mongoose from 'mongoose';
import dotenv from 'dotenv';
import CatalogItem from './models/CatalogItem.js';
import Design from './models/Design.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/roomcraft';

const catalogItems = [
  {
    name: 'Modern Sofa',
    type: 'sofa',
    category: 'Living',
    price: 35000,
    defaultColor: '#475569',
    dimensions: { w: 2.2, d: 0.95, h: 0.82 },
  },
  {
    name: 'Armchair',
    type: 'armchair',
    category: 'Living',
    price: 14500,
    defaultColor: '#059669',
    dimensions: { w: 0.88, d: 0.88, h: 0.84 },
  },
  {
    name: 'Coffee Table',
    type: 'coffee-table',
    category: 'Living',
    price: 8500,
    defaultColor: '#b48a60',
    dimensions: { w: 1.2, d: 0.65, h: 0.42 },
  },
  {
    name: 'TV Unit',
    type: 'tv-unit',
    category: 'Living',
    price: 18000,
    defaultColor: '#334155',
    dimensions: { w: 1.8, d: 0.45, h: 0.55 },
  },
  {
    name: 'Queen Bed',
    type: 'bed',
    category: 'Bedroom',
    price: 42000,
    defaultColor: '#64748b',
    dimensions: { w: 1.65, d: 2.1, h: 1.05 },
  },
  {
    name: 'Nightstand',
    type: 'nightstand',
    category: 'Bedroom',
    price: 5500,
    defaultColor: '#c29b70',
    dimensions: { w: 0.5, d: 0.45, h: 0.55 },
  },
  {
    name: 'Wardrobe',
    type: 'wardrobe',
    category: 'Bedroom',
    price: 28000,
    defaultColor: '#e2e8f0',
    dimensions: { w: 1.5, d: 0.6, h: 2.1 },
  },
  {
    name: 'Work Desk',
    type: 'desk',
    category: 'Workspace',
    price: 13500,
    defaultColor: '#c8a27a',
    dimensions: { w: 1.5, d: 0.75, h: 0.75 },
  },
  {
    name: 'Office Chair',
    type: 'office-chair',
    category: 'Workspace',
    price: 9500,
    defaultColor: '#1e293b',
    dimensions: { w: 0.65, d: 0.65, h: 1.05 },
  },
  {
    name: 'Bookshelf',
    type: 'bookshelf',
    category: 'Workspace',
    price: 11000,
    defaultColor: '#a87c52',
    dimensions: { w: 1.0, d: 0.36, h: 1.85 },
  },
  {
    name: 'Area Rug',
    type: 'rug',
    category: 'Decor',
    price: 6500,
    defaultColor: '#cbd5e1',
    dimensions: { w: 2.4, d: 1.7, h: 0.02 },
  },
  {
    name: 'Potted Plant',
    type: 'plant',
    category: 'Decor',
    price: 1800,
    defaultColor: '#10b981',
    dimensions: { w: 0.48, d: 0.48, h: 1.15 },
  },
  {
    name: 'Floor Lamp',
    type: 'floor-lamp',
    category: 'Lighting',
    price: 4200,
    defaultColor: '#f59e0b',
    dimensions: { w: 0.42, d: 0.42, h: 1.65 },
  },
];

const buildTemplates = (catalogMap) => {
  const makeItem = (name, instanceId, x, z, rotation = 0, colorOverride = null) => {
    const c = catalogMap[name];
    return {
      instanceId,
      catalogId: c._id.toString(),
      name: c.name,
      type: c.type,
      price: c.price,
      x,
      z,
      rotation,
      color: colorOverride || c.defaultColor,
      dimensions: { ...c.dimensions },
    };
  };

  const templates = [
    {
      title: 'Minimalist Bedroom',
      isTemplate: true,
      isPublic: true,
      room: {
        width: 4.5,
        length: 4,
        wallHeight: 2.8,
        wallColor: '#f5f5f4',
        floorType: 'wood',
        floorColor: '#d6b892',
      },
      items: [
        makeItem('Queen Bed', 'tpl-bed-1', 0, -0.85, 0, '#64748b'),
        makeItem('Nightstand', 'tpl-bed-2', -1.2, -1.65, 0, '#c29b70'),
        makeItem('Nightstand', 'tpl-bed-3', 1.2, -1.65, 0, '#c29b70'),
        makeItem('Area Rug', 'tpl-bed-4', 0, 0.35, 0, '#e2e8f0'),
        makeItem('Wardrobe', 'tpl-bed-5', -1.9, 0.9, 90, '#f1f5f9'),
        makeItem('Floor Lamp', 'tpl-bed-6', 1.85, -1.6, 0, '#fbbf24'),
        makeItem('Potted Plant', 'tpl-bed-7', 1.85, 1.45, 0, '#10b981'),
      ],
    },
    {
      title: 'Modern Living Room',
      isTemplate: true,
      isPublic: true,
      room: {
        width: 5.5,
        length: 4.5,
        wallHeight: 2.9,
        wallColor: '#f8fafc',
        floorType: 'wood',
        floorColor: '#cfa97e',
      },
      items: [
        makeItem('Area Rug', 'tpl-liv-1', 0, 0.2, 0, '#cbd5e1'),
        makeItem('Modern Sofa', 'tpl-liv-2', 0, 1.15, 180, '#475569'),
        makeItem('Coffee Table', 'tpl-liv-3', 0, 0.15, 0, '#b48a60'),
        makeItem('Armchair', 'tpl-liv-4', -1.75, 0.2, 90, '#059669'),
        makeItem('TV Unit', 'tpl-liv-5', 0, -1.95, 0, '#334155'),
        makeItem('Floor Lamp', 'tpl-liv-6', 1.7, 1.4, 0, '#f59e0b'),
        makeItem('Potted Plant', 'tpl-liv-7', -2.2, -1.8, 0, '#10b981'),
        makeItem('Bookshelf', 'tpl-liv-8', 2.2, -1.85, 0, '#a87c52'),
      ],
    },
    {
      title: 'Focused Home Studio',
      isTemplate: true,
      isPublic: true,
      room: {
        width: 4,
        length: 3.5,
        wallHeight: 2.7,
        wallColor: '#f1f5f9',
        floorType: 'concrete',
        floorColor: '#cbd5e1',
      },
      items: [
        makeItem('Work Desk', 'tpl-stu-1', 0, -1.25, 0, '#c8a27a'),
        makeItem('Office Chair', 'tpl-stu-2', 0, -0.45, 180, '#1e293b'),
        makeItem('Bookshelf', 'tpl-stu-3', -1.45, -1.4, 0, '#64748b'),
        makeItem('Armchair', 'tpl-stu-4', 1.25, 0.85, 225, '#059669'),
        makeItem('Floor Lamp', 'tpl-stu-5', 1.55, -1.35, 0, '#f59e0b'),
        makeItem('Area Rug', 'tpl-stu-6', 0, 0.45, 0, '#94a3b8'),
        makeItem('Potted Plant', 'tpl-stu-7', -1.55, 1.25, 0, '#10b981'),
      ],
    },
  ];

  return templates.map((t) => ({
    ...t,
    totalCost: t.items.reduce((sum, item) => sum + item.price, 0),
  }));
};

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await CatalogItem.deleteMany({});
    await Design.deleteMany({ isTemplate: true });

    const insertedCatalog = await CatalogItem.insertMany(catalogItems);
    const catalogMap = {};
    insertedCatalog.forEach((item) => {
      catalogMap[item.name] = item;
    });

    const templates = buildTemplates(catalogMap);
    await Design.insertMany(templates);

    console.log(`Seeded ${insertedCatalog.length} catalog items and ${templates.length} starter templates.`);
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
