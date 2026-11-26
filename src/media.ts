import hero from './assets/images/hero_evolvelabx_enterprise_1794432559006.webp';
import hospitality from './assets/images/hospitality_tech_showcase_1794432559717.webp';
import automation from './assets/images/ai_automation_workflow_1794432560100.webp';
import training from './assets/images/corporate_training_bootcamp_1794432560293.webp';
import software from './assets/images/software-design.webp';
import commerce from './assets/images/retail-commerce.webp';
import collaboration from './assets/images/community-collaboration.webp';
import heroSmall from './assets/images/hero-640.webp';
import hospitalitySmall from './assets/images/hospitality-640.webp';
import automationSmall from './assets/images/automation-640.webp';
import trainingSmall from './assets/images/training-640.webp';
import softwareSmall from './assets/images/software-640.webp';
import commerceSmall from './assets/images/commerce-640.webp';
import collaborationSmall from './assets/images/collaboration-640.webp';
import dimensions from './assets/images/dimensions';

export const images = { hero, hospitality, automation, training, software, commerce, collaboration };
const smallImages = { hero:heroSmall, hospitality:hospitalitySmall, automation:automationSmall, training:trainingSmall, software:softwareSmall, commerce:commerceSmall, collaboration:collaborationSmall };
const descriptions = {
  hero: 'Illustrative boardroom with connected workstations and a city view',
  hospitality: 'Illustrative hotel reception for connected guest services',
  automation: 'Illustrative workspace showing connected digital workflows',
  training: 'Illustrative practical technology workshop with laptops and a shared display',
  software: 'Illustrative software design workspace with application wireframes and paper prototypes',
  commerce: 'Illustrative shop counter with a digital storefront, barcode scanner and packed orders',
  collaboration: 'Illustrative team discussing a workflow using a laptop, tablet and paper plan',
};
export function getImageAsset(src:string) {
  const key=(Object.keys(images) as (keyof typeof images)[]).find(key=>images[key]===src);
  return key ? { ...dimensions[key], src, small:smallImages[key], alt:descriptions[key] } : undefined;
}
