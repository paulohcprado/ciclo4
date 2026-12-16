interface Ciclo4LogoProps {
  size?: number;
  className?: string;
}

/**
 * Logo vetorial do Ciclo4 remetendo ao ciclo contínuo PDCA/PDSA em 4 etapas.
 */
export function Ciclo4Logo({ size = 36, className = "" }: Ciclo4LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Ciclo4 PDCA"
    >
      <rect width="48" height="48" rx="14" fill="#0F172A" />
      {/* 4 Arcos do Ciclo PDCA com setas direcionais */}
      {/* P - Plan (Topo-Direita) */}
      <path
        d="M25.5 9.5C32.5 10.2 38 15.8 38.6 22.8"
        stroke="#3B82F6"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M36 20.6L38.7 23.4L41 20.3"
        stroke="#3B82F6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* D - Do (Base-Direita) */}
      <path
        d="M38.5 26.8C37.5 33.6 32 38.7 25 39.2"
        stroke="#0EA5E9"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M27.3 36.6L24.5 39.2L27.5 41.5"
        stroke="#0EA5E9"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* C/S - Check / Study (Base-Esquerda) */}
      <path
        d="M21.2 39C14.3 37.9 9.3 32.1 9.1 25.1"
        stroke="#10B981"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M11.6 27.4L9.1 24.5L6.8 27.5"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* A - Act (Topo-Esquerda) */}
      <path
        d="M9.5 21.3C10.6 14.5 16.2 9.6 23.1 9.4"
        stroke="#6366F1"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M20.8 11.9L23.7 9.4L20.7 7.1"
        stroke="#6366F1"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Núcleo "4" representando as 4 semanas */}
      <path
        d="M25.8 30.5V26.7H18.8V24.6L25 16.5H28.3V24.5H30.2V26.7H28.3V30.5H25.8ZM21.4 24.5H25.8V18.9L21.4 24.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
