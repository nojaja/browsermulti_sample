"""reimport.py OLD NEW...: OLD モジュールから import していた名前のうち NEW が export するものを NEW からの import に振り分ける"""
import re,sys,os,subprocess
old=sys.argv[1]; news=sys.argv[2:]
exp={}
for n in news:
    for m in re.finditer(r'^export (?:abstract )?(?:const|let|function\*?|async function|class|interface|type|enum) (\w+)',open(n).read(),re.M): exp[m[1]]=n
ob=os.path.basename(old)[:-3]
files=subprocess.run(['grep','-rlE',f"/{ob}'",'src','tests'],capture_output=True,text=True).stdout.split()
for f in files:
    s=open(f,newline='').read(); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n'); o=s
    def rep(m):
        spec=m[4]
        if os.path.normpath(os.path.join(os.path.dirname(f),spec))+'.ts'!=os.path.normpath(old): return m[0]
        names=[x.strip() for x in m[3].split(',') if x.strip()]
        g={}
        for x in names:
            k=re.sub(r'^type ','',x).split(' as ')[0].strip(); g.setdefault(exp.get(k,old),[]).append(x)
        out=[]
        for mod,ns in g.items():
            r=os.path.relpath(mod,os.path.dirname(f))[:-3]
            if not r.startswith('.'): r='./'+r
            allt=all(n.startswith('type ') for n in ns)
            kw='type ' if (m[2] or allt) else ''
            if kw: ns=[re.sub('^type ','',n) for n in ns]
            line=f"{m[1]} {kw}{{ {', '.join(ns)} }} from '{r}';"
            if len(line)>120: line=f"{m[1]} {kw}{{\n"+''.join(f'  {n},\n' for n in ns)+f"}} from '{r}';"
            out.append(line)
        return '\n'.join(out)
    s=re.sub(r"^(import|export) (type )?\{([^}]*)\} from '([^']+)';",rep,s,flags=re.M)
    if s!=o: open(f,'w',newline='').write(s.replace('\n',nl)); print('updated',f)
