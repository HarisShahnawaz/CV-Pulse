import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Contact } from '../models/Contact.js';

async function run() {
  await connectDB(env.MONGO_URI);
  const result = await Contact.updateMany(
    { status: 'active' },
    { $set: { status: 'pending' } }
  );
  console.log(
    `Updated ${result.modifiedCount} existing active contact(s) to "pending" for admin review.`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
