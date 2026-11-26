import { ArrowUpRight, Plus } from 'lucide-react';
import workshop from '../assets/images/programs/training.webp';
import founders from '../assets/images/programs/startup.webp';
import { images } from '../media';
import { EditorialImage } from './EditorialImage';
import { SiteLink as Link } from './SiteLink';

const features = [
  {
    id: 'training',
    title: 'Training for your team',
    text: 'Learn to use AI, spreadsheets and new software through hands-on workshops. We use tasks your team does at work.',
    image: workshop,
    width: 1200,
    height: 675,
    link: '/solutions',
    action: 'Explore team training',
  },
  {
    id: 'programs',
    title: 'Programs & projects',
    text: 'Explore sample programs for founders, hands-on AI sessions and research on how businesses use technology.',
    image: founders,
    width: 960,
    height: 540,
    link: '/services',
    action: 'Explore our programs',
  },
];

const questions = [
  {
    question: 'Can you fix or add features to my website?',
    answer: 'Yes. We can fix bugs, add features or help you choose tools that work with your site. Tell us what you need, and we’ll review what you have before we suggest a plan.',
  },
  {
    question: 'Can new software work with tools we already use?',
    answer: 'Often, yes. We check how your tools share data and what access they allow. Then we explain what can connect and where you may need a different approach.',
  },
  {
    question: 'Do you train teams online?',
    answer: 'Yes. We run live online workshops and can arrange on-site training. We plan the sessions around the tools your team uses and the work they need to do.',
  },
  {
    question: 'How do we get started?',
    answer: 'Tell us what you want to fix, build or teach your team. We’ll ask a few questions, then discuss what the work would include and how long it might take.',
  },
];

export function HomeExplore() {
  return <>
    <div className="section container home-offerings">
      {features.map(({ id, title, text, image, width, height, link, action }) =>
        <section className="home-offering" id={`home-${id}`} aria-labelledby={`home-${id}-title`} key={id}>
          <img src={image} alt="" width={width} height={height} loading="lazy" decoding="async" />
          <div className="home-offering-copy">
            <h2 id={`home-${id}-title`}>{title}</h2>
            <p>{text}</p>
            <Link to={link} className="button primary">{action} <ArrowUpRight aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </div>

    <section className="container home-about" id="home-about" aria-labelledby="home-about-title">
      <div className="home-about-copy">
        <h2 id="home-about-title">About Evolvelabx</h2>
        <p>We help businesses in Nigeria and beyond build better websites, fix everyday problems with software, and teach their teams to use new tools.</p>
        <Link to="/about" className="text-link">Get in touch <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </div>
      <EditorialImage src={images.collaboration} sizes="(min-width: 900px) 42vw, calc(100vw - 80px)" />
    </section>

    <section className="section container home-faq" id="faq" aria-labelledby="home-faq-title">
      <h2 id="home-faq-title">Frequently asked questions</h2>
      <div className="home-faq-items">
        {questions.map(({ question, answer }) => <details name="home-faq" key={question}>
          <summary><span>{question}</span><Plus size={20} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>
  </>;
}
