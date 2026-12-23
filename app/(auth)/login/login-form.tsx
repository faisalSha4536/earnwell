"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthShell,
  authInputClassName,
  authLabelClassName,
  authPrimaryButtonClassName,
} from "@/components/auth/auth-shell";
import { AuthFormMessage } from "@/components/auth/auth-form-message";
import { PasswordField } from "@/components/auth/password-field";

function getAuthErrorMessage(code: string | null): string | null {
  if (code === "auth_callback_failed") {
    return "We couldn't complete that sign-in link. Please try again.";
  }
  if (code === "auth_confirm_failed") {
    return "This confirmation link is invalid or has expired.";
  }
  return null;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const urlError = useMemo(
    () => getAuthErrorMessage(searchParams.get("error")),
    [searchParams]
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.replace(nextPath.startsWith("/") ? nextPath : "/");
    router.refresh();
  }

  const message = error || urlError;

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to Earnwell"
      description="Track your trading progress and keep your savings goals in view."
      footer={
        <p>
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-[#A8DDB8] transition-colors hover:text-[#C2E8CC]"
          >
            Create one
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {message ? <AuthFormMessage type="error" message={message} /> : null}

        <div>
          <label htmlFor="email" className={authLabelClassName}>
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={authInputClassName}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="password"
              className="block text-[0.78rem] font-medium text-[#D7DDD9]"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[0.76rem] text-[#A8DDB8] transition-colors hover:text-[#C2E8CC]"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordField
            id="password"
            name="password"
            label=""
            autoComplete="current-password"
            required
            value={password}
            onChange={setPassword}
          />
        </div>

        <button type="submit" disabled={loading} className={authPrimaryButtonClassName}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}
