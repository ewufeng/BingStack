export type AuthMode = "signup" | "login";

export type Course = {
  id: number;
  code: string | null;
  name: string | null;
  description?: string | null;
};
