// Visual assets. Real photography can be dropped in via PHOTOS (paths relative to
// index.html, e.g. 'assets/hero.jpg'); until then an architectural rendering is used.
export const PHOTOS = {
  hero: '', // e.g. 'assets/facility-exterior.jpg' – a licensed photo of a modern storage facility
};

// Architectural elevation of a modern Nordic storage building (SVG, no external assets).
export function facadeScene() {
  const doors = Array.from({ length: 6 }, (_, i) => {
    const x = 640 + i * 142, led = i === 1 || i === 4 ? '#E3B341' : '#3FA77A';
    return `<g>
      <rect x="${x - 6}" y="494" width="132" height="226" fill="#1C1D1B"/>
      <rect x="${x}" y="500" width="120" height="220" fill="url(#slat)"/>
      <rect x="${x}" y="500" width="120" height="220" fill="url(#doorShade)"/>
      <rect x="${x + 44}" y="470" width="32" height="6" rx="3" fill="#F3EFE4" opacity=".9"/>
      <circle cx="${x + 112}" cy="${485}" r="3" fill="${led}"/>
    </g>`;
  }).join('');
  const birch = (x, s) => `<g transform="translate(${x} 0) scale(${s} 1)">
      <rect x="-3" y="470" width="6" height="250" fill="#EEEDE7"/>
      <rect x="-3" y="520" width="6" height="4" fill="#4A4A44"/><rect x="-3" y="590" width="4" height="3" fill="#4A4A44"/><rect x="-1" y="650" width="4" height="3" fill="#4A4A44"/>
      <ellipse cx="0" cy="470" rx="44" ry="92" fill="#C9D3C2" opacity=".9"/>
      <ellipse cx="-12" cy="430" rx="30" ry="58" fill="#B9C6B1" opacity=".8"/></g>`;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" class="scene" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6ECE9"/><stop offset=".75" stop-color="#F4F4F0"/></linearGradient>
      <pattern id="clad" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="16" height="10" fill="#2A2B28"/><rect width="2" height="10" fill="#353632"/></pattern>
      <pattern id="timber" width="12" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#B48C63"/><rect width="2" height="10" fill="#A17A53"/><rect x="6" width="1" height="10" fill="#BE976E"/></pattern>
      <pattern id="slat" width="10" height="11" patternUnits="userSpaceOnUse"><rect width="10" height="11" fill="#DCDCD6"/><rect y="9" width="10" height="2" fill="#C8C8C1"/></pattern>
      <linearGradient id="doorShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".25" stop-color="#000" stop-opacity="0"/></linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6EBD3"/><stop offset="1" stop-color="#E2CFAA"/></linearGradient>
      <linearGradient id="refl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="shadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D1E1B" stop-opacity=".22"/><stop offset="1" stop-color="#1D1E1B" stop-opacity="0"/></linearGradient>
      <linearGradient id="eave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <path d="M0 560 L180 470 L300 505 L470 400 L620 470 L760 430 L940 500 L1120 410 L1300 480 L1460 440 L1600 500 V720 H0Z" fill="#DCE2DE"/>
    <path d="M0 610 L240 560 L420 590 L640 545 L900 590 L1160 550 L1400 590 L1600 560 V720 H0Z" fill="#D2D9D3"/>
    <rect y="720" width="1600" height="180" fill="#E9E8E2"/>
    <rect y="760" width="1600" height="140" fill="#E1E0D9"/>
    <rect y="756" width="1600" height="4" fill="#D3D2CB"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${60 + i * 200}" y="828" width="90" height="5" fill="#F2F1EC"/>`).join('')}
    ${birch(92, 1)}${birch(1540, 0.85)}
    <rect x="180" y="720" width="1340" height="40" fill="url(#shadow)"/>
    <rect x="560" y="388" width="960" height="332" fill="url(#clad)"/>
    <rect x="180" y="330" width="390" height="390" fill="url(#timber)"/>
    <rect x="170" y="318" width="410" height="14" fill="#1C1D1B"/>
    <rect x="550" y="376" width="980" height="14" fill="#1C1D1B"/>
    <rect x="560" y="390" width="960" height="26" fill="url(#eave)"/>
    <rect x="180" y="332" width="390" height="20" fill="url(#eave)"/>
    <rect x="236" y="438" width="276" height="282" fill="#1C1D1B"/>
    <rect x="244" y="446" width="260" height="274" fill="url(#glass)"/>
    <rect x="244" y="446" width="260" height="274" fill="url(#refl)" transform="skewX(-12) translate(80 0)" opacity=".6"/>
    <rect x="370" y="446" width="4" height="274" fill="#1C1D1B"/>
    <rect x="244" y="540" width="260" height="3" fill="#1C1D1B"/>
    <rect x="292" y="600" width="44" height="120" fill="#D8C49C" opacity=".6"/>
    <rect x="400" y="586" width="70" height="8" fill="#9C8662" opacity=".5"/>
    <rect x="236" y="392" width="52" height="24" rx="2" fill="#1C1D1B"/>
    <path d="M250 409 h24 M250 401 h24" stroke="#F1EEE4" stroke-width="2.4"/>
    ${doors}
    <rect x="560" y="720" width="960" height="6" fill="#20211E"/>
    <rect x="180" y="720" width="380" height="6" fill="#20211E"/>
  </svg>`;
}
