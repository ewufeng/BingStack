import { createUserTable } from "./user";
import { createCoursesTable } from "./course";

export async function initDb() {
    await createUserTable()
    await createCoursesTable()
}