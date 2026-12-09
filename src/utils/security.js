const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const hashPassword = (password) => bcrypt.hash(password, 10);
const comparePassword = (password, hash) => bcrypt.compare(password, hash);
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Returns the raw token (sent by email) and its hash (stored in the database)
const generateToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
};

module.exports = { hashPassword, comparePassword, hashToken, generateToken };
