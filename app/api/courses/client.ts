export type Course = {
  id: number;
  code: string | null;
  name: string | null;
  description: string | null;
};

type CoursesResponse = { courses?: unknown };

export async function fetchCourses(signal: AbortSignal): Promise<Course[]> {
  const response = await fetch("/api/courses", {
    method: "GET",
    signal,
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("Unable to load courses.");

  const body = (await response.json()) as CoursesResponse;
  if (!Array.isArray(body.courses)) throw new Error("Invalid course catalog.");
  return body.courses as Course[];
}