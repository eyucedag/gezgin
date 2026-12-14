"""Writes docs/photo-candidates.json for photoless OSM suggestions using every Wikimedia hint tag
(wikidata, wikimedia_commons File:/Category:, wikipedia, image). Usage: python3 -I scripts/photo_candidates_all.py <geojson>..."""
import json,sys,os,urllib.request,re
REF=os.environ['SUPABASE_PROJECT_REF'];TOK=os.environ['SUPABASE_ACCESS_TOKEN']
r=urllib.request.Request(f'https://api.supabase.com/v1/projects/{REF}/database/query',json.dumps({'query':"select s.id,s.source_url from place_submissions s where source_name like 'OpenStreetMap%' and status in ('pending_review','in_review') and not exists(select 1 from place_photos p where p.submission_id=s.id)"}).encode(),{'Authorization':'Bearer '+TOK,'Content-Type':'application/json'})
sub={x['source_url'].replace('https://www.openstreetmap.org/',''):x['id'] for x in json.load(urllib.request.urlopen(r,timeout=120))}
out={}
for f in sys.argv[1:]:
    for x in json.load(open(f))['features']:
        i=x['id'];p=x['properties']
        if i not in sub or sub[i] in out: continue
        c={'sid':sub[i],'name':p.get('name:tr') or p.get('name')}
        wc=p.get('wikimedia_commons','');img=p.get('image','')
        if p.get('wikidata'): c['q']=p['wikidata']
        if wc.startswith('File:'): c['file']=wc
        if wc.startswith('Category:'): c['cat']=wc
        m=re.search(r'commons\.wikimedia\.org/wiki/(File:[^?#]+)',img)
        if m and 'file' not in c: c['file']=requests_unquote(m.group(1)) if False else __import__('urllib.parse').parse.unquote(m.group(1))
        if p.get('wikipedia'): c['wp']=p['wikipedia']
        if len(c)>2: out[sub[i]]=c
json.dump(list(out.values()),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','docs','photo-candidates.json'),'w'),ensure_ascii=False,indent=0)
print(len(out),'candidates')
