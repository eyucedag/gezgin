#!/usr/bin/env python3
"""OSM Overpass GeoJSON -> filled places Excel (script-only; openpyxl is NOT an app dependency).

  python3 scripts/osm_to_xlsx.py <catalog.json> <template.xlsx> <export.geojson> <out.xlsx> [known_ids.txt]

Then validate/import re, with scripts/places_xlsx.py (check / import). known_ids.txt: one OSM id per line (node/123) to skip.
Only open data is used (OpenStreetMap, ODbL); the source name credits the contributors.
"""
import json, math, re, sys
from openpyxl import load_workbook
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from places_xlsx import columns

def closed(p):
    """True for permanently closed / abandoned / demolished objects (OSM lifecycle tags)."""
    for k, v in p.items():
        if k.split(':')[0] in ('disused', 'abandoned', 'razed', 'demolished'): return True
        if k in ('disused', 'abandoned', 'demolished') and v == 'yes': return True
    if p.get('opening_hours') == 'off' or p.get('operational_status') in ('closed', 'abandoned'): return True
    n = (p.get('name') or '').casefold()
    return 'kalıcı olarak kapa' in n or 'permanently closed' in n or '(closed)' in n

def rule(p):
    """-> (category, subcategory) or None."""
    t = lambda k: p.get(k)
    if t('tourism') in ('camp_site',): return 'accommodation', 'campsite'
    if t('tourism') == 'caravan_site': return 'accommodation', 'caravan_park'
    if t('tourism') in ('alpine_hut', 'wilderness_hut'): return 'accommodation', 'other_accommodation'
    if t('tourism') == 'hostel': return 'accommodation', 'lodging'
    if t('amenity') == 'drinking_water': return 'travel_needs', 'water'
    if t('amenity') == 'shower': return 'travel_needs', 'shower'
    if t('amenity') == 'toilets': return 'travel_needs', 'toilet'
    if t('amenity') == 'charging_station': return 'travel_needs', 'power'
    wd = bool(p.get('wikidata') or p.get('wikimedia_commons'))
    if t('natural') == 'peak': return 'nature', 'summit'
    if t('natural') == 'hill': return 'nature', 'summit'
    if t('amenity') in ('fountain',) and t('drinking_water') == 'yes': return 'travel_needs', 'water'
    if t('natural') == 'spring': return 'travel_needs', 'water'
    if t('natural') == 'water' and t('water') in ('lake', 'reservoir', 'pond'): return 'nature', 'lake'
    if t('waterway') == 'waterfall': return 'nature', 'waterfall'
    if t('route') == 'hiking': return 'nature', 'hiking_trail'
    if t('natural') == 'wood' or t('landuse') == 'forest': return 'nature', 'forest_park'
    if t('boundary') == 'protected_area' or t('leisure') == 'nature_reserve': return 'nature', 'national_park'
    if t('tourism') == 'museum': return 'culture', 'museum'
    if t('tourism') == 'viewpoint': return 'nature', 'viewpoint'
    if t('tourism') in ('gallery', 'attraction'): return 'culture', 'cultural_site'
    if t('leisure') == 'garden' and t('garden:type') in ('botanical', 'botanical_garden'): return 'nature', 'nature_experience'
    if t('tourism') in ('zoo', 'theme_park', 'aquarium'): return 'culture', 'other_culture'
    h = t('historic')
    if h in ('ruins', 'archaeological_site'): return 'culture', 'archaeological_site'
    if h: return 'culture', 'historic_building'
    notable = bool(p.get('wikimedia_commons') or p.get('heritage') or p.get('tourism'))  # plain neighbourhood mosques are skipped
    if wd and notable and (t('building') in ('mosque', 'church', 'synagogue', 'cathedral') or t('amenity') == 'place_of_worship'): return 'culture', 'historic_building'
    if wd and t('amenity') == 'public_bath': return 'culture', 'historic_building'
    if wd and t('amenity') == 'marketplace': return 'culture', 'local_market'
    if wd and t('amenity') in ('theatre', 'library'): return 'culture', 'cultural_site'
    if wd and t('man_made') == 'lighthouse': return 'culture', 'historic_building'
    if wd and t('man_made') in ('tower', 'bridge'): return 'culture', 'cultural_site'
    n = t('natural')
    if n == 'beach': return 'nature', 'beach'
    if n == 'cave_entrance': return 'nature', 'cave'
    if n == 'waterfall': return 'nature', 'waterfall'
    if n == 'bay': return 'nature', 'beach'
    if n == 'cape': return 'nature', 'viewpoint'
    if t('boundary') == 'national_park': return 'nature', 'national_park'
    if t('leisure') == 'nature_reserve' and wd: return 'nature', 'national_park'
    if t('leisure') in ('park', 'garden') and wd: return 'nature', 'forest_park'
    if t('landuse') == 'forest' and wd: return 'nature', 'forest_park'
    if t('amenity') == 'sanitary_dump_station': return 'travel_needs', 'waste'
    if t('amenity') == 'laundry': return 'travel_needs', 'hygiene'
    if t('route') == 'bicycle': return 'nature', 'cycling_route'
    if t('route') == 'foot' and (t('name') or t('ref')): return 'nature', 'trekking'
    if t('craft') and (t('name') and (wd or t('tourism'))): return 'culture', 'crafts'
    if t('shop') == 'craft' and t('name') and wd: return 'culture', 'crafts'
    return None

def point(g):
    cs = []
    def walk(x):
        if x and isinstance(x[0], (int, float)): cs.append(x)
        else:
            for y in x: walk(y)
    walk(g['coordinates'])
    return (sum(c[1] for c in cs) / len(cs), sum(c[0] for c in cs) / len(cs))

def dist(a, b):
    return math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 111000 * math.cos(math.radians(a[0])))

def main():
    cat, tpl, src, out = sys.argv[1:5]
    known = set(open(sys.argv[5]).read().split()) if len(sys.argv) > 5 else set()
    c = json.load(open(cat, encoding='utf-8'))
    feats = json.load(open(src, encoding='utf-8'))['features']
    rows, seen = {}, []
    for f in feats:
        p = f['properties']; fid = f.get('id') or f"{p.get('@type', 'node')}/{p.get('@id', '')}"
        if fid in known: continue
        if closed(p): continue
        r = rule(p)
        name = (p.get('name:tr') or p.get('name') or '').strip()
        FALLBACK = {'water': 'Çeşme', 'waterfall': 'Şelale', 'cave': 'Mağara'}  # the app says nothing about drinkability
        if not name and r and r[1] in FALLBACK: name = FALLBACK[r[1]]
        if not r or not 2 <= len(name) <= 120: continue
        if r[1] == 'lodging' and re.search(r'yurdu|yurt\b|dormitor|student', name, re.I): continue  # owner: no dormitories
        if r[1] == 'lodging' and any('\u0600' <= c <= '\u06ff' for c in name): continue  # owner: no Arabic-script hostels
        pt = point(f['geometry'])
        if any(n.casefold() == name.casefold() and dist(pt, q) < 150 for n, q in seen): continue
        seen.append((name, pt))
        rows.setdefault(r[0], []).append((name, pt, r[1], fid, bool(p.get('wikidata') or p.get('wikimedia_commons'))))
    wb = load_workbook(tpl)
    labels = {x['slug']: x['label'][:31] for x in c['categories']}
    for slug, items in rows.items():
        ws = wb[labels[slug]]; cols = columns(c, slug)
        idx = {(kind, ref): j for j, (g, lb, kind, ref) in enumerate(cols, 1)}
        for i, (name, pt, sub, fid, _) in enumerate(items, 3):
            ws.cell(i, idx[('text', 'name')], name)
            ws.cell(i, idx[('text', 'lat')], round(pt[0], 6)); ws.cell(i, idx[('text', 'lng')], round(pt[1], 6))
            ws.cell(i, idx[('sub', sub)], 'X'); ws.cell(i, idx[('src', 'open_data')], 'X')
            ws.cell(i, idx[('text', 'sname')], 'OpenStreetMap katkıcıları')
            ws.cell(i, idx[('text', 'url')], 'https://www.openstreetmap.org/' + fid)
            ws.cell(i, idx[('sens', 'public')], 'X')
    wb.save(out)
    for slug, items in rows.items(): print(slug, len(items), 'wikidata/commons:', sum(1 for x in items if x[4]))
    print('toplam', sum(len(v) for v in rows.values()))

if __name__ == '__main__': main()
