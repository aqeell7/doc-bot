# Eval run · 2026-12-29-18-03 · config: rerank

**Score: 18/20 (90%)**

| case | result | facts | cite | judge | reason |
|---|---|---|---|---|---|
| refund-window | PASS | ok | - | pass | It correctly states the refund windows and conditions for all three plans, with no contradiction to the reference. |
| yearly-plus-20-days | PASS | ok | - | pass | It correctly states that refunds are unavailable after 14 days and access continues through the year. |
| monthly-plus-refund | PASS | ok | - | pass | The bot correctly states that monthly Plus payments are not refundable. |
| team-refund-2-months | PASS | ok | - | pass | It correctly states the 30-day refund window and that the documents do not specify a refund after two months. |
| charged-twice | PASS | ok | - | pass | It advises contacting support with both receipt numbers and confirms a full refund regardless of plan. |
| free-plan-limits | FAIL | ok | - | fail | The answer omits that Free support replies within 3 working days. |
| is-it-free | PASS | ok | - | pass | The answer correctly confirms that a Free plan is available. |
| hindi-refund | PASS | ok | - | pass | उत्तर में संदर्भ के सभी रिफंड नियम सही बताए गए हैं और कोई विरोधाभास नहीं है। |
| typo-refund | PASS | ok | - | pass | The answer correctly states the 14-day full-refund window and continued access through year-end after that. |
| sso-on-plus | PASS | ok | ok | pass | The bot correctly says SSO is not available on Plus and is available only on Team. |
| sso-providers | PASS | ok | ok | pass | The answer lists both supported SSO providers from the reference. |
| audit-log-retention | PASS | ok | ok | pass | The bot correctly states that audit log entries are kept for 12 months. |
| removed-member-notes | FAIL | ok | ok | fail | It omits the key fact that the notes' share links keep working. |
| team-25-bank-transfer | PASS | ok | - | pass | It gives the correct annual cost and confirms bank transfer availability and the 30-day payment deadline. |
| trash-days | PASS | ok | - | pass | The answer correctly states that deleted notes stay in the Trash for 30 days. |
| account-deletion | PASS | ok | - | pass | It correctly states that notes are permanently erased after 7 days. |
| web-offline | PASS | ok | - | pass | It correctly states that the web app does not work offline. |
| plus-support-speed | PASS | ok | - | pass | It correctly states that Plus users receive a reply within 1 working day. |
| refuse-france | PASS | ok | - | - | refused correctly |
| refuse-dark-mode | PASS | ok | - | - | refused correctly |
