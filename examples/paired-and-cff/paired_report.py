"""Compare aligned binary results. All differences use B minus A."""
import argparse
import csv
import json
import sys
from collections import defaultdict
from fractions import Fraction
from random import Random


def read(source):
    rows = csv.reader(source, strict=True)
    if next(rows, None) != ['id','a','b','slice']:
        raise ValueError('Expected header id,a,b,slice')
    seen = set()
    pairs = []
    for row in rows:
        if len(row) != 4:
            raise ValueError('Each row must have four fields')
        key, a, b, group = row
        if not key.strip() or key != key.strip() or key in seen:
            raise ValueError('Blank, padded or duplicate ID')
        seen.add(key)
        if a not in ('0','1') or b not in ('0','1') or not group.strip():
            raise ValueError('Both outcomes must be 0 or 1 and slice must be present')
        pairs.append((key,int(a),int(b),group))
    if not 1 <= len(pairs) <= 10000:
        raise ValueError('Expected 1 to 10,000 pairs')
    return sorted(pairs)


def exact_p(loss,gain):
    discord = loss+gain
    term = total = 1
    for k in range(1,min(loss,gain)+1):
        term = term*(discord-k+1)//k
        total += term
    return min(Fraction(1),Fraction(2*total,2**discord))


def summarize(pairs, seed):
    n = len(pairs)
    loss = sum(a>b for _,a,b,_ in pairs)
    gain = sum(b>a for _,a,b,_ in pairs)
    discord = gain+loss
    both = sum(a*b for _,a,b,_ in pairs)
    exact = exact_p(loss, gain)
    rng = Random(seed)
    # Multinomial resampling of paired differences (-1,0,1).
    sims = []
    for _ in range(10000):
        d = 0
        for i in range(n):
            r = rng.randrange(n)
            d += (r < gain) - (r >= n-loss)
        sims.append(d)
    sims.sort()
    return dict(n=n,both_correct=both,both_wrong=n-both-discord,
                a_only=loss,b_only=gain,no_discordance=discord==0,
                accuracy_a=(both+loss)/n,accuracy_b=(both+gain)/n,
                delta_b_minus_a=(gain-loss)/n,
                percentile_95=[sims[249]/n,sims[9749]/n],
                constant_difference=(discord == 0 or gain == n or loss == n),
                exact_mcnemar_p=str(exact),p_decimal=float(exact) or 'below float range')


def report(source,seed=42):
    pairs=read(source)
    groups=defaultdict(list)
    for p in pairs:
        groups[p[3]].append(p)
    return dict(seed=seed,resamples=10000,overall=summarize(pairs,seed),
                slices={g:summarize(v,seed) for g,v in sorted(groups.items())})


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv')
    parser.add_argument('--seed',type=int,default=42)
    args=parser.parse_args()
    try:
        with open(args.csv, encoding='utf-8-sig', newline='') as source:
            print(json.dumps(report(source,args.seed),indent=2))
    except (OSError,ValueError,csv.Error) as e:
        sys.exit(str(e))
