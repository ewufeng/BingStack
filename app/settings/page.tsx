import ChangePasswordForm from "./ChangePasswordForm";

export default function SettingsPage() {
  return (
    <main className="mx-auto min-h-[calc(100vh-9rem)] w-full max-w-280 px-5 py-10 text-(--color-ink) course-sm:px-6 course-sm:py-14">
      <section className="mx-auto w-full max-w-102.5" aria-labelledby="settings-title">
        <h1 id="settings-title" className="m-0 text-auth-title leading-auth-title tracking-auth-title course-sm:text-auth-title-wide">Change password</h1>
        <p className="mb-6.75 mt-3 text-control leading-copy text-(--color-muted)">Enter your current password and choose a new one.</p>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
