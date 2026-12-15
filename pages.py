"""Rebuild the 11 static Toolbox documents and project sitemap with python3 pages.py."""
import json
from pathlib import Path
from html import escape as esc
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parent
site='https://sunny-chokshi.github.io/'
base=site+'research-toolbox/'
repo='https://github.com/sunny-chokshi/research-toolbox'
author=dict(type='Person',name='Sunny Chokshi',url=site,sameAs=['https://orcid.org/0009-0003-4738-7759'])
author['@type']=author.pop('type')
# ID, path, display name, title, description, question, worked example, limitations, related IDs
tools=[
('receipts','ai-commitment-review','Commitment review','Review promises in an AI conversation',
'Compare an AI assistant’s promises with the evidence in a chat. Select claims, record your judgment and save a JSON review on your device.',
'Did the assistant do what it promised?',
'Choose Try example. The assistant promises three options, then gives only two. Select the promise, choose a category and note which later message supports your decision. Compare it with the final promise to check a timetable tomorrow.',
'The transcript ends before the timetable check is due. Leaving that item at “Insufficient evidence” preserves the distinction between missing evidence and a broken promise. You make each judgment yourself.',
['passport','wrapped']),
('passport','ai-conversation-handoff','Conversation handoff','Export selected chat messages to Markdown',
'Make an editable Markdown handoff from one ChatGPT or Claude conversation. Select your own messages, group decisions and carry open tasks into a new chat.',
'Which details belong in the next conversation?',
'In the example, select “Keep it short” once as a preference. Mark the train choice as a decision. In the preview, put checking the timetable on its own line as an open task. Edit the text before downloading it.',
'Only selected user messages go into the handoff. Assistant replies, attachments, tool activity and permissions stay behind. Remove private details and stale instructions before sharing the Markdown.',
['receipts','wrapped']),
('wrapped','chat-word-counter','Conversation card','Count chat messages, words and repeated requests',
'Count user and assistant messages, repeated requests and words in one AI chat. Download a PNG summary that leaves the original conversation out.',
'How many times did you repeat yourself?',
'Choose Try example. Six messages appear, three from each side. “Keep it short” appears twice, so the card counts one repeated user message. Download the PNG to see exactly which four counts it contains.',
'The counter ignores capitalization and extra spaces when comparing entire user messages. Rephrased requests are separate. Word counts use whitespace and can be misleading for code or languages without spaces.',
['passport','receipts']),
('coverage','accuracy-with-missing-results','Score coverage','Calculate accuracy with missing test results',
'See how missing cases affect model accuracy. Compare scored accuracy with lower and upper bounds for the full test set using three counts.',
'Can two 75% scores mean different things?',
'Try 100,80,60. Of 100 expected cases, 80 received scores and 60 were correct. That gives 75% accuracy among scored cases. If all 20 missing answers were wrong, overall accuracy would be 60%. If all were correct, it would be 80%.',
'Now try 100,100,75. The scored accuracy stays at 75%, but the bounds coincide. These bounds describe missing binary outcomes. They do not measure sampling uncertainty.',
['compare','split']),
('citation','citation-cff-checker','Citation preflight','Check CITATION.cff and Zenodo metadata',
'Review common missing fields in CITATION.cff or .zenodo.json before publishing research software. Check author details, version and DOI formatting locally.',
'What can you catch before a release?',
'Load the fictional CITATION.cff. It includes a title, author and version but leaves out a license. Add a line reading “license: MIT” to the example and run the check again to see the reminder disappear.',
'Use the actual license for your own project. This is a simple top-level field check. It cannot validate the full CFF schema, resolve a DOI, interpret complex YAML or determine whether Zenodo will accept a release.',
['manifest','split']),
('manifest','sha256-file-comparison','File fingerprints','Generate and compare SHA-256 file checksums',
'Create a SHA-256 manifest for local files, then check for added, changed or missing files. Compare up to 100 filenames and 50 MB in your browser.',
'Did a file change during a handoff?',
'Choose Try example and save the manifest. The files contain apple and pear with no trailing newline. Create a.txt containing apple and b.txt containing Pear. Supply the original JSON and both new files, then run the check. The capital P changes the digest for b.txt.',
'Even a newline changes the digest. Use unique filenames and a trusted baseline. A match checks file bytes only. It cannot confirm that a result was independently reproduced. The saved JSON includes filenames.',
['citation','split']),
('split','train-test-overlap','Split overlap','Check train and test datasets for exact overlap',
'Compare two lists of sample IDs for exact matches, duplicates and train/test overlap. See which distinct test records also occur in training.',
'Which test records also appear in training?',
'The example training list contains alpha, beta, gamma and a second beta. The test list contains delta, beta and alpha. Two of three distinct test IDs occur in training, or 66.7%. The repeated beta in training counts once toward overlap.',
'Use one stable ID per line in both lists. The tool trims surrounding whitespace and preserves case. Different IDs can refer to the same underlying content, so zero matches cannot rule out every kind of leakage.',
['compare','coverage']),
('compare','mcnemar-test','Paired model comparison','Exact McNemar test for paired model scores',
'Compare two models on the same examples with a paired CSV. See agreement, disagreements, excluded rows and the exact two-sided McNemar p-value.',
'Which examples changed the comparison?',
'Choose Try example. Four rows have both scores. A alone is correct twice and B alone once. Both get one row right. The fifth row contains NA and is excluded. A leads by 25 percentage points on the four complete pairs, with an exact two-sided p-value of 1.',
'Use a unique ID for each independent pair. The test doubles the smaller binomial tail, capped at 1, for up to 1,000 disagreements. Related observations from the same source may need a grouped analysis. The tool makes no multiple-testing adjustment.',
['coverage','split']),
('jobs','job-listing-history','Job listing history','Compare job listings by date, location and pay',
'Compare saved job listings in a CSV. Group roles by employer and title, see listing IDs and locations, and follow pay changes across dated snapshots.',
'Is this the same opening you saw last month?',
'Try the sample. The Boston listing A12 appears at 75k, then 78k. A later remote listing B54 shares the same employer and title. The timeline keeps both IDs visible so you can compare the dates and locations before deciding whether to apply.',
'The tool uses only the snapshots you provide. It does not search job boards or determine whether a job is fake. A different ID may represent a separate position. Enter pay consistently or leave it blank.',
['groceries','manifest']),
('groceries','grocery-unit-price-calculator','Grocery Time Machine','Grocery unit price and shrinkflation calculator',
'Compare grocery prices when package sizes change. Calculate the cost of your old basket at current unit prices using sizes and net prices in US dollars.',
'Did the smaller bag actually save money?',
'The sample oats drop from $4.00 for 500 g to $3.80 for 400 g. Multiply $3.80 by 500 and divide by 400. The old quantity now costs $4.75, an increase of 18.75% despite the lower sticker price.',
'Use matching units on each row and enter prices after discounts. The basket holds quantities constant. Your checkout total can differ if you have to buy whole packages. This measures your selected items only.',
['jobs','coverage'])]

brand='<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#103d39"/><path d="M6 10h20m-20 6h20m-20 6h20" stroke="white" stroke-width="2"/><path d="M12 7v6m9 0v6m-6 0v6" stroke="#acf48b" stroke-width="4"/></svg>Research Toolbox'
csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src data: blob:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">'
def metadata(title,desc,url,image,schema):
    pairs={'description':desc,'robots':'index, follow, max-image-preview:large','author':'Sunny Chokshi',
           'og:type':'website','og:title':title,'og:description':desc,'og:url':url,'og:image':image,
           'og:image:width':'1200','og:image:height':'630','og:image:alt':title,'og:site_name':'Sunny Chokshi',
           'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':title}
    tags=[f'<title>{esc(title)}</title>',f'<link rel="canonical" href="{url}">']
    for key,value in pairs.items():
        attr='property' if key.startswith('og:') else 'name'
        tags.append(f'<meta {attr}="{key}" content="{esc(value)}">')
    schema.update({'@context':'https://schema.org','name':title.split(' | ')[0],'url':url,'description':desc,'author':author,'image':image,'inLanguage':'en'})
    tags.append('<script type="application/ld+json">'+json.dumps(schema,ensure_ascii=False).replace('<',r'\u003c')+'</script>')
    return '\n'.join(tags)
pages={t[0]:t[1]+'.html' for t in tools}
names={t[0]:t[2] for t in tools}
def build():
    header=f'<header><div class="wrap top"><a class="brand" href="./">{brand}</a><a class="dash" href="{site}research-overview.html">Research dashboard ↗</a><span class="privacy">● &nbsp; Runs on this device</span></div></header>'
    footer=f'''<footer class="wrap"><div class="links"><a href="{site}">Sunny Chokshi</a><a href="{repo}">Source code</a><a href="https://doi.org/10.5281/zenodo.25247048">Cite this release</a><a href="{repo}/releases/download/v0.1.0/research-toolbox.html">Offline edition</a><a href="{repo}/issues/new?template=use-report.yml">Give feedback</a></div>0.1.0 preview · Local processing, no analytics. Review exports before sharing.</footer>'''
    def render(key,title,desc,body,info,schema):
        slug=pages.get(key,'')
        meta=metadata(title,desc,base+slug,base+'cards/'+key+'.png',schema)
        doc=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{csp}
{meta}
<link rel="stylesheet" href="style.css"></head>
<body data-tool="{key}">{header}
<main class="wrap" id="main">{body}<noscript>Enable JavaScript to run the tools. The examples and guides below are available without JavaScript.</noscript></main>
{info}
{footer}
<script src="tools.js"></script><script src="app.js"></script></body></html>
'''
        (root/(slug or 'index.html')).write_text(doc,encoding='utf8')
    items=[];cards=[]
    for pos,(key,slug,name,title,desc,q,ex,limit,related) in enumerate(tools,1):
        link=pages[key]
        items.append({'@type':'ListItem','position':pos,'url':base+link,'name':name})
        cards.append(f'<a class="tile" data-route="{key}" href="{link}"><h2>{name}</h2><p>{esc(desc)}</p></a>')
        more=''.join(f'<a href="{pages[k]}">{names[k]} ↗</a>' for k in related)
        intro=f'<a class="back" href="./">← All tools</a><h1>{name}</h1><p>{esc(desc)}</p>'
        info=f'''<article id="guide" class="wrap guide"><div><span class="tag">Worked example</span><h2>{esc(q)}</h2><p>{esc(ex)}</p></div>
<aside><h3>Reading the result</h3><p>{esc(limit)}</p><div class="links">{more}</div></aside></article>'''
        render(key,title+' | Research Toolbox',desc,intro,info,{'@type':'WebApplication','operatingSystem':'Any','applicationCategory':'UtilitiesApplication','isAccessibleForFree':True,'isPartOf':{'@type':'CollectionPage','url':base},'offers':{'@type':'Offer','price':'0','priceCurrency':'USD'}})
    intro='''<div class="hero"><div><h1>Research Toolbox</h1><p>Ten free browser tools for AI conversations, research data and everyday comparisons. Choose a tool and try its fictional example.</p></div></div><div class="grid">'''+''.join(cards)+'</div>'
    render('home','Research Toolbox | 10 free browser tools by Sunny Chokshi','Review AI chats, compare model scores, check dataset overlap, verify files and track price changes. Ten free tools run locally in your browser without sign-in.',intro,'',{'@type':'CollectionPage','mainEntity':{'@type':'ItemList','itemListElement':items}})
    tree=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for suffix in ['',*pages.values()]:
        ET.SubElement(ET.SubElement(tree,'url'),'loc').text=base+suffix
    ET.indent(tree)
    ET.ElementTree(tree).write(root/'sitemap.xml',encoding='utf-8',xml_declaration=True)
if __name__=='__main__':build()
