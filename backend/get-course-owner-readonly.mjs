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
  const result = await pool.query(
    `SELECT id, title, instructor_id, status
     FROM courses
     WHERE id = $1`,
    ["37721008-5f01-4360-b60c-dbb54bcb17b9"]
  );

  console.table(result.rows);
} finally {
  await pool.end();
}
