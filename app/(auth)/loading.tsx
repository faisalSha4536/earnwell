export default function AuthLoading() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#101311] px-4">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />
      <div className="glass-panel relative z-10 w-full max-w-[460px] rounded-3xl p-8">
        <div className="h-3 w-20 animate-pulse rounded-full bg-white/[0.08]" />
        <div className="mt-5 h-8 w-48 animate-pulse rounded-lg bg-white/[0.08]" />
        <div className="mt-3 h-4 w-full animate-pulse rounded-lg bg-white/[0.05]" />
        <div className="mt-8 space-y-4">
          <div className="h-12 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-white/[0.08]" />
        </div>
      </div>
    </div>
  );
}
