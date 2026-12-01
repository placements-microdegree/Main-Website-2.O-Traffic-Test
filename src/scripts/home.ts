// Shared behaviour for the home and course pages. Section-specific behaviour lives with its component.
import { captureUtmParams, openTallyPopup } from './leads';

captureUtmParams();

const ready = () => setTimeout(() => document.documentElement.classList.add('ready'), 2500);
if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true });

// Arriving on /#section: jump again, instantly, once the target's neighbours have their real height.
const landing = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
if (landing) {
	const jump = () => landing.scrollIntoView({ behavior: 'instant' });
	let touched = false;
	['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => (touched = true), { once: true, passive: true }));
	const settle = () => { if (touched) return; jump(); requestAnimationFrame(() => requestAnimationFrame(() => { if (!touched) jump(); })); };
	settle();
	addEventListener('load', settle, { once: true });
}

// Lay out every section before the browser works out where an #anchor link should scroll to (see home.css).
// Capture phase: this must run before the jump and before other click handlers.
document.addEventListener('click', (e) => {
	const href = (e.target as Element | null)?.closest('a[href^="#"]')?.getAttribute('href');
	if (href && href.length > 1 && document.getElementById(href.slice(1))) document.documentElement.classList.add('cv-off');
}, true);

// Scroll reveal for .rv elements.
const reveal = new IntersectionObserver((entries) => {
	for (const e of entries) {
		if (!e.isIntersecting) continue;
		e.target.classList.add('in');
		reveal.unobserve(e.target);
	}
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach((el) => reveal.observe(el));

// Count-up numbers. The final value is already in the HTML, so nothing breaks if this never runs.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
	const fmt = new Intl.NumberFormat('en-IN');
	const counters = new IntersectionObserver((entries) => {
		for (const e of entries) {
			if (!e.isIntersecting) continue;
			const el = e.target as HTMLElement;
			counters.unobserve(el);
			const end = Number(el.dataset.countup);
			const start = performance.now();
			const tick = (now: number) => {
				const p = Math.min((now - start) / 1800, 1);
				el.textContent = fmt.format(Math.round(end * (1 - Math.pow(1 - p, 3))));
				if (p < 1) requestAnimationFrame(tick);
			};
			requestAnimationFrame(tick);
		}
	}, { threshold: 0.5 });
	document.querySelectorAll('[data-countup]').forEach((el) => counters.observe(el));
}

document.addEventListener('click', (e) => {
	const t = e.target as Element | null;

	// YouTube facade: the player (and its third-party scripts) loads only when someone presses play.
	const yt = t?.closest<HTMLElement>('[data-yt]');
	if (yt) {
		const f = document.createElement('iframe');
		f.className = 'yt-frame';
		f.src = `https://www.youtube.com/embed/${yt.dataset.yt}?autoplay=1&${yt.dataset.ytParams || 'rel=0'}`;
		f.title = yt.dataset.title || 'Video';
		f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
		f.allowFullscreen = true;
		yt.replaceWith(f);
		f.focus();
		return;
	}

	// Rail arrows: data-rail="<id>" data-dir="-1|1".
	const arrow = t?.closest<HTMLElement>('[data-rail]');
	if (arrow) {
		const rail = document.getElementById(arrow.dataset.rail!)!;
		const step = (rail.firstElementChild as HTMLElement).offsetWidth + 18;
		rail.scrollBy({ left: Number(arrow.dataset.dir) * step, behavior: 'smooth' });
		return;
	}

	const tally = t?.closest<HTMLElement>('[data-tally]');
	if (tally) {
		e.preventDefault();
		let hiddenFields: Record<string, string> | undefined;
		try { hiddenFields = tally.dataset.tallyFields ? JSON.parse(tally.dataset.tallyFields) : undefined; } catch { /* ignore bad JSON */ }
		openTallyPopup(tally.dataset.tally!, { hiddenFields });
	}
});
