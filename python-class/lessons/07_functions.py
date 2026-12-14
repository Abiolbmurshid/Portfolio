def add(left, right):
    return left + right

def circle_area(radius):
    if radius < 0:
        raise ValueError('Radius cannot be negative.')
    return 3.14159 * radius ** 2

if __name__ == '__main__':
    print('2 + 3 =', add(2, 3))
    print('Area:', round(circle_area(4), 2))
