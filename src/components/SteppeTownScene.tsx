/**
 * Full-bleed flat 2D vector illustration of a Kazakh Caspian steppe coastal town:
 * bright sky, soft clouds, distant sopka hills, turquoise Caspian sea with crisp wave ticks,
 * red-and-cream striped lighthouse, coastal cottages, traditional white yurts, and camel caravan.
 * Pure SVG/CSS — zero WebGL, zero 3D, ultra-lightweight.
 */
export function SteppeTownScene() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full block"
      >
        {/* Clean crisp flat sky */}
        <rect x="0" y="0" width="1440" height="560" fill="#89BDD9" />

        {/* Flat warm sun */}
        <circle cx="1210" cy="145" r="54" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3.5" />

        {/* Drifting flat clouds */}
        <g className="animate-qv-cloud" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="2.8">
          <path d="M120 155 h115 a20 20 0 0 0 -10 -36 a28 28 0 0 0 -52 -10 a22 22 0 0 0 -38 14 a16 16 0 0 0 -15 32 z" />
          <path d="M930 125 h95 a16 16 0 0 0 -6 -28 a22 22 0 0 0 -44 -8 a18 18 0 0 0 -30 10 a14 14 0 0 0 -15 26 z" />
          <path d="M510 92 h80 a14 14 0 0 0 -6 -24 a18 18 0 0 0 -34 -6 a14 14 0 0 0 -28 8 a12 12 0 0 0 -12 22 z" />
        </g>

        {/* Distant steppe hills (sopkas) */}
        <path
          d="M0 475 L150 400 L330 455 L520 385 L710 462 L920 410 L1140 468 L1310 412 L1440 455 L1440 540 L0 540 Z"
          fill="#6FA1BE"
          stroke="#2B2B2B"
          strokeWidth="3"
        />
        <path
          d="M0 505 L220 448 L430 500 L640 432 L850 492 L1060 448 L1280 502 L1440 468 L1440 560 L0 560 Z"
          fill="#8FBF6A"
          stroke="#2B2B2B"
          strokeWidth="3"
        />

        {/* Caspian turquoise sea */}
        <rect x="0" y="518" width="1440" height="230" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="3.5" />
        {/* Horizon darker band */}
        <rect x="0" y="518" width="1440" height="26" fill="#25848D" />

        {/* Flat wave lines */}
        <g className="animate-qv-wave" stroke="#FFFDF7" strokeWidth="3" strokeLinecap="round" opacity="0.65">
          <path d="M120 578 h62" />
          <path d="M210 595 h38" />
          <path d="M460 568 h74" />
          <path d="M580 612 h52" />
          <path d="M770 578 h84" />
          <path d="M980 600 h46" />
          <path d="M1110 565 h66" />
          <path d="M1260 590 h58" />
        </g>

        {/* Small flat sailboat on open Caspian water */}
        <g transform="translate(955, 535)">
          <path d="M0 32 H62 L52 46 H10 Z" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" />
          <line x1="30" y1="32" x2="30" y2="-16" stroke="#2B2B2B" strokeWidth="3.5" />
          <polygon points="30,-14 30,24 62,24" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="3" />
          <polygon points="27,-4 27,24 6,24" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="2.5" />
        </g>

        {/* Left sandy coastal promontory with Lighthouse */}
        <path
          d="M0 640 Q180 600 390 650 Q460 665 510 708 L0 708 Z"
          fill="#DECBA8"
          stroke="#2B2B2B"
          strokeWidth="3.5"
        />
        <g transform="translate(155, 445)">
          {/* Lighthouse light beam */}
          <polygon
            className="animate-qv-beam"
            points="44,32 230,-14 230,74 44,44"
            fill="#F2C94C"
          />
          {/* Base cottage next to lighthouse */}
          <rect x="66" y="150" width="68" height="44" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="3.5" />
          <polygon points="60,150 100,124 140,150" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3.5" />
          <rect x="92" y="166" width="16" height="28" fill="#5B8FB9" stroke="#2B2B2B" strokeWidth="2.5" />
          {/* Striped tower */}
          <polygon points="10,196 22,52 46,52 58,196" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="3.5" />
          <polygon points="14,154 54,154 51,122 17,122" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" />
          <polygon points="19,98 49,98 47,72 21,72" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" />
          {/* Lantern room */}
          <rect x="20" y="28" width="28" height="24" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3.5" />
          <polygon points="14,28 34,8 54,28" fill="#2B2B2B" />
          <rect x="14" y="48" width="40" height="6" fill="#2B2B2B" />
        </g>

        {/* Right coastal town headland with cottages */}
        <path
          d="M960 665 Q1140 595 1440 622 L1440 735 L915 735 Z"
          fill="#C9B38B"
          stroke="#2B2B2B"
          strokeWidth="3.5"
        />
        {/* Cozy flat cottages */}
        <g transform="translate(1070, 565)" stroke="#2B2B2B" strokeWidth="3.5">
          <rect x="0" y="26" width="66" height="48" fill="#FFFDF7" />
          <polygon points="-6,26 33,0 72,26" fill="#D96B43" />
          <rect x="24" y="46" width="16" height="28" fill="#2E9CA6" />
          <rect x="8" y="38" width="11" height="11" fill="#F2C94C" />
        </g>
        <g transform="translate(1152, 548)" stroke="#2B2B2B" strokeWidth="3.5">
          <rect x="0" y="28" width="76" height="60" fill="#F2C94C" />
          <polygon points="-6,28 38,0 82,28" fill="#2E9CA6" />
          <rect x="16" y="44" width="14" height="14" fill="#FFFDF7" />
          <rect x="46" y="44" width="14" height="14" fill="#FFFDF7" />
        </g>
        <g transform="translate(1248, 574)" stroke="#2B2B2B" strokeWidth="3.5">
          <rect x="0" y="22" width="58" height="42" fill="#FFFDF7" />
          <polygon points="-6,22 29,0 64,22" fill="#5B8FB9" />
          <rect x="22" y="38" width="14" height="26" fill="#D96B43" />
        </g>

        {/* Foreground steppe shoreline */}
        <path
          d="M0 706 Q260 662 560 704 Q880 742 1180 688 Q1330 666 1440 694 L1440 900 L0 900 Z"
          fill="#F4EBD8"
          stroke="#2B2B2B"
          strokeWidth="4"
        />
        {/* Grass tufts */}
        <g stroke="#2B2B2B" strokeWidth="2.5" fill="#8FBF6A">
          <path d="M90 780 l6 -18 l6 18 l8 -14 l3 14 z" />
          <path d="M510 770 l5 -16 l6 16 l6 -12 l3 12 z" />
          <path d="M960 785 l6 -19 l6 19 l7 -12 l4 12 z" />
          <path d="M1355 765 l6 -18 l5 18 l7 -13 l3 13 z" />
        </g>

        {/* Yurt 1 (left foreground) */}
        <g transform="translate(260, 680)">
          <ellipse cx="70" cy="84" rx="76" ry="12" fill="#DECBA8" />
          <path d="M12 82 Q12 22 70 14 Q128 22 128 82 Z" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="4" />
          <path d="M48 18 Q70 2 92 18" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="3.5" />
          <rect x="12" y="54" width="116" height="8" fill="#D96B43" stroke="#2B2B2B" strokeWidth="2.5" />
          <rect x="57" y="48" width="26" height="34" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3.5" />
          <circle cx="70" cy="36" r="4" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="2" />
        </g>

        {/* Yurt 2 (right foreground) */}
        <g transform="translate(1035, 675) scale(0.86)">
          <ellipse cx="70" cy="84" rx="76" ry="12" fill="#DECBA8" />
          <path d="M12 82 Q12 22 70 14 Q128 22 128 82 Z" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="4" />
          <path d="M48 18 Q70 2 92 18" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="3.5" />
          <rect x="12" y="54" width="116" height="8" fill="#F2C94C" stroke="#2B2B2B" strokeWidth="2.5" />
          <rect x="57" y="48" width="26" height="34" fill="#2E9CA6" stroke="#2B2B2B" strokeWidth="3.5" />
        </g>

        {/* Camel Caravan silhouette walking on foreground sand ridge */}
        <g transform="translate(615, 728)" fill="#D96B43" stroke="#2B2B2B" strokeWidth="3" strokeLinejoin="round">
          {/* Camel 1 */}
          <path d="M0 44 V26 C0 18 8 16 12 22 C16 12 24 12 28 22 C33 14 40 16 42 26 L48 14 C50 8 58 8 58 13 C58 16 54 17 51 17 L48 31 V44 H42 V32 H34 V44 H28 V32 H12 V44 H6 V32 H0" />
          {/* Caravan rope */}
          <path d="M56 15 Q74 28 88 22" fill="none" stroke="#2B2B2B" strokeWidth="2" />
          {/* Camel 2 */}
          <g transform="translate(88, 6) scale(0.84)">
            <path d="M0 44 V26 C0 18 8 16 12 22 C16 12 24 12 28 22 C33 14 40 16 42 26 L48 14 C50 8 58 8 58 13 C58 16 54 17 51 17 L48 31 V44 H42 V32 H34 V44 H28 V32 H12 V44 H6 V32 H0" />
          </g>
        </g>

        {/* Subtle geometric syrmaq footer border along bottom edge */}
        <g transform="translate(0, 868)">
          <rect x="0" y="0" width="1440" height="32" fill="#2B2B2B" />
          {Array.from({ length: 24 }).map((_, i) => (
            <g key={i} transform={`translate(${i * 60}, 6)`}>
              <rect x="2" y="0" width="16" height="20" fill="#2E9CA6" />
              <rect x="22" y="0" width="16" height="20" fill="#F2C94C" />
              <rect x="42" y="0" width="16" height="20" fill="#D96B43" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
