export function HolidayTitle() {
  return (
    <div className="relative inline-flex flex-col items-center select-none">
      {/* Main editorial serif title styled in noctuacréa brand colors */}
      <h1 className="relative flex flex-col items-start leading-none">
        <span className="font-editorial joyeux-ivory-text font-semibold text-[clamp(2.8rem,5.4vw,4.5rem)] tracking-[-0.03em] leading-[0.88] pl-1">
          Joyeux
        </span>
        <span className="font-editorial hero-brand-gradient font-bold text-[clamp(3.3rem,6.4vw,5.4rem)] tracking-[-0.035em] leading-[0.8] ml-[clamp(1.3rem,2.6vw,2.4rem)] -mt-1 pb-1 pr-2">
          noël
        </span>
      </h1>

      {/* Sweeping infinity flourish matching the noctuacréa owl-crest crimson-to-teal gradient */}
      <svg
        viewBox="0 0 420 175"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-[clamp(200px,24vw,300px)] h-auto -mt-[clamp(1rem,1.8vw,1.6rem)] -ml-2 pointer-events-none overflow-visible"
      >
        <defs>
          <linearGradient
            id="noctuaSwash"
            x1="20"
            y1="95"
            x2="375"
            y2="45"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#d94667" />
            <stop offset="30%" stopColor="#b82c4b" />
            <stop offset="58%" stopColor="#775280" />
            <stop offset="82%" stopColor="#1d8db1" />
            <stop offset="100%" stopColor="#43bcdb" />
          </linearGradient>
          <filter id="noctuaGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          d="M118 4 C118 46, 174 86, 214 68 C242 56, 240 24, 210 26 C180 28, 134 90, 96 106 C58 122, 26 98, 28 66 C30 34, 70 28, 114 62 C158 96, 212 142, 272 134 C332 126, 368 78, 354 34 C346 10, 326 -2, 306 -8"
          stroke="url(#noctuaSwash)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#noctuaGlow)"
          opacity="0.96"
        />

        <path
          d="M18 46 C8 60, 8 78, 16 92"
          stroke="#d94667"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.72"
        />

        <path
          d="M366 58 C374 44, 376 28, 372 14"
          stroke="#3db6d6"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.68"
        />

        {/* Brand-matched stars & sparkles */}
        <path
          d="M362 -36 L365 -28 L374 -28 L367 -22 L370 -14 L362 -19 L354 -14 L357 -22 L350 -28 L359 -28 Z"
          fill="#f2c96d"
        />
        <path
          d="M64 -54 L66 -46 L74 -44 L66 -42 L64 -34 L62 -42 L54 -44 L62 -46 Z"
          fill="#d94667"
        />
        <path
          d="M376 -62 L377.6 -56 L383 -54.5 L377.6 -53 L376 -47 L374.4 -53 L369 -54.5 L374.4 -56 Z"
          fill="#43bcdb"
        />
        <path
          d="M16 -96 L17.3 -91.5 L21.5 -90.2 L17.3 -89 L16 -84.5 L14.7 -89 L10.5 -90.2 L14.7 -91.5 Z"
          fill="#f6efe7"
          opacity="0.88"
        />
        <path
          d="M332 -124 L333.5 -118.5 L339 -117 L333.5 -115.5 L332 -110 L330.5 -115.5 L325 -117 L330.5 -118.5 Z"
          fill="#43bcdb"
        />

        <circle cx="38" cy="-12" r="2.8" fill="#d94667" opacity="0.85" />
        <circle cx="26" cy="4" r="1.8" fill="#f6efe7" opacity="0.7" />
        <circle cx="348" cy="-64" r="2.5" fill="#43bcdb" opacity="0.85" />
        <circle cx="390" cy="-42" r="2" fill="#f2c96d" opacity="0.75" />
        <circle cx="318" cy="-98" r="2.6" fill="#f6efe7" opacity="0.8" />
        <circle cx="298" cy="-118" r="1.8" fill="#d94667" opacity="0.75" />
        <circle cx="386" cy="-16" r="2.2" fill="#1d8db1" opacity="0.8" />
      </svg>
    </div>
  );
}
