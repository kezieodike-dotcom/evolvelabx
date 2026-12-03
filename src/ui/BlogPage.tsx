import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { blogPath, blogPresentation } from '../../shared/blog.mjs';
import type { Content } from '../content';
import { BlogBody } from './BlogBody';
import { SiteLink } from './SiteLink';
import './editorial.css';

export function BlogCards({ posts, scroll = false }: { posts: Content[]; scroll?: boolean }) {
  return <div className={scroll ? 'editorial-grid editorial-scroll' : 'editorial-grid'}>
    {posts.map(({ slug, title, summary, fields }) => {
      const { photo, topic } = blogPresentation(slug);
      return <article key={slug} id={slug} tabIndex={-1} className="editorial-card">
        <SiteLink to={blogPath(slug)}>
          <img src={fields?.coverImage || photo} alt="" width={1200} height={630} loading="lazy" decoding="async" />
          <div className="editorial-card-copy">
            {topic && <span className="eyebrow">{topic}</span>}
            <h3>{title}</h3>
            <p>{summary}</p>
            <span className="editorial-card-link">Read article <ArrowUpRight size={16} aria-hidden="true" /></span>
          </div>
        </SiteLink>
      </article>;
    })}
  </div>;
}

export function HomeBlog({ posts }: { posts: Content[] }) {
  if (!posts.length) return null;
  return <section className="section container" aria-labelledby="home-blog-title">
    <div className="section-top">
      <h2 id="home-blog-title">From the blog</h2>
      <SiteLink to="/blog" className="text-link">View all articles <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>
    </div>
    <BlogCards posts={posts.slice(0, 3)} />
  </section>;
}

export function BlogPage({ posts }: { posts: Content[] }) {
  return <>
    <section className="page-hero programs-hero"><div className="container">
      <h1>Blog</h1>
      <p>Practical guides on websites, AI, and software for your team.</p>
    </div></section>
    <section className="section container" aria-labelledby="blog-posts-title">
      <div className="section-top"><h2 id="blog-posts-title">All articles</h2></div>
      {posts.length ? <BlogCards posts={posts} /> : <p>No articles are published yet.</p>}
    </section>
  </>;
}

export function BlogArticle({ post, posts }: { post: Content; posts: Content[] }) {
  const { photo, topic, related } = blogPresentation(post.slug);
  const otherPosts = posts.filter(item => item.slug !== post.slug).slice(0, 3);
  return <>
    <article className="section container blog-article">
      <div className="blog-article-heading">
        <SiteLink to="/blog" className="text-link"><ArrowLeft size={17} aria-hidden="true" /> All articles</SiteLink>
        {topic && <span className="eyebrow">{topic}</span>}
        <h1>{post.title}</h1>
        <p>{post.summary}</p>
        <span className="blog-article-credit">By Evolvelabx</span>
      </div>
      <img data-page-hero className="blog-article-cover" src={post.fields?.coverImage || photo} alt={post.fields?.coverAlt || ''} width={1200} height={630} fetchPriority="high" />
      <div className="blog-article-body">
        <BlogBody body={post.body} />
        {related && <SiteLink className="text-link" to={related.path}>{related.label} <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>}
      </div>
    </article>
    {otherPosts.length > 0 && <section className="section container blog-related" aria-labelledby="blog-related-title">
      <div className="section-top"><h2 id="blog-related-title">More from the blog</h2></div>
      <BlogCards posts={otherPosts} scroll />
    </section>}
  </>;
}
