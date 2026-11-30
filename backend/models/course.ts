import pool from "../config/db.js";

export interface Course {
    id: number;
    name: string;
    description: string | null;
}

export async function createCoursesTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS courses (
        id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT
        )`)
}

export async function getAllCourses() {
  const { rows } = await pool.query<Course>('SELECT * FROM courses ORDER BY name');
  return rows;
}

