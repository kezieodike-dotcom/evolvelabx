import { blogPosts } from '../shared/blog.mjs';
import type { Content } from './content';

export const blogContent: Content[] = blogPosts.map(post => ({ ...post, kind: 'blog' }));
