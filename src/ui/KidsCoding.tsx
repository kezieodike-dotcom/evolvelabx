import { useState } from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { KidsVideoGallery } from './KidsVideoGallery';
import familiesImage from '../assets/images/community-collaboration.webp';
import schoolsImage from '../assets/images/industries/education.webp';
import youthImage from '../assets/images/corporate_training_bootcamp_1794432560293.webp';
import { kidsCodingPath } from '../../shared/training.mjs';
import { projectContact } from '../../shared/project-plans.mjs';
import { SiteLink } from './SiteLink';
import './kids-coding.css';

const message = 'Hello Evolve! I’d like to discuss a coding and digital creation class for children. Could we plan a session?';
const consultation = `https://wa.me/${projectContact.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

function ConsultationLink() {
  return <a className="button primary" href={consultation}>
    <MessageCircle size={18} aria-hidden="true" /> Consult us on WhatsApp
  </a>;
}

export function KidsCodingIntro() {
  return <section className="section kids-intro" aria-labelledby="kids-intro-title">
    <div className="container kids-split">
      <div className="kids-copy">
        <h2 id="kids-intro-title">Coding classes for kids</h2>
        <p>Build a moon game or direct a miniature movie. Hands-on sessions for families, schools, and youth groups.</p>
        <SiteLink to={kidsCodingPath} className="button primary" aria-label="Learn more about coding classes for kids">
          Learn more <ArrowUpRight size={18} aria-hidden="true" />
        </SiteLink>
      </div>
      <img className="kids-studio-art" src="/media/kids-studio/moon-game.svg" alt="An illustrated handheld game with a little astronaut exploring the moon" width={640} height={420} loading="lazy" />
    </div>
  </section>;
}

const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].join('');
const colors = ['#f28666', '#70a9e1', '#e2b84f'];
const missions = [
  { prompt: "Change the heart to blue", hint: "heartColor = 'blue'", check: /heartColor\s*=\s*['"]blue['"]/i },
  { prompt: "Make the heart bigger", hint: 'heartSize = 9', check: /heartSize\s*=\s*9\b/i },
  { prompt: "Add a sparkle", hint: "sparkle = 'yes'", check: /sparkle\s*=\s*['"]yes['"]/i },
];
function PixelProject() {
  const [code, setCode] = useState('');
  const [level, setLevel] = useState(0);
  const [effect, setEffect] = useState({ color: colors[0], size: 7, sparkle: false });
  const completed = level === missions.length;
  function runCode() {
    if (!missions[level]?.check.test(code)) return;
    if (level === 0) setEffect(value => ({ ...value, color: colors[1] }));
    if (level === 1) setEffect(value => ({ ...value, size: 9 }));
    if (level === 2) setEffect(value => ({ ...value, sparkle: true }));
    setLevel(value => value + 1);
    setCode('');
  }
  return <figure className="kids-project">
    <figcaption><span>CODE QUEST</span><span>Level {Math.min(level + 1, missions.length)} / {missions.length}</span></figcaption>
    <div className="kids-canvas" aria-label="Your pixel game">
      <div className="kids-pixels" style={{ width: `min(${effect.size * 6.3}%, 11rem)`, '--heart-color': effect.color } as React.CSSProperties}>
        {Array.from(heart, (pixel, index) => <span key={index} className={pixel === '1' ? 'filled' : undefined} />)}
      </div>
      {effect.sparkle && <span className="kids-sparkle" aria-hidden="true">✦</span>}
    </div>
    <div className="kids-code-editor">
      <label htmlFor="kids-code-input">{completed ? 'YOU DID IT! Unlock your next project with us.' : missions[level].prompt}</label>
      {!completed && <><code>Try: {missions[level].hint}</code>
        <textarea id="kids-code-input" rows={2} value={code} onChange={event => setCode(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-label="Type your JavaScript instruction" />
        <button type="button" onClick={runCode}>Run code →</button></>}
      {completed && <a href={consultation} className="kids-register-link">Join a class on WhatsApp <ArrowUpRight size={17} /></a>}
      {level > 0 && !completed && <span role="status" className="kids-level-success">Magic! Level {level} complete.</span>}
    </div>
  </figure>;
}

const filmSteps = [
  { art: 'storyboard', title: 'Sketch the story' },
  { art: 'voice', title: 'Give it a voice' },
  { art: 'edit', title: 'Cut a YouTube Short' },
];

const parentQuestions = [
  ['Does my child need coding experience?', 'Beginners start with a working example. Returning coders can design their own features.'],
  ['Will children need a public YouTube or AI account?', 'No. An instructor can demonstrate the tools. Videos can stay private, and adults decide whether to publish.'],
  ['What ages can join?', 'Share the ages and experience in your group. We’ll recommend an age-appropriate activity and group size for the session.'],
  ['Does each learner need a computer?', 'Tell us what devices your school or group can provide. We’ll help plan an activity that fits your available equipment.'],
  ['Can you visit our school or organization?', 'Yes. Message us with your location, group size, and preferred dates to plan an on-site session or club.'],
  ['Do you run holiday coding camps?', 'Contact us with your preferred dates and age groups so we can discuss a camp or a series of classes.'],
  ['Will AI create all the videos for learners?', 'AI can help brainstorm or animate. Learners plan, edit, check, and make the creative choices themselves.'],
  ['How do we discuss price and dates?', 'WhatsApp us the ages, group size, devices, location, and a few preferred dates. We’ll talk through the format and quote.'],
];

export function KidsCodingPage() {
  const [showAllQuestions, setShowAllQuestions] = useState(false);

  return <article className="kids-page">
    <section className="section kids-intro" data-page-hero aria-labelledby="kids-title">
      <div className="container kids-split">
        <div className="kids-copy">
          <h1 id="kids-title">Coding and digital creation for kids</h1>
          <p>Code a game in JavaScript. Animate a character. Make a YouTube Short with a story of your own.</p>
          <div className="kids-hero-actions"><ConsultationLink /><a className="text-link" href="#kids-videos">Watch the lessons ↓</a></div>
        </div>
        <img className="kids-studio-art" src="/media/kids-studio/moon-game.svg" width={640} height={420}
          alt="A handheld game showing a pixel astronaut on a lavender moon" fetchPriority="high" />
      </div>
    </section>

    <section className="section container" aria-labelledby="kids-projects-title">
      <h2 id="kids-projects-title">Make a YouTube Short with AI</h2>
      <ol className="kids-projects">{filmSteps.map(({ art, title }) => <li key={art}>
        <img src={`/media/kids-studio/${art}.svg`} width={360} height={230} alt="" loading="lazy" />
        <h3>{title}</h3>
      </li>)}</ol>
    </section>

    <KidsVideoGallery />

    <section className="section container kids-split kids-code-section" aria-labelledby="kids-code-title">
      <div className="kids-copy"><h2 id="kids-code-title">Try a line of JavaScript</h2>
        <p>Type your first line. Press Run and watch your code change the game.</p>
      </div>
      <PixelProject />
    </section>

    <section className="section kids-formats" aria-labelledby="kids-formats-title">
      <div className="container kids-split">
        <h2 id="kids-formats-title">Plan a class for your learners</h2>
        <ul className="kids-audiences">
          <li><img src={familiesImage} alt="A family collaborating around a laptop" width="960" height="640"/><h3>Families</h3><p>Creative projects matched to your child.</p></li>
          <li><img src={schoolsImage} alt="Students learning together in a classroom" width="960" height="576"/><h3>Schools & clubs</h3><p>Practical coding and video sessions.</p></li>
          <li><img src={youthImage} alt="Young people taking part in a digital skills workshop" width="1200" height="800"/><h3>Youth groups</h3><p>Make something together around your ideas.</p></li>
        </ul>
      </div>
    </section>

    <section className="section kids-questions" aria-labelledby="kids-questions-title">
      <div className="container kids-faq-layout">
        <div className="kids-faq-intro">
          <h2 id="kids-questions-title">Parents’ questions</h2>
          <p>Classes, equipment, and getting started.</p>
        </div>
        <div className="kids-faq-list">
          {parentQuestions.slice(0, showAllQuestions ? parentQuestions.length : 4).map(([question, answer]) => <details key={question} name="kids-faq">
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>)}
          {parentQuestions.length > 4 && <button type="button" className="kids-faq-more"
            aria-expanded={showAllQuestions} onClick={() => setShowAllQuestions(value => !value)}>
            {showAllQuestions ? 'Show fewer questions' : 'View more questions'}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>}
        </div>
      </div>
    </section>

    <section className="section kids-closing" aria-labelledby="kids-closing-title">
      <div className="container kids-split">
        <div><h2 id="kids-closing-title">What would your learners like to make?</h2>
          <p>Plan a first project for your family, school, or youth group.</p></div>
        <ConsultationLink />
      </div>
    </section>
  </article>;
}
