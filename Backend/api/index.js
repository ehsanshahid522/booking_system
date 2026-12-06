import dotenv from 'dotenv';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';

dotenv.config();

/**
 * Vercel Serverless entrypoint wrapping the Express app with cached MongoDB Atlas connection.
 */
export default async function handler(req, res) {
  if (req.url !== '/api/health') {
    await connectDB();
  }
  return app(req, res);
}

