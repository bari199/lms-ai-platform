import { pool } from "../../config/db.js";
import { s3Client, videoBucket } from "../../config/storage.js";
import { issueCourseCertificate } from "../gamification/certificates.service.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { updateStreak } from "../gamification/streaks.service.js";
import { awardBadge } from "../gamification/badges.service.js";

interface UpdateLectureProgressInput {
  watched_seconds: number;
  is_completed: boolean;
}

export async function updateLectureProgress(
  studentId: string,
  lectureId: string,
  input: UpdateLectureProgressInput,
) {
  // Validate watched seconds
  if (!Number.isInteger(input.watched_seconds) || input.watched_seconds < 0) {
    throw new Error("watched_seconds must be a non-negative integer");
  }

  // Validate completion status
  if (typeof input.is_completed !== "boolean") {
    throw new Error("is_completed must be a boolean");
  }

  // Verify lecture access and course enrollment
  const lectureResult = await pool.query(
    `SELECT l.id
     FROM lectures l
     JOIN modules m ON m.id = l.module_id
     JOIN courses c ON c.id = m.course_id
     JOIN enrollments e ON e.course_id = c.id
     WHERE l.id = $1
       AND e.student_id = $2
       AND c.status = 'approved'`,
    [lectureId, studentId],
  );

  if (lectureResult.rows.length === 0) {
    return null;
  }

  // Insert or update lecture progress
  const result = await pool.query(
    `INSERT INTO lecture_progress (
       student_id,
       lecture_id,
       watched_seconds,
       is_completed
     )
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (student_id, lecture_id)
     DO UPDATE SET
       watched_seconds = GREATEST(
         lecture_progress.watched_seconds,
         EXCLUDED.watched_seconds
       ),
       is_completed =
         lecture_progress.is_completed OR EXCLUDED.is_completed,
       updated_at = now()
     RETURNING
       id,
       student_id,
       lecture_id,
       watched_seconds,
       is_completed,
       updated_at`,
    [studentId, lectureId, input.watched_seconds, input.is_completed],
  );

  // Calculate overall course progress
  const courseProgressResult = await pool.query(
    `SELECT
       m.course_id,
       COUNT(l.id)::int AS total_lectures,
       COUNT(l.id) FILTER (
         WHERE lp.is_completed = TRUE
       )::int AS completed_lectures
     FROM lectures l
     JOIN modules m ON m.id = l.module_id
     LEFT JOIN lecture_progress lp
       ON lp.lecture_id = l.id
       AND lp.student_id = $1
     WHERE m.course_id = (
       SELECT m2.course_id
       FROM lectures l2
       JOIN modules m2 ON m2.id = l2.module_id
       WHERE l2.id = $2
     )
     GROUP BY m.course_id`,
    [studentId, lectureId],
  );

  const courseProgress = courseProgressResult.rows[0];

  if (courseProgress && courseProgress.total_lectures > 0) {
    const progressPercentage = Number(
      (
        (courseProgress.completed_lectures / courseProgress.total_lectures) *
        100
      ).toFixed(2),
    );

    // Update enrollment progress
    await pool.query(
      `UPDATE enrollments
       SET progress_percentage = $3,
           completed_at = CASE
             WHEN $3::numeric = 100
               THEN COALESCE(completed_at, now())
             ELSE NULL
           END
       WHERE student_id = $1
         AND course_id = $2`,
      [studentId, courseProgress.course_id, progressPercentage],
    );

    // Issue certificate when the course is completed
    if (progressPercentage === 100) {
      await issueCourseCertificate(studentId, courseProgress.course_id);
    }

    // A completed lecture counts as a learning activity.
    if (input.is_completed) {
      try {
        const streak = await updateStreak(studentId);

        if (streak.current_streak >= 7) {
          await awardBadge(studentId, "7-Day Streak");
        }
      } catch (error) {
        console.error("Failed to record lecture learning streak:", error);
      }
    }
  }

  return result.rows[0];
}

export async function getCertificatePdf(
  userId: string,
  certificateId: string,
): Promise<{ buffer: Buffer; filename: string } | null> {
  const result = await pool.query<{ certificate_url: string }>(
    `SELECT certificate_url
     FROM certificates
     WHERE id = $1 AND user_id = $2`,
    [certificateId, userId],
  );

  const objectKey = result.rows[0]?.certificate_url;

  if (!objectKey) {
    return null;
  }

  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: videoBucket,
      Key: objectKey,
    }),
  );

  if (!response.Body) {
    throw new Error("Certificate PDF not found in storage");
  }

  const bytes = await response.Body.transformToByteArray();

  return {
    buffer: Buffer.from(bytes),
    filename: `certificate-${certificateId}.pdf`,
  };
}

export async function getLectureProgress(studentId: string, lectureId: string) {
  const result = await pool.query(
    `SELECT
       lp.id,
       lp.student_id,
       lp.lecture_id,
       lp.watched_seconds,
       lp.is_completed,
       lp.updated_at
     FROM lecture_progress lp
     JOIN lectures l ON l.id = lp.lecture_id
     JOIN modules m ON m.id = l.module_id
     JOIN courses c ON c.id = m.course_id
     JOIN enrollments e ON e.course_id = c.id
     WHERE lp.student_id = $1
       AND lp.lecture_id = $2
       AND e.student_id = $1
       AND c.status = 'approved'
     LIMIT 1`,
    [studentId, lectureId],
  );

  return result.rows[0] ?? null;
}
