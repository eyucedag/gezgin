"""Writes docs/photo-candidates.json: pending OSM-import suggestions with a Wikidata id and no photo yet.
Usage: SUPABASE_PROJECT_REF=... SUPABASE_ACCESS_TOKEN=... python3 -I scripts/photo_candidates.py <overpass.geojson> [max_priority=3]
Priority: 0 museum/archaeological/viewpoint, 1 beach/cave/waterfall/national park, 2 historic/tourism, 3 other."""
import json,sys,os,urllib.request
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import osm_to_xlsx as m
REF=os.environ['SUPABASE_PROJECT_REF'];TOK=os.environ['SUPABASE_ACCESS_TOKEN']
def sql(q):
    r=urllib.request.Request(f'https://api.supabase.com/v1/projects/{REF}/database/query',json.dumps({'query':q}).encode(),{'Authorization':'Bearer '+TOK,'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(r,timeout=120))
GOOD={'museum','archaeological_site','viewpoint','historic_building','cultural_site','other_culture','beach','cave','waterfall','national_park'}
maxprio=int(sys.argv[2]) if len(sys.argv)>2 else 3
cand={}
for f in json.load(open(sys.argv[1]))['features']:
    p=f['properties']
    if not p.get('wikidata'): continue
    r=m.rule(p)
    if not r or r[1] not in GOOD or m.closed(p): continue
    prio={'museum':0,'archaeological_site':0,'viewpoint':0,'beach':1,'cave':1,'waterfall':1,'national_park':1}.get(r[1],2 if p.get('historic') or p.get('tourism') else 3)
    if prio<=maxprio: cand[f['id']]=(prio,p['wikidata'],p.get('name:tr') or p.get('name'))
sub={r['source_url'].replace('https://www.openstreetmap.org/',''):r['id'] for r in sql("select id,source_url from place_submissions where source_name like 'OpenStreetMap%' and status='pending_review'")}
have={r['submission_id'] for r in sql("select distinct submission_id from place_photos where submission_id is not null")}
out=[{'sid':sub[i],'q':v[1],'name':v[2]} for i,v in sorted(cand.items(),key=lambda kv:kv[1][0]) if i in sub and sub[i] not in have]
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','docs','photo-candidates.json'),'w'),ensure_ascii=False,indent=0)
print(len(out),'candidates')
