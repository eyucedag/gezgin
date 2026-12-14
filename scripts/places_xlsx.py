#!/usr/bin/env python3
"""Places Excel tool (script-only; openpyxl is NOT an app dependency).

  python3 scripts/places_xlsx.py template <catalog.json> <out.xlsx>
  python3 scripts/places_xlsx.py check    <catalog.json> <filled.xlsx>   # validation (+ duplicate check with a token)
  python3 scripts/places_xlsx.py import   <catalog.json> <filled.xlsx>   # inserts as pending_review

Layout mirrors the app's place form: every choice is its own column, marked with X.
Row 1 = column header, data from row 2.
catalog.json: node --experimental-strip-types scripts/dump-catalog.mjs > catalog.json
check (duplicates) / import need SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN.
"""
import json, os, sys, urllib.request
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as L
from openpyxl.formatting.rule import FormulaRule

EXTRA_MAX = 4
YES = {'x', '✓', '✔', 'evet'}
SENS = [('public', 'Tam konum'), ('approximate', 'Yaklaşık (~1 km)')]
G_NAME, G_COORD, G_SUB, G_SRC, G_SENS = 'Yer adı', 'Konum', 'Alt kategori', 'Bilgi kaynağı türü', 'Konum paylaşımı'
G_DESC, G_SNAME, G_URL = 'Açıklama', 'Kaynak adı', 'Kaynak bağlantısı (https)'

def columns(c, cat=None):
    """List of (group, label, kind, ref): kind in text|sub|opt|bool|src|sens."""
    cols = [(G_NAME, 'Yer adı', 'text', 'name'), (G_COORD, 'Enlem', 'text', 'lat'), (G_COORD, 'Boylam', 'text', 'lng')]
    cat_label = {x['slug']: x['label'] for x in c['categories']}
    subs_here = [s for s in c['subcategories'] if cat is None or s['category'] == cat]
    for s in subs_here:
        cols.append((f"{G_SUB} — {cat_label[s['category']]}", s['label'], 'sub', s['slug']))
    for a in sorted(c['attributes'], key=lambda a: a['sort']):
        if not any(s['slug'] in a['subcategories'] or s['category'] in a['categories'] for s in subs_here): continue
        if a['type'] == 'enum':
            for o in a['options']:
                cols.append((a['label'], f"{a['label']}: {a['optionLabels'][o]}", 'opt', (a['key'], o)))
        elif a['type'] == 'boolean':
            if a['key'] == 'caravan_suitable':
                cols += [(a['label'], f"{a['label']}: Evet", 'bool', (a['key'], True)), (a['label'], f"{a['label']}: Hayır", 'bool', (a['key'], False))]
            else:
                cols.append(('Olanaklar', a['label'], 'bool', (a['key'], True)))
        else:
            cols.append((a['label'], a['label'], 'text', a['key']))
    cols.append((G_DESC, G_DESC, 'text', 'desc'))
    for k in c['sourceKinds']: cols.append((G_SRC, f"Kaynak: {k['label']}", 'src', k['slug']))
    cols += [(G_SNAME, G_SNAME, 'text', 'sname'), (G_URL, G_URL, 'text', 'url')]
    for v, lb in SENS: cols.append((G_SENS, f'Konum: {lb}', 'sens', v))
    return cols

def template(cat, out):
    c = json.load(open(cat, encoding='utf-8'))
    attrs = {a['key']: a for a in c['attributes']}
    wb = Workbook(); info = wb.active; info.title = 'Açıklama'
    for i, line in enumerate([
        'Gezgin — yer içe aktarma şablonu (uygulamadaki ekleme formuyla aynı sıra)',
        'Her satır bir yerdir; kayıtlar yönetici onayına düşer. Fotoğraf gerekmez.',
        'Seçenekler ayrı sütundur (başlıkta grup adı yazar, örn. "Ücret: Ücretsiz"): seçtiğiniz kutuya X yazın (uygulamada dokunduğunuz seçenek gibi).',
        'Alt kategori: en az 1 X. Birden fazla X varsa soldaki ana kategori, diğerleri ek kategori olur (en çok 1+4).',
        'Ücret, araçla erişim, internet, karavan ve bilgi kaynağı türünde en fazla bir seçenek işaretlenir. Konum paylaşımı boşsa "Tam konum" sayılır.',
        'Olanaklar (elektrik, su, tuvalet…) için varsa X; yoksa/bilinmiyorsa boş.',
        'Her kategorinin kendi sayfası var: yerin kategorisine ait sayfaya girin; yalnızca o kategoriye uyan sütunlar vardır. Başka kategoriden ek alt kategori eklenemez.',
        'Seçili alt kategoriye uymayan özellik sütunları otomatik gri olur; oraya yazmayın (satır reddedilir).',
        'Enlem/Boylam ondalık derece (36.8541 / 30.7654). Kaynak adı zorunlu: yerinde gördüyseniz "Yerinde ziyaret" işaretleyip kendi adınızı/notunuzu yazın; başkasının metnini kopyalamayın.',
        'Suyun içilebilirliği hakkında hiçbir bilgi girilmez. "ÖRNEK" satırı yüklemede atlanır.'], 1):
        info.cell(i, 1, line)
    info['A1'].font = Font(bold=True, size=14); info.column_dimensions['A'].width = 140
    for cg in c['categories']:
        cols = columns(c, cg['slug']); ws = wb.create_sheet(cg['label'][:31])
        palette = ['2F6B4F', '3C7F8C', '7A5C99', 'A66B2B']
        seen = {}
        for j, (g, lb, kind, ref) in enumerate(cols, 1):
            seen.setdefault(g, len(seen))
            fill = PatternFill('solid', fgColor=palette[seen[g] % 4])
            cell = ws.cell(1, j, lb); cell.font = Font(bold=True, color='FFFFFF'); cell.fill = fill
            cell.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center', text_rotation=0)
        rot = [len(lb) for g, lb, kind, ref in cols if kind in ('sub', 'opt', 'bool', 'src', 'sens')]
        ws.row_dimensions[1].height = 62
        for j, (g, lb, kind, ref) in enumerate(cols, 1):
            if kind == 'text': ws.column_dimensions[L(j)].width = 10 if ref in ('lat', 'lng') else 18
            else: ws.column_dimensions[L(j)].width = 14
            if kind != 'text':
                for r in range(2, 301): ws.cell(r, j).alignment = Alignment(horizontal='center')
        for k in ('name', 'desc', 'sname', 'url'): ws.column_dimensions[L([x[3] for x in cols].index(k) + 1)].width = 36
        ws.freeze_panes = 'B2'
        # grey out attribute columns that do not apply to any chosen subcategory
        sub_cols = [(j, ref) for j, (g, lb, kind, ref) in enumerate(cols, 1) if kind == 'sub']
        subcat = {s['slug']: s for s in c['subcategories']}
        first, last = L(sub_cols[0][0]), L(sub_cols[-1][0])
        grey = PatternFill('solid', bgColor='D9D9D9', fgColor='D9D9D9')
        for j, (g, lb, kind, ref) in enumerate(cols, 1):
            key = ref[0] if kind in ('opt', 'bool') else (ref if kind == 'text' and ref in attrs else None)
            if not key: continue
            a = attrs[key]
            ok = [L(sj) for sj, s in sub_cols if s in a['subcategories'] or subcat[s]['category'] in a['categories']]
            terms = '+'.join(f'({x}2="X")' for x in ok)
            f = f'AND(COUNTIF(${first}2:${last}2,"X")>0,({terms})=0)'
            ws.conditional_formatting.add(f'{L(j)}2:{L(j)}1000', FormulaRule(formula=[f], fill=grey))
        ex = {'name': 'ÖRNEK Kamp alanı', 'lat': 36.8541, 'lng': 30.7654, 'desc': 'Kısa, özgün bir açıklama.', 'sname': 'Kendi ziyaretim'}
        for j, (g, lb, kind, ref) in enumerate(cols, 1):
            v = ex.get(ref) if kind == 'text' else ('X' if (kind, ref) in (('sub', 'campsite'), ('src', 'site_visit'), ('sens', 'public'), ('opt', ('fee', 'free'))) or (kind == 'bool' and ref in (('amenity_toilet', True), ('amenity_water', True))) else None)
            if v is not None: ws.cell(2, j, v).font = Font(color='888888', italic=True)
    wb.active = 1
    wb.save(out); print('yazıldı', out)

def read(cat, path):
    c = json.load(open(cat, encoding='utf-8'))
    attrs = {a['key']: a for a in c['attributes']}
    subcat = {s['slug']: s for s in c['subcategories']}
    kinds = {k['slug']: k for k in c['sourceKinds']}
    wbk = load_workbook(path, data_only=True)
    rows, errs = [], []
    for cg in c['categories']:
      if cg['label'][:31] not in wbk.sheetnames: continue
      cols = columns(c, cg['slug']); ws = wbk[cg['label'][:31]]
      for n, r in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        if not any(v not in (None, '') for v in r): continue
        cell = lambda j: (str(r[j]).strip() if j < len(r) and r[j] not in (None, '') else '')
        txt, subs, srcs, sens, groups = {}, [], [], [], {}
        e = []
        for j, (g, lb, kind, ref) in enumerate(cols):
            v = cell(j)
            if not v: continue
            if kind == 'text': txt[ref] = v; continue
            if v.casefold() not in YES: e.append(f'"{lb}" sütununda X dışında değer var'); continue
            if kind == 'sub': subs.append(ref)
            elif kind == 'src': srcs.append(ref)
            elif kind == 'sens': sens.append(ref)
            else: groups.setdefault(ref[0], []).append(ref[1])
        name = txt.get('name', '')
        if name.startswith('ÖRNEK'): continue
        if not 2 <= len(name) <= 120: e.append('Ad 2-120 karakter olmalı')
        if not subs: e.append('Alt kategori için X işareti yok')
        if len(subs) > 1 + EXTRA_MAX: e.append(f'En çok {1 + EXTRA_MAX} alt kategori işaretlenebilir')
        if len(srcs) != 1: e.append('Bilgi kaynağı türü için tam bir X gerekli')
        if len(sens) > 1: e.append('Konum paylaşımında tek seçenek işaretlenmeli')
        try:
            lat, lng = [float(txt.get(k, '').replace(',', '.')) for k in ('lat', 'lng')]
            if not (35 <= lat <= 43 and 25 <= lng <= 45): e.append('Koordinat Türkiye dışında görünüyor (enlem/boylam ters mi?)')
        except ValueError:
            e.append('Enlem/Boylam sayı değil'); lat = lng = 0
        sn = txt.get('sname', '')
        if not 2 <= len(sn) <= 160: e.append('Kaynak adı 2-160 karakter olmalı')
        url = txt.get('url', '')
        if url and (not url.startswith('https://') or len(url) > 500): e.append('Bağlantı https:// ile başlamalı')
        if len(txt.get('desc', '')) > 2000: e.append('Açıklama çok uzun')
        at = {}
        allowed = {a['key'] for a in c['attributes'] if any(s in a['subcategories'] or subcat[s]['category'] in a['categories'] for s in subs if s in subcat)}
        for key, vals in groups.items():
            if len(vals) > 1: e.append(f'"{attrs[key]["label"]}" için tek seçenek işaretlenmeli'); continue
            if key not in allowed: e.append(f'"{attrs[key]["label"]}" bu alt kategoride kullanılamaz'); continue
            at[key] = vals[0]
        for key in ('season', 'opening_hours', 'phone'):
            if key in txt:
                if key not in allowed: e.append(f'"{attrs[key]["label"]}" bu alt kategoride kullanılamaz')
                elif len(txt[key]) > attrs[key].get('maxLength', 120): e.append(f'"{attrs[key]["label"]}" çok uzun')
                else: at[key] = txt[key]
        if srcs and not kinds[srcs[0]]['official']:
            for key, val in at.items():
                if str(val) in (attrs[key].get('officialOnlyValues') or []): e.append(f'"{attrs[key]["label"]}" değeri resmî kaynak ister')
        if e: errs.append((f"{cg['label']} {n}", name, e)); continue
        rows.append(dict(row=f"{cg['label']} {n}", name=name, sub=subs[0], extra=subs[1:], lat=lat, lng=lng, desc=txt.get('desc', ''), kind=srcs[0], sname=sn, url=url,
                         sens=sens[0] if sens else 'public', attrs=at))
    return rows, errs

def q(s): return "'" + s.replace("'", "''") + "'"

def sql_api(query):
    ref, tok = os.environ['SUPABASE_PROJECT_REF'], os.environ['SUPABASE_ACCESS_TOKEN']
    req = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/database/query', json.dumps({'query': query}).encode(),
                                 {'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json', 'User-Agent': 'gezgin-import'})
    return json.load(urllib.request.urlopen(req))

def main():
    cmd, cat, path = sys.argv[1:4]
    if cmd == 'template': return template(cat, path)
    rows, errs = read(cat, path)
    print(f'{len(rows)} geçerli satır, {len(errs)} hatalı satır')
    for n, name, e in errs: print(f'  satır {n} ({name}): ' + '; '.join(e))
    if os.environ.get('SUPABASE_ACCESS_TOKEN') and not os.environ.get('SKIP_DUP_CHECK'):
        for r in rows:
            d = sql_api(f"select name, distance_m from public.find_duplicate_candidates({r['lng']}, {r['lat']}, {q(r['sub'])}, {q(r['name'])})")
            if d: print(f"  satır {r['row']}: olası mükerrer -> " + ', '.join(f"{x['name']} ({x['distance_m']} m)" for x in d))
    if cmd == 'import':
        if errs: sys.exit('Hatalı satırlar var; önce düzeltin.')
        for i in range(0, len(rows), 200):
            batch = rows[i:i + 200]
            vals = ',\n'.join(
                f"({q(r['name'])}, {q(r['sub'])}, {q(r['desc'])}, extensions.st_setsrid(extensions.st_makepoint({r['lng']}, {r['lat']}), 4326)::extensions.geography, "
                f"{q(json.dumps(r['attrs'], ensure_ascii=False))}::jsonb, {q(r['kind'])}::public.source_kind, {q(r['sname'])}, {q(r['url']) if r['url'] else 'null'}, "
                f"{q(r['sens'])}::public.place_sensitivity, array[{','.join(q(x) for x in r['extra'])}]::text[])" for r in batch)
            sql_api("insert into public.place_submissions (name, subcategory, description, location, attributes, source_kind, source_name, source_url, sensitivity, extra_subcategories) values\n" + vals)
        print(f'{len(rows)} kayıt yönetici onayına eklendi.')

if __name__ == '__main__': main()
