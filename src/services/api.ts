import type {
  AcademicData,
  AcademicVerificationRequest,
  AdminStatistics,
  AnswerEvaluationResult,
  AptitudeAttemptRecord,
  AptitudeQuestionItem,
  AuthUser,
  CareerReadinessSummary,
  CareerRecommendationsData,
  CareerRoleDefinition,
  CodingExerciseItem,
  LearningRoadmapData,
  MockInterviewSession,
  ModelPerformanceData,
  PredictionRecord,
  ResumeReviewData,
  StudentAiPreparationState,
  StudentNotification,
  StudentProfile,
  UserRole,
  VerificationStatus,
} from '../types';

// Stored only in JS memory (never localStorage/sessionStorage).
// Persistent refresh recovery relies on the server-issued HttpOnly session cookie.
let memoryToken: string | null = null;

export function getStoredToken(): string | null {
  return memoryToken;
}

export function setStoredToken(token: string | null): void {
  memoryToken = token;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<{ success: boolean; data: T; message?: string }> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    message?: string;
    errors?: string[];
  };

  if (!response.ok) {
    const message =
      payload.errors && payload.errors.length > 0
        ? payload.errors.join(' ')
        : payload.message || 'Request failed';
    throw new Error(message);
  }

  return {
    success: Boolean(payload.success),
    data: payload.data as T,
    message: payload.message,
  };
}

export interface NonAcademicProfilePayload {
  fullName: string;
  internships: number;
  projects: number;
  certifications: number;
  programmingSkills: number;
  sqlSkills: number;
  technicalSkills: number;
  communicationSkills: number;
  aptitudeScore: number;
  primaryTargetRole?: string;
  secondaryTargetRoles?: string[];
}

export interface PredictEmployabilityPayload {
  targetRole: string;
  internships: number;
  projects: number;
  certifications: number;
  programmingSkills: number;
  sqlSkills: number;
  technicalSkills: number;
  communicationSkills: number;
  aptitudeScore: number;
}

export interface AcademicVerificationStatusResponse {
  approvedAcademic: AcademicData | null;
  verificationStatus: VerificationStatus;
  lastVerifiedBy?: string;
  lastVerifiedAt?: string;
  lastAdminRemarks?: string;
  latestRequest: AcademicVerificationRequest | null;
  history: AcademicVerificationRequest[];
}

export const api = {
  getCareerRoles: () => request<CareerRoleDefinition[]>('/career-roles'),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    primaryTargetRole?: string;
    initialAcademic?: AcademicData | null;
    studentNote?: string;
  }) =>
    request<{ token: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; expectedRole?: UserRole }) =>
    request<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<AuthUser>('/auth/me'),

  logout: () => request<null>('/auth/logout', { method: 'POST' }),

  getStudentProfile: () => request<StudentProfile>('/student/profile'),

  updateStudentProfile: (payload: NonAcademicProfilePayload) =>
    request<StudentProfile>('/student/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getNotifications: () => request<StudentNotification[]>('/student/notifications'),

  markNotificationsRead: () => request<null>('/student/notifications/read', { method: 'POST' }),

  submitAcademicVerification: (payload: AcademicData & { studentNote?: string }) =>
    request<AcademicVerificationRequest>('/academic/verification-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAcademicVerificationStatus: () =>
    request<AcademicVerificationStatusResponse>('/academic/verification-status'),

  predictPlacement: (payload: PredictEmployabilityPayload) =>
    request<PredictionRecord>('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPredictionHistory: () => request<PredictionRecord[]>('/predictions/history'),

  getRecommendations: () => request<CareerRecommendationsData>('/recommendations'),

  getCareerReadinessSummary: () => request<CareerReadinessSummary>('/career-readiness'),

  // AI Career Preparation Hub
  getAiPreparationSummary: () =>
    request<{
      provider: string;
      targetRole: string;
      state: StudentAiPreparationState;
      summary: CareerReadinessSummary['aiSummary'];
    }>('/ai/preparation-summary'),

  toggleCompletedSkill: (payload: { skillName: string; completed: boolean }) =>
    request<{
      completedSkills: string[];
      summary: CareerReadinessSummary['aiSummary'];
    }>('/ai/skills-progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateLearningRoadmap: (payload: { targetRole?: string }) =>
    request<LearningRoadmapData>('/ai/learning-roadmap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateInterviewQuestions: (payload: { targetRole?: string; focusTopic?: string }) =>
    request<{
      id: string;
      targetRole: string;
      questions: Array<{
        id: string;
        type: 'Technical' | 'HR';
        difficulty: 'Basic' | 'Intermediate' | 'Advanced';
        topic: string;
        question: string;
        expectedKeyPoints: string[];
      }>;
      createdAt: string;
    }>('/ai/interview-questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  evaluateAnswer: (payload: {
    contextType: 'interview' | 'coding';
    targetRole?: string;
    question: string;
    studentAnswer: string;
  }) =>
    request<AnswerEvaluationResult>('/ai/evaluate-answer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  mockInterviewAction: (payload: {
    action: 'start' | 'answer';
    sessionId?: string;
    targetRole?: string;
    studentAnswer?: string;
    maxQuestions?: number;
  }) =>
    request<MockInterviewSession>('/ai/mock-interview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateCodingExercise: (payload: {
    targetRole?: string;
    difficulty?: 'Basic' | 'Intermediate' | 'Advanced';
    topic?: string;
  }) =>
    request<CodingExerciseItem>('/ai/coding-practice', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewResume: (payload: { targetRole?: string; resumeText: string }) =>
    request<ResumeReviewData>('/ai/resume-review', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateAptitudePractice: (payload: {
    category?: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability' | 'Mixed';
    count?: number;
  }) =>
    request<{ category: string; questions: AptitudeQuestionItem[] }>('/ai/aptitude-practice', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitAptitudeScore: (payload: {
    category: string;
    totalQuestions: number;
    correctCount: number;
  }) =>
    request<AptitudeAttemptRecord>('/ai/aptitude-submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin endpoints
  getAdminAcademicRequests: () =>
    request<AcademicVerificationRequest[]>('/admin/academic-requests'),

  approveAcademicRequest: (requestId: string, remarks?: string) =>
    request<AcademicVerificationRequest>(`/admin/academic-requests/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ remarks }),
    }),

  rejectAcademicRequest: (requestId: string, reason: string) =>
    request<AcademicVerificationRequest>(`/admin/academic-requests/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getAdminStudents: () => request<StudentProfile[]>('/admin/students'),

  getAdminPredictions: () => request<PredictionRecord[]>('/admin/predictions'),

  getAdminStatistics: () => request<AdminStatistics>('/admin/statistics'),

  getModelPerformance: () => request<ModelPerformanceData>('/admin/model-performance'),

  retrainModel: (seed?: number) =>
    request<ModelPerformanceData>('/admin/retrain', {
      method: 'POST',
      body: JSON.stringify({ seed }),
    }),
};
