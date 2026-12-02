# Mobile-money guidance and Tanzania source check

Checked 2 December 2026 UTC (3 December local workspace date). No fee bands or calculation formulas changed.

## Kenya visitor outcome

The public English page displayed `AMOUNT_OUTSIDE_VERIFIED_BANDS` for Airtel Kenya, send to another network, KES100. The recorded cross-network bands begin at KES101. Missing coverage is not a zero fee. The source repair provides a localized explanation, selected action/amount, recorded range, operator source and a button that opens and focuses the existing manual comparison. It never changes the selected network or fabricates a fee.

## Tanzania source qualification

The rendered operator listing at https://www.airtelmoney.tz/tarrifs_tz still links “Airtel Money tariffs” to https://cdn-webportal.airtelstream.net/website/airtel-money/tanzania/assets/pdf/Airtel-Money-Tarrif-English-2026.pdf . The downloaded PDF is49851bytes, SHA256 `637d709c1bd921ee5e7aaba707f7e9c56b4626b0a31c4ef818f0d65b178b3bdc`, exactly matching the preserved September review.

The one-page PDF's rendered bottom-left footer visibly reads **January - March, 2026**. That footer is absent from extracted text; extraction alone would incorrectly suggest no period. The existing January–March2026 attribution is retained, as are the unknown effective date and unconfirmed-current-validity caveat. A current link does not establish a current transaction quote. No new source-verification date is substituted into the catalog.

Rendered withdrawal example: TZS3000 uses transaction fee576 plus government levy14, total590. Existing reference arithmetic is retained. Manual comparison remains available for operator quotes the visitor checks separately.

## Ownership and release boundary

The only matching native maintained-source receipt found was consumed `daily-5pm-publish-deploy-gate-20261113-planning-pos-airtel` (91204d67f81c8999b56c3dfae7580c3ca59aa79d). No pending owner was found.

Publisher regenerates only runtime copy with `node scripts/build-mobile-money-fee-finder.js --sync-runtime-config --write`, refreshes asset hashes and verifies deployed EN/FR/SW results and comparison exports. Source/browser evidence is separate from production acceptance.
