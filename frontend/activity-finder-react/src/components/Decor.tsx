// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
export function Logo() {
  return (
    <svg width="62" height="46" viewBox="0 0 62 46" aria-hidden="true">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6dff" />
          <stop offset="1" stopColor="#5b3cf0" />
        </linearGradient>
        <linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6d4cff" />
          <stop offset="1" stopColor="#3f22c9" />
        </linearGradient>
      </defs>
      <path d="M20 2 L38 20 L20 38 L2 20 Z" fill="url(#lg1)" />
      <path d="M40 8 L58 26 L40 44 L22 26 Z" fill="url(#lg2)" opacity=".95" />
      <path d="M30 16 L40 26 L30 36 L20 26 Z" fill="#fff" opacity=".9" />
    </svg>
  )
}

/** Декоративная иллюстрация внизу сайдбара. */
export function Illustration() {
  return (
    <svg className="illustration" viewBox="0 0 220 200" aria-hidden="true">
      <path d="M30 120 C10 70 50 20 110 25 C170 30 215 70 205 125 C195 175 140 195 95 188 C55 182 40 160 30 120 Z" fill="#efeafe" />
      <g fill="#a996f7" opacity=".9">
        <path d="M20 190 C10 160 20 130 40 120 C40 150 35 170 20 190 Z" />
        <path d="M35 190 C40 160 60 140 75 140 C70 165 55 180 35 190 Z" />
        <path d="M200 190 C210 165 205 135 185 125 C182 155 188 172 200 190 Z" />
        <path d="M188 190 C180 168 165 150 150 150 C155 172 170 184 188 190 Z" />
      </g>
      <circle cx="112" cy="62" r="16" fill="#f5c9a8" />
      <path d="M95 58 C95 40 130 38 130 56 C122 50 108 50 95 58 Z" fill="#2a2350" />
      <path d="M86 140 C84 105 92 84 112 82 C134 84 140 105 138 140 Z" fill="#8f73ff" />
      <path d="M80 140 L150 140 L160 175 L70 175 Z" fill="#2a2350" />
      <ellipse cx="102" cy="138" rx="30" ry="24" fill="#e8a45a" />
      <ellipse cx="102" cy="138" rx="9" ry="8" fill="#5a3b1c" />
      <rect x="125" y="113" width="60" height="7" rx="3" transform="rotate(-28 125 113)" fill="#7a4f25" />
      <circle cx="58" cy="60" r="3" fill="#c3b5fb" />
      <circle cx="170" cy="55" r="4" fill="#c3b5fb" />
      <path d="M160 85 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 l8 -4 Z" fill="#c3b5fb" />
    </svg>
  )
}
