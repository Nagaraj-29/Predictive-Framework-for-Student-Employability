import 'dotenv/config';
import express, { type NextFunction, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { aiProvider, AiServiceError } from './server/aiProvider.ts';
import {
  authorizeRoles,
  clearSessionCookie,
  extractCookieToken,
  hashPassword,
  setSessionCookie,
  signToken,
  verifyPassword,
  verifyToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  assessRoleEmployability,
  CAREER_ROLES,
  getCareerRoleByName,
} from './server/careerRoles.ts';
import { mlEngine } from './server/mlEngine.ts';
import { generateCareerRecommendations } from './server/recommendations.ts';
import { dataStore } from './server/store.ts';
import {
  calculateProfileCompletion,
  parseAndValidateAcademicData,
  parseAndValidateNonAcademicProfile,
} from './server/validate.ts';
import type {
  AcademicData,
  AdminStatistics,
  CareerReadinessSummary,
  StudentProfile,
} from './src/types.ts';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

function authenticateUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : null;
  const cookieToken = extractCookieToken(req.headers.cookie);
  const token = bearerToken || cookieToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in.',
    });
  }

  // If authenticated via cookie on a mutating request without Bearer, verify same-origin or custom header
  if (!bearerToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    const hasCustomHeader = Boolean(req.headers['x-requested-with']);
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host && !hasCustomHeader) {
          return res.status(403).json({ success: false, message: 'Cross-origin request blocked.' });
        }
      } catch {
        return res.status(403).json({ success: false, message: 'Invalid request origin.' });
      }
    } else if (!hasCustomHeader) {
      return res.status(403).json({ success: false, message: 'Missing request verification header.' });
    }
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }

  const user = dataStore.getUserById(decoded.uid);
  if (!user || user.tokenVersion !== decoded.tokenVersion) {
    return res.status(401).json({
      success: false,
      message: 'Session has been revoked. Please sign in again.',
    });
  }

  req.user = {
    uid: user.uid,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
  return next();
}

function handleAiError(res: Response, err: unknown) {
  if (err instanceof AiServiceError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  const message = err instanceof Error ? err.message : 'AI service request failed.';
  return res.status(500).json({ success: false, message });
}

function computeAiSummary(uid: string, profile: StudentProfile) {
  const prep = dataStore.getOrInitAiPreparation(uid);
  const activeRole = getCareerRoleByName(profile.primaryTargetRole || 'Software Developer') || CAREER_ROLES[0];
  const latestRoadmap = prep.roadmaps[0];
  const targetSkills =
    latestRoadmap && latestRoadmap.skillsToLearn.length > 0
      ? latestRoadmap.skillsToLearn
      : activeRole.coreSkills;

  const uniqueTargetSkills = Array.from(new Set(targetSkills));
  const completedSet = new Set(prep.completedSkills);
  const completedSkills = uniqueTargetSkills.filter((s) => completedSet.has(s));
  const remainingSkills = uniqueTargetSkills.filter((s) => !completedSet.has(s));

  const roadmapProgress =
    uniqueTargetSkills.length > 0
      ? (completedSkills.length / uniqueTargetSkills.length) * 50
      : 0;
  const practiceProgress = Math.min(
    50,
    prep.answerEvaluations.length * 8 +
      prep.mockInterviews.length * 10 +
      prep.aptitudeAttempts.length * 6 +
      prep.resumeReviews.length * 8,
  );

  const evalScores = prep.answerEvaluations.map((e) => e.score);
  const avgInterviewScore =
    evalScores.length > 0
      ? Number((evalScores.reduce((a, b) => a + b, 0) / evalScores.length).toFixed(1))
      : null;

  const aptScores = prep.aptitudeAttempts.map((a) => a.scorePercentage);
  const avgAptitudeScore =
    aptScores.length > 0
      ? Number((aptScores.reduce((a, b) => a + b, 0) / aptScores.length).toFixed(1))
      : null;

  return {
    overallProgressPercent: Math.min(100, Math.round(roadmapProgress + practiceProgress)),
    completedSkillsCount: completedSkills.length,
    totalTargetSkillsCount: uniqueTargetSkills.length,
    completedSkills,
    remainingSkills,
    interviewPracticeCount: prep.answerEvaluations.length + prep.mockInterviews.length,
    averageInterviewScore: avgInterviewScore,
    aptitudeAttemptsCount: prep.aptitudeAttempts.length,
    averageAptitudeScore: avgAptitudeScore,
    roadmapsCount: prep.roadmaps.length,
    resumeReviewsCount: prep.resumeReviews.length,
  };
}

// Health & Career Roles Catalog
app.get('/api/health', (_req, res) => {
  const perf = mlEngine.getPerformance();
  res.json({
    success: true,
    service: 'PF-SECR Full-Stack API',
    selectedModel: perf.selectedModel,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/career-roles', (_req, res) => {
  return res.json({ success: true, data: CAREER_ROLES });
});

// Auth routes
app.post('/api/auth/register', (req, res) => {
  const { fullName, email, password, primaryTargetRole, initialAcademic, studentNote } =
    req.body as {
      fullName?: string;
      email?: string;
      password?: string;
      primaryTargetRole?: string;
      initialAcademic?: Record<string, unknown> | null;
      studentNote?: string;
    };

  if (!fullName || !fullName.trim()) {
    return res.status(400).json({ success: false, message: 'Full name is required.' });
  }
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'Valid email is required.' });
  }
  if (!password || password.length < 6) {
    return res
      .status(400)
      .json({ success: false, message: 'Password must be at least 6 characters long.' });
  }

  let validatedAcademic: AcademicData | null = null;
  if (initialAcademic && typeof initialAcademic === 'object') {
    const check = parseAndValidateAcademicData(initialAcademic);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid initial academic marks.',
        errors: check.errors,
      });
    }
    validatedAcademic = check.cleaned;
  }

  const existing = dataStore.getUserByEmail(email);
  if (existing) {
    return res
      .status(409)
      .json({ success: false, message: 'An account with this email already exists.' });
  }

  const validRole = primaryTargetRole ? getCareerRoleByName(primaryTargetRole)?.name : undefined;

  const { user, verificationRequest } = dataStore.createStudentUser({
    fullName,
    email,
    passwordHash: hashPassword(password),
    primaryTargetRole: validRole || 'Software Developer',
    initialAcademic: validatedAcademic,
    studentNote,
  });

  const token = signToken({
    uid: user.uid,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });
  setSessionCookie(req, res, token);

  return res.status(201).json({
    success: true,
    message: verificationRequest
      ? 'Student registered. Submitted academic marks are pending admin verification.'
      : 'Student account registered successfully.',
    data: {
      token,
      user: {
        uid: user.uid,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password, expectedRole } = req.body as {
    email?: string;
    password?: string;
    expectedRole?: 'student' | 'admin';
  };

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  const user = dataStore.getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (expectedRole && user.role !== expectedRole) {
    return res.status(403).json({
      success: false,
      message: `Access denied. This portal requires ${expectedRole} privileges.`,
    });
  }

  dataStore.updateUserLogin(user.uid);
  const token = signToken({
    uid: user.uid,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });
  setSessionCookie(req, res, token);

  return res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: {
        uid: user.uid,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    },
  });
});

app.get('/api/auth/me', authenticateUser, (req: AuthenticatedRequest, res) => {
  return res.json({ success: true, data: req.user });
});

app.post('/api/auth/logout', authenticateUser, (req: AuthenticatedRequest, res) => {
  if (req.user) {
    dataStore.revokeUserTokens(req.user.uid);
  }
  clearSessionCookie(req, res);
  return res.json({ success: true, message: 'Logged out successfully.' });
});

// Student profile (non-academic skills, projects, target career roles ONLY — never modifies approvedAcademic)
app.get('/api/student/profile', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const profile = dataStore.getStudentProfile(req.user!.uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }
  return res.json({ success: true, data: profile });
});

app.put('/api/student/profile', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const uid = req.user!.uid;
  const existing = dataStore.getStudentProfile(uid);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }

  const fullName = req.body.fullName ? String(req.body.fullName).trim() : '';
  if (!fullName) {
    return res.status(400).json({ success: false, message: 'Full name is required.' });
  }

  const { valid, errors, cleaned } = parseAndValidateNonAcademicProfile(
    req.body as Record<string, unknown>,
  );
  if (!valid) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  let primaryTargetRole = existing.primaryTargetRole || 'Software Developer';
  if (typeof req.body.primaryTargetRole === 'string' && req.body.primaryTargetRole.trim()) {
    const matched = getCareerRoleByName(req.body.primaryTargetRole);
    if (!matched) {
      return res.status(400).json({ success: false, message: 'Invalid primary target career role.' });
    }
    primaryTargetRole = matched.name;
  }

  let secondaryTargetRoles: string[] = existing.secondaryTargetRoles || [];
  if (Array.isArray(req.body.secondaryTargetRoles)) {
    const mappedRoles: string[] = req.body.secondaryTargetRoles
      .map((r: unknown) => (typeof r === 'string' ? getCareerRoleByName(r)?.name : undefined))
      .filter((r: string | undefined): r is string => Boolean(r) && r !== primaryTargetRole);
    secondaryTargetRoles = Array.from(new Set<string>(mappedRoles)).slice(0, 3);
  }

  const now = new Date().toISOString();
  // Explicitly preserve approvedAcademic, verificationStatus, and verified academic mirrors
  const updatedProfile: StudentProfile = {
    ...existing,
    uid,
    fullName,
    email: req.user!.email,
    ...cleaned,
    primaryTargetRole,
    secondaryTargetRoles,
    updatedAt: now,
  };
  updatedProfile.profileCompletion = calculateProfileCompletion(
    updatedProfile as unknown as Record<string, unknown>,
  );

  dataStore.saveStudentProfile(uid, updatedProfile);
  const recommendations = generateCareerRecommendations(updatedProfile);
  dataStore.saveRecommendations(uid, recommendations);

  return res.json({
    success: true,
    message: 'Skill profile and target career role updated. Verified academic marks remain unchanged.',
    data: updatedProfile,
  });
});

app.get('/api/student/notifications', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  return res.json({ success: true, data: dataStore.getNotifications(req.user!.uid) });
});

app.post('/api/student/notifications/read', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  dataStore.markNotificationsRead(req.user!.uid);
  return res.json({ success: true });
});

// Academic Verification Workflow
app.post('/api/academic/verification-request', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const { valid, errors, cleaned } = parseAndValidateAcademicData(
    req.body as Record<string, unknown>,
  );
  if (!valid) {
    return res.status(400).json({
      success: false,
      message: 'Academic verification submission failed validation.',
      errors,
    });
  }

  const studentNote = typeof req.body.studentNote === 'string' ? req.body.studentNote.slice(0, 300) : undefined;
  const created = dataStore.submitAcademicVerificationRequest({
    uid: req.user!.uid,
    submittedAcademic: cleaned,
    studentNote,
  });

  return res.status(201).json({
    success: true,
    message: 'Academic marks submitted for administrator verification.',
    data: created,
  });
});

app.get('/api/academic/verification-status', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const profile = dataStore.getStudentProfile(req.user!.uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }
  const history = dataStore.getVerificationRequestsByStudent(req.user!.uid);
  return res.json({
    success: true,
    data: {
      approvedAcademic: profile.approvedAcademic,
      verificationStatus: profile.verificationStatus,
      lastVerifiedBy: profile.lastVerifiedBy,
      lastVerifiedAt: profile.lastVerifiedAt,
      lastAdminRemarks: profile.lastAdminRemarks,
      latestRequest: history[0] || null,
      history,
    },
  });
});

app.get('/api/admin/academic-requests', authenticateUser, authorizeRoles('admin'), (_req, res) => {
  return res.json({ success: true, data: dataStore.getAllVerificationRequests() });
});

app.post('/api/admin/academic-requests/:id/approve', authenticateUser, authorizeRoles('admin'), (req: AuthenticatedRequest, res) => {
  const remarks = typeof req.body?.remarks === 'string' ? req.body.remarks.slice(0, 400) : undefined;
  const updated = dataStore.approveAcademicRequest({
    requestId: req.params.id,
    adminUser: req.user!,
    remarks,
  });
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Verification request not found.' });
  }
  return res.json({
    success: true,
    message: 'Academic marks verified and approved.',
    data: updated,
  });
});

app.post('/api/admin/academic-requests/:id/reject', authenticateUser, authorizeRoles('admin'), (req: AuthenticatedRequest, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (!reason) {
    return res.status(400).json({
      success: false,
      message: 'A rejection reason is required before rejecting academic marks.',
    });
  }

  const updated = dataStore.rejectAcademicRequest({
    requestId: req.params.id,
    adminUser: req.user!,
    reason: reason.slice(0, 400),
  });
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Verification request not found.' });
  }
  return res.json({
    success: true,
    message: 'Academic verification request rejected. Previously approved marks remain intact.',
    data: updated,
  });
});

// Role-Based Employability Prediction & Readiness
app.post('/api/predict', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const uid = req.user!.uid;
  const profile = dataStore.getStudentProfile(uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }

  // SECURITY RULE: Predictions MUST strictly use official admin-approved academic marks.
  if (!profile.approvedAcademic) {
    return res.status(400).json({
      success: false,
      message:
        profile.verificationStatus === 'Pending Admin Verification'
          ? 'Your academic marks are still pending administrator verification. Predictions are enabled once an admin approves your marks.'
          : 'No approved academic marks found. Submit your academic marks for admin verification first.',
    });
  }

  const targetRoleInput =
    typeof req.body.targetRole === 'string' && req.body.targetRole.trim()
      ? req.body.targetRole
      : profile.primaryTargetRole || 'Software Developer';
  const roleDef = getCareerRoleByName(targetRoleInput);
  if (!roleDef) {
    return res.status(400).json({ success: false, message: 'Please select a valid target career role.' });
  }

  const { valid, errors, cleaned: skillsCleaned } = parseAndValidateNonAcademicProfile(
    req.body as Record<string, unknown>,
  );
  if (!valid) {
    return res.status(400).json({
      success: false,
      message: 'Invalid skill or experience input data.',
      errors,
    });
  }

  // Combine server-verified approvedAcademic with validated non-academic skills/experience
  const verifiedFeatures = {
    ...profile.approvedAcademic,
    ...skillsCleaned,
  };

  const baseMl = mlEngine.predict(verifiedFeatures);
  const roleAssessment = assessRoleEmployability({
    features: verifiedFeatures,
    baseMlProbability: baseMl.placementProbability,
    baseStrengths: baseMl.strengths,
    baseWeakSkills: baseMl.weakSkills,
    baseSuggestions: baseMl.improvementSuggestions,
    baseDisclaimer: baseMl.disclaimer,
    targetRoleName: roleDef.name,
  });

  const now = new Date().toISOString();
  const savedPrediction = dataStore.addPrediction({
    uid,
    studentName: profile.fullName,
    studentEmail: profile.email,
    targetRole: roleAssessment.targetRole,
    inputFeatures: verifiedFeatures,
    baseMlProbability: baseMl.placementProbability,
    roleAlignmentScore: roleAssessment.roleAlignmentScore,
    placementProbability: roleAssessment.employabilityProbability,
    predictedStatus: roleAssessment.predictedStatus,
    readinessLevel: roleAssessment.readinessLevel,
    riskLevel: roleAssessment.riskLevel,
    modelUsed: baseMl.modelUsed,
    strengths: roleAssessment.strengths,
    weakSkills: roleAssessment.weakSkills,
    roleSkillGaps: roleAssessment.roleSkillGaps,
    improvementSuggestions: roleAssessment.improvementSuggestions,
    disclaimer: roleAssessment.disclaimer,
    createdAt: now,
  });

  // Update only non-academic skills + primaryTargetRole on profile
  const updatedProfile: StudentProfile = {
    ...profile,
    ...skillsCleaned,
    primaryTargetRole: roleDef.name,
    updatedAt: now,
  };
  updatedProfile.profileCompletion = calculateProfileCompletion(
    updatedProfile as unknown as Record<string, unknown>,
  );
  dataStore.saveStudentProfile(uid, updatedProfile);
  dataStore.saveRecommendations(uid, generateCareerRecommendations(updatedProfile));

  return res.json({
    success: true,
    message: 'Role-specific employability assessment generated successfully.',
    data: savedPrediction,
  });
});

app.get('/api/predictions/history', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  return res.json({ success: true, data: dataStore.getPredictionsByUser(req.user!.uid) });
});

app.get('/api/recommendations', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const uid = req.user!.uid;
  const existing = dataStore.getRecommendations(uid);
  if (existing) {
    return res.json({ success: true, data: existing });
  }
  const profile = dataStore.getStudentProfile(uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }
  return res.json({
    success: true,
    data: dataStore.saveRecommendations(uid, generateCareerRecommendations(profile)),
  });
});

app.get('/api/career-readiness', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const uid = req.user!.uid;
  const profile = dataStore.getStudentProfile(uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }
  const verificationHistory = dataStore.getVerificationRequestsByStudent(uid);
  const predictions = dataStore.getPredictionsByUser(uid);
  const notifications = dataStore.getNotifications(uid);
  const aiSummary = computeAiSummary(uid, profile);

  const summary: CareerReadinessSummary = {
    profile,
    latestVerificationRequest: verificationHistory[0] || null,
    verificationHistory,
    notifications,
    latestPrediction: predictions[0] || null,
    aiSummary,
  };

  return res.json({ success: true, data: summary });
});

// AI Career Preparation Hub routes
app.get('/api/ai/preparation-summary', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const uid = req.user!.uid;
  const profile = dataStore.getStudentProfile(uid);
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Student profile not found.' });
  }
  const state = dataStore.getOrInitAiPreparation(uid);
  const aiSummary = computeAiSummary(uid, profile);
  return res.json({
    success: true,
    data: {
      provider: aiProvider.providerName,
      targetRole: profile.primaryTargetRole || 'Software Developer',
      state,
      summary: aiSummary,
    },
  });
});

app.post('/api/ai/skills-progress', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const { skillName, completed } = req.body as { skillName?: string; completed?: boolean };
  if (!skillName || !skillName.trim()) {
    return res.status(400).json({ success: false, message: 'Skill name is required.' });
  }
  const updated = dataStore.toggleCompletedSkill(req.user!.uid, skillName, Boolean(completed));
  const profile = dataStore.getStudentProfile(req.user!.uid)!;
  return res.json({
    success: true,
    data: {
      completedSkills: updated,
      summary: computeAiSummary(req.user!.uid, profile),
    },
  });
});

app.post('/api/ai/learning-roadmap', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const targetRole =
      (typeof req.body?.targetRole === 'string' && getCareerRoleByName(req.body.targetRole)?.name) ||
      profile.primaryTargetRole ||
      'Software Developer';
    const latestPred = dataStore.getPredictionsByUser(uid)[0];
    const weakSkills = latestPred?.weakSkills || [];

    const generated = await aiProvider.generateLearningRoadmap({
      targetRole,
      profile,
      weakSkills,
    });
    const saved = dataStore.saveRoadmap(uid, generated);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/interview-questions', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const targetRole =
      (typeof req.body?.targetRole === 'string' && getCareerRoleByName(req.body.targetRole)?.name) ||
      profile.primaryTargetRole ||
      'Software Developer';
    const focusTopic = typeof req.body?.focusTopic === 'string' ? req.body.focusTopic.trim() : undefined;

    const questions = await aiProvider.generateInterviewQuestions({
      targetRole,
      profile,
      focusTopic,
    });
    const saved = dataStore.saveInterviewQuestionSet(uid, targetRole, questions);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/evaluate-answer', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const { contextType, targetRole, question, studentAnswer } = req.body as {
      contextType?: 'interview' | 'coding' | 'mock_interview';
      targetRole?: string;
      question?: string;
      studentAnswer?: string;
    };

    if (!question?.trim() || !studentAnswer?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Both question and studentAnswer are required.',
      });
    }

    const resolvedRole =
      (targetRole && getCareerRoleByName(targetRole)?.name) ||
      profile.primaryTargetRole ||
      'Software Developer';

    const evaluated = await aiProvider.evaluateAnswer({
      contextType: contextType === 'coding' ? 'coding' : 'interview',
      targetRole: resolvedRole,
      question: question.trim(),
      studentAnswer: studentAnswer.trim(),
    });

    const saved = dataStore.saveAnswerEvaluation(uid, evaluated);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/mock-interview', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const { action, sessionId, targetRole, studentAnswer, maxQuestions } = req.body as {
      action?: 'start' | 'answer';
      sessionId?: string;
      targetRole?: string;
      studentAnswer?: string;
      maxQuestions?: number;
    };

    if (action === 'start' || !sessionId) {
      const resolvedRole =
        (targetRole && getCareerRoleByName(targetRole)?.name) ||
        profile.primaryTargetRole ||
        'Software Developer';
      const totalQ = Math.min(8, Math.max(3, Number(maxQuestions || 5)));

      const first = await aiProvider.generateMockInterviewQuestion({
        targetRole: resolvedRole,
        turnNumber: 1,
        previousTurns: [],
        profile,
      });

      const session = dataStore.createMockInterview(uid, {
        targetRole: resolvedRole,
        maxQuestions: totalQ,
        firstQuestion: first.question,
        difficulty: first.difficulty,
      });
      return res.json({ success: true, data: session });
    }

    // Answer current question in an existing session
    if (!studentAnswer || !studentAnswer.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter your interview answer.' });
    }

    const prep = dataStore.getOrInitAiPreparation(uid);
    const session = prep.mockInterviews.find((s) => s.id === sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Mock interview session not found.' });
    }
    if (session.status === 'completed') {
      return res.status(400).json({ success: false, message: 'This mock interview session is already completed.' });
    }

    const currentTurn = session.turns[session.turns.length - 1];
    const evalRes = await aiProvider.evaluateAnswer({
      contextType: 'mock_interview',
      targetRole: session.targetRole,
      question: currentTurn.question,
      studentAnswer: studentAnswer.trim(),
    });

    currentTurn.studentAnswer = studentAnswer.trim();
    currentTurn.score = evalRes.score;
    currentTurn.feedback = evalRes.feedback;
    currentTurn.suggestedBetterAnswer = evalRes.suggestedBetterAnswer;

    dataStore.saveAnswerEvaluation(uid, evalRes);

    if (session.turns.length >= session.maxQuestions) {
      const scores = session.turns.map((t) => t.score ?? 0);
      session.averageScore = Number(
        (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1),
      );
      session.status = 'completed';
      session.completedAt = new Date().toISOString();
      session.overallSummary = `Completed ${session.turns.length} questions for ${session.targetRole} with an average score of ${session.averageScore}/10.`;
      dataStore.updateMockInterview(uid, session);
      return res.json({ success: true, data: session });
    }

    const nextQ = await aiProvider.generateMockInterviewQuestion({
      targetRole: session.targetRole,
      turnNumber: session.turns.length + 1,
      previousTurns: session.turns,
      profile,
    });
    session.turns.push({
      turnNumber: session.turns.length + 1,
      question: nextQ.question,
      difficulty: nextQ.difficulty,
    });
    dataStore.updateMockInterview(uid, session);
    return res.json({ success: true, data: session });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/coding-practice', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const targetRole =
      (typeof req.body?.targetRole === 'string' && getCareerRoleByName(req.body.targetRole)?.name) ||
      profile.primaryTargetRole ||
      'Software Developer';
    const difficulty =
      req.body?.difficulty === 'Basic' || req.body?.difficulty === 'Advanced'
        ? req.body.difficulty
        : 'Intermediate';
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : undefined;

    const exercise = await aiProvider.generateCodingExercise({
      targetRole,
      difficulty,
      topic,
    });
    const saved = dataStore.saveCodingExercise(uid, exercise);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/resume-review', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const profile = dataStore.getStudentProfile(uid);
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

    const resumeText = typeof req.body?.resumeText === 'string' ? req.body.resumeText.trim() : '';
    if (resumeText.length < 40) {
      return res.status(400).json({
        success: false,
        message: 'Please paste or upload at least 40 characters of resume text for review.',
      });
    }

    const targetRole =
      (typeof req.body?.targetRole === 'string' && getCareerRoleByName(req.body.targetRole)?.name) ||
      profile.primaryTargetRole ||
      'Software Developer';

    const review = await aiProvider.reviewResume({
      targetRole,
      resumeText,
      profile,
    });
    const saved = dataStore.saveResumeReview(uid, review);
    return res.json({ success: true, data: saved });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/aptitude-practice', authenticateUser, authorizeRoles('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const rawCat = req.body?.category;
    const category =
      rawCat === 'Quantitative' ||
      rawCat === 'Logical Reasoning' ||
      rawCat === 'Verbal Ability'
        ? rawCat
        : 'Mixed';
    const count = Math.min(8, Math.max(3, Number(req.body?.count || 5)));

    const questions = await aiProvider.generateAptitudePractice({ category, count });
    return res.json({ success: true, data: { category, questions } });
  } catch (err) {
    return handleAiError(res, err);
  }
});

app.post('/api/ai/aptitude-submit', authenticateUser, authorizeRoles('student'), (req: AuthenticatedRequest, res) => {
  const { category, totalQuestions, correctCount } = req.body as {
    category?: string;
    totalQuestions?: number;
    correctCount?: number;
  };
  const total = Math.max(1, Number(totalQuestions || 1));
  const correct = Math.min(total, Math.max(0, Number(correctCount || 0)));
  const scorePercentage = Number(((correct / total) * 100).toFixed(1));

  const saved = dataStore.saveAptitudeAttempt(req.user!.uid, {
    category: category || 'Mixed',
    totalQuestions: total,
    correctCount: correct,
    scorePercentage,
  });

  return res.json({ success: true, data: saved });
});

// Admin routes
app.get('/api/admin/students', authenticateUser, authorizeRoles('admin'), (_req, res) => {
  return res.json({ success: true, data: dataStore.getAllStudents() });
});

app.get('/api/admin/predictions', authenticateUser, authorizeRoles('admin'), (_req, res) => {
  return res.json({ success: true, data: dataStore.getAllPredictions() });
});

app.get('/api/admin/statistics', authenticateUser, authorizeRoles('admin'), (_req, res) => {
  const students = dataStore.getAllStudents();
  const predictions = dataStore.getAllPredictions();
  const requests = dataStore.getAllVerificationRequests();
  const aiPreps = dataStore.getAllAiPreparations();

  const totalStudents = students.length;
  const totalPredictions = predictions.length;
  const placedPredictions = predictions.filter((p) => p.predictedStatus === 'Placed').length;
  const notPlacedPredictions = totalPredictions - placedPredictions;
  const placementPercentage =
    totalPredictions > 0 ? Number(((placedPredictions / totalPredictions) * 100).toFixed(2)) : 0;

  const approvedStudentsCount = students.filter((s) => s.approvedAcademic !== null).length;
  const pendingVerificationsCount = requests.filter(
    (r) => r.status === 'Pending Admin Verification',
  ).length;
  const rejectedVerificationsCount = requests.filter((r) => r.status === 'Rejected').length;

  const cgpaBuckets: Record<string, number> = {
    '< 6.0': 0,
    '6.0 - 6.9': 0,
    '7.0 - 7.9': 0,
    '8.0 - 8.9': 0,
    '9.0+': 0,
  };

  let programmingSum = 0;
  let sqlSum = 0;
  let technicalSum = 0;
  let communicationSum = 0;
  let aptitudeScaledSum = 0;
  let skillCount = 0;

  const roleStudentCounts: Record<string, number> = {};

  for (const s of students) {
    const cgpa = s.approvedAcademic?.cgpa ?? s.cgpa;
    if (typeof cgpa === 'number') {
      if (cgpa < 6.0) cgpaBuckets['< 6.0']++;
      else if (cgpa < 7.0) cgpaBuckets['6.0 - 6.9']++;
      else if (cgpa < 8.0) cgpaBuckets['7.0 - 7.9']++;
      else if (cgpa < 9.0) cgpaBuckets['8.0 - 8.9']++;
      else cgpaBuckets['9.0+']++;
    }

    const roleName = s.primaryTargetRole || 'Unassigned';
    roleStudentCounts[roleName] = (roleStudentCounts[roleName] || 0) + 1;

    if (
      typeof s.programmingSkills === 'number' &&
      typeof s.sqlSkills === 'number' &&
      typeof s.technicalSkills === 'number' &&
      typeof s.communicationSkills === 'number' &&
      typeof s.aptitudeScore === 'number'
    ) {
      programmingSum += s.programmingSkills;
      sqlSum += s.sqlSkills;
      technicalSum += s.technicalSkills;
      communicationSum += s.communicationSkills;
      aptitudeScaledSum += s.aptitudeScore / 10;
      skillCount++;
    }
  }

  const averageSkills: Record<string, number> =
    skillCount > 0
      ? {
          Programming: Number((programmingSum / skillCount).toFixed(2)),
          SQL: Number((sqlSum / skillCount).toFixed(2)),
          Technical: Number((technicalSum / skillCount).toFixed(2)),
          Communication: Number((communicationSum / skillCount).toFixed(2)),
          'Aptitude (/10)': Number((aptitudeScaledSum / skillCount).toFixed(2)),
        }
      : {
          Programming: 0,
          SQL: 0,
          Technical: 0,
          Communication: 0,
          'Aptitude (/10)': 0,
        };

  const riskDistribution = {
    Low: predictions.filter((p) => p.riskLevel === 'Low').length,
    Medium: predictions.filter((p) => p.riskLevel === 'Medium').length,
    High: predictions.filter((p) => p.riskLevel === 'High').length,
  };

  const roleDistribution = Object.entries(roleStudentCounts)
    .map(([role, studentCount]) => ({ role, studentCount }))
    .sort((a, b) => b.studentCount - a.studentCount);

  // Role-wise employability averages and common skill gaps from actual predictions
  const roleAgg: Record<string, { count: number; probSum: number; alignSum: number }> = {};
  const gapCounts: Record<string, number> = {};

  for (const p of predictions) {
    const r = p.targetRole || 'Software Developer';
    if (!roleAgg[r]) roleAgg[r] = { count: 0, probSum: 0, alignSum: 0 };
    roleAgg[r].count++;
    roleAgg[r].probSum += p.placementProbability;
    roleAgg[r].alignSum += p.roleAlignmentScore ?? p.placementProbability;

    for (const gap of p.roleSkillGaps || []) {
      if (gap.status === 'Gap') {
        gapCounts[gap.skill] = (gapCounts[gap.skill] || 0) + 1;
      }
    }
  }

  const roleEmployability = Object.entries(roleAgg)
    .map(([role, agg]) => ({
      role,
      predictionCount: agg.count,
      avgProbability: Number((agg.probSum / agg.count).toFixed(1)),
      avgAlignment: Number((agg.alignSum / agg.count).toFixed(1)),
    }))
    .sort((a, b) => b.avgProbability - a.avgProbability);

  const commonSkillGaps = Object.entries(gapCounts)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // AI Preparation Usage Statistics from actual stored student AI preparation logs
  let activeLearners = 0;
  let totalRoadmaps = 0;
  let totalInterviewEvaluations = 0;
  let totalMockInterviews = 0;
  let totalCodingExercises = 0;
  let totalResumeReviews = 0;
  let totalAptitudeAttempts = 0;
  let aptScoreSum = 0;
  let evalScoreSum = 0;

  for (const prep of aiPreps) {
    const hasActivity =
      prep.roadmaps.length > 0 ||
      prep.answerEvaluations.length > 0 ||
      prep.mockInterviews.length > 0 ||
      prep.codingExercises.length > 0 ||
      prep.resumeReviews.length > 0 ||
      prep.aptitudeAttempts.length > 0 ||
      prep.completedSkills.length > 0;
    if (hasActivity) activeLearners++;

    totalRoadmaps += prep.roadmaps.length;
    totalInterviewEvaluations += prep.answerEvaluations.length;
    totalMockInterviews += prep.mockInterviews.length;
    totalCodingExercises += prep.codingExercises.length;
    totalResumeReviews += prep.resumeReviews.length;
    totalAptitudeAttempts += prep.aptitudeAttempts.length;

    for (const a of prep.aptitudeAttempts) aptScoreSum += a.scorePercentage;
    for (const e of prep.answerEvaluations) evalScoreSum += e.score;
  }

  const aiPreparationUsage = {
    activeLearners,
    totalRoadmaps,
    totalInterviewEvaluations,
    totalMockInterviews,
    totalCodingExercises,
    totalResumeReviews,
    totalAptitudeAttempts,
    avgAptitudeScore:
      totalAptitudeAttempts > 0
        ? Number((aptScoreSum / totalAptitudeAttempts).toFixed(1))
        : 0,
    avgInterviewScore:
      totalInterviewEvaluations > 0
        ? Number((evalScoreSum / totalInterviewEvaluations).toFixed(1))
        : 0,
  };

  const latestByStudent: Record<string, (typeof predictions)[number]> = {};
  for (const p of predictions) {
    if (
      !latestByStudent[p.uid] ||
      new Date(p.createdAt).getTime() > new Date(latestByStudent[p.uid].createdAt).getTime()
    ) {
      latestByStudent[p.uid] = p;
    }
  }

  const studentPerformance = Object.values(latestByStudent)
    .slice(0, 12)
    .map((p) => ({
      studentName: p.studentName,
      targetRole: p.targetRole || 'Software Developer',
      probability: p.placementProbability,
      cgpa: p.inputFeatures?.cgpa ?? 0,
      status: p.predictedStatus,
    }));

  const stats: AdminStatistics = {
    summary: {
      totalStudents,
      totalPredictions,
      placedPredictions,
      notPlacedPredictions,
      placementPercentage,
      approvedStudentsCount,
      pendingVerificationsCount,
      rejectedVerificationsCount,
    },
    cgpaDistribution: cgpaBuckets,
    averageSkills,
    riskDistribution,
    roleDistribution,
    roleEmployability,
    commonSkillGaps,
    aiPreparationUsage,
    studentPerformance,
  };

  return res.json({ success: true, data: stats });
});

app.get('/api/admin/model-performance', authenticateUser, authorizeRoles('admin'), (_req, res) => {
  return res.json({ success: true, data: mlEngine.getPerformance() });
});

app.post('/api/admin/retrain', authenticateUser, authorizeRoles('admin'), (req, res) => {
  const seed = typeof req.body?.seed === 'number' ? req.body.seed : 42;
  const perf = mlEngine.trainAndEvaluate(seed);
  return res.json({ success: true, data: perf });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });

    app.use((req, res, next) => {
      vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`PF-SECR server listening on http://localhost:${PORT}`);
    setImmediate(() => {
      try {
        mlEngine.getPerformance();
        dataStore.warmUp();
      } catch (err) {
        console.error('Background warm-up error:', err);
      }
    });
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });
}

startServer();
