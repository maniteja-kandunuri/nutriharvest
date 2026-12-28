import { BrandLogo } from "@/components/brand/Logo";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-cream-50">
      <div className="animate-pulse">
        <BrandLogo />
      </div>
      <div className="h-1 w-32 overflow-hidden rounded-full bg-forest/10">
        <div className="h-full w-1/2 rounded-full bg-forest skeleton-shimmer" />
      </div>
    </div>
  );
}
