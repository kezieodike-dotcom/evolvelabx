import { ChevronDown } from 'lucide-react';

const posts = [
  {
    title: 'What should you fix on your website first?',
    summary: 'Start with the task your visitors came to do.',
    paragraphs: [
      'Try to book a service, fill out a form or make a purchase on your phone. Write down every point where you have to stop, guess or start over. Ask someone who has never used the site to do the same task.',
      'Fix the issue that keeps people from finishing. That might mean adding clear prices, fixing a broken form or making the checkout easier to find. Run the same test after the change to see if it helped.',
    ],
  },
  {
    title: 'Where should AI fit into your workflow?',
    summary: 'Pick one repeat task with clear rules and a person who can check the result.',
    paragraphs: [
      'Take a task like sorting support requests. List the categories your team already uses, then test the AI on a set of examples with personal information removed. Compare its suggestions with the labels your team picked.',
      'Decide who reviews uncertain results and what to do when the tool makes a mistake. Measure the time your team spends reviewing and correcting results before you use it for more tasks.',
    ],
  },
  {
    title: 'How to train your team on new software',
    summary: 'Use real work to show people how the new tool fits their job.',
    paragraphs: [
      'Pick one task each role does often. For a stock team, that might be recording a delivery. Set up a few practice records and let everyone complete the task from start to finish during training.',
      'Write a short guide with the steps and who to ask for help. Check in after the first week and use the questions people bring you to improve the guide or plan a follow-up session.',
    ],
  },
];

export function BlogPage() {
  return <>
    <section className="page-hero programs-hero">
      <div className="container">
        <h1>Blog</h1>
        <p>Practical guides on websites, AI and training your team.</p>
      </div>
    </section>
    <section className="section container blog-posts" aria-label="Blog posts">
      {posts.map(({ title, summary, paragraphs }) => <article key={title}>
        <h2>{title}</h2>
        <p>{summary}</p>
        <details className="activity-details">
          <summary>Read article <ChevronDown size={16} aria-hidden="true" /></summary>
          {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </details>
      </article>)}
    </section>
  </>;
}
