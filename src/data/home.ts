// All home page copy, links and lists. Components in src/components/home/ only decide layout.

export const PHONE = '0804-710-9999';
export const PHONE_HREF = 'tel:08047109999';
export const LOGIN_HREF = 'https://courses.microdegree.work/users/sign_in';
export const ELEARNING_HREF = 'https://www.microdegree.work/learning';
export const DEMO_HREF = '/demopage';

export const courses = [
	{ name: 'Cloud, DevOps + AI Certification Program', href: '/awsdevops', icon: 'cloud' },
	{ name: 'Generative AI & Agentic AI Certification Program', href: '/genai', icon: 'robot' },
] as const;

export const demos = [
	{ name: 'Cloud & DevOps Free Demo', href: '/demopage?utm_source=website&utm_medium=organic&utm_campaign=demo_page&utm_content=navbar_form' },
	{ name: 'Generative AI Free Demo', href: '/genaidemo' },
];

export const tools = [
	{ name: 'E-Learning', href: ELEARNING_HREF, icon: 'laptop' },
	{ name: 'Tech. ಹರಟೆ', href: 'https://techharate.in/', icon: 'mic' },
	{ name: 'Jobs', href: 'https://portal.microdegree.work', icon: 'briefcase' },
	{ name: 'Blogs', href: '/blog', icon: 'news' },
	{ name: 'Resources', href: 'https://resources.microdegree.work/resources?utm_source=navbar', icon: 'book' },
	{ name: 'Mobile App', href: 'https://play.google.com/store/apps/details?id=work.microdegree.trainings&hl=en_IN', icon: 'mobile' },
	{ name: 'Whiteboard', href: '/whiteboard', icon: 'pen', isNew: true },
] as const;

/** 7th Anniversary Sale page, tagged per placement. Same utm_source=webpage convention as the footer links; utm_medium = where the click came from. */
export const saleHref = (medium: 'announcement_bar' | 'hero_pill' | 'hero_sticker') =>
	`/7th-anniversary-sale?utm_source=webpage&utm_medium=${medium}&utm_campaign=7th_anniversary_sale`;

export const announcements = {
	masterclass: 'https://resources.microdegree.work/resources/masterclass/masterclass?utm_source=navbar',
	elearning: 'https://resources.microdegree.work/resources/elearning?utm_source=navbar',
	code: 'SKILLS100',
};

export const skills = ['GenAI', 'CKA', 'GCP', 'MLOps', 'AWS', 'Azure', 'Networking', 'Linux', 'DevOps', 'CI/CD', 'DevSecOps', 'Agentic AI'];

export const trainerLogos = [
	['flipcart', 'Flipkart'], ['accenture', 'Accenture'], ['adobe', 'Adobe'], ['airbus', 'Airbus'], ['ey', 'EY'],
	['harman', 'Harman'], ['walmart', 'Walmart'], ['matchmove', 'MatchMove'], ['tcs', 'TCS'],
] as const;

export const roles = [
	{ tab: 'Developers', challenge: 'Software releases get delayed because teams depend too much on infra, and important bugs are found very late.', advantage: 'With on-demand infra and CI/CD, developers can build faster, release daily, and keep improving without delays.' },
	{ tab: 'Testers', challenge: 'Manual testing takes too much time, is boring to repeat, and often catches bugs only at the end.', advantage: 'Automated testing with cloud environments finds issues early, improves quality, and speeds up delivery.' },
	{ tab: 'System Admins', challenge: 'Too much repetitive work like patching and monitoring, with outages handled reactively and scaling taking weeks.', advantage: 'Automating infra with code and cloud monitoring allows proactive alerts, self-healing, and instant scaling on demand.' },
	{ tab: 'Data Engineers / DB Developers', challenge: 'Data pipelines often break with heavy loads, scaling needs expensive hardware, and real-time processing is missing.', advantage: 'Cloud-native data tools with automated pipelines enable scalable warehouses, real-time streaming, and lower costs.' },
	{ tab: 'Release Engineers', challenge: 'Releases often fail due to manual coordination and environment mismatch, and rollbacks need downtime.', advantage: 'Automated CI/CD with containers enables smooth, safe deployments and zero-downtime rollouts.' },
	{ tab: 'Support Engineers', challenge: 'Too many repetitive tickets and reactive problem-solving, leaving no time for real skill growth.', advantage: 'Monitoring tools and automation reduce noise, while SRE roles bring ownership and proactive reliability.' },
	{ tab: 'Project Managers', challenge: 'Delivery gets delayed because teams depend on each other, legacy setups make changes costly, and infra blocks speed.', advantage: 'Agile + DevOps brings faster releases, lower infra costs, and clear client updates with metrics-driven reporting.' },
	{ tab: 'Delivery Managers', challenge: 'Hard to meet SLAs with legacy systems, teams lack cloud skills, and repetitive roles cause high attrition.', advantage: 'Lead cloud-first projects, improve margins with automation, and retain talent through future-proof work.' },
];

export const programs = [
	{
		img: '/img/home/course-cloud.webp',
		width: 640,
		alt: 'Cloud, DevOps and AI Certification Program by MicroDegree',
		title: 'Cloud, DevOps + AI Certification Program',
		desc: 'Master Cloud & DevOps with hands-on labs, real projects, and job-ready skills.',
		duration: '3–8 months, by plan',
		points: ['20+ real-world capstone projects', 'Instructor-led live online classes', 'Morning & evening batches'],
		tags: ['AWS', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'AI'],
		href: '/awsdevops',
		demo: '/demopage',
		curriculum: true,
		tone: 'violet',
	},
	{
		img: '/img/home/course-genai.webp',
		width: 720,
		alt: 'Generative AI course covering LLMs, RAG and Prompt Engineering',
		title: 'Generative AI & Agentic AI Certification Program',
		desc: 'Master Generative AI, LLMs, Prompt Engineering, RAG, and Agentic AI Systems.',
		duration: '3–4 months',
		points: ['Learn by building projects', 'Instructor-led live online classes', 'Morning & evening batches'],
		tags: ['GenAI', 'LLMs', 'RAG', 'MCP', 'Agents'],
		href: '/genai',
		demo: '/genaidemo',
		curriculum: false,
		tone: 'pink',
	},
];

export const highlights = [
	{ icon: 'calendar', text: '3–8 month program depending on the plan' },
	{ icon: 'clock', text: 'Morning & evening batches for IT professionals' },
	{ icon: 'video', text: 'Instructor-led live online classes' },
	{ icon: 'language', text: 'The only platform to teach in Kannada' },
	{ icon: 'handshake', text: 'Assured interview opportunities*' },
	{ icon: 'comments', text: 'Community support for doubt clarification' },
	{ icon: 'file', text: 'Career training: resume, mock & scenario interviews' },
	{ icon: 'userCheck', text: 'Trained by experts from Google, Flipkart, Walmart & more' },
	{ icon: 'certificate', text: 'Course completion certificate' },
] as const;

export const demoPoints = [
	'How IT professionals are moving to Cloud & DevOps in 2026',
	'DevOps Engineer Job 2026 | Real Work, Tools & Salary',
	'How your current Experience will help in Switching career',
	'Salary and Growth Opportunities',
];

/** Certification tabs. `img` is a badge in /img/home/cert-<img>.webp. */
export const certGroups = [
	{ id: 'aws-azure', label: 'AWS & Azure', certs: [
		{ name: 'AWS Solutions Architect', img: 'ASC' },
		{ name: 'AWS Cloud Practitioner', img: 'ACP' },
		{ name: 'AWS SysOps Administrator', img: 'ASA' },
		{ name: 'Azure Associate', img: 'AZA' },
		{ name: 'Azure Solutions Architect', img: 'AZSA' },
		{ name: 'Azure Fundamentals', img: 'AZF' },
	] },
	{ id: 'gcp-k8s', label: 'GCP & Kubernetes', certs: [
		{ name: 'Google Cloud Associate Cloud Engineer', img: 'GCE' },
		{ name: 'Certified Kubernetes Administrator', img: 'CKA' },
	] },
	{ id: 'genai', label: 'Generative AI', certs: [
		{ name: 'Claude Certified Associate', img: 'CCA' },
		{ name: 'Claude Certified Developer', img: 'CCDEV' },
		{ name: 'Claude Certified Architect', img: 'CCAF' },
		{ name: 'Claude Certified Architect Professional', img: 'CCAP' },
	] },
] as const;

export const stats = [
	{ icon: 'users', end: 100000, label: 'Active Learners' },
	{ icon: 'youtube', end: 87000, label: 'YouTube Subscribers' },
	{ icon: 'instagram', end: 52000, label: 'Instagram Followers' },
	{ icon: 'telegram', end: 40000, label: 'Telegram Followers' },
] as const;

export const googleReviews = [
	{ name: 'Avila BS', href: 'https://maps.app.goo.gl/EukFobi2aAscwU4a8', text: 'I had a great experience attending the AWS session. The content was well structured, practical and easy to understand. A special mention to Chitharanjan, who is an excellent trainer.' },
	{ name: 'Vineeth Shetty', href: 'https://maps.app.goo.gl/XDEhcoF8WKwVDge3A', text: 'I had a great learning experience with MicroDegree while completing the AWS Solutions Architect and DevOps Engineer Trainee program. The training is highly practical and easy to apply to real-world scenarios.' },
	{ name: 'Varun BC', href: 'https://maps.app.goo.gl/A7RzvmJ23EM9UJ697', text: 'AWS class from Chitharanjan K sir. The trainer was knowledgeable, interactive, and explained the topics clearly. The practical examples and hands-on exercises made the sessions very effective.' },
	{ name: 'Tejas P', href: 'https://maps.app.goo.gl/THzrKUeTtsfgdccL6', text: 'Chithranjan sir explained the concepts of AWS very well and made us understand it, with live examples and live scenarios, which eventually made it easy for me to understand.' },
	{ name: 'Sindhu Shree', href: 'https://maps.app.goo.gl/omUcWiJTnN1Sa41y6', text: 'My mentor during my AWS learning journey was Chitharanjan. I had always been interested in learning AWS but never really pursued it, until now. His ability to simplify complex concepts was inspiring.' },
	{ name: 'Satish Pujari', href: 'https://maps.app.goo.gl/6GP7NTJqBXSRNhaZA', text: 'I am grateful to have completed my AWS DevOps course through MicroDegree. Special thanks to Mr. Sumeet Kulkarni for his excellent teaching. His explanations were clear and practical.' },
];

export const linkedinReviews = [
	{ name: 'Praveen V', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7444647632452370432/', text: "I'm happy to share that I have successfully completed the AWS Solution Architect certification from MicroDegree. This journey helped me strengthen my understanding of cloud computing concepts including AWS services, architecture design, and best practices." },
	{ name: 'Rahul I', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7442167457772969985/', text: "Excited to share that I've successfully completed the Azure Solutions Architect Expert MicroDegree! This journey strengthened my skills in cloud architecture, hands-on labs, and real-world project implementation." },
	{ name: 'Ramachandrarao Mane', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7448357654952853504/', text: "Excited to share a milestone! I'm happy to announce that I've successfully completed the GenAI Live Certification from MicroDegree. This journey helped me gain hands-on knowledge in Generative AI concepts and real-world applications." },
	{ name: 'Vismaya BV', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7437205069025935360/', text: 'Excited to share that I have successfully completed my AWS & DevOps Internship Program at MicroDegree! During this internship, I gained practical knowledge in AWS Cloud Services, DevOps Fundamentals, CI/CD Concepts, Cloud Infrastructure & Deployment.' },
	{ name: 'Sachin R', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7440620217216700416/', text: "Excited to share a milestone in my learning journey! I have successfully completed the GenAI for Cloud & DevOps program at MicroDegree. Through this program, I gained hands-on experience with labs and real-world projects." },
	{ name: 'Sagar P.', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7438086161031438336/', text: "I'm happy to share that I have successfully completed my DevOps Course at MicroDegree. I gained hands-on knowledge across multiple DevOps tools and practices, working with Git, GitHub, Docker, Jenkins, Kubernetes, and monitoring systems." },
];

export const linkedinCerts = [
	'Archana B S — DevOps Engineer', 'Savio Rebello — Azure Solutions Architect', 'Teja S B — AWS Solutions Architect',
	'Varshith A P — AWS Solutions Architect', 'Lavanya B — DevOps Engineer', 'Manjunath Jantagal — Generative AI Engineer',
];

export const courseVideos = [
	{ id: '6ZGtOe---X8', title: 'AWS Full Course in Kannada' },
	{ id: '1ciWsHm-fS4', title: 'Azure Full Course in Kannada' },
	{ id: 'sVlo7W3iDDQ', title: 'DevOps Full Course for Beginners' },
	{ id: 'eg39UDZpMPc', title: 'Jenkins Full Course in Kannada' },
	{ id: 'bPT9ETxtwpg', title: 'Top 5 AWS & Cloud Projects to Get Hired' },
];

export const brandLogos = [
	{ alt: '100X.VC', width: 169, height: 57 },
	{ alt: 'Startup Karnataka', width: 320, height: 71 },
	{ alt: 'RIIDL', width: 183, height: 137 },
	{ alt: 'Somaiya Vidyavihar University', width: 217, height: 63 },
];

export const awards = [
	{ title: 'Karnataka Digital Economy Mission Recognition at BTS', desc: 'MicroDegree receiving an award for its impactful work at the grassroots level.', date: '21', month: 'Nov' },
	{ title: 'Winning Startup Elevate 2020', desc: 'MicroDegree chosen as one of the top 100 startups by Govt. of Karnataka.', date: '20', month: 'Mar' },
	{ title: 'Awarded by IEEE', desc: 'MicroDegree impacted 3000+ rural talent imparting tech sessions in Kannada.', date: '21', month: 'Feb' },
	{ title: 'NIDHI Seed Support Program', desc: 'MicroDegree featured among 75 promising startups in the Azadi Ka Amrit Mahotsav compendium', date: '16', month: 'Jan' },
];

export const newsVideos = [
	{ id: 'bzl_X7dRo8k', title: 'MicroDegree featured in media interview' },
	{ id: 'y9yhmSQ6qlw', title: 'MicroDegree featured in news and media coverage' },
];

export const communityPhotos = [
	'Tech Harate community event', 'Tech Harate community learning session', 'Tech Harate community members', 'Tech Harate technology community',
	'Tech Harate meetup moment', 'Tech Harate attendees networking', 'Tech Harate session in progress', 'Tech Harate community discussion',
	'Tech Harate speaker session', 'Tech Harate community gathering', 'Tech Harate group photo', 'Tech Harate audience',
	'Tech Harate event highlights', 'Tech Harate community members',
	'Tech Harate community meetup', 'Tech Harate attendees at the event', 'Tech Harate learning together', 'Tech Harate speaker on stage', 'Tech Harate networking session',
	'Tech Harate event crowd', 'Tech Harate panel discussion', 'Tech Harate community celebration', 'Tech Harate team and members', 'Tech Harate event memories',
];

export const shorts = ['9Y2gLHJgLu8', 'rGfFyrDcDYA', 'UpmTAS_Vbtk', 'DJN7D4CCmNc'];

export const faqs: { q: string; a?: string; list?: string[]; ordered?: boolean; lead?: string[] }[] = [
	{ q: 'What is the duration of dashboard access?', a: 'All live sessions are recorded and uploaded daily. You will have access to these recordings for 1 year from your enrollment date.' },
	{ q: 'Is there flexibility in choosing batches?', a: 'Yes! You can join any of our morning or evening batches. Within 1 year of your enrollment, you may switch batches and complete your program as per your convenience.' },
	{ q: 'What is the duration of the program?', a: 'We offer multiple learning plans. Depending on the plan you choose, the program duration can range from 3 months to 6 months.' },
	{
		q: 'How does career assistance work?',
		list: [
			'We organize a Placement Drive every 2nd & 4th Saturday.',
			'During the drive, we assess your hands-on skills.',
			'Our team will line up interview opportunities for you within 6 months of clearing the placement drive.',
		],
	},
	{
		q: 'What is your refund policy?',
		lead: ['We follow a session-based + time-based refund system to ensure fairness for students and protect against misuse.', 'Refund Timeline:'],
		ordered: true,
		list: [
			'100% Refund – Request within 24 hours of payment',
			'50% Refund – Request within 4 days of batch start OR before attending up to 2 sessions (whichever is earlier)',
			'25% Refund – Request within 7 days of batch start OR before attending up to 5 sessions (whichever is earlier)',
		],
	},
];

export const social = [
	{ label: 'Facebook', icon: 'facebook', href: 'https://www.facebook.com/MicroDegree-101072281390361/?modal=admin_todo_tour' },
	{ label: 'X (Twitter)', icon: 'x', href: 'https://x.com/micro_degree' },
	{ label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/company/microdegree/?viewAsMember=true' },
	{ label: 'YouTube', icon: 'youtube', href: 'https://www.youtube.com/channel/UCu8l4v6xqQd8LfOfd0kMPsA' },
	{ label: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/microdegree.work/?hl=en' },
] as const;

export const footerColumns = [
	{
		title: 'Live-Recorded Courses',
		links: [
			{ t: 'Power BI', h: '/PowerBi' },
			{ t: 'Docker & Kubernetes', h: '/dockerandkubernetes' },
			{ t: 'Java Automation Testing', h: '/java-at' },
			{ t: 'Python Automation Testing', h: 'https://microdegree.thinkific.com/courses/automation-testing-selenium' },
		],
	},
	{
		title: 'Company',
		links: [
			{ t: 'Blogs', h: 'https://www.microdegree.work/blog' },
			{ t: 'About', h: '/about' },
			{ t: 'Tech. ಹರಟೆ', h: 'https://techharate.in/' },
			{ t: 'Refund Policy', h: 'https://www.microdegree.work/refund-and-course-rescheduling-policy' },
			{ t: 'Community', h: 'https://t.me/microdegreekannada' },
		],
	},
	{
		title: 'Useful Links',
		links: [
			{ t: 'Jobs', h: 'https://portal.microdegree.work' },
			{ t: 'Careers', h: 'https://careers.microdegree.work' },
			{ t: 'Resources', h: 'https://resources.microdegree.work/resources?utm_source=footer' },
			{ t: 'Full Courses', h: '/YTFullCoursePage' },
			{ t: 'Online Whiteboard', h: '/whiteboard' },
			{ t: 'Refer & Earn', h: 'https://mdegree.in/web_referral' },
		],
	},
];

export const legalLinks = [
	{ t: 'Terms & Conditions', h: '/termsandconditions' },
	{ t: 'Refund Policy', h: '/refund-and-course-rescheduling-policy' },
	{ t: 'Legal & Privacy', h: '/Legal' },
];

/** srcset for an image in public/img/home/ that also has a smaller "-s" copy (see scripts-gen-home-images.mjs). */
export const srcset = (name: string, small: number, large: number) => `/img/home/${name}-s.webp ${small}w, /img/home/${name}.webp ${large}w`;
