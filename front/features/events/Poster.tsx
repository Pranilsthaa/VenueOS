import type { Show } from "@/shared/models";
export function Poster({ show }: { show: Show }) {
  if (show.cover)
    return (
      <img
        className="poster"
        loading="lazy"
        decoding="async"
        alt=""
        style={{ aspectRatio: "320/164", objectFit: "cover" }}
        src={"/api/cover/" + show.id}
      />
    );
  const colors = [
    ["#201728", "#ff8d5b"],
    ["#f04b31", "#ffe990"],
    ["#292067", "#c9baff"],
    ["#092e30", "#a2f6d9"],
    ["#23387e", "#83ccff"],
    ["#632942", "#ffb7ab"],
  ];
  const [bg, ink] = colors[(show.id - 1) % 6];
  return (
    <svg
      className="poster"
      viewBox="0 0 320 164"
      style={{ background: bg, color: ink }}
      aria-hidden
    >
      <defs>
        <linearGradient id={"g" + show.id} x2="0" y2="1">
          <stop stopColor={ink} />
          <stop offset="1" stopColor={bg} />
        </linearGradient>
      </defs>
      {show.id % 3 === 1 ? (
        <>
          <circle cx="220" cy="87" r="78" fill={"url(#g" + show.id + ")"} />
          {Array.from({ length: 26 }, (_, i) => (
            <path
              key={i}
              d={[
                "M-10",
                60 + i * 5,
                "Q75",
                180 + i * 2,
                160,
                98 + i * 4,
                "T330",
                62 + i * 6,
              ].join(" ")}
              stroke={ink}
              fill="none"
            />
          ))}
        </>
      ) : (
        Array.from({ length: 28 }, (_, i) => (
          <rect
            key={i}
            x={105 + i * 3}
            y={-12 + i}
            width="120"
            height="164"
            rx={show.id % 3 ? 0 : 60}
            transform={"rotate(" + i * 3 + " 200 86)"}
            stroke={ink}
            fill={bg}
          />
        ))
      )}
      <text x="16" y="32" fontSize="20" fontWeight="700" fill={ink}>
        {new Date(show.starts)
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            timeZone: "Asia/Kathmandu",
          })
          .toUpperCase()}
      </text>
    </svg>
  );
}
