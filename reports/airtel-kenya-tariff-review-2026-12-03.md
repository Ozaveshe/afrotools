# Airtel Kenya tariff correction

The operator page https://www.airtelmoney.ke/tariffs_charges was opened in Chromium and its rendered table preserved at 2026-12-02T22:39:49Z (December 3 in the working timezone). The observation date is not an effective date. The source supplies no effective date, so that field remains null.

The rendered page has two transfer columns with matching fees. It lists KES 13 for 501–1,000 and KES 23 for 1,001–1,500. Both columns show dashes below 101; those entries are not represented as zero. The final open-ended band is capped at the separately stated maximum of KES 250,000 per transaction.

The previous catalog and test incorrectly treated every same-network transfer as free. Current rendered source replaces that assumption. Search extraction still returns an older version with free same-network transfers and a withdrawal column; it must not override the saved current browser evidence.

The current page has no withdrawal column. Existing withdrawal figures are retained only as a historical planning reference checked on 2026-11-13, with their original values and unknown effective date. Action-specific metadata preserves that old check date. English, French and Swahili results label both the fee and total as historical/planning figures and explain that a current agent/operator quote should be checked. The manual quote comparison and its JSON export remain separate user-entered workflows.

The fixture `tests/fixtures/airtel-kenya-tariffs-2026-12-02.json` contains the observed transfer cells and source hash. The raw rendered HTML, text and screenshot are preserved in the producer evidence directory `C:/Users/Oza/.codex/manual-handoffs/afrotools/2026-12-03-airtel-kenya-fees/`.

Verification covers both ends of all transfer bands, dashes, the transaction cap, historical withdrawal bands, unsupported actions, invalid amounts, all three visitor languages, edited-result retirement and actual manual JSON downloads. Other operators' catalog rows and the manual comparison formula are unchanged.

The queued mobile-money guidance source must be preserved. The queued widget tariff replacement also needs the companion action-specific historical label change before historical withdrawal data is shown there. Source/browser-overlay evidence is not deployment proof; the sole publisher owns the cumulative release.
