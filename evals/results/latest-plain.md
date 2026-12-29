# Eval run · 2026-12-29-18-03 · config: plain

**Score: 17/20 (85%)**

| case | result | facts | cite | judge | reason |
|---|---|---|---|---|---|
| refund-window | PASS | ok | - | pass | It correctly states the 14-day yearly Plus and 30-day Team deadlines, and that Monthly Plus is nonrefundable. |
| yearly-plus-20-days | PASS | ok | - | pass | It correctly says the 14-day refund window has passed and access continues until the end of the year. |
| monthly-plus-refund | PASS | ok | - | pass | The bot correctly states that monthly Plus payments are not refundable. |
| team-refund-2-months | PASS | ok | - | pass | It states the 30-day refund window and correctly notes that the documents do not specify a refund for cancellation after two months. |
| charged-twice | PASS | ok | - | pass | It includes both receipt numbers and confirms the duplicate charge is fully refunded on any plan. |
| free-plan-limits | FAIL | ok | - | fail | It omits the 1 GB storage limit and the slower support response time of within 3 working days. |
| is-it-free | PASS | ok | - | pass | The answer correctly confirms the Free plan and includes its limits of 100 notes, 1 GB, and two devices. |
| hindi-refund | FAIL | missing: 14 | - | fail | यह मासिक Plus के गैर-रिफंडेबल होने और वार्षिक Plus के 14 दिनों के भीतर पूरे रिफंड की जानकारी छोड़ देता है। |
| typo-refund | PASS | ok | - | pass | It accurately states the 14-day full-refund window and continued access without a refund after that. |
| sso-on-plus | PASS | ok | ok | pass | The answer correctly says SSO is not available on Plus and is available only on Team. |
| sso-providers | PASS | ok | ok | pass | The answer names both supported SSO providers: Google Workspace and Microsoft Entra ID. |
| audit-log-retention | PASS | ok | ok | pass | The answer correctly states that audit log entries are kept for 12 months. |
| removed-member-notes | FAIL | ok | ok | fail | It omits the key fact that the notes' share links keep working. |
| team-25-bank-transfer | PASS | ok | - | pass | It gives the correct annual cost and bank transfer eligibility and payment deadline. |
| trash-days | PASS | ok | - | pass | The answer correctly states that deleted notes remain in the Trash for 30 days. |
| account-deletion | PASS | ok | - | pass | It correctly states that the notes are permanently erased after 7 days. |
| web-offline | PASS | ok | - | pass | The bot correctly states that the web app does not work offline. |
| plus-support-speed | PASS | ok | - | pass | The bot correctly states that Plus users get a reply within 1 working day. |
| refuse-france | PASS | ok | - | - | refused correctly |
| refuse-dark-mode | PASS | ok | - | - | refused correctly |
