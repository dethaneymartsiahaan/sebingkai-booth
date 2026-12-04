
interface IllustratedFrameProps {
  person: "left" | "right";
  poseIndex: number;
  bgTone?: string;
  filterCss?: string;
  livePulse?: boolean;
}

export function IllustratedPortrait({
  person,
  poseIndex,
  bgTone = "#E9EEFF",
  filterCss = "none",
  livePulse = false,
}: IllustratedFrameProps) {
  const isLeft = person === "left";
  const pose = poseIndex % 4;

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={{ backgroundColor: bgTone, filter: filterCss }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(#0F1720 0.85px, transparent 0.85px)",
          backgroundSize: "8px 8px",
        }}
      />

      <svg
        viewBox="0 0 200 160"
        className="h-full w-full object-cover"
        aria-hidden="true"
      >
        {isLeft ? (
          <>
            <rect x="14" y="16" width="54" height="68" fill="#FFFFFF" stroke="#0F1720" strokeWidth="2.5" />
            <line x1="14" y1="32" x2="68" y2="32" stroke="#0F1720" strokeWidth="2" />
            <line x1="14" y1="48" x2="68" y2="48" stroke="#0F1720" strokeWidth="2" />
            <line x1="14" y1="64" x2="68" y2="64" stroke="#0F1720" strokeWidth="2" />
            <circle cx="166" cy="34" r="14" fill="#2F5BFF" stroke="#0F1720" strokeWidth="2.5" />
          </>
        ) : (
          <>
            <rect x="132" y="18" width="52" height="64" fill="#0F1720" stroke="#0F1720" strokeWidth="2.5" />
            <circle cx="158" cy="46" r="13" fill="#E9EEFF" />
            <circle cx="164" cy="42" r="11" fill="#0F1720" />
            <path d="M22 46 L36 30 L50 46 Z" fill="#DCE9E4" stroke="#0F1720" strokeWidth="2" />
          </>
        )}

        <path
          d={
            isLeft
              ? "M38 160 C42 116, 148 116, 154 160 Z"
              : "M46 160 C52 116, 158 116, 162 160 Z"
          }
          fill={isLeft ? "#2F5BFF" : "#23468C"}
          stroke="#0F1720"
          strokeWidth="3"
        />

        <path
          d="M84 126 L100 142 L116 126"
          fill="#FFFFFF"
          stroke="#0F1720"
          strokeWidth="2.5"
        />

        <rect
          x="90"
          y="102"
          width="20"
          height="24"
          rx="6"
          fill={isLeft ? "#F7D3BA" : "#EBC0A3"}
          stroke="#0F1720"
          strokeWidth="2.5"
        />

        {isLeft ? (
          <path
            d="M58 76 C56 36, 144 36, 142 76 L146 116 L54 116 Z"
            fill="#0F1720"
          />
        ) : (
          <path
            d="M62 72 C62 34, 138 34, 138 72 Z"
            fill="#0F1720"
          />
        )}

        <rect
          x="68"
          y="48"
          width="64"
          height="62"
          rx="28"
          fill={isLeft ? "#F7D3BA" : "#EBC0A3"}
          stroke="#0F1720"
          strokeWidth="3"
        />

        {isLeft ? (
          <path
            d="M66 68 C74 44, 126 44, 134 68 C122 56, 82 58, 66 68 Z"
            fill="#0F1720"
          />
        ) : (
          <path
            d="M64 64 C70 36, 134 36, 136 64 C122 50, 96 52, 82 62 C76 54, 68 58, 64 64 Z"
            fill="#0F1720"
          />
        )}

        {!isLeft && (
          <g stroke="#0F1720" strokeWidth="2.4" fill="rgba(255,255,255,0.25)">
            <rect x="74" y="70" width="21" height="15" rx="4" />
            <rect x="105" y="70" width="21" height="15" rx="4" />
            <line x1="95" y1="77" x2="105" y2="77" />
          </g>
        )}

        {pose === 0 && (
          <>
            <circle cx="85" cy="77" r="3.2" fill="#0F1720" />
            <circle cx="115" cy="77" r="3.2" fill="#0F1720" />
            <path
              d="M90 91 Q100 102 110 91 Z"
              fill="#2F5BFF"
              stroke="#0F1720"
              strokeWidth="2.2"
            />
          </>
        )}
        {pose === 1 && (
          <>
            <path d="M80 77 Q85 72 90 77" fill="none" stroke="#0F1720" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="115" cy="77" r="3.2" fill="#0F1720" />
            <path d="M91 92 Q100 99 109 92" fill="none" stroke="#0F1720" strokeWidth="2.6" strokeLinecap="round" />
            <g transform={isLeft ? "translate(132, 92)" : "translate(38, 92)"}>
              <rect x="6" y="16" width="18" height="18" rx="6" fill={isLeft ? "#F7D3BA" : "#EBC0A3"} stroke="#0F1720" strokeWidth="2.2" />
              <line x1="10" y1="16" x2="6" y2="2" stroke="#0F1720" strokeWidth="4" strokeLinecap="round" />
              <line x1="18" y1="16" x2="22" y2="2" stroke="#0F1720" strokeWidth="4" strokeLinecap="round" />
            </g>
          </>
        )}
        {pose === 2 && (
          <>
            <circle cx="85" cy="77" r="3.2" fill="#0F1720" />
            <circle cx="115" cy="77" r="3.2" fill="#0F1720" />
            <ellipse cx="100" cy="94" rx="5" ry="4" fill="#2F5BFF" stroke="#0F1720" strokeWidth="2" />
            <path
              d={
                isLeft
                  ? "M154 114 C168 96, 188 104, 178 124 C172 134, 158 138, 152 138"
                  : "M46 114 C32 96, 12 104, 22 124 C28 134, 42 138, 48 138"
              }
              fill={isLeft ? "#F7D3BA" : "#EBC0A3"}
              stroke="#0F1720"
              strokeWidth="2.4"
            />
          </>
        )}
        {pose === 3 && (
          <>
            <path d="M79 78 Q85 71 91 78" fill="none" stroke="#0F1720" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M109 78 Q115 71 121 78" fill="none" stroke="#0F1720" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M88 90 Q100 104 112 90" fill="none" stroke="#0F1720" strokeWidth="2.8" strokeLinecap="round" />
          </>
        )}
      </svg>

      {livePulse && (
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 border border-ink/25 bg-surface/95 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-vermilion animate-ping" />
          LIVE
        </div>
      )}
    </div>
  );
}
