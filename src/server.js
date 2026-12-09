const env = require('./config/env');
const connectDB = require('./config/db');
const seed = require('./services/seed');
const app = require('./app');

const start = async () => {
  await connectDB();
  await seed();
  app.listen(env.port, () => {
    console.log(`[server] ApiCenar running in "${env.nodeEnv}" on ${env.appUrl}`);
    console.log(`[server] Swagger docs: ${env.appUrl}/api-docs`);
  });
};

start().catch((err) => {
  console.error('[server] Could not start the application:', err.message);
  process.exit(1);
});
