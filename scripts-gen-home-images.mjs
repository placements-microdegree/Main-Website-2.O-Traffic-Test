// Builds the right-sized images used by the home page into public/img/home/.
// Run once after changing a source image:  node scripts-gen-home-images.mjs
// Remote sources (ImageKit, YouTube thumbnails) are downloaded so the page makes no third-party image requests.
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const OUT = 'public/img/home';
mkdirSync(OUT, { recursive: true });

const load = async (src) => {
	if (!src.startsWith('http')) return readFileSync(src);
	const res = await fetch(src);
	if (!res.ok) throw new Error(`${res.status} ${src}`);
	return Buffer.from(await res.arrayBuffer());
};

/** name, source, width, [height = crop to cover], quality */
const make = async (name, src, width, height, quality = 74, prep) => {
	let img = sharp(await load(src));
	if (prep) img = prep(img);
	const info = await img.resize({ width, height, fit: 'cover', withoutEnlargement: !height }).webp({ quality }).toFile(`${OUT}/${name}.webp`);
	console.log(name, `${info.width}x${info.height}`, info.size);
};

// Hero portrait: the learner + Karnataka artwork, cropped out of the previous wide hero.
const crop = (img) => img.extract({ left: 940, top: 175, width: 660, height: 720 });
await make('hero-720', 'public/img/hero/ZDI.webp', 660, undefined, 76, crop);
await make('hero-440', 'public/img/hero/ZDI.webp', 440, undefined, 72, crop);

await make('logo', 'public/img/chrome/logo.webp', 360, undefined, 82);

await make('course-cloud', 'public/img/misc/cloud-devops.webp', 640, 360, 62);
await make('course-genai', 'public/img/misc/genai.webp', 720, 405);
await make('elearning', 'public/img/hero/EL.webp', 960, undefined, 72);
await make('ebook', 'public/img/misc/ebook.webp', 520, undefined, 76);

for (const c of ['ACP', 'ASA', 'ASC', 'AZA', 'AZF', 'AZSA', 'CKA']) {
	await sharp(`public/img/cloud/${c}.png`).resize({ width: 200, height: 200, fit: 'inside' }).webp({ quality: 82 }).toFile(`${OUT}/cert-${c}.webp`);
}
for (const l of ['flipcart', 'accenture', 'adobe', 'airbus', 'ey', 'harman', 'walmart', 'matchmove', 'tcs']) {
	await sharp(`public/img/logos/${l}.png`).webp({ quality: 82 }).toFile(`${OUT}/logo-${l}.webp`);
}
for (let i = 1; i <= 6; i++) await make(`li-cert-${i}`, `public/img/certs/linkedin-cert-${i}.webp`, 520, undefined, 70);

// Community photos: a small card version and a larger one for the lightbox.
for (let i = 1; i <= 14; i++) {
	await make(`th-${i}`, `public/img/th/Im${i}.webp`, 520, 390, 68);
}

const IK = 'https://ik.imagekit.io/MicroDegree/Website/homeWebp';
for (const [i, n] of [1, 2, 3, 5].entries()) await make(`brand-${i + 1}`, `${IK}/Section3/brandLogo${n}.png?updatedAt=1681880924879`, 320, undefined, 85);
for (let i = 1; i <= 3; i++) await make(`award-${i}`, `${IK}/Section3/a${i}.webp?updatedAt=1681880924629`, 560, 380);
await make('award-4', 'public/img/recog/NidhiSeed.webp', 560, 380);
await make('news', `${IK}/section9/news1.webp?updatedAt=1681880939851`, 760, undefined, 62);

// YouTube posters (click-to-play facades).
const videos = ['6ZGtOe---X8', '1ciWsHm-fS4', 'sVlo7W3iDDQ', 'eg39UDZpMPc', 'bPT9ETxtwpg', 'bzl_X7dRo8k', 'y9yhmSQ6qlw'];
for (const id of videos) await make(`yt-${id}`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, 480, 270, 70);
for (const id of ['9Y2gLHJgLu8', 'rGfFyrDcDYA', 'UpmTAS_Vbtk', 'DJN7D4CCmNc']) await make(`yt-${id}`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, 270, 480, 68);
