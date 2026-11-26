# Editorial image placement

Add images where they explain an offering: all five service detail pages, the five industry solution cards/details, and the About page. Keep the homepage's interactive journey, compact service cards and enquiry form focused on their existing purpose.

Use the existing consulting/operations, hospitality, automation and training scenes where relevant. Create three matching editorial scenes for software design, retail/e-commerce and community collaboration. These are illustrations, not evidence of Evolvelabx's team, premises or customer projects.

Store final assets locally as WebP with smaller responsive variants, actual intrinsic dimensions, descriptive alt text and lazy loading. Keep text in HTML and retain image captions. Preserve the white/green design system and natural image proportions.

## New asset prompts

Generated with the built-in image generation tool; no CLI/API-key fallback. Final assets are saved in `src/assets/images/`:

- `software-design.webp` and `software-640.webp`: software engineering.
- `retail-commerce.webp` and `commerce-640.webp`: websites/e-commerce and retail.
- `community-collaboration.webp` and `collaboration-640.webp`: consulting, nonprofit/institution services and About.
- Smaller variants of the four existing images support corporate operations, hospitality, automation, training and education.

### Software prompt

Use case: photorealistic-natural. Asset type: landscape editorial website image for Evolvelabx software engineering and digital product design services. Create a premium, natural 16:9 wide editorial photograph of an unoccupied software product-design workspace in a contemporary Lagos studio: a large monitor with abstract application wireframes and modular interface panels, a laptop with a softly blurred code editor, paper sketches of connected app screens, a closed notebook, restrained green plant. Warm daylight, white walls, muted forest-green accent, light oak and charcoal, tangible realistic materials. Camera at desk level, slightly off-centre composition, equipment in centre-right, clean and calm rather than staged futuristic. Screens should show simplified graphical shapes, not legible words, logos, code text, metrics or brand names. No people, no watermarks, no labels or embedded typography. Keep critical objects well within frame for responsive layout. This is an illustrative scene, not a real office or finished customer project.

### Commerce prompt

Use case: photorealistic-natural. Asset type: landscape editorial website image for Evolvelabx retail technology and e-commerce services. Create a premium natural 16:9 wide editorial photograph of a small contemporary West African homewares store preparing online orders: light wood counter, tablet displaying a clean abstract grid of product photos, handheld barcode scanner, neat unbranded cardboard parcels, a few tasteful ceramic vessels, product shelves softly out of focus. White and warm neutral interior with subtle forest-green accents, soft daylight, realistic restrained commercial photography. Show a believable connection between in-store products and online fulfilment without floating graphics. No people, no payment card details, no legible interface text, prices, slogans, brand names, watermarks or labels. Clear composition, focal objects within the central 70 percent, crisp details and natural textures. This is an illustrative scene.

### Collaboration prompt

Use case: photorealistic-natural. Asset type: wide editorial website image for Evolvelabx About page and nonprofit/institution technology services. Create a premium natural 16:9 editorial photograph of three adult Nigerian professionals in a bright community organisation workspace collaborating around an open laptop and a tablet, thoughtfully discussing a simple workflow on paper. Candid side angle, relaxed professional clothing, sincere attentive expressions, realistic hands and devices. Modest modern Lagos workspace, warm daylight through large windows, off-white walls, light wood table, small plants, a restrained deep-green accent wall. The scene should communicate practical collaboration and digital enablement with dignity, without staged handshakes, charity stereotypes or a corporate stock-photo pose. Laptop screen angled away; no readable text, logos, statistics, watermarks or signage. All people and devices comfortably inside a wide frame. This is an illustrative scene, not a portrait of the actual Evolvelabx team or its customers.

## Verification

Check image loading, descriptive alternatives, correct dimensions and responsive reflow on phone/desktop; inspect solution title overlays. Run the existing checks after implementation. Refresh social hero screenshots only where the hero itself changes.

Completed: all 11 affected pages passed image loading, intrinsic-ratio and responsive-layout checks at 390px and 1440px. The full 22-test browser suite passed, including seven-width layout checks and mobile solution-title clearance. All nine Node tests, TypeScript, production build and production HTTP smoke checks passed. A final screenshot capture also passed after adjusting About section spacing. Desktop/mobile About, solutions and service-detail screenshots were visually reviewed. The dev module/API check verified 47 requests.

The page heroes remain unchanged, so the existing hero-based social images remain accurate. The user subsequently authorized committing and pushing this image update to the existing GitHub repository. No manual deployment was requested.
