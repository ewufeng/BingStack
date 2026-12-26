export type AuthMode = "signup" | "login";

export type AuthFormProps = { mode: AuthMode };

export type AccountMenuProps = {
  username: string;
  onSignedOut: () => void;
};

export type SearchIconProps = {
  className?: string;
};

export type AuthSubmissionResponse = {
  emailVerificationRequired?: boolean;
};

export type AuthRouteContext = {
  params: Promise<{ action: string }>;
};

export type AuthUserRecord = {
  id: string;
  email?: string;
  created_at: string;
  user_metadata: Record<string, unknown>;
};

export type Course = {
  id: number;
  code: string | null;
  name: string | null;
};

export type CourseCatalog =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; courses: Course[] };

export type CourseCatalogResponse = {
  courses?: unknown;
};
