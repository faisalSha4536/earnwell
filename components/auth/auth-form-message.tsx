import { AlertCircle, CheckCircle2 } from "lucide-react";

type AuthFormMessageProps = {
  type: "error" | "success" | "info";
  message: string;
};

export function AuthFormMessage({ type, message }: AuthFormMessageProps) {
  const styles = {
    error:
      "border-[#E07A7A]/20 bg-[#E07A7A]/[0.08] text-[#F0CACA]",
    success:
      "border-[#A8DDB8]/20 bg-[#A8DDB8]/[0.08] text-[#D7EFE0]",
    info: "border-white/[0.1] bg-white/[0.04] text-[#D7DDD9]",
  }[type];

  const Icon = type === "success" ? CheckCircle2 : AlertCircle;
  const iconColor =
    type === "error"
      ? "text-[#E07A7A]"
      : type === "success"
        ? "text-[#A8DDB8]"
        : "text-[#A6AEA8]";

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-[0.82rem] leading-relaxed ${styles}`}
      role={type === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
      <p>{message}</p>
    </div>
  );
}
