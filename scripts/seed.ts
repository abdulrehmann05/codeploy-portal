/* eslint-disable @typescript-eslint/no-require-imports */
const admin = require('firebase-admin');
const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env.local') });

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const auth = admin.auth();
const db = admin.firestore();

const users = [
  {
    email: 'admin@codeploy.com',
    password: 'Admin@123456',
    name: 'Codeploy Admin',
    role: 'admin',
  },
  {
    email: 'client@testcompany.com',
    password: 'Client@123456',
    name: 'John Smith',
    role: 'client',
    company: 'Test Company LLC',
  },
];

async function main() {
  console.log('\n🌱 Starting seed...\n');

  for (const user of users) {
    try {
      let uid: string;

      try {
        const existing = await auth.getUserByEmail(user.email);
        uid = existing.uid;
        console.log(`⚠️  Already exists: ${user.email}`);
      } catch {
        const created = await auth.createUser({
          email: user.email,
          password: user.password,
          displayName: user.name,
        });
        uid = created.uid;
        console.log(`✅ Created auth user: ${user.email}`);
      }

      await db.collection('users').doc(uid).set(
        {
          uid,
          email: user.email,
          name: user.name,
          role: user.role,
          company: user.company || null,
          status: 'active',
          createdAt: new Date().toISOString(),
          lastLoginAt: null,
          avatarUrl: null,
        },
        { merge: true }
      );

      console.log(`✅ Firestore doc set for: ${user.email}`);
    } catch (err) {
      console.error(`❌ Failed: ${user.email}`, err);
    }
  }

  console.log('\n🎉 Seed complete!\n');
  console.log('─────────────────────────────────────');
  console.log('Admin:  admin@codeploy.com / Admin@123456');
  console.log('Client: client@testcompany.com / Client@123456');
  console.log('─────────────────────────────────────\n');

  process.exit(0);
}

main();