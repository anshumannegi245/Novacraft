import mongoose from 'mongoose';

const roomItemSchema = new mongoose.Schema(
  {
    instanceId: { type: String, required: true },
    catalogId: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    price: { type: Number, required: true, default: 0 },
    x: { type: Number, required: true, default: 0 },
    z: { type: Number, required: true, default: 0 },
    rotation: { type: Number, required: true, default: 0 },
    color: { type: String, required: true, default: '#64748b' },
    dimensions: {
      w: { type: Number, required: true },
      d: { type: Number, required: true },
      h: { type: Number, required: true },
    },
  },
  { _id: false }
);

const designSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'Untitled Room',
    },
    isTemplate: {
      type: Boolean,
      default: false,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    room: {
      width: { type: Number, required: true, default: 5 },
      length: { type: Number, required: true, default: 4 },
      wallHeight: { type: Number, required: true, default: 2.8 },
      wallColor: { type: String, required: true, default: '#f5f5f4' },
      floorType: {
        type: String,
        enum: ['wood', 'tile', 'concrete', 'carpet'],
        default: 'wood',
      },
      floorColor: { type: String, required: true, default: '#d6b892' },
    },
    rooms: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, default: 'Room' },
          x: { type: Number, default: 0 },
          z: { type: Number, default: 0 },
          width: { type: Number, default: 5 },
          length: { type: Number, default: 4 },
          wallHeight: { type: Number, default: 2.8 },
          wallColor: { type: String, default: '#f5f5f4' },
          floorType: {
            type: String,
            enum: ['wood', 'tile', 'concrete', 'carpet'],
            default: 'wood',
          },
          floorColor: { type: String, default: '#d6b892' },
        },
      ],
      default: [],
    },
    items: {
      type: [roomItemSchema],
      default: [],
    },
    totalCost: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Design', designSchema);
