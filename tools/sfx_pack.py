# Trims, levels and packs sfx/*.mp3 into game/js/sfx_data.js (base64). Loops get .1 s of overlap at both ends, so the player can loop between them without a click.
import subprocess,os,re,base64,json,numpy as np
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); R=44100
def pcm(f,c=1): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(c),'-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,c).copy()
def enc(a,br): return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac',str(a.shape[1]),'-i','-','-b:a',br,'-f','mp3','-'],input=a.astype(np.float32).tobytes(),capture_output=True).stdout
def env(a,ms=10): k=R*ms//1000; m=np.abs(a).max(1); return m[:len(m)//k*k].reshape(-1,k).max(1),k
def one(a,th=.06,floor=.004):
    e,k=env(a); p=e.max(); i=max(0,int(np.argmax(e>p*th))-1); j=len(e)-int(np.argmax(e[::-1]>p*floor)); a=a[i*k:j*k].copy(); n=min(len(a)//4,int(R*.04)); a[-n:]*=np.linspace(1,0,n)[:,None]; a[:60]*=np.linspace(0,1,60)[:,None]; return level(a)
def level(a):
    # loudest 50 ms sits at the same level for every sound; peaks are rounded off rather than cut
    k=min(len(a),R//20); c=np.cumsum(np.r_[0,(a**2).mean(1)]); r=np.sqrt((c[k:]-c[:-k]).max()/k); a=a*(.32/max(r,1e-6)); return np.where(np.abs(a)>.7,np.sign(a)*(.7+.27*np.tanh((np.abs(a)-.7)/.27)),a)
def cut(f,n,gap=.16,keep=.35):
    a=pcm(f); e,k=env(a); p=e.max(); on=[]; 
    for i in range(1,len(e)):
        if e[i]>.3*p and e[max(0,i-4):i].min()<.5*e[i] and (not on or (i-on[-1])*k>gap*R): on.append(i)
    out=[]
    for q,i in enumerate(on):
        end=min(len(a),i*k+int(keep*R),(on[q+1]*k-int(.02*R)) if q+1<len(on) else len(a)); s=a[max(0,i*k-200):end]
        if len(s)>.1*R: out.append((np.sqrt((s**2).mean()),s))
    print(f,'found',len(on)); return [one(s) for _,s in sorted(out,key=lambda x:-x[0])[:n]]
D={}; info={}
for f in sorted(os.listdir('sfx')):
    m=re.match(r'(.+?)(\d)\.mp3$',f)
    if not m or f.startswith('raw_'): continue
    n=m[1]
    if n.startswith('loop_'):
        a=pcm('sfx/'+f,2 if n in('loop_night','loop_boss') else 1); x=int(.08*R); a=a[300:-600]; t=np.linspace(0,1,x)[:,None]; b=a[:-x].copy(); b[:x]=a[:x]*np.sqrt(t)+a[-x:]*np.sqrt(1-t)
        r=np.sqrt((b**2).mean()); b=b*(.12/r); b=np.clip(b,-.97,.97); w=int(.1*R); D[n]=[enc(np.concatenate([b[-w:],b,b[:w]]),'96k' if b.shape[1]>1 else '64k')]; info[n]=[round(len(b)/R,4)]
    else: D.setdefault(n,[]).append(one(pcm('sfx/'+f)))
D['step']=cut('sfx/raw_step.mp3',4)+cut('sfx/raw_step2.mp3',3); D['stone']+=cut('sfx/raw_stone.mp3',3)
for n,v in D.items():
    if not n.startswith('loop_'): info[n]=[round(len(a)/R,2) for a in v]; D[n]=[enc(a,'96k') for a in v]
open('game/js/sfx_data.js','w').write('// Made by tools/sfx_pack.py: mp3 files as base64. Sounds generated with ElevenLabs.\nexport const loopLen = '+json.dumps({n:v[0] for n,v in info.items() if n.startswith('loop_')})+';\nexport default {\n'+',\n'.join(f'{n}: {json.dumps([base64.b64encode(x).decode() for x in v])}' for n,v in sorted(D.items()))+'\n};\n')
for n,v in sorted(info.items()): print(n,v,end=' | ')
print('\nMB',os.path.getsize('game/js/sfx_data.js')/1e6)
