import { PutObjectCommand } from "@aws-sdk/client-s3";
import PDFDocument from "pdfkit";
import { randomUUID } from "node:crypto";
import { pool } from "../../config/db.js";
import { s3Client, videoBucket } from "../../config/storage.js";
import { awardBadge } from "./badges.service.js";

interface CertificateDetails {
  user_id: string;
  course_id: string;
  student_name: string;
  course_title: string;
}

/** Draws the AI-LMS branded landscape certificate. */
function drawCertificateTemplate(
  document: PDFKit.PDFDocument,
  details: CertificateDetails,
): void {
  const pageWidth = document.page.width;
  const pageHeight = document.page.height;
  const navy = "#142B4A";
  const deepNavy = "#0B1B31";
  const gold = "#C69B45";
  const muted = "#64748B";
  const ink = "#1E293B";
  const centerX = pageWidth / 2;

  // Clean ivory canvas and layered corporate frame.
  document.rect(0, 0, pageWidth, pageHeight).fill("#FBFCFE");
  document
    .lineWidth(13)
    .strokeColor(deepNavy)
    .rect(17, 17, pageWidth - 34, pageHeight - 34)
    .stroke();
  document
    .lineWidth(1.8)
    .strokeColor(gold)
    .rect(31, 31, pageWidth - 62, pageHeight - 62)
    .stroke();
  document
    .lineWidth(0.7)
    .strokeColor("#D9E1EA")
    .rect(40, 40, pageWidth - 80, pageHeight - 80)
    .stroke();

  // Restrained corner accents.
  const cornerSize = 34;
  for (const [x, y, sx, sy] of [
    [48, 48, 1, 1],
    [pageWidth - 48, 48, -1, 1],
    [48, pageHeight - 48, 1, -1],
    [pageWidth - 48, pageHeight - 48, -1, -1],
  ]) {
    document.save();
    document.lineWidth(2).strokeColor(gold);
    document
      .moveTo(x, y + sy * cornerSize)
      .lineTo(x, y)
      .lineTo(x + sx * cornerSize, y)
      .stroke();
    document.restore();
  }

  // Low-contrast watermark; intentionally text-only, not an accreditation mark.
  document.save();
  document.fillColor("#EEF2F7").font("Helvetica-Bold").fontSize(66);
  document.rotate(-24, { origin: [centerX, pageHeight / 2] });
  document.text("AI-LMS", centerX - 210, pageHeight / 2 - 35, {
    width: 420,
    align: "center",
    characterSpacing: 5,
  });
  document.restore();

  // Header brand.
  document
    .fillColor(navy)
    .font("Helvetica-Bold")
    .fontSize(15)
    .text("AI-LMS PLATFORM", 70, 66, {
      width: pageWidth - 140,
      align: "center",
      characterSpacing: 3,
    });
  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(8.5)
    .text("LEARN  •  GROW  •  ACHIEVE", 70, 87, {
      width: pageWidth - 140,
      align: "center",
      characterSpacing: 2,
    });

  // Title and divider.
  document
    .fillColor(gold)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("CERTIFICATE", 70, 126, {
      width: pageWidth - 140,
      align: "center",
      characterSpacing: 4,
    });
  document
    .fillColor(deepNavy)
    .font("Times-Bold")
    .fontSize(31)
    .text("Certificate of Completion", 65, 145, {
      width: pageWidth - 130,
      align: "center",
    });
  document
    .lineWidth(1.2)
    .strokeColor(gold)
    .moveTo(centerX - 105, 190)
    .lineTo(centerX + 105, 190)
    .stroke();
  document.circle(centerX, 190, 3).fill(gold);

  // Award statement and learner name.
  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(12)
    .text("This certificate is proudly presented to", 80, 211, {
      width: pageWidth - 160,
      align: "center",
    });
  document
    .fillColor(navy)
    .font("Times-BoldItalic")
    .fontSize(30)
    .text(details.student_name, 75, 239, {
      width: pageWidth - 150,
      align: "center",
      lineBreak: false,
      ellipsis: true,
    });
  document
    .lineWidth(0.8)
    .strokeColor("#CBD5E1")
    .moveTo(centerX - 180, 280)
    .lineTo(centerX + 180, 280)
    .stroke();

  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(12)
    .text("for successfully completing the course", 80, 298, {
      width: pageWidth - 160,
      align: "center",
    });
  document
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(18)
    .text(details.course_title, 105, 323, {
      width: pageWidth - 210,
      align: "center",
      height: 48,
      ellipsis: true,
      lineGap: 3,
    });

  // Completion statement.
  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(
      "Awarded in recognition of the successful completion of the learning requirements.",
      100,
      385,
      { width: pageWidth - 200, align: "center" },
    );

  // Footer details and issuer signature line.
  const footerY = 451;
  const leftX = 125;
  const rightX = pageWidth - 305;
  document
    .lineWidth(0.8)
    .strokeColor("#94A3B8")
    .moveTo(leftX, footerY)
    .lineTo(leftX + 175, footerY)
    .stroke();
  document
    .lineWidth(0.8)
    .strokeColor("#94A3B8")
    .moveTo(rightX, footerY)
    .lineTo(rightX + 180, footerY)
    .stroke();
  document
    .fillColor(navy)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("AI-LMS PLATFORM", leftX, footerY + 9, {
      width: 175,
      align: "center",
    });
  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(8)
    .text("Authorized Issuer", leftX, footerY + 23, {
      width: 175,
      align: "center",
    });
  document
    .fillColor(navy)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(new Date().toISOString().slice(0, 10), rightX, footerY + 9, {
      width: 180,
      align: "center",
    });
  document
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(8)
    .text("Date of Issue", rightX, footerY + 23, {
      width: 180,
      align: "center",
    });

  document
    .fillColor("#94A3B8")
    .font("Helvetica")
    .fontSize(7)
    .text("Digitally issued by AI-LMS Platform", 70, pageHeight - 57, {
      width: pageWidth - 140,
      align: "center",
    });
}

export async function issueCourseCertificate(
  userId: string,
  courseId: string,
): Promise<{ id: string; certificate_url: string } | null> {
  const detailsResult = await pool.query<CertificateDetails>(
    `SELECT
       e.student_id AS user_id,
       c.id AS course_id,
       u.full_name AS student_name,
       c.title AS course_title
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     JOIN users u ON u.id = e.student_id
     WHERE e.student_id = $1
       AND e.course_id = $2
       AND e.progress_percentage = 100
       AND e.completed_at IS NOT NULL
       AND c.status = 'approved'`,
    [userId, courseId],
  );

  const details = detailsResult.rows[0];
  if (!details) return null;

  // Preserve idempotency: do not issue a second certificate for the same course.
  const existingResult = await pool.query<{
    id: string;
    certificate_url: string;
  }>(
    `SELECT id, certificate_url
     FROM certificates
     WHERE user_id = $1 AND course_id = $2`,
    [userId, courseId],
  );

  if (existingResult.rows[0]?.certificate_url) return existingResult.rows[0];

  const document = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margins: { top: 0, right: 0, bottom: 0, left: 0 },
    info: {
      Title: `Certificate of Completion - ${details.course_title}`,
      Author: "AI-LMS Platform",
      Subject: `Course completion certificate for ${details.student_name}`,
      Creator: "AI-LMS Platform",
    },
  });
  const chunks: Buffer[] = [];

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
    drawCertificateTemplate(document, details);
    document.end();
  });

  const objectKey = `certificates/${userId}/${courseId}/${randomUUID()}.pdf`;
  await s3Client.send(
    new PutObjectCommand({
      Bucket: videoBucket,
      Key: objectKey,
      Body: pdfBuffer,
      ContentType: "application/pdf",
      ContentLength: pdfBuffer.length,
    }),
  );

  const insertResult = await pool.query<{
    id: string;
    certificate_url: string;
  }>(
    `INSERT INTO certificates (user_id, course_id, certificate_url)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, course_id) DO NOTHING
     RETURNING id, certificate_url`,
    [userId, courseId, objectKey],
  );

  if (insertResult.rows[0]) {
    const completedCount = await pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM certificates
       WHERE user_id = $1`,
      [userId],
    );

    if (Number(completedCount.rows[0]?.count) === 1) {
      await awardBadge(userId, "First Course Completed");
    }
    return insertResult.rows[0];
  }

  const concurrentResult = await pool.query<{
    id: string;
    certificate_url: string;
  }>(
    `SELECT id, certificate_url
     FROM certificates
     WHERE user_id = $1 AND course_id = $2`,
    [userId, courseId],
  );

  return concurrentResult.rows[0] ?? null;
}
