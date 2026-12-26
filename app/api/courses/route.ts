import { NextResponse } from "next/server";
import type { Course } from "../../../lib/types";
import { createClient } from "../../../lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course")
    .select("id, code, name")
    .order("code");

  if (error) {
    console.error("Failed to fetch courses:", error.message, error.code);
    return NextResponse.json({ error: "Unable to load courses." }, { status: 500 });
  }

  const courses: Course[] = data;
  return NextResponse.json({ courses });
}
