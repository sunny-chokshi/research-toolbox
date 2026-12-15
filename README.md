# Research Toolbox by Sunny Chokshi

Version 0.1.0 • public preview candidate • MIT

Open index.html in a current desktop browser. Pick a tool and choose **Try example**. The examples are fictional. Each tool has its own bookmarkable link. To keep one conversation open across the three chat tools, use the **Open in** buttons. Save your edits before switching tools. The buttons transfer only the input.

The project combines ten small utilities. Earlier experiments with automatic promise classification, preference extraction and evaluation auditing were stopped. This suite deliberately keeps only manual review, explicit selection and transparent calculations from those ideas. It makes no claim of accuracy, validation, originality, adoption or affiliation with another project.

## Offline Python tools

[Run the three Python examples](examples/paired-and-cff/) to check a CITATION.cff licence against a single-SPDX policy, compare paired binary outcomes by slice, or verify Holm-adjusted p-values. The examples include synthetic inputs, expected outputs and tests.

## Inputs and boundaries

| Tool | Try it with | What to check |
| --- | --- | --- |
| [Commitment review](index.html#receipts) | samples/conversation.txt | Select an assistant statement, decide what the record supports and add an evidence note. Insufficient evidence is the default. Export JSON. A missing record cannot prove an action failed. |
| [Conversation handoff](index.html#passport) | Same conversation | Select user messages, assign categories, check for stale instructions and edit the Markdown. Review it as text before using it anywhere else. |
| [Conversation card](index.html#wrapped) | Same conversation | Download four counts as a PNG. A repeat is an extra occurrence of a whole user message after case and whitespace normalization. Words are whitespace-delimited. |
| [Score coverage](index.html#coverage) | samples/coverage.txt | For 60 correct out of 80 scored with 100 expected, observed accuracy is 75%. The possible overall accuracy spans 60–80%. These are missing-outcome bounds, not confidence intervals. |
| [Citation preflight](index.html#citation) | samples/CITATION.cff or .zenodo.json | Flags common omissions. Simple top-level CFF fields only. Verify the full schema, licenses and identifiers separately. |
| [File fingerprints](index.html#manifest) | samples/a.txt and samples/b.txt with samples/manifest.json | Select 1–100 files with unique names up to 50 MB total. SHA-256 can show bytes changed. It cannot establish who produced a result or whether a study reproduced. Requires Web Crypto. |
| [Split overlap](index.html#split) | samples/train.txt and samples/test.txt | Exact, case-sensitive records after trimming and ignoring blank lines. The denominator is distinct test records. Near duplicates go undetected. |
| [Paired model comparison](index.html#compare) | samples/models.csv | One independent pair per unique ID. 1 means correct, 0 incorrect, NA missing. Missing pairs are excluded. Exact two-sided McNemar uses twice the smaller binomial tail capped at one, up to 1,000 discordant pairs. No adjustment across tests. |
| [Job listing history](index.html#jobs) | samples/listings.csv | One dated observation per row. Groups by employer and title. Pay may be blank. Multiple IDs or locations can reflect different openings. The timeline shows your observations only. No scraping or fraud verdicts. |
| [Grocery Time Machine](index.html#groceries) | samples/basket.csv | Compare one old package of each item at both dates using net USD prices. New cost equals new price × old size ÷ new size. Match units yourself. No tax or inflation adjustments. |

Use the example CSV headers exactly. Limit CSV to 10,000 rows. For conversations use one transcript of up to 3,000 messages with User and Assistant labels followed by a colon, or a single JSON conversation with a ChatGPT mapping and current_node, Claude chat_messages or a role/content array. Only supported text on the selected branch is included. Role labels inside pasted text may split a message. Inspect the parsed conversation first.

## Companion for structured records

The **Checklist Evidence Viewer** compares a list of expected items with a supported activity log. Open checklist/checklist-evidence-viewer.html or follow the link in Commitment review. The one-file edition downloads a separate offline HTML viewer. Start with its synthetic examples. Interpret suggested matches in context, especially if matching by file name. Activity alone cannot establish that a review was adequate. Exported CSV cells with formula-like prefixes receive a leading apostrophe. Review exports in plain text.

## Privacy

No analytics, account, server-side input processing or browser storage is implemented by the app. A site host can log page requests. Browsers, extensions, downloads and backups can retain data. For sensitive material use an offline copy with fictional or redacted inputs. Exports may include selected messages, notes, file names, overlapping records, pay and prices. Review before sharing. Clear resets the interface without erasing downloads.

## Rebuild and test

From the repository root, use a recent Node.js (tested with 26) and Python 3.9+. The web app has no runtime dependencies. The optional browser test needs Playwright and Google Chrome.

    node tests/unit.cjs
    node tests/edges.mjs
    node checklist/source/tests/test_core.mjs
    node checklist/source/build.mjs
    cp checklist/source/dist/checklist-evidence-viewer.html checklist/
    python3 build.py ../research-toolbox.html
    node tests/browser.cjs
    HTML=../research-toolbox.html node tests/browser.cjs

The optional Python utility runs directly without external modules. Install locally with pip install . in a development environment for the research-toolbox command.

    python3 research_toolbox.py hash samples/a.txt samples/b.txt
    python3 research_toolbox.py overlap samples/train.txt samples/test.txt
    python3 research_toolbox.py coverage 100 80 60

For citation use Sunny Chokshi, Research Toolbox, version 0.1.0, followed by the tool name and release URL when available. See CITATION.cff and CONTRIBUTING.md.

## Publishing the Toolbox website

Run `python3 pages.py` before publishing any guide changes. The page definitions generate the home page, the ten tool pages, structured data and sitemap.xml. Keep the existing filenames and legacy hash IDs stable for bookmarks. The pages share app.js and tools.js. The standalone offline build uses hash navigation and does not need a local server.

For a new tool, add a 1200 × 630 preview image under cards/, update the parent site’s sitemap and test direct links, hash links and the example on desktop and mobile. The release archive and its DOI refer to version 0.1.0.
