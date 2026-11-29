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
  const db = await pool.query(
    "SELECT current_database() AS database"
  );
  console.log("Database:", db.rows[0].database);

  const tracking = await pool.query(
    "SELECT to_regclass('public.schema_migrations') AS tracking_table"
  );

  console.log("Tracking table:", tracking.rows[0].tracking_table);

  if (tracking.rows[0].tracking_table) {
    const migrations = await pool.query(
      "SELECT filename, applied_at FROM schema_migrations ORDER BY filename"
    );
    console.log("Applied migrations:", migrations.rows);
  }

  const table = await pool.query(
    "SELECT to_regclass('public.document_chunks') AS chunks_table"
  );

  if (table.rows[0].chunks_table) {
    const schema = await pool.query(`
      SELECT format_type(a.atttypid, a.atttypmod) AS embedding_type
      FROM pg_attribute a
      WHERE a.attrelid = to_regclass('public.document_chunks')
        AND a.attname = 'embedding'
        AND NOT a.attisdropped
    `);

    console.log("Embedding type:", schema.rows);

    const count = await pool.query(
      "SELECT COUNT(*)::int AS total_chunks FROM document_chunks"
    );

    console.log("Existing chunks:", count.rows[0].total_chunks);
  } else {
    console.log("document_chunks table: NOT FOUND");
  }
} catch (error) {
  console.error("Verification failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
