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

export type SchoolModuleId = (typeof schoolProjectPreviews)[number]['id'];

export function SchoolProjectPreviews({ selectedId, onSelect }: { selectedId: SchoolModuleId; onSelect: (id: SchoolModuleId) => void }) {
  const selected = schoolProjectPreviews.find(module => module.id === selectedId)!;
  const image = `/media/project-previews/school/${selected.id}.webp`;

  return <div className="school-project-previews">
    <div className="school-module-picker" role="group" aria-label="School software modules">
      {schoolProjectPreviews.map(module => {
        const Icon = icons[module.id];
        return <button key={module.id} type="button" className="school-module-option" data-module={module.id}
          aria-pressed={selected.id === module.id} aria-controls="school-module-preview" onClick={() => onSelect(module.id)}>
          <span className="school-module-icon"><Icon size={19} aria-hidden="true" /></span>
          <span>{module.title}</span>
        </button>;
      })}
    </div>
    <figure className="project-preview school-module-preview" id="school-module-preview" tabIndex={-1}>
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
