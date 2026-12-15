"""Holm adjustment in original order using fractions or decimal strings."""
import argparse
from fractions import Fraction


def holm(values):
    raw = [Fraction(x) for x in values]
    if not raw or any(x < 0 or x > 1 for x in raw):
        raise ValueError('Supply at least one probability in [0,1].')
    adjusted = list(raw)
    highest = Fraction(0)
    for rank, index in enumerate(sorted(range(len(raw)), key=raw.__getitem__)):
        highest = max(highest, min(Fraction(1), raw[index]*(len(raw)-rank)))
        adjusted[index] = highest
    return adjusted


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('p', nargs='+', help='One prespecified family, e.g. 0.03 1/100 0.011 0.6')
    args = parser.parse_args()
    try:
        result = holm(args.p)
    except (ValueError, ZeroDivisionError, OverflowError) as error:
        parser.error(str(error))
    for source, adjusted in zip(args.p, result):
        print(source, str(adjusted), float(adjusted), sep='\t')
