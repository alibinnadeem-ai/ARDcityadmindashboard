import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Pool } from '@neondatabase/serverless';

const rootDir = process.cwd();

function readEnvValue(key) {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) return undefined;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const k = trimmed.slice(0, idx).trim();
    if (k !== key) continue;
    let v = trimmed.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    return v;
  }
  return undefined;
}

// Readable, strong password: 16 chars from an unambiguous alphabet.
function generatePassword(length = 16) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

const ADMINS = [
  { name: 'Ali', email: 'ali@stratumelectric.com' },
  { name: 'Akif', email: 'akif@stratumelectric.com' },
  { name: 'Hammad', email: 'hammad@stratumelectric.com' },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL || readEnvValue('DATABASE_URL');
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing. Set it in .env.local or environment variables.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  const created = [];

  try {
    for (const admin of ADMINS) {
      const password = generatePassword();
      const passwordHash = await bcrypt.hash(password, 12);
      await client.query(
        `INSERT INTO admin_users (name, email, password_hash, role, is_active)
         VALUES ($1, $2, $3, 'admin', TRUE)
         ON CONFLICT (email)
         DO UPDATE SET name = EXCLUDED.name,
                       password_hash = EXCLUDED.password_hash,
                       role = 'admin',
                       is_active = TRUE,
                       updated_at = NOW()`,
        [admin.name, admin.email, passwordHash]
      );
      created.push({ ...admin, password });
    }

    console.log('\nAdmin accounts seeded successfully:\n');
    console.log('  Name    | Email               | Password');
    console.log('  --------|---------------------|------------------');
    for (const a of created) {
      console.log(`  ${a.name.padEnd(7)} | ${a.email.padEnd(19)} | ${a.password}`);
    }
    console.log('\nStore these securely. Passwords are shown only once (hashed in the DB).\n');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('\nAdmin seeding failed:', error?.message || error);
  process.exit(1);
});
