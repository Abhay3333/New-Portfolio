export const profile = {
  name: 'Abhay Upadhaya',
  role: 'Backend Software Engineer',
  location: 'Mumbai, India',
  email: 'abhayupadhaya829@gmail.com',
  github: 'https://www.github.com/Abhay3333',
  linkedin: 'https://www.linkedin.com/in/abhay-upadhaya-b23526235',
  bio: 'Backend software engineer with 2+ years of experience building scalable, event-driven systems and real-time APIs. I work across backend infrastructure, high-volume data processing and LLM integrations.',
  education: "B.E. in Information Technology, Vidyavardhini's College of Engineering & Technology (2021–2025), CGPA 7.507",
  certifications: 'HackerRank: SQL (Advanced & Intermediate), JavaScript, Node.js, React; HelloPM: Product Management Fundamentals.',
  awards: 'Runner-up, Innov8 2.0 Hackathon (2024); finalist, Vega Hackathon (2024).',
}

export const projects = [
  {
    id: 'loglogic', name: 'LogLogic', category: 'Enterprise Observability Platform',
    tagline: 'Real-time logs. Intelligent insights.',
    description: 'An enterprise observability platform built for high-throughput telemetry, real-time streaming, and AI-assisted root-cause analysis.',
    stack: ['Node.js','React','MongoDB','PostgreSQL (Supabase)','Redis / BullMQ','Apache Kafka','AWS S3','OpenAI / NVIDIA LLM APIs','Docker'],
    highlights: [
      'Dual-ingestion pipeline using Redis BullMQ for standard traffic and Apache Kafka for high-throughput enterprise telemetry, with consumer-lag backpressure.',
      'Real-time streaming gateway built with Redis Pub/Sub and SSE, with sub-second latency and connection backpressure management.',
      'AI copilot for root-cause analysis, natural-language log querying, and post-mortem generation.',
      'Multi-tenant Row-Level Security, immutable audit logs, ReDoS-safe PII redaction and GDPR-compliant deletion.',
      'Slack, PagerDuty and Jira integrations with encrypted secrets; S3 presigned URLs for log exports.',
    ],
    live: 'https://loglogic-frontend.vercel.app/',
    posterMark: 'signal',
  },
  {
    id: 'poolguru', name: 'Poolguru', category: 'Financial Reconciliation Tool',
    tagline: 'Reconcile. Analyze. Monitor.',
    description: 'A full-stack financial platform for pool reconciliation and payout analysis, built around reliable Excel processing and financial data validation.',
    stack: ['React (Vite)','Node.js','Express.js','MySQL','GCP','Docker','Tailwind CSS','JWT','Passport.js'],
    highlights: [
      'Full-stack pool reconciliation and payout analysis with Excel processing, MySQL storage and custom validation.',
      'Secured access using JWT, Passport.js and sessions.',
      'Filtering, visualization and real-time notifications in Tailwind CSS.',
    ],
    live: 'https://www.poolguru.in/',
    posterMark: 'ledger',
  },
]

export const experience = [
  {role:'Software Developer',company:'Treyst Treasury Solutions Pvt Ltd',location:'Mumbai',period:'Apr 2026 – Present',details:['Python and JavaScript backend applications, automation and business-critical APIs.','Docker-based on-premises application deployments and production releases.','GCP backend infrastructure with MySQL, Redis and BullMQ.','Complex MySQL stored procedures for high-volume data processing.']},
  {role:'Backend Developer (Intern, then Full-time)',company:'Treyst Infotech Pvt Ltd',location:'Mumbai',period:'Aug 2024 – May 2026',details:['Scalable Node.js/Express.js services and REST APIs backed by MongoDB.','Real-time updates and notifications using Socket.io.','MongoDB schema optimization and React integration.']},
  {role:'Associate Web Developer Intern',company:'Nuevera Infotech Pvt Ltd',location:'Remote',period:'Jul 2023 – Oct 2023',details:['Responsive web applications using HTML, CSS and JavaScript; third-party API integration and debugging.']},
]

export const skills = [
  {name:'Languages & Databases', items:['JavaScript','Python','C++','C','MySQL','MongoDB','PostgreSQL','Redis','Firebase']},
  {name:'Backend & Streaming', items:['Node.js','Express.js','REST APIs','WebSocket','Socket.io','SSE','Redis Pub/Sub','BullMQ','Apache Kafka','JWT','Passport.js']},
  {name:'AI & Cloud',items:['LLM APIs (OpenAI)','OpenRouter','NVIDIA NIM','Docker','Google Cloud Platform','AWS S3']},
  {name:'Frontend & Tools',items:['React','Next.js','Redux Toolkit','Tailwind CSS','HTML','CSS','React Native','Flutter','Git','GitHub','Postman','VMware']},
]
