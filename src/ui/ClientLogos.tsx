import edutu from '../assets/images/clients/edutu.webp';
import cresciva from '../assets/images/clients/cresciva.svg';
import top100 from '../assets/images/clients/top100-africa-future-leaders.webp';
import xum from '../assets/images/clients/xum-ai.webp';

const companies = [
  { name: 'Edutu', image: edutu, width: 120, height: 120, href: 'https://www.edutu.org/' },
  { name: 'Cresciva', image: cresciva, width: 512, height: 512 },
  { name: 'Top100 Africa Future Leaders', image: top100, width: 384, height: 89, href: 'https://www.top100afl.com/', wordmark: true },
  { name: 'XUM AI', image: xum, width: 120, height: 120, href: 'https://www.xumai.app/' },
];

export function ClientLogos({ selected }: { selected?: string[] } = {}) {
  const visible = companies.filter(company => !selected || selected.includes(company.name));
  if (!visible.length) return null;
  return <section className="home-clients" aria-labelledby="home-clients-title">
    <div className="container home-clients-heading">
      <h2 id="home-clients-title">Companies we have worked for</h2>
    </div>
    <div className="client-marquee">
      <div className="client-marquee-track">
        {[false, true].map(duplicate => <ul className="home-client-logos" key={String(duplicate)} aria-hidden={duplicate || undefined}>
          {visible.map(({ name, image, width, height, href, wordmark }) => {
            const logo = <>
              <img className={wordmark ? 'client-wordmark' : undefined} src={image} width={width} height={height}
                alt={wordmark ? name : ''} loading="lazy" />
              {!wordmark && name}
            </>;
            return <li key={name}>{href
              ? <a href={href} tabIndex={duplicate ? -1 : undefined}>{logo}</a>
              : <span>{logo}</span>}
            </li>;
          })}
        </ul>)}
      </div>
    </div>
  </section>;
}
