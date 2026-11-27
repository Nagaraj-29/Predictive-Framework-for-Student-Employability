import type {
  CareerRoleDefinition,
  PredictedStatus,
  ReadinessLevel,
  RiskLevel,
  RoleSkillGapItem,
  StudentFeatures,
} from '../src/types.ts';

export const CAREER_ROLES: CareerRoleDefinition[] = [
  {
    id: 'software-developer',
    name: 'Software Developer',
    category: 'Software Engineering',
    summary: 'Builds scalable software systems with strong DSA, OOP, and clean engineering practices.',
    coreSkills: ['Data Structures & Algorithms', 'OOP & System Design', 'Git & Testing', 'SQL Fundamentals', 'Problem Solving'],
    recommendedPracticeFocus: 'DSA, OOP design patterns, debugging, and core CS fundamentals.',
    weights: { programmingSkills: 0.28, technicalSkills: 0.22, projects: 0.14, aptitudeScore: 0.12, sqlSkills: 0.08, communicationSkills: 0.08, internships: 0.04, certifications: 0.02, cgpa: 0.02 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 6.0, technicalSkills: 7.0, communicationSkills: 6.5, aptitudeScore: 70, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'full-stack-developer',
    name: 'Full Stack Developer',
    category: 'Web & Application Engineering',
    summary: 'Designs end-to-end web applications across frontend UI, REST/GraphQL APIs, and databases.',
    coreSkills: ['HTML/CSS/TypeScript & React', 'Node.js / Backend APIs', 'SQL & NoSQL Databases', 'Authentication & Security', 'Deployment'],
    recommendedPracticeFocus: 'Frontend state architecture, REST APIs, database modeling, and end-to-end projects.',
    weights: { programmingSkills: 0.24, technicalSkills: 0.22, sqlSkills: 0.16, projects: 0.18, communicationSkills: 0.08, internships: 0.06, aptitudeScore: 0.04, certifications: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 7.0, technicalSkills: 7.5, communicationSkills: 6.5, aptitudeScore: 65, projects: 3, internships: 1, cgpa: 6.8 },
  },
  {
    id: 'frontend-developer',
    name: 'Frontend Developer',
    category: 'Web & Application Engineering',
    summary: 'Crafts accessible, responsive user interfaces with modern JavaScript/TypeScript frameworks.',
    coreSkills: ['HTML5 & Semantic Markup', 'CSS / Tailwind Architecture', 'JavaScript & TypeScript', 'React Component State', 'Web Accessibility & Performance'],
    recommendedPracticeFocus: 'DOM manipulation, React hooks, responsive CSS layouts, and frontend performance.',
    weights: { programmingSkills: 0.22, technicalSkills: 0.22, projects: 0.22, communicationSkills: 0.14, internships: 0.08, sqlSkills: 0.04, aptitudeScore: 0.04, certifications: 0.02, cgpa: 0.02 },
    benchmarks: { programmingSkills: 7.0, sqlSkills: 5.0, technicalSkills: 7.0, communicationSkills: 7.0, aptitudeScore: 62, projects: 3, internships: 1, cgpa: 6.5 },
  },
  {
    id: 'backend-developer',
    name: 'Backend Developer',
    category: 'Web & Application Engineering',
    summary: 'Architects reliable server-side APIs, data pipelines, caching, and authentication services.',
    coreSkills: ['API Design & Microservices', 'SQL & Query Optimization', 'Concurrency & Caching', 'Auth & Security', 'System Reliability'],
    recommendedPracticeFocus: 'REST APIs, relational schema design, indexing, caching, and server concurrency.',
    weights: { programmingSkills: 0.24, sqlSkills: 0.24, technicalSkills: 0.22, projects: 0.12, internships: 0.08, aptitudeScore: 0.05, communicationSkills: 0.03, certifications: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 8.0, technicalSkills: 7.5, communicationSkills: 6.0, aptitudeScore: 68, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'data-analyst',
    name: 'Data Analyst',
    category: 'Data & Analytics',
    summary: 'Transforms structured datasets into actionable insights using SQL, Python, spreadsheets, and BI.',
    coreSkills: ['Advanced SQL Queries', 'Excel & Data Cleaning', 'Python / Pandas', 'Data Visualization & BI', 'Statistical Reasoning'],
    recommendedPracticeFocus: 'SQL joins and window functions, Excel pivot analysis, Python pandas, and business storytelling.',
    weights: { sqlSkills: 0.30, aptitudeScore: 0.20, communicationSkills: 0.16, programmingSkills: 0.12, technicalSkills: 0.10, projects: 0.06, certifications: 0.03, internships: 0.02, cgpa: 0.01 },
    benchmarks: { programmingSkills: 6.0, sqlSkills: 8.0, technicalSkills: 6.5, communicationSkills: 7.5, aptitudeScore: 72, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'data-scientist',
    name: 'Data Scientist',
    category: 'Data & AI',
    summary: 'Builds predictive statistical models, hypothesis tests, and feature engineering pipelines.',
    coreSkills: ['Probability & Statistics', 'Python & Scikit-Learn', 'Feature Engineering', 'SQL & Data Wrangling', 'Experiment Evaluation'],
    recommendedPracticeFocus: 'Statistical inference, regression/classification modeling, Python data stack, and SQL.',
    weights: { programmingSkills: 0.20, sqlSkills: 0.18, aptitudeScore: 0.20, technicalSkills: 0.16, projects: 0.12, communicationSkills: 0.06, cgpa: 0.04, internships: 0.02, certifications: 0.02 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 7.5, technicalSkills: 7.5, communicationSkills: 7.0, aptitudeScore: 76, projects: 2, internships: 1, cgpa: 7.5 },
  },
  {
    id: 'machine-learning-engineer',
    name: 'Machine Learning Engineer',
    category: 'Data & AI',
    summary: 'Trains, evaluates, and productionizes ML models and inference services at scale.',
    coreSkills: ['Supervised & Unsupervised ML', 'Model Evaluation & Tuning', 'Python & Numerical Computing', 'MLOps & Model Serving', 'Linear Algebra & Calculus'],
    recommendedPracticeFocus: 'ML algorithms, cross-validation, ROC-AUC/F1 trade-offs, feature pipelines, and deployment.',
    weights: { programmingSkills: 0.25, technicalSkills: 0.24, aptitudeScore: 0.16, projects: 0.14, sqlSkills: 0.10, internships: 0.05, cgpa: 0.03, communicationSkills: 0.02, certifications: 0.01 },
    benchmarks: { programmingSkills: 8.0, sqlSkills: 7.0, technicalSkills: 8.0, communicationSkills: 6.5, aptitudeScore: 76, projects: 3, internships: 1, cgpa: 7.5 },
  },
  {
    id: 'ai-engineer',
    name: 'AI Engineer',
    category: 'Data & AI',
    summary: 'Integrates foundation models, RAG pipelines, structured outputs, and evaluation harnesses into apps.',
    coreSkills: ['LLM APIs & Prompt Engineering', 'RAG & Vector Embeddings', 'Python / TypeScript Backends', 'Evaluation & Guardrails', 'System Architecture'],
    recommendedPracticeFocus: 'Prompt design, retrieval pipelines, structured JSON schemas, and full-stack AI integration.',
    weights: { programmingSkills: 0.25, technicalSkills: 0.24, projects: 0.18, communicationSkills: 0.10, aptitudeScore: 0.10, sqlSkills: 0.06, internships: 0.04, certifications: 0.02, cgpa: 0.01 },
    benchmarks: { programmingSkills: 8.0, sqlSkills: 6.5, technicalSkills: 8.0, communicationSkills: 7.0, aptitudeScore: 72, projects: 3, internships: 1, cgpa: 7.2 },
  },
  {
    id: 'python-developer',
    name: 'Python Developer',
    category: 'Software Engineering',
    summary: 'Develops automation, backend APIs, and data utilities using idiomatic Python.',
    coreSkills: ['Core Python & OOP', 'FastAPI / Django / Flask', 'Testing with Pytest', 'SQL & ORM', 'Data Structures'],
    recommendedPracticeFocus: 'Python data structures, generators/decorators, REST APIs, and database integration.',
    weights: { programmingSkills: 0.30, technicalSkills: 0.20, sqlSkills: 0.16, projects: 0.14, aptitudeScore: 0.08, internships: 0.06, communicationSkills: 0.04, certifications: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 7.0, technicalSkills: 7.0, communicationSkills: 6.0, aptitudeScore: 68, projects: 2, internships: 1, cgpa: 6.8 },
  },
  {
    id: 'java-developer',
    name: 'Java Developer',
    category: 'Software Engineering',
    summary: 'Builds enterprise-grade applications using Java, Spring Boot, concurrency, and RDBMS.',
    coreSkills: ['Core Java & Collections', 'Spring Boot & REST', 'JVM & Multithreading', 'SQL & JPA/Hibernate', 'Unit Testing'],
    recommendedPracticeFocus: 'Java Collections, OOP, exception handling, Spring Boot APIs, and SQL optimization.',
    weights: { programmingSkills: 0.28, technicalSkills: 0.22, sqlSkills: 0.18, projects: 0.12, aptitudeScore: 0.08, internships: 0.06, communicationSkills: 0.04, cgpa: 0.02, certifications: 0.0 },
    benchmarks: { programmingSkills: 7.5, sqlSkills: 7.0, technicalSkills: 7.5, communicationSkills: 6.5, aptitudeScore: 68, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'application-developer',
    name: 'Application Developer',
    category: 'Web & Application Engineering',
    summary: 'Delivers cross-platform web, desktop, or mobile client applications with polished UX.',
    coreSkills: ['UI Architecture & State', 'API Consumption', 'Local Storage & Caching', 'Debugging & Profiling', 'Cross-Platform Tooling'],
    recommendedPracticeFocus: 'Component architecture, asynchronous state handling, API integration, and testing.',
    weights: { programmingSkills: 0.24, technicalSkills: 0.22, projects: 0.20, communicationSkills: 0.12, sqlSkills: 0.08, internships: 0.08, aptitudeScore: 0.04, certifications: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 7.0, sqlSkills: 6.0, technicalSkills: 7.0, communicationSkills: 7.0, aptitudeScore: 65, projects: 2, internships: 1, cgpa: 6.8 },
  },
  {
    id: 'cloud-engineer',
    name: 'Cloud Engineer',
    category: 'Infrastructure & Security',
    summary: 'Provisions resilient cloud infrastructure, containers, CI/CD pipelines, and observability.',
    coreSkills: ['Cloud Platforms (GCP/AWS)', 'Docker & Kubernetes', 'Linux & Networking', 'CI/CD & IaC', 'Monitoring & IAM'],
    recommendedPracticeFocus: 'Linux CLI, networking fundamentals, containerization, IAM policies, and CI/CD automation.',
    weights: { technicalSkills: 0.30, programmingSkills: 0.18, certifications: 0.16, projects: 0.14, sqlSkills: 0.08, internships: 0.06, communicationSkills: 0.05, aptitudeScore: 0.02, cgpa: 0.01 },
    benchmarks: { programmingSkills: 6.5, sqlSkills: 6.0, technicalSkills: 8.0, communicationSkills: 6.5, aptitudeScore: 65, projects: 2, internships: 1, cgpa: 6.8 },
  },
  {
    id: 'cybersecurity-analyst',
    name: 'Cybersecurity Analyst',
    category: 'Infrastructure & Security',
    summary: 'Protects applications and networks through threat modeling, vulnerability triage, and OWASP controls.',
    coreSkills: ['Network Security & TCP/IP', 'OWASP Top 10 & AppSec', 'Linux & Scripting', 'IAM & Cryptography Basics', 'Incident Triage'],
    recommendedPracticeFocus: 'OWASP vulnerabilities, network protocols, log analysis, authentication hardening, and scripting.',
    weights: { technicalSkills: 0.30, aptitudeScore: 0.18, programmingSkills: 0.16, certifications: 0.14, communicationSkills: 0.10, projects: 0.06, sqlSkills: 0.04, internships: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 6.5, sqlSkills: 6.0, technicalSkills: 8.0, communicationSkills: 7.0, aptitudeScore: 72, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'database-administrator',
    name: 'Database Administrator',
    category: 'Data & Analytics',
    summary: 'Ensures database availability, schema integrity, backup/recovery, and query performance.',
    coreSkills: ['SQL & Query Tuning', 'Normalization & Indexing', 'Backup, Recovery & Replication', 'Access Control & Auditing', 'Transaction Isolation'],
    recommendedPracticeFocus: 'Query execution plans, B-tree indexing, ACID transactions, normalization, and backup drills.',
    weights: { sqlSkills: 0.36, technicalSkills: 0.24, programmingSkills: 0.12, aptitudeScore: 0.10, certifications: 0.08, communicationSkills: 0.05, projects: 0.03, internships: 0.01, cgpa: 0.01 },
    benchmarks: { programmingSkills: 6.0, sqlSkills: 8.5, technicalSkills: 7.5, communicationSkills: 6.5, aptitudeScore: 68, projects: 2, internships: 1, cgpa: 7.0 },
  },
  {
    id: 'business-analyst',
    name: 'Business Analyst',
    category: 'Data & Analytics',
    summary: 'Bridges business stakeholders and engineering teams using requirements analysis, SQL, and KPIs.',
    coreSkills: ['Requirements Gathering & PRDs', 'SQL & Spreadsheet Modeling', 'KPI & Funnel Analysis', 'Stakeholder Communication', 'Process Mapping'],
    recommendedPracticeFocus: 'Case study structuring, SQL reporting, stakeholder communication, and quantitative reasoning.',
    weights: { communicationSkills: 0.28, aptitudeScore: 0.22, sqlSkills: 0.22, technicalSkills: 0.10, projects: 0.08, internships: 0.06, programmingSkills: 0.02, cgpa: 0.01, certifications: 0.01 },
    benchmarks: { programmingSkills: 5.0, sqlSkills: 7.5, technicalSkills: 6.0, communicationSkills: 8.0, aptitudeScore: 74, projects: 2, internships: 1, cgpa: 7.0 },
  },
];

export function getCareerRoleByName(name: string): CareerRoleDefinition | undefined {
  const normalized = name.trim().toLowerCase();
  return CAREER_ROLES.find((r) => r.name.toLowerCase() === normalized || r.id === normalized);
}

export function assessRoleEmployability(params: {
  features: StudentFeatures;
  baseMlProbability: number;
  baseStrengths: string[];
  baseWeakSkills: string[];
  baseSuggestions: string[];
  baseDisclaimer: string;
  targetRoleName: string;
}): {
  targetRole: string;
  roleAlignmentScore: number;
  employabilityProbability: number;
  predictedStatus: PredictedStatus;
  readinessLevel: ReadinessLevel;
  riskLevel: RiskLevel;
  strengths: string[];
  weakSkills: string[];
  roleSkillGaps: RoleSkillGapItem[];
  improvementSuggestions: string[];
  disclaimer: string;
} {
  const role = getCareerRoleByName(params.targetRoleName) || CAREER_ROLES[0];
  const f = params.features;

  // Normalized 0..100 feature scores relative to role benchmarks
  const norm = {
    programmingSkills: Math.min(100, (f.programmingSkills / role.benchmarks.programmingSkills) * 85),
    sqlSkills: Math.min(100, (f.sqlSkills / role.benchmarks.sqlSkills) * 85),
    technicalSkills: Math.min(100, (f.technicalSkills / role.benchmarks.technicalSkills) * 85),
    communicationSkills: Math.min(100, (f.communicationSkills / role.benchmarks.communicationSkills) * 85),
    aptitudeScore: Math.min(100, (f.aptitudeScore / role.benchmarks.aptitudeScore) * 85),
    projects: Math.min(100, (f.projects / Math.max(1, role.benchmarks.projects)) * 85),
    internships: Math.min(100, (f.internships / Math.max(1, role.benchmarks.internships)) * 85),
    certifications: Math.min(100, (f.certifications / 2) * 85),
    cgpa: Math.min(100, (f.cgpa / role.benchmarks.cgpa) * 85),
  };

  let weightedAlignment =
    norm.programmingSkills * role.weights.programmingSkills +
    norm.sqlSkills * role.weights.sqlSkills +
    norm.technicalSkills * role.weights.technicalSkills +
    norm.communicationSkills * role.weights.communicationSkills +
    norm.aptitudeScore * role.weights.aptitudeScore +
    norm.projects * role.weights.projects +
    norm.internships * role.weights.internships +
    norm.certifications * role.weights.certifications +
    norm.cgpa * role.weights.cgpa;

  if (f.backlogs > 0) {
    weightedAlignment = Math.max(10, weightedAlignment - f.backlogs * 9);
  }
  if (f.attendancePercentage < 75) {
    weightedAlignment = Math.max(10, weightedAlignment - 7);
  }

  const roleAlignmentScore = Number(Math.min(99, Math.max(5, weightedAlignment)).toFixed(2));

  // Transparently blend baseline ML placement probability (60%) + role competency alignment (40%)
  const blended = params.baseMlProbability * 0.6 + roleAlignmentScore * 0.4;
  const employabilityProbability = Number(Math.min(99.5, Math.max(1, blended)).toFixed(2));

  const predictedStatus: PredictedStatus = employabilityProbability >= 50 ? 'Placed' : 'Not Placed';
  const riskLevel: RiskLevel =
    employabilityProbability >= 70 ? 'Low' : employabilityProbability >= 45 ? 'Medium' : 'High';

  const readinessLevel: ReadinessLevel =
    employabilityProbability >= 78 && roleAlignmentScore >= 75
      ? 'High Readiness'
      : employabilityProbability >= 60
      ? 'Moderate Readiness'
      : employabilityProbability >= 42
      ? 'Developing'
      : 'Needs Preparation';

  const gapChecks: Array<{
    skill: string;
    currentValue: number;
    targetBenchmark: number;
    unit: string;
  }> = [
    { skill: 'Programming Skills', currentValue: f.programmingSkills, targetBenchmark: role.benchmarks.programmingSkills, unit: '/10' },
    { skill: 'SQL & Databases', currentValue: f.sqlSkills, targetBenchmark: role.benchmarks.sqlSkills, unit: '/10' },
    { skill: 'Core Technical Skills', currentValue: f.technicalSkills, targetBenchmark: role.benchmarks.technicalSkills, unit: '/10' },
    { skill: 'Communication Skills', currentValue: f.communicationSkills, targetBenchmark: role.benchmarks.communicationSkills, unit: '/10' },
    { skill: 'Aptitude Score', currentValue: f.aptitudeScore, targetBenchmark: role.benchmarks.aptitudeScore, unit: '%' },
    { skill: 'Portfolio Projects', currentValue: f.projects, targetBenchmark: role.benchmarks.projects, unit: '' },
    { skill: 'Internships', currentValue: f.internships, targetBenchmark: role.benchmarks.internships, unit: '' },
    { skill: 'Verified CGPA', currentValue: f.cgpa, targetBenchmark: role.benchmarks.cgpa, unit: '/10' },
  ];

  const roleSkillGaps: RoleSkillGapItem[] = gapChecks.map((item) => {
    const ratio = item.targetBenchmark > 0 ? item.currentValue / item.targetBenchmark : 1;
    const status: 'Met' | 'Close' | 'Gap' =
      ratio >= 1 ? 'Met' : ratio >= 0.8 ? 'Close' : 'Gap';
    return {
      ...item,
      status,
    };
  });

  const strengths = [...params.baseStrengths];
  for (const g of roleSkillGaps) {
    if (g.status === 'Met' && g.skill !== 'Verified CGPA') {
      const tag = `${role.name} benchmark met: ${g.skill} (${g.currentValue}${g.unit})`;
      if (!strengths.includes(tag)) strengths.push(tag);
    }
  }

  const weakSkills = [...params.baseWeakSkills];
  const improvementSuggestions = [...params.baseSuggestions];

  for (const g of roleSkillGaps) {
    if (g.status === 'Gap') {
      const gapMsg = `${g.skill} below ${role.name} target (${g.currentValue}${g.unit} vs ${g.targetBenchmark}${g.unit})`;
      if (!weakSkills.includes(gapMsg)) weakSkills.push(gapMsg);
    }
  }

  improvementSuggestions.unshift(
    `For ${role.name}, prioritize: ${role.recommendedPracticeFocus}`,
  );

  const disclaimer =
    `${params.baseDisclaimer} Role-specific employability (${role.name}) combines this base ML score (60%) with a transparent competency-weighted rubric (40%) rather than claiming role-labeled ML accuracy, since the underlying training dataset does not include job-role labels.`;

  return {
    targetRole: role.name,
    roleAlignmentScore,
    employabilityProbability,
    predictedStatus,
    readinessLevel,
    riskLevel,
    strengths: strengths.slice(0, 6),
    weakSkills: weakSkills.slice(0, 6),
    roleSkillGaps,
    improvementSuggestions: improvementSuggestions.slice(0, 6),
    disclaimer,
  };
}
