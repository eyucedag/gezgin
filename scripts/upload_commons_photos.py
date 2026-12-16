"""Uploads the photos downloaded by scripts/commons-photos.mjs to pending OSM-import suggestions that have no photo yet.
Usage: SUPABASE_PROJECT_REF=... SUPABASE_ACCESS_TOKEN=... python3 -I scripts/upload_commons_photos.py <gezgin-photos dir> [only_submission_id]
The service_role key is fetched at run time from the Management API and never printed."""
import json,io,uuid,os,sys,urllib.request,urllib.parse
from PIL import Image
D=sys.argv[1].rstrip('/')+'/'
REF=os.environ['SUPABASE_PROJECT_REF'];TOK=os.environ['SUPABASE_ACCESS_TOKEN']
B=f'https://api.supabase.com/v1/projects/{REF}'
H={'Authorization':'Bearer '+TOK,'Content-Type':'application/json'}
def api(path,body=None):
    return json.load(urllib.request.urlopen(urllib.request.Request(B+path,data=json.dumps(body).encode() if body else None,headers=H),timeout=120))
def sql(q): return api('/database/query',{'query':q})
key=[k['api_key'] for k in api('/api-keys') if k['name']=='service_role'][0]
SU=f'https://{REF}.supabase.co/storage/v1/object/place-photos/'
def put(path,data): urllib.request.urlopen(urllib.request.Request(SU+path,data=data,method='POST',headers={'Authorization':'Bearer '+key,'apikey':key,'Content-Type':'image/jpeg'}),timeout=90).read()
man=json.load(open(D+'manifest.json'))
have={r['submission_id'] for r in sql("select distinct submission_id from place_photos where submission_id is not null")}
pend={r['id'] for r in sql("select id from place_submissions where status in ('pending_review','in_review')")}
ok=0
for sid,m in man.items():
    if (len(sys.argv)>2 and sid!=sys.argv[2]) or 'skip' in m or sid in have or sid not in pend or not os.path.exists(D+sid+'.jpg'): continue
    try: im=Image.open(D+sid+'.jpg').convert('RGB')
    except Exception: continue
    def enc(px):
        c=im.copy();c.thumbnail((px,px));b=io.BytesIO();c.save(b,'JPEG',quality=82);return c.size,b.getvalue()
    (w,h),full=enc(1600);_,th=enc(400)
    base=f'osm-import/{sid}/{uuid.uuid4()}'
    put(base+'.jpg',full);put(base+'_thumb.jpg',th)
    if m.get('source')=='mapillary': src="'https://www.mapillary.com/app/?pKey="+str(int(m['file']))+"'";site='Mapillary'
    else:
        site='Wikimedia Commons'
        src="'https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(m['file'].replace(' ','_'),safe="()!,-._~:@&=+$")+"'" if m.get('file') else 'null'
    cap=f"Fotoğraf: {m['author']}, {m['license']}, {site}"[:200].replace("'","''")
    sql(f"insert into public.place_photos(submission_id,storage_path,thumb_path,width,height,caption,stayed_declared,added_with_place,status,match_unsure,source_url) values ('{sid}','{base}.jpg','{base}_thumb.jpg',{w},{h},'{cap}',false,true,'pending',{'true' if os.environ.get('GEO_PIPE')=='1' or m.get('source')=='mapillary' else 'false'},{src})")
    ok+=1;print('ok',m['name'],flush=True)
print('uploaded',ok)
