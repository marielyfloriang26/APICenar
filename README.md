# ApiCenar

REST API (Node.js + Express + MongoDB/Mongoose) for a food ordering platform.

## Requirements
- Node.js 18+
- MongoDB running locally (or a MongoDB Atlas URI in `MONGO_URI`)

## Run
```bash
npm install
npm run dev     # development -> .env.development -> database apicenar_dev (port 3000)
npm run qa      # qa          -> .env.qa          -> database apicenar_qa  (port 3001)
```
Swagger: http://localhost:3000/api-docs

Default admin (created on first start): `admin` / `Admin123!` (see `.env.development`).

If `SMTP_HOST` is empty, emails (activation / reset tokens) are printed in the console.
