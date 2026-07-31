import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma';

async function main() {
  const superAdminEmail = 'admin@codeandcoffee.com';
  
  const existingAdmin = await prisma.user.findUnique({
    where: { email: superAdminEmail }
  });

  if (existingAdmin) {
    console.log('Super Admin already exists.');
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Admin@123!', salt);

  const admin = await prisma.user.create({
    data: {
      email: superAdminEmail,
      name: 'Super Admin',
      passwordHash,
      role: Role.SUPER_ADMIN,
      isVerified: true,
    }
  });

  console.log('Super Admin created:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
