import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AcademicData,
  AcademicVerificationRequest,
  AnswerEvaluationResult,
  AptitudeAttemptRecord,
  CareerRecommendationsData,
  CodingExerciseItem,
  InterviewQuestionItem,
  LearningRoadmapData,
  MockInterviewSession,
  PredictionRecord,
  ResumeReviewData,
  StudentAiPreparationState,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../src/types.ts';
import { hashPassword } from './auth.ts';
import { assessRoleEmployability, CAREER_ROLES } from './careerRoles.ts';
import { mlEngine } from './mlEngine.ts';
import { generateCareerRecommendations } from './recommendations.ts';
import { calculateProfileCompletion } from './validate.ts';

export interface StoredUser {
  uid: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

interface StoreSchema {
  users: Record<string, StoredUser>;
  studentProfiles: Record<string, StudentProfile>;
  predictions: PredictionRecord[];
  recommendations: Record<string, CareerRecommendationsData>;
  academicVerificationRequests: AcademicVerificationRequest[];
  notifications: Record<string, StudentNotification[]>;
  aiPreparation: Record<string, StudentAiPreparationState>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEMO_STUDENTS = [
  { fullName: 'Aarav Sharma', email: 'aarav.sharma@student.edu', role: 'Full Stack Developer', cgpa: 8.9, tenthPercentage: 91, twelfthPercentage: 88, attendancePercentage: 92, backlogs: 0, internships: 2, projects: 4, certifications: 3, programmingSkills: 9, sqlSkills: 8, technicalSkills: 9, communicationSkills: 8, aptitudeScore: 86 },
  { fullName: 'Priya Nair', email: 'priya.nair@student.edu', role: 'Data Analyst', cgpa: 8.4, tenthPercentage: 87, twelfthPercentage: 85, attendancePercentage: 89, backlogs: 0, internships: 1, projects: 3, certifications: 2, programmingSkills: 8, sqlSkills: 8, technicalSkills: 8, communicationSkills: 9, aptitudeScore: 80 },
  { fullName: 'Rohan Verma', email: 'rohan.verma@student.edu', role: 'Software Developer', cgpa: 6.2, tenthPercentage: 68, twelfthPercentage: 65, attendancePercentage: 70, backlogs: 2, internships: 0, projects: 1, certifications: 0, programmingSkills: 4, sqlSkills: 4, technicalSkills: 5, communicationSkills: 5, aptitudeScore: 48 },
  { fullName: 'Sneha Iyer', email: 'sneha.iyer@student.edu', role: 'Machine Learning Engineer', cgpa: 9.2, tenthPercentage: 94, twelfthPercentage: 92, attendancePercentage: 95, backlogs: 0, internships: 2, projects: 5, certifications: 4, programmingSkills: 9, sqlSkills: 9, technicalSkills: 9, communicationSkills: 8, aptitudeScore: 91 },
  { fullName: 'Vikram Patel', email: 'vikram.patel@student.edu', role: 'Backend Developer', cgpa: 7.3, tenthPercentage: 76, twelfthPercentage: 74, attendancePercentage: 82, backlogs: 0, internships: 1, projects: 2, certifications: 1, programmingSkills: 7, sqlSkills: 6, technicalSkills: 7, communicationSkills: 6, aptitudeScore: 68 },
  { fullName: 'Ananya Gupta', email: 'ananya.gupta@student.edu', role: 'Business Analyst', cgpa: 7.8, tenthPercentage: 82, twelfthPercentage: 79, attendancePercentage: 86, backlogs: 0, internships: 1, projects: 3, certifications: 2, programmingSkills: 7, sqlSkills: 8, technicalSkills: 7, communicationSkills: 8, aptitudeScore: 74 },
  { fullName: 'Karthik Reddy', email: 'karthik.reddy@student.edu', role: 'Java Developer', cgpa: 6.7, tenthPercentage: 71, twelfthPercentage: 69, attendancePercentage: 76, backlogs: 1, internships: 0, projects: 2, certifications: 1, programmingSkills: 6, sqlSkills: 5, technicalSkills: 6, communicationSkills: 5, aptitudeScore: 56 },
  { fullName: 'Meera Krishnan', email: 'meera.krishnan@student.edu', role: 'Data Scientist', cgpa: 8.1, tenthPercentage: 85, twelfthPercentage: 83, attendancePercentage: 90, backlogs: 0, internships: 1, projects: 3, certifications: 2, programmingSkills: 8, sqlSkills: 7, technicalSkills: 8, communicationSkills: 7, aptitudeScore: 78 },
  { fullName: 'Siddharth Joshi', email: 'siddharth.joshi@student.edu', role: 'Frontend Developer', cgpa: 5.8, tenthPercentage: 62, twelfthPercentage: 60, attendancePercentage: 66, backlogs: 3, internships: 0, projects: 1, certifications: 0, programmingSkills: 4, sqlSkills: 3, technicalSkills: 4, communicationSkills: 5, aptitudeScore: 42 },
  { fullName: 'Divya Menon', email: 'divya.menon@student.edu', role: 'Cloud Engineer', cgpa: 7.6, tenthPercentage: 79, twelfthPercentage: 77, attendancePercentage: 84, backlogs: 0, internships: 1, projects: 2, certifications: 2, programmingSkills: 7, sqlSkills: 7, technicalSkills: 7, communicationSkills: 8, aptitudeScore: 71 },
  { fullName: 'Arjun Deshmukh', email: 'arjun.deshmukh@student.edu', role: 'Python Developer', cgpa: 7.1, tenthPercentage: 74, twelfthPercentage: 72, attendancePercentage: 79, backlogs: 0, internships: 0, projects: 2, certifications: 1, programmingSkills: 6, sqlSkills: 6, technicalSkills: 6, communicationSkills: 6, aptitudeScore: 63 },
  { fullName: 'Neha Kulkarni', email: 'neha.kulkarni@student.edu', role: 'Database Administrator', cgpa: 8.6, tenthPercentage: 89, twelfthPercentage: 87, attendancePercentage: 91, backlogs: 0, internships: 2, projects: 4, certifications: 3, programmingSkills: 8, sqlSkills: 9, technicalSkills: 8, communicationSkills: 8, aptitudeScore: 84 },
  { fullName: 'Rahul Chatterjee', email: 'rahul.chatterjee@student.edu', role: 'Application Developer', cgpa: 6.5, tenthPercentage: 70, twelfthPercentage: 67, attendancePercentage: 74, backlogs: 1, internships: 0, projects: 1, certifications: 1, programmingSkills: 5, sqlSkills: 5, technicalSkills: 5, communicationSkills: 6, aptitudeScore: 54 },
  { fullName: 'Kavya Rao', email: 'kavya.rao@student.edu', role: 'AI Engineer', cgpa: 7.9, tenthPercentage: 83, twelfthPercentage: 81, attendancePercentage: 87, backlogs: 0, internships: 1, projects: 3, certifications: 2, programmingSkills: 8, sqlSkills: 7, technicalSkills: 7, communicationSkills: 7, aptitudeScore: 76 },
  { fullName: 'Manish Tiwari', email: 'manish.tiwari@student.edu', role: 'Cybersecurity Analyst', cgpa: 6.9, tenthPercentage: 72, twelfthPercentage: 70, attendancePercentage: 78, backlogs: 1, internships: 0, projects: 2, certifications: 1, programmingSkills: 6, sqlSkills: 6, technicalSkills: 6, communicationSkills: 6, aptitudeScore: 60 },
  { fullName: 'Pooja Bansal', email: 'pooja.bansal@student.edu', role: 'Full Stack Developer', cgpa: 8.3, tenthPercentage: 86, twelfthPercentage: 84, attendancePercentage: 88, backlogs: 0, internships: 2, projects: 3, certifications: 3, programmingSkills: 8, sqlSkills: 8, technicalSkills: 8, communicationSkills: 9, aptitudeScore: 81 },
  { fullName: 'Aditya Mishra', email: 'aditya.mishra@student.edu', role: 'Software Developer', cgpa: 6.1, tenthPercentage: 65, twelfthPercentage: 63, attendancePercentage: 71, backlogs: 2, internships: 0, projects: 1, certifications: 0, programmingSkills: 5, sqlSkills: 4, technicalSkills: 5, communicationSkills: 4, aptitudeScore: 49 },
  { fullName: 'Ishita Sengupta', email: 'ishita.sengupta@student.edu', role: 'Data Scientist', cgpa: 8.7, tenthPercentage: 90, twelfthPercentage: 88, attendancePercentage: 93, backlogs: 0, internships: 2, projects: 4, certifications: 3, programmingSkills: 9, sqlSkills: 8, technicalSkills: 8, communicationSkills: 9, aptitudeScore: 85 },
];

class LocalDataStore {
  private data: StoreSchema | null = null;

  private getData(): StoreSchema {
    if (this.data) return this.data;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      this.data = JSON.parse(raw) as StoreSchema;
      if (this.migrateStoreIfNeeded(this.data)) {
        this.persist();
      }
    } else {
      this.data = this.seedInitialStore();
      this.persist();
    }
    return this.data;
  }

  warmUp(): void {
    this.getData();
  }

  private persist(): void {
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  }

  private migrateStoreIfNeeded(store: StoreSchema): boolean {
    let changed = false;

    if (!Array.isArray(store.academicVerificationRequests)) {
      store.academicVerificationRequests = [];
      changed = true;
    }
    if (!store.notifications || typeof store.notifications !== 'object') {
      store.notifications = {};
      changed = true;
    }
    if (!store.aiPreparation || typeof store.aiPreparation !== 'object') {
      store.aiPreparation = {};
      changed = true;
    }

    const demoRoleByEmail = new Map(DEMO_STUDENTS.map((d) => [d.email.toLowerCase(), d.role]));
    const profiles = Object.values(store.studentProfiles);

    profiles.forEach((profile, idx) => {
      if (profile.approvedAcademic === undefined) {
        const hasAcademic =
          profile.cgpa !== null &&
          profile.tenthPercentage !== null &&
          profile.twelfthPercentage !== null &&
          profile.attendancePercentage !== null;

        profile.approvedAcademic = hasAcademic
          ? {
              cgpa: Number(profile.cgpa),
              tenthPercentage: Number(profile.tenthPercentage),
              twelfthPercentage: Number(profile.twelfthPercentage),
              attendancePercentage: Number(profile.attendancePercentage),
              backlogs: Number(profile.backlogs ?? 0),
            }
          : null;
        profile.verificationStatus = hasAcademic ? 'Approved' : 'Not Submitted';
        if (hasAcademic) {
          profile.lastVerifiedBy = 'Placement Cell Officer';
          profile.lastVerifiedAt = profile.updatedAt || new Date().toISOString();
        }
        changed = true;
      }

      if (profile.primaryTargetRole === undefined) {
        const mapped = demoRoleByEmail.get(profile.email.toLowerCase());
        profile.primaryTargetRole = mapped || CAREER_ROLES[idx % CAREER_ROLES.length].name;
        changed = true;
      }
      if (!Array.isArray(profile.secondaryTargetRoles)) {
        profile.secondaryTargetRoles = [];
        changed = true;
      }

      const recomputed = calculateProfileCompletion(profile as unknown as Record<string, unknown>);
      if (profile.profileCompletion !== recomputed) {
        profile.profileCompletion = recomputed;
        changed = true;
      }
    });

    // Migrate legacy prediction records without deleting them
    store.predictions = store.predictions.map((pred) => {
      const profile = store.studentProfiles[pred.uid];
      const targetRole = pred.targetRole || profile?.primaryTargetRole || 'Software Developer';
      if (pred.roleAlignmentScore !== undefined && pred.readinessLevel !== undefined) {
        return pred;
      }
      changed = true;
      const baseMlProbability = pred.baseMlProbability ?? pred.placementProbability;
      const roleEval = assessRoleEmployability({
        features: pred.inputFeatures,
        baseMlProbability,
        baseStrengths: pred.strengths || [],
        baseWeakSkills: pred.weakSkills || [],
        baseSuggestions: pred.improvementSuggestions || [],
        baseDisclaimer: pred.disclaimer || '',
        targetRoleName: targetRole,
      });

      return {
        ...pred,
        targetRole: roleEval.targetRole,
        baseMlProbability,
        roleAlignmentScore: roleEval.roleAlignmentScore,
        placementProbability: roleEval.employabilityProbability,
        predictedStatus: roleEval.predictedStatus,
        readinessLevel: roleEval.readinessLevel,
        riskLevel: roleEval.riskLevel,
        strengths: roleEval.strengths,
        weakSkills: roleEval.weakSkills,
        roleSkillGaps: roleEval.roleSkillGaps,
        improvementSuggestions: roleEval.improvementSuggestions,
        disclaimer: roleEval.disclaimer,
      };
    });

    // Seed initial verification audit requests if none exist yet so Admin Academic Verification is populated
    if (store.academicVerificationRequests.length === 0 && profiles.length > 0) {
      const aarav = profiles.find((p) => p.email === 'aarav.sharma@student.edu');
      const vikram = profiles.find((p) => p.email === 'vikram.patel@student.edu');
      const karthik = profiles.find((p) => p.email === 'karthik.reddy@student.edu');
      const rahul = profiles.find((p) => p.email === 'rahul.chatterjee@student.edu');

      const now = Date.now();
      if (aarav?.approvedAcademic) {
        store.academicVerificationRequests.push({
          id: 'ver_seed_aarav',
          studentId: aarav.uid,
          studentName: aarav.fullName,
          studentEmail: aarav.email,
          submittedAcademic: { ...aarav.approvedAcademic },
          previousApprovedAcademic: null,
          status: 'Approved',
          studentNote: 'Official 7th semester consolidated grade sheet submitted.',
          adminRemarks: 'Verified against university registrar transcript.',
          verifiedBy: {
            uid: 'admin_placement_officer',
            name: 'Placement Cell Officer',
            email: 'admin@placement.edu',
          },
          submittedAt: new Date(now - 3600 * 1000 * 48).toISOString(),
          verifiedAt: new Date(now - 3600 * 1000 * 36).toISOString(),
        });
      }
      if (vikram?.approvedAcademic) {
        store.academicVerificationRequests.push({
          id: 'ver_seed_vikram',
          studentId: vikram.uid,
          studentName: vikram.fullName,
          studentEmail: vikram.email,
          submittedAcademic: {
            ...vikram.approvedAcademic,
            cgpa: 7.55,
            attendancePercentage: 84,
          },
          previousApprovedAcademic: { ...vikram.approvedAcademic },
          status: 'Pending Admin Verification',
          studentNote: 'Updated semester CGPA after revaluation.',
          submittedAt: new Date(now - 3600 * 1000 * 6).toISOString(),
        });
        vikram.verificationStatus = 'Pending Admin Verification';
      }
      if (karthik?.approvedAcademic) {
        store.academicVerificationRequests.push({
          id: 'ver_seed_karthik',
          studentId: karthik.uid,
          studentName: karthik.fullName,
          studentEmail: karthik.email,
          submittedAcademic: {
            ...karthik.approvedAcademic,
            cgpa: 6.95,
            backlogs: 0,
          },
          previousApprovedAcademic: { ...karthik.approvedAcademic },
          status: 'Pending Admin Verification',
          studentNote: 'Cleared supplementary backlog exam.',
          submittedAt: new Date(now - 3600 * 1000 * 3).toISOString(),
        });
        karthik.verificationStatus = 'Pending Admin Verification';
      }
      if (rahul?.approvedAcademic) {
        store.academicVerificationRequests.push({
          id: 'ver_seed_rahul',
          studentId: rahul.uid,
          studentName: rahul.fullName,
          studentEmail: rahul.email,
          submittedAcademic: {
            ...rahul.approvedAcademic,
            cgpa: 7.2,
          },
          previousApprovedAcademic: { ...rahul.approvedAcademic },
          status: 'Rejected',
          studentNote: 'Submitted updated CGPA estimate.',
          adminRemarks: 'Submitted CGPA (7.2) does not match official marks card (6.5). Please resubmit with official semester grade.',
          verifiedBy: {
            uid: 'admin_placement_officer',
            name: 'Placement Cell Officer',
            email: 'admin@placement.edu',
          },
          submittedAt: new Date(now - 3600 * 1000 * 24).toISOString(),
          verifiedAt: new Date(now - 3600 * 1000 * 18).toISOString(),
        });
        rahul.verificationStatus = 'Rejected';
        rahul.lastAdminRemarks =
          'Submitted CGPA (7.2) does not match official marks card (6.5). Please resubmit with official semester grade.';
      }
      changed = true;
    }

    return changed;
  }

  private seedInitialStore(): StoreSchema {
    const store: StoreSchema = {
      users: {},
      studentProfiles: {},
      predictions: [],
      recommendations: {},
      academicVerificationRequests: [],
      notifications: {},
      aiPreparation: {},
    };

    const now = new Date().toISOString();
    const adminUid = 'admin_placement_officer';
    store.users[adminUid] = {
      uid: adminUid,
      fullName: 'Placement Cell Officer',
      email: 'admin@placement.edu',
      passwordHash: hashPassword('Admin@123456'),
      role: 'admin',
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const studentPassHash = hashPassword('Student@123456');

    DEMO_STUDENTS.forEach((s, index) => {
      const uid = `student_${index + 1}_${crypto.createHash('md5').update(s.email).digest('hex').slice(0, 6)}`;
      const timestamp = new Date(
        Date.now() - (DEMO_STUDENTS.length - index) * 3600 * 1000 * 6,
      ).toISOString();

      store.users[uid] = {
        uid,
        fullName: s.fullName,
        email: s.email,
        passwordHash: studentPassHash,
        role: 'student',
        tokenVersion: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      const approvedAcademic: AcademicData = {
        cgpa: s.cgpa,
        tenthPercentage: s.tenthPercentage,
        twelfthPercentage: s.twelfthPercentage,
        attendancePercentage: s.attendancePercentage,
        backlogs: s.backlogs,
      };

      const profile: StudentProfile = {
        uid,
        fullName: s.fullName,
        email: s.email,
        cgpa: s.cgpa,
        tenthPercentage: s.tenthPercentage,
        twelfthPercentage: s.twelfthPercentage,
        attendancePercentage: s.attendancePercentage,
        backlogs: s.backlogs,
        approvedAcademic,
        verificationStatus: 'Approved',
        lastVerifiedBy: 'Placement Cell Officer',
        lastVerifiedAt: timestamp,
        internships: s.internships,
        projects: s.projects,
        certifications: s.certifications,
        programmingSkills: s.programmingSkills,
        sqlSkills: s.sqlSkills,
        technicalSkills: s.technicalSkills,
        communicationSkills: s.communicationSkills,
        aptitudeScore: s.aptitudeScore,
        primaryTargetRole: s.role,
        secondaryTargetRoles: [],
        profileCompletion: 100,
        updatedAt: timestamp,
      };
      profile.profileCompletion = calculateProfileCompletion(
        profile as unknown as Record<string, unknown>,
      );
      store.studentProfiles[uid] = profile;

      const rec = generateCareerRecommendations(profile);
      store.recommendations[uid] = { uid, ...rec };

      const features = {
        ...approvedAcademic,
        internships: s.internships,
        projects: s.projects,
        certifications: s.certifications,
        programmingSkills: s.programmingSkills,
        sqlSkills: s.sqlSkills,
        technicalSkills: s.technicalSkills,
        communicationSkills: s.communicationSkills,
        aptitudeScore: s.aptitudeScore,
      };

      const baseMl = mlEngine.predict(features);
      const roleEval = assessRoleEmployability({
        features,
        baseMlProbability: baseMl.placementProbability,
        baseStrengths: baseMl.strengths,
        baseWeakSkills: baseMl.weakSkills,
        baseSuggestions: baseMl.improvementSuggestions,
        baseDisclaimer: baseMl.disclaimer,
        targetRoleName: s.role,
      });

      store.predictions.push({
        id: `pred_seed_${index + 1}`,
        uid,
        studentName: s.fullName,
        studentEmail: s.email,
        targetRole: roleEval.targetRole,
        inputFeatures: features,
        baseMlProbability: baseMl.placementProbability,
        roleAlignmentScore: roleEval.roleAlignmentScore,
        placementProbability: roleEval.employabilityProbability,
        predictedStatus: roleEval.predictedStatus,
        readinessLevel: roleEval.readinessLevel,
        riskLevel: roleEval.riskLevel,
        modelUsed: baseMl.modelUsed,
        strengths: roleEval.strengths,
        weakSkills: roleEval.weakSkills,
        roleSkillGaps: roleEval.roleSkillGaps,
        improvementSuggestions: roleEval.improvementSuggestions,
        disclaimer: roleEval.disclaimer,
        createdAt: timestamp,
      });
    });

    this.migrateStoreIfNeeded(store);
    return store;
  }

  getUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return Object.values(this.getData().users).find((u) => u.email.toLowerCase() === normalized);
  }

  getUserById(uid: string): StoredUser | undefined {
    return this.getData().users[uid];
  }

  createStudentUser(params: {
    fullName: string;
    email: string;
    passwordHash: string;
    primaryTargetRole?: string | null;
    initialAcademic?: AcademicData | null;
    studentNote?: string;
  }): { user: StoredUser; profile: StudentProfile; verificationRequest: AcademicVerificationRequest | null } {
    const now = new Date().toISOString();
    const uid = `student_${crypto.randomUUID().slice(0, 12)}`;
    const email = params.email.trim().toLowerCase();
    const fullName = params.fullName.trim();

    const user: StoredUser = {
      uid,
      fullName,
      email,
      passwordHash: params.passwordHash,
      role: 'student',
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };

    const profile: StudentProfile = {
      uid,
      fullName,
      email,
      cgpa: null,
      tenthPercentage: null,
      twelfthPercentage: null,
      attendancePercentage: null,
      backlogs: 0,
      approvedAcademic: null,
      verificationStatus: params.initialAcademic ? 'Pending Admin Verification' : 'Not Submitted',
      internships: 0,
      projects: 0,
      certifications: 0,
      programmingSkills: null,
      sqlSkills: null,
      technicalSkills: null,
      communicationSkills: null,
      aptitudeScore: null,
      primaryTargetRole: params.primaryTargetRole || 'Software Developer',
      secondaryTargetRoles: [],
      profileCompletion: 0,
      updatedAt: now,
    };
    profile.profileCompletion = calculateProfileCompletion(
      profile as unknown as Record<string, unknown>,
    );

    const data = this.getData();
    data.users[uid] = user;
    data.studentProfiles[uid] = profile;
    data.recommendations[uid] = {
      uid,
      ...generateCareerRecommendations(profile),
    };

    let verificationRequest: AcademicVerificationRequest | null = null;
    if (params.initialAcademic) {
      verificationRequest = {
        id: `ver_${crypto.randomUUID().slice(0, 12)}`,
        studentId: uid,
        studentName: fullName,
        studentEmail: email,
        submittedAcademic: params.initialAcademic,
        previousApprovedAcademic: null,
        status: 'Pending Admin Verification',
        studentNote: params.studentNote || 'Initial academic submission at registration.',
        submittedAt: now,
      };
      data.academicVerificationRequests.unshift(verificationRequest);
    }

    this.persist();
    return { user, profile, verificationRequest };
  }

  updateUserLogin(uid: string): void {
    const data = this.getData();
    if (data.users[uid]) {
      data.users[uid].lastLoginAt = new Date().toISOString();
      this.persist();
    }
  }

  revokeUserTokens(uid: string): void {
    const data = this.getData();
    if (data.users[uid]) {
      data.users[uid].tokenVersion += 1;
      this.persist();
    }
  }

  getStudentProfile(uid: string): StudentProfile | undefined {
    return this.getData().studentProfiles[uid];
  }

  saveStudentProfile(uid: string, profile: StudentProfile): void {
    const data = this.getData();
    data.studentProfiles[uid] = profile;
    if (data.users[uid]) {
      data.users[uid].fullName = profile.fullName;
      data.users[uid].updatedAt = profile.updatedAt;
    }
    this.persist();
  }

  getAllStudents(): StudentProfile[] {
    return Object.values(this.getData().studentProfiles).sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
  }

  // Academic Verification Workflow
  submitAcademicVerificationRequest(params: {
    uid: string;
    submittedAcademic: AcademicData;
    studentNote?: string;
  }): AcademicVerificationRequest {
    const data = this.getData();
    const profile = data.studentProfiles[params.uid];
    if (!profile) {
      throw new Error('Student profile not found.');
    }

    const now = new Date().toISOString();
    const request: AcademicVerificationRequest = {
      id: `ver_${crypto.randomUUID().slice(0, 12)}`,
      studentId: params.uid,
      studentName: profile.fullName,
      studentEmail: profile.email,
      submittedAcademic: params.submittedAcademic,
      previousApprovedAcademic: profile.approvedAcademic ? { ...profile.approvedAcademic } : null,
      status: 'Pending Admin Verification',
      studentNote: params.studentNote?.trim() || undefined,
      submittedAt: now,
    };

    data.academicVerificationRequests.unshift(request);
    // Keep previously approvedAcademic untouched; only update status to Pending Admin Verification
    profile.verificationStatus = 'Pending Admin Verification';
    profile.updatedAt = now;
    this.persist();
    return request;
  }

  getVerificationRequestsByStudent(uid: string): AcademicVerificationRequest[] {
    return this.getData()
      .academicVerificationRequests.filter((r) => r.studentId === uid)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  getAllVerificationRequests(): AcademicVerificationRequest[] {
    return [...this.getData().academicVerificationRequests].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );
  }

  approveAcademicRequest(params: {
    requestId: string;
    adminUser: { uid: string; fullName: string; email: string };
    remarks?: string;
  }): AcademicVerificationRequest | null {
    const data = this.getData();
    const reqItem = data.academicVerificationRequests.find((r) => r.id === params.requestId);
    if (!reqItem) return null;

    const now = new Date().toISOString();
    reqItem.status = 'Approved';
    reqItem.adminRemarks = params.remarks?.trim() || 'Academic records verified and approved.';
    reqItem.verifiedBy = {
      uid: params.adminUser.uid,
      name: params.adminUser.fullName,
      email: params.adminUser.email,
    };
    reqItem.verifiedAt = now;

    const profile = data.studentProfiles[reqItem.studentId];
    if (profile) {
      profile.approvedAcademic = { ...reqItem.submittedAcademic };
      profile.cgpa = reqItem.submittedAcademic.cgpa;
      profile.tenthPercentage = reqItem.submittedAcademic.tenthPercentage;
      profile.twelfthPercentage = reqItem.submittedAcademic.twelfthPercentage;
      profile.attendancePercentage = reqItem.submittedAcademic.attendancePercentage;
      profile.backlogs = reqItem.submittedAcademic.backlogs;
      profile.verificationStatus = 'Approved';
      profile.lastVerifiedBy = params.adminUser.fullName;
      profile.lastVerifiedAt = now;
      profile.lastAdminRemarks = reqItem.adminRemarks;
      profile.updatedAt = now;
      profile.profileCompletion = calculateProfileCompletion(
        profile as unknown as Record<string, unknown>,
      );

      data.recommendations[profile.uid] = {
        uid: profile.uid,
        ...generateCareerRecommendations(profile),
      };
    }

    this.pushNotification(reqItem.studentId, {
      id: `notif_${crypto.randomUUID().slice(0, 10)}`,
      type: 'verification_approved',
      title: 'Academic Marks Approved',
      message: `Your academic records (CGPA ${reqItem.submittedAcademic.cgpa}) were verified by ${params.adminUser.fullName} and are now active for employability predictions.`,
      createdAt: now,
      read: false,
    });

    this.persist();
    return reqItem;
  }

  rejectAcademicRequest(params: {
    requestId: string;
    adminUser: { uid: string; fullName: string; email: string };
    reason: string;
  }): AcademicVerificationRequest | null {
    const data = this.getData();
    const reqItem = data.academicVerificationRequests.find((r) => r.id === params.requestId);
    if (!reqItem) return null;

    const now = new Date().toISOString();
    reqItem.status = 'Rejected';
    reqItem.adminRemarks = params.reason.trim();
    reqItem.verifiedBy = {
      uid: params.adminUser.uid,
      name: params.adminUser.fullName,
      email: params.adminUser.email,
    };
    reqItem.verifiedAt = now;

    const profile = data.studentProfiles[reqItem.studentId];
    if (profile) {
      // Do NOT modify previously approvedAcademic!
      profile.verificationStatus = 'Rejected';
      profile.lastVerifiedBy = params.adminUser.fullName;
      profile.lastVerifiedAt = now;
      profile.lastAdminRemarks = reqItem.adminRemarks;
      profile.updatedAt = now;
    }

    this.pushNotification(reqItem.studentId, {
      id: `notif_${crypto.randomUUID().slice(0, 10)}`,
      type: 'verification_rejected',
      title: 'Academic Verification Rejected',
      message: `Your academic verification request was rejected: "${reqItem.adminRemarks}". Please submit corrected records.`,
      createdAt: now,
      read: false,
    });

    this.persist();
    return reqItem;
  }

  private pushNotification(uid: string, notif: StudentNotification): void {
    const data = this.getData();
    if (!data.notifications[uid]) data.notifications[uid] = [];
    data.notifications[uid].unshift(notif);
    data.notifications[uid] = data.notifications[uid].slice(0, 20);
  }

  getNotifications(uid: string): StudentNotification[] {
    return this.getData().notifications[uid] || [];
  }

  markNotificationsRead(uid: string): void {
    const data = this.getData();
    const list = data.notifications[uid];
    if (list && list.some((n) => !n.read)) {
      list.forEach((n) => {
        n.read = true;
      });
      this.persist();
    }
  }

  // Recommendations & Predictions
  saveRecommendations(
    uid: string,
    rec: Omit<CareerRecommendationsData, 'uid'>,
  ): CareerRecommendationsData {
    const full = { uid, ...rec };
    this.getData().recommendations[uid] = full;
    this.persist();
    return full;
  }

  getRecommendations(uid: string): CareerRecommendationsData | undefined {
    return this.getData().recommendations[uid];
  }

  addPrediction(record: Omit<PredictionRecord, 'id'>): PredictionRecord {
    const full: PredictionRecord = {
      id: `pred_${crypto.randomUUID().slice(0, 12)}`,
      ...record,
    };
    this.getData().predictions.push(full);
    this.persist();
    return full;
  }

  getPredictionsByUser(uid: string): PredictionRecord[] {
    return this.getData()
      .predictions.filter((p) => p.uid === uid)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getAllPredictions(): PredictionRecord[] {
    return [...this.getData().predictions].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  // AI Preparation Hub State
  getOrInitAiPreparation(uid: string): StudentAiPreparationState {
    const data = this.getData();
    if (!data.aiPreparation[uid]) {
      data.aiPreparation[uid] = {
        uid,
        completedSkills: [],
        roadmaps: [],
        interviewQuestionSets: [],
        answerEvaluations: [],
        mockInterviews: [],
        codingExercises: [],
        resumeReviews: [],
        aptitudeAttempts: [],
        updatedAt: new Date().toISOString(),
      };
      this.persist();
    }
    return data.aiPreparation[uid];
  }

  saveRoadmap(uid: string, roadmap: Omit<LearningRoadmapData, 'id' | 'createdAt'>): LearningRoadmapData {
    const state = this.getOrInitAiPreparation(uid);
    const full: LearningRoadmapData = {
      id: `rm_${crypto.randomUUID().slice(0, 10)}`,
      ...roadmap,
      createdAt: new Date().toISOString(),
    };
    state.roadmaps.unshift(full);
    state.roadmaps = state.roadmaps.slice(0, 10);
    state.updatedAt = full.createdAt;
    this.persist();
    return full;
  }

  saveInterviewQuestionSet(
    uid: string,
    targetRole: string,
    questions: InterviewQuestionItem[],
  ) {
    const state = this.getOrInitAiPreparation(uid);
    const entry = {
      id: `iqs_${crypto.randomUUID().slice(0, 10)}`,
      targetRole,
      questions,
      createdAt: new Date().toISOString(),
    };
    state.interviewQuestionSets.unshift(entry);
    state.interviewQuestionSets = state.interviewQuestionSets.slice(0, 10);
    state.updatedAt = entry.createdAt;
    this.persist();
    return entry;
  }

  saveAnswerEvaluation(
    uid: string,
    evalResult: Omit<AnswerEvaluationResult, 'id' | 'createdAt'>,
  ): AnswerEvaluationResult {
    const state = this.getOrInitAiPreparation(uid);
    const full: AnswerEvaluationResult = {
      id: `eval_${crypto.randomUUID().slice(0, 10)}`,
      ...evalResult,
      createdAt: new Date().toISOString(),
    };
    state.answerEvaluations.unshift(full);
    state.answerEvaluations = state.answerEvaluations.slice(0, 30);
    state.updatedAt = full.createdAt;
    this.persist();
    return full;
  }

  createMockInterview(
    uid: string,
    params: { targetRole: string; maxQuestions: number; firstQuestion: string; difficulty: string },
  ): MockInterviewSession {
    const state = this.getOrInitAiPreparation(uid);
    const now = new Date().toISOString();
    const session: MockInterviewSession = {
      id: `mock_${crypto.randomUUID().slice(0, 10)}`,
      targetRole: params.targetRole,
      status: 'in_progress',
      maxQuestions: params.maxQuestions,
      turns: [
        {
          turnNumber: 1,
          question: params.firstQuestion,
          difficulty: params.difficulty,
        },
      ],
      startedAt: now,
    };
    state.mockInterviews.unshift(session);
    state.mockInterviews = state.mockInterviews.slice(0, 15);
    state.updatedAt = now;
    this.persist();
    return session;
  }

  updateMockInterview(uid: string, session: MockInterviewSession): void {
    const state = this.getOrInitAiPreparation(uid);
    const idx = state.mockInterviews.findIndex((s) => s.id === session.id);
    if (idx !== -1) {
      state.mockInterviews[idx] = session;
      state.updatedAt = new Date().toISOString();
      this.persist();
    }
  }

  saveCodingExercise(
    uid: string,
    exercise: Omit<CodingExerciseItem, 'id' | 'createdAt'>,
  ): CodingExerciseItem {
    const state = this.getOrInitAiPreparation(uid);
    const full: CodingExerciseItem = {
      id: `code_${crypto.randomUUID().slice(0, 10)}`,
      ...exercise,
      createdAt: new Date().toISOString(),
    };
    state.codingExercises.unshift(full);
    state.codingExercises = state.codingExercises.slice(0, 20);
    state.updatedAt = full.createdAt;
    this.persist();
    return full;
  }

  saveResumeReview(uid: string, review: Omit<ResumeReviewData, 'id' | 'createdAt'>): ResumeReviewData {
    const state = this.getOrInitAiPreparation(uid);
    const full: ResumeReviewData = {
      id: `res_${crypto.randomUUID().slice(0, 10)}`,
      ...review,
      createdAt: new Date().toISOString(),
    };
    state.resumeReviews.unshift(full);
    state.resumeReviews = state.resumeReviews.slice(0, 10);
    state.updatedAt = full.createdAt;
    this.persist();
    return full;
  }

  saveAptitudeAttempt(
    uid: string,
    attempt: Omit<AptitudeAttemptRecord, 'id' | 'createdAt'>,
  ): AptitudeAttemptRecord {
    const state = this.getOrInitAiPreparation(uid);
    const full: AptitudeAttemptRecord = {
      id: `apt_${crypto.randomUUID().slice(0, 10)}`,
      ...attempt,
      createdAt: new Date().toISOString(),
    };
    state.aptitudeAttempts.unshift(full);
    state.aptitudeAttempts = state.aptitudeAttempts.slice(0, 25);
    state.updatedAt = full.createdAt;
    this.persist();
    return full;
  }

  toggleCompletedSkill(uid: string, skillName: string, completed: boolean): string[] {
    const state = this.getOrInitAiPreparation(uid);
    const clean = skillName.trim();
    if (completed) {
      if (!state.completedSkills.includes(clean)) {
        state.completedSkills.push(clean);
      }
    } else {
      state.completedSkills = state.completedSkills.filter((s) => s !== clean);
    }
    state.updatedAt = new Date().toISOString();
    this.persist();
    return state.completedSkills;
  }

  getAllAiPreparations(): StudentAiPreparationState[] {
    return Object.values(this.getData().aiPreparation);
  }
}

export const dataStore = new LocalDataStore();
