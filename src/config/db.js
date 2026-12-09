const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
  await mongoose.connect(env.mongoUri);
  console.log(`[db] Connected to MongoDB (${env.nodeEnv}): ${mongoose.connection.name}`);
};

module.exports = connectDB;
