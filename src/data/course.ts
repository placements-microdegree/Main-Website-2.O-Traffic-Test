// Helpers shared by the course pages.

/** srcset for an image in public/img/course/ that also has a smaller "-s" copy (see scripts-gen-course-images.mjs). */
export const srcset = (name: string, small: number, large: number) => `/img/course/${name}-s.webp ${small}w, /img/course/${name}.webp ${large}w`;

/** Keeps the last two words together so a paragraph never ends on a lone word. */
export const noOrphan = (text: string) => text.replace(/ (\S+)$/, ' $1');

export const ratings = [
	{ score: '4.7', source: 'Google Reviews' },
	{ score: '4.8', source: 'Glassdoor' },
	{ score: '4.8', source: 'Shiksha' },
];

/** Icons for the "Key Highlights" list, in the same order as the highlight texts. */
export const highlightIcons = ['calendar', 'video', 'clock', 'language', 'comments', 'certificate', 'file', 'handshake'] as const;

/** Icons for the "Career Services" list, in the same order as the service texts. */
export const serviceIcons = ['briefcase', 'comments', 'cap', 'certificate', 'userCheck', 'linkedin'] as const;
