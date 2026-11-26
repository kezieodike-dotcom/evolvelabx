import { ArrowRight } from 'lucide-react';
import { images, steps, stepDetails } from '../content';
import type { EnquiryOptions } from './Enquiry';
import { ConsultationCTA } from './ConsultationCTA';
import { EditorialImage } from './EditorialImage';

export function AboutPage({open}:{open:(options?:EnquiryOptions)=>void}) {
  return <>
    <section className="page-hero container"><span className="eyebrow">ABOUT EVOLVELABX</span><h1>Technology is the tool. Your business is the focus.</h1><p>We advise, build, automate and enable. A practical approach to helping organizations turn technology into a useful part of everyday work.</p></section>
    <section className="about-statement container">
      <figure><EditorialImage src={images.collaboration} sizes="(min-width: 1440px) 600px, (min-width: 900px) 42vw, calc(100vw - 40px)"/><figcaption>Illustrative collaboration scene.</figcaption></figure>
      <div><span className="eyebrow">OUR POINT OF VIEW</span><h2>A good solution connects the whole picture.</h2><p>Strategy without implementation stays on paper. Software without adoption leaves people behind. We bring consulting, engineering, automation and training into one connected journey.</p><p>Our focus is on understanding business challenges, designing practical solutions and helping the people who use them move forward with confidence.</p></div>
    </section>
    <section className="approach-section section" id="approach"><div className="container"><div className="section-title"><span className="eyebrow">HOW WE WORK</span><h2>Discover. Design. Build. Train. Improve.</h2></div><div className="steps">{steps.map((step,index)=><div key={step}><div className="step-number">0{index+1}<ArrowRight size={16}/></div><h3>{step}</h3><p>{stepDetails[index]}</p></div>)}</div></div></section>
    <section className="section container"><div className="section-title"><span className="eyebrow">WHAT GUIDES US</span><h2>Clear thinking. Thoughtful delivery.</h2></div><div className="values-grid">{[['Business before buzzwords','We start with what your organization needs to achieve.'],['People before complexity','We make usability, training and adoption part of the plan.'],['Partnership beyond launch','We agree how your systems will be supported and improved.']].map(([title,text])=><div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div></section>
    <ConsultationCTA open={open}/>
  </>;
}
