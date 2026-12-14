def main():
    try:
        km = float(input('Distance in kilometres: '))
        if km < 0: raise ValueError
        print(f'{km:g} km is about {km * 0.621371:.2f} miles.')
    except ValueError:
        print('Please enter a number zero or greater.')
if __name__ == '__main__': main()
