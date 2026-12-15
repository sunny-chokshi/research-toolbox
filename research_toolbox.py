"""Generate browser-compatible file fingerprints, score bounds and exact split overlap."""
import argparse
from pathlib import Path
import hashlib
import json


def fingerprints(paths):
    out = {}
    for path in paths:
        if path.name in out:
            raise ValueError('File names must be distinct')
        digest = hashlib.sha256()
        with path.open('rb') as stream:
            for block in iter(lambda: stream.read(65536), b''):
                digest.update(block)
        out[path.name] = digest.hexdigest()
    return out


def coverage(expected, scored, correct):
    if not (expected > 0 and expected >= scored >= correct >= 0):
        raise ValueError('Expected ≥ scored ≥ correct ≥ 0 with expected above zero')
    return dict(n=expected, k=scored, c=correct, lo=correct/expected,
                hi=(correct+expected-scored)/expected, rate=correct/scored if scored else None)


def overlap(train, test):
    a, b = ([s.strip() for s in p.read_text(encoding='utf-8').splitlines() if s.strip()]
            for p in (train, test))
    if not a or not b:
        raise ValueError('Both files need records')
    x, y = dict.fromkeys(a), set(b)
    return dict(shared=[s for s in x if s in y], dx=len(a)-len(x), dy=len(b)-len(y), n=len(y))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action', required=True)
    sub.add_parser('hash').add_argument('paths', nargs='+', type=Path)
    sub.add_parser('coverage').add_argument('counts', type=int, nargs=3, help='expected scored correct')
    sub.add_parser('overlap').add_argument('files', type=Path, nargs=2, help='train.txt test.txt')
    args = parser.parse_args()
    try:
        if args.action == 'hash':
            result = fingerprints(args.paths)
        elif args.action == 'coverage':
            result = coverage(*args.counts)
        else:
            result = overlap(*args.files)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
