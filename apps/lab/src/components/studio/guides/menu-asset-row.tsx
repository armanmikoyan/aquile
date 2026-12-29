import Image from "next/image";

export function MenuAssetRow({ sources }: { sources: string[] }) {
  return (
    <div className="absolute inset-x-[2%] top-(--asset-center) grid -translate-y-1/2 grid-cols-3 gap-[2.75%]">
      {sources.map((src) => (
        <div
          key={src}
          className="relative aspect-[11/6] w-full rounded-md shadow-md shadow-black/25 first:-rotate-12 nth-2:rotate-8 last:-rotate-8"
        >
          <Image src={src} fill unoptimized alt="" className="rounded-md object-cover" />
        </div>
      ))}
    </div>
  );
}
