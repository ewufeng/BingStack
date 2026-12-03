import pool from "../config/db.js";

export interface Course {
    id: number;
    code: string | null;
    name: string | null;
    description: string | null;
}

export async function createCoursesTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS courses (
            id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            code VARCHAR(32) NOT NULL UNIQUE,
            name TEXT,
            description TEXT
        );

        ALTER TABLE courses
            ADD COLUMN IF NOT EXISTS code VARCHAR(32),
            ALTER COLUMN name TYPE TEXT,
            ALTER COLUMN name DROP NOT NULL,
            DROP CONSTRAINT IF EXISTS courses_name_key;
        CREATE UNIQUE INDEX IF NOT EXISTS courses_code_key ON courses (code);

        -- Apply NOT NULL to older tables once all pre-existing courses have codes.
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM courses WHERE code IS NULL) THEN
                ALTER TABLE courses ALTER COLUMN code SET NOT NULL;
            END IF;
        END;
        $$;
    `);
}

export async function getAllCourses() {
  const { rows } = await pool.query<Course>("SELECT id, code, name, description FROM courses ORDER BY name, code");
  return rows;
}

