export default function Loading() {
  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="glass-panel h-24 animate-pulse rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-panel h-28 animate-pulse rounded-2xl" />
        ))}
      </div>
      <div className="glass-panel h-[420px] animate-pulse rounded-2xl" />
    </div>
  );
}
