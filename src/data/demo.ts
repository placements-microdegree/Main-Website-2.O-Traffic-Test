// Copy that only the free demo pages use (/demopage and /genaidemo). Trainers, roles, tools, comparison and
// curriculum come from the course content files, so the demo pages never drift from the course pages.
//
// Patterns borrowed from the edtechs in "z-references we took.txt": Scaler/Maven (free live masterclass, "what you walk
// away with", mentor proof), KodeKloud/boot.dev (hands-on, build-first), Codecademy (clear next steps) and GUVI
// (regional-language teaching, placement support).

export const demoSteps = [
	{ icon: 'userCheck', title: 'Register in 30 seconds', text: 'Enter your name, email and phone. No payment, no card.' },
	{ icon: 'play', title: 'Watch the free demo', text: 'The session opens instantly: a real class, not a sales pitch.' },
	{ icon: 'comments', title: 'Get a free career call', text: 'A counsellor maps the roadmap to your current role and experience.' },
] as const;

export interface DemoPerk { icon: string; title: string; text: string }

export const cloudPerks: DemoPerk[] = [
	{ icon: 'projects', title: 'A role-to-role roadmap', text: 'See exactly how Developer, Tester, SysAdmin and Support roles move into Cloud & DevOps.' },
	{ icon: 'laptop', title: 'Real tools, live', text: 'A walk through AWS, Docker, Kubernetes, Terraform and CI/CD as used on the job.' },
	{ icon: 'calculator', title: 'Salary reality check', text: 'What Cloud & DevOps engineers actually earn in India, and how fast it grows.' },
	{ icon: 'language', title: 'Taught in Kannada', text: 'Learn 10x faster in the language you think in, with English tech terms.' },
];

export const genaiPerks: DemoPerk[] = [
	{ icon: 'robot', title: 'LLMs, RAG & agents, simply', text: 'Understand what each one is and where it fits, without the jargon.' },
	{ icon: 'projects', title: 'A 2026 Gen AI roadmap', text: 'A clear step-by-step path from where you are today to an AI-ready role.' },
	{ icon: 'bolt', title: 'Live AI tool walkthrough', text: 'Watch real workflows built with Claude, OpenAI, MCP and agent frameworks.' },
	{ icon: 'language', title: 'Taught in Kannada', text: 'Learn 10x faster in the language you think in, with English tech terms.' },
];

export const cloudFaqs = [
	{ q: 'Is the Cloud & DevOps demo really free?', a: 'Yes. The demo is 100% free. You only share your name, email and phone number so we can send you the video and your career roadmap. No payment is needed.' },
	{ q: 'Who should watch this Cloud & DevOps demo?', a: 'It is made for working IT professionals: developers, testers, system admins, support engineers, data engineers and managers who want to move into Cloud and DevOps roles. Freshers and non-IT professionals are welcome too.' },
	{ q: 'Do I need coding experience to learn Cloud & DevOps?', a: 'No. The program starts from the basics of Cloud, Linux and Git, and builds up to AWS, Docker, Kubernetes, Terraform and CI/CD with hands-on labs.' },
	{ q: 'Will the demo explain Cloud & DevOps salary in India?', a: 'Yes. The session covers the roles, real day-to-day work, the tools used, and the salary and growth opportunities for Cloud and DevOps engineers.' },
	{ q: 'In which language is the program taught?', a: 'MicroDegree is the only platform that teaches Cloud, DevOps and AI in Kannada, using English for technical terms. Classes are live and instructor-led, with morning and evening batches.' },
	{ q: 'What happens after I watch the demo?', a: 'A MicroDegree counsellor can walk you through the curriculum, the batch timings, the plans and the career support. There is no obligation to enroll.' },
];

export const genaiFaqs = [
	{ q: 'Is the Gen AI demo really free?', a: 'Yes. The demo is 100% free. You only share your name, email and phone number so we can send you the video and your Gen AI roadmap. No payment is needed.' },
	{ q: 'Who should watch the Generative AI demo?', a: 'Working IT professionals who want to stay relevant as AI changes their role: developers, testers, cloud and support engineers, data professionals and managers. No prior AI experience is needed.' },
	{ q: 'Do I need to know Python or machine learning?', a: 'No. The program starts with prompting and AI tools you can use at work from day one. Python, LLM APIs, RAG and agents are taught step by step in the later modules.' },
	{ q: 'What will I learn in the Generative AI demo?', a: 'A step-by-step Gen AI career roadmap, what LLMs, RAG and AI agents are in simple terms, what Agentic AI is and why it matters, and real-world Gen AI use cases and career paths.' },
	{ q: 'Which Gen AI tools and frameworks does the course cover?', a: 'Claude, OpenAI, Amazon Bedrock, MCP, CrewAI, Chroma, Pinecone, Pydantic, Gradio, n8n and more, all through projects you build yourself.' },
	{ q: 'What happens after I watch the demo?', a: 'A MicroDegree counsellor can walk you through the curriculum, the batch timings, the plans and the career support. There is no obligation to enroll.' },
];
