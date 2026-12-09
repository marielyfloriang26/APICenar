const mongoose = require('mongoose');
const toJSON = require('./toJSON');
const { ROLES } = require('./Role');

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    userName: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    profileImage: { type: String },
    role: { type: String, enum: ROLES, required: true, index: true },
    isActive: { type: Boolean, default: false },
    isDefaultAdmin: { type: Boolean, default: false },
    // Only meaningful for Delivery users: false while they have an order InProgress
    isAvailable: { type: Boolean, default: true },
    activationToken: { type: String, select: false },
    activationTokenExpires: { type: Date, select: false },
    resetToken: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);
userSchema.plugin(toJSON);

module.exports = mongoose.model('User', userSchema);
