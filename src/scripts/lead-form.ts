// Demo lead forms, shared by the redesigned demo pages and the other landing pages (via lp.ts).
import { getUtmValues, insertRow } from './leads';

// Lead forms: <form data-lead-form data-table="demo_cloud" data-redirect="/demovideo1">
document.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach((form) => {
	const errorEl = form.querySelector<HTMLElement>('[data-error]');
	const overlay = form.closest('[data-form-wrap]')?.querySelector<HTMLElement>('[data-loading]');
	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		const data = new FormData(form);
		const name = String(data.get('name') || '').trim();
		const email = String(data.get('email') || '').trim();
		const number = String(data.get('number') || '').trim();
		const experience = String(data.get('experience') || '');
		const showError = (m: string) => { if (errorEl) { errorEl.textContent = m; errorEl.hidden = !m; } };
		if (!name || !email || !number || !experience) { showError('All fields are required'); return; }
		showError('');
		overlay?.classList.remove('hidden');
		const err = await insertRow(form.dataset.table!, {
			name, email, phone: number, experience, ...getUtmValues(), submitted_at: new Date().toISOString(),
		});
		if (err) { overlay?.classList.add('hidden'); if (form.hasAttribute('data-inline-errors')) showError(err); else alert(err); return; }
		form.reset();
		setTimeout(() => { window.location.href = form.dataset.redirect || '/'; }, 500);
	});
});
