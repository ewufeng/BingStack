import { buffer } from "node:stream/consumers";
import pool from "../config/db.js";
import { createCoursesTable } from "../models/course.js";

try {
    const catalog = JSON.parse((await buffer(process.stdin)).toString("utf8"));
    if (!Array.isArray(catalog) || catalog.length === 0) {
        throw new Error("Expected a nonempty course catalog.");
    }

    await createCoursesTable();
    await pool.query(
        `INSERT INTO courses (code, name, description)
         SELECT code, name, description
         FROM jsonb_to_recordset($1::jsonb) AS catalog(code text, name text, description text)
         ON CONFLICT (code) DO UPDATE SET
             name = EXCLUDED.name,
             description = COALESCE(EXCLUDED.description, courses.description)
         WHERE courses.name IS DISTINCT FROM EXCLUDED.name
            OR (EXCLUDED.description IS NOT NULL AND courses.description IS DISTINCT FROM EXCLUDED.description)`,
        [JSON.stringify(catalog)],
    );
    console.log(`Imported ${catalog.length} courses into PostgreSQL.`);
} catch (error) {
    console.error("Course import failed:", error);
    process.exitCode = 1;
} finally {
    await pool.end();
}
