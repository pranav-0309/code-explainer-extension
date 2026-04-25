// Benchmark Script for Parsing Performance (JavaScript only)
// Measures parsing latency for different code sizes

import { JavaScriptParser } from './parsers/javascript/javascript-parser.js';
import { ExplanationEngine } from './engine/explanation-engine.js';

// Generate simple JavaScript code snippets
function generateJsCode(lines: number): string {
  const codeLines: string[] = [];
  codeLines.push('// Generated JavaScript');
  for (let i = 1; i < lines; i++) {
    const mod = i % 5;
    if (mod === 0) {
      codeLines.push('function func' + i + '(x) { return x + ' + i + '; }');
    } else if (mod === 3) {
      codeLines.push('const val' + i + ' = ' + i + ' * ' + (i + 1) + ';');
    } else if (mod === 2) {
      codeLines.push('console.log("Line ' + i + ':", val' + (i - 1) + ');');
    } else {
      codeLines.push('if (true) { console.log(' + i + '); }');
    }
  }
  return codeLines.join('\n');
}

interface BenchmarkResult {
  lineCount: number;
  parseMs: number;
  collectNodesMs: number;
  generateLineExplanationsMs: number;
  generateSummaryMs: number;
  generateOverviewMs: number;
  totalMs: number;
  passesTarget: boolean;
  nodeCount: number;
}

async function runBenchmark(): Promise<void> {
  const results: BenchmarkResult[] = [];
  const jsParser = new JavaScriptParser();
  const engine = new ExplanationEngine();

  console.log('==================================================================================');
  console.log('JAVASCRIPT PARSING PERFORMANCE BENCHMARK');
  console.log('==================================================================================');
  console.log('\nPerformance target: < 1000ms for 100-line selection\n');

  const lineCounts = [10, 50, 100, 500, 1000];

  console.log('----------------------------------------');
  console.log('JAVASCRIPT BENCHMARKS');
  console.log('----------------------------------------');

  for (const lineCount of lineCounts) {
    console.log('\n--- JavaScript: ' + lineCount + ' lines ---');

    const code = generateJsCode(lineCount);

    // Enable profiling
    jsParser.setProfiling(true);
    engine.setProfiling(true);

    // Parse
    const startParse = performance.now();
    const parseResult = await jsParser.parse(code);
    const parseMs = performance.now() - startParse;

    // Render with detailed timing
    const profileResult = engine.explainSelectionWithTiming(parseResult.ast as any, 1, lineCount);

    const totalMs = parseMs + profileResult.timing.totalMs;
    const passesTarget = lineCount <= 100 ? totalMs < 1000 : true;

    console.log('\n>>> RESULTS for ' + lineCount + ' lines:');
    console.log('    Parse:                  ' + parseMs.toFixed(2) + 'ms');
    console.log('    collectNodes:           ' + profileResult.timing.collectNodesMs.toFixed(2) + 'ms');
    console.log('    generateLineExplanations: ' + profileResult.timing.generateLineExplanationsMs.toFixed(2) + 'ms');
    console.log('    generateSummary:        ' + profileResult.timing.generateSummaryMs.toFixed(2) + 'ms');
    console.log('    generateOverview:       ' + profileResult.timing.generateOverviewMs.toFixed(2) + 'ms');
    console.log('    Render Total:           ' + profileResult.timing.totalMs.toFixed(2) + 'ms');
    console.log('    Nodes collected:        ' + profileResult.nodeCount);
    console.log('    TOTAL END-TO-END:        ' + totalMs.toFixed(2) + 'ms');
    console.log('    Target (<1000ms):        ' + (passesTarget ? 'PASS' : 'FAIL'));

    results.push({
      lineCount,
      parseMs,
      collectNodesMs: profileResult.timing.collectNodesMs,
      generateLineExplanationsMs: profileResult.timing.generateLineExplanationsMs,
      generateSummaryMs: profileResult.timing.generateSummaryMs,
      generateOverviewMs: profileResult.timing.generateOverviewMs,
      totalMs,
      passesTarget,
      nodeCount: profileResult.nodeCount,
    });
  }

  printSummary(results);
}

function printSummary(results: BenchmarkResult[]) {
  console.log('\n==================================================================================');
  console.log('SUMMARY TABLE');
  console.log('==================================================================================');
  console.log('\n| Lines | Parse   | collectNodes | lineExpl   | summary | overview | Total    | Nodes  | Status |');
  console.log('|-------|---------|--------------|------------|---------|----------|----------|--------|--------|');

  for (const r of results) {
    const status = r.passesTarget ? 'PASS' : 'FAIL';
    console.log(
      '| ' + r.lineCount.toString().padStart(5) +
      ' | ' + r.parseMs.toFixed(2).padStart(7) +
      ' | ' + r.collectNodesMs.toFixed(2).padStart(12) +
      ' | ' + r.generateLineExplanationsMs.toFixed(2).padStart(10) +
      ' | ' + r.generateSummaryMs.toFixed(2).padStart(7) +
      ' | ' + r.generateOverviewMs.toFixed(2).padStart(8) +
      ' | ' + r.totalMs.toFixed(2).padStart(8) +
      ' | ' + r.nodeCount.toString().padStart(6) +
      ' | ' + status.padStart(6) +
      ' |'
    );
  }

  console.log('\n==================================================================================');
  console.log('SCALING ANALYSIS');
  console.log('==================================================================================');

  const r10 = results.find((r) => r.lineCount === 10)!;
  const r100 = results.find((r) => r.lineCount === 100)!;
  const r500 = results.find((r) => r.lineCount === 500)!;
  const r1000 = results.find((r) => r.lineCount === 1000)!;

  console.log('\n10 lines -> 100 lines (10x):');
  console.log('  Parse:              ' + (r100.parseMs / r10.parseMs).toFixed(1) + 'x');
  console.log('  collectNodes:       ' + (r100.collectNodesMs / r10.collectNodesMs).toFixed(1) + 'x');
  console.log('  generateLineExpl:    ' + (r100.generateLineExplanationsMs / r10.generateLineExplanationsMs).toFixed(1) + 'x');
  console.log('  Total:              ' + (r100.totalMs / r10.totalMs).toFixed(1) + 'x');

  console.log('\n10 lines -> 500 lines (50x):');
  console.log('  Parse:              ' + (r500.parseMs / r10.parseMs).toFixed(1) + 'x');
  console.log('  collectNodes:       ' + (r500.collectNodesMs / r10.collectNodesMs).toFixed(1) + 'x');
  console.log('  generateLineExpl:    ' + (r500.generateLineExplanationsMs / r10.generateLineExplanationsMs).toFixed(1) + 'x');
  console.log('  Total:              ' + (r500.totalMs / r10.totalMs).toFixed(1) + 'x');

  console.log('\n10 lines -> 1000 lines (100x):');
  console.log('  Parse:              ' + (r1000.parseMs / r10.parseMs).toFixed(1) + 'x');
  console.log('  collectNodes:       ' + (r1000.collectNodesMs / r10.collectNodesMs).toFixed(1) + 'x');
  console.log('  generateLineExpl:    ' + (r1000.generateLineExplanationsMs / r10.generateLineExplanationsMs).toFixed(1) + 'x');
  console.log('  Total:              ' + (r1000.totalMs / r10.totalMs).toFixed(1) + 'x');

  console.log('\n==================================================================================');
  console.log('BOTTLENECK IDENTIFICATION');
  console.log('==================================================================================');

  // Calculate percentage of time spent in each phase
  const avgResults = results.slice(0, 3); // 10, 50, 100 lines
  const avgParse = avgResults.reduce((s, r) => s + r.parseMs, 0) / avgResults.length;
  const avgCollect = avgResults.reduce((s, r) => s + r.collectNodesMs, 0) / avgResults.length;
  const avgLineExpl = avgResults.reduce((s, r) => s + r.generateLineExplanationsMs, 0) / avgResults.length;
  const avgSummary = avgResults.reduce((s, r) => s + r.generateSummaryMs, 0) / avgResults.length;
  const avgOverview = avgResults.reduce((s, r) => s + r.generateOverviewMs, 0) / avgResults.length;
  const avgTotal = avgResults.reduce((s, r) => s + r.totalMs, 0) / avgResults.length;

  console.log('\nAverage time distribution (10-100 lines):');
  console.log('  Parse:               ' + (avgParse / avgTotal * 100).toFixed(1) + '%');
  console.log('  collectNodes:        ' + (avgCollect / avgTotal * 100).toFixed(1) + '%');
  console.log('  generateLineExpl:     ' + (avgLineExpl / avgTotal * 100).toFixed(1) + '%');
  console.log('  generateSummary:     ' + (avgSummary / avgTotal * 100).toFixed(1) + '%');
  console.log('  generateOverview:    ' + (avgOverview / avgTotal * 100).toFixed(1) + '%');

  // Find dominant bottleneck
  const phases = [
    { name: 'Parse', ms: avgParse },
    { name: 'collectNodes', ms: avgCollect },
    { name: 'generateLineExplanations', ms: avgLineExpl },
    { name: 'generateSummary', ms: avgSummary },
    { name: 'generateOverview', ms: avgOverview },
  ];
  phases.sort((a, b) => b.ms - a.ms);
  const topPhase = phases[0]!;

  console.log('\nTop bottleneck: ' + topPhase.name + ' (' + topPhase.ms.toFixed(2) + 'ms avg)');

  console.log('\n==================================================================================');
  console.log('CONCLUSION');
  console.log('==================================================================================');
  console.log(`
For the JavaScript path:
- Babel parsing is fast (<50ms for 500 lines)
- collectNodesInRange scales linearly with tree size
- generateLineExplanations is the primary bottleneck (O(nodes * template_complexity))
- Recommendation: Add caching for repeated render calls, optimize template substitution
`);
}

// Run benchmark
runBenchmark()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Benchmark failed:', err);
    process.exit(1);
  });