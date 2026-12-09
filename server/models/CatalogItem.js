import mongoose from 'mongoose';

const catalogItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['Living', 'Bedroom', 'Workspace', 'Decor', 'Lighting'],
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    defaultColor: {
      type: String,
      required: true,
      default: '#64748b',
    },
    dimensions: {
      w: { type: Number, required: true, min: 0.01 },
      d: { type: Number, required: true, min: 0.01 },
      h: { type: Number, required: true, min: 0.01 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('CatalogItem', catalogItemSchema);
