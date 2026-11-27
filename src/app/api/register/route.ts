import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateRegistrationId, generateSecureToken, hashToken } from '@/lib/utils/token';
import { generateQRCodeDataURL } from '@/lib/qr/generate';
import { buildTicketHTML } from '@/lib/pdf/templates';
import {
  validateEmail,
  validateIndianPhone,
  validateCollegeId,
  validateName,
  normalizeCollegeId,
} from '@/lib/utils/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { studentName, department, collegeId, phone, email } = body;

    // --- Server-side validation ---
    if (!studentName || !department || !collegeId || !phone || !email) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }
    if (!validateName(studentName)) {
      return NextResponse.json({ error: 'Invalid name.' }, { status: 400 });
    }
    if (!validateEmail(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }
    if (!validateIndianPhone(phone)) {
      return NextResponse.json({ error: 'Invalid Indian mobile number. Enter 10 digits starting with 6-9.' }, { status: 400 });
    }
    if (!validateCollegeId(collegeId)) {
      return NextResponse.json({ error: 'Invalid College ID / PRN.' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const normalizedCollegeId = normalizeCollegeId(collegeId);

    // --- Get event settings ---
    const { data: settings } = await supabase
      .from('event_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (!settings) {
      return NextResponse.json({ error: 'Event settings not configured.' }, { status: 500 });
    }

    if (!settings.registration_open) {
      return NextResponse.json({ error: 'Registration is currently closed.' }, { status: 400 });
    }

    // Validate department
    const allowedDepts: string[] = settings.departments || [];
    if (!allowedDepts.includes(department)) {
      return NextResponse.json({ error: 'Invalid department selected.' }, { status: 400 });
    }

    // --- Check capacity ---
    const { count: totalCount } = await supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .eq('payment_status', 'paid');

    if ((totalCount || 0) >= settings.maximum_capacity) {
      return NextResponse.json({ error: 'Registration capacity is full.' }, { status: 400 });
    }

    // --- Check duplicate registration ---
    const { data: existingReg } = await supabase
      .from('registrations')
      .select('id, payment_status, registration_id, ticket_token_hash')
      .eq('college_id_normalized', normalizedCollegeId)
      .maybeSingle();

    if (existingReg && existingReg.payment_status === 'paid') {
      return NextResponse.json(
        { error: `You are already registered. Your Registration ID is ${existingReg.registration_id}.` },
        { status: 400 }
      );
    }

    // --- Generate registration, ticket token, QR ---
    const registrationId = existingReg ? existingReg.registration_id : generateRegistrationId();
    const ticketToken = generateSecureToken();
    const ticketTokenHash = hashToken(ticketToken);

    const eventDate = settings.event_date || 'TBA';
    const eventVenue = settings.event_venue || 'TBA';

    const qrCodeDataUrl = await generateQRCodeDataURL(ticketToken);

    const ticketHTML = buildTicketHTML({
      studentName,
      department,
      collegeId,
      registrationId,
      eventDate,
      eventVenue,
      qrCodeDataUrl,
    });

    // --- Upsert registration as 'paid' immediately (no payment required) ---
    if (existingReg) {
      await supabase
        .from('registrations')
        .update({
          student_name: studentName,
          department,
          phone,
          email,
          payment_status: 'paid',
          ticket_token_hash: ticketTokenHash,
          ticket_html: ticketHTML,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingReg.id);
    } else {
      const { error: insertError } = await supabase
        .from('registrations')
        .insert({
          registration_id: registrationId,
          student_name: studentName,
          department,
          college_id: collegeId,
          college_id_normalized: normalizedCollegeId,
          phone,
          email,
          payment_status: 'paid',
          entry_status: 'not_entered',
          ticket_token_hash: ticketTokenHash,
          ticket_html: ticketHTML,
        });

      if (insertError) {
        if (insertError.code === '23505') {
          return NextResponse.json(
            { error: 'A registration with this College ID already exists.' },
            { status: 400 }
          );
        }
        throw insertError;
      }
    }

    return NextResponse.json({
      registrationId,
      ticketToken,
    });
  } catch (error: unknown) {
    console.error('Registration error:', error);
    const message = error instanceof Error ? error.message : 'Registration failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
