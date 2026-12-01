import { articleBlocks } from '../../shared/blog.mjs';

export function ArticleBody({ body }: { body: string }) {
  return <>{articleBlocks(body).map(({ tag: Tag, text }, index) => <Tag key={index}>{text}</Tag>)}</>;
}
