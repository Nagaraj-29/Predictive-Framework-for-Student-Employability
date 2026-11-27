import type {
  CareerRecommendationsData,
  CareerTrack,
  RecommendationItem,
  StudentProfile,
} from '../src/types.ts';

export function generateCareerRecommendations(
  profile: Partial<StudentProfile>,
): Omit<CareerRecommendationsData, 'uid'> {
  const items: RecommendationItem[] = [];
  const strengths: string[] = [];
  const weakAreas: string[] = [];

  const cgpa = Number(profile.approvedAcademic?.cgpa ?? profile.cgpa ?? 0);
  const attendance = Number(
    profile.approvedAcademic?.attendancePercentage ?? profile.attendancePercentage ?? 0,
  );
  const backlogs = Number(profile.approvedAcademic?.backlogs ?? profile.backlogs ?? 0);
  const internships = Number(profile.internships ?? 0);
  const projects = Number(profile.projects ?? 0);
  const certifications = Number(profile.certifications ?? 0);
  const programming = Number(profile.programmingSkills ?? 0);
  const sql = Number(profile.sqlSkills ?? 0);
  const technical = Number(profile.technicalSkills ?? 0);
  const communication = Number(profile.communicationSkills ?? 0);
  const aptitude = Number(profile.aptitudeScore ?? 0);
  const primaryRole = profile.primaryTargetRole || 'Software Developer';

  if (programming < 6) {
    weakAreas.push('Programming Skills');
    items.push({
      category: 'Programming',
      priority: 'High',
      title: 'Structured Programming & DSA Practice',
      reason: `Your programming rating is ${programming}/10.`,
      actionPlan:
        'Complete daily coding problems on Arrays, Strings, Recursion, Trees, and Graphs in Python, Java, or C++.',
    });
  } else {
    strengths.push('Programming Skills');
  }

  if (sql < 6) {
    weakAreas.push('SQL Skills');
    items.push({
      category: 'Database & SQL',
      priority: 'High',
      title: 'SQL Querying & Database Design Mastery',
      reason: `Your SQL rating is ${sql}/10.`,
      actionPlan:
        'Practice complex JOINs, GROUP BY, subqueries, indexing, and normalization on PostgreSQL or MySQL.',
    });
  } else {
    strengths.push('SQL & Databases');
  }

  if (technical < 6) {
    weakAreas.push('Technical Skills');
    items.push({
      category: 'Core Technical',
      priority: 'High',
      title: 'Core CS & Software Engineering Fundamentals',
      reason: `Your technical rating is ${technical}/10.`,
      actionPlan:
        'Revise OOP principles, DBMS, Operating Systems, Computer Networks, and REST API development.',
    });
  } else {
    strengths.push('Core Technical Skills');
  }

  if (communication < 6) {
    weakAreas.push('Communication Skills');
    items.push({
      category: 'Soft Skills',
      priority: 'Medium',
      title: 'Mock Interviews & Technical Communication',
      reason: `Your communication rating is ${communication}/10.`,
      actionPlan:
        'Practice STAR-method behavioral answers, mock HR interviews, and explaining project architecture clearly.',
    });
  } else {
    strengths.push('Communication Skills');
  }

  if (aptitude < 60) {
    weakAreas.push('Aptitude Score');
    items.push({
      category: 'Aptitude',
      priority: 'High',
      title: 'Timed Quantitative & Logical Aptitude Drills',
      reason: `Your aptitude score is ${aptitude}%.`,
      actionPlan:
        'Attempt 30-minute daily timed tests covering Probability, Permutations, Time-Work, and Logical Reasoning.',
    });
  } else {
    strengths.push('Aptitude & Problem Solving');
  }

  if (internships === 0) {
    weakAreas.push('Industry Internships');
    items.push({
      category: 'Experience',
      priority: 'High',
      title: 'Apply for Internships & Industry Apprenticeships',
      reason: 'You currently have 0 recorded internships.',
      actionPlan:
        'Target 6–8 week software or analyst internships and build a tailored resume highlighting live projects.',
    });
  } else {
    strengths.push('Internship Experience');
  }

  if (projects < 2) {
    weakAreas.push('Practical Projects');
    items.push({
      category: 'Portfolio',
      priority: 'Medium',
      title: 'Build End-to-End Portfolio Projects',
      reason: `You currently have ${projects} project(s) listed.`,
      actionPlan:
        'Develop at least 2 deployed full-stack or data-driven projects with clean READMEs and unit tests on GitHub.',
    });
  } else {
    strengths.push('Project Portfolio');
  }

  if (backlogs > 0) {
    weakAreas.push('Academic Backlogs');
    items.push({
      category: 'Academics',
      priority: 'Critical',
      title: 'Clear Pending Academic Backlogs',
      reason: `You have ${backlogs} backlog(s), which restricts many campus recruiters.`,
      actionPlan:
        'Prioritize clearing supplementary exams immediately to restore full placement eligibility.',
    });
  }

  if (attendance < 75) {
    weakAreas.push('Attendance');
    items.push({
      category: 'Eligibility',
      priority: 'Medium',
      title: 'Improve Class & Lab Attendance',
      reason: `Attendance is ${attendance}%, below the standard 75% threshold.`,
      actionPlan: 'Maintain regular attendance to satisfy institutional placement eligibility.',
    });
  }

  if (certifications === 0) {
    items.push({
      category: 'Certifications',
      priority: 'Low',
      title: 'Earn a Recognized Technical Certification',
      reason: 'No verified certifications recorded yet.',
      actionPlan: 'Consider Cloud Practitioner, Python/Java, or Data Analytics certification.',
    });
  }

  if (cgpa < 7.0) {
    items.push({
      category: 'Academics',
      priority: 'Medium',
      title: 'Boost Semester CGPA Above 7.0',
      reason: `Current CGPA is ${cgpa}.`,
      actionPlan: 'Target higher scores in upcoming core papers and lab evaluations.',
    });
  }

  const careerTracks: CareerTrack[] = [
    {
      role: primaryRole,
      fit: 'Primary Target Role',
      rationale:
        'Your selected target career role for PF-SECR employability alignment and AI preparation.',
    },
  ];
  if (programming >= 7 && technical >= 7 && projects >= 2) {
    careerTracks.push({
      role: 'Full-Stack / Software Developer',
      fit: 'High Fit',
      rationale: 'Strong programming, core technical skills, and practical project execution.',
    });
  }
  if (sql >= 7 && aptitude >= 65) {
    careerTracks.push({
      role: 'Data Analyst / Business Intelligence Engineer',
      fit: 'High Fit',
      rationale: 'Strong SQL querying and quantitative reasoning abilities.',
    });
  }
  if (communication >= 7 && technical >= 6) {
    careerTracks.push({
      role: 'Associate Product / Technical Consultant',
      fit: 'Good Fit',
      rationale: 'Effective communication paired with solid technical understanding.',
    });
  }
  if (careerTracks.length === 1) {
    careerTracks.push({
      role: 'Software Trainee / Junior Developer (Skill-Building Track)',
      fit: 'Developing',
      rationale:
        'Complete the high-priority skill recommendations above to strengthen readiness for your target role.',
    });
  }

  return {
    items,
    strengths,
    weakAreas,
    careerTracks,
    updatedAt: new Date().toISOString(),
  };
}
