require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || 'admin@platform.com').toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Existing user ${email} promoted to admin.`);
    } else {
      console.log(`Admin account ${email} already exists. Nothing to do.`);
    }
    await mongoose.disconnect();
    return;
  }

  const admin = await User.create({
    name: process.env.ADMIN_NAME || 'Platform Admin',
    email,
    password: process.env.ADMIN_PASSWORD || 'password123',
    role: 'admin',
  });

  console.log('Admin account created:');
  console.log(`  email:    ${admin.email}`);
  console.log(`  password: ${process.env.ADMIN_PASSWORD || 'password123'}`);
  console.log('Log in with these credentials, then change the password is recommended (not yet exposed via API - update directly in the database if needed).');

  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
