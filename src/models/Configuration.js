const mongoose = require('mongoose');
const toJSON = require('./toJSON');

// Extensible key/value collection. Today only ITBIS exists.
const configurationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    value: { type: String, required: true },
    type: { type: String, enum: ['number', 'string', 'boolean'], default: 'string' },
    min: Number,
    max: Number,
    description: String,
  },
  { timestamps: true }
);
configurationSchema.plugin(toJSON);

module.exports = mongoose.model('Configuration', configurationSchema);
