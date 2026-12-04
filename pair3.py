from datetime import date, timedelta

def first_emi_date(disbursal_date):
    return disbursal_date + timedelta(days=30)

tests = [
    date(2026, 1, 15),
    date(2026, 1, 31),
    date(2026, 3, 31)
]

for d in tests:
    print(d, "=>", first_emi_date(d))