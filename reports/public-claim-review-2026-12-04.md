# Qualified public claim review — 4 December 2026

This review covers only `performance.measured-support`, `account.optional-sync` and `vault.explicit-cloud-upload`. The existing meanings, permitted wording, all five translations, prohibited absolutes, selectors, data-flow contracts and service implementation are unchanged. The seven-day cadence is retained: next review 11 December. This is a bounded source/evidence review, not a certification of live cloud availability, bucket privacy/RLS, uploads, deletion, retention, universal performance, offline access or 2G support.

The previously reviewed registry expired on 3 December UTC. Hosted CI47230791156 failed after UTC midnight; the registry is byte-identical on the fetched fc0d baseline and initial 39b trade candidate. The trade changes did not cause the expiry. The strict checker and review threshold remain unchanged.

## Current named-route measurement

Fresh signed-out Edge contexts measured the currently published fc0d production baseline at 390×844, 900/350 kbit/s download/upload, 220 ms latency and 4× CPU slowdown, with service workers blocked. One sample per route measured DOMContentLoaded and a visible heading only. All six returned HTTP200 and zero observed page errors.

| Route | DOMContentLoaded ms |
| --- | ---: |
| `/` | 4582 |
| `/search/` | 1667 |
| `/salary-tax/` | 1799 |
| `/nigeria/ng-salary-tax` | 2543 |
| `/tools/mobile-money-fees/` | 2735 |
| `/telecom/airtime-value/` | 2523 |

These measurements cover six named routes and one browser profile. They do not measure LCP, CLS, interaction readiness, offline behavior, carrier performance or every device, and do not turn earlier LCP/CLS warnings into passes. The newly assembled artifact still requires its own CI and browser qualification.

## Conditional account sync and explicit uploads

The actual workspace client, workspace API, browser-session authentication helper, vault client and migration match the bytes in the previous qualified review commit b1be7d1cb6a870746304fd358c78e3bbcd46b9f5. Five current actual-source synthetic harness cases establish only refusal/failure behavior: signed-out and missing-client vault uploads make zero network requests; signed-out workspace reads and permission withdrawal during asynchronous token lookup make zero requests; a simulated unavailable workspace service makes one stubbed request and surfaces its failure. The current 16-test CV cloud-consent suite also passes, including permission withdrawal, service failures and fixed-metadata diagnostics. These tests make no real cloud uploads, account transactions or customer-data reads. Local downloads remain separate.

The configured AfroTools Supabase MCP first returned the correct project URL, https://zpclagtgczsygrgztlts.supabase.co. A subsequent read-only aggregate schema/bucket metadata query returned “Database is possibly not accessible at the moment”. It supplies no current schema, RLS, bucket privacy or availability evidence. Historical live observations remain historical; no new live-read marker is added. Real authenticated uploads/sync, bucket privacy/RLS, quotas, signed downloads, deletion and retention remain unverified. No cloud-service or security-boundary implementation changes are included.

The existing wording remains conditional on sign-in, explicit choice and actual service success/availability. This review supports those conditions and refusal paths only. The separate historical deletion-error finding remains outside this change; no deletion guarantee is made.

## Evidence

Publisher run `daily-5pm-publish-deploy-gate/runs/20261204-trade-01a23cbe`. All figures use synthetic or aggregate evidence. Exact source hashes and harness results are retained in that run directory:

- `claims-six-route-dom.json`: SHA256 `7935bd55187c537a9426de0615b7450747020cb3a67242530b986fe16f7d35d6`.
- `claims-source-identity.json`: SHA256 `af1b6ded08293684b5752a5727163e958ab78193f705ba89ec75edb73283bb8e`.
- `claim-cloud-refusal-fixtures-20261204.json`: SHA256 `8ab3d0f1119c445c384997e8efdfc1e8eb40ef48a08690dd6b13748fa3c2fc4c`.
- `claim-cv-consent.log`: SHA256 `dfbe321d6c9a1204943de830c2a6b9ca834c30599a9609302f8f897a03a20f38`.
- `claims-supabase-read.json`: SHA256 `5d0e1ae651ac4a683f621988643ed9540b2cdc9e0f6f9a203e5744b10e7ac995`.
- `claims-baseline-failure.json`: SHA256 `430795f5bd972a3a0dbb7e94d62eceaf787e49c572993607515e702391704245`.

Only these three review records and this report change. Every other claim and all five approved translations remain unchanged. Full source/artifact, native selected release, exact hosted CI and production proof remain mandatory.
