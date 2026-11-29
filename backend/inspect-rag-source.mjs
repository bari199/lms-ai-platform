import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: "../.env" });

const pool = new pg.Pool({
  host: process.env.POSTGRES_HOST || "localhost",
  port: Number(process.env.POSTGRES_PORT) || 5433,
  database: process.env.POSTGRES_DB || "postgres",
  user: process.env.POSTGRES_USER || "lms_ai_user",
  password: process.env.POSTGRES_PASSWORD,
});

try {
  const result = await pool.query(`
    SELECT
      c.title AS course_title,
      c.status AS course_status,
      l.title AS lecture_title,
      CASE
        WHEN l.transcript IS NULL THEN false
        ELSE BTRIM(l.transcript) <> ''
      END AS has_transcript,
      COALESCE(LENGTH(l.transcript), 0) AS transcript_length
    FROM document_chunks dc
    JOIN courses c ON c.id = dc.course_id
    JOIN lectures l ON l.id = dc.lecture_id
    WHERE dc.course_id = $1
      AND dc.lecture_id = $2
  `, [
    "37721008-5f01-4360-b60c-dbb54bcb17b9",
    "4c750244-e56d-4239-8f86-7e0238fdbf89"
  ]);

  console.table(result.rows);
} catch (error) {
  console.error("Inspection failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
