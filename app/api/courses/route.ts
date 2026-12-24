import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export type Course = {
  id: number;
  code: string | null;
  name: string | null;
  description: string | null;
};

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