import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { sql } from '@/utils/neonClient';
import { SESSION_COOKIE, verifySession } from '@/utils/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface AdminRow {
  id: number;
  password_hash: string;
}

export async function POST(request: Request) {
  try {
    if (!sql) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    const token = cookies().get(SESSION_COOKIE)?.value;
    const session = await verifySession(token);
    if (!session) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current and new password are required' }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 });
    }
    if (newPassword === currentPassword) {
      return NextResponse.json({ error: 'New password must be different from the current one' }, { status: 400 });
    }

    const rows = (await sql`
      SELECT id, password_hash FROM admin_users WHERE id = ${session.id} LIMIT 1
    `) as AdminRow[];
    const user = rows[0];
    if (!user) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await sql`UPDATE admin_users SET password_hash = ${newHash}, updated_at = NOW() WHERE id = ${user.id}`;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 });
  }
}
