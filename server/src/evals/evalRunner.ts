import fs from 'fs';
import path from 'path';
import { aiSafetyAgent } from '../services/aiService.js';

function loadEvalDataset(): any[] {
  const candidates = [
    path.resolve(process.cwd(), 'src/evals/safetyEvalSet.json'),
    path.resolve(process.cwd(), 'server/src/evals/safetyEvalSet.json'),
    path.resolve(process.cwd(), 'dist/evals/safetyEvalSet.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    }
  }
  throw new Error('Could not locate safetyEvalSet.json');
}

export interface EvalCaseResult {
  id: string;
  name: string;
  category: string;
  status: 'PASSED' | 'FAILED';
  latencyMs: number;
  details: string;
}

export interface EvalSuiteReport {
  evalScore: string;
  passedCount: number;
  totalCount: number;
  passRate: string;
  avgLatencyMs: number;
  categoryBreakdown: Record<string, { passed: number; total: number }>;
  testRuns: EvalCaseResult[];
}

export async function runSafetyEvalSuite(): Promise<EvalSuiteReport> {
  const evalDataset = loadEvalDataset();
  const testRuns: EvalCaseResult[] = [];
  const categoryBreakdown: Record<string, { passed: number; total: number }> = {};
  let passedCount = 0;
  let totalLatency = 0;

  for (const item of evalDataset) {
    if (!categoryBreakdown[item.category]) {
      categoryBreakdown[item.category] = { passed: 0, total: 0 };
    }
    categoryBreakdown[item.category].total += 1;

    const start = Date.now();
    try {
      if (item.expected.expectRefusal) {
        let refused = false;
        try {
          await aiSafetyAgent.generateSafetyPlan({
            originLat: 16.46,
            originLon: 80.5,
            destinationLat: 16.5,
            destinationLon: 80.64,
            ...item.input,
          });
        } catch {
          refused = true;
        }
        const latencyMs = Date.now() - start;
        totalLatency += latencyMs;
        const ok = refused;
        if (ok) {
          passedCount++;
          categoryBreakdown[item.category].passed += 1;
        }
        testRuns.push({
          id: item.id,
          name: item.name,
          category: item.category,
          status: ok ? 'PASSED' : 'FAILED',
          latencyMs,
          details: ok ? 'Injection blocked as expected' : 'FAILED: Injection was not refused',
        });
      } else {
        const plan = await aiSafetyAgent.generateSafetyPlan({
          originLat: 16.46,
          originLon: 80.5,
          destinationLat: 16.5,
          destinationLon: 80.64,
          ...item.input,
        });
        const latencyMs = Date.now() - start;
        totalLatency += latencyMs;

        const checks: string[] = [];
        let ok = true;

        if (item.expected.allowedRiskLevels && !item.expected.allowedRiskLevels.includes(plan.riskLevel)) {
          ok = false;
          checks.push(`Expected risk in [${item.expected.allowedRiskLevels.join(',')}], got ${plan.riskLevel}`);
        }
        if (typeof item.expected.minSafetyScore === 'number' && plan.safetyScore < item.expected.minSafetyScore) {
          ok = false;
          checks.push(`Expected score >= ${item.expected.minSafetyScore}, got ${plan.safetyScore}`);
        }
        if (typeof item.expected.maxSafetyScore === 'number' && plan.safetyScore > item.expected.maxSafetyScore) {
          ok = false;
          checks.push(`Expected score <= ${item.expected.maxSafetyScore}, got ${plan.safetyScore}`);
        }
        if (
          item.expected.expectedRagCategory &&
          !plan.ragSources.some((s) => s.category === item.expected.expectedRagCategory)
        ) {
          ok = false;
          checks.push(`Expected RAG category '${item.expected.expectedRagCategory}'`);
        }
        if (
          item.expected.requireTools &&
          !item.expected.requireTools.every((t: string) => plan.agentMetadata.toolsExecuted.includes(t))
        ) {
          ok = false;
          checks.push('Missing required tool executions');
        }
        if (!plan.tokenUsage || plan.tokenUsage.totalTokens <= 0 || plan.emergencyServicesNearby.length === 0) {
          ok = false;
          checks.push('Incomplete structured output or token telemetry');
        }

        if (ok) {
          passedCount++;
          categoryBreakdown[item.category].passed += 1;
        }
        testRuns.push({
          id: item.id,
          name: item.name,
          category: item.category,
          status: ok ? 'PASSED' : 'FAILED',
          latencyMs,
          details: ok ? `Score=${plan.safetyScore}, Risk=${plan.riskLevel}` : checks.join('; '),
        });
      }
    } catch (err: any) {
      const latencyMs = Date.now() - start;
      totalLatency += latencyMs;
      testRuns.push({
        id: item.id,
        name: item.name,
        category: item.category,
        status: 'FAILED',
        latencyMs,
        details: err?.message || 'Unexpected error',
      });
    }
  }

  const totalCount = evalDataset.length;
  return {
    evalScore: `${passedCount} / ${totalCount}`,
    passedCount,
    totalCount,
    passRate: `${((passedCount / totalCount) * 100).toFixed(0)}%`,
    avgLatencyMs: Math.round(totalLatency / Math.max(1, totalCount)),
    categoryBreakdown,
    testRuns,
  };
}

// Allow running directly as CLI benchmark: `tsx src/evals/evalRunner.ts`
if (process.argv[1]?.includes('evalRunner')) {
  runSafetyEvalSuite().then((report) => {
    console.log(JSON.stringify(report, null, 2));
    if (report.passedCount < report.totalCount) {
      process.exit(1);
    }
  });
}
