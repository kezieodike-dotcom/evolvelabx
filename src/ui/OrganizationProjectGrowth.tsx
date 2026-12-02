import { Check, Search, TrendingUp, UsersRound } from 'lucide-react';
import { organizationPriorities } from '../../shared/projects.mjs';

const examples = {
  search: {
    Icon: Search,
    title: 'Search performance',
    column: 'Page',
    label: 'Clicks',
    rows: [
      { title: 'IT support in Lagos', detail: 'Average search position 6.2', value: '186' },
      { title: 'Managed IT services', detail: 'Average search position 8.4', value: '94' },
      { title: 'Office network setup', detail: 'Average search position 11.7', value: '61' },
    ],
  },
  sales: {
    Icon: TrendingUp,
    title: 'Sales pipeline',
    column: 'Stage',
    label: 'Deals',
    rows: [
      { title: 'New enquiries', detail: 'Assign an owner', value: '24' },
      { title: 'Quotes sent', detail: 'Follow up', value: '11' },
      { title: 'Won', detail: '₦1.8m in signed deals', value: '6' },
    ],
  },
  team: {
    Icon: UsersRound,
    title: 'Team priorities',
    column: 'Task',
    label: 'Status',
    rows: [
      { title: 'Approve pricing', detail: 'Maya · Today', value: 'Waiting' },
      { title: 'Send revised quote', detail: 'Tunde · Tomorrow', value: 'In progress' },
      { title: 'Review landing page', detail: 'Ada · Friday', value: 'Scheduled' },
    ],
  },
};

export function OrganizationProjectGrowth() {
  return <div className="organization-priorities">
    {organizationPriorities.map(({ id, title, description, features }) => {
      const { Icon, title: exampleTitle, column, label, rows } = examples[id];
      return <section key={id} className="organization-priority" data-priority={id} aria-labelledby={`company-${id}`}>
        <div className="organization-priority-copy">
          <span className="organization-priority-icon"><Icon size={22} aria-hidden="true" /></span>
          <h3 id={`company-${id}`}>{title}</h3>
          <p>{description}</p>
          <ul>
            {features.map(feature => <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>)}
          </ul>
        </div>
        <figure className="organization-priority-example">
          <figcaption id={`company-${id}-example`}><strong>{exampleTitle}</strong><span>Sample data</span></figcaption>
          <table aria-labelledby={`company-${id}-example`}>
            <thead><tr><th scope="col">{column}</th><th scope="col">{label}</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.title}>
              <th scope="row"><strong>{row.title}</strong><span>{row.detail}</span></th>
              <td><span>{row.value}</span></td>
            </tr>)}</tbody>
          </table>
        </figure>
      </section>;
    })}
  </div>;
}
