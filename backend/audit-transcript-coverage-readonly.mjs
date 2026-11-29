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
      COUNT(DISTINCT l.id) FILTER (
        WHERE l.transcript IS NOT NULL
          AND BTRIM(l.transcript) <> ''
      )::int AS transcript_lectures,
      COUNT(DISTINCT dc.lecture_id)::int AS indexed_lectures,
      COUNT(dc.lecture_id)::int AS total_chunks
    FROM courses c
    LEFT JOIN modules m ON m.course_id = c.id
    LEFT JOIN lectures l ON l.module_id = m.id
    LEFT JOIN document_chunks dc
      ON dc.course_id = c.id
      AND dc.lecture_id = l.id
    GROUP BY c.id, c.title, c.status
    ORDER BY c.title
  `);

  console.log("Transcript vs RAG indexing coverage:");
  console.table(result.rows);
} catch (error) {
  console.error("Audit failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
