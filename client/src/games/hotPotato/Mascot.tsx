export default function Mascot({ mood, size }: { mood: "happy" | "scared" | "boom"; size: number }) {
  if (mood === "boom") return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <path fill="#FF5C5C" d="m50 2 11 22 24-12-7 26 22 10-22 12 10 26-27-7-11 21-11-21-27 7 10-26L0 48l22-10-7-26 24 12Z" />
      <circle cx="50" cy="50" r="22" fill="#FFD43B" />
    </svg>
  );
  const scared = mood === "scared";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <path d="M62 24q6-18 24-12" fill="none" stroke="#B69CFF" strokeWidth="5" />
      <circle cx="87" cy="13" r={scared ? 10 : 6} fill="#FFD43B" className="animate-pulse" />
      <rect x="50" y="18" width="20" height="16" rx="4" fill="#B69CFF" transform="rotate(30 60 26)" />
      <circle cx="46" cy="60" r="36" fill="#20233D" stroke="#FFFDF7" strokeWidth="3" />
      {[33, 57].map((x) => (
        <g key={x}>
          <circle cx={x} cy="55" r="10" fill="#FFFDF7" />
          <circle cx={x} cy={scared ? 53 : 57} r={scared ? 3 : 5} fill="#20233D" />
        </g>
      ))}
      {scared ? <ellipse cx="45" cy="77" rx="7" ry="9" fill="#FF5C5C" /> : <path d="M34 73q11 12 23 0" fill="none" stroke="#FFFDF7" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}
