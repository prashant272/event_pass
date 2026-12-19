require('dotenv').config();
const connectDB = require('./config/db');
const Admin = require('./models/Admin');

const seedData = async () => {
  try {
    await connectDB();

    let superAdmin = await Admin.findOne({ email: 'admin@eventpass.com' });
    if (!superAdmin) {
      superAdmin = await Admin.create({
        name: 'Super Admin',
        email: 'admin@eventpass.com',
        password: 'Admin@123',
        role: 'super_admin',
      });
      console.log('Created Super Admin: admin@eventpass.com / Admin@123');
    }

    let staff = await Admin.findOne({ email: 'staff@eventpass.com' });
    if (!staff) {
      staff = await Admin.create({
        name: 'Event Staff',
        email: 'staff@eventpass.com',
        password: 'Staff@123',
        role: 'staff',
      });
      console.log('Created Staff: staff@eventpass.com / Staff@123');
    }

    console.log('Admin seed completed!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedData();
