import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-1 text-2xl font-semibold text-olive-700">Panel de administración</h1>
      <p className="mb-6 text-sm text-black/60">Aspasia Olive</p>
      <LoginForm />
    </main>
  );
}
