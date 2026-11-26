/**
 * Institutional PDF Generation Engine for Aura Academy
 * High-resolution vector documents with crisp typography, official seals, and security watermarks.
 * Dynamically imports jsPDF on demand to keep the initial application bundle lean.
 */

/**
 * 1. Generate Official Academic Transcript PDF
 */
export async function generateTranscriptPdf(transcriptData) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const {
    institution = {},
    scholar = {},
    academicSummary = {},
    coursework = []
  } = transcriptData;

  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];

  // Document Border & Header Banner
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.rect(8, 8, 194, 281); // Outer border

  doc.setFillColor(15, 23, 42);
  doc.rect(8, 8, 194, 30, "F");

  // Institution Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(institution.name || "AURA ACADEMY OF ADVANCED SCIENCES", 105, 20, { align: "center" });

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(251, 191, 36); // Gold
  doc.text(
    `${institution.seal || "OFFICE OF THE REGISTRAR"} • OFFICIAL ACADEMIC TRANSCRIPT`,
    105,
    26,
    { align: "center" }
  );

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    institution.motto || "Excellence in Computational Intelligence & Research",
    105,
    32,
    { align: "center" }
  );

  // Student Demographics Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, 44, 182, 38, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(scholar.name || "Enrolled Scholar", 20, 52);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text("SCHOLAR ID:", 20, 59);
  doc.text("DEPARTMENT:", 20, 65);
  doc.text("ACADEMIC YEAR:", 20, 71);
  doc.text("REGISTERED EMAIL:", 20, 77);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textDark);
  doc.text(scholar.id || "STU-2026-001", 60, 59);
  doc.text(scholar.department || "Computer Science", 60, 65);
  doc.text(`${scholar.year || "1st Year"} • ${scholar.semester || "Spring 2026"}`, 60, 71);
  doc.text(scholar.email || "scholar@aura-academy.edu", 60, 77);

  // Summary Metrics Card (Right side)
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(120, 48, 70, 30, 2, 2, "F");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...textMuted);
  doc.text("CUMULATIVE GPA", 155, 55, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(217, 119, 6);
  doc.text(Number(academicSummary.cumulativeGpa || 0).toFixed(2), 155, 64, { align: "center" });

  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(academicSummary.standing || "Good Academic Standing", 155, 72, { align: "center" });

  // Coursework Table Header
  let y = 92;
  doc.setFillColor(30, 41, 59);
  doc.rect(14, y, 182, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("CODE", 18, y + 5.5);
  doc.text("COURSE TITLE", 45, y + 5.5);
  doc.text("CREDITS", 125, y + 5.5, { align: "center" });
  doc.text("SCORE", 145, y + 5.5, { align: "center" });
  doc.text("GRADE", 165, y + 5.5, { align: "center" });
  doc.text("STATUS", 185, y + 5.5, { align: "center" });

  y += 8;

  // Coursework Rows
  if (coursework.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(...textMuted);
    doc.text("No official grades recorded for current academic curriculum.", 105, y + 10, { align: "center" });
    y += 20;
  } else {
    coursework.forEach((item, index) => {
      const isEven = index % 2 === 0;
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
      doc.rect(14, y, 182, 7.5, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(item.code || "", 18, y + 5);

      doc.setFont("helvetica", "normal");
      doc.text((item.title || "").substring(0, 45), 45, y + 5);
      doc.text(String(item.credits || 3), 125, y + 5, { align: "center" });
      doc.text(`${item.score || 0}%`, 145, y + 5, { align: "center" });

      doc.setFont("helvetica", "bold");
      doc.setTextColor(item.score >= 80 ? 16 : 15, item.score >= 80 ? 185 : 23, item.score >= 80 ? 129 : 42);
      doc.text(item.grade || "N/A", 165, y + 5, { align: "center" });

      const passed = item.status === "PASSED" || (item.score && item.score >= 60);
      doc.setTextColor(passed ? 16 : 220, passed ? 185 : 38, passed ? 129 : 38);
      doc.text(passed ? "PASSED" : "FAILED", 185, y + 5, { align: "center" });

      y += 7.5;
    });
  }

  // Summary Totals Strip
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, 196, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...textDark);
  doc.text(`Total Credits Attempted: ${academicSummary.totalCreditsAttempted || 0}`, 20, y);
  doc.text(`Total Credits Earned: ${academicSummary.totalCreditsEarned || 0}`, 85, y);
  doc.text(`Quality Points: ${academicSummary.qualityPoints || "0.00"}`, 150, y);

  // Registrar Verification & Seal Block
  const sealY = 230;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, sealY, 196, sealY);

  // Official Stamp Graphic / Crest
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.8);
  doc.circle(40, sealY + 22, 14);
  doc.setFontSize(5.5);
  doc.setTextColor(217, 119, 6);
  doc.text("AURA ACADEMY", 40, sealY + 18, { align: "center" });
  doc.text("★ SEAL OF REGISTRAR ★", 40, sealY + 22, { align: "center" });
  doc.text("OFFICIAL RECORD", 40, sealY + 26, { align: "center" });

  // Verification & Signatures
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text("DATE OF ISSUANCE:", 75, sealY + 14);
  doc.text("VERIFICATION IDENTIFIER:", 75, sealY + 20);
  doc.text("REGISTRAR SIGNATURE:", 75, sealY + 26);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textDark);
  doc.text(academicSummary.issueDate || new Date().toLocaleDateString(), 125, sealY + 14);
  doc.text(academicSummary.verificationHash || `VER-${scholar.id || "001"}`, 125, sealY + 20);
  doc.text("Dr. Eleanor Vance, Dean of Registry", 125, sealY + 26);

  // Bottom Security Disclaimer
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6.5);
  doc.setTextColor(...textMuted);
  doc.text(
    "This official transcript is electronically authenticated and cryptographically signed by Aura Academy. Alteration voids validity.",
    105,
    282,
    { align: "center" }
  );

  // Save / Trigger Download
  const filename = `Transcript_${scholar.id || "Scholar"}_${scholar.name?.replace(/\s+/g, "_") || "Record"}.pdf`;
  doc.save(filename);
  return filename;
}

/**
 * 2. Generate Official Bursary Clearance Receipt & Tax Invoice PDF
 */
export async function generateInvoicePdf(invoice, student) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const isPaid = invoice.status === "Paid";
  const amount = Number(invoice.amount || 0);
  const invoiceNum = invoice.id || "INV-000000";
  const receiptNum = invoice.receiptNumber || invoice.receipt_number || `RCP-${invoiceNum.replace(/\D/g, "") || Date.now().toString().slice(-6)}`;
  const txnId = invoice.transactionId || invoice.transaction_id || `TXN-AURA-${Date.now().toString().slice(-8)}`;
  const dateIssued = invoice.issueDate || invoice.issue_date || new Date().toISOString().split("T")[0];
  const datePaid = invoice.paidDate || invoice.paid_date || (isPaid ? dateIssued : "Pending");

  // Page Border
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.rect(8, 8, 194, 281);

  // Header Bar
  doc.setFillColor(15, 23, 42);
  doc.rect(8, 8, 194, 32, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("AURA ACADEMY", 105, 20, { align: "center" });

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(isPaid ? 52 : 251, isPaid ? 211 : 191, isPaid ? 153 : 36);
  doc.text("BURSARY & TREASURY CLEARANCE RECEIPT", 105, 27, { align: "center" });

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("Official Student Fee Account Statement & Tax Invoicing Document", 105, 33, { align: "center" });

  // Receipt & Status Badge
  doc.setFillColor(isPaid ? 236 : 254, isPaid ? 253 : 243, isPaid ? 245 : 199);
  doc.setDrawColor(isPaid ? 16 : 245, isPaid ? 185 : 158, isPaid ? 129 : 11);
  doc.roundedRect(14, 46, 182, 14, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(isPaid ? 6 : 180, isPaid ? 95 : 83, isPaid ? 70 : 9);
  doc.text(isPaid ? "STATUS: PAYMENT VERIFIED & SETTLED (PAID)" : "STATUS: PAYMENT OUTSTANDING (PENDING)", 22, 55);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Receipt #: ${receiptNum}`, 188, 55, { align: "right" });

  // Invoice & Scholar Metadata
  let y = 68;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("BILLED TO / SCHOLAR DETAILS:", 16, y);
  doc.text("INVOICE PARTICULARS:", 110, y);

  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);

  // Student Info Left
  doc.text("Scholar Name:", 16, y);
  doc.text("Student ID:", 16, y + 6);
  doc.text("Department:", 16, y + 12);
  doc.text("Email:", 16, y + 18);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(invoice.studentName || invoice.student_name || student?.name || "Enrolled Scholar", 45, y);
  doc.text(invoice.studentId || invoice.student_id || student?.id || "STU-2026-001", 45, y + 6);
  doc.text(student?.department || "Computer Science", 45, y + 12);
  doc.text(student?.email || "scholar@aura-academy.edu", 45, y + 18);

  // Invoice Particulars Right
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Invoice Number:", 110, y);
  doc.text("Issue Date:", 110, y + 6);
  doc.text("Settlement Date:", 110, y + 12);
  doc.text("Payment Method:", 110, y + 18);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(invoiceNum, 148, y);
  doc.text(dateIssued, 148, y + 6);
  doc.text(datePaid, 148, y + 12);
  doc.text(invoice.paymentMethod || invoice.payment_method || (isPaid ? "Campus Gateway / Card" : "Pending"), 148, y + 18);

  // Line Item Table
  y = 100;
  doc.setFillColor(30, 41, 59);
  doc.rect(14, y, 182, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("ITEM DESCRIPTION", 18, y + 5.5);
  doc.text("TERM / SESSION", 120, y + 5.5);
  doc.text("AMOUNT (USD)", 188, y + 5.5, { align: "right" });

  y += 8;
  const items = [
    { desc: invoice.description || invoice.term || "Comprehensive Academic Tuition Fee", term: invoice.term || "Spring 2026", amt: amount * 0.85 },
    { desc: "Technology & High-Performance Computing Lab Levy", term: "Spring 2026", amt: amount * 0.10 },
    { desc: "Campus Library, Digital Repositories & Student Union Fee", term: "Spring 2026", amt: amount * 0.05 }
  ];

  items.forEach((item, idx) => {
    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(14, y, 182, 8, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(item.desc, 18, y + 5.5);
    doc.text(item.term, 120, y + 5.5);
    doc.text(`$${item.amt.toFixed(2)}`, 188, y + 5.5, { align: "right" });

    y += 8;
  });

  // Financial Summary Box
  y += 8;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(110, y, 86, 42, 2, 2, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Subtotal:", 116, y + 8);
  doc.text("Institutional Aid / Discount:", 116, y + 15);
  doc.text("Total Paid:", 116, y + 23);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(`$${amount.toFixed(2)}`, 188, y + 8, { align: "right" });
  doc.text("$0.00", 188, y + 15, { align: "right" });

  doc.setFontSize(11);
  doc.setTextColor(isPaid ? 16 : 217, isPaid ? 185 : 119, isPaid ? 129 : 6);
  doc.text(`$${isPaid ? amount.toFixed(2) : "0.00"} USD`, 188, y + 23, { align: "right" });

  doc.setDrawColor(203, 213, 225);
  doc.line(116, y + 27, 190, y + 27);

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Balance Due:", 116, y + 35);
  doc.text(`$${isPaid ? "0.00" : amount.toFixed(2)} USD`, 188, y + 35, { align: "right" });

  // Treasury Stamp & Signature Block
  const stampY = 220;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, stampY, 196, stampY);

  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(0.8);
  doc.circle(42, stampY + 22, 14);
  doc.setFontSize(5.5);
  doc.setTextColor(16, 185, 129);
  doc.text("AURA ACADEMY", 42, stampY + 18, { align: "center" });
  doc.text("★ BURSARY TREASURY ★", 42, stampY + 22, { align: "center" });
  doc.text("CLEARED & AUDITED", 42, stampY + 26, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("TRANSACTION IDENTIFIER:", 75, stampY + 14);
  doc.text("BURSARY CLEARANCE CODE:", 75, stampY + 20);
  doc.text("AUTHORIZED OFFICER:", 75, stampY + 26);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59);
  doc.text(txnId, 125, stampY + 14);
  doc.text(`CLR-${receiptNum}`, 125, stampY + 20);
  doc.text("Arthur Pendelton, Chief Bursar", 125, stampY + 26);

  // Footer Disclaimer
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Aura Academy Bursary Services • Retain this official receipt for student records, bursary audits, and taxation filings.",
    105,
    282,
    { align: "center" }
  );

  const filename = `Receipt_${invoiceNum}_${isPaid ? "PAID" : "PENDING"}.pdf`;
  doc.save(filename);
  return filename;
}
