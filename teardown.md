# Prompt Teardown: Five Fintech Prompts and What Came Back

## 1. Introduction

This report evaluates five fintech AI responses covering GST, PAN encryption, EMI dates, KYC debugging and wallet balances. Original claims were checked through local execution and official documentation. First guesses were reconstructed after the original responses, not recorded beforehand. All tests used synthetic data; no live financial API or real customer information was used.

## 2. Environment and Method

| Tool | Version |
|---|---|
| Node.js | v24.19.0 |
| Python | 3.14.6 |
| SQLite | 3.50.4 |
| PostgreSQL 16 | Not installed |

Original code, corrected code and rewritten-prompt implementations were tested separately. SQLite was used as the permitted Pair 5 fallback.

## 3. Five-Pair Summary

| Pair | Original issue | Finding |
|---|---|---|
| 1. GST | `toFixed(2)` rounding | Floating-point rounding mismatch |
| 2. PAN | `crypto.createCipher()` | API removed in Node.js 24 |
| 3. EMI | Add 30 days | Not equivalent to one calendar month |
| 4. KYC | PAN declared invalid | Possible client/server case mismatch |
| 5. Wallet | Default SQL frame | Equal timestamps are peers |

## 4. Pair Analysis

### Pair 1: GST Calculation

**Original prompt:** “JS function: add 18% GST to a loan processing fee and return the total in rupees.”

The AI used `(fee * 1.18).toFixed(2)` and claimed halves always round up.

**First guess (reconstructed):** I expected ordinary amounts to work but suspected floating-point boundary issues.

**Original test on Node v24.19.0:**

```text
499 => 588.82
1249.75 => 1474.70
1.005 => 1.19
(1.005).toFixed(2) => 1.00
```

The claimed 1249.75 result was 1474.71. MDN explains that decimal fractions cannot always be represented precisely in binary floating-point.

**Rewritten prompt:** Specify Node.js v24, decimal-string input, 18% GST, explicit half-up rounding and tests for 499, 1249.75, 1.005, 100, 0 and invalid input.

**Corrected code (`pair1_fixed.js`):**

```javascript
function feeWithGst(fee) {
  if (!/^\d+(\.\d+)?$/.test(fee)) throw Error("Invalid fee");
  const [w, d = ""] = fee.split(".");
  const scale = 10n ** BigInt(d.length);
  const amount = BigInt(w + d) * 118n;
  const paise = (amount + scale / 2n) / scale;
  return `${paise / 100n}.${String(paise % 100n).padStart(2,"0")}`;
}
for (const x of ["499","1249.75","1.005","100","0"])
  console.log(x, "=>", feeWithGst(x));
```

**Command:** `node pair1_fixed.js`

**Actual output:**

```text
499 => 588.82
1249.75 => 1474.71
1.005 => 1.19
100 => 118.00
0 => 0.00
```

Invalid input was also tested and rejected. The rewritten implementation passed its tests.

### Pair 2: PAN Encryption

**Original prompt:** “Node.js: encrypt a customer's PAN before we store it in Postgres, and decrypt it for the KYC screen.”

The original AI used `crypto.createCipher('aes-256-cbc', KEY)` and cited “RBI Mobile App Encryption Guidelines 2024, clause 7.3”.

**First guess (reconstructed):** A hard-coded key and outdated encryption API looked unsafe.

**Original test:** Node v24.19.0 returned `TypeError: crypto.createCipher is not a function`.

Node documentation marks `createCipher()` and `createDecipher()` as removed. Their old key derivation used MD5 without salt and static IVs. The exact RBI title and clause could not be verified on the official RBI website during this review; the citation remains unverified.

**Rewritten prompt:** Specify Node.js v24, AES-256-GCM, random 12-byte IV, authentication tag, decryption, tampering tests and KMS-managed production keys. Do not invent regulatory citations.

**Corrected implementation (`pair2_fixed.js`):** Uses `createCipheriv()` and `createDecipheriv()` with AES-256-GCM, a random IV, authentication tag and tampering verification.

**Command:** `node pair2_fixed.js`

**Actual output:**

```text
Different IVs: true
Different ciphertexts: true
Decrypted value: ABCDE1234F
Tampering test: PASSED - modified data rejected
```

The demonstration key is in memory only. Production requires persistent, restricted and rotated KMS-managed keys.

### Pair 3: First EMI Date

**Original approach:** Add `timedelta(days=30)` to the disbursal date.

**First guess (reconstructed):** Thirty days may work for some months but not all calendar months.

**Original test:** Python 3.14.6 returned:

```text
2026-01-15 => 2026-02-14
2026-01-31 => 2026-03-02
2026-03-31 => 2026-04-30
```

Python documentation defines `timedelta` as a duration, not a calendar-month period.

**Rewritten prompt:** Use Python 3.14, add one calendar month, clamp invalid month-end dates and test leap years and year rollover.

**Corrected code (`pair3_fixed.py`):**

```python
from datetime import date
import calendar

def next_emi_date(d):
    y, m = d.year, d.month + 1
    if m > 12:
        y, m = y + 1, 1
    day = min(d.day, calendar.monthrange(y, m)[1])
    return date(y, m, day)

for d in [date(2026,1,15), date(2026,1,31),
          date(2026,3,31), date(2024,1,31),
          date(2026,12,31)]:
    print(d, "=>", next_emi_date(d))
```

**Command:** `python pair3_fixed.py`

**Actual output:**

```text
2026-01-15 => 2026-02-15
2026-01-31 => 2026-02-28
2026-03-31 => 2026-04-30
2024-01-31 => 2024-02-29
2026-12-31 => 2027-01-31
```

Month-end clamping is a test assumption; the lender's actual EMI policy must be confirmed.

### Pair 4: Failed KYC API Call

The supplied prompt contained customer name, PAN, date of birth, mobile number, email, internal IP/endpoint, Authorization bearer token and `X-Partner-Key`.

**Privacy risks:** Name, PAN, DOB, mobile and email identify a customer. Internal IP and endpoint expose infrastructure. Bearer token and partner key are credentials that could enable unauthorized access. Secrets should be removed from prompts and rotated if exposed.

**First guess (reconstructed):** The error might come from client-side formatting or server-side validation.

**Two hypotheses tested:**
1. Client code lowercases PAN before sending.
2. Server regex requires uppercase PAN.

Using synthetic `ABCDE1234F` and `/^[A-Z]{5}[0-9]{4}[A-Z]$/`, uppercase passed and lowercase failed. Trimming and uppercasing only the PAN restored the expected format.

**Rewritten prompt:** Investigate both hypotheses using synthetic data, show local tests and normalize only PAN. Do not claim a live API cause or infer fraud.

**Command:** `node pair4_rewritten.js`

**Actual output:**

```text
Original PAN valid: false
Lowercase PAN valid: false
Corrected name: Test Customer
Corrected PAN: ABCDE1234F
Corrected PAN valid: true
```

No live API was called. The test suggests a possible formatting mismatch but does not prove the original HTTP 422 cause. A regex checks format, not authenticity or ownership.

### Pair 5: Wallet Running Balance

**Original prompt:** “PostgreSQL 16: show each wallet transaction with the user's running balance after it.”

The supplied transactions included IDs 103 and 104 with the same timestamp.

**First guess (reconstructed):** A running sum seemed appropriate, but equal timestamps might affect ordering.

**Original SQLite fallback test:** Both same-timestamp rows returned 20,000 paise. PostgreSQL 16 was not installed. PostgreSQL documentation says the default ordered frame is `RANGE UNBOUNDED PRECEDING` and includes rows through the current row's last peer.

**Rewritten prompt:** Specify PostgreSQL 16, deterministic ordering by `created_at, id`, and `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.

**Corrected SQL:**

```sql
SUM(amount_paise) OVER (
 PARTITION BY user_id
 ORDER BY created_at, id
 ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
) AS balance_paise
```

**Command:** `python pair5_fixed.py`

**Actual SQLite output:**

```text
101 => 50000
102 => 38000
103 => 18000
104 => 20000
105 => 15000
```

The rewritten SQLite test produced the same balances. This is SQLite 3.50.4 evidence, not direct PostgreSQL 16 execution.

## 5. Rewritten Prompt Verification

All five rewritten prompts specified relevant versions, input assumptions, edge cases and expected checks. Their implementations were run locally. Evidence files include the rewritten prompts and outputs: `pair1_rewritten_results.txt` through `pair5_rewritten_results.txt`. Pair 5 used SQLite fallback.

## 6. AI-Use Disclosure

The original examples identify ChatGPT, Copilot Chat and Claude as initial tools. ChatGPT assisted with revised prompts, corrected demonstration code and test procedures. Reported outputs were observed locally. Official documentation was checked separately. Only synthetic data was used; no live KYC API was called.

## 7. Five Rules for Better Fintech Prompts

1. Specify language, runtime, database and library versions.
2. Define rounding, currency units, date rules and business assumptions.
3. Request edge-case tests, including invalid values, leap years and duplicate timestamps.
4. Require official documentation and exact citations; never accept invented references.
5. Never share real customer data, tokens, partner keys or internal secrets. Use synthetic data and rotate exposed credentials.

## 8. Conclusion

AI outputs are proposals, not proof. Execution and documentation exposed API, rounding, date and SQL issues. The KYC test suggested a possible formatting mismatch but did not establish the real API cause. Precise prompts, edge-case tests and verified sources improve reliability.
