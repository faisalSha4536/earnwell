export default function TradingRecordsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <div className="h-3 w-28 animate-pulse rounded-full bg-white/[0.06]" />
        <div className="mt-3 h-8 w-56 animate-pulse rounded-lg bg-white/[0.08]" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded-lg bg-white/[0.05]" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="glass-panel h-[420px] animate-pulse rounded-2xl" />
        <div className="glass-panel h-[420px] animate-pulse rounded-2xl" />
      </div>
    </div>
  );
}
