// Copy, links and tracking IDs of every thank-you page (/thankyou1-9, /thankyoupage, /offer-thankyou, /thankyou, /thank_you).
// Redirect/download URLs and the Google Ads conversion ID are exactly the ones the previous pages used.
import { LOGIN_HREF } from './home';

export interface ThanksPage {
	title: string;
	text: string[];
	/** Language of the copy; "kn" is set on the heading for the Kannada legacy pages. */
	lang?: 'kn';
	eyebrow?: string;
	note?: string;
	steps?: { t: string; d: string }[];
	primary?: { label: string; href: string; external?: boolean };
	secondary?: { label: string; href: string };
	/** Starts a download after 5 s and fires the Google Ads conversion. */
	download?: { auto: string; manual: string; label: string };
	/** Show the "while you wait" links to the free demos and programs. */
	explore?: boolean;
}

export const CONVERSION = 'AW-625115666/CwRwCIrTpqIcEJKEiqoC';

const counsellorSteps = [
	{ t: 'Our counsellor calls you', d: 'Within 24 hours, to understand your role, experience and goal.' },
	{ t: 'Get a roadmap for your profile', d: 'Which program, which batch and what to expect, for your situation.' },
	{ t: 'Start learning', d: 'Join the next live batch, taught in Kannada, mornings or evenings.' },
];
const home = { label: 'Go back to Home', href: '/' };

const lead: ThanksPage = {
	title: 'Thank you for your interest!',
	text: ['You are one step closer to upgrading your career. Our Academic Counsellor will reach out to you within the next 24 hours.'],
	steps: counsellorSteps,
	primary: home,
	explore: true,
};

const freeAccess: ThanksPage = {
	title: 'Thanks for registering! 🎉',
	text: ['Your free course access has been unlocked. Please check your email for the course access details.'],
	steps: [
		{ t: 'Open your email', d: 'Your access details are on their way.' },
		{ t: 'Log in to your dashboard', d: 'Your free course appears there. It can take up to 30 minutes.' },
		{ t: 'Start learning', d: 'Learn at your own pace, then join a live batch when you are ready.' },
	],
	primary: { label: 'Login to my dashboard', href: LOGIN_HREF, external: true },
	secondary: home,
	explore: true,
};

export const thanks: Record<string, ThanksPage> = {
	thankyou1: lead,
	thankyou2: {
		title: 'Thank you for your interest.',
		text: ["Your curriculum will be downloaded shortly. If it doesn't start automatically, use the button below."],
		download: { auto: 'https://main-website-images.s3.ap-south-1.amazonaws.com/Cloud_devOps_curriculum.pdf', manual: 'https://main-website-images.s3.ap-south-1.amazonaws.com/Cloud_devOps_curriculum.pdf', label: 'Cloud & DevOps curriculum' },
		explore: true,
	},
	thankyou3: {
		title: 'Thank you for your interest.',
		text: ['We have received your request successfully. The detailed pricing plan will be shared with you via email shortly. Please check your inbox.'],
		steps: [
			{ t: 'Check your inbox', d: 'Your pricing plan is on its way. Look in Promotions or Spam if you do not see it.' },
			{ t: 'Talk to a counsellor', d: 'Pick the plan that fits your goal and budget.' },
			{ t: 'Start learning', d: 'Join the next live batch, taught in Kannada.' },
		],
		primary: home,
		explore: true,
	},
	thankyou4: {
		title: 'Registration successful!',
		eyebrow: 'Masterclass',
		text: ["We are excited to have you join our masterclass. We'll connect with you soon with all the details."],
		steps: [
			{ t: 'Watch your inbox and phone', d: 'The joining details are shared by email and WhatsApp.' },
			{ t: 'Join live', d: 'Ask your questions and unmute to talk to the trainer.' },
			{ t: 'Get your roadmap', d: 'Leave the session with a clear plan for your next career move.' },
		],
		primary: home,
		explore: true,
	},
	thankyou5: lead,
	thankyou6: {
		title: 'Thank you for your interest.',
		text: ['We have received your request successfully. The detailed curriculum will be shared with you via email shortly. Please check your inbox.'],
		steps: [
			{ t: 'Check your inbox', d: 'Your curriculum is on its way. Look in Promotions or Spam if you do not see it.' },
			{ t: 'Talk to a counsellor', d: 'Walk through the modules and projects with someone who has done it.' },
			{ t: 'Start learning', d: 'Join the next live batch, taught in Kannada.' },
		],
		primary: home,
		explore: true,
	},
	// Kept exactly as on the previous page: the automatic download and the manual link point to different files.
	thankyou7: {
		title: 'Thank you for your interest.',
		text: ["Your pricing plan will be downloaded shortly. If it doesn't start automatically, use the button below."],
		download: { auto: 'https://course-c.s3.ap-south-1.amazonaws.com/GenAI+Pricing.jpeg', manual: 'https://main-website-images.s3.ap-south-1.amazonaws.com/GT+Pricing.jpeg', label: 'Gen AI pricing plan' },
		explore: true,
	},
	thankyou8: freeAccess,
	thankyou9: freeAccess,
	thankyoupage: {
		title: 'Thank you for your interest!',
		text: ['Our program is designed for working IT professionals looking to upskill.', '🚀 Keep learning! Explore our free learning resources to grow your tech skills.'],
		primary: { label: 'Explore Free Resources', href: 'https://resources.microdegree.work/resources?utm_source=tqpage', external: true },
	},
	// New on the old site (7th Anniversary Sale offer forms redirect here).
	'offer-thankyou': {
		title: 'Thank you for claiming your offer!',
		eyebrow: '7th Anniversary Offer',
		text: ['We have received your details. Our team will get back to you soon with the next steps to complete your enrolment.'],
		steps: [
			{ t: 'Our team calls you', d: 'A MicroDegree counsellor will call you to explain your offer and answer your questions.' },
			{ t: 'Get your final price', d: 'We share your final anniversary price and the plan that suits your career goal.' },
			{ t: 'Confirm and lock the offer', d: 'Enrol before 12 December 2026 to lock your offer and be part of the lucky draw.' },
		],
		note: 'Keep your phone handy.',
		primary: { label: 'Back to Offers', href: '/7th-anniversary-sale' },
		secondary: { label: 'Go to Home', href: '/' },
	},
	// Legacy Kannada pages from the old site.
	thankyou: {
		lang: 'kn',
		title: 'ದಾಖಲಾದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು.',
		text: ['ನೀವು ಶೀಘ್ರದಲ್ಲೇ ಇಮೇಲ್ ಲಿಂಕ್ ಅನ್ನು ಪಡೆಯುತ್ತೀರಿ'],
		note: 'Please note: sometimes our servers might be busy due to high traffic. You should be able to see the enrolled courses in your dashboard in around 30 minutes. Thanks for supporting us!',
		primary: { label: 'Login', href: LOGIN_HREF, external: true },
	},
	thank_you: {
		lang: 'kn',
		title: 'ದಾಖಲಾದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು.',
		text: [],
		note: 'You will receive the Demo Joining Link through WhatsApp soon!',
	},
};
