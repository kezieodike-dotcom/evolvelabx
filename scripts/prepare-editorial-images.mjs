import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const [software, commerce, collaboration] = process.argv.slice(2);
if(!software || !commerce || !collaboration) throw new Error('Pass the three generated PNG paths: software, commerce, collaboration.');
const directory=resolve('src/assets/images');
const sources={
  hero:'hero_evolvelabx_enterprise_1794432559006.webp',
  hospitality:'hospitality_tech_showcase_1794432559717.webp',
  automation:'ai_automation_workflow_1794432560100.webp',
  training:'corporate_training_bootcamp_1794432560293.webp',
  software:'software-design.webp', commerce:'retail-commerce.webp', collaboration:'community-collaboration.webp'
};
for(const [key,path] of Object.entries({software,commerce,collaboration})) {
  await sharp(await readFile(path)).resize({width:1280,withoutEnlargement:true}).webp({quality:82,effort:5}).toFile(resolve(directory,sources[key]));
}
const dimensions={};
for(const [key,file] of Object.entries(sources)) {
  const input=await readFile(resolve(directory,file));
  const metadata=await sharp(input).metadata();
  const smallFile=`${key}-640.webp`;
  await sharp(input).resize({width:640,withoutEnlargement:true}).webp({quality:78,effort:5}).toFile(resolve(directory,smallFile));
  dimensions[key]={width:metadata.width,height:metadata.height};
  console.log(`${key}: ${metadata.width}×${metadata.height}, responsive variant ${smallFile}`);
}
await writeFile(resolve(directory,'dimensions.ts'),`// Generated from the shipped WebP assets.\nexport default ${JSON.stringify(dimensions,null,2)} as const;\n`);
