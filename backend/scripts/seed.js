const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');

const DEMO_PASSWORD = 'Password123!';

const users = [
  { name: 'Chris Customer', email: 'customer@demo.com', role: 'CUSTOMER' },
  { name: 'Dave Driver', email: 'driver1@demo.com', role: 'DRIVER' },
  { name: 'Dana Driver', email: 'driver2@demo.com', role: 'DRIVER' },
  { name: 'Amy Admin', email: 'admin@demo.com', role: 'ADMIN' },
];

async function seed() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of users) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [user.name, user.email, passwordHash, user.role]
    );
  }

  console.log('Seed complete. Demo accounts (all use the same password):');
  users.forEach((u) => console.log(`  ${u.role.padEnd(10)} ${u.email}`));
  console.log(`  Password for all: ${DEMO_PASSWORD}`);

  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
