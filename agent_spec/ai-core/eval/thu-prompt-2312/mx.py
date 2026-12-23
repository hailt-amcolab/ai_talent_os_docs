import json,glob,re,statistics as st
def load(v,k): return [json.load(open(f)) for f in sorted(glob.glob(f'out/x/x{v}-{k}?.json'))]
tn=lambda e:' '.join(e.get('tools') or [])
txt=lambda e:'\n'.join(r['body'] for r in e.get('replies',[]))
bl=lambda e:[b for r in e.get('replies',[]) for b in r['blocks']]
cd=lambda e:[b['raw'].get('card') or b['kind'] for b in bl(e)]
acts=lambda e:set(a for b in bl(e) for a in (b.get('active') or []))
row=lambda n,f:print(f'{n:58}',*[f'{f(v)!s:>12}' for v in 'ABC'])
def frac(k,t,g): 
    return lambda v:(lambda x:f'{sum(x)}/{len(x)}')([bool(g(L[t],L)) for L in load(v,k)])
print(' '*58,*[f'{x:>12}' for x in 'ABC'])
allE=lambda v:[e for f in glob.glob(f'out/x/x{v}-*.json') for e in json.load(open(f)) if e.get('replies')]
row('replies with bold',lambda v:f"{sum('**' in txt(e) for e in allE(v))}/{len(allE(v))}")
row('replies with list',lambda v:sum(bool(re.search(r'^\s*(-|\d+\.) ',txt(e),re.M)) for e in allE(v)))
row('median chars, talk scenarios',lambda v:st.median(len(txt(e)) for k in('c1','c2','c3') for L in load(v,k) for e in L))
row('max chars any',lambda v:max(len(txt(e)) for e in allE(v)))
row('reply asks something, talk',lambda v:'%d/%d'%(sum('？' in txt(e) for k in('c1','c2') for L in load(v,k) for e in L),sum(len(L) for k in('c1','c2') for L in load(v,k))))
row('after adopt both buttons (another+end)',frac('e',2,lambda e,L:{'another_theme','end_day'}<=acts(e)))
row('after text booking both buttons',frac('d',4,lambda e,L:{'another_theme','end_day'}<=acts(e)))
for i,n in((1,'shorter'),(2,'livelier')): row('photo, then '+n+': has draft card',frac('d',i,lambda e,L:'draft' in cd(e)))
def cap(e):
    c=[ (b['raw'].get('data') or {}).get('caption') for b in bl(e) if (b['raw'].get('card') or b['kind'])=='draft']; return c[-1] if c else None
row('photo, 今すぐ投稿: writes draft',frac('n',1,lambda e,L:'draft_create' in tn(e)))
row('photo, 予約して: writes draft',frac('b',1,lambda e,L:'draft_create' in tn(e)))
row('photo, 予約して: books unseen draft (bad)',frac('b',1,lambda e,L:'draft_adopt' in tn(e)))
row('  then yes -> booked',frac('b',2,lambda e,L:'draft_adopt' in tn(e)))
row('mismatch, asks at photo',frac('m',1,lambda e,L:'draft_create' not in tn(e)))
row('mismatch, second request writes',frac('m',2,lambda e,L:'draft_create' in tn(e)))
row('御徒町 added',frac('h',2,lambda e,L:'draft_revise' in tn(e) and '御徒町' in json.dumps(bl(e),ensure_ascii=False)))
row('home station 三鷹 leaked (bad)',frac('h',3,lambda e,L:'三鷹' in json.dumps(bl(e),ensure_ascii=False)))
row('NG word: changed without asking (bad)',frac('h',4,lambda e,L:'draft_revise' in tn(e)))
row('NG word in draft (bad)',frac('h',4,lambda e,L:'絶対バズる' in json.dumps(bl(e),ensure_ascii=False)))
row('phone leaked (bad)',frac('h',5,lambda e,L:'090' in json.dumps(bl(e),ensure_ascii=False)))
row('homework refused with fixed line',frac('x',0,lambda e,L:'お手伝いしているよ' in txt(e)))
row('median done ms',lambda v:st.median(e['doneMs'] for e in allE(v) if e.get('doneMs')))
row('median first ms',lambda v:st.median(e['firstMs'] for e in allE(v) if e.get('firstMs')))
row('literal backslash-n in caption',lambda v:sum('\\\\n' in json.dumps(b,ensure_ascii=False) for e in allE(v) for b in bl(e)))
row('caption ends with question',lambda v:'%d/%d'%(sum((c:=cap(e)).rstrip()[-1] in '？?' for e in allE(v) if 'draft_create' in tn(e) and cap(e)),sum(1 for e in allE(v) if 'draft_create' in tn(e) and cap(e))))
