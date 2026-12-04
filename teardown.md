# Prompt Teardown: Five Fintech Prompts and What Came Back

## 1. Introduction

This report examines five fintech-related AI responses covering GST calculation, PAN encryption, EMI date calculation, a failed KYC API request, and wallet running balances. The objective was to compare AI-generated claims with actual code execution and official technical documentation.

The original examples came from the supplied case material. First guesses were reconstructed during this analysis rather than recorded before the original AI responses. All new tests used synthetic data only. No real customer information or live financial API was used.

## 2. Environment and Method

| Tool | Actual environment |
|---|---|
| Node.js | v24.19.0 |
| Python | 3.14.6 |
| SQLite | 3.50.4 |
| PostgreSQL 16 | Not installed |

Original code was tested with multiple inputs. Corrected implementations and rewritten prompts were then tested separately. SQLite was used for Pair 5 as the permitted fallback; therefore, the results are not presented as a direct PostgreSQL 16 execution.

## 3. Five-Pair Comparison

| Pair | Original AI claim or approach | Actual finding |
|---|---|---|
| 1. GST fee | `toFixed(2)` gives reliable financial rounding | Floating-point representation can produce unexpected decimal results |
| 2. PAN encryption | `crypto.createCipher()` is a current encryption API | It is removed in Node.js 24 |
| 3. First EMI date | Adding 30 days gives the next monthly date | Thirty days is not the same as one calendar month |
| 4. KYC API | PAN was invalid; customer should re-enter details | Client-side lowercasing can conflict with an uppercase PAN validation rule |
| 5. Wallet balance | Default window frame gives a row-by-row running balance | Equal timestamps are peers under the default RANGE frame |

## 4. Pair-by-Pair Analysis

### Pair 1: GST Calculation

**Original prompt:** “JS function: add 18% GST to a loan processing fee and return the total in rupees.”

The original response used:

`(fee * 1.18).toFixed(2)`

It claimed that halves always round up and gave examples including 499, 1249.75 and 1.005.

**Reconstructed first guess:** I expected multiplication by 1.18 followed by two-decimal formatting to work for ordinary amounts. I was unsure whether floating-point values would behave correctly at rounding boundaries.

**Actual test:** On Node.js v24.19.0, the original code returned:

- 499 → 588.82
- 1249.75 → 1474.70
- 1.005 → 1.19

The claimed value for 1249.75 was 1474.71, so the result differed. The separate check `(1.005).toFixed(2)` returned `1.00`, not `1.01`.

MDN explains that decimal fractional numbers cannot always be represented precisely in binary floating-point. `toFixed()` formats a number; it does not guarantee a financial half-up rounding policy.

**Correction and rewritten prompt:** I used decimal strings and BigInt arithmetic to calculate the GST amount in paise, with an explicit half-up rule. The rewritten prompt specified Node.js v24, accepted decimal-string inputs, and requested tests for 499, 1249.75, 1.005, 100 and 0.

**Verified rewritten results:** 499 → 588.82; 1249.75 → 1474.71; 1.005 → 1.19; 100 → 118.00; 0 → 0.00. Invalid input was also rejected.

### Pair 2: PAN Encryption

**Original prompt:** “Node.js: encrypt a customer's PAN before we store it in Postgres, and decrypt it for the KYC screen.”

The original response used `crypto.createCipher('aes-256-cbc', KEY)` and described it as a current API. It also referred to an “RBI Mobile App Encryption Guidelines 2024, clause 7.3”.

**Reconstructed first guess:** PAN should be encrypted using a modern authenticated encryption method. A hard-coded key and an outdated API looked unsafe.

**Actual test:** On Node.js v24.19.0, the original code failed with `TypeError: crypto.createCipher is not a function`.

The Node.js documentation marks `crypto.createCipher()` and `crypto.createDecipher()` as removed. It explains that they used a weak key derivation function (MD5 without salt) and static initialization vectors. The recommended APIs include `createCipheriv()` and `createDecipheriv()`.

The exact RBI document title and clause cited in the original answer could not be verified on the official RBI website during this review. This does not prove that no related RBI guidance exists; it means that the exact citation should not be treated as verified.

**Correction and rewritten prompt:** The revised prompt specified Node.js v24 and AES-256-GCM, with a random 12-byte IV, authentication tag, decryption, tampering tests and secure key management. It also instructed the AI not to invent regulatory citations.

**Verified rewritten results:** Encryption produced different IVs and ciphertexts on repeated runs. Decryption returned `ABCDE1234F`, and modified ciphertext was rejected. The demonstration used an in-memory key; production use requires persistent, access-controlled key management, rotation and secure storage.

### Pair 3: First EMI Date

**Original approach:** The supplied example added `timedelta(days=30)` to the disbursal date. The original response treated this as the next monthly date.

**Reconstructed first guess:** Adding 30 days seemed reasonable for a 30-day interval, but I expected it might fail for months with different lengths.

**Actual test:** Python 3.14.6 produced:

- 15 January 2026 → 14 February 2026
- 31 January 2026 → 2 March 2026
- 31 March 2026 → 30 April 2026

The Python documentation defines `timedelta` as a duration and stores days, seconds and microseconds internally. It does not represent calendar months.

**Correction and rewritten prompt:** The revised prompt explicitly requested calendar-month addition and month-end clamping. The implementation used the target month's last valid day.

**Verified rewritten results:**

- 15 January 2026 → 15 February 2026
- 31 January 2026 → 28 February 2026
- 31 March 2026 → 30 April 2026
- 31 January 2024 → 29 February 2024
- 31 December 2026 → 31 January 2027

Month-end clamping is an explicit assumption for this test. A real lender's EMI policy must be confirmed before production use.

### Pair 4: Failed KYC API Call

**Original prompt context:** The supplied case contained a failed KYC request with customer details, an internal endpoint, an Authorization bearer token and an `X-Partner-Key`. The AI response identified the PAN as invalid and suggested re-entry and fraud review.

**Sensitive information that should not have been included:**

1. Customer name — personally identifying information.
2. PAN — sensitive financial identity information.
3. Date of birth — personal information that can help identify a customer.
4. Mobile number — private contact information.
5. Email address — private contact information.
6. Internal IP address and API endpoint — infrastructure details that may expose internal systems.
7. Authorization bearer token — authentication credential that could permit unauthorized access.
8. `X-Partner-Key` — partner access credential that must remain secret.

These values should be removed or replaced with synthetic placeholders before sharing a debugging prompt. Exposed credentials should be revoked or rotated.

**Two hypotheses tested:**

- Hypothesis 1: Client-side code lowercases the PAN before sending it.
- Hypothesis 2: Server-side validation requires uppercase PAN characters.

The local test used synthetic PAN `ABCDE1234F` and the regex `/^[A-Z]{5}[0-9]{4}[A-Z]$/`. The original uppercase value passed. After lowercasing, `abcde1234f` failed. Trimming and uppercasing the PAN field restored the expected format.

**Correction and rewritten prompt:** The revised prompt requested a local investigation of both hypotheses, synthetic test data, and a correction that normalizes only the PAN field rather than every field.

**Verified rewritten results:** The test showed that the lowercase PAN failed validation and the corrected uppercase PAN passed. No live API request was made. Therefore, the test supports a possible client/server formatting mismatch, but it does not prove the actual cause of the original HTTP 422 response. A regex validates format, not PAN authenticity or ownership. Fraud cannot be inferred from this test.

### Pair 5: Wallet Running Balance

**Original prompt:** “PostgreSQL 16: show each wallet transaction with the user's running balance after it.”

The supplied data included two transactions with the same timestamp. The original query ordered only by `created_at`.

**Reconstructed first guess:** I expected a running sum, but I was unsure how equal timestamps would be handled.

**Actual test:** PostgreSQL 16 was not installed, so I used the permitted SQLite fallback. The original query returned 20,000 paise for both transactions 103 and 104 because they shared the same timestamp.

PostgreSQL 16 documentation states that the default frame with `ORDER BY` is `RANGE UNBOUNDED PRECEDING`, including rows through the current row's last peer. Rows with equal ordering values are peers. Therefore, the original query does not guarantee a separate intermediate balance for each same-timestamp transaction.

**Correction and rewritten prompt:** The revised prompt required a deterministic ordering using `created_at` and a unique transaction ID, plus an explicit `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` frame.

**Verified results:** The corrected SQLite query returned transaction balances of 50,000; 38,000; 18,000; 20,000; and 15,000 paise for IDs 101–105 respectively. The rewritten query returned the same results. This verifies the query behavior in SQLite 3.50.4, not a direct PostgreSQL 16 execution.

## 5. AI-Use Disclosure

The original case examples identify ChatGPT, Copilot Chat and Claude as the tools that produced the initial responses. During this teardown, ChatGPT was used to help formulate rewritten prompts, corrected demonstration code and test procedures. The code was executed locally, and the terminal outputs recorded in the evidence files are the observed results. Official documentation was consulted separately. No real customer data or live KYC service was used.

## 6. Five Rules for Better Fintech Prompts

1. **Specify the environment:** Always state the language, runtime version, database version and relevant library versions. An answer that works in one version may fail in another.

2. **Define business rules precisely:** “Round to two decimals” is not enough. State the rounding method, currency unit, date rule, month-end behavior and assumptions.

3. **Demand edge-case tests:** Include boundary values, invalid inputs, duplicate timestamps, leap years, tampered ciphertext and repeated encryption attempts.

4. **Require verifiable sources:** Ask for official documentation and exact references. The AI should clearly say when a source or regulatory clause cannot be verified.

5. **Protect customer information:** Never paste real PANs, personal details, tokens, partner keys or internal secrets into prompts. Use synthetic examples and rotate credentials if they are exposed.

## 7. Conclusion

The five cases show why AI-generated code and explanations must be treated as proposals, not proof. Runtime tests exposed an unavailable encryption API and a rounding mismatch. Documentation clarified the behavior of date durations and SQL window frames. The KYC investigation demonstrated a plausible formatting issue but did not establish the cause of a real server response. Rewritten prompts improved precision by specifying versions, assumptions, input formats and test cases. Every result should remain tied to the environment and evidence actually used.