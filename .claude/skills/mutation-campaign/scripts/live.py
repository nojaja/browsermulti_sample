import re,sys,collections
g=sys.argv[1]; show=sys.argv[2:]
C=collections.defaultdict(collections.Counter); D=[]
for i in (1,2):
    for l in open(f'.mutator/report/{g}/shard-{i}.log',errors='replace'):
        m=re.match(r'\[\d+/\d+\] (\w+)\s+(src/\S+?):(\d+)\S* (.*)',l)
        if m:
            C[m[2]][m[1]]+=1
            if m[1] in('Survived','NoCoverage','Timeout','TimedOut') : D.append((m[2],int(m[3]),m[1],m[4]))
for f,c in sorted(C.items(),key=lambda x:(x[1]['Killed']+x[1]['Timeout']+x[1]['RuntimeError'])/max(1,sum(x[1].values())-x[1]['CompileError'])):
    t=sum(c.values())-c['CompileError'];print(f"{(c['Killed']+c['Timeout']+c['RuntimeError'])/max(1,t):.3f}",f,dict(c))
for d in sorted(D):
    if any(x in d[0] for x in show): print(d[2][:4],d[0].split('/')[-1],d[1],d[3][:150])
