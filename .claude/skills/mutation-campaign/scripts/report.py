import json,sys,collections
g=sys.argv[1]; det=sys.argv[2:]
j=json.load(open(f'.mutator/report/{g}/mutation.json'))
rows=[];T=collections.Counter()
for f,d in j['files'].items():
    c=collections.Counter(m['status'] for m in d['mutants']);T+=c
    k=c['Killed']+c['Timeout']+c['RuntimeError'];t=k+c['Survived']+c['NoCoverage']
    rows.append((k/t if t else 1,f,dict(c)))
print(dict(T))
for r in sorted(rows): print(f'{r[0]:.3f}',r[1],r[2])
for f,d in j['files'].items():
    if any(x in f for x in det):
        L=d['source'].split('\n')
        for m in sorted(d['mutants'],key=lambda m:(m['location']['start']['line'],m['location']['start']['column'])):
            if m['status'] in('Survived','NoCoverage','Timeout'):
                a=m['location']['start'];b=m['location']['end']
                o=L[a['line']-1][a['column']-1:b['column']-1] if a['line']==b['line'] else L[a['line']-1][a['column']-1:]+'…'
                print(m['status'][:4],f.split('/')[-1],a['line'],o[:60],'->',m.get('replacement','')[:50].replace('\n',' '))
