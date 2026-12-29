"""Makes docs/foods.json from the NEVO download: python3 tools/nevo.py NEVO2025_v9.0.csv
Source: Dutch Food Composition Database, NEVO-online version 2025/9.0, RIVM. License: CC BY 4.0.
Changes: only energy, protein, carbohydrates and fat are kept, abbreviations in names are written out,
and a first guess of a portion is added (that guess is not from NEVO)."""
import csv, json, re, sys, collections
rows = list(csv.reader(open(sys.argv[1], encoding='utf-8-sig'), delimiter='|'))[1:]
num = lambda v: float(v.replace(',', '.') or 0)
num1 = lambda v: (lambda x: int(x) if x == int(x) else x)(round(num(v), 1))
def en(t):
    for a, b in ((r'\bwo\b', 'without'), (r'\bw\b', 'with'), (r'\bexcl\b', 'without'), (r'\bincl\b', 'including'), (r'\bprep\b', 'prepared')): t = re.sub(a, b, t)
    return re.sub(r'\s+', ' ', t).strip()
def nl(t, syn):
    if t.count('-') and syn and len(syn) < 45: t = re.split(r'[/;]', syn)[0]
    for a, b in ((r'\bz\b', 'zonder'), (r'\bm\b', 'met'), (r'\bexcl\b', 'zonder'), (r'\bbereid\b', 'bereid')): t = re.sub(a, b, t)
    return re.sub(r'\s+', ' ', t).strip()
GROUP = {'Bread': 35, 'Eggs': 50, 'Fruits': 100, 'Milk and milk products': 200, 'Cheese': 20, 'Cold meat cuts': 15, 'Savoury bread spreads': 15, 'Fats and oils': 10, 'Sugar, sweets and sweet sauces': 15, 'Non-alcoholic beverages': 200, 'Alcoholic beverages': 150, 'Vegetables': 150, 'Potatoes and tubers': 200, 'Cereal products and types of flour': 50, 'Meat and poultry': 100, 'Fish, crustacean and shellfish': 100, 'Legumes': 100, 'Mixed dishes': 400, 'Soups': 250, 'Savoury sauces': 20, 'Savoury snacks': 30, 'Nuts and seeds': 25, 'Pastry and biscuits': 30, 'Herbs and spices': 2, 'Meat substitutes and dairy substitutes': 100, 'Foods for special nutritional use': 30, 'Miscellaneous foods': 10}
RULE = [(r'^(rolls?|bread rolls?|bun)\b|\brolls?\b|croissant', 50, 'Bread'), (r'^apple\b', 135, 'Fruits'), (r'^banana', 120, 'Fruits'), (r'^(orange|pear)\b', 130, 'Fruits'), (r'^(mandarin|kiwi|plum)', 70, 'Fruits'), (r'dried|raisin|date', 25, 'Fruits'), (r'^(yoghurt|quark|skyr|custard|curd)|yoghurt|quark|skyr|custard', 150, 'Milk and milk products'), (r'creamer|powder', 5, 'Milk and milk products'), (r'cream|coffee', 10, 'Milk and milk products'), (r'^(pasta|macaroni|rice|spaghetti|noodles|couscous|bulgur|quinoa).*(boiled|cooked)|(boiled|cooked)', 200, 'Cereal products and types of flour'), (r'^(coffee|tea)\b(?!.*(creamer|powder))', 150, 'Non-alcoholic beverages'), (r'^beer', 300, 'Alcoholic beverages'), (r'^wine', 125, 'Alcoholic beverages'), (r'spirits|liqueur|whisky|gin|brandy|rum|vodka', 35, 'Alcoholic beverages'), (r'^sugar\b', 4, 'Sugar, sweets and sweet sauces'), (r'croquette|kroket|frikandel|sausage roll|spring roll', 70, 'Savoury snacks'), (r'pie|cake|tart|gateau', 80, 'Pastry and biscuits'), (r'toast|sandwich|roll|bread', 150, 'Mixed dishes'), (r'creamer|powder', 5, 'Non-alcoholic beverages'), (r'drink|milk', 200, 'Meat substitutes and dairy substitutes')]
def portion(name, group):
    for rx, g, gr in RULE:
        if gr == group and re.search(rx, name.lower()): return g
    return GROUP.get(group, 100)
out = []
for x in rows:
    out.append([int(x[3]), en(x[5]), nl(x[4], x[6]), round(num(x[12])), num1(x[14]), num1(x[27]), num1(x[19]), 1 if x[7] == 'per 100ml' else 0, portion(x[5], x[2])] + ([x[4] + ' ' + x[6]] if x[6] else []))
# the last field holds the original Dutch name and synonyms, for searching only
# "av" (average) is only kept where two names would otherwise be the same
bare = lambda t, w: re.sub(r'\s+', ' ', re.sub(rf'\b{w}\b', '', t)).strip()
for i, w, full in ((1, 'av', 'average'), (2, 'gem', 'gemiddeld')):
    n = collections.Counter(bare(r[i], w) for r in out)
    for r in out: r[i] = bare(r[i], w) if n[bare(r[i], w)] == 1 else re.sub(rf'\b{w}\b', full, r[i])
json.dump(out, open('docs/foods.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'foods')
