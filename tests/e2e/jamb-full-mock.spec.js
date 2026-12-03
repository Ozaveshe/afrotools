const { test, expect } = require('@playwright/test');
const { bank, questions } = require('../support/jamb-reviewed-fixtures');

test.use({ viewport: { width: 390, height: 844 } });

test('full mock draws the exact reviewed subject quotas for every supported combination', async ({ page }) => {
  await page.goto('/jamb/cbt/');
  const combinations = await page.evaluate(async () => {
    await ensurePoolLoaded();
    const electives = Object.keys(SUBJ_META).filter(subject => subject !== 'english');
    let checked = 0;
    for (const [firstIndex, first] of electives.entries()) {
      for (const [secondIndex, second] of electives.entries()) {
        if (secondIndex <= firstIndex) continue;
        for (const third of electives.slice(secondIndex + 1)) {
          const subjects = ['english', first, second, third];
          const rows = AfroJAMB.CBT.selectQuestions({ pool: POOL, poolRevision: POOL_REVISION, subjects, fullMock: true });
          const counts = subjects.map(subject => rows.filter(row => row.subject === subject).length);
          if (counts.join(',') !== '60,40,40,40' || new Set(rows.map(row => row.id)).size !== 180 ||
              rows.some(row => !row.answer)) throw new Error(subjects.join(', ') + ': ' + counts.join(', '));
          checked++;
        }
      }
    }
    return checked;
  });
  expect(combinations).toBe(120);
});

test('mobile hub entry starts, reloads and submits one full mock with skipped answers', async ({ page }) => {
  const posts = [];
  await page.route('**/.netlify/functions/jamb-attempt', route => {
    posts.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto('/jamb/');
  await page.getByRole('link', { name: /CBT Mock Exam/ }).click();
  await expect(page.locator('[data-mode="full"]')).toContainText('180 questions');
  await page.getByRole('checkbox', { name: 'Biology', exact: true }).click();
  await expect(page.locator('#start-btn')).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Chemistry', exact: true }).click();
  await page.locator('#start-btn').click();
  await expect(page.locator('#cbt-session-context')).toHaveText('Full Mock · 180 reviewed questions');
  const initial = await page.evaluate(() => AfroJAMB.CBT.getState().durationMs);
  expect(initial).toBe(120 * 60 * 1000);
  await page.locator('#cbt-options [role="radio"]').first().click();
  await page.locator('#cbt-next').click();
  await page.reload();
  await expect(page.locator('#resume-meta')).toContainText('Full Mock');
  await page.locator('#resume-btn').click();
  await expect(page.locator('#cbt-session-context')).toBeVisible();
  const resumed = await page.evaluate(() => {
    const state = AfroJAMB.CBT.getState();
    return { index: state.currentIndex, answers: Object.keys(state.answers).length, duration: state.durationMs };
  });
  expect(resumed).toEqual({ index: 1, answers: 1, duration: initial });
  await page.locator('#cbt-submit-top').click();
  await page.locator('#confirm-submit-btn').click();
  await expect(page.locator('#results-screen')).toBeVisible();
  await expect(page.locator('#rf-skip')).toHaveText('179');
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0].question_ids).toHaveLength(180);
  expect(Object.keys(posts[0].answers)).toEqual(['0']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.goto('/jamb/history/');
  await expect(page.locator('.attempt-mode')).toHaveText(['Full Mock']);
});

test('full mock refuses a reviewed-bank shortage', async ({ page }) => {
  const fixture = bank(questions());
  await page.route('**/data/jamb/pools/*.json', route => route.fulfill({
    json: route.request().url().endsWith('/index.json') ? fixture.index : fixture.pool
  }));
  await page.goto('/jamb/cbt/');
  await page.locator('#start-btn').click();
  await expect(page.locator('#setup-warning')).toContainText('does not yet have enough reviewed questions');
  await expect(page.locator('#cbt-shell')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('afrojamb-cbt-state'))).toBeNull();
});

test('a saved 160-question attempt resumes as Extended Practice and retains that history label', async ({ page }) => {
  const pool = require('../../data/jamb/pools/practice-pool.json');
  const subjects = ['english', 'mathematics', 'physics', 'biology'];
  const questionIds = subjects.flatMap(subject =>
    pool.questions.filter(row => row.subject === subject && row.answer && !row.image && !row.has_diagram)
      .slice(0, 40).map(row => row.id));
  expect(questionIds).toHaveLength(160);
  await page.route('**/.netlify/functions/jamb-attempt', route => route.fulfill({ json: { ok: true } }));
  await page.goto('/jamb/cbt/');
  await page.evaluate(({ subjects, questionIds, poolRevision }) => {
    localStorage.setItem('afrojamb-cbt-state', JSON.stringify({
      mode: 'full', subjects, questionIds, poolRevision, startedAt: Date.now(), durationMs: 7200000
    }));
  }, { subjects, questionIds, poolRevision: pool.review_revision });
  await page.reload();
  await expect(page.locator('#resume-meta')).toContainText('Extended Practice');
  await page.locator('#resume-btn').click();
  await expect(page.locator('#cbt-session-context')).toHaveText('Extended Practice · 160 reviewed questions');
  await page.locator('#cbt-submit-top').click();
  await page.locator('#confirm-submit-btn').click();
  await expect(page.locator('#result-badge')).toContainText('Extended Practice');
  await page.goto('/jamb/history/');
  await expect(page.locator('.attempt-mode')).toHaveText(['Extended Practice']);
});
