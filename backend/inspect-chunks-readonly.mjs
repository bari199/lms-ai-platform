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
      course_id,
      lecture_id,
      COUNT(*)::int AS chunk_count,
      MIN(created_at) AS first_created,
      MAX(created_at) AS last_created
    FROM document_chunks
    GROUP BY course_id, lecture_id
    ORDER BY first_created
  `);

  console.log("Existing chunk metadata:");
  console.table(result.rows);
} catch (error) {
  console.error("Inspection failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
