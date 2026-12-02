import { useState } from 'react';
import { ArrowUpRight, ClipboardCheck, FileUp, GraduationCap, Package, ReceiptText, UsersRound } from 'lucide-react';
import { schoolProjectPreviews } from '../../shared/projects.mjs';

const icons = {
  'parent-portal': UsersRound,
  results: FileUp,
  bursary: ReceiptText,
  'school-inventory': Package,
  attendance: ClipboardCheck,
  admissions: GraduationCap,
};

export function SchoolProjectPreviews() {
  const [selected, setSelected] = useState<(typeof schoolProjectPreviews)[number]>(schoolProjectPreviews[0]);
  const image = `/media/project-previews/school/${selected.id}.webp`;

  return <div className="school-project-previews">
    <div className="school-module-picker" role="group" aria-label="School software modules">
      {schoolProjectPreviews.map(module => {
        const Icon = icons[module.id];
        return <button key={module.id} type="button" className="school-module-option" data-module={module.id}
          aria-pressed={selected.id === module.id} aria-controls="school-module-preview" onClick={() => setSelected(module)}>
          <span className="school-module-icon"><Icon size={19} aria-hidden="true" /></span>
          <span>{module.title}</span>
        </button>;
      })}
    </div>
    <figure className="project-preview school-module-preview" id="school-module-preview">
      <a href={image} target="_blank" rel="noreferrer" aria-label={`Open ${selected.title.toLowerCase()} preview in a new tab`}>
        <img src={image} width={960} height={560} alt={`${selected.title} concept for a school`} loading="lazy" decoding="async" />
        <span className="project-preview-expand"><ArrowUpRight size={18} aria-hidden="true" /></span>
      </a>
      <figcaption aria-live="polite">
        <h3>{selected.title}</h3>
        <p>{selected.description}</p>
      </figcaption>
    </figure>
  </div>;
}
