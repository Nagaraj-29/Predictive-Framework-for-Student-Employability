import { GoogleGenAI, Type } from '@google/genai';
import type {
  AnswerEvaluationResult,
  AptitudeQuestionItem,
  CodingExerciseItem,
  InterviewQuestionItem,
  LearningRoadmapData,
  MockInterviewTurn,
  ResumeReviewData,
  StudentProfile,
} from '../src/types.ts';

export class AiServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface AiCareerProvider {
  readonly providerName: string;
  generateLearningRoadmap(params: {
    targetRole: string;
    profile: StudentProfile;
    weakSkills: string[];
  }): Promise<Omit<LearningRoadmapData, 'id' | 'createdAt'>>;

  generateInterviewQuestions(params: {
    targetRole: string;
    profile: StudentProfile;
    focusTopic?: string;
  }): Promise<InterviewQuestionItem[]>;

  generateMockInterviewQuestion(params: {
    targetRole: string;
    turnNumber: number;
    previousTurns: MockInterviewTurn[];
    profile: StudentProfile;
  }): Promise<{ question: string; difficulty: string }>;

  evaluateAnswer(params: {
    contextType: 'interview' | 'coding' | 'mock_interview';
    targetRole: string;
    question: string;
    studentAnswer: string;
  }): Promise<Omit<AnswerEvaluationResult, 'id' | 'createdAt'>>;

  generateCodingExercise(params: {
    targetRole: string;
    difficulty: 'Basic' | 'Intermediate' | 'Advanced';
    topic?: string;
  }): Promise<Omit<CodingExerciseItem, 'id' | 'createdAt'>>;

  reviewResume(params: {
    targetRole: string;
    resumeText: string;
    profile: StudentProfile;
  }): Promise<Omit<ResumeReviewData, 'id' | 'createdAt'>>;

  generateAptitudePractice(params: {
    category: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability' | 'Mixed';
    count: number;
  }): Promise<AptitudeQuestionItem[]>;
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

class GeminiAiProvider implements AiCareerProvider {
  readonly providerName = 'Google Gemini';

  private getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      throw new AiServiceError(
        503,
        'GEMINI_API_KEY is not configured on the server. Add a valid GEMINI_API_KEY in Settings > Secrets to use the AI Career Preparation Hub.',
      );
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  private async generateJson<T>(params: {
    systemInstruction: string;
    prompt: string;
    responseSchema: Record<string, unknown>;
  }): Promise<T> {
    const ai = this.getClient();
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: params.prompt,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        });
        const text = (response.text ?? '').trim();
        if (!text) {
          throw new AiServiceError(502, 'Gemini API returned an empty response.');
        }
        return JSON.parse(text) as T;
      } catch (err) {
        if (err instanceof AiServiceError) throw err;
        const rawMsg = err instanceof Error ? err.message : 'Gemini API request failed.';

        if (
          rawMsg.includes('403') ||
          rawMsg.includes('API_KEY_INVALID') ||
          rawMsg.includes('PERMISSION_DENIED')
        ) {
          throw new AiServiceError(
            403,
            'Gemini API rejected the configured key. Please verify GEMINI_API_KEY in Settings > Secrets.',
          );
        }

        const isTransient =
          rawMsg.includes('503') ||
          rawMsg.includes('UNAVAILABLE') ||
          rawMsg.includes('high demand');

        if (isTransient && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 800 * attempt));
          continue;
        }

        if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
          throw new AiServiceError(
            429,
            'Gemini API rate limit or quota reached. Please retry shortly.',
          );
        }

        if (isTransient) {
          throw new AiServiceError(
            503,
            'Gemini AI service is temporarily experiencing high demand. Please retry in a few seconds.',
          );
        }

        let cleanMsg = rawMsg;
        try {
          const parsed = JSON.parse(rawMsg) as { error?: { message?: string } };
          if (parsed?.error?.message) cleanMsg = parsed.error.message;
        } catch {
          // Keep raw message if not JSON
        }
        throw new AiServiceError(502, `AI provider error: ${cleanMsg}`);
      }
    }

    throw new AiServiceError(503, 'Gemini AI service is temporarily unavailable.');
  }

  async generateLearningRoadmap(params: {
    targetRole: string;
    profile: StudentProfile;
    weakSkills: string[];
  }): Promise<Omit<LearningRoadmapData, 'id' | 'createdAt'>> {
    const p = params.profile;
    const prompt = `Create a structured 4-week personalized preparation roadmap for a student targeting "${params.targetRole}".
Student profile:
- Approved CGPA: ${p.approvedAcademic?.cgpa ?? 'Not yet approved'}
- Active Backlogs: ${p.approvedAcademic?.backlogs ?? 'Unknown'}
- Projects: ${p.projects}, Internships: ${p.internships}, Certifications: ${p.certifications}
- Skill Ratings (/10): Programming=${p.programmingSkills ?? 5}, SQL=${p.sqlSkills ?? 5}, Technical=${p.technicalSkills ?? 5}, Communication=${p.communicationSkills ?? 5}
- Aptitude Score: ${p.aptitudeScore ?? 50}%
- Identified Weak Skills / Gaps: ${params.weakSkills.length > 0 ? params.weakSkills.join(', ') : 'General role mastery'}`;

    const data = await this.generateJson<{
      skillsToLearn: string[];
      learningOrder: string[];
      weeklyPlan: Array<{
        week: number;
        focusTitle: string;
        objectives: string[];
        exercises: string[];
      }>;
      practicalExercises: string[];
      suggestedProjects: Array<{ title: string; description: string; skillsPracticed: string[] }>;
    }>({
      systemInstruction:
        'You are a senior career mentor for MCA and engineering students. Produce practical, realistic, role-specific learning roadmaps without hype or fabricated claims.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skillsToLearn: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
          weeklyPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                week: { type: Type.INTEGER },
                focusTitle: { type: Type.STRING },
                objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                exercises: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          practicalExercises: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedProjects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skillsPracticed: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        },
      },
    });

    return {
      targetRole: params.targetRole,
      skillsToLearn: data.skillsToLearn || [],
      learningOrder: data.learningOrder || [],
      weeklyPlan: data.weeklyPlan || [],
      practicalExercises: data.practicalExercises || [],
      suggestedProjects: data.suggestedProjects || [],
    };
  }

  async generateInterviewQuestions(params: {
    targetRole: string;
    profile: StudentProfile;
    focusTopic?: string;
  }): Promise<InterviewQuestionItem[]> {
    const prompt = `Generate 6 role-specific interview questions for "${params.targetRole}"${
      params.focusTopic ? ` focusing on "${params.focusTopic}"` : ''
    }.
Include a balanced mix:
- Both Technical and HR questions (at least 4 Technical, 2 HR)
- Basic, Intermediate, and Advanced difficulty levels
Student skill ratings: Programming=${params.profile.programmingSkills ?? 6}/10, SQL=${params.profile.sqlSkills ?? 6}/10, Technical=${params.profile.technicalSkills ?? 6}/10, Communication=${params.profile.communicationSkills ?? 6}/10.`;

    const data = await this.generateJson<{
      questions: Array<{
        type: 'Technical' | 'HR';
        difficulty: 'Basic' | 'Intermediate' | 'Advanced';
        topic: string;
        question: string;
        expectedKeyPoints: string[];
      }>;
    }>({
      systemInstruction:
        'You are a technical interviewer creating realistic campus placement interview questions.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ['Technical', 'HR'] },
                difficulty: { type: Type.STRING, enum: ['Basic', 'Intermediate', 'Advanced'] },
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                expectedKeyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        },
      },
    });

    return (data.questions || []).map((q, idx) => ({
      id: `iq_${Date.now()}_${idx}`,
      type: q.type === 'HR' ? 'HR' : 'Technical',
      difficulty:
        q.difficulty === 'Basic' || q.difficulty === 'Advanced' ? q.difficulty : 'Intermediate',
      topic: q.topic,
      question: q.question,
      expectedKeyPoints: q.expectedKeyPoints || [],
    }));
  }

  async generateMockInterviewQuestion(params: {
    targetRole: string;
    turnNumber: number;
    previousTurns: MockInterviewTurn[];
    profile: StudentProfile;
  }): Promise<{ question: string; difficulty: string }> {
    const historySummary =
      params.previousTurns.length > 0
        ? params.previousTurns
            .map(
              (t) =>
                `Q${t.turnNumber} (${t.difficulty}): ${t.question}\nStudent Answer: ${t.studentAnswer || 'Skipped'}\nScore: ${t.score ?? 'N/A'}/10`,
            )
            .join('\n\n')
        : 'No previous questions yet. This is the opening question.';

    const prompt = `Conduct turn #${params.turnNumber} of a live 1-on-1 mock interview for "${params.targetRole}".
Student context: Projects=${params.profile.projects}, Internships=${params.profile.internships}, Programming=${params.profile.programmingSkills ?? 6}/10, SQL=${params.profile.sqlSkills ?? 6}/10.
Previous turns:
${historySummary}

Ask exactly ONE focused follow-up or next-stage interview question (progressing from fundamentals to scenario/behavioral or depth).`;

    return this.generateJson<{ question: string; difficulty: string }>({
      systemInstruction:
        'You are conducting a structured campus placement mock interview, asking one clear question at a time.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          difficulty: { type: Type.STRING, enum: ['Basic', 'Intermediate', 'Advanced'] },
        },
      },
    });
  }

  async evaluateAnswer(params: {
    contextType: 'interview' | 'coding' | 'mock_interview';
    targetRole: string;
    question: string;
    studentAnswer: string;
  }): Promise<Omit<AnswerEvaluationResult, 'id' | 'createdAt'>> {
    const prompt = `Evaluate the student's ${params.contextType.replace('_', ' ')} answer for the target role "${params.targetRole}".
Question / Problem:
${params.question}

Student Answer:
${params.studentAnswer}

Score strictly from 0 to 10 based on accuracy, clarity, completeness, and role relevance.`;

    const data = await this.generateJson<{
      score: number;
      strengths: string[];
      gaps: string[];
      feedback: string;
      suggestedBetterAnswer: string;
    }>({
      systemInstruction:
        'You are an experienced technical interviewer. Give constructive, honest, actionable feedback and provide a clear model answer.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          feedback: { type: Type.STRING },
          suggestedBetterAnswer: { type: Type.STRING },
        },
      },
    });

    return {
      contextType: params.contextType,
      targetRole: params.targetRole,
      question: params.question,
      studentAnswer: params.studentAnswer,
      score: Math.min(10, Math.max(0, Number(data.score ?? 5))),
      strengths: data.strengths || [],
      gaps: data.gaps || [],
      feedback: data.feedback || '',
      suggestedBetterAnswer: data.suggestedBetterAnswer || '',
    };
  }

  async generateCodingExercise(params: {
    targetRole: string;
    difficulty: 'Basic' | 'Intermediate' | 'Advanced';
    topic?: string;
  }): Promise<Omit<CodingExerciseItem, 'id' | 'createdAt'>> {
    const prompt = `Create 1 practical coding or technical problem tailored to "${params.targetRole}" at "${params.difficulty}" difficulty${
      params.topic ? ` on topic "${params.topic}"` : ''
    }.
Examples by role:
- Software Developer / Java / Python: algorithmic DSA or clean OOP problem
- Data Analyst / DBA: SQL querying + schema or data interpretation task
- Frontend Developer: HTML/CSS/JS/React component or state logic task
- Backend Developer: API design, concurrency, or database query task
- Data Scientist / ML Engineer: Python data processing, statistics, or ML evaluation task
- Cloud / Cybersecurity: configuration/security audit or policy design scenario`;

    const data = await this.generateJson<{
      topic: string;
      title: string;
      problemStatement: string;
      sampleInputOrContext: string;
      hints: string[];
    }>({
      systemInstruction:
        'You are a technical mentor creating focused, self-contained role-specific technical exercises.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          title: { type: Type.STRING },
          problemStatement: { type: Type.STRING },
          sampleInputOrContext: { type: Type.STRING },
          hints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    });

    return {
      targetRole: params.targetRole,
      difficulty: params.difficulty,
      topic: data.topic || params.topic || 'Core Technical',
      title: data.title || 'Technical Practice Exercise',
      problemStatement: data.problemStatement || '',
      sampleInputOrContext: data.sampleInputOrContext || '',
      hints: data.hints || [],
    };
  }

  async reviewResume(params: {
    targetRole: string;
    resumeText: string;
    profile: StudentProfile;
  }): Promise<Omit<ResumeReviewData, 'id' | 'createdAt'>> {
    const prompt = `Review the following student resume for the target role "${params.targetRole}".
CRITICAL RULE: Do NOT invent experience, degrees, certifications, job titles, or achievements that are not in the resume. Only suggest ways to improve phrasing, structure, missing target-role keywords to learn/highlight honestly, and projects/certifications the student could consider building next.

Student Verified CGPA: ${params.profile.approvedAcademic?.cgpa ?? 'Not verified yet'}
Resume Content:
"""
${params.resumeText.slice(0, 12000)}
"""`;

    const data = await this.generateJson<{
      alignmentScore: number;
      summary: string;
      skillSuggestions: string[];
      projectSuggestions: string[];
      certificationSuggestions: string[];
      structureSuggestions: string[];
      missingKeywords: string[];
    }>({
      systemInstruction:
        'You are an honest career coach and ATS reviewer. Never fabricate qualifications or experience.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          alignmentScore: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          skillSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          projectSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          certificationSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          structureSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    });

    return {
      targetRole: params.targetRole,
      alignmentScore: Math.min(100, Math.max(0, Math.round(Number(data.alignmentScore ?? 50)))),
      summary: data.summary || '',
      skillSuggestions: data.skillSuggestions || [],
      projectSuggestions: data.projectSuggestions || [],
      certificationSuggestions: data.certificationSuggestions || [],
      structureSuggestions: data.structureSuggestions || [],
      missingKeywords: data.missingKeywords || [],
    };
  }

  async generateAptitudePractice(params: {
    category: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability' | 'Mixed';
    count: number;
  }): Promise<AptitudeQuestionItem[]> {
    const prompt = `Generate ${params.count} campus-placement aptitude multiple-choice questions for category "${params.category}".
Each question must have exactly 4 distinct options, a valid 0-based correctIndex (0..3), and a clear step-by-step explanation.`;

    const data = await this.generateJson<{
      questions: Array<{
        category: 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability';
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    }>({
      systemInstruction:
        'You are an aptitude test author for technical campus placements. Ensure every mathematical answer and explanation is strictly accurate.',
      prompt,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  enum: ['Quantitative', 'Logical Reasoning', 'Verbal Ability'],
                },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
            },
          },
        },
      },
    });

    return (data.questions || []).map((q, idx) => ({
      id: `apt_${Date.now()}_${idx}`,
      category: q.category || 'Quantitative',
      question: q.question,
      options: (q.options || []).slice(0, 4),
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex ?? 0))),
      explanation: q.explanation || '',
    }));
  }
}

export const aiProvider: AiCareerProvider = new GeminiAiProvider();
