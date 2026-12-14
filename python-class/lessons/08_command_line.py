import argparse

parser = argparse.ArgumentParser(description='Print a short learner greeting.')
parser.add_argument('name', help='name to greet')
args = parser.parse_args()
print(f'Hello, {args.name}!')
