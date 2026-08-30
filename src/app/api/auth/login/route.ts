import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/utils/neonClient';
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from '@/utils/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  is_active: boolean;
}

export async function POST(request: Request) {
  try {
    if (!sql) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    const body = await request.json().catch(() => null);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const rows = (await sql`
      SELECT id, name, email, password_hash, role, is_active
      FROM admin_users
      WHERE email = ${email}
      LIMIT 1
    `) as AdminRow[];

    const user = rows[0];
    const invalid = NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });

    if (!user || !user.is_active) return invalid;

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return invalid;

    await sql`UPDATE admin_users SET last_login = NOW() WHERE id = ${user.id}`;

    const token = await signSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
