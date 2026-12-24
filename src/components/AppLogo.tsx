import { useId } from "react";

interface AppLogoProps {
  className?: string;
  decorative?: boolean;
}

/**
 * Official emblem of «ارح عقلك واستفتي قلبك»:
 * Multi-page emerald-green open book with golden radiating rays from the center
 * and a luminous rose-pink heart at the core, set on a deep royal navy blue medallion.
 */
export function AppLogo({
  className = "h-10 w-10",
  decorative = true,
}: AppLogoProps) {
  const uid = useId().replace(/:/g, "");
  const navyBgId = `navy-${uid}`;
  const goldGlowId = `glow-${uid}`;
  const goldRayId = `ray-${uid}`;
  const greenBackId = `gback-${uid}`;
  const greenMidId = `gmid-${uid}`;
  const greenTopId = `gtop-${uid}`;
  const pinkHeartId = `heart-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "شعار تطبيق ارح عقلك واستفتي قلبك"}
    >
      <defs>
        <radialGradient id={navyBgId} cx="50%" cy="46%" r="60%">
          <stop offset="0%" stopColor="#123252" />
          <stop offset="100%" stopColor="#081B2E" />
        </radialGradient>
        <radialGradient id={goldGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5D77A" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={goldRayId}
          x1="60"
          y1="62"
          x2="60"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F7DC88" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient
          id={greenBackId}
          x1="16"
          y1="74"
          x2="104"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#115E38" />
          <stop offset="50%" stopColor="#198754" />
          <stop offset="100%" stopColor="#0F5132" />
        </linearGradient>
        <linearGradient
          id={greenMidId}
          x1="22"
          y1="62"
          x2="98"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E9E60" />
          <stop offset="100%" stopColor="#157347" />
        </linearGradient>
        <linearGradient
          id={greenTopId}
          x1="26"
          y1="56"
          x2="94"
          y2="84"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34C77B" />
          <stop offset="50%" stopColor="#22A966" />
          <stop offset="100%" stopColor="#198754" />
        </linearGradient>
        <linearGradient
          id={pinkHeartId}
          x1="60"
          y1="30"
          x2="60"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="45%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
      </defs>

      {/* Deep Royal Navy rounded frame with double gold trim */}
      <rect
        x="2"
        y="2"
        width="116"
        height="116"
        rx="26"
        fill={`url(#${navyBgId})`}
        stroke="#D4AF37"
        strokeWidth="2.5"
      />
      <rect
        x="7.5"
        y="7.5"
        width="105"
        height="105"
        rx="21"
        stroke="#E5C158"
        strokeOpacity="0.35"
        strokeWidth="1"
      />

      {/* Warm golden aura behind center */}
      <circle cx="60" cy="52" r="38" fill={`url(#${goldGlowId})`} />

      {/* Radiating golden rays from the center of the open book */}
      <g stroke={`url(#${goldRayId})`} strokeLinecap="round">
        <line x1="60" y1="54" x2="60" y2="14" strokeWidth="2.6" />
        <line x1="60" y1="54" x2="42" y2="18" strokeWidth="2.1" />
        <line x1="60" y1="54" x2="78" y2="18" strokeWidth="2.1" />
        <line x1="60" y1="54" x2="26" y2="29" strokeWidth="2" />
        <line x1="60" y1="54" x2="94" y2="29" strokeWidth="2" />
        <line x1="60" y1="54" x2="17" y2="44" strokeWidth="1.7" />
        <line x1="60" y1="54" x2="103" y2="44" strokeWidth="1.7" />
        <line
          x1="60"
          y1="54"
          x2="33"
          y2="22"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <line
          x1="60"
          y1="54"
          x2="87"
          y2="22"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <line
          x1="60"
          y1="54"
          x2="50"
          y2="15"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <line
          x1="60"
          y1="54"
          x2="70"
          y2="15"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
      </g>

      {/* Multi-page green open book — Layer 1: Outer dark green hardcover */}
      <path
        d="M15 73 C32 69, 47 73, 60 83 C73 73, 88 69, 105 73 L102 96 C86 92, 72 95, 60 103 C48 95, 34 92, 18 96 Z"
        fill={`url(#${greenBackId})`}
        stroke="#D4AF37"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Layer 2: Middle fanned emerald pages */}
      <path
        d="M19 67 C34 62, 48 67, 60 79 C72 67, 86 62, 101 67 L99 90 C85 85, 72 89, 60 97 C48 89, 35 85, 21 90 Z"
        fill={`url(#${greenMidId})`}
        stroke="#86EFAC"
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* Layer 3: Upper bright emerald open pages */}
      <path
        d="M24 61 C38 56, 50 61, 60 74 C70 61, 82 56, 96 61 L94 84 C82 79, 70 83, 60 92 C50 83, 38 79, 26 84 Z"
        fill={`url(#${greenTopId})`}
        stroke="#DCFCE7"
        strokeOpacity="0.65"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      {/* Inner page lines & golden spine crease to emphasize multiple pages */}
      <path
        d="M60 74 V102"
        stroke="#E5C158"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M32 68 C42 66, 50 69, 56 75 M32 74 C42 72, 50 75, 56 81 M88 68 C78 66, 70 69, 64 75 M88 74 C78 72, 70 75, 64 81"
        stroke="#DCFCE7"
        strokeOpacity="0.5"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Luminous Rose-Pink Heart centered above the book spine */}
      <path
        d="M60 64 C59 63.2, 42 52.8, 42 41.2 C42 34.4, 47.2 29.8, 53 29.8 C56.7 29.8, 59 31.8, 60 34.1 C61 31.8, 63.3 29.8, 67 29.8 C72.8 29.8, 78 34.4, 78 41.2 C78 52.8, 61 63.2, 60 64 Z"
        fill={`url(#${pinkHeartId})`}
        stroke="#FDE68A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Gentle glossy highlight on pink heart */}
      <path
        d="M48.5 38.5 C48.5 35.5, 51 33.8, 53.5 33.8"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
