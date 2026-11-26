import QRCode from 'qrcode';

/**
 * QR Code Generator & Verification Service for Aura Academy Digital Student IDs
 */

export async function generateStudentQrDataUrl(student) {
  if (!student) return null;

  const payload = JSON.stringify({
    institution: "Aura Academy",
    id: student.id,
    name: student.name,
    dept: student.department,
    year: student.year,
    semester: student.semester || "Spring 2026",
    status: student.status || "Active",
    validThru: "2026-09-30",
    hash: `SEC-${btoa(student.id + (student.email || "")).slice(0, 10).toUpperCase()}`
  });

  try {
    const dataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      quality: 0.95,
      margin: 1,
      color: {
        dark: '#020617', // Slate 950
        light: '#ffffff'
      },
      width: 256
    });
    return dataUrl;
  } catch (err) {
    console.error("QR Generation error:", err);
    return null;
  }
}

export function parseAndVerifyStudentQr(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    if (!data.id || !data.name || data.institution !== "Aura Academy") {
      return { valid: false, error: "Invalid Aura Academy credential token." };
    }
    return { valid: true, student: data };
  } catch {
    return { valid: false, error: "Malformed QR credential." };
  }
}
