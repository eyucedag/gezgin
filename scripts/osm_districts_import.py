#!/usr/bin/env python3
"""Imports OSM district boundaries (Overpass GeoJSON) into public.admin_districts.
Usage: SUPABASE_PROJECT_REF=... SUPABASE_ACCESS_TOKEN=... python3 -I scripts/osm_districts_import.py <geojson>
Only polygon features with boundary=administrative and admin_level=6 are used. Geometry is simplified (~50 m)."""
import json, os, sys, urllib.request

ref, tok = os.environ['SUPABASE_PROJECT_REF'], os.environ['SUPABASE_ACCESS_TOKEN']

def sql(q):
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/database/query',
        json.dumps({'query': q}).encode(), {'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req, timeout=120))

n = 0
for f in json.load(open(sys.argv[1]))['features']:
    p, g = f.get('properties', {}), f['geometry']
    tags = p.get('tags', p)
    if g['type'] not in ('Polygon', 'MultiPolygon') or tags.get('admin_level') != '6' or tags.get('boundary') != 'administrative':
        continue
    name = tags.get('name:tr') or tags.get('name')
    oid = int(str(f.get('id') or p.get('id')).split('/')[-1])
    gj = json.dumps(g).replace("'", "''")
    nm = name.replace("'", "''")
    sql(f"insert into public.admin_districts(osm_id,name_tr,geom) values ({oid},'{nm}',"
        f"extensions.st_multi(extensions.st_makevalid(extensions.st_simplifypreservetopology(extensions.st_setsrid(extensions.st_geomfromgeojson('{gj}'),4326),0.0005)))) "
        f"on conflict (osm_id) do update set name_tr=excluded.name_tr, geom=excluded.geom")
    n += 1
print('imported', n)
