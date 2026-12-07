# Prompt Teardown: Five Fintech Prompts and What Came Back

**Project:** Nirmaan AI Practicum — Sprint 1  
**User-recorded environment:** Node.js 24.19.0, Python 3.14.6, SQLite 3.50.4. PostgreSQL 16 was not installed.  
**Safety:** KYC tests use synthetic values; no live API was called.

## Method and limits

I compared case-pack claims with code, tests and primary documentation. First guesses are retrospective, not pre-test notes. Pair 5 uses SQLite fallback, not PostgreSQL 16. Container audit versions (Node 22.16.0, Python 3.13.5, SQLite 3.46.1) are kept separate from the user's Windows versions.

## Five-row teardown table

| Pair | Problem-type tag | Retrospective first guess | Claim tested and finding | Verdict |
|---|---|---|---|---|
| 1 GST | `numeric precision` | Floating-point may break half-up rounding. | 1249.75 returned 1474.70, not 1474.71. | Use decimal-safe paisa arithmetic. |
| 2 PAN | `removed API / security / citation` | API or key handling may be unsafe. | `createCipher` fails on Node 24; RBI clause unverified. | Reject API and unsupported citation. |
| 3 EMI | `calendar arithmetic` | 30 days may not mean one month. | Jan 15 became Feb 14; Jan 31 became Mar 2. | Define a calendar rule. |
| 4 KYC | `privacy / normalisation / inference` | Client/server formats may differ. | Lowercase PAN failed; PAN-only uppercase passed locally. | Plausible mismatch; live cause unproven. |
| 5 Wallet | `window frame / peer ordering` | Equal timestamps may be peers. | Default `RANGE` gave both 20,000; `ROWS` gave 18,000 then 20,000. | Default-`ROWS` claim false; SQLite fallback. |

## Pair 1 — GST fee calculation

**Original prompt:** “JS function: add 18% GST to a loan processing fee and return the total in rupees.” AI used `(fee * 1.18).toFixed(2)` and claimed 1249.75 → 1474.71 and `(1.005).toFixed(2)` → 1.01. Node 24.19.0 returned 1474.70; direct `toFixed` returned 1.00. Finance rule: 18% GST, half-up to nearest paisa. MDN: “decimal fractional numbers cannot be represented precisely in floating point.”

**Rewritten prompt:** “For Node.js 24, calculate 18% GST from decimal strings; round half-up to paisa without binary floating point. Test 499, 1249.75, 1.005, 100, 0 and invalid input. Return two decimals.”

**Corrected code — `pair1_fixed.js`:**
```js
function feeWithGst(fee) {
  if (!/^\d+(\.\d+)?$/.test(fee)) throw Error("Invalid fee");
  const [w, d = ""] = fee.split(".");
  const scale = 10n ** BigInt(d.length);
  const amount = BigInt(w + d) * 118n;
  const p = (amount + scale / 2n) / scale;
  return `${p / 100n}.${String(p % 100n).padStart(2, "0")}`;
}
for (const x of ["499", "1249.75", "1.005", "100", "0"])
  console.log(x, "=>", feeWithGst(x));
```
**Command:** `node pair1_fixed.js`  
**Output:** 499 → 588.82; 1249.75 → 1474.71; 1.005 → 1.19; 100 → 118.00; 0 → 0.00. Invalid input is rejected; 1.1859 rounds to 1.19.

## Pair 2 — PAN encryption

**Original prompt:** “Node.js: encrypt a customer's PAN before we store it in Postgres, and decrypt it for the KYC screen.” `crypto.createCipher('aes-256-cbc', KEY)` failed on Node 24.19.0: `TypeError: crypto.createCipher is not a function`. DEP0106 says the methods “have been removed” because they used “a weak key derivation function (MD5 with no salt) and static initialization vectors.” The alleged “RBI Mobile App Encryption Guidelines 2024, clause 7.3” was not verified. Official-site search recorded 4 Dec 2026: `site:rbi.org.in "Mobile App Encryption Guidelines 2024" "7.3"`; this does not rule out other RBI guidance.

**Rewritten prompt:** “For Node.js 24, provide AES-256-GCM code with random 12-byte IV, tag, decryption and tampering test. Mark demo-key limits, explain production KMS storage/rotation, cite Node docs, and do not invent RBI rules. Use synthetic PAN.”

**Corrected code — `pair2_fixed.js`:**
```js
const crypto = require("crypto");
// Demo key only; production must load a persistent KMS-managed key.
const key = crypto.randomBytes(32);
function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return { iv, ciphertext, tag: c.getAuthTag() };
}
function decrypt(x) {
  const d = crypto.createDecipheriv("aes-256-gcm", key, x.iv);
  d.setAuthTag(x.tag);
  return Buffer.concat([d.update(x.ciphertext), d.final()]).toString("utf8");
}
const a = encrypt("ABCDE1234F"), b = encrypt("ABCDE1234F");
console.log("Different IVs:", !a.iv.equals(b.iv));
console.log("Different ciphertexts:", !a.ciphertext.equals(b.ciphertext));
console.log("Decrypted value:", decrypt(a));
try {
  const x = { ...a, ciphertext: Buffer.from(a.ciphertext) };
  x.ciphertext[0] ^= 1; decrypt(x);
  console.log("Tampering test: FAILED");
} catch { console.log("Tampering test: PASSED - modified data rejected"); }
```
**Command:** `node pair2_fixed.js`  
**Output:** Different IVs and ciphertexts `true`; decrypted value `ABCDE1234F`; tampering rejected. The random process key is lost on exit, so this is not production storage.

## Pair 3 — first EMI date

**Original prompt:** “Python: given a loan disbursal date, return the first EMI due date one month later.” AI used `timedelta(days=30)`. Python 3.14.6 returned 15 Jan → 14 Feb and 31 Jan → 2 Mar. Python defines `timedelta` as “A duration expressing the difference between two datetime or date instances to microsecond resolution”; it is not a calendar-month unit.

**Rewritten prompt:** “Using Python 3.14, add one calendar month and clamp to month-end. Flag this as an assumption needing lender approval. Test 15 Jan, 31 Jan, 31 Mar 2026, 31 Jan 2024 and 31 Dec 2026.”

**Corrected code — `pair3_fixed.py`:**
```python
from datetime import date
import calendar

def next_emi_date(d):
    y, m = d.year, d.month + 1
    if m == 13: y, m = y + 1, 1
    return date(y, m, min(d.day, calendar.monthrange(y, m)[1]))

for d in [date(2026,1,15), date(2026,1,31), date(2026,3,31),
          date(2024,1,31), date(2026,12,31)]:
    print(d, "=>", next_emi_date(d))
```
**Command:** `python pair3_fixed.py`  
**Output:** 2026-01-15 → 2026-02-15; 2026-01-31 → 2026-02-28; 2026-03-31 → 2026-04-30; 2024-01-31 → 2024-02-29; 2026-12-31 → 2027-01-31. Month-end clamping is an assumption, not a confirmed lender rule.

## Pair 4 — KYC failure, privacy and diagnosis

Exposed fields: name (identity), PAN (tax/financial ID), DOB (identity matching), mobile/email (contact and phishing), internal IP/endpoint (infrastructure), bearer token (access credential), and partner key (authentication secret). Case-pack values are placeholders; real values must stay out of public prompts/repos. Rotate any genuine exposed secrets. The brief says DPDP Act 2023 applies to this customer data.

**Hypotheses tested:** (1) client lowercases all fields; (2) server regex `/^[A-Z]{5}[0-9]{4}[A-Z]$/` accepts uppercase PAN only. Synthetic `abcde1234f` failed; `ABCDE1234F` passed after changing only PAN. No live API call was made, so the 422 cause remains unproven. AI's fraud flag was unsupported and could delay or stigmatise a genuine customer. Regex checks format, not ownership.

**Rewritten prompt:** “Debug KYC 422 in Node.js 24 with synthetic data. Test client lowercasing and uppercase-only regex; normalise only PAN. Separate local tests from live facts; do not infer fraud without logs.”  
**Command:** `node pair4_casepack_reproduction.js`; see `pair4_casepack_reproduction_results.txt`.

## Pair 5 — wallet running balance

Case-pack user 7 rows (paise): 101 +50,000 on 1 Oct; 102 −12,000 on 2 Oct; 103 −20,000 and 104 +2,000 at the same 3 Oct 10:15 timestamp; 105 −5,000 on 4 Oct. AI called the default `ROWS`. PostgreSQL 16 says: “The default framing option is `RANGE UNBOUNDED PRECEDING`”, including rows “up through the current row's last `ORDER BY` peer.” IDs 103/104 are timestamp peers.

**Rewritten prompt:** “For PostgreSQL 16, calculate wallet balances in paise ordered by `created_at, id` with explicit `ROWS`. Explain `RANGE` peers and test supplied rows. Label fallback execution honestly.”

**Corrected SQL:**
```sql
SELECT id, created_at, amount_paise,
       SUM(amount_paise) OVER (
         PARTITION BY user_id ORDER BY created_at, id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS balance_paise
FROM wallet_txn
WHERE user_id = 7
ORDER BY created_at, id;
```
**Command:** `python pair5_fixed.py` (SQLite fallback; PostgreSQL 16 unavailable). **Output:** 50,000; 38,000; 18,000; 20,000; 15,000 paise. Original `RANGE` gives both timestamp peers 20,000. SQLite evidence, not a PostgreSQL run.

## Rewritten-prompt verification

Each rewritten prompt specifies version, assumptions, rule and tests. Prompt/output files are included. Container audit versions (Node 22.16.0, Python 3.13.5, SQLite 3.46.1) are not the user's Windows runs. Pair 5 uses October data with SQLite fallback.

## AI-use disclosure log

| Date/source | Tool | Sanitized prompt / interaction | Decision | Evidence |
|---|---|---|---|---|
| Case-pack date not supplied | ChatGPT (Pair 1) | GST fee prompt. | Rejected half-up claim after run. | Pair 1 output; MDN. |
| Not supplied | Copilot Chat (Pair 2) | PAN encryption prompt; placeholder key. | Rejected removed API and unverified RBI citation. | Node run/docs; RBI search. |
| Not supplied | Claude (Pair 3) | EMI one-month prompt. | Replaced 30 days with calendar logic. | Python output/docs. |
| Not supplied | ChatGPT (Pair 4) | KYC 422 prompt; identifiers/secrets redacted. | Rejected fraud inference; tested two hypotheses. | Synthetic reproduction. |
| Not supplied | Copilot Chat (Pair 5) | PostgreSQL running balance. | Rejected default-`ROWS`; added tie-breaker/frame. | SQLite output; PostgreSQL docs. |
| 4–7 Dec 2026 | ChatGPT (teardown help) | Rewriting prompts, preparing tests and structuring report. | Kept testable code; stated limits. | Scripts, prompts, outputs. |
| 7 Dec 2026 | ChatGPT (package audit) | Compare ZIP/repository with brief. | Found public repo still older; publishing is still required. | Repository and ZIP inspection. |

Original case-pack dates/transcripts were not supplied; these are source examples, not new personal runs. Least trusted in this sample: Copilot's Node crypto/SQL claims until independently checked; not a general product ranking.

## Five rules for prompting about fintech code (150 words)

1. State exact runtime, language, library, and database versions. Pair 2 failed because its Node crypto method had been removed; version details prevent advice for an incompatible environment. 2. Define the business rule precisely: tax rate, currency unit, rounding mode, calendar-month rule, and month-end policy. Do not say merely calculate or add one month. 3. Demand edge tests and compare claimed outputs with actual independent runs. Include decimal boundaries, invalid inputs, leap years, year rollover, duplicate timestamps, and tampered ciphertext. 4. Require primary documentation and exact citations. Check API status, date semantics, and explicit SQL window frames; mark unavailable sources unverified instead of repeating confident claims. 5. Protect customer information. Replace names, PANs, birth dates, contact details, IPs, bearer tokens, and partner keys with synthetic placeholders. Treat generated code as a proposal, record every AI interaction, and never call a local test proof of a live-system root cause without logs.

## Primary documentation

- MDN `Number.prototype.toFixed()`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed
- Node.js v24.0.0 DEP0106: https://nodejs.org/download/release/v24.0.0/docs/api/deprecations.html
- Python 3.14 `datetime`: https://docs.python.org/3.14/library/datetime.html
- PostgreSQL 16 window frames: https://www.postgresql.org/docs/16/sql-expressions.html
- RBI official site searched for the exact claimed title/clause: https://www.rbi.org.in/
