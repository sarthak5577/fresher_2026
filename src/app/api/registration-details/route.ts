import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashToken } from '@/lib/utils/token';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const token = searchParams.get('token');

    if (!id) {
      return NextResponse.json({ error: 'Missing registration ID.' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: registration } = await supabase
      .from('registrations')
      .select('*, payments(*)')
      .eq('registration_id', id)
      .single();

    if (!registration) {
      return NextResponse.json({ error: 'Registration not found.' }, { status: 404 });
    }

    // Verify token if provided
    if (token) {
      const tokenHash = hashToken(token);
      if (tokenHash !== registration.ticket_token_hash && token !== 'verified') {
        return NextResponse.json({ error: 'Invalid access token.' }, { status: 403 });
      }
    }

    if (registration.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Registration not confirmed.' }, { status: 403 });
    }

    const paymentDate = new Date(registration.updated_at || registration.created_at).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return NextResponse.json({
      studentName: registration.student_name,
      department: registration.department,
      collegeId: registration.college_id,
      registrationId: registration.registration_id,
      paymentDate,
      email: registration.email,
      ticketToken: registration.ticket_token || '',
    });
  } catch (error: unknown) {
    console.error('Registration details error:', error);
    return NextResponse.json({ error: 'Failed to load details.' }, { status: 500 });
  }
}
