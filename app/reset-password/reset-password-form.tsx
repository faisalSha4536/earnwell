"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthShell,
  authPrimaryButtonClassName,
} from "@/components/auth/auth-shell";
import { AuthFormMessage } from "@/components/auth/auth-form-message";
import { PasswordField } from "@/components/auth/password-field";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!password || !confirmPassword) {
      setError("Please enter and confirm your new password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setSuccess("Password updated. Redirecting you to the overview...");
    setLoading(false);
    setTimeout(() => {
      router.replace("/");
      router.refresh();
    }, 900);
  }

  return (
    <AuthShell
      eyebrow="Set new password"
      title="Choose a new password"
      description="Create a strong password to keep your Earnwell account secure."
      footer={
        <p>
          <Link
            href="/login"
            className="font-medium text-[#A8DDB8] transition-colors hover:text-[#C2E8CC]"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? <AuthFormMessage type="error" message={error} /> : null}
        {success ? <AuthFormMessage type="success" message={success} /> : null}

        <PasswordField
          id="password"
          name="password"
          label="New password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={setPassword}
          placeholder="At least 8 characters"
        />

        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your new password"
        />

        <button type="submit" disabled={loading} className={authPrimaryButtonClassName}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading ? "Updating password..." : "Update password"}
        </button>
      </form>
    </AuthShell>
  );
}
