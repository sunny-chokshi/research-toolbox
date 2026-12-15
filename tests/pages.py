"""Check static discovery even when JavaScript is unavailable."""
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET
import json
root=Path(__file__).resolve().parents[1]
base='https://sunny-chokshi.github.io/research-toolbox/'
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags={}; self.hrefs=[]; self.schema=[]; self.active=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta':self.tags[a.get('name',a.get('property'))]=a.get('content')
        if tag=='link' and a.get('rel')=='canonical':self.tags['canonical']=a['href']
        if tag=='a':self.hrefs.append(a.get('href'))
        if tag=='script':self.active=a.get('type')=='application/ld+json'
    def handle_endtag(self,tag):
        if tag=='script':self.active=False
    def handle_data(self,d):
        if self.active:self.schema.append(json.loads(d))
urls=[i.text for i in ET.parse(root/'sitemap.xml').iterfind('.//{*}loc')]
assert len(set(urls))==len(urls)==11 and urls[0]==base
descs=set()
for url in urls:
    p=Page();p.feed((root/(url.removeprefix(base) or 'index.html')).read_text())
    assert p.tags['canonical']==p.tags['og:url']==p.schema[0]['url']==url
    assert 'noindex' not in p.tags['robots']
    assert p.tags['description']==p.tags['og:description']==p.tags['twitter:description']==p.schema[0]['description']
    assert (root/p.tags['og:image'].removeprefix(base)).is_file()
    descs.add(p.tags['description'])
    if url==base:assert all(i.removeprefix(base) in p.hrefs for i in urls[1:])
    else:assert './' in p.hrefs and p.schema[0]['@type']=='WebApplication'
assert len(descs)==11
print('11 static pages and preview references verified')
