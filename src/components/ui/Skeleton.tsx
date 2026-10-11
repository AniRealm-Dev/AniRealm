export function SkeletonCard() {
  return (
    <div
      aria-hidden
      className="rounded-3xl aspect-[2/3] bg-gradient-to-r from-card-bg via-[#1a1a1a] to-card-bg bg-[length:200%_100%] animate-shimmer"
    />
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
