// Runware supplies opaque tiles. Use the channel with the strongest contrast
// as the mark's alpha, retaining antialiased edges at small display sizes.
const marks = [
  { vendors: ["Fish Audio", "Mirelo", "Runway", "Krea", "Luma"], alpha: "-1 0 0 0 1" },
  { vendors: ["Black Forest Labs", "Kling AI", "Lightricks", "Recraft", "xAI"], alpha: "1 0 0 0 0" },
  { vendors: ["MiniMax"], alpha: "0 1.7 0 0 -0.7", color: "#ff5685" },
  { vendors: ["ByteDance"], alpha: "1.5 0 0 0 -0.5", color: "#619aff" },
  { vendors: ["Vidu"], alpha: "1.3 0 0 0 -0.3", color: "#26c6ff" },
  { vendors: ["Google", "Alibaba", "Meta"], alpha: "-1 -1 -1 0 3", color: "original" },
  { vendors: ["PixVerse"], alpha: "2 0 0 0 -0.25", color: "original" },
];

export function logoFilter(vendor?: string) {
  const index = marks.findIndex((mark) => vendor && mark.vendors.includes(vendor));
  return index < 0 ? undefined : `url(#vendor-mark-${index})`;
}

export function LogoFilters() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute pointer-events-none">
      <defs>
        {marks.map(({ alpha, color }, index) => (
          <filter
            key={index}
            id={`vendor-mark-${index}`}
            colorInterpolationFilters="sRGB"
            x="0"
            y="0"
            width="100%"
            height="100%"
          >
            <feColorMatrix values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${alpha}`} result="mark" />
            {color !== "original" && (
              <>
                <feFlood floodColor={color ?? "white"} />
                <feComposite operator="in" in2="mark" />
              </>
            )}
            <feComposite operator="in" in2="SourceAlpha" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}
