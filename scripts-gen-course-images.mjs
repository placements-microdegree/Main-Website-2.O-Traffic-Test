// Builds the right-sized images for /awsdevops and /genai into public/img/course/.  Run: node scripts-gen-course-images.mjs
// Video posters are first frames, made with ffmpeg:
//   ffmpeg -ss 1 -i <video> -frames:v 1 -vf scale=720:-2 -quality 62 public/img/course/<name>.webp
//   demo-aws-poster = public/lp/demo/gif2.mp4, demo-devops-poster = public/lp/demo/gif1.mp4,
//   demo-genai-frame = public/lp/genaidemo/genai-hero.mp4
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { content as aws } from './src/data/courses/awsdevops-content.ts';
import { content as gen } from './src/data/courses/genai-content.ts';

const OUT = 'public/img/course';
mkdirSync(OUT, { recursive: true });
const load = async (src) => {
	if (!src.startsWith('http')) return readFileSync(src);
	const res = await fetch(src);
	if (!res.ok) throw new Error(`${res.status} ${src}`);
	return Buffer.from(await res.arrayBuffer());
};
const make = async (name, src, width, height, quality = 70) => {
	const info = await sharp(await load(src)).resize({ width, height, fit: 'cover', withoutEnlargement: !height }).webp({ quality }).toFile(`${OUT}/${name}.webp`);
	console.log(name, `${info.width}x${info.height}`, info.size);
};

for (const t of [...aws.tools, ...gen.tools]) {
	await sharp(`public${t.source}`).resize({ width: 112, height: 112, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`public${t.logo}`);
}
const S3 = 'https://main-website-images.s3.ap-south-1.amazonaws.com';
for (const [i, f] of ['malatesh.png', 'Arunkumar+D.png', 'Darshan+N.Kini.png', 'Nagraj.png'].entries()) await make(`avatar-${i + 1}`, `${S3}/${f}`, 96, 96, 78);
await make('career', `${S3}/Td+(1).jpg`, 720);
await make('career-s', `${S3}/Td+(1).jpg`, 440);
await make('certificate', 'public/lp/awsdevops/logo/certificates.webp', 800);
await make('certificate-s', 'public/lp/awsdevops/logo/certificates.webp', 460);
await make('demo-genai-poster', 'public/lp/genai/logo/genai2.webp', 720, 405, 62);
for (const id of ['Lyh2O6JxYro', 'dXkr1kcdiRs']) {
	const src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
	const ok = (await fetch(src)).ok;
	const url = ok ? src : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
	await make(`yt-${id}`, url, 800, 450, 66);
	await make(`yt-${id}-s`, url, 440, 248, 64);
}
for (const id of ['gQ7Kb8Vzgh4', 'ltaorALQulw']) {
	await make(`yt-${id}`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, 480, 270, 66);
	await make(`yt-${id}-s`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, 380, 214, 64);
}
