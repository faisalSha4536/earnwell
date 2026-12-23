import { Suspense } from "react";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#101311] text-[#A6AEA8]">
          Loading...
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
