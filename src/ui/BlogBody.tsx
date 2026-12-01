import { renderBlogBody } from '../../shared/blog-format.mjs';

export function BlogBody({ body, resolveImage }: { body: string; resolveImage?: (src: string) => string }) {
  return <div className="blog-formatted" dangerouslySetInnerHTML={{ __html:renderBlogBody(body,resolveImage) }}/>;
}
