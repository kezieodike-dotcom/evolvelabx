export function Brand({ surface = 'light' }: { surface?: 'light' | 'dark' }) {
  return <img className="brand" src={`/brand/evolve-on-${surface}.webp`}
    alt="Evolvelabx" width={640} height={164} />;
}
