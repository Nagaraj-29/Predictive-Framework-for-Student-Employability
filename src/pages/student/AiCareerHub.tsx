import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Code2,
  FileText,
  HelpCircle,
  MessageSquare,
  Mic,
  Sparkles,
  Upload,
} from 'lucide-react';
import Layout from '../../components/Layout';
import { api } from '../../services/api';
import type {
  AnswerEvaluationResult,
  AptitudeQuestionItem,
  CareerReadinessSummary,
  CareerRoleDefinition,
  MockInterviewSession,
  StudentAiPreparationState,
} from '../../types';

type HubTab =
  | 'overview'
  | 'roadmap'
  | 'interview'
  | 'mock'
  | 'coding'
  | 'resume'
  | 'aptitude';

export default function AiCareerHub() {
  const [activeTab, setActiveTab] = useState<HubTab>('overview');
  const [roles, setRoles] = useState<CareerRoleDefinition[]>([]);
  const [selectedRole, setSelectedRole] = useState('Software Developer');
  const [prepState, setPrepState] = useState<StudentAiPreparationState | null>(null);
  const [summary, setSummary] = useState<CareerReadinessSummary['aiSummary'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Roadmap state
  const [genRoadmap, setGenRoadmap] = useState(false);

  // Interview prep state
  const [focusTopic, setFocusTopic] = useState('');
  const [genInterview, setGenInterview] = useState(false);
  const [selectedQuestionText, setSelectedQuestionText] = useState('');
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [evalInterviewing, setEvalInterviewing] = useState(false);
  const [latestInterviewEval, setLatestInterviewEval] = useState<AnswerEvaluationResult | null>(null);

  // Mock interview state
  const [activeMock, setActiveMock] = useState<MockInterviewSession | null>(null);
  const [mockMaxQuestions, setMockMaxQuestions] = useState('4');
  const [mockAnswer, setMockAnswer] = useState('');
  const [mockBusy, setMockBusy] = useState(false);

  // Coding practice state
  const [codingDifficulty, setCodingDifficulty] = useState<'Basic' | 'Intermediate' | 'Advanced'>(
    'Intermediate',
  );
  const [codingTopic, setCodingTopic] = useState('');
  const [genCoding, setGenCoding] = useState(false);
  const [codingSolution, setCodingSolution] = useState('');
  const [evalCoding, setEvalCoding] = useState(false);
  const [latestCodingEval, setLatestCodingEval] = useState<AnswerEvaluationResult | null>(null);

  // Resume assistant state
  const [resumeText, setResumeText] = useState('');
  const [reviewingResume, setReviewingResume] = useState(false);

  // Aptitude practice state
  const [aptCategory, setAptCategory] = useState<
    'Mixed' | 'Quantitative' | 'Logical Reasoning' | 'Verbal Ability'
  >('Mixed');
  const [aptQuestions, setAptQuestions] = useState<AptitudeQuestionItem[]>([]);
  const [aptSelectedAnswers, setAptSelectedAnswers] = useState<Record<string, number>>({});
  const [aptGraded, setAptGraded] = useState<{
    correct: number;
    total: number;
    percent: number;
  } | null>(null);
  const [genAptitude, setGenAptitude] = useState(false);

  const loadHub = () => {
    setLoading(true);
    Promise.all([api.getAiPreparationSummary(), api.getCareerRoles()])
      .then(([hubRes, rolesRes]) => {
        setPrepState(hubRes.data.state);
        setSummary(hubRes.data.summary);
        setSelectedRole(hubRes.data.targetRole || 'Software Developer');
        setRoles(rolesRes.data || []);
        const inProgress = hubRes.data.state.mockInterviews.find((m) => m.status === 'in_progress');
        if (inProgress) setActiveMock(inProgress);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load AI Hub.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHub();
  }, []);

  const refreshStateOnly = async () => {
    const res = await api.getAiPreparationSummary();
    setPrepState(res.data.state);
    setSummary(res.data.summary);
  };

  const handleToggleSkill = async (skillName: string, currentlyDone: boolean) => {
    setError('');
    try {
      const res = await api.toggleCompletedSkill({ skillName, completed: !currentlyDone });
      setSummary(res.data.summary);
      setPrepState((prev) =>
        prev ? { ...prev, completedSkills: res.data.completedSkills } : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update skill status.');
    }
  };

  const handleGenerateRoadmap = async () => {
    setGenRoadmap(true);
    setError('');
    try {
      await api.generateLearningRoadmap({ targetRole: selectedRole });
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate learning roadmap.');
    } finally {
      setGenRoadmap(false);
    }
  };

  const handleGenerateInterviewQuestions = async () => {
    setGenInterview(true);
    setError('');
    try {
      const res = await api.generateInterviewQuestions({
        targetRole: selectedRole,
        focusTopic: focusTopic.trim() || undefined,
      });
      if (res.data.questions.length > 0) {
        setSelectedQuestionText(res.data.questions[0].question);
      }
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate interview questions.');
    } finally {
      setGenInterview(false);
    }
  };

  const handleEvaluateInterviewAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestionText.trim() || !interviewAnswer.trim()) return;
    setEvalInterviewing(true);
    setError('');
    try {
      const res = await api.evaluateAnswer({
        contextType: 'interview',
        targetRole: selectedRole,
        question: selectedQuestionText,
        studentAnswer: interviewAnswer,
      });
      setLatestInterviewEval(res.data);
      setInterviewAnswer('');
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setEvalInterviewing(false);
    }
  };

  const handleStartMockInterview = async () => {
    setMockBusy(true);
    setError('');
    try {
      const res = await api.mockInterviewAction({
        action: 'start',
        targetRole: selectedRole,
        maxQuestions: Number(mockMaxQuestions),
      });
      setActiveMock(res.data);
      setMockAnswer('');
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start mock interview.');
    } finally {
      setMockBusy(false);
    }
  };

  const handleSubmitMockAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMock || !mockAnswer.trim()) return;
    setMockBusy(true);
    setError('');
    try {
      const res = await api.mockInterviewAction({
        action: 'answer',
        sessionId: activeMock.id,
        studentAnswer: mockAnswer,
      });
      setActiveMock(res.data);
      setMockAnswer('');
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit mock interview answer.');
    } finally {
      setMockBusy(false);
    }
  };

  const handleGenerateCoding = async () => {
    setGenCoding(true);
    setError('');
    try {
      await api.generateCodingExercise({
        targetRole: selectedRole,
        difficulty: codingDifficulty,
        topic: codingTopic.trim() || undefined,
      });
      setLatestCodingEval(null);
      setCodingSolution('');
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate coding exercise.');
    } finally {
      setGenCoding(false);
    }
  };

  const handleEvaluateCoding = async (e: React.FormEvent) => {
    e.preventDefault();
    const latestExercise = prepState?.codingExercises[0];
    if (!latestExercise || !codingSolution.trim()) return;
    setEvalCoding(true);
    setError('');
    try {
      const res = await api.evaluateAnswer({
        contextType: 'coding',
        targetRole: selectedRole,
        question: `${latestExercise.title}: ${latestExercise.problemStatement}`,
        studentAnswer: codingSolution,
      });
      setLatestCodingEval(res.data);
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate coding solution.');
    } finally {
      setEvalCoding(false);
    }
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setResumeText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleReviewResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewingResume(true);
    setError('');
    try {
      await api.reviewResume({ targetRole: selectedRole, resumeText });
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review resume.');
    } finally {
      setReviewingResume(false);
    }
  };

  const handleGenerateAptitude = async () => {
    setGenAptitude(true);
    setError('');
    setAptGraded(null);
    setAptSelectedAnswers({});
    try {
      const res = await api.generateAptitudePractice({ category: aptCategory, count: 5 });
      setAptQuestions(res.data.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate aptitude practice.');
    } finally {
      setGenAptitude(false);
    }
  };

  const handleGradeAptitude = async () => {
    if (aptQuestions.length === 0) return;
    let correct = 0;
    for (const q of aptQuestions) {
      if (aptSelectedAnswers[q.id] === q.correctIndex) correct++;
    }
    const percent = Number(((correct / aptQuestions.length) * 100).toFixed(1));
    setAptGraded({ correct, total: aptQuestions.length, percent });
    try {
      await api.submitAptitudeScore({
        category: aptCategory,
        totalQuestions: aptQuestions.length,
        correctCount: correct,
      });
      await refreshStateOnly();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save aptitude attempt.');
    }
  };

  const latestRoadmap = prepState?.roadmaps[0] || null;
  const latestQuestionSet = prepState?.interviewQuestionSets[0] || null;
  const latestCoding = prepState?.codingExercises[0] || null;
  const latestResume = prepState?.resumeReviews[0] || null;

  const tabs: Array<{ id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Progress Dashboard', icon: Sparkles },
    { id: 'roadmap', label: 'Learning Roadmap', icon: BookOpen },
    { id: 'interview', label: 'Interview Prep', icon: MessageSquare },
    { id: 'mock', label: 'Mock Interview', icon: Mic },
    { id: 'coding', label: 'Coding Practice', icon: Code2 },
    { id: 'resume', label: 'Resume Assistant', icon: FileText },
    { id: 'aptitude', label: 'Aptitude Prep', icon: HelpCircle },
  ];

  return (
    <Layout title="AI Career Preparation Hub">
      {loading && <div className="text-sm text-slate-500">Loading AI Career Preparation Hub...</div>}

      {!loading && (
        <div className="space-y-6">
          {/* Header & Role Context Strip */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  PF-SECR AI Career Preparation Hub
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Personalized roadmaps, technical &amp; HR interview coaching, mock interviews,
                coding drills, resume feedback, and aptitude practice aligned to your target role.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="hub-role" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Target Role:
              </label>
              <select
                id="hub-role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* KPI Summary Row */}
          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">Overall Hub Progress</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-indigo-600">
                  {summary.overallProgressPercent}%
                </div>
                <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-indigo-600"
                    style={{ width: `${summary.overallProgressPercent}%` }}
                  />
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">Target Skills Completed</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {summary.completedSkillsCount} / {summary.totalTargetSkillsCount}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {summary.remainingSkills.length} remaining
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">Interview Avg Score</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                  {summary.averageInterviewScore !== null
                    ? `${summary.averageInterviewScore}/10`
                    : 'N/A'}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {summary.interviewPracticeCount} evaluations/mocks
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">Aptitude Avg Score</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-teal-700">
                  {summary.averageAptitudeScore !== null
                    ? `${summary.averageAptitudeScore}%`
                    : 'N/A'}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {summary.aptitudeAttemptsCount} completed tests
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-lg border border-slate-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 0: OVERVIEW */}
          {activeTab === 'overview' && summary && prepState && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                  Target Skills Checklist ({selectedRole})
                </h3>
                <p className="text-xs text-slate-500 mt-2 mb-4">
                  Check off skills as you complete practical exercises and projects.
                </p>

                <div className="space-y-2">
                  {Array.from(
                    new Set([...summary.completedSkills, ...summary.remainingSkills]),
                  ).map((skill) => {
                    const done = summary.completedSkills.includes(skill);
                    return (
                      <label
                        key={skill}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => handleToggleSkill(skill, done)}
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                          />
                          <span
                            className={`text-sm font-medium ${
                              done ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {skill}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            done ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {done ? 'Completed' : 'In Progress'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                    Recommended Next Practice Actions
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs text-slate-700">
                    {!latestRoadmap && (
                      <li className="flex items-center justify-between gap-2">
                        <span>Generate your personalized weekly roadmap for {selectedRole}</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('roadmap')}
                          className="text-indigo-600 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Generate
                        </button>
                      </li>
                    )}
                    <li className="flex items-center justify-between gap-2">
                      <span>Practice role-specific Technical &amp; HR interview questions</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('interview')}
                        className="text-indigo-600 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Take a live turn-by-turn AI Mock Interview</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('mock')}
                        className="text-indigo-600 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Start
                      </button>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Review your resume against {selectedRole} keywords</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('resume')}
                        className="text-indigo-600 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Review
                      </button>
                    </li>
                  </ul>
                </div>

                {prepState.aptitudeAttempts.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-slate-700 mb-2">
                      Recent Aptitude Scores
                    </h4>
                    <div className="space-y-1.5 text-xs">
                      {prepState.aptitudeAttempts.slice(0, 4).map((a) => (
                        <div key={a.id} className="flex justify-between">
                          <span className="text-slate-600">
                            {a.category} ({new Date(a.createdAt).toLocaleDateString()})
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {a.scorePercentage}% ({a.correctCount}/{a.totalQuestions})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB A: LEARNING ROADMAP */}
          {activeTab === 'roadmap' && (
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Personalized AI Learning Roadmap — {selectedRole}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tailored to your verified profile, skill gaps, and target career role.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateRoadmap}
                  disabled={genRoadmap}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {genRoadmap ? 'Generating Roadmap...' : 'Generate New AI Roadmap'}
                </button>
              </div>

              {latestRoadmap ? (
                <div className="space-y-6">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Recommended Skill Learning Order
                    </div>
                    <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                      {latestRoadmap.learningOrder.join(' → ')}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {latestRoadmap.weeklyPlan.map((w) => (
                      <div key={w.week} className="p-4 border border-slate-200 rounded-lg">
                        <div className="text-xs font-semibold text-indigo-700">
                          Week {w.week}: {w.focusTitle}
                        </div>
                        <div className="mt-2 text-xs font-medium text-slate-800">Objectives</div>
                        <ul className="mt-1 space-y-1 text-xs text-slate-600 list-disc pl-4">
                          {w.objectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                        <div className="mt-2.5 text-xs font-medium text-slate-800">
                          Practical Exercises
                        </div>
                        <ul className="mt-1 space-y-1 text-xs text-slate-600 list-disc pl-4">
                          {w.exercises.map((ex, i) => (
                            <li key={i}>{ex}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">
                      Suggested Portfolio Projects
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {latestRoadmap.suggestedProjects.map((proj, idx) => (
                        <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                          <div className="text-sm font-semibold text-slate-900">{proj.title}</div>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {proj.description}
                          </p>
                          <div className="mt-2 text-[11px] font-medium text-indigo-700">
                            Skills: {proj.skillsPracticed.join(' · ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-slate-500">
                  Click &quot;Generate New AI Roadmap&quot; to build a personalized week-by-week plan
                  for {selectedRole}.
                </div>
              )}
            </section>
          )}

          {/* TAB B: INTERVIEW PREP */}
          {activeTab === 'interview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    AI Interview Question Bank ({selectedRole})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Generates Basic, Intermediate, and Advanced Technical &amp; HR questions.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={focusTopic}
                    onChange={(e) => setFocusTopic(e.target.value)}
                    placeholder="Optional topic (e.g., SQL Joins, System Design)"
                    className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateInterviewQuestions}
                    disabled={genInterview}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {genInterview ? 'Generating...' : 'Generate Questions'}
                  </button>
                </div>

                {latestQuestionSet ? (
                  <div className="divide-y divide-slate-100">
                    {latestQuestionSet.questions.map((q) => (
                      <div key={q.id} className="py-3.5 first:pt-2 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="text-indigo-700">
                            {q.type} · {q.difficulty} · {q.topic}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedQuestionText(q.question)}
                            className="text-slate-700 hover:text-indigo-700 underline cursor-pointer"
                          >
                            Practice Answer
                          </button>
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-900">{q.question}</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Key points: {q.expectedKeyPoints.join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-xs text-slate-500 text-center">
                    Generate a set of role-specific questions to begin practicing.
                  </p>
                )}
              </section>

              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                  AI Answer Evaluation &amp; Feedback
                </h3>

                <form onSubmit={handleEvaluateInterviewAnswer} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Question
                    </label>
                    <input
                      type="text"
                      required
                      value={selectedQuestionText}
                      onChange={(e) => setSelectedQuestionText(e.target.value)}
                      placeholder="Select a question from the left or enter any interview question..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Your Answer
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={interviewAnswer}
                      onChange={(e) => setInterviewAnswer(e.target.value)}
                      placeholder="Write your structured technical or HR answer..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={evalInterviewing}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {evalInterviewing ? 'Evaluating Answer...' : 'Evaluate My Answer'}
                  </button>
                </form>

                {latestInterviewEval && (
                  <div className="pt-4 border-t border-slate-200 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">Evaluation Score</span>
                      <span className="font-mono tabular-nums text-base font-bold text-indigo-700">
                        {latestInterviewEval.score} / 10
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{latestInterviewEval.feedback}</p>
                    <div>
                      <span className="font-semibold text-emerald-700">Strengths: </span>
                      <span className="text-slate-600">
                        {latestInterviewEval.strengths.join(' · ')}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-rose-700">Gaps: </span>
                      <span className="text-slate-600">{latestInterviewEval.gaps.join(' · ')}</span>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="font-semibold text-slate-800 mb-1">
                        Suggested Stronger Answer
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {latestInterviewEval.suggestedBetterAnswer}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB C: MOCK INTERVIEW */}
          {activeTab === 'mock' && (
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Interactive AI Mock Interview — {selectedRole}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One question at a time with real-time scoring, constructive feedback, and
                    stronger response suggestions.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={mockMaxQuestions}
                    onChange={(e) => setMockMaxQuestions(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="3">3 Questions</option>
                    <option value="4">4 Questions</option>
                    <option value="5">5 Questions</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleStartMockInterview}
                    disabled={mockBusy}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {mockBusy ? 'Preparing...' : 'Start New Mock Interview'}
                  </button>
                </div>
              </div>

              {activeMock ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Session Role: <strong className="text-slate-900">{activeMock.targetRole}</strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      Turn {activeMock.turns.length} / {activeMock.maxQuestions} ·{' '}
                      {activeMock.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {activeMock.turns.map((t) => (
                      <div key={t.turnNumber} className="p-4 border border-slate-200 rounded-lg space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-indigo-700">
                            Question {t.turnNumber} ({t.difficulty})
                          </span>
                          {typeof t.score === 'number' && (
                            <span className="font-mono tabular-nums text-emerald-700">
                              Score: {t.score}/10
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{t.question}</p>
                        {t.studentAnswer && (
                          <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                            <strong>Your Answer:</strong> {t.studentAnswer}
                          </div>
                        )}
                        {t.feedback && (
                          <div className="text-xs text-slate-600 space-y-1">
                            <div>
                              <strong className="text-slate-800">Feedback:</strong> {t.feedback}
                            </div>
                            {t.suggestedBetterAnswer && (
                              <div>
                                <strong className="text-indigo-700">Better Approach:</strong>{' '}
                                {t.suggestedBetterAnswer}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {activeMock.status === 'in_progress' ? (
                    <form onSubmit={handleSubmitMockAnswer} className="space-y-3 pt-2">
                      <textarea
                        rows={4}
                        required
                        value={mockAnswer}
                        onChange={(e) => setMockAnswer(e.target.value)}
                        placeholder="Type your response to the current interview question..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={mockBusy}
                        className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg cursor-pointer"
                      >
                        {mockBusy ? 'Evaluating & Loading Next...' : 'Submit Answer'}
                      </button>
                    </form>
                  ) : (
                    <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{activeMock.overallSummary}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-slate-500">
                  Start a live AI Mock Interview session above to practice answering role-specific
                  questions step by step.
                </div>
              )}
            </section>
          )}

          {/* TAB D: CODING PRACTICE */}
          {activeTab === 'coding' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Role-Specific Coding &amp; Technical Problem
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={codingDifficulty}
                    onChange={(e) =>
                      setCodingDifficulty(
                        e.target.value as 'Basic' | 'Intermediate' | 'Advanced',
                      )
                    }
                    className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Basic">Basic</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                  <input
                    type="text"
                    value={codingTopic}
                    onChange={(e) => setCodingTopic(e.target.value)}
                    placeholder="Topic (e.g., Arrays, SQL Window Functions, REST API)"
                    className="flex-1 min-w-[180px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCoding}
                    disabled={genCoding}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {genCoding ? 'Generating...' : 'New Problem'}
                  </button>
                </div>

                {latestCoding ? (
                  <div className="space-y-3 text-xs">
                    <div className="text-sm font-bold text-slate-900">{latestCoding.title}</div>
                    <div className="text-indigo-700 font-semibold">
                      {latestCoding.difficulty} · {latestCoding.topic}
                    </div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {latestCoding.problemStatement}
                    </p>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-700 whitespace-pre-wrap">
                      {latestCoding.sampleInputOrContext}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-700 mb-1">Hints</div>
                      <ul className="list-disc pl-4 text-slate-600 space-y-1">
                        {latestCoding.hints.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-xs text-slate-500 text-center">
                    Generate a coding or technical scenario tailored to {selectedRole}.
                  </p>
                )}
              </section>

              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                  Submit Code / Technical Solution for Review
                </h3>
                <form onSubmit={handleEvaluateCoding} className="space-y-3">
                  <textarea
                    rows={8}
                    required
                    disabled={!latestCoding}
                    value={codingSolution}
                    onChange={(e) => setCodingSolution(e.target.value)}
                    placeholder="Write your code, SQL query, or technical architecture explanation..."
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={evalCoding || !latestCoding}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {evalCoding ? 'Reviewing Solution...' : 'Submit for AI Evaluation'}
                  </button>
                </form>

                {latestCodingEval && (
                  <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>Solution Score</span>
                      <span className="font-mono tabular-nums text-indigo-700 text-base">
                        {latestCodingEval.score}/10
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{latestCodingEval.feedback}</p>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="font-semibold text-slate-800 mb-1">Reference Solution</div>
                      <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-700">
                        {latestCodingEval.suggestedBetterAnswer}
                      </pre>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB E: RESUME ASSISTANT */}
          {activeTab === 'resume' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Resume Improvement Assistant ({selectedRole})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paste your resume or upload a `.txt`/`.md` file. Suggestions improve clarity and
                    highlight authentic gaps without fabricating qualifications.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload .txt / .md Resume</span>
                    <input
                      type="file"
                      accept=".txt,.md,text/plain"
                      onChange={handleResumeUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <form onSubmit={handleReviewResume} className="space-y-3">
                  <textarea
                    rows={10}
                    required
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your resume text here (education, skills, projects, internships, certifications)..."
                    className="w-full px-3 py-2.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={reviewingResume}
                    className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {reviewingResume ? 'Analyzing Resume...' : 'Analyze Resume for Target Role'}
                  </button>
                </form>
              </section>

              <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
                  AI Resume Review Report
                </h3>
                {latestResume ? (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">
                        Role Alignment ({latestResume.targetRole})
                      </span>
                      <span className="font-mono tabular-nums text-xl font-bold text-indigo-700">
                        {latestResume.alignmentScore}%
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{latestResume.summary}</p>
                    <div>
                      <div className="font-semibold text-rose-700 mb-1">Missing Role Keywords</div>
                      <div className="text-slate-700">
                        {latestResume.missingKeywords.join(' · ') || 'None detected'}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 mb-1">Skill Recommendations</div>
                      <ul className="list-disc pl-4 text-slate-600 space-y-1">
                        {latestResume.skillSuggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 mb-1">
                        Project Framing Improvements
                      </div>
                      <ul className="list-disc pl-4 text-slate-600 space-y-1">
                        {latestResume.projectSuggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 mb-1">
                        Structure &amp; Formatting
                      </div>
                      <ul className="list-disc pl-4 text-slate-600 space-y-1">
                        {latestResume.structureSuggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="py-10 text-xs text-slate-500 text-center">
                    Submit your resume text to receive role-specific keyword, project, and structure
                    recommendations.
                  </p>
                )}
              </section>
            </div>
          )}

          {/* TAB F: APTITUDE PREP */}
          {activeTab === 'aptitude' && (
            <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Aptitude Practice &amp; Quantitative Readiness
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Practice Quantitative, Logical Reasoning, and Verbal Ability with explanations.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={aptCategory}
                    onChange={(e) =>
                      setAptCategory(
                        e.target.value as
                          | 'Mixed'
                          | 'Quantitative'
                          | 'Logical Reasoning'
                          | 'Verbal Ability',
                      )
                    }
                    className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Mixed">Mixed Practice</option>
                    <option value="Quantitative">Quantitative</option>
                    <option value="Logical Reasoning">Logical Reasoning</option>
                    <option value="Verbal Ability">Verbal Ability</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateAptitude}
                    disabled={genAptitude}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {genAptitude ? 'Generating Quiz...' : 'Generate 5 Questions'}
                  </button>
                </div>
              </div>

              {aptQuestions.length > 0 ? (
                <div className="space-y-5">
                  {aptQuestions.map((q, idx) => (
                    <div key={q.id} className="p-4 border border-slate-200 rounded-lg space-y-2.5">
                      <div className="text-xs font-semibold text-indigo-700">
                        Q{idx + 1} · {q.category}
                      </div>
                      <p className="text-sm font-medium text-slate-900">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const chosen = aptSelectedAnswers[q.id] === optIdx;
                          const isCorrect = aptGraded && q.correctIndex === optIdx;
                          const isWrongChosen = aptGraded && chosen && q.correctIndex !== optIdx;
                          return (
                            <label
                              key={optIdx}
                              className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                  : isWrongChosen
                                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                                  : chosen
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`apt-${q.id}`}
                                disabled={Boolean(aptGraded)}
                                checked={chosen}
                                onChange={() =>
                                  setAptSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                      {aptGraded && (
                        <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
                          <strong>Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}

                  {!aptGraded ? (
                    <button
                      type="button"
                      onClick={handleGradeAptitude}
                      className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      Submit &amp; Score Practice Test
                    </button>
                  ) : (
                    <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-900">
                      Test Score: {aptGraded.correct} / {aptGraded.total} ({aptGraded.percent}%) —
                      Recorded to your Career Preparation profile.
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-slate-500">
                  Select a category and click &quot;Generate 5 Questions&quot; to begin an aptitude
                  practice set.
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </Layout>
  );
}
