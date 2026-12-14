#!/usr/bin/env python3
"""Places Excel tool (script-only; openpyxl is NOT an app dependency).

  python3 scripts/places_xlsx.py template <catalog.json> <out.xlsx>
  python3 scripts/places_xlsx.py check    <catalog.json> <filled.xlsx>          # validation + duplicate check
  python3 scripts/places_xlsx.py import   <catalog.json> <filled.xlsx>          # inserts as pending_review

catalog.json: node --experimental-strip-types scripts/dump-catalog.mjs > catalog.json
check/import need SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN (same as supabase/scripts).
"""
import json, os, sys, urllib.request
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

BASE = ['Ad', 'Alt kategori', 'Enlem', 'Boylam', 'Açıklama', 'Kaynak türü', 'Kaynak adı', 'Kaynak bağlantısı (https)']
ATTR_ORDER = ['fee', 'vehicle_access', 'internet', 'caravan_suitable', 'season', 'opening_hours', 'phone',
              'amenity_electricity', 'amenity_water', 'amenity_toilet', 'amenity_shower', 'amenity_hot_water',
              'amenity_laundry', 'amenity_kitchen', 'amenity_dump_station']
YES = 'X'
YES_WORDS = {'x', '✓', '✔', 'evet'}

def load(cat_path):
    c = json.load(open(cat_path, encoding='utf-8'))
    attrs = {a['key']: a for a in c['attributes']}
    cols = BASE + [attrs[k]['label'] if attrs[k]['type'] != 'boolean' or not k.startswith('amenity_') else attrs[k]['label'] for k in ATTR_ORDER]
    return c, attrs, cols

def template(cat_path, out):
    c, attrs, cols = load(cat_path)
    wb = Workbook(); ws = wb.active; ws.title = 'Yerler'
    ls = wb.create_sheet('Listeler'); info = wb.create_sheet('Açıklama', 0)
    for i, line in enumerate([
        'Gezgin — yer içe aktarma şablonu',
        'Her satır bir yerdir. Kayıtlar doğrudan yayınlanmaz; yönetici onayına düşer.',
        'Zorunlu: Ad, Alt kategori, Enlem, Boylam, Kaynak türü, Kaynak adı.',
        'Enlem/Boylam ondalık derece olsun (örn. 36.8541 ve 30.7654; virgül yerine nokta ya da virgül ikisi de kabul).',
        'Alt kategori ve Kaynak türü listeden seçilir. Olanak sütunlarında (elektrik, su, tuvalet…) varsa X işareti koyun, yoksa/bilinmiyorsa boş bırakın.',
        'Seçtiğiniz alt kategoriye uymayan özellik hücreleri otomatik griye döner; oraya bir şey yazmayın (uygulamadaki formla aynı kural).',
        'Bir alt kategoriye uymayan özellik doldurulursa (örn. tuvalete "Karavana uygun") satır reddedilir.',
        'Kaynak: kendi gözleminiz için "Yerinde ziyaret", internetten bulduysanız ilgili sitenin adını yazın. Başkasının metnini/fotoğrafını kopyalamayın.',
        'Suyun içilebilirliği hakkında hiçbir bilgi girilmez.',
        'Not: Gri satırlar örnektir; yüklemeden önce silin.'], 1):
        info.cell(i, 1, line)
    info['A1'].font = Font(bold=True, size=14); info.column_dimensions['A'].width = 120
    for j, h in enumerate(cols, 1):
        cell = ws.cell(1, j, h); cell.font = Font(bold=True, color='FFFFFF'); cell.fill = PatternFill('solid', fgColor='2F6B4F')
        cell.alignment = Alignment(wrap_text=True, vertical='center'); ws.column_dimensions[cell.column_letter].width = 16
    ws.column_dimensions['A'].width = 30; ws.column_dimensions['E'].width = 40; ws.freeze_panes = 'B2'
    subs = [s['label'] for s in c['subcategories']]; kinds = [k['label'] for k in c['sourceKinds']]
    ls.cell(1, 1, 'Alt kategoriler'); ls.cell(1, 2, 'Kaynak türleri'); ls.cell(1, 3, 'X')
    for i, v in enumerate(subs, 2): ls.cell(i, 1, v)
    for i, v in enumerate(kinds, 2): ls.cell(i, 2, v)
    ls.cell(2, 3, YES); ls.column_dimensions['A'].width = 28; ls.column_dimensions['B'].width = 28
    def dv(formula, col):
        d = DataValidation(type='list', formula1=formula, allow_blank=True, showErrorMessage=True); ws.add_data_validation(d)
        d.add(f'{col}2:{col}1000')
    from openpyxl.utils import get_column_letter as L
    dv(f"=Listeler!$A$2:$A${len(subs)+1}", 'B'); dv(f"=Listeler!$B$2:$B${len(kinds)+1}", 'F')
    col_of = {k: L(len(BASE) + 1 + i) for i, k in enumerate(ATTR_ORDER)}
    r = 1 + 0
    row = 2 + 0
    for k in ATTR_ORDER:
        a = attrs[k]
        if a['type'] == 'enum':
            opts = [a['optionLabels'][o] for o in a['options']]
            dv('"' + ','.join(opts) + '"', col_of[k])
        elif a['type'] == 'boolean':
            dv('"X,Hayır"' if k == 'caravan_suitable' else '"X"', col_of[k])
    from openpyxl.formatting.rule import FormulaRule
    ap = wb.create_sheet('Uygunluk'); ap.sheet_state = 'hidden'
    ap.cell(1, 1, 'Alt kategori')
    for j, k in enumerate(ATTR_ORDER, 2): ap.cell(1, j, k)
    for i, sc in enumerate(c['subcategories'], 2):
        ap.cell(i, 1, sc['label'])
        for j, k in enumerate(ATTR_ORDER, 2):
            a = attrs[k]; ap.cell(i, j, 1 if (sc['slug'] in a['subcategories'] or sc['category'] in a['categories']) else 0)
    n = len(c['subcategories']) + 1
    grey = PatternFill('solid', bgColor='D9D9D9', fgColor='D9D9D9')
    for j, k in enumerate(ATTR_ORDER, 2):
        col = col_of[k]
        f = f'AND($B2<>"",INDEX(Uygunluk!${L(j)}$2:${L(j)}${n},MATCH($B2,Uygunluk!$A$2:$A${n},0))=0)'
        ws.conditional_formatting.add(f'{col}2:{col}1000', FormulaRule(formula=[f], fill=grey))
    ex = [
        ['ÖRNEK Kamp alanı', 'Kamp alanı', 36.8541, 30.7654, 'Kısa, özgün bir açıklama.', 'Yerinde ziyaret', 'Kendi gözlemim', ''],
        ['ÖRNEK Eczane', 'Eczane', 39.9208, 32.8541, '', 'Açık veri', 'Örnek kaynak', 'https://example.org'],
    ]
    for i, e in enumerate(ex, 2):
        for j, v in enumerate(e, 1): ws.cell(i, j, v).font = Font(color='888888', italic=True)
    wb.save(out); print('yazıldı', out)

def num(v):
    return float(str(v).strip().replace(',', '.'))

def read(cat_path, path):
    c, attrs, cols = load(cat_path)
    sub = {s['label'].casefold(): s for s in c['subcategories']}
    kind = {k['label'].casefold(): k for k in c['sourceKinds']}
    ws = load_workbook(path, data_only=True)['Yerler']
    head = [str(x.value or '').strip() for x in ws[1]]
    idx = {h: i for i, h in enumerate(head)}
    rows, errs = [], []
    for n, r in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        if not any(v not in (None, '') for v in r): continue
        g = lambda h: (str(r[idx[h]]).strip() if h in idx and r[idx[h]] not in (None, '') else '')
        name = g('Ad')
        if name.startswith('ÖRNEK'): continue
        e = []
        if not 2 <= len(name) <= 120: e.append('Ad 2-120 karakter olmalı')
        s = sub.get(g('Alt kategori').casefold())
        if not s: e.append('Alt kategori geçersiz')
        k = kind.get(g('Kaynak türü').casefold())
        if not k: e.append('Kaynak türü geçersiz')
        try:
            lat, lng = num(g('Enlem')), num(g('Boylam'))
            if not (-90 <= lat <= 90 and -180 <= lng <= 180): e.append('Koordinat aralık dışı')
            elif not (35 <= lat <= 43 and 25 <= lng <= 45): e.append('Koordinat Türkiye dışında görünüyor (enlem/boylam ters mi?)')
        except ValueError:
            e.append('Enlem/Boylam sayı değil'); lat = lng = 0
        sn = g('Kaynak adı')
        if not 2 <= len(sn) <= 160: e.append('Kaynak adı 2-160 karakter olmalı')
        url = g('Kaynak bağlantısı (https)')
        if url and (not url.startswith('https://') or len(url) > 500): e.append('Bağlantı https:// ile başlamalı')
        desc = g('Açıklama')
        if len(desc) > 2000: e.append('Açıklama çok uzun')
        at = {}
        if s:
            allowed = {a['key'] for a in c['attributes'] if s['slug'] in a['subcategories'] or s['category'] in a['categories']}
            for key in ATTR_ORDER:
                a = attrs[key]; v = g(a['label'])
                if not v: continue
                if key not in allowed: e.append(f'"{a["label"]}" bu alt kategoride kullanılamaz'); continue
                if a['type'] == 'enum':
                    inv = {lb.casefold(): o for o, lb in a['optionLabels'].items()}
                    if v.casefold() in inv: at[key] = inv[v.casefold()]
                    else: e.append(f'"{a["label"]}" değeri geçersiz: {v}')
                elif a['type'] == 'boolean':
                    if v.casefold() in YES_WORDS: at[key] = True
                    elif v.casefold() == 'hayır' and key == 'caravan_suitable': at[key] = False
                    else: e.append(f'"{a["label"]}" için X işareti kullanın')
                else:
                    if len(v) > a.get('maxLength', 120): e.append(f'"{a["label"]}" çok uzun')
                    else: at[key] = v
            if k and k['official'] is False:
                for key, val in at.items():
                    if val in (attrs[key].get('officialOnlyValues') or []): e.append(f'"{attrs[key]["label"]}" değeri resmî kaynak ister')
        if e: errs.append((n, name, e))
        else: rows.append(dict(row=n, name=name, sub=s['slug'], lat=lat, lng=lng, desc=desc, kind=k['slug'], sname=sn, url=url, attrs=at))
    return rows, errs

def q(s): return "'" + s.replace("'", "''") + "'"

def sql_api(query):
    ref, tok = os.environ['SUPABASE_PROJECT_REF'], os.environ['SUPABASE_ACCESS_TOKEN']
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/database/query', json.dumps({'query': query}).encode(),
                                 {'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json', 'User-Agent': 'gezgin-import'})
    return json.load(urllib.request.urlopen(req))

def dups(rows):
    out = {}
    for r in rows:
        res = sql_api(f"select name, distance_m from public.find_duplicate_candidates({r['lng']}, {r['lat']}, {q(r['sub'])}, {q(r['name'])})")
        if res: out[r['row']] = res
    return out

def main():
    cmd, cat, path = sys.argv[1:4]
    if cmd == 'template': return template(cat, path)
    rows, errs = read(cat, path)
    print(f'{len(rows)} geçerli satır, {len(errs)} hatalı satır')
    for n, name, e in errs: print(f'  satır {n} ({name}): ' + '; '.join(e))
    if os.environ.get('SUPABASE_ACCESS_TOKEN'):
        d = dups(rows)
        for n, v in d.items(): print(f'  satır {n}: olası mükerrer -> ' + ', '.join(f"{x['name']} ({x['distance_m']} m)" for x in v))
    if cmd == 'import':
        if errs: sys.exit('Hatalı satırlar var; önce düzeltin.')
        vals = ',\n'.join(
            f"({q(r['name'])}, {q(r['sub'])}, {q(r['desc'])}, extensions.st_setsrid(extensions.st_makepoint({r['lng']}, {r['lat']}), 4326)::extensions.geography, "
            f"{q(json.dumps(r['attrs'], ensure_ascii=False))}::jsonb, {q(r['kind'])}::public.source_kind, {q(r['sname'])}, {q(r['url']) if r['url'] else 'null'})" for r in rows)
        sql_api("insert into public.place_submissions (name, subcategory, description, location, attributes, source_kind, source_name, source_url) values\n" + vals)
        print(f'{len(rows)} kayıt yönetici onayına eklendi.')

if __name__ == '__main__': main()
