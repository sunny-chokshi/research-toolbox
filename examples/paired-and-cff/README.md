# Research Toolbox • three small offline utilities

Local review copy. All examples are synthetic. These checks have not been independently evaluated. Run commands inside this directory using Python 3.10 or newer. Tested using Python 3.14.6. MIT license for this code. No data or dependencies are uploaded. No dependencies are bundled.

## Check the citation licence before tagging

Install the pinned dependencies in a virtual environment with `python -m pip install -r requirements.txt`. Run `python cff_license.py CITATION.cff` after ordinary CFF validation and before creating a tag. Exit 0 means the top-level license matches one non-deprecated, case-exact SPDX ID in the installed packaging list. A missing license, YAML list, expression, deprecated ID, duplicate root key or invalid input gives a nonzero exit. This deliberately narrow repository policy may reject valid CFF files. The script does not check other metadata, contact Zenodo, guarantee DOI minting, or choose a licence for you. If multiple licences apply, resolve the policy with the rights holders.

Try `python cff_license.py valid-field.yml` and `python cff_license.py rejected-field.yml`. Both are field examples only. Expected exit codes are 0 and 1 respectively.

## Compare paired scores by query and slice

Run `python paired_report.py churn.csv --seed 42`. Only the standard library is required. Supply one aligned row per independent question with columns id,a,b,slice. Use a unique ID, two binary scores and a single nonempty slice. Align the original data yourself. Missing outcomes are rejected. The program cannot detect incorrectly joined IDs. It accepts up to 10,000 rows.

The report shows B minus A, the four paired counts, an exact two-sided conditional McNemar test and a 95% percentile interval. Each of 10,000 draws resamples n paired differences with replacement using their observed frequencies. The bounds are the 250th and 9,750th sorted values. Each group restarts its own generator with the given seed. With small samples or constant differences intervals can be misleading. No adjustment is applied across slices. This method assumes independent queries and cannot estimate run-to-run variability from a single run.

Compare steady.csv and churn.csv. Both go from 8 to 11 successes out of 20. In the first, three questions improve and none regress. In the second, eight improve and five regress. The latter loses three net hits in the literal slice. Reproduce the corresponding JSON files by redirecting standard output.

## Check Holm-adjusted p-values

Run `python holm_check.py 0.03 0.01 0.011 0.6` using the standard library. Supply an entire prespecified family as decimal strings or fractions. Output columns are input, adjusted fraction and decimal approximation, in original order. Use unrounded values. This checks arithmetic only. Choosing the family after seeing results changes interpretation.

## Verify the examples

Run `python -B test_tools.py` with the citation dependencies installed. Seven test groups include every one of the 496 discordant count combinations with totals 0 through 30, compared against independent binomial enumeration. All checks are local and use no outside project data.
