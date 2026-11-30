import { createUserTable } from "./user.js";
import { createCoursesTable } from "./course.js";
import { createSessionsTable } from "./session.js";

export async function initDb() {
    await createUserTable()
    await createSessionsTable()
    await createCoursesTable()
}
