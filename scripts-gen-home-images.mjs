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

// The demo video's first frame: ffmpeg -ss 1 -i public/img/misc/demo.mp4 -frames:v 1 -vf scale=720:-2 public/img/home/demo-poster.webp

// Hero portrait: the learner + Karnataka artwork, cropped out of the previous wide hero.
const crop = (img) => img.extract({ left: 940, top: 175, width: 660, height: 720 });
await make('hero-720', 'public/img/hero/ZDI.webp', 660, undefined, 76, crop);
await make('hero-440', 'public/img/hero/ZDI.webp', 440, undefined, 72, crop);

await make('logo', 'public/img/chrome/logo.webp', 360, undefined, 72);
await make('logo-s', 'public/img/chrome/logo.webp', 210, undefined, 72);

await make('course-cloud', 'public/img/misc/cloud-devops.webp', 640, 360, 62);
await make('course-cloud-s', 'public/img/misc/cloud-devops.webp', 480, 270, 60);
await make('course-genai-s', 'public/img/misc/genai.webp', 480, 270, 66);
await make('course-genai', 'public/img/misc/genai.webp', 720, 405);
await make('elearning', 'public/img/hero/EL.webp', 960, undefined, 72);
await make('elearning-s', 'public/img/hero/EL.webp', 560, undefined, 70);
await make('ebook-s', 'public/img/misc/ebook.webp', 300, undefined, 70);
await make('ebook', 'public/img/misc/ebook.webp', 520, undefined, 76);

for (const c of ['ACP', 'ASA', 'ASC', 'AZA', 'AZF', 'AZSA', 'CKA']) {
	for (const [suffix, px] of [['-s', 120], ['', 232]]) {
		await sharp(`public/img/cloud/${c}.png`).resize({ width: px, height: px, fit: 'inside', withoutEnlargement: true }).webp({ quality: 66, alphaQuality: 80 }).toFile(`${OUT}/cert-${c}${suffix}.webp`);
	}
}
// Badges copied from MainWebsite-2026/src/assets/Cloud into public/img/cloud as .webp
for (const [c, f] of Object.entries({ GCE: 'GoogleCloudEngineer', CCA: 'ClaudeAssociate', CCDEV: 'ClaudeDeveloper', CCAF: 'ClaudeArchitectFoundations', CCAP: 'ClaudeArchitectPro' })) {
	for (const [suffix, px] of [['-s', 120], ['', 232]]) {
		await sharp(`public/img/cloud/${f}.webp`).resize({ width: px, height: px, fit: 'inside', withoutEnlargement: true }).webp({ quality: 66, alphaQuality: 80 }).toFile(`${OUT}/cert-${c}${suffix}.webp`);
	}
}
for (const l of ['flipcart', 'accenture', 'adobe', 'airbus', 'ey', 'harman', 'walmart', 'matchmove', 'tcs']) {
	await sharp(`public/img/logos/${l}.png`).webp({ quality: 82 }).toFile(`${OUT}/logo-${l}.webp`);
}
for (let i = 1; i <= 6; i++) {
	await make(`li-cert-${i}`, `public/img/certs/linkedin-cert-${i}.webp`, 520, undefined, 66);
	await make(`li-cert-${i}-s`, `public/img/certs/linkedin-cert-${i}.webp`, 360, undefined, 66);
}

// Community photos: a small card version and a larger one for the lightbox.
for (let i = 1; i <= 24; i++) {
	await make(`th-${i}`, `public/img/th/Im${i}.webp`, 520, 390, 64);
	await make(`th-${i}-s`, `public/img/th/Im${i}.webp`, 340, 255, 62);
}

const IK = 'https://ik.imagekit.io/MicroDegree/Website/homeWebp';
for (const [i, n] of [1, 2, 3, 5].entries()) {
	const src = `${IK}/Section3/brandLogo${n}.png?updatedAt=1681880924879`;
	await make(`brand-${i + 1}`, src, 320, undefined, 72);
	await make(`brand-${i + 1}-s`, src, 180, undefined, 72);
}
for (let i = 1; i <= 4; i++) {
	const src = i < 4 ? `${IK}/Section3/a${i}.webp?updatedAt=1681880924629` : 'public/img/recog/NidhiSeed.webp';
	await make(`award-${i}`, src, 560, 380, 68);
	await make(`award-${i}-s`, src, 380, 258, 66);
}
const news = `${IK}/section9/news1.webp?updatedAt=1681880939851`;
await make('news', news, 760, undefined, 56);
await make('news-s', news, 460, undefined, 56);
await make('demo-poster-s', 'public/img/home/demo-poster.webp', 480, undefined, 66);

// YouTube posters (click-to-play facades).
const videos = ['6ZGtOe---X8', '1ciWsHm-fS4', 'sVlo7W3iDDQ', 'eg39UDZpMPc', 'bPT9ETxtwpg', 'bzl_X7dRo8k', 'y9yhmSQ6qlw'];
for (const id of videos) {
	const src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
	await make(`yt-${id}`, src, 480, 270, 66);
	await make(`yt-${id}-s`, src, 380, 214, 64);
}
for (const id of ['9Y2gLHJgLu8', 'rGfFyrDcDYA', 'UpmTAS_Vbtk', 'DJN7D4CCmNc']) await make(`yt-${id}`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, 270, 480, 68);
