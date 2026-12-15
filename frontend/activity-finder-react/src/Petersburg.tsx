// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
/** Schematic only. Marker positions and the search radius use geographic coordinates. */
export default function Petersburg(){
  return <svg className="petersburg" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="blocks" width="72" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
        <path d="M1 1h70v46H1z" fill="#115987" stroke="#55a1af" strokeWidth="1.3"/>
        <path d="M0 24h72M36 0v48" stroke="#4191a4" strokeWidth=".7"/>
        <path d="M5 6h27v14H5zM40 28h27v15H40z" fill="#247d93"/>
      </pattern>
      <pattern id="island" href="#blocks" patternTransform="rotate(-27) scale(.8 1.5)"/>
      <linearGradient id="water" x2="0.9" y2="0.7">
        <stop stopColor="#0d3a87"/><stop offset="1" stopColor="#117dbb"/>
      </linearGradient>
    </defs>
    <path fill="url(#blocks)" d="M0 0h1000v800H0z"/>
    <path fill="url(#island)" d="M0 160L445 339 80 590 0 610zM565 490L1000 300V800H780z"/>
    <g fill="#25877d" stroke="#42a687" strokeWidth="3">
      <path d="M105 30l62 28-55 82-74-26zM610 313l52-18 17 45-52 15zM48 621l55-18 21 51-51 25z"/>
      <path d="M751 62l49-33 42 39-48 38zM861 609l64-45 63 96-36 37zM197 222l94 56-13 18-99-42z"/>
    </g>
    <g fill="none" stroke="#8ac4bc" strokeWidth="2">
      <path d="M0 600L464 353 955 563 1000 540M262 800L465 362 717 800M0 97L343 256 583 0M495 0L295 225"/>
      <path d="M100 800L498 435 690 298 1000 160M89 0L550 251 909 0M323 800L524 478 760 343 1000 280"/>
      <path d="M405 0L224 179 0 83M770 0L672 194 790 300 1000 210M490 800L860 522 1000 705"/>
    </g>
    <g fill="none" stroke="url(#water)" strokeLinecap="round">
      <path strokeWidth="58" d="M-20 558Q182 508 328 408T548 306Q683 286 801 244T1045 474"/>
      <path strokeWidth="38" d="M480 325Q409 362 311 277T-30 139"/>
      <path strokeWidth="20" d="M594 301Q525 250 349 235T21 41"/>
      <path strokeWidth="14" d="M535 321Q357 99 389 -16M444 223Q281 140 195 0"/>
      <path strokeWidth="11" d="M634 313Q775 391 619 606T178 706L0 725M565 305Q678 418 537 529T177 620L-10 604"/>
      <path strokeWidth="6" d="M561 338Q598 463 420 535T87 567"/>
    </g>
    <g fill="none" stroke="#cccb91" strokeWidth="3" opacity=".8">
      <path d="M0 70L276 193 467 365 775 489 1000 601M630 0L480 175 550 352 319 800M0 242L355 394 787 800"/>
      <path d="M97 800L244 470 389 200 652 0M1000 724Q638 595 752 371T932 0"/>
    </g>
  </svg>
}
