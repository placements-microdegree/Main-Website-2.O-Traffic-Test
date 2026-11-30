// Shared behaviour for the home page. Section-specific behaviour lives with its component.
import { captureUtmParams, openTallyPopup } from './leads';

captureUtmParams();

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
		f.src = `https://www.youtube.com/embed/${yt.dataset.yt}?autoplay=1&rel=0`;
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
		openTallyPopup(tally.dataset.tally!);
	}
});
