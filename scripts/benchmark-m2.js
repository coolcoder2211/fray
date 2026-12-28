#!/usr/bin/env node
/**
 * Fray — Reproducible Apple Silicon 10-Tab Browser Benchmark
 *
 * Measures total physical RSS (MB), idle CPU %, GPU helper CPU %, and active
 * process count across the exact same 10 live websites using isolated temporary
 * profiles (your real browser profiles are never modified).
 *
 * Usage:
 *   node scripts/benchmark-m2.js            # benchmarks Fray, Chrome, Opera GX (whichever are installed)
 *   node scripts/benchmark-m2.js chrome     # benchmark a single browser: fray | chrome | operagx
 */

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const URLS = [
  'https://en.wikipedia.org/wiki/Web_browser',
  'https://github.com/coolcoder2211/fray',
  'https://news.ycombinator.com/',
  'https://developer.mozilla.org/en-US/',
  'https://www.apple.com/',
  'https://example.com/',
  'https://www.npmjs.com/',
  'https://nodejs.org/en',
  'https://www.electronjs.org/',
  'https://fraybrowser.github.io/'
];

const HOME = os.homedir();
const TARGETS = {
  fray: {
    name: 'Fray',
    appCandidates: ['/Applications/Fray.app', path.join(HOME, 'Applications/Fray.app')],
    binRel: 'Contents/MacOS/Fray',
    args: (prof) => [`--user-data-dir=${prof}`, ...URLS]
  },
  chrome: {
    name: 'Google Chrome',
    appCandidates: ['/Applications/Google Chrome.app', path.join(HOME, 'Applications/Google Chrome.app')],
    binRel: 'Contents/MacOS/Google Chrome',
    args: (prof) => [
      `--user-data-dir=${prof}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-default-apps',
      ...URLS
    ]
  },
  operagx: {
    name: 'Opera GX',
    appCandidates: ['/Applications/Opera GX.app', path.join(HOME, 'Applications/Opera GX.app')],
    binRel: 'Contents/MacOS/Opera',
    args: (prof) => [
      `--user-data-dir=${prof}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-default-apps',
      ...URLS
    ]
  }
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findInstalledApp(candidates) {
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function getDiskSizeMB(appPath) {
  const out = execSync(`du -sm "${appPath}"`, { encoding: 'utf8' }).trim();
  return Number(out.split(/\s+/)[0]);
}

function sampleTree(rootPid, profDir) {
  const out = execSync('ps -eo pid=,ppid=,rss=,pcpu=,command=', { encoding: 'utf8' });
  const rows = [];
  const byParent = new Map();

  for (const line of out.split('\n')) {
    const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+([\d.]+)\s+(.*)$/);
    if (!m) continue;
    const row = {
      pid: Number(m[1]),
      ppid: Number(m[2]),
      rssKB: Number(m[3]),
      cpu: Number(m[4]),
      cmd: m[5]
    };
    rows.push(row);
    if (!byParent.has(row.ppid)) byParent.set(row.ppid, []);
    byParent.get(row.ppid).push(row);
  }

  const seen = new Set([rootPid]);
  const queue = [rootPid];
  while (queue.length) {
    const p = queue.shift();
    for (const c of byParent.get(p) || []) {
      if (!seen.has(c.pid)) {
        seen.add(c.pid);
        queue.push(c.pid);
      }
    }
  }
  for (const r of rows) {
    if (r.cmd.includes(profDir)) seen.add(r.pid);
  }

  const matched = rows.filter((r) => seen.has(r.pid));
  const totalRssMB = matched.reduce((s, r) => s + r.rssKB, 0) / 1024;
  const totalCpu = matched.reduce((s, r) => s + r.cpu, 0);
  const gpuRows = matched.filter(
    (r) => r.cmd.includes('--type=gpu-process') || r.cmd.includes('Helper (GPU)')
  );
  const gpuCpu = gpuRows.reduce((s, r) => s + r.cpu, 0);
  const rendererCount = matched.filter((r) => r.cmd.includes('--type=renderer')).length;

  return {
    count: matched.length,
    rendererCount,
    totalRssMB,
    totalCpu,
    gpuCpu,
    pids: matched.map((r) => r.pid)
  };
}

async function runTarget(key) {
  const target = TARGETS[key];
  const appPath = findInstalledApp(target.appCandidates);
  if (!appPath) {
    console.log(`[skip] ${target.name} not found in /Applications or ~/Applications`);
    return null;
  }

  const binPath = path.join(appPath, target.binRel);
  const diskMB = getDiskSizeMB(appPath);
  const profDir = path.join(os.tmpdir(), `fray-bench-${key}-${Date.now()}`);
  fs.mkdirSync(profDir, { recursive: true });

  console.log(`\n=== ${target.name} (${diskMB} MB on disk) ===`);
  const child = spawn(binPath, target.args(profDir), { stdio: 'ignore', detached: false });

  try {
    // Allow all 10 live pages to finish loading and settle
    await sleep(18000);

    const samples = [];
    for (let i = 0; i < 5; i++) {
      const s = sampleTree(child.pid, profDir);
      samples.push(s);
      console.log(
        `  sample ${i + 1}/5: procs=${s.count} (renderers=${s.rendererCount}) ` +
          `rss=${s.totalRssMB.toFixed(1)} MB  cpu=${s.totalCpu.toFixed(1)}%  gpu=${s.gpuCpu.toFixed(1)}%`
      );
      if (i < 4) await sleep(1500);
    }

    const avg = (field) => samples.reduce((sum, s) => sum + s[field], 0) / samples.length;
    return {
      browser: target.name,
      diskMB,
      rssMB: Math.round(avg('totalRssMB')),
      cpuPct: Number(avg('totalCpu').toFixed(1)),
      gpuPct: Number(avg('gpuCpu').toFixed(1)),
      procs: Math.round(avg('count')),
      renderers: Math.round(avg('rendererCount'))
    };
  } finally {
    const tree = sampleTree(child.pid, profDir);
    for (const pid of tree.pids) {
      try { process.kill(pid, 'SIGTERM'); } catch {}
    }
    await sleep(1500);
    const leftovers = sampleTree(child.pid, profDir);
    for (const pid of leftovers.pids) {
      try { process.kill(pid, 'SIGKILL'); } catch {}
    }
    await sleep(500);
    fs.rmSync(profDir, { recursive: true, force: true });
  }
}

(async () => {
  const requested = process.argv.slice(2).map((s) => s.toLowerCase());
  const keys = requested.length ? requested.filter((k) => TARGETS[k]) : Object.keys(TARGETS);

  console.log(`Apple Silicon 10-Tab Benchmark (${os.arch()} · macOS)`);
  console.log(`URLs (${URLS.length}): ${URLS.join(', ')}`);

  const results = [];
  for (const key of keys) {
    const res = await runTarget(key);
    if (res) results.push(res);
  }

  if (results.length) {
    console.log('\n--- SUMMARY ---');
    console.table(results);
  }
})();
