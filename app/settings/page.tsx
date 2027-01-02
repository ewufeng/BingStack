import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import ChangePasswordForm from "./ChangePasswordForm";

export default function SettingsPage() {
  return (
    <Suspense fallback={<main className="mx-auto min-h-[65vh] w-full max-w-280 px-5 py-12 course-sm:px-6 course-sm:py-16" aria-busy="true" />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await io();
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/auth/login");

  return (
    <main className="mx-auto min-h-[65vh] w-full max-w-280 px-5 py-12 text-(--color-ink) course-sm:px-6 course-sm:py-16">
      <div className="mx-auto max-w-150">
        <p className="mb-2 text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">ACCOUNT</p>
        <h1 className="m-0 text-auth-title leading-auth-title tracking-auth-title course-sm:text-auth-title-wide">Settings</h1>
        <section className="mt-8 rounded-course-card border border-(--color-line) bg-(--color-surface) p-5 course-sm:p-7" aria-labelledby="change-password-title">
          <h2 className="m-0 text-control font-semibold" id="change-password-title">Change password</h2>
          <p className="mb-5 mt-2 text-detail leading-copy text-(--color-muted)">Enter your current password and choose a new one.</p>
          <ChangePasswordForm />
        </section>
      </div>
    </main>
  );
}
