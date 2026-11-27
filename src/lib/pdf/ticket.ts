import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from 'pdf-lib';

export interface TicketPDFData {
  studentName: string;
  department: string;
  collegeId: string;
  registrationId: string;
  eventDate: string;
  eventVenue: string;
  qrPngBytes: Uint8Array;
}

/**
 * Strip characters outside Windows-1252 so pdf-lib's StandardFonts never throw on Unicode input.
 */
function sanitizeWinAnsi(value: string): string {
  return (value || '')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fitText(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return '-';
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;

  const ellipsis = '...';
  let truncated = clean;
  while (truncated.length > 1 && font.widthOfTextAtSize(truncated + ellipsis, size) > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + ellipsis;
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  centerX: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  maxWidth: number
) {
  const fitted = fitText(text, font, size, maxWidth);
  const textWidth = font.widthOfTextAtSize(fitted, size);
  page.drawText(fitted, {
    x: centerX - textWidth / 2,
    y,
    size,
    font,
    color,
  });
}

/**
 * Generate a single-page A4 PDF entry ticket containing student details and the entry QR code.
 */
export async function generateTicketPDF(data: TicketPDFData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Freshers 2026 Entry Ticket - ${sanitizeWinAnsi(data.registrationId)}`);
  pdfDoc.setAuthor('Jayawantrao Sawant College of Engineering');
  pdfDoc.setSubject('Freshers 2026 QR Entry Ticket');

  // A4 portrait dimensions (points)
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const deepNavy = rgb(0.102, 0.02, 0.2);       // #1a0533
  const accentPurple = rgb(0.486, 0.227, 0.929); // #7c3aed
  const softLavender = rgb(0.973, 0.957, 1.0);  // #f8f4ff
  const borderPurple = rgb(0.84, 0.75, 0.98);
  const greenBadge = rgb(0.02, 0.588, 0.412);   // #059669
  const darkText = rgb(0.102, 0.102, 0.18);
  const mutedText = rgb(0.4, 0.45, 0.53);
  const white = rgb(1, 1, 1);

  // Page background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
    color: rgb(0.96, 0.95, 0.99),
  });

  // Main ticket card geometry
  const cardWidth = 460;
  const cardHeight = 690;
  const cardX = (pageWidth - cardWidth) / 2;
  const cardY = (pageHeight - cardHeight) / 2;
  const centerX = pageWidth / 2;

  // Card body
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardWidth,
    height: cardHeight,
    color: white,
    borderColor: accentPurple,
    borderWidth: 2,
  });

  // Header banner
  const headerHeight = 112;
  const headerY = cardY + cardHeight - headerHeight;
  page.drawRectangle({
    x: cardX,
    y: headerY,
    width: cardWidth,
    height: headerHeight,
    color: deepNavy,
  });

  // Top accent strip
  page.drawRectangle({
    x: cardX,
    y: cardY + cardHeight - 6,
    width: cardWidth,
    height: 6,
    color: accentPurple,
  });

  drawCenteredText(
    page,
    'JAYAWANTRAO SAWANT COLLEGE OF ENGINEERING',
    centerX,
    headerY + 78,
    fontBold,
    9.5,
    rgb(0.77, 0.71, 0.99),
    cardWidth - 40
  );
  drawCenteredText(
    page,
    'FRESHERS 2026',
    centerX,
    headerY + 42,
    fontBold,
    26,
    white,
    cardWidth - 40
  );
  drawCenteredText(
    page,
    'OFFICIAL ENTRY TICKET',
    centerX,
    headerY + 18,
    fontRegular,
    10.5,
    rgb(0.58, 0.77, 0.99),
    cardWidth - 40
  );

  // Valid badge pill
  const badgeW = 132;
  const badgeH = 22;
  const badgeY = headerY - 38;
  page.drawRectangle({
    x: cardX + 28,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: greenBadge,
  });
  drawCenteredText(
    page,
    'VALID ENTRY PASS',
    cardX + 28 + badgeW / 2,
    badgeY + 7,
    fontBold,
    9.5,
    white,
    badgeW - 12
  );

  // Student name & department
  const contentWidth = cardWidth - 56;
  const nameY = badgeY - 32;
  page.drawText(fitText(data.studentName, fontBold, 20, contentWidth), {
    x: cardX + 28,
    y: nameY,
    size: 20,
    font: fontBold,
    color: darkText,
  });

  const deptY = nameY - 20;
  page.drawText(fitText(data.department, fontBold, 12, contentWidth), {
    x: cardX + 28,
    y: deptY,
    size: 12,
    font: fontBold,
    color: accentPurple,
  });

  // 2x2 details grid
  const boxWidth = (contentWidth - 12) / 2;
  const boxHeight = 46;
  const row1Y = deptY - 64;
  const row2Y = row1Y - boxHeight - 10;

  const gridItems = [
    { label: 'REGISTRATION ID', value: data.registrationId, x: cardX + 28, y: row1Y },
    { label: 'COLLEGE ID / PRN', value: data.collegeId, x: cardX + 28 + boxWidth + 12, y: row1Y },
    { label: 'EVENT DATE', value: data.eventDate || 'TBA', x: cardX + 28, y: row2Y },
    { label: 'VENUE', value: data.eventVenue || 'TBA', x: cardX + 28 + boxWidth + 12, y: row2Y },
  ];

  for (const item of gridItems) {
    page.drawRectangle({
      x: item.x,
      y: item.y,
      width: boxWidth,
      height: boxHeight,
      color: softLavender,
      borderColor: borderPurple,
      borderWidth: 1,
    });
    page.drawText(item.label, {
      x: item.x + 10,
      y: item.y + 30,
      size: 8,
      font: fontBold,
      color: mutedText,
    });
    page.drawText(fitText(item.value, fontBold, 11, boxWidth - 20), {
      x: item.x + 10,
      y: item.y + 12,
      size: 11,
      font: fontBold,
      color: darkText,
    });
  }

  // Dashed divider line
  const dividerY = row2Y - 22;
  for (let dashX = cardX + 24; dashX < cardX + cardWidth - 24; dashX += 10) {
    page.drawLine({
      start: { x: dashX, y: dividerY },
      end: { x: Math.min(dashX + 5, cardX + cardWidth - 24), y: dividerY },
      thickness: 1.2,
      color: borderPurple,
    });
  }

  // QR Code block
  const qrSize = 190;
  const qrBoxSize = qrSize + 18;
  const qrBoxX = centerX - qrBoxSize / 2;
  const qrBoxY = dividerY - 24 - qrBoxSize;

  page.drawRectangle({
    x: qrBoxX,
    y: qrBoxY,
    width: qrBoxSize,
    height: qrBoxSize,
    color: white,
    borderColor: accentPurple,
    borderWidth: 1.5,
  });

  const qrImage = await pdfDoc.embedPng(data.qrPngBytes);
  page.drawImage(qrImage, {
    x: centerX - qrSize / 2,
    y: qrBoxY + 9,
    width: qrSize,
    height: qrSize,
  });

  drawCenteredText(
    page,
    'SCAN THIS QR CODE AT THE ENTRY GATE',
    centerX,
    qrBoxY - 20,
    fontBold,
    9.5,
    mutedText,
    contentWidth
  );

  // Footer strip
  const footerHeight = 52;
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardWidth,
    height: footerHeight,
    color: softLavender,
    borderColor: borderPurple,
    borderWidth: 1,
  });
  drawCenteredText(
    page,
    'Valid for one person only. Non-transferable.',
    centerX,
    cardY + 30,
    fontBold,
    9.5,
    deepNavy,
    contentWidth
  );
  drawCenteredText(
    page,
    'Carry your College ID card along with this PDF pass on event day.',
    centerX,
    cardY + 14,
    fontRegular,
    8.5,
    mutedText,
    contentWidth
  );

  return pdfDoc.save();
}
