export function PosterSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[2/3] w-full rounded-xl bg-zinc-800/80" />
      <div className="mt-2.5 h-4 w-3/4 rounded bg-zinc-800/80" />
      <div className="mt-1.5 h-3 w-1/2 rounded bg-zinc-800/60" />
    </div>
  );
}

export function MediaGridSkeleton({ count = 12 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: count }).map((_, idx) => (
        <PosterSkeleton key={idx} />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[58vh] min-h-[420px] w-full animate-pulse overflow-hidden rounded-2xl bg-zinc-900">
      <div className="absolute bottom-10 left-6 right-6 max-w-2xl space-y-4 sm:left-12">
        <div className="h-5 w-28 rounded-full bg-zinc-800" />
        <div className="h-10 w-3/4 rounded-lg bg-zinc-800" />
        <div className="h-4 w-full rounded bg-zinc-800/80" />
        <div className="h-4 w-2/3 rounded bg-zinc-800/80" />
        <div className="flex gap-3 pt-2">
          <div className="h-11 w-36 rounded-lg bg-zinc-800" />
          <div className="h-11 w-36 rounded-lg bg-zinc-800" />
        </div>
      </div>
    </div>
  );
}
