import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { signIn } from "@/api/auth";
import { errorMessage } from "@/api/client";
import { useAuth } from "@/auth/store";
import { Banner, Button, Field, Input, PasswordInput, toast } from "@/components/primitives";

interface LocationState {
  from?: string;
}

export const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const status = useAuth((state) => state.status);
  const setSession = useAuth((state) => state.setSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const session = await signIn(email, password);
      if (session.user.role !== "ADMIN" && session.user.role !== "SUPERADMIN") {
        setError("This account does not have admin access.");
        return;
      }
      setSession(session);
      toast.success(`Welcome back, ${session.user.firstName || "admin"}`);
      const from = (location.state as LocationState | null)?.from;
      navigate(from && from !== "/sign-in" ? from : "/", { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ui-bg px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/nile_logo.png" alt="Nile" className="h-10 w-auto" />
          <h1 className="mt-4 text-page font-semibold text-ui-text">Sign in</h1>
          <p className="mt-1 text-sm text-ui-muted">Use your admin account to open the console.</p>
        </div>

        <form
          onSubmit={submit}
          className="flex flex-col gap-4 rounded-panel border border-ui-border bg-ui-surface p-6 shadow-panel"
        >
          <Field label="Email" required>
            <Input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@nile.ng"
            />
          </Field>

          <Field label="Password" required>
            <PasswordInput
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
            />
          </Field>

          {error ? (
            <Banner tone="danger" role="alert">
              {error}
            </Banner>
          ) : null}

          <Button type="submit" className="w-full" loading={submitting} disabled={!email || !password}>
            Sign in
          </Button>

          <p className="text-center text-xs text-ui-muted">
            Sessions end after 10 days. You are signed out after 30 minutes without activity.
          </p>
        </form>
      </div>
    </div>
  );
};
