const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const categorySchema = new mongoose.Schema(
  {
    commerce: { type: mongoose.Schema.Types.ObjectId, ref: 'Commerce', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);
categorySchema.plugin(toJSON);

module.exports = mongoose.model('Category', categorySchema);
