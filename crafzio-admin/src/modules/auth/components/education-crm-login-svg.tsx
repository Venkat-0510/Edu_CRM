"use client";

import React from "react";

export function resolveCustomMediaUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }
  // If it's an AWS S3 URL, route through backend public view proxy to bypass bucket ACL 403
  if (trimmed.includes("amazonaws.com")) {
    try {
      const u = new URL(trimmed);
      const key = decodeURIComponent(u.pathname.replace(/^\/+/, ""));
      return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads/view?key=${encodeURIComponent(key)}`;
    } catch {
      return `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads/view?url=${encodeURIComponent(trimmed)}`;
    }
  }
  return trimmed;
}

interface EducationCrmLoginSvgProps {
  svgType?: string;
  customSvg?: string;
  themeColor?: string;
  className?: string;
}

export function EducationCrmLoginSvg({
  svgType = "counselor_ok",
  customSvg = "",
  themeColor = "#8c74c9",
  className = "w-full h-auto max-h-[68vh] xl:max-h-[74vh] select-none",
}: EducationCrmLoginSvgProps) {
  // If custom raw SVG or image URL provided in Crafzio platform
  if (svgType === "custom" && customSvg?.trim()) {
    const trimmed = customSvg.trim();
    const isUrl =
      /^https?:\/\/|^\/|^data:image\//i.test(trimmed) ||
      /\.(svg|png|webp|jpg|jpeg|gif)(\?.*)?$/i.test(trimmed);

    if (isUrl) {
      const displayUrl = resolveCustomMediaUrl(trimmed);
      return (
        <img
          src={displayUrl}
          alt="Custom Education CRM Graphic"
          className={`${className} object-contain max-h-[68vh] xl:max-h-[74vh] mx-auto`}
          onError={(e) => {
            if (displayUrl !== trimmed) {
              (e.currentTarget as HTMLImageElement).src = trimmed;
            }
          }}
        />
      );
    }
    return (
      <div
        className={`${className} flex items-center justify-center [&>svg]:w-full [&>svg]:h-auto [&>svg]:max-h-[68vh] xl:[&>svg]:max-h-[74vh]`}
        dangerouslySetInnerHTML={{ __html: trimmed }}
      />
    );
  }

  // Preset 2: Student Campus & Digital Learning
  if (svgType === "campus_learning") {
    return (
      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <rect width="600" height="600" rx="32" fill="url(#campusGrad)" />
        <defs>
          <linearGradient id="campusGrad" x1="0" y1="0" x2="600" y2="600" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7e62c4" />
            <stop offset="1" stopColor="#967dd4" />
          </linearGradient>
        </defs>

        {/* Floating Academic Icons */}
        <g stroke="#2d1c52" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
          {/* Graduation Cap */}
          <path d="M300 130L440 180L300 230L160 180Z" fill="#ffffff" fillOpacity="0.2" />
          <path d="M210 200V250C210 270 300 290 300 290C300 290 390 270 390 250V200" />
          <path d="M410 190V260C410 275 425 285 435 285" />
          {/* Books */}
          <rect x="120" y="360" width="70" height="90" rx="6" fill="#ffffff" fillOpacity="0.2" />
          <line x1="135" y1="380" x2="175" y2="380" />
          <line x1="135" y1="400" x2="175" y2="400" />
          {/* Certificate */}
          <rect x="420" y="340" width="80" height="100" rx="8" fill="#ffffff" fillOpacity="0.2" />
          <circle cx="460" cy="405" r="12" />
          <line x1="435" y1="365" x2="485" y2="365" />
          <line x1="435" y1="380" x2="470" y2="380" />
        </g>

        {/* Central Digital Campus Laptop */}
        <rect x="150" y="270" width="300" height="190" rx="16" fill="#131422" />
        <rect x="165" y="285" width="270" height="160" rx="10" fill="#202237" />
        <path d="M110 460H490C498 460 505 466 505 474V480H95V474C95 466 102 460 110 460Z" fill="#e9e4f5" />
        
        {/* On-screen Analytics */}
        <rect x="185" y="310" width="100" height="50" rx="6" fill="#4f378a" />
        <rect x="305" y="310" width="110" height="50" rx="6" fill="#4f378a" />
        <path d="M190 410L230 380L270 400L330 350L380 370L410 330" stroke="#a38ce3" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  // Preset 3: Admissions Telecalling & Lead Flow
  if (svgType === "telecalling_admissions") {
    return (
      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <rect width="600" height="600" rx="32" fill="url(#teleGrad)" />
        <defs>
          <linearGradient id="teleGrad" x1="0" y1="0" x2="600" y2="600" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6c50b8" />
            <stop offset="1" stopColor="#876ec7" />
          </linearGradient>
        </defs>

        {/* CRM Funnel & Flow */}
        <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8">
          <circle cx="300" cy="200" r="45" fill="#ffffff" fillOpacity="0.15" />
          <path d="M285 195L295 205L315 185" strokeWidth="3" stroke="#ffffff" />
          <path d="M220 300C220 260 380 260 380 300V420C380 440 220 440 220 420Z" fill="#131422" />
        </g>
      </svg>
    );
  }

  // Default Preset 1: Counselor with Headset, Desktop Monitor & OK Sign (Direct Reference Image Vector)
  return (
    <svg
      viewBox="0 0 600 580"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        {/* Soft natural drop shadow for floating badge and monitor on white background */}
        <filter id="badgeShadow" x="40" y="290" width="80" height="80" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.08" />
        </filter>
        <filter id="monitorShadow" x="110" y="240" width="410" height="320" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#0f172a" floodOpacity="0.1" />
        </filter>
        <linearGradient id="screenGrad" x1="150" y1="280" x2="480" y2="520" gradientUnits="userSpaceOnUse">
          <stop stopColor="#141522" />
          <stop offset="1" stopColor="#0c0d16" />
        </linearGradient>
      </defs>

      {/* ==================================================================== */}
      {/* 1. FLOATING OUTLINE DOODLES & BACKGROUND ACCENTS (Reference image)   */}
      {/* ==================================================================== */}
      <g stroke="#37265f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.65">
        
        {/* Info Bubble (Upper Left) */}
        <g transform="translate(100, 55)">
          <path d="M5 5H45C49 5 52 8 52 12V32C52 36 49 39 45 39H20L10 47V39H5C1 39 -2 36 -2 32V12C-2 8 1 5 5 5Z" />
          <line x1="25" y1="18" x2="25" y2="30" strokeWidth="2.2" />
          <circle cx="25" cy="13" r="1.5" fill="#37265f" stroke="none" />
        </g>

        {/* Headset (Top Center) */}
        <g transform="translate(230, 48)">
          <path d="M12 28C12 16 22 6 34 6C46 6 56 16 56 28" strokeWidth="2" />
          <rect x="8" y="26" width="8" height="15" rx="4" />
          <rect x="52" y="26" width="8" height="15" rx="4" />
          <path d="M56 38C56 46 48 50 40 50" strokeWidth="1.8" />
        </g>

        {/* Plus & Star Sparkles around Headset */}
        <path d="M210 52V60M206 56H214" />
        <path d="M312 48V56M308 52H316" />
        <circle cx="330" cy="44" r="3" />
        <circle cx="370" cy="54" r="2" />

        {/* Mobile Phone with Student Avatar (Upper Mid) */}
        <g transform="translate(210, 120)">
          <rect x="0" y="0" width="30" height="48" rx="6" strokeWidth="1.8" />
          <circle cx="15" cy="18" r="6" />
          <path d="M7 36C7 30 11 27 15 27C19 27 23 30 23 36" />
          <line x1="12" y1="42" x2="18" y2="42" strokeWidth="1.5" />
        </g>

        {/* Laptop with Phone Call Handset (Upper Right) */}
        <g transform="translate(295, 120)">
          <rect x="5" y="0" width="46" height="30" rx="4" strokeWidth="1.8" />
          <path d="M0 30H56C58 30 60 32 58 34L54 36H2L-2 34C-4 32 -2 30 0 30Z" />
          {/* Phone handset icon inside screen */}
          <path d="M22 10C24 9 27 11 28 13L26 15C25.5 14.5 24 15 23 16C22 17 22.5 18.5 23 19L21 21C19 20 21 17 22 10Z" />
        </g>

        {/* Chat Bubble with 3 Dots (Far Right) */}
        <g transform="translate(390, 75)">
          <path d="M8 8H36C40 8 44 12 44 16V28C44 32 40 36 36 36H24L16 42V36H8C4 36 0 32 0 28V16C0 12 4 8 8 8Z" />
          <circle cx="14" cy="22" r="1.8" fill="#37265f" stroke="none" />
          <circle cx="22" cy="22" r="1.8" fill="#37265f" stroke="none" />
          <circle cx="30" cy="22" r="1.8" fill="#37265f" stroke="none" />
        </g>

        {/* Globe with '24' Support (Mid-Left) */}
        <g transform="translate(80, 130)">
          <circle cx="28" cy="28" r="26" strokeWidth="1.8" />
          <ellipse cx="28" cy="28" rx="14" ry="26" />
          <line x1="2" y1="28" x2="54" y2="28" />
          <line x1="8" y1="16" x2="48" y2="16" />
          <line x1="8" y1="40" x2="48" y2="40" />
          {/* 24 Circle Badge */}
          <circle cx="36" cy="36" r="10" fill="#8c74c9" stroke="#37265f" strokeWidth="1.5" />
          <text x="36" y="40" fontSize="9" fontWeight="900" fill="#37265f" textAnchor="middle" stroke="none">24</text>
        </g>

        {/* Email Envelope (Left Center) */}
        <g transform="translate(105, 220)">
          <rect x="0" y="0" width="38" height="26" rx="4" strokeWidth="1.8" />
          <path d="M0 2L19 16L38 2" />
        </g>

        {/* Education CRM Graduation Cap Doodle (Upper Mid-Right) */}
        <g transform="translate(370, 140)">
          <path d="M18 4L36 12L18 20L0 12Z" strokeWidth="1.5" />
          <path d="M7 16V23C7 26 18 29 18 29C18 29 29 26 29 23V16" />
          <path d="M32 14V24C32 26 34 27 35 27" />
        </g>

        {/* Hand Icon / Supportive Touch (Far Right) */}
        <g transform="translate(365, 175)">
          <path d="M0 16H18C22 16 26 12 26 12L20 8H12" strokeWidth="1.6" />
          <circle cx="24" cy="8" r="2" />
        </g>

        {/* Question Mark Doodle */}
        <g transform="translate(380, 150)">
          <path d="M0 5C0 1 5 0 7 2C9 4 7 7 6 9V11" strokeWidth="1.6" />
          <circle cx="6" cy="14" r="1" fill="#37265f" stroke="none" />
        </g>

        {/* Three dots / Chat trail (Right edge) */}
        <g transform="translate(365, 255)">
          <circle cx="10" cy="10" r="6" strokeWidth="1.5" />
          <circle cx="26" cy="10" r="4.5" strokeWidth="1.5" />
          <circle cx="38" cy="10" r="3.5" strokeWidth="1.5" />
        </g>

        {/* Little Floating Particles, Pluses and Circles */}
        <circle cx="150" cy="105" r="3" />
        <circle cx="190" cy="170" r="2" />
        <circle cx="260" cy="178" r="2.5" />
        <circle cx="340" cy="160" r="2" />
        <circle cx="385" cy="120" r="2" />
        <path d="M142 80V86M139 83H145" />
        <path d="M375 95V101M372 98H378" />
        <path d="M180 200V206M177 203H183" />
      </g>

      {/* ==================================================================== */}
      {/* 2. MAIN COMPUTER MONITOR (Hardware Bezel, Stand, and Screen)          */}
      {/* ==================================================================== */}
      <g filter="url(#monitorShadow)">
        {/* Monitor Base & Stand */}
        <path d="M295 440H325V495C325 497 323 499 320 499H300C297 499 295 497 295 495V440Z" fill="#ebe4f7" />
        <path d="M240 495H380C392 495 400 499 400 503C400 507 392 511 380 511H240C228 511 220 507 220 503C220 499 228 495 240 495Z" fill="#ebe4f7" />

        {/* Monitor Outer Dark Curved Frame (Tilted perspective matching image) */}
        <rect
          x="195"
          y="285"
          width="265"
          height="170"
          rx="18"
          fill="#0c0d16"
          stroke="#1b1c2b"
          strokeWidth="3"
        />

        {/* Inner Screen Display Canvas */}
        <rect
          x="202"
          y="292"
          width="251"
          height="156"
          rx="12"
          fill="url(#screenGrad)"
        />
      </g>

      {/* ==================================================================== */}
      {/* 3. COUNSELOR / ADVISOR ILLUSTRATION (Inside/Protruding from Monitor) */}
      {/* ==================================================================== */}
      <g id="CounselorFigure">
        {/* Body Torso (Wearing Purple/Violet Top) */}
        <path
          d="M232 448C232 375 250 350 300 350C350 350 368 375 368 448H232Z"
          fill="#583f8d"
        />

        {/* Dark Arm Shadow / Sleeve crease */}
        <path d="M340 420V448" stroke="#3d2a63" strokeWidth="2" strokeLinecap="round" />

        {/* Stylized Clean Hair Silhouette (Black) */}
        <path
          d="M280 280C265 240 295 200 330 205C365 210 385 245 375 290C370 312 360 325 350 335C355 315 355 295 348 275C340 255 330 245 320 245C310 245 295 250 288 265C282 278 281 292 284 310C276 300 270 290 270 280C270 265 275 255 280 250Z"
          fill="#0a0a10"
        />

        {/* Neck (Clean White Vector) */}
        <path d="M298 310H322V360C322 366 298 366 298 360V310Z" fill="#ffffff" />

        {/* Face Silhouette (White) */}
        <path
          d="M295 245C295 235 304 225 315 225C326 225 335 235 335 248C335 270 332 290 326 310C322 316 312 318 306 314C298 300 295 270 295 245Z"
          fill="#ffffff"
        />

        {/* Headset Over-Ear & Mic (Black) */}
        <path
          d="M305 225C315 220 330 220 340 230"
          stroke="#0a0a10"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="334" cy="246" rx="4.5" ry="8" fill="#0a0a10" />
        <path
          d="M334 250C330 265 324 275 315 278"
          stroke="#0a0a10"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="314" cy="278" r="2" fill="#0a0a10" />

        {/* ================================================================== */}
        {/* RIGHT ARM & HAND MAKING THE "OK" SIGN (Crucial Reference Feature!) */}
        {/* ================================================================== */}
        <g id="HandOkSign">
          {/* Raised Arm (White Skin Vector Art) */}
          <path
            d="M216 430C216 370 216 335 218 320C220 310 228 310 232 325C235 340 236 380 238 430H216Z"
            fill="#ffffff"
          />

          {/* Hand Palm Base */}
          <path
            d="M216 320C214 305 218 295 226 295C232 295 236 305 234 320Z"
            fill="#ffffff"
          />

          {/* Index Finger & Thumb touching to create the 'O' of 'OK' */}
          <circle cx="230" cy="305" r="7.5" stroke="#0a0a10" strokeWidth="2.2" fill="#ffffff" />
          <circle cx="230" cy="305" r="4" fill="#583f8d" />

          {/* Three Upright Fingers (Middle, Ring, Pinky pointing gracefully upward) */}
          {/* Pinky */}
          <path
            d="M214 302V275C214 270 219 270 219 275V298"
            stroke="#0a0a10"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="#ffffff"
          />
          {/* Ring Finger */}
          <path
            d="M220 295V267C220 262 225 262 225 267V295"
            stroke="#0a0a10"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="#ffffff"
          />
          {/* Middle Finger */}
          <path
            d="M226 295V262C226 257 231 257 231 262V296"
            stroke="#0a0a10"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="#ffffff"
          />
        </g>
      </g>

      {/* ==================================================================== */}
      {/* 4. VERIFICATION CHECKMARK BADGE (Left of monitor)                    */}
      {/* ==================================================================== */}
      <g filter="url(#badgeShadow)">
        {/* White Oval Pill Capsule */}
        <rect
          x="170"
          y="318"
          width="74"
          height="48"
          rx="24"
          fill="#ffffff"
          stroke="#e0d6f5"
          strokeWidth="1.5"
        />
        {/* Circular Checkmark Badge */}
        <circle cx="194" cy="342" r="14" fill="#ffffff" stroke="#251845" strokeWidth="1.8" />
        <path
          d="M188 342L192 346L201 337"
          stroke="#251845"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* ==================================================================== */}
      {/* 5. PLAYFUL WAVY VIBRATION LINES (Framing monitor sides)              */}
      {/* ==================================================================== */}
      <g stroke={themeColor || "#6a55d3"} strokeWidth="2.2" strokeLinecap="round" opacity="0.35">
        {/* Left wavy line */}
        <path d="M175 425C185 420 190 435 200 428C210 422 215 435 225 428" />
        {/* Right wavy line across monitor bezel */}
        <path d="M440 375C450 380 455 365 465 372C475 380 480 365 490 372" />
        {/* Bottom right wave */}
        <path d="M420 485C430 490 435 475 445 482C455 490 460 478 470 482" />
      </g>

      {/* Subtle bottom decorative line */}
      <line x1="175" y1="535" x2="445" y2="535" stroke="#37265f" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />
    </svg>
  );
}
