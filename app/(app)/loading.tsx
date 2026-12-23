export default function AppLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-white/[0.06]" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="glass-panel h-36 animate-pulse rounded-2xl" />
        <div className="glass-panel h-36 animate-pulse rounded-2xl" />
        <div className="glass-panel h-36 animate-pulse rounded-2xl" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="glass-panel h-64 animate-pulse rounded-2xl" />
        <div className="glass-panel h-64 animate-pulse rounded-2xl" />
      </div>
    </div>
  );
}
