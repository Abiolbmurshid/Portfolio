try:
    score = int(input('Enter a score from 0 to 100: '))
except ValueError:
    print('Please type a whole number.')
else:
    if not 0 <= score <= 100:
        print('Score must be from 0 to 100.')
    elif score >= 70:
        print('Grade A — excellent work!')
    elif score >= 60:
        print('Grade B — very good.')
    elif score >= 50:
        print('Grade C — good effort.')
    elif score >= 45:
        print('Grade D — pass.')
    else:
        print('Grade F — keep practising.')
