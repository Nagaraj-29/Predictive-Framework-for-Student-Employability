export type UserRole = 'student' | 'admin';

export type VerificationStatus =
  | 'Not Submitted'
  | 'Pending Admin Verification'
  | 'Approved'
  | 'Rejected';

export interface AcademicData {
  cgpa: number;
  tenthPercentage: number;
  twelfthPercentage: number;
  attendancePercentage: number;
  backlogs: number;
}

export interface StudentFeatures extends AcademicData {
  internships: number;
  projects: number;
  certifications: number;
  programmingSkills: number;
  sqlSkills: number;
  technicalSkills: number;
  communicationSkills: number;
  aptitudeScore: number;
}

export interface AuthUser {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface StudentNotification {
  id: string;
  type: 'verification_approved' | 'verification_rejected' | 'info';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  // Legacy/convenience mirrors of currently approved academic data (null until approved)
  cgpa: number | null;
  tenthPercentage: number | null;
  twelfthPercentage: number | null;
  attendancePercentage: number | null;
  backlogs: number;
  // Official verified academic snapshot
  approvedAcademic: AcademicData | null;
  verificationStatus: VerificationStatus;
  lastVerifiedBy?: string;
  lastVerifiedAt?: string;
  lastAdminRemarks?: string;
  // Non-academic skills & experience
  internships: number;
  projects: number;
  certifications: number;
  programmingSkills: number | null;
  sqlSkills: number | null;
  technicalSkills: number | null;
  communicationSkills: number | null;
  aptitudeScore: number | null;
  // Target career roles
  primaryTargetRole: string | null;
  secondaryTargetRoles: string[];
  profileCompletion: number;
  updatedAt: string;
}

export interface AcademicVerificationRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  submittedAcademic: AcademicData;
  previousApprovedAcademic: AcademicData | null;
  status: 'Pending Admin Verification' | 'Approved' | 'Rejected';
  studentNote?: string;
  adminRemarks?: string;
  verifiedBy?: {
    uid: string;
    name: string;
    email: string;
  };
  submittedAt: string;
  verifiedAt?: string;
}

export interface CareerRoleDefinition {
  id: string;
  name: string;
  category: string;
  summary: string;
  coreSkills: string[];
  recommendedPracticeFocus: string;
  weights: {
    programmingSkills: number;
    sqlSkills: number;
    technicalSkills: number;
    communicationSkills: number;
    aptitudeScore: number;
    projects: number;
    internships: number;
    certifications: number;
    cgpa: number;
  };
  benchmarks: {
    programmingSkills: number;
    sqlSkills: number;
    technicalSkills: number;
    communicationSkills: number;
    aptitudeScore: number;
    projects: number;
    internships: number;
    cgpa: number;
  };
}

export interface RoleSkillGapItem {
  skill: string;
  currentValue: number;
  targetBenchmark: number;
  unit: string;
  status: 'Met' | 'Close' | 'Gap';
}

export type RiskLevel = 'Low' | 'Medium' | 'High';
export type PredictedStatus = 'Placed' | 'Not Placed';
export type ReadinessLevel =
  | 'High Readiness'
  | 'Moderate Readiness'
  | 'Developing'
  | 'Needs Preparation';

export interface PredictionRecord {
  id: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  targetRole: string;
  inputFeatures: StudentFeatures;
  baseMlProbability: number;
  roleAlignmentScore: number;
  placementProbability: number;
  predictedStatus: PredictedStatus;
  readinessLevel: ReadinessLevel;
  riskLevel: RiskLevel;
  modelUsed: string;
  strengths: string[];
  weakSkills: string[];
  roleSkillGaps: RoleSkillGapItem[];
  improvementSuggestions: string[];
  disclaimer: string;
  createdAt: string;
}

export interface RecommendationItem {
  category: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  reason: string;
  actionPlan: string;
}

export interface CareerTrack {
  role: string;
  fit: string;
  rationale: string;
}

export interface CareerRecommendationsData {
  uid: string;
  items: RecommendationItem[];
  strengths: string[];
  weakAreas: string[];
  careerTracks: CareerTrack[];
  updatedAt: string;
}

export interface LearningRoadmapWeek {
  week: number;
  focusTitle: string;
  objectives: string[];
  exercises: string[];
}

export interface LearningRoadmapData {
  id: string;
  targetRole: string;
  skillsToLearn: string[];
  learningOrder: string[];
  weeklyPlan: LearningRoadmapWeek[];
  practicalExercises: string[];
  suggestedProjects: Array<{ title: string; description: string; skillsPracticed: string[] }>;
  createdAt: string;
}

export interface InterviewQuestionItem {
  id: string;
  type: 'Technical' | 'HR';
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
  topic: string;
  question: string;
  expectedKeyPoints: string[];
}

export interface AnswerEvaluationResult {
  id: string;
  contextType: 'interview' | 'coding' | 'mock_interview';
  targetRole: string;
  question: string;
  studentAnswer: string;
  score: number;
  strengths: string[];
  gaps: string[];
  feedback: string;
  suggestedBetterAnswer: string;
  createdAt: string;
}

export interface MockInterviewTurn {
  turnNumber: number;
  question: string;
  difficulty: string;
  studentAnswer?: string;
  score?: number;
  feedback?: string;
  suggestedBetterAnswer?: string;
}

export interface MockInterviewSession {
  id: string;
  targetRole: string;
  status: 'in_progress' | 'completed';
  maxQuestions: number;
  turns: MockInterviewTurn[];
  averageScore?: number;
  overallSummary?: string;
  startedAt: string;
  completedAt?: string;
}

export interface CodingExerciseItem {
  id: string;
  targetRole: string;
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
  topic: string;
  title: string;
  problemStatement: string;
  sampleInputOrContext: string;
  hints: string[];
  createdAt: string;
}

export interface ResumeReviewData {
  id: string;
  targetRole: string;
  alignmentScore: number;
  summary: string;
  skillSuggestions: string[];
  projectSuggestions: string[];
  certificationSuggestions: string[];
  structureSuggestions: string[];
  missingKeywords: string[];
  createdAt: string;
}

export interface AptitudeQuestionItem {
  id: string;
  category: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AptitudeAttemptRecord {
  id: string;
  category: string;
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
  createdAt: string;
}

export interface StudentAiPreparationState {
  uid: string;
  completedSkills: string[];
  roadmaps: LearningRoadmapData[];
  interviewQuestionSets: Array<{
    id: string;
    targetRole: string;
    questions: InterviewQuestionItem[];
    createdAt: string;
  }>;
  answerEvaluations: AnswerEvaluationResult[];
  mockInterviews: MockInterviewSession[];
  codingExercises: CodingExerciseItem[];
  resumeReviews: ResumeReviewData[];
  aptitudeAttempts: AptitudeAttemptRecord[];
  updatedAt: string;
}

export interface CareerReadinessSummary {
  profile: StudentProfile;
  latestVerificationRequest: AcademicVerificationRequest | null;
  verificationHistory: AcademicVerificationRequest[];
  notifications: StudentNotification[];
  latestPrediction: PredictionRecord | null;
  aiSummary: {
    overallProgressPercent: number;
    completedSkillsCount: number;
    totalTargetSkillsCount: number;
    completedSkills: string[];
    remainingSkills: string[];
    interviewPracticeCount: number;
    averageInterviewScore: number | null;
    aptitudeAttemptsCount: number;
    averageAptitudeScore: number | null;
    roadmapsCount: number;
    resumeReviewsCount: number;
  };
}

export interface AdminStatistics {
  summary: {
    totalStudents: number;
    totalPredictions: number;
    placedPredictions: number;
    notPlacedPredictions: number;
    placementPercentage: number;
    approvedStudentsCount: number;
    pendingVerificationsCount: number;
    rejectedVerificationsCount: number;
  };
  cgpaDistribution: Record<string, number>;
  averageSkills: Record<string, number>;
  riskDistribution: Record<RiskLevel, number>;
  roleDistribution: Array<{ role: string; studentCount: number }>;
  roleEmployability: Array<{
    role: string;
    predictionCount: number;
    avgProbability: number;
    avgAlignment: number;
  }>;
  commonSkillGaps: Array<{ skill: string; count: number }>;
  aiPreparationUsage: {
    activeLearners: number;
    totalRoadmaps: number;
    totalInterviewEvaluations: number;
    totalMockInterviews: number;
    totalCodingExercises: number;
    totalResumeReviews: number;
    totalAptitudeAttempts: number;
    avgAptitudeScore: number;
    avgInterviewScore: number;
  };
  studentPerformance: Array<{
    studentName: string;
    targetRole: string;
    probability: number;
    cgpa: number;
    status: PredictedStatus;
  }>;
}

export interface ModelMetric {
  modelName: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  isSelected: boolean;
  confusionMatrix: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  };
}

export interface ModelPerformanceData {
  selectedModel: string;
  selectionCriterion: string;
  datasetInfo: {
    type: string;
    totalRecords: number;
    trainRecords: number;
    testRecords: number;
    placedRatio: number;
    limitations: string;
  };
  models: ModelMetric[];
  featureColumns: string[];
  trainedAt: string;
}
