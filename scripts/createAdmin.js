import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import { Admin } from '../models/admin.js';
import { connectDb } from '../helper/db.js';

dotenv.config();

async function createAdmin() {
  try {
    // Connect to MongoDB
    await connectDb();
    console.log('Connected to MongoDB');

    // Get admin details from command line arguments
    const name = process.argv[2];
    const email = process.argv[3];
    const password = process.argv[4];
    const phone = process.argv[5];
    const department = process.argv[6] || 'Administration';

    // Validate inputs
    if (!name || !email || !password || !phone) {
      console.error('Usage: node createAdmin.js <name> <email> <password> <phone> [department]');
      console.error('Example: node createAdmin.js "John Doe" john@example.com password123 9876543210 "IT Department"');
      process.exit(1);
    }

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: email.toLowerCase() });
    if (existingAdmin) {
      console.error(`Admin with email ${email} already exists!`);
      process.exit(1);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin
    const newAdmin = new Admin({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone,
      department,
      isActive: true
    });

    await newAdmin.save();

    console.log('✓ Admin created successfully!');
    console.log({
      id: newAdmin._id,
      name: newAdmin.name,
      email: newAdmin.email,
      phone: newAdmin.phone,
      department: newAdmin.department,
      isActive: newAdmin.isActive
    });

    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error.message);
    process.exit(1);
  }
}

createAdmin();
