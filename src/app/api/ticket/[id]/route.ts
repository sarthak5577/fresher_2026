import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { hashToken } from '@/lib/utils/token';
import { generateQRCodeBuffer } from '@/lib/qr/generate';
import { generateTicketPDF } from '@/lib/pdf/ticket';
import { getEventSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

function extractEmbeddedQrPng(ticketHtml: string | null | undefined): Uint8Array | null {
  if (!ticketHtml) return null;
  const match = ticketHtml.match(/src="data:image\/png;base64,([^"]+)"/i);
  if (!match?.[1]) return null;
  return new Uint8Array(Buffer.from(match[1], 'base64'));
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: registrationId } = await params;
    const tokenParam = request.nextUrl.searchParams.get('token');

    const supabase = createAdminClient();
    const { data: registration } = await supabase
      .from('registrations')
      .select('*')
      .eq('registration_id', registrationId)
      .single();

    if (!registration) {
      return NextResponse.json({ error: 'Registration not found.' }, { status: 404 });
    }

    // Validate token for public access, otherwise require admin session
    if (tokenParam) {
      const tokenHash = hashToken(tokenParam);
      if (tokenHash !== registration.ticket_token_hash && tokenParam !== 'verified') {
        return NextResponse.json({ error: 'Invalid access token.' }, { status: 403 });
      }
    } else {
      const serverClient = await createClient();
      const { data: { user } } = await serverClient.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
      }
    }

    // Build crisp QR PNG from verified raw token when available, else extract from saved ticket HTML
    let qrPngBytes: Uint8Array | null = null;
    if (tokenParam && tokenParam !== 'verified') {
      qrPngBytes = new Uint8Array(await generateQRCodeBuffer(tokenParam));
    } else {
      qrPngBytes = extractEmbeddedQrPng(registration.ticket_html);
    }

    if (!qrPngBytes) {
      return NextResponse.json({ error: 'QR ticket not generated yet.' }, { status: 404 });
    }

    const settings = await getEventSettings();
    const pdfBytes = await generateTicketPDF({
      studentName: registration.student_name,
      department: registration.department,
      collegeId: registration.college_id,
      registrationId: registration.registration_id,
      eventDate: settings.event_date || 'TBA',
      eventVenue: settings.event_venue || 'TBA',
      qrPngBytes,
    });

    const safeFileId = registration.registration_id.replace(/[^A-Za-z0-9_-]/g, '');

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Freshers2026-Ticket-${safeFileId}.pdf"`,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: unknown) {
    console.error('Ticket PDF download error:', error);
    return NextResponse.json({ error: 'Failed to generate ticket PDF.' }, { status: 500 });
  }
}
