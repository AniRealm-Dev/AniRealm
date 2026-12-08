export function SkeletonCard() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[1.35rem] border border-white/[0.07] bg-[#111018]"
    >
      <div className="aspect-[2/3] animate-pulse bg-[linear-gradient(145deg,#211a35,#13121a_55%,#0d0c12)]" />
      <div className="space-y-2 px-3.5 py-3.5 sm:px-4">
        <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.09]" />
        <div className="h-2.5 w-1/2 animate-pulse rounded bg-white/[0.06]" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 12 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid md:grid-cols-[16rem_minmax(0,1fr)]" aria-hidden>
      <div className="aspect-[2/3] animate-pulse bg-[linear-gradient(145deg,#211a35,#13121a_55%,#0d0c12)] md:min-h-[24rem]" />
      <div className="space-y-5 p-6 sm:p-8">
        <div className="space-y-2">
          <div className="h-6 w-4/5 animate-pulse rounded bg-white/[0.09]" />
          <div className="h-3 w-2/5 animate-pulse rounded bg-violet-300/15" />
        </div>
        <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
        <div className="space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-full animate-pulse rounded bg-white/[0.06]" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-white/[0.06]" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-xl bg-violet-300/10" />
      </div>
    </div>
  );
}
