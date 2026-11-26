const illustrations = {
  consulting: <>
    <path d="M44 82C67 44 97 44 116 66s49 26 82-33" strokeDasharray="4 6" opacity=".45" />
    <circle cx="121" cy="54" r="32" fill="white" fillOpacity=".65" />
    <circle cx="121" cy="54" r="25" opacity=".35" />
    <path d="m135 40-8 20-20 8 8-20 20-8Z" fill="currentColor" fillOpacity=".16" />
    <path d="m115 48 12 12m-6-37v5m0 52v5m-31-31h5m52 0h5" />
    <circle cx="47" cy="82" r="5" fill="white" />
    <circle cx="198" cy="33" r="5" fill="white" />
  </>,
  software: <>
    <rect x="58" y="24" width="125" height="67" rx="9" fill="white" fillOpacity=".65" />
    <path d="M58 41h125M67 33h1m7 0h1m7 0h1" />
    <path d="m103 54-10 9 10 9m34-18 10 9-10 9m-11-22-11 26" />
    <path d="M44 62v13m-7-6h14m148-41v13m-7-6h14" opacity=".5" />
  </>,
  automation: <>
    <path d="M52 55h29m29 0h18m0 0v-24h25m-25 24v24h25" />
    <circle cx="50" cy="55" r="10" fill="white" fillOpacity=".7" />
    <rect x="80" y="42" width="30" height="26" rx="6" fill="white" fillOpacity=".65" />
    <rect x="153" y="21" width="41" height="21" rx="5" fill="white" fillOpacity=".65" />
    <rect x="153" y="69" width="41" height="21" rx="5" fill="white" fillOpacity=".65" />
    <path d="m91 56 3 3 6-8m65-20h15m-15 48h15" />
    <path d="M62 23v11m-6-5h12m143 21v11m-6-5h12" opacity=".5" />
  </>,
  training: <>
    <path d="M120 33c-16-10-32-12-49-7v52c17-5 33-3 49 7 16-10 32-12 49-7V26c-17-5-33-3-49 7Z" fill="white" fillOpacity=".65" />
    <path d="M120 33v52m-38-42c9-1 17 0 26 4m-26 9c9-1 17 0 26 4m24-13c9-4 17-5 26-4m-26 17c9-4 17-5 26-4" />
    <path d="M62 37v48c20-4 38 0 58 11 20-11 38-15 58-11V37M46 26v14m-7-7h14m143 29v14m-7-7h14" opacity=".5" />
  </>,
  websites: <>
    <rect x="48" y="24" width="126" height="65" rx="8" fill="white" fillOpacity=".65" />
    <path d="M48 40h126M57 32h1m6 0h1m6 0h1" />
    <rect x="61" y="50" width="49" height="25" rx="3" fill="currentColor" fillOpacity=".15" />
    <path d="M120 54h39m-39 8h25m-25 8h30" opacity=".6" />
    <rect x="154" y="50" width="35" height="48" rx="6" fill="white" />
    <path d="M155 59h33m-25 13h17m-17 6h12m-17 10h24" />
  </>,
};

export type CapabilitySlug = keyof typeof illustrations;

export function isCapabilitySlug(slug: string): slug is CapabilitySlug {
  return Object.hasOwn(illustrations, slug);
}

export function CapabilityIllustration({ slug }: { slug: CapabilitySlug }) {
  return <span className="capability-art" aria-hidden="true">
    <svg viewBox="0 0 240 112" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 56h204M120 14v84" opacity=".13" />
      <circle cx="120" cy="56" r="45" fill="currentColor" fillOpacity=".05" strokeOpacity=".14" />
      {illustrations[slug]}
    </svg>
  </span>;
}
