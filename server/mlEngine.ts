import type {
  ModelMetric,
  ModelPerformanceData,
  PredictedStatus,
  RiskLevel,
  StudentFeatures,
} from '../src/types.ts';

const FEATURE_KEYS: Array<keyof StudentFeatures> = [
  'cgpa',
  'tenthPercentage',
  'twelfthPercentage',
  'attendancePercentage',
  'backlogs',
  'internships',
  'projects',
  'certifications',
  'programmingSkills',
  'sqlSkills',
  'technicalSkills',
  'communicationSkills',
  'aptitudeScore',
];

const FEATURE_SNAKE_NAMES = [
  'cgpa',
  'tenth_percentage',
  'twelfth_percentage',
  'attendance_percentage',
  'backlogs',
  'internships',
  'projects',
  'certifications',
  'programming_skills',
  'sql_skills',
  'technical_skills',
  'communication_skills',
  'aptitude_score',
];

class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  normal(mean = 0, std = 1): number {
    const u1 = Math.max(1e-12, this.next());
    const u2 = this.next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * std;
  }

  choice<T>(items: T[], weights: number[]): T {
    const r = this.next();
    let acc = 0;
    for (let i = 0; i < items.length; i++) {
      acc += weights[i];
      if (r <= acc) return items[i];
    }
    return items[items.length - 1];
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round(val: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

interface RawRow {
  features: Array<number | null>;
  label: number;
}

function generateSyntheticDataset(nSamples = 450, seed = 42): RawRow[] {
  const rng = new SeededRng(seed);
  const rows: RawRow[] = [];

  for (let i = 0; i < nSamples; i++) {
    const cgpa = round(clamp(rng.normal(7.4, 1.05), 4.5, 9.9), 2);
    const tenthPercentage = round(clamp(rng.normal(78, 10), 48, 98), 1);
    const twelfthPercentage = round(clamp(rng.normal(76, 11), 45, 98), 1);
    const attendancePercentage = round(clamp(rng.normal(82, 9), 50, 99), 1);
    const backlogs = rng.choice([0, 1, 2, 3, 4], [0.68, 0.16, 0.09, 0.05, 0.02]);
    const internships = rng.choice([0, 1, 2, 3], [0.35, 0.4, 0.18, 0.07]);
    const projects = rng.choice([0, 1, 2, 3, 4, 5], [0.08, 0.22, 0.3, 0.22, 0.12, 0.06]);
    const certifications = rng.choice([0, 1, 2, 3, 4], [0.2, 0.3, 0.27, 0.15, 0.08]);

    const baseEffort = (cgpa - 6.5) * 0.6;
    const programmingSkills = clamp(Math.round(rng.normal(6.0 + baseEffort, 1.9)), 1, 10);
    const sqlSkills = clamp(Math.round(rng.normal(5.8 + baseEffort * 0.8, 1.8)), 1, 10);
    const technicalSkills = clamp(Math.round(rng.normal(6.1 + baseEffort, 1.7)), 1, 10);
    const communicationSkills = clamp(Math.round(rng.normal(6.2, 1.8)), 1, 10);
    const aptitudeScore = round(clamp(rng.normal(64 + baseEffort * 4, 14), 20, 98), 1);

    const logitScore =
      1.15 * (cgpa - 7.0) +
      0.03 * (tenthPercentage - 70) +
      0.03 * (twelfthPercentage - 70) +
      0.035 * (attendancePercentage - 75) -
      1.35 * backlogs +
      0.85 * internships +
      0.42 * projects +
      0.25 * certifications +
      0.48 * (programmingSkills - 5.5) +
      0.28 * (sqlSkills - 5.5) +
      0.4 * (technicalSkills - 5.5) +
      0.36 * (communicationSkills - 5.5) +
      0.055 * (aptitudeScore - 60) +
      rng.normal(0, 0.9);

    const prob = sigmoid(logitScore);
    const placed = rng.next() < prob ? 1 : 0;

    const features: Array<number | null> = [
      cgpa,
      tenthPercentage,
      rng.next() < 0.025 ? null : twelfthPercentage,
      rng.next() < 0.025 ? null : attendancePercentage,
      backlogs,
      internships,
      projects,
      certifications,
      programmingSkills,
      rng.next() < 0.025 ? null : sqlSkills,
      technicalSkills,
      communicationSkills,
      rng.next() < 0.025 ? null : aptitudeScore,
    ];

    rows.push({ features, label: placed });
  }

  return rows;
}

function stratifiedSplit(
  rows: RawRow[],
  testRatio: number,
  seed: number,
): { train: RawRow[]; test: RawRow[] } {
  const rng = new SeededRng(seed + 101);
  const pos = rows.filter((r) => r.label === 1);
  const neg = rows.filter((r) => r.label === 0);

  const shuffle = (arr: RawRow[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const posShuffled = shuffle(pos);
  const negShuffled = shuffle(neg);

  const posTestCount = Math.round(posShuffled.length * testRatio);
  const negTestCount = Math.round(negShuffled.length * testRatio);

  const test = [...posShuffled.slice(0, posTestCount), ...negShuffled.slice(0, negTestCount)];
  const train = [...posShuffled.slice(posTestCount), ...negShuffled.slice(negTestCount)];

  return { train: shuffle(train), test: shuffle(test) };
}

function fitMedians(train: RawRow[]): number[] {
  const numFeatures = FEATURE_KEYS.length;
  const medians: number[] = [];
  for (let j = 0; j < numFeatures; j++) {
    const vals = train
      .map((r) => r.features[j])
      .filter((v): v is number => v !== null && !Number.isNaN(v))
      .sort((a, b) => a - b);
    const mid = Math.floor(vals.length / 2);
    medians.push(vals.length % 2 !== 0 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2);
  }
  return medians;
}

function imputeRows(rows: RawRow[], medians: number[]): { X: number[][]; y: number[] } {
  const X: number[][] = [];
  const y: number[] = [];
  for (const row of rows) {
    X.push(row.features.map((v, idx) => (v === null || Number.isNaN(v) ? medians[idx] : v)));
    y.push(row.label);
  }
  return { X, y };
}

interface ClassifierModel {
  name: string;
  predictProba(X: number[][]): number[];
}

class LogisticRegressionModel implements ClassifierModel {
  name = 'Logistic Regression';
  private means: number[] = [];
  private stds: number[] = [];
  private weights: number[] = [];
  private bias = 0;

  fit(X: number[][], y: number[], lr = 0.08, epochs = 500, l2 = 0.005): void {
    const n = X.length;
    const p = X[0].length;
    this.means = new Array(p).fill(0);
    this.stds = new Array(p).fill(1);
    this.weights = new Array(p).fill(0);
    this.bias = 0;

    for (let j = 0; j < p; j++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += X[i][j];
      this.means[j] = sum / n;
      let varSum = 0;
      for (let i = 0; i < n; i++) varSum += (X[i][j] - this.means[j]) ** 2;
      this.stds[j] = Math.sqrt(varSum / n) || 1;
    }

    const XNorm = X.map((row) => row.map((val, j) => (val - this.means[j]) / this.stds[j]));

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradW = new Array(p).fill(0);
      let gradB = 0;

      for (let i = 0; i < n; i++) {
        let z = this.bias;
        for (let j = 0; j < p; j++) z += this.weights[j] * XNorm[i][j];
        const err = sigmoid(z) - y[i];
        gradB += err;
        for (let j = 0; j < p; j++) gradW[j] += err * XNorm[i][j];
      }

      this.bias -= (lr * gradB) / n;
      for (let j = 0; j < p; j++) {
        this.weights[j] -= lr * (gradW[j] / n + l2 * this.weights[j]);
      }
    }
  }

  predictProba(X: number[][]): number[] {
    return X.map((row) => {
      let z = this.bias;
      for (let j = 0; j < row.length; j++) {
        z += this.weights[j] * ((row[j] - this.means[j]) / this.stds[j]);
      }
      return sigmoid(z);
    });
  }
}

interface TreeNode {
  isLeaf: boolean;
  prob: number;
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

class DecisionTreeModel implements ClassifierModel {
  name = 'Decision Tree';
  private root: TreeNode | null = null;
  private maxDepth: number;
  private minSamplesSplit: number;
  private maxFeatures: number | null;
  private rng: SeededRng;

  constructor(maxDepth = 6, minSamplesSplit = 8, maxFeatures: number | null = null, seed = 42) {
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
    this.maxFeatures = maxFeatures;
    this.rng = new SeededRng(seed);
  }

  private gini(y: number[]): number {
    if (y.length === 0) return 0;
    let pos = 0;
    for (const val of y) pos += val;
    const p = pos / y.length;
    return 1 - p * p - (1 - p) * (1 - p);
  }

  private buildTree(X: number[][], y: number[], depth: number): TreeNode {
    const n = y.length;
    let pos = 0;
    for (const val of y) pos += val;
    const prob = (pos + 0.5) / (n + 1); // Laplace-smoothed probability

    if (depth >= this.maxDepth || n < this.minSamplesSplit || pos === 0 || pos === n) {
      return { isLeaf: true, prob };
    }

    const totalFeatures = X[0].length;
    let featureIndices = Array.from({ length: totalFeatures }, (_, i) => i);
    if (this.maxFeatures !== null && this.maxFeatures < totalFeatures) {
      for (let i = featureIndices.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng.next() * (i + 1));
        [featureIndices[i], featureIndices[j]] = [featureIndices[j], featureIndices[i]];
      }
      featureIndices = featureIndices.slice(0, this.maxFeatures);
    }

    const parentGini = this.gini(y);
    let bestGain = 0;
    let bestFeature = -1;
    let bestThreshold = 0;

    for (const fIdx of featureIndices) {
      const pairs = X.map((row, idx) => ({ val: row[fIdx], label: y[idx] })).sort(
        (a, b) => a.val - b.val,
      );

      let leftPos = 0;
      let leftCount = 0;
      for (let i = 0; i < n - 1; i++) {
        leftCount++;
        leftPos += pairs[i].label;
        if (pairs[i].val === pairs[i + 1].val) continue;

        const rightCount = n - leftCount;
        if (leftCount < 2 || rightCount < 2) continue;

        const rightPos = pos - leftPos;
        const pLeft = leftPos / leftCount;
        const pRight = rightPos / rightCount;
        const gLeft = 1 - pLeft * pLeft - (1 - pLeft) * (1 - pLeft);
        const gRight = 1 - pRight * pRight - (1 - pRight) * (1 - pRight);
        const weightedGini = (leftCount / n) * gLeft + (rightCount / n) * gRight;
        const gain = parentGini - weightedGini;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = fIdx;
          bestThreshold = (pairs[i].val + pairs[i + 1].val) / 2;
        }
      }
    }

    if (bestFeature === -1 || bestGain <= 1e-6) {
      return { isLeaf: true, prob };
    }

    const leftX: number[][] = [];
    const leftY: number[] = [];
    const rightX: number[][] = [];
    const rightY: number[] = [];

    for (let i = 0; i < n; i++) {
      if (X[i][bestFeature] <= bestThreshold) {
        leftX.push(X[i]);
        leftY.push(y[i]);
      } else {
        rightX.push(X[i]);
        rightY.push(y[i]);
      }
    }

    return {
      isLeaf: false,
      prob,
      featureIndex: bestFeature,
      threshold: bestThreshold,
      left: this.buildTree(leftX, leftY, depth + 1),
      right: this.buildTree(rightX, rightY, depth + 1),
    };
  }

  fit(X: number[][], y: number[]): void {
    this.root = this.buildTree(X, y, 0);
  }

  private predictOne(row: number[], node: TreeNode): number {
    if (node.isLeaf || node.featureIndex === undefined || node.threshold === undefined) {
      return node.prob;
    }
    if (row[node.featureIndex] <= node.threshold) {
      return node.left ? this.predictOne(row, node.left) : node.prob;
    }
    return node.right ? this.predictOne(row, node.right) : node.prob;
  }

  predictProba(X: number[][]): number[] {
    if (!this.root) return X.map(() => 0.5);
    return X.map((row) => this.predictOne(row, this.root!));
  }
}

class RandomForestModel implements ClassifierModel {
  name = 'Random Forest';
  private trees: DecisionTreeModel[] = [];
  private nEstimators: number;
  private seed: number;

  constructor(nEstimators = 75, seed = 42) {
    this.nEstimators = nEstimators;
    this.seed = seed;
  }

  fit(X: number[][], y: number[]): void {
    const rng = new SeededRng(this.seed);
    const n = X.length;
    const mtry = Math.max(2, Math.floor(Math.sqrt(X[0].length)));
    this.trees = [];

    for (let t = 0; t < this.nEstimators; t++) {
      const sampleX: number[][] = [];
      const sampleY: number[] = [];
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(rng.next() * n);
        sampleX.push(X[idx]);
        sampleY.push(y[idx]);
      }

      const tree = new DecisionTreeModel(8, 5, mtry, this.seed + t * 31);
      tree.fit(sampleX, sampleY);
      this.trees.push(tree);
    }
  }

  predictProba(X: number[][]): number[] {
    const sums = new Array(X.length).fill(0);
    for (const tree of this.trees) {
      const probs = tree.predictProba(X);
      for (let i = 0; i < X.length; i++) sums[i] += probs[i];
    }
    return sums.map((s) => s / this.trees.length);
  }
}

function computeRocAuc(yTrue: number[], yProb: number[]): number {
  const pairs = yTrue.map((label, idx) => ({ label, prob: yProb[idx] })).sort((a, b) => b.prob - a.prob);
  const totalPos = yTrue.filter((v) => v === 1).length;
  const totalNeg = yTrue.length - totalPos;
  if (totalPos === 0 || totalNeg === 0) return 0.5;

  let tp = 0;
  let fp = 0;
  let prevTpr = 0;
  let prevFpr = 0;
  let auc = 0;

  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i].label === 1) tp++;
    else fp++;

    const isLastOrDiff = i === pairs.length - 1 || pairs[i].prob !== pairs[i + 1].prob;
    if (isLastOrDiff) {
      const tpr = tp / totalPos;
      const fpr = fp / totalNeg;
      auc += ((fpr - prevFpr) * (tpr + prevTpr)) / 2;
      prevTpr = tpr;
      prevFpr = fpr;
    }
  }
  return auc;
}

function evaluateModel(model: ClassifierModel, XTest: number[][], yTest: number[]): ModelMetric {
  const probs = model.predictProba(XTest);
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (let i = 0; i < yTest.length; i++) {
    const pred = probs[i] >= 0.5 ? 1 : 0;
    if (pred === 1 && yTest[i] === 1) tp++;
    else if (pred === 1 && yTest[i] === 0) fp++;
    else if (pred === 0 && yTest[i] === 0) tn++;
    else fn++;
  }

  const accuracy = (tp + tn) / yTest.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const rocAuc = computeRocAuc(yTest, probs);

  return {
    modelName: model.name,
    accuracy: round(accuracy, 4),
    precision: round(precision, 4),
    recall: round(recall, 4),
    f1Score: round(f1Score, 4),
    rocAuc: round(rocAuc, 4),
    isSelected: false,
    confusionMatrix: { tp, fp, tn, fn },
  };
}

class PlacementMlEngine {
  private selectedModel: ClassifierModel | null = null;
  private medians: number[] = [];
  private performance: ModelPerformanceData | null = null;

  constructor() {
    // Lazy-initialized on first prediction/metrics request or post-listen warm-up
  }

  trainAndEvaluate(seed = 42): ModelPerformanceData {
    const dataset = generateSyntheticDataset(450, seed);
    const { train, test } = stratifiedSplit(dataset, 0.2, seed);

    this.medians = fitMedians(train);
    const { X: XTrain, y: yTrain } = imputeRows(train, this.medians);
    const { X: XTest, y: yTest } = imputeRows(test, this.medians);

    const lr = new LogisticRegressionModel();
    lr.fit(XTrain, yTrain);

    const dt = new DecisionTreeModel(6, 8, null, seed);
    dt.fit(XTrain, yTrain);

    const rf = new RandomForestModel(45, seed);
    rf.fit(XTrain, yTrain);

    const models: ClassifierModel[] = [lr, dt, rf];
    const metrics = models.map((m) => evaluateModel(m, XTest, yTest));

    let bestIdx = 0;
    for (let i = 1; i < metrics.length; i++) {
      if (
        metrics[i].rocAuc > metrics[bestIdx].rocAuc ||
        (metrics[i].rocAuc === metrics[bestIdx].rocAuc &&
          metrics[i].f1Score > metrics[bestIdx].f1Score)
      ) {
        bestIdx = i;
      }
    }

    metrics[bestIdx].isSelected = true;
    this.selectedModel = models[bestIdx];

    const placedCount = dataset.filter((r) => r.label === 1).length;
    this.performance = {
      selectedModel: metrics[bestIdx].modelName,
      selectionCriterion: 'Highest ROC-AUC on 20% stratified test split, tie-broken by F1-score',
      datasetInfo: {
        type: 'Synthetic Demo Dataset',
        totalRecords: dataset.length,
        trainRecords: train.length,
        testRecords: test.length,
        placedRatio: round(placedCount / dataset.length, 4),
        limitations:
          'Trained on 450 synthetically generated student records modeled on academic heuristics. Predictions are probabilistic decision-support estimates and do not guarantee real-world hiring outcomes.',
      },
      models: metrics,
      featureColumns: FEATURE_SNAKE_NAMES,
      trainedAt: new Date().toISOString(),
    };

    return this.performance;
  }

  getPerformance(): ModelPerformanceData {
    if (!this.performance) {
      return this.trainAndEvaluate(42);
    }
    return this.performance;
  }

  private classifyRisk(probabilityPct: number): RiskLevel {
    if (probabilityPct >= 70) return 'Low';
    if (probabilityPct >= 45) return 'Medium';
    return 'High';
  }

  private analyzeProfile(features: StudentFeatures): {
    strengths: string[];
    weakSkills: string[];
    improvementSuggestions: string[];
  } {
    const strengths: string[] = [];
    const weakSkills: string[] = [];
    const improvementSuggestions: string[] = [];

    if (features.cgpa >= 7.5) {
      strengths.push(`Strong CGPA (${features.cgpa}/10)`);
    } else if (features.cgpa < 6.5) {
      weakSkills.push('Academic CGPA below typical Tier-1 cutoff (6.5)');
      improvementSuggestions.push(
        'Focus on improving semester grades to clear recruiter eligibility criteria.',
      );
    }

    if (features.backlogs === 0) {
      strengths.push('Zero active backlogs');
    } else {
      weakSkills.push(`Active/history backlogs (${features.backlogs})`);
      improvementSuggestions.push(
        'Prioritize clearing all pending backlogs before placement drives begin.',
      );
    }

    if (features.programmingSkills >= 7) {
      strengths.push('Strong programming proficiency');
    } else if (features.programmingSkills < 6) {
      weakSkills.push('Programming & Data Structures');
      improvementSuggestions.push(
        'Solve 2–3 DSA problems daily on LeetCode or HackerRank in Java, Python, or C++.',
      );
    }

    if (features.sqlSkills >= 7) {
      strengths.push('Solid SQL & database querying skills');
    } else if (features.sqlSkills < 6) {
      weakSkills.push('SQL & Database Management');
      improvementSuggestions.push(
        'Practice SQL joins, aggregations, window functions, and schema design.',
      );
    }

    if (features.technicalSkills >= 7) {
      strengths.push('Good core technical knowledge');
    } else if (features.technicalSkills < 6) {
      weakSkills.push('Core CS Technical Concepts');
      improvementSuggestions.push(
        'Revise OOPs, Operating Systems, DBMS, and Computer Networks fundamentals.',
      );
    }

    if (features.communicationSkills >= 7) {
      strengths.push('Effective communication skills');
    } else if (features.communicationSkills < 6) {
      weakSkills.push('Verbal & Interview Communication');
      improvementSuggestions.push(
        'Participate in mock interviews, group discussions, and technical explanations.',
      );
    }

    if (features.aptitudeScore >= 70) {
      strengths.push(`Competitive aptitude score (${features.aptitudeScore}%)`);
    } else if (features.aptitudeScore < 60) {
      weakSkills.push('Quantitative & Logical Aptitude');
      improvementSuggestions.push(
        'Practice timed aptitude tests covering quantitative, logical, and verbal sections.',
      );
    }

    if (features.internships >= 1) {
      strengths.push(`Practical industry exposure (${features.internships} internship(s))`);
    } else {
      weakSkills.push('Lack of internship experience');
      improvementSuggestions.push(
        'Apply for software or analyst internships or contribute to structured open-source projects.',
      );
    }

    if (features.projects >= 2) {
      strengths.push(`Good project portfolio (${features.projects} projects)`);
    } else {
      weakSkills.push('Limited project portfolio');
      improvementSuggestions.push(
        'Build 2–3 deployed full-stack or ML projects with clean GitHub documentation.',
      );
    }

    if (features.attendancePercentage < 75) {
      weakSkills.push('Low attendance percentage');
      improvementSuggestions.push(
        'Maintain at least 75% attendance to satisfy institutional placement eligibility.',
      );
    }

    if (strengths.length === 0) {
      strengths.push('Baseline academic eligibility met; room for targeted skill growth');
    }
    if (improvementSuggestions.length === 0) {
      improvementSuggestions.push(
        'Maintain consistency and focus on company-specific mock interviews.',
      );
    }

    return { strengths, weakSkills, improvementSuggestions };
  }

  predict(features: StudentFeatures): {
    placementProbability: number;
    predictedStatus: PredictedStatus;
    riskLevel: RiskLevel;
    modelUsed: string;
    strengths: string[];
    weakSkills: string[];
    improvementSuggestions: string[];
    disclaimer: string;
  } {
    if (!this.selectedModel || !this.performance) {
      this.trainAndEvaluate(42);
    }

    const vector = FEATURE_KEYS.map((key, idx) => {
      const val = Number(features[key]);
      return Number.isNaN(val) ? this.medians[idx] : val;
    });

    const probPlaced = this.selectedModel!.predictProba([vector])[0];
    const placementProbability = round(probPlaced * 100, 2);
    const predictedStatus: PredictedStatus = probPlaced >= 0.5 ? 'Placed' : 'Not Placed';
    const riskLevel = this.classifyRisk(placementProbability);
    const analysis = this.analyzeProfile(features);

    return {
      placementProbability,
      predictedStatus,
      riskLevel,
      modelUsed: this.performance!.selectedModel,
      strengths: analysis.strengths,
      weakSkills: analysis.weakSkills,
      improvementSuggestions: analysis.improvementSuggestions,
      disclaimer: this.performance!.datasetInfo.limitations,
    };
  }
}

export const mlEngine = new PlacementMlEngine();
