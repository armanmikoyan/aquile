import Image from "next/image";

// The room's pickup animation starts at the center of each tilted thumbnail.
export const menuAssetOffset = (index: number) => (index === 1 ? "3cqw" : index === 2 ? "1cqw" : "2cqw");

export function MenuAssetRow({ sources }: { sources: readonly string[] }) {
  return (
    <div className="absolute inset-x-0 top-[87%] grid -translate-y-1/2 grid-cols-3 drop-shadow-lg">
      {sources.map((src, index) => (
        <Image
          key={src}
          style={{ translate: "0 " + menuAssetOffset(index) }}
          src={src}
          width={165}
          height={90}
          unoptimized
          alt=""
          className="justify-self-center aspect-[11/6] w-[92%] rounded-md object-cover shadow-lg shadow-black/60 first:-rotate-12 nth-2:rotate-8 last:-rotate-8"
        />
      ))}
    </div>
  );
}
