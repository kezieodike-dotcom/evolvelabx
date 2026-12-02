import { getImageAsset } from '../media';
type Props = { src:string; alt?:string; sizes?:string; className?:string };
export function EditorialImage({src,alt,sizes='(min-width: 900px) 60vw, calc(100vw - 40px)',className}:Props) {
  const asset=getImageAsset(src);
  return <img src={src} srcSet={asset?`${asset.small} 640w, ${src} ${asset.width}w`:undefined} sizes={sizes} width={asset?.width} height={asset?.height} alt={alt ?? asset?.alt ?? 'Illustrative technology scene'} className={className} loading="lazy" decoding="async"/>;
}
