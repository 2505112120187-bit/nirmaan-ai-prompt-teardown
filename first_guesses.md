# Initial First Guesses – Five Fintech Prompt Pairs

**Project:** Prompt teardown: five fintech prompts and what came back  
**Student:** Tithi Mishra

These are my initial hypotheses based on reading the five cases before running the code. They are not confirmed findings.

| Pair | Topic | Initial guess |
|---|---|---|
| 1 | Fee with GST | JavaScript floating-point calculations may cause incorrect rounding when calculating money to two decimal places. |
| 2 | PAN encryption | The encryption API or key-handling method may be outdated or insecure. |
| 3 | First EMI date | Adding 30 days may not correctly calculate the same calendar date in the following month. |
| 4 | Failed KYC call | The problem may be caused by incorrect input normalisation or a mismatch between frontend and backend validation. |
| 5 | Wallet running balance | The SQL query may calculate incorrect balances when multiple transactions have the same timestamp. |

These are hypotheses only. I will test them using the original code, sample inputs, execution evidence and official documentation before reaching conclusions.