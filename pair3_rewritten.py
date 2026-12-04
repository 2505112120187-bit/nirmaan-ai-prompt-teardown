from datetime import date
import calendar

def calculate_emi_date(disbursal_date):
    year = disbursal_date.year
    month = disbursal_date.month + 1

    if month > 12:
        year += 1
        month = 1

    last_day = calendar.monthrange(year, month)[1]
    day = min(disbursal_date.day, last_day)

    return date(year, month, day)


test_dates = [
    date(2026, 1, 15),
    date(2026, 1, 31),
    date(2026, 3, 31),
    date(2024, 1, 31),
    date(2026, 12, 31)
]

for d in test_dates:
    print(f"{d} => {calculate_emi_date(d)}")