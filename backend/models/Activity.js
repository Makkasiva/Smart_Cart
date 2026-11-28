const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    activityType: {
      type: String,
      enum: ['view', 'like', 'purchase'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ userId: 1, activityType: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
