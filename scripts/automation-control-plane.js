#!/usr/bin/env node
'use strict';

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { spawnSync } = require('child_process');
const { buildQueue, readHandoffRecords, reconcileRecords, validateHandoff } = require('./automation-handoff');
const { normalized: normalizedWorktreePath } = require('./automation-worktree-lifecycle');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_AUTOMATIONS_ROOT = 'C:/Users/Oza/.codex/automations';
const DEFAULT_POLICY_PATH = path.join(ROOT, 'data', 'automation', 'control-plane-policy.json');

function parseArgs(argv) {
  const options = {
    automationsRoot: process.env.CODEX_AUTOMATIONS_DIR || DEFAULT_AUTOMATIONS_ROOT,
    policyPath: DEFAULT_POLICY_PATH,
    strict: false,
    release: false,
    handoffIds: [],
    publisherId: 'daily-5pm-publish-deploy-gate',
    json: false,
    write: false,
    deepWorktrees: false,
    skipWorktrees: false,
    skipRemote: false,
    compositionProofPath: null,
    compositionProofSha256: null,
    now: new Date(),
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--strict') options.strict = true;
    else if (value === '--release') options.release = true;
    else if (value === '--handoff-id') options.handoffIds.push(argv[++index]);
    else if (value === '--publisher-id') options.publisherId = argv[++index];
    else if (value === '--json') options.json = true;
    else if (value === '--write') options.write = true;
    else if (value === '--deep-worktrees') options.deepWorktrees = true;
    else if (value === '--no-worktrees') options.skipWorktrees = true;
    else if (value === '--no-remote') options.skipRemote = true;
    else if (value === '--composition-proof') {
      const file = argv[++index];
      if (!file || file.startsWith('--') || options.compositionProofPath) throw new Error('--composition-proof requires one explicit file');
      options.compositionProofPath = path.resolve(file);
    }
    else if (value === '--composition-proof-sha256') {
      const hash = argv[++index];
      if (!/^[a-f0-9]{64}$/.test(hash || '') || options.compositionProofSha256) throw new Error('--composition-proof-sha256 requires one lowercase SHA256');
      options.compositionProofSha256 = hash;
    }
    else if (value === '--automations-root') options.automationsRoot = path.resolve(argv[++index]);
    else if (value === '--policy') options.policyPath = path.resolve(argv[++index]);
    else if (value === '--now') options.now = new Date(argv[++index]);
    else throw new Error('Unknown argument: ' + value);
  }
  if (Number.isNaN(options.now.getTime())) throw new Error('--now must be an ISO date-time');
  if (options.handoffIds.some((id) => typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(id))) throw new Error('--handoff-id requires an exact schema-v1 handoff ID');
  if (new Set(options.handoffIds).size !== options.handoffIds.length) throw new Error('--handoff-id must not contain duplicates');
  if (options.release && !options.handoffIds.length) throw new Error('--release requires at least one --handoff-id');
  if (!options.release && options.handoffIds.length) throw new Error('--handoff-id requires --release');
  if (options.release && options.skipRemote) throw new Error('--release cannot skip remote verification');
  if (!!options.compositionProofPath !== !!options.compositionProofSha256 || (options.compositionProofPath && !options.release)) {
    throw new Error('Composition proof requires --release and both --composition-proof and --composition-proof-sha256');
  }
  if (typeof options.publisherId !== 'string' || !options.publisherId.trim()) throw new Error('--publisher-id is required');
  return options;
}

function runGit(args, cwd = ROOT, encoding = 'utf8') {
  return spawnSync('git', args, {
    cwd,
    encoding,
    shell: false,
    timeout: 30000,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function parseTomlString(raw, key) {
  const escapedKey = key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  const match = raw.match(new RegExp('^' + escapedKey + '\\s*=\\s*"([^"]*)"', 'm'));
  return match ? match[1] : null;
}

function readAutomationDefinitions(automationsRoot) {
  if (!fs.existsSync(automationsRoot)) return { available: false, definitions: [] };
  const definitions = [];
  for (const entry of fs.readdirSync(automationsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const filePath = path.join(automationsRoot, entry.name, 'automation.toml');
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    definitions.push({
      id: parseTomlString(raw, 'id') || entry.name,
      name: parseTomlString(raw, 'name'),
      status: parseTomlString(raw, 'status'),
      kind: parseTomlString(raw, 'kind') || 'cron',
      target_thread_id: parseTomlString(raw, 'target_thread_id'),
      rrule: parseTomlString(raw, 'rrule'),
      model: parseTomlString(raw, 'model'),
      reasoning_effort: parseTomlString(raw, 'reasoning_effort'),
      file: filePath,
    });
  }
  return { available: true, definitions };
}

function parseWorktreePorcelain(raw) {
  const entries = [];
  let current = null;
  for (const line of String(raw || '').split(/\r?\n/)) {
    if (line.startsWith('worktree ')) {
      if (current) entries.push(current);
      current = {
        path: line.slice('worktree '.length),
        head: null,
        branch: null,
        detached: false,
        locked: false,
        prunable: false,
      };
    } else if (!current) {
      continue;
    } else if (line.startsWith('HEAD ')) {
      current.head = line.slice('HEAD '.length);
    } else if (line.startsWith('branch ')) {
      current.branch = line.slice('branch '.length);
    } else if (line === 'detached') {
      current.detached = true;
    } else if (line.startsWith('locked')) {
      current.locked = true;
    } else if (line.startsWith('prunable')) {
      current.prunable = true;
    }
  }
  if (current) entries.push(current);
  return entries;
}

function hoursBetween(older, newer) {
  const olderMs = new Date(older).getTime();
  const newerMs = new Date(newer).getTime();
  if (!Number.isFinite(olderMs) || !Number.isFinite(newerMs)) return null;
  return Math.max(0, (newerMs - olderMs) / 3600000);
}

function automationIdForBranch(branch, automationIds) {
  if (!branch) return null;
  const prefix = 'refs/heads/automation/';
  if (!branch.startsWith(prefix)) return null;
  const short = branch.slice(prefix.length);
  return automationIds
    .slice()
    .sort((left, right) => right.length - left.length)
    .find((id) => short === id || short.startsWith(id + '-')) || null;
}

function retainedWorktreeInventory(entries, policy) {
  // Branch ownership describes retained storage, not a currently executing run.
  const count = entries.filter((item) => item.active_automation && item.exists && !item.prunable).length;
  const threshold = policy.worktrees.warn_retained_automation_worktrees
    ?? policy.worktrees.max_active_automation_worktrees;
  return {
    counts: { retained_automation: count, active_automation: count }, // Legacy output alias.
    issues: count > threshold ? [{
      severity: 'warning',
      code: 'retained_automation_worktree_budget_exceeded',
      detail: count + ' retained automation worktrees exceeds the storage review threshold of ' + threshold
        + '; this is not an executing-run count or cleanup authorization.',
    }] : [],
  };
}

function matchingWorktreeReceipt(entry, receipts) {
  const matches = receipts.filter((item) => item.producer
    && typeof item.producer.worktree_path === 'string' && item.producer.worktree_path.trim()
    && item.commit === entry.head
    && normalizedWorktreePath(item.producer.worktree_path) === normalizedWorktreePath(entry.path));
  return matches.length === 1 ? matches[0] : null;
}

function inspectWorktrees(options, policy, queue, definitions) {
  if (options.skipWorktrees) return { available: false, entries: [], counts: {}, issues: [], cleanup_candidates: [] };
  const list = runGit(['worktree', 'list', '--porcelain']);
  if (list.status !== 0) {
    return {
      available: false,
      entries: [],
      counts: {},
      cleanup_candidates: [],
      issues: [{ severity: 'error', code: 'worktree_list_failed', detail: String(list.stderr || list.error || '').trim() }],
    };
  }

  const automationIds = definitions.map((item) => item.id);
  const activeIds = new Set(policy.active_automations.map((item) => item.id));
  const readyCommits = new Set(queue.ready.map((item) => item.commit));
  const receipts = [...queue.ready, ...queue.informational, ...queue.blocked, ...queue.quarantined];
  const issues = [];
  const cleanupCandidates = [];
  const entries = parseWorktreePorcelain(list.stdout).map((entry) => {
    const exists = fs.existsSync(entry.path);
    const automationId = automationIdForBranch(entry.branch, automationIds);
    const isAutomation = !!automationId || !!(entry.branch && entry.branch.startsWith('refs/heads/automation/'));
    const activeAutomation = automationId ? activeIds.has(automationId) : false;
    let commitDate = null;
    let ageHours = null;
    let dirty = null;
    let mergedIntoMain = null;

    if (entry.head && (options.deepWorktrees || isAutomation)) {
      const show = runGit(['show', '-s', '--format=%cI', entry.head]);
      if (show.status === 0) {
        commitDate = String(show.stdout || '').trim() || null;
        ageHours = commitDate ? hoursBetween(commitDate, options.now) : null;
      }
    }
    if (exists && (options.deepWorktrees || isAutomation)) {
      const status = runGit(['status', '--porcelain'], entry.path);
      if (status.status === 0) dirty = !!String(status.stdout || '').trim();
    }
    if (entry.head && isAutomation) {
      const ancestor = runGit(['merge-base', '--is-ancestor', entry.head, 'origin/main']);
      mergedIntoMain = ancestor.status === 0;
    }

    const result = {
      ...entry,
      exists,
      automation_id: automationId,
      active_automation: activeAutomation,
      commit_date: commitDate,
      age_hours: ageHours,
      dirty,
      merged_into_origin_main: mergedIntoMain,
    };

    if (entry.prunable) {
      issues.push({ severity: 'warning', code: 'prunable_worktree', path: entry.path, detail: 'Git metadata points to a missing worktree path.' });
    }
    if (isAutomation && ageHours !== null && dirty === true && ageHours >= policy.worktrees.dirty_stranded_age_hours && !readyCommits.has(entry.head)) {
      issues.push({
        severity: 'error',
        code: 'stranded_dirty_automation_worktree',
        path: entry.path,
        automation_id: automationId,
        detail: 'Dirty automation worktree is ' + Math.floor(ageHours) + 'h old and has no current ready handoff.',
      });
    }
    if (isAutomation && ageHours !== null && dirty === false && ageHours >= policy.worktrees.clean_cleanup_age_hours) {
      const receipt = matchingWorktreeReceipt(entry, receipts);
      cleanupCandidates.push({
        advisory: true,
        path: entry.path,
        branch: entry.branch,
        head: entry.head,
        automation_id: automationId,
        handoff_id: receipt ? receipt.handoff_id : null,
        reason: mergedIntoMain
          ? 'clean and already contained in origin/main'
          : (receipt && ['consumed', 'no_change', 'quarantined'].includes(receipt.status)
            ? 'clean and exact owning receipt is terminal; guarded lifecycle review still required'
            : 'clean automation worktree older than lifecycle threshold; review exact ownership and remote branch before removal'),
      });
    }
    return result;
  });

  const retainedInventory = retainedWorktreeInventory(entries, policy);
  if (entries.length > policy.worktrees.warn_total) {
    issues.push({
      severity: 'warning',
      code: 'worktree_budget_exceeded',
      detail: entries.length + ' registered worktrees exceeds the warning budget of ' + policy.worktrees.warn_total + '.',
    });
  }
  issues.push(...retainedInventory.issues);

  return {
    available: true,
    entries,
    cleanup_candidates: cleanupCandidates,
    issues,
    counts: {
      total: entries.length,
      existing: entries.filter((item) => item.exists).length,
      prunable: entries.filter((item) => item.prunable).length,
      locked: entries.filter((item) => item.locked).length,
      detached: entries.filter((item) => item.detached).length,
      automation: entries.filter((item) => item.branch && item.branch.startsWith('refs/heads/automation/')).length,
      ...retainedInventory.counts,
      dirty_inspected: entries.filter((item) => item.dirty === true).length,
      cleanup_candidates: cleanupCandidates.length,
    },
  };
}

function loadQueue(automationsRoot) {
  if (!fs.existsSync(automationsRoot)) {
    return {
      available: false,
      ready: [],
      informational: [],
      blocked: [],
      quarantined: [],
      invalid: [],
      conflicts: [],
      duplicate_ids: [],
      dependency_issues: [],
      records: [],
    };
  }
  const records = reconcileRecords(readHandoffRecords(automationsRoot));
  return { available: true, records, ...buildQueue(records) };
}

// Keep source identity stable across publisher revalidation and machine settings.
function sourcePatchArgs(item) {
  return ['-c', 'core.quotePath=true', 'diff', '--binary', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--no-color', '--full-index', '--unified=3', '--diff-algorithm=myers', '--no-indent-heuristic',
    '--src-prefix=a/', '--dst-prefix=b/', item.base_sha, item.commit, '--', ...item.source_files.slice().sort()];
}

function sameStringSet(left, right) {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  return leftSet.size === rightSet.size && Array.from(leftSet).every((item) => rightSet.has(item));
}

function remoteLookupDiagnostic(result) {
  const clean = value => String(value || '')
    .replace(/(https?:\/\/)[^\s/@]+@/gi, '$1[redacted]@')
    .replace(/([?&](?:access_token|token|password|secret|key)=)[^&\s]+/gi, '$1[redacted]')
    .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .slice(0, 2048);
  return { status: Number.isInteger(result.status) ? result.status : null,
    error_code: result.error && typeof result.error.code === 'string' ? clean(result.error.code) : null,
    error_message: result.error && typeof result.error.message === 'string' ? clean(result.error.message) : null,
    signal: result.signal ? clean(result.signal) : null, stderr: clean(result.stderr),
    outcome: result.status !== 0 ? 'command_unavailable'
      : String(result.stdout || '').trim() ? 'ref_present' : 'ref_absent' };
}

// Keep each command comfortably below Windows argv limits. A transport failure
// gets at most two smaller queries. Partial stdout from failed commands is never evidence.
function lookupReadyRefs(items, git) {
  const results = new Map();
  const unavailable = reason => ({ status: null, error: { code: 'INVALID_REMOTE_REF', message: reason } });
  function query(refs, previousFailure) {
    const remote = git(['ls-remote', 'origin', ...refs]);
    if (remote.status !== 0 && refs.length > 1 && !previousFailure) {
      const middle = Math.ceil(refs.length / 2);
      const failure = remoteLookupDiagnostic(remote);
      query(refs.slice(0, middle), failure);
      query(refs.slice(middle), failure);
      return;
    }
    const rows = new Map();
    let result = remote;
    if (remote.status === 0) {
      const output = String(remote.stdout || '');
      for (const line of output ? output.replace(/\r?\n$/, '').split(/\r?\n/) : []) {
        const match = /^([0-9a-f]{40})\t([^\s]+)$/.exec(line);
        if (!match || !refs.includes(match[2]) || rows.has(match[2])) {
          result = unavailable('Unexpected, duplicate or malformed ls-remote response.');
          break;
        }
        rows.set(match[2], line);
      }
    }
    for (const ref of refs) {
      results.set(ref, { ...result, stdout: result.status === 0 ? rows.get(ref) || '' : '', previousFailure });
    }
  }

  const maxBytes = 8192;
  let batch = [], bytes = 0;
  for (const ref of new Set(items.map(item => 'refs/heads/' + item.branch))) {
    const size = Buffer.byteLength(ref) + 1;
    if (size > maxBytes || /[\x00-\x20\x7f*?\[\\]/.test(ref)) {
      results.set(ref, unavailable('Remote lookup requires a bounded literal ref.'));
      continue;
    }
    if (batch.length === 32 || bytes + size > maxBytes) {
      query(batch);
      batch = [];
      bytes = 0;
    }
    batch.push(ref);
    bytes += size;
  }
  if (batch.length) query(batch);
  return results;
}

function verifyReadyHandoffs(queue, options, git = runGit) {
  if (options.skipRemote) return { available: false, checks: [], issues: [] };
  const checks = [];
  const issues = [];
  const remotes = lookupReadyRefs(queue.ready, git);
  for (const item of queue.ready) {
    const remoteRef = 'refs/heads/' + item.branch;
    const remote = remotes.get(remoteRef);
    const remoteSha = remote.status === 0 ? String(remote.stdout || '').trim().split(/\s+/)[0] : null;
    const check = {
      handoff_id: item.handoff_id,
      automation_id: item.automation_id,
      branch: item.branch,
      commit: item.commit,
      remote_ref: remoteRef,
      remote_commit: remoteSha,
      remote_exact: remoteSha === item.commit,
      remote_lookup: remoteLookupDiagnostic(remote),
      base_ancestor: false,
      diff_exact: false,
      actual_changed_files: [],
    };
    if (remote.previousFailure) check.remote_lookup.batch_failure = remote.previousFailure;
    if (!check.remote_exact) {
      issues.push({
        severity: 'error',
        code: remote.status !== 0 ? 'ready_handoff_remote_unavailable' : 'ready_handoff_remote_mismatch',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: remote.status !== 0
          ? 'Remote lookup command unavailable for ' + remoteRef + '; see bounded remote_lookup diagnostics. Expected ' + item.commit + '.'
          : 'Remote ' + remoteRef + ' resolves to ' + (remoteSha || 'nothing') + ', expected ' + item.commit + '.',
      });
      checks.push(check);
      continue;
    }
    let commitObject = git(['cat-file', '-e', item.commit + '^{commit}']);
    if (commitObject.status !== 0) {
      git(['fetch', '--quiet', 'origin', item.branch]);
      commitObject = git(['cat-file', '-e', item.commit + '^{commit}']);
    }
    const baseObject = git(['cat-file', '-e', item.base_sha + '^{commit}']);
    if (commitObject.status !== 0 || baseObject.status !== 0) {
      issues.push({
        severity: 'error',
        code: 'ready_handoff_commit_unavailable',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: 'Base or producer commit is unavailable after fetching the exact remote branch.',
      });
      checks.push(check);
      continue;
    }
    check.base_ancestor = git(['merge-base', '--is-ancestor', item.base_sha, item.commit]).status === 0;
    const diff = git(['diff', '--name-only', item.base_sha, item.commit]);
    check.actual_changed_files = diff.status === 0
      ? String(diff.stdout || '').split(/\r?\n/).map((value) => value.trim()).filter(Boolean).sort()
      : [];
    check.diff_exact = diff.status === 0 && sameStringSet(check.actual_changed_files, item.changed_files);
    if (options.release && options.handoffIds.includes(item.handoff_id)
        && ((item.publisher && item.publisher.revalidation) || options.compositionProofPath)) {
      const sourcePatch = git(sourcePatchArgs(item));
      check.source_patch_sha256 = sourcePatch.status === 0 && sourcePatch.stdout
        ? crypto.createHash('sha256').update(sourcePatch.stdout, 'utf8').digest('hex') : null;
    }
    if (!check.base_ancestor) {
      issues.push({
        severity: 'error',
        code: 'ready_handoff_base_not_ancestor',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: item.base_sha + ' is not an ancestor of ' + item.commit + '.',
      });
    }
    if (!check.diff_exact) {
      issues.push({
        severity: 'error',
        code: 'ready_handoff_diff_mismatch',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: 'Actual base-to-commit files do not exactly match changed_files.',
      });
    }
    checks.push(check);
  }
  return { available: true, checks, issues };
}

function evaluatePolicy(policy, definitionsResult, queue, worktrees, now = new Date()) {
  const issues = [];
  const expected = new Map(policy.active_automations.map((item) => [item.id, item]));
  if (policy.active_automations.length > policy.active_automation_budget) {
    issues.push({
      severity: 'error',
      code: 'policy_budget_exceeded',
      detail: policy.active_automations.length + ' policy lanes exceeds budget ' + policy.active_automation_budget + '.',
    });
  }

  if (!definitionsResult.available) {
    issues.push({ severity: 'warning', code: 'automation_definitions_unavailable', detail: 'Codex automation definitions are unavailable in this environment.' });
  } else {
    const active = definitionsResult.definitions.filter((item) => item.status === 'ACTIVE');
    if (active.length > policy.active_automation_budget) {
      issues.push({
        severity: 'error',
        code: 'active_automation_budget_exceeded',
        detail: active.length + ' active definitions exceeds budget ' + policy.active_automation_budget + '.',
      });
    }
    for (const definition of active) {
      if (!expected.has(definition.id)) {
        issues.push({ severity: 'error', code: 'unexpected_active_automation', automation_id: definition.id, detail: 'Active lane is not allowlisted by policy.' });
      }
    }
    for (const lane of policy.active_automations) {
      const definition = definitionsResult.definitions.find((item) => item.id === lane.id);
      if (!definition || definition.status !== 'ACTIVE') {
        issues.push({ severity: 'error', code: 'expected_automation_inactive', automation_id: lane.id, detail: 'Required lane is missing or paused.' });
        continue;
      }
      const kind = lane.kind || 'cron';
      if ((definition.kind || 'cron') !== kind || (kind === 'heartbeat' && !definition.target_thread_id)) {
        issues.push({ severity: 'error', code: 'automation_kind_mismatch', automation_id: lane.id, detail: 'Runner kind or heartbeat target does not match policy.' });
      }
      const fields = kind === 'heartbeat' ? [['rrule', 'expected_schedule']] : [['rrule', 'expected_schedule'], ['model', 'model'], ['reasoning_effort', 'reasoning_effort']];
      for (const [actualKey, expectedKey] of fields) {
        if (definition[actualKey] !== lane[expectedKey]) {
          issues.push({
            severity: 'error',
            code: 'automation_definition_drift',
            automation_id: lane.id,
            detail: actualKey + ' is ' + JSON.stringify(definition[actualKey]) + ', expected ' + JSON.stringify(lane[expectedKey]) + '.',
          });
        }
      }
    }
  }

  for (const [field, code] of [
    ['invalid', 'invalid_handoff'],
    ['conflicts', 'handoff_conflict'],
    ['duplicate_ids', 'duplicate_handoff_id'],
    ['dependency_issues', 'handoff_dependency_issue'],
  ]) {
    if (queue[field].length) {
      issues.push({ severity: 'error', code, detail: queue[field].length + ' ' + field.replace(/_/g, ' ') + ' found.' });
    }
  }
  for (const item of queue.ready) {
    const ageHours = hoursBetween(item.created_at, now);
    if (ageHours !== null && ageHours > policy.handoffs.max_ready_age_hours) {
      issues.push({
        severity: 'error',
        code: 'stale_ready_handoff',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: 'Ready receipt is ' + Math.floor(ageHours) + 'h old; budget is ' + policy.handoffs.max_ready_age_hours + 'h.',
      });
    }
    if (
      policy.handoffs.require_worktree_ownership
      && Date.parse(item.created_at) >= Date.parse(policy.handoffs.policy_effective_at)
      && (!item.producer || typeof item.producer !== 'object')
    ) {
      issues.push({
        severity: 'error',
        code: 'ready_handoff_missing_worktree_ownership',
        automation_id: item.automation_id,
        handoff_id: item.handoff_id,
        detail: 'Ready receipt was created after the control-plane policy cutoff and lacks producer worktree ownership.',
      });
    }
  }
  if (queue.verification) issues.push(...queue.verification.issues);
  issues.push(...worktrees.issues);
  return issues;
}

// Release intake is an explicit subset. Rebuild conflicts and dependency order
// for that subset; do not merely hide aggregate failures from the full queue.
function selectReleaseQueue(records, handoffIds) {
  const selected = new Set(handoffIds);
  const scoped = records.filter((record) => record.item && (
    selected.has(record.item.handoff_id) || (!record.errors.length && record.item.status === 'consumed')
  )).map((record) => {
    if (!selected.has(record.item.handoff_id) || record.item.status !== 'ready') return record;
    // Historical ingestion permits legacy receipts for diagnosis. Selection for
    // a new release always requires today's schema and ownership contract.
    const errors = [...record.errors, ...validateHandoff(record.item)];
    if (!record.item.producer || typeof record.item.producer !== 'object' || Array.isArray(record.item.producer)) {
      errors.push('selected release candidates require producer ownership metadata regardless of receipt age');
    }
    return { ...record, errors: [...new Set(errors)] };
  }).sort((left, right) => Date.parse(left.item.created_at) - Date.parse(right.item.created_at)
    || left.item.handoff_id.localeCompare(right.item.handoff_id));
  return buildQueue(scoped);
}

function validateRevalidation(item, verification, currentMainSha, now, maxAgeHours) {
  const evidence = item.publisher && item.publisher.revalidation;
  if (!evidence) return ['publisher.revalidation is absent'];
  const issues = [];
  for (const field of ['handoff_id', 'commit', 'base_sha']) {
    if (evidence[field] !== item[field]) issues.push(field + ' does not match the original receipt');
  }
  if (!/^[a-f0-9]{40}$/i.test(currentMainSha || '') || evidence.current_main_sha !== currentMainSha) {
    issues.push('current_main_sha does not match the verified origin/main');
  }
  if (!verification || !/^[a-f0-9]{64}$/i.test(verification.source_patch_sha256 || '')
      || evidence.source_patch_sha256 !== verification.source_patch_sha256) {
    issues.push('source_patch_sha256 does not match the original source diff');
  }
  const reviewedAt = Date.parse(evidence.reviewed_at);
  if (!Number.isFinite(reviewedAt) || reviewedAt > now.getTime()
      || reviewedAt < Date.parse(item.created_at) || (now.getTime() - reviewedAt) / 3600000 > maxAgeHours) {
    issues.push('reviewed_at must be fresh, no earlier than receipt creation, and not in the future');
  }
  const checks = Array.isArray(evidence.checks) ? evidence.checks : [];
  if (checks.some((check) => !check || check.status !== 'pass')) issues.push('every revalidation check must pass');
  for (const name of ['primary_sources', 'source_patch', 'targeted_validation']) {
    const matches = checks.filter((check) => check && check.name === name);
    if (matches.length !== 1 || matches[0].status !== 'pass'
        || typeof matches[0].evidence !== 'string' || !matches[0].evidence.trim()) {
      issues.push('one passing ' + name + ' check with an evidence reference is required');
    }
  }
  return issues;
}

function releaseIssueBlocks(issue, publisherId) {
  if (issue.severity !== 'error') return false;
  // Capacity/maintenance findings do not authorize deleting protected work.
  // Keep the historical storage error code compatible with selected releases.
  if (new Set(['policy_budget_exceeded', 'active_automation_budget_exceeded',
    'active_automation_worktree_budget_exceeded', 'stranded_dirty_automation_worktree']).has(issue.code)) return false;
  if (['expected_automation_inactive', 'automation_kind_mismatch', 'automation_definition_drift'].includes(issue.code)) {
    return issue.automation_id === publisherId;
  }
  // New or unclassified integrity failures must never become silent exemptions.
  return true;
}

// Manual source composition is an explicit, digest-pinned release input. It is
// never a queue allowlist or receipt lifecycle update. Keep every raw conflict.
function validateCompositionProof(queue, options, git = runGit) {
  const raw = queue.conflicts.slice();
  const result = { requested: !!(options.compositionProofPath || options.compositionProofSha256), valid: false, proof_sha256: null,
    errors: [], resolved_conflicts: [], unresolved_conflicts: raw,
    conflicts: raw.map(conflict => ({ ...conflict, status: 'unresolved' })) };
  if (!result.requested) return result;
  const need = (condition, message) => { if (!condition) throw new Error(message); };
  const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
  const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const commit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const keys = (value, expected) => need(object(value) && sameStringSet(Object.keys(value), expected), 'Unexpected composition proof fields');
  const boundedFile = (file, limit) => {
    const info = fs.lstatSync(file);
    need(info.isFile() && !info.isSymbolicLink() && info.size <= limit, 'Composition evidence must be a bounded regular file');
    return fs.readFileSync(file);
  };
  const native = (args, binary = false) => {
    const value = git(args, ROOT, binary ? null : 'utf8');
    need(value && value.status === 0 && !value.error, 'Composition Git object or remote verification failed');
    return binary ? Buffer.from(value.stdout) : String(value.stdout).trim();
  };
  let keyCompositions = false;
  const sourcePath = value => typeof value === 'string' && /^[a-zA-Z0-9._/-]+$/.test(value)
    && !value.startsWith('/') && value.split('/').every(part => part && part !== '.' && part !== '..');
  const conflictKey = conflict => {
    need((conflict.type === 'source_file' && sourcePath(conflict.key)
      || keyCompositions && conflict.type === 'conflict_key' && typeof conflict.key === 'string'
        && /^[a-zA-Z0-9._:/-]{1,256}$/.test(conflict.key))
      && Array.isArray(conflict.handoffs) && conflict.handoffs.length === 2
      && new Set(conflict.handoffs).size === 2, 'Invalid exact source conflict identity');
    return JSON.stringify([conflict.type, conflict.key, conflict.handoffs.slice().sort()]);
  };
  try {
    need(options.release && !options.skipRemote && digest(options.compositionProofSha256), 'Composition proof requires verified release mode and its explicit digest');
    const bytes = boundedFile(options.compositionProofPath, 1024 * 1024);
    result.proof_sha256 = sha(bytes);
    need(result.proof_sha256 === options.compositionProofSha256, 'Composition proof digest mismatch');
    const proof = JSON.parse(bytes.toString('utf8'));
    keys(proof, ['schema_version', 'kind', 'reviewed_at', 'current_main_sha', 'release_commit', 'release_tree', 'selected', 'conflicts']);
    keyCompositions = proof.schema_version === 2 && proof.kind === 'release_composition';
    need(keyCompositions || proof.schema_version === 1 && proof.kind === 'source_composition', 'Unsupported composition proof kind/version');
    const reviewed = Date.parse(proof.reviewed_at);
    const ageLimit = options.compositionMaxAgeHours;
    need(Number.isFinite(reviewed) && Number.isFinite(ageLimit) && ageLimit > 0
      && reviewed <= options.now.getTime() && options.now.getTime() - reviewed <= ageLimit * 3600000, 'Composition review must be fresh and not in the future');
    need(commit(proof.current_main_sha) && commit(proof.release_commit) && commit(proof.release_tree)
      && proof.current_main_sha === options.currentMainSha, 'Composition current-main or release identity mismatch');
    need(native(['rev-parse', 'origin/main']) === proof.current_main_sha, 'Composition tracking origin/main changed');
    const remote = native(['ls-remote', 'origin', 'refs/heads/main']).split(/\r?\n/);
    need(remote.length === 1 && remote[0] === proof.current_main_sha + '\trefs/heads/main', 'Composition current remote main changed');
    need(native(['rev-parse', 'HEAD']) === proof.release_commit
      && native(['rev-parse', proof.release_commit + '^{tree}']) === proof.release_tree, 'Composition target HEAD/tree mismatch');
    native(['merge-base', '--is-ancestor', proof.current_main_sha, proof.release_commit]);
    need(queue.verification && queue.verification.available, 'Composition requires native remote verification');
    need(Array.isArray(proof.selected) && proof.selected.length > 0 && proof.selected.length <= 1000
      && sameStringSet(proof.selected.map(item => item.handoff_id), options.handoffIds)
      && proof.selected.length === options.handoffIds.length
      && new Set(proof.selected.map(item => item.handoff_id)).size === proof.selected.length
      && sameStringSet(queue.ready.map(item => item.handoff_id), options.handoffIds), 'Composition selection must exactly match the native selected queue');
    for (const selected of proof.selected) {
      keys(selected, ['handoff_id', 'commit', 'base_sha', 'source_patch_sha256']);
      const item = queue.ready.find(candidate => candidate.handoff_id === selected.handoff_id);
      const checks = queue.verification.checks.filter(check => check.handoff_id === selected.handoff_id);
      need(item && selected.commit === item.commit && selected.base_sha === item.base_sha && digest(selected.source_patch_sha256), 'Composition selected receipt identity mismatch');
      need(checks.length === 1 && checks[0].commit === item.commit && checks[0].remote_exact
        && checks[0].remote_commit === item.commit && checks[0].base_ancestor && checks[0].diff_exact
        && checks[0].source_patch_sha256 === selected.source_patch_sha256, 'Composition native source/remote/ancestry/allowlist verification failed');
    }
    const actual = keyCompositions ? raw : raw.filter(conflict => conflict.type === 'source_file');
    const actualKeys = actual.map(conflictKey);
    need(actual.length > 0 && new Set(actualKeys).size === actualKeys.length
      && Array.isArray(proof.conflicts) && proof.conflicts.length <= 10000
      && proof.conflicts.length === actual.length, 'Composition must cover exactly the actual conflicts for its schema');
    const proofKeys = proof.conflicts.map(conflictKey);
    need(new Set(proofKeys).size === proofKeys.length && sameStringSet(proofKeys, actualKeys), 'Missing, new, duplicate or unrelated composition conflict');
    const evidence = new Map();
    let totalEvidenceBytes = 0;
    const finalBlobs = new Map();
    const verifyEvidence = references => {
      need(Array.isArray(references) && references.length > 0 && references.length <= 16,
        'Composition requires bounded digest-pinned manual evidence');
      const seenEvidence = new Set();
      for (const reference of references) {
        keys(reference, ['path', 'sha256']);
        need(typeof reference.path === 'string' && path.isAbsolute(reference.path)
          && digest(reference.sha256) && !seenEvidence.has(reference.path), 'Composition manual evidence reference invalid or duplicated');
        seenEvidence.add(reference.path);
        if (!evidence.has(reference.path)) {
          const data = boundedFile(reference.path, 8 * 1024 * 1024);
          totalEvidenceBytes += data.length;
          need(totalEvidenceBytes <= 8 * 1024 * 1024, 'Composition manual evidence budget exceeded');
          evidence.set(reference.path, sha(data));
        }
        need(evidence.get(reference.path) === reference.sha256, 'Composition manual evidence digest mismatch');
      }
    };
    const verifyBlob = (file, expected) => {
      need(sourcePath(file) && digest(expected), 'Composition final source binding is invalid');
      if (!finalBlobs.has(file)) {
        const row = native(['--literal-pathspecs', 'ls-tree', '-z', proof.release_tree, '--', file], true).toString();
        const match = row.match(/^(100644|100755) blob ([a-f0-9]{40})\t([^\0]+)\0$/);
        need(match && match[3] === file, 'Composition source must be an exact regular Git blob');
        finalBlobs.set(file, sha(native(['cat-file', 'blob', match[2]], true)));
      }
      need(finalBlobs.get(file) === expected, 'Composition final Git blob digest mismatch');
    };
    for (const entry of proof.conflicts) {
      if (entry.type === 'source_file') {
        keys(entry, ['type', 'key', 'handoffs', 'final_blob_sha256', 'evidence']);
        need(entry.handoffs.every(id => options.handoffIds.includes(id)
          && queue.ready.find(item => item.handoff_id === id).source_files.includes(entry.key)), 'Composition pair does not own the exact source path');
        verifyBlob(entry.key, entry.final_blob_sha256);
        verifyEvidence(entry.evidence);
        continue;
      }
      keys(entry, ['type', 'key', 'handoffs', 'source_bindings', 'contributions', 'evidence']);
      need(keyCompositions && entry.type === 'conflict_key', 'Unsupported composition conflict type');
      const pair = entry.handoffs.map(id => queue.ready.find(item => item.handoff_id === id));
      need(pair.every(item => item && item.conflict_keys.includes(entry.key)), 'Both exact receipts must declare the composed conflict key');
      const union = [...new Set(pair.flatMap(item => item.source_files))];
      need(union.length > 0 && Array.isArray(entry.source_bindings) && entry.source_bindings.length <= 10000
        && entry.source_bindings.length === union.length
        && new Set(entry.source_bindings.map(binding => binding.file)).size === union.length
        && sameStringSet(entry.source_bindings.map(binding => binding.file), union), 'Key composition must bind the exact union of both source allowlists');
      for (const binding of entry.source_bindings) {
        keys(binding, ['file', 'owners', 'final_blob_sha256']);
        const owners = pair.filter(item => item.source_files.includes(binding.file)).map(item => item.handoff_id);
        need(Array.isArray(binding.owners) && binding.owners.length === owners.length
          && new Set(binding.owners).size === owners.length && sameStringSet(binding.owners, owners), 'Key composition source owner set mismatch');
        verifyBlob(binding.file, binding.final_blob_sha256);
      }
      need(Array.isArray(entry.contributions) && entry.contributions.length === 2
        && new Set(entry.contributions.map(item => item.handoff_id)).size === 2
        && sameStringSet(entry.contributions.map(item => item.handoff_id), entry.handoffs), 'Both exact receipt contributions are required');
      for (const contribution of entry.contributions) {
        keys(contribution, ['handoff_id', 'commit', 'base_sha', 'source_patch_sha256', 'source_files', 'evidence']);
        const item = pair.find(candidate => candidate.handoff_id === contribution.handoff_id);
        const selected = proof.selected.find(candidate => candidate.handoff_id === item.handoff_id);
        need(contribution.commit === item.commit && contribution.base_sha === item.base_sha
          && contribution.source_patch_sha256 === selected.source_patch_sha256
          && Array.isArray(contribution.source_files) && contribution.source_files.length === item.source_files.length
          && new Set(contribution.source_files).size === item.source_files.length
          && sameStringSet(contribution.source_files, item.source_files), 'Key composition receipt contribution identity or original patch mismatch');
        verifyEvidence(contribution.evidence);
      }
      verifyEvidence(entry.evidence);
    }
    result.valid = true;
    result.resolved_conflicts = actual;
    result.unresolved_conflicts = keyCompositions ? [] : raw.filter(conflict => conflict.type !== 'source_file');
    result.conflicts = raw.map(conflict => ({ ...conflict, status: keyCompositions || conflict.type === 'source_file' ? 'resolved' : 'unresolved' }));
    result.release_commit = proof.release_commit;
    result.release_tree = proof.release_tree;
  } catch (error) {
    result.errors.push(error.message);
  }
  return result;
}

function evaluateRelease(policy, definitionsResult, queue, worktrees, options, git = runGit) {
  const selectedIds = new Set(options.handoffIds);
  const scopedQueue = selectReleaseQueue(queue.records || [], options.handoffIds);
  scopedQueue.verification = {
    available: !!(queue.verification && queue.verification.available),
    checks: (queue.verification ? queue.verification.checks : []).filter((check) => selectedIds.has(check.handoff_id)),
    issues: (queue.verification ? queue.verification.issues : []).filter((issue) => !issue.handoff_id || selectedIds.has(issue.handoff_id)),
  };
  const composition = validateCompositionProof(scopedQueue, {
    ...options, compositionMaxAgeHours: policy.handoffs.max_ready_age_hours,
  }, git);
  const issues = evaluatePolicy(policy, definitionsResult, {
    ...scopedQueue, conflicts: composition.unresolved_conflicts,
  }, worktrees, options.now);
  const add = (code, detail, handoffId) => issues.push({ severity: 'error', code, detail, ...(handoffId ? { handoff_id: handoffId } : {}) });
  if (composition.requested && !composition.valid) add('release_composition_proof_invalid', composition.errors.join('; '));
  const publisher = policy.active_automations.find((lane) => lane.id === options.publisherId && lane.role === 'publisher');
  if (!publisher || !definitionsResult.available) add('release_publisher_unverified', 'The release publisher must be policy-owned and its saved definition must be available.');
  if (!options.handoffIds.length || selectedIds.size !== options.handoffIds.length) add('release_selection_invalid', 'Select one or more unique exact handoff IDs.');
  if (!/^[a-f0-9]{40}$/i.test(options.currentMainSha || '')) add('release_main_unavailable', 'A full current origin/main SHA is required.');
  if (!queue.available) add('release_queue_unavailable', 'The authoritative receipt queue is unavailable.');
  if (!scopedQueue.verification.available) add('release_remote_verification_unavailable', 'Release mode requires current remote verification.');
  const revalidated = [];
  for (const id of options.handoffIds) {
    const item = scopedQueue.ready.find((candidate) => candidate.handoff_id === id);
    if (!item) {
      add('release_candidate_unavailable', 'Selected receipt is missing, invalid, or not ready: ' + id, id);
      continue;
    }
    const sourceOwner = policy.active_automations.find((lane) => lane.id === item.automation_id);
    if (sourceOwner && sourceOwner.release_source_allowed === false) {
      add('release_candidate_source_forbidden', 'This account-wide monitor has no source integration authority for the release repository.', id);
    }
    if (!Number.isFinite(Date.parse(item.created_at)) || Date.parse(item.created_at) > options.now.getTime()) {
      add('release_candidate_timestamp_invalid', 'Selected receipt creation time is invalid or in the future.', id);
    }
    const checks = scopedQueue.verification.checks.filter((check) => check.handoff_id === id);
    const verification = checks[0];
    if (checks.length !== 1 || !verification.remote_exact || !verification.base_ancestor || !verification.diff_exact) {
      add('release_candidate_verification_failed', 'Selected receipt lacks exactly one passing remote, ancestry, and file-allowlist check.', id);
    }
    if (item.publisher && item.publisher.revalidation) {
      const failures = validateRevalidation(item, verification, options.currentMainSha, options.now, policy.handoffs.max_ready_age_hours);
      if (failures.length) add('release_revalidation_invalid', failures.join('; '), id);
      else revalidated.push(id);
    }
  }
  const effectiveIssues = issues.filter((issue) => !(issue.code === 'stale_ready_handoff' && revalidated.includes(issue.handoff_id)));
  const blockers = effectiveIssues.filter((issue) => releaseIssueBlocks(issue, options.publisherId));
  return {
    publisher_id: options.publisherId,
    selected_handoff_ids: options.handoffIds.slice(),
    ordered_handoff_ids: scopedQueue.ready.map((item) => item.handoff_id),
    isolated_ready_handoff_ids: queue.ready.filter((item) => !selectedIds.has(item.handoff_id)).map((item) => item.handoff_id),
    revalidated_handoff_ids: revalidated,
    current_main_sha: options.currentMainSha || null,
    ready: blockers.length === 0,
    blockers,
    maintenance_issues: effectiveIssues.filter((issue) => !releaseIssueBlocks(issue, options.publisherId)),
    queue: { invalid: scopedQueue.invalid, conflicts: scopedQueue.conflicts, duplicate_ids: scopedQueue.duplicate_ids,
      dependency_issues: scopedQueue.dependency_issues, composition_proof: composition },
  };
}

function toMarkdown(report) {
  const lines = [
    '# Automation Control Plane',
    '',
    'Generated: ' + report.generated_at,
    '',
    '## Summary',
    '',
    '- Active definitions: ' + (report.automations.available ? report.automations.active_count : 'unavailable') + ' / budget ' + report.policy.active_automation_budget,
    '- Queue: ready=' + report.queue.counts.ready + ', invalid=' + report.queue.counts.invalid + ', conflicts=' + report.queue.counts.conflicts + ', dependency issues=' + report.queue.counts.dependency_issues,
    '- Worktrees: total=' + (report.worktrees.counts.total ?? 'unavailable') + ', retained automation=' + (report.worktrees.counts.retained_automation ?? 'unavailable') + ', advisory cleanup candidates=' + (report.worktrees.counts.cleanup_candidates ?? 'unavailable'),
    '- Issues: errors=' + report.counts.errors + ', warnings=' + report.counts.warnings,
    '',
    '## Issues',
    '',
  ];
  if (!report.issues.length) lines.push('- None.');
  else report.issues.forEach((item) => lines.push('- [' + item.severity.toUpperCase() + '] ' + item.code + ': ' + item.detail));
  if (report.release) {
    lines.push('', '## Selected Release', '', '- Ready: ' + report.release.ready,
      '- Order: ' + report.release.ordered_handoff_ids.join(', '), '- Blockers: ' + report.release.blockers.length);
    report.release.blockers.forEach((item) => lines.push('- ' + item.code + ': ' + item.detail));
  }
  lines.push('', '## Cleanup Candidates', '');
  if (!report.worktrees.cleanup_candidates.length) lines.push('- None.');
  else report.worktrees.cleanup_candidates.forEach((item) => lines.push('- ' + item.path + ': ' + item.reason + '.'));
  lines.push('');
  return lines.join('\n');
}

function buildReport(options) {
  const policy = JSON.parse(fs.readFileSync(options.policyPath, 'utf8'));
  const definitionsResult = readAutomationDefinitions(options.automationsRoot);
  const queue = loadQueue(options.automationsRoot);
  queue.verification = verifyReadyHandoffs(queue, options);
  const worktrees = inspectWorktrees(options, policy, queue, definitionsResult.definitions);
  const issues = evaluatePolicy(policy, definitionsResult, queue, worktrees, options.now);
  let release = null;
  if (options.release) {
    const main = runGit(['rev-parse', 'origin/main']);
    release = evaluateRelease(policy, definitionsResult, queue, worktrees, {
      ...options, currentMainSha: main.status === 0 ? String(main.stdout).trim() : null,
    });
  }
  const activeDefinitions = definitionsResult.definitions.filter((item) => item.status === 'ACTIVE');
  return {
    schema_version: 1,
    generated_at: options.now.toISOString(),
    policy: {
      path: path.relative(ROOT, options.policyPath).replace(/\\/g, '/'),
      active_automation_budget: policy.active_automation_budget,
      expected_active_ids: policy.active_automations.map((item) => item.id),
    },
    automations: {
      available: definitionsResult.available,
      active_count: activeDefinitions.length,
      active_ids: activeDefinitions.map((item) => item.id).sort(),
    },
    queue: {
      available: queue.available,
      counts: {
        ready: queue.ready.length,
        informational: queue.informational.length,
        blocked: queue.blocked.length,
        quarantined: queue.quarantined.length,
        invalid: queue.invalid.length,
        conflicts: queue.conflicts.length,
        duplicate_ids: queue.duplicate_ids.length,
        dependency_issues: queue.dependency_issues.length,
      },
      ready: queue.ready.map((item) => ({
        handoff_id: item.handoff_id,
        automation_id: item.automation_id,
        created_at: item.created_at,
        commit: item.commit,
      })),
      remote_verification: queue.verification,
    },
    worktrees,
    issues,
    ...(release ? { release } : {}),
    counts: {
      errors: issues.filter((item) => item.severity === 'error').length,
      warnings: issues.filter((item) => item.severity === 'warning').length,
    },
  };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const report = buildReport(options);
  if (options.write) {
    const reportDir = path.join(ROOT, 'reports');
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(path.join(reportDir, 'automation-control-plane-latest.json'), JSON.stringify(report, null, 2) + '\n');
    fs.writeFileSync(path.join(reportDir, 'automation-control-plane-latest.md'), toMarkdown(report) + '\n');
  }
  if (options.json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  else {
    console.log('AfroTools automation control plane');
    console.log('- Active definitions: ' + (report.automations.available ? report.automations.active_count : 'unavailable') + ' / ' + report.policy.active_automation_budget);
    console.log('- Queue: ready=' + report.queue.counts.ready + ' invalid=' + report.queue.counts.invalid + ' conflicts=' + report.queue.counts.conflicts + ' dependency_issues=' + report.queue.counts.dependency_issues);
    console.log('- Worktrees: total=' + (report.worktrees.counts.total ?? 'unavailable') + ' retained_automation=' + (report.worktrees.counts.retained_automation ?? 'unavailable') + ' advisory_cleanup_candidates=' + (report.worktrees.counts.cleanup_candidates ?? 'unavailable'));
    console.log('- Issues: errors=' + report.counts.errors + ' warnings=' + report.counts.warnings);
    report.issues.slice(0, 12).forEach((item) => console.log('  - [' + item.severity.toUpperCase() + '] ' + item.code + ': ' + item.detail));
    if (report.release) {
      console.log('- Selected release: ' + (report.release.ready ? 'ready' : 'blocked') + '; blockers=' + report.release.blockers.length);
      report.release.blockers.forEach((item) => console.log('  - [RELEASE BLOCKER] ' + item.code + ': ' + item.detail));
    }
  }
  if (options.release ? !report.release.ready : options.strict && report.counts.errors) process.exitCode = 1;
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    process.exitCode = 1;
  }
}

module.exports = {
  parseArgs,
  parseTomlString,
  parseWorktreePorcelain,
  hoursBetween,
  automationIdForBranch,
  retainedWorktreeInventory,
  matchingWorktreeReceipt,
  sameStringSet,
  verifyReadyHandoffs,
  evaluatePolicy,
  sourcePatchArgs,
  selectReleaseQueue,
  validateRevalidation,
  releaseIssueBlocks,
  validateCompositionProof,
  evaluateRelease,
  buildReport,
};
