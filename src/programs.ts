import startup from './assets/images/programs/startup.webp';
import ai from './assets/images/programs/ai.webp';
import top100 from './assets/images/programs/top100.webp';
import hotel from './assets/images/programs/hotel.webp';
import top10 from './assets/images/programs/top10.webp';

import { programPath, programProfiles } from '../shared/programs.mjs';

const images = { startup, ai, top100, hotel, top10 };
export const programs = programProfiles.map(program => ({
  ...program, image: images[program.photo], path: programPath(program.id),
}));
