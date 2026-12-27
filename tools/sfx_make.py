# Makes every sound in sfx_list.py that is missing in sfx/. Quiet or late results are made again, at most twice.
import subprocess,os,sys,shutil,numpy as np,time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(__file__)); from sfx_list import L
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32)
def job(a):
    n,i=a; s,inf,_,t=L[n]; f=f'sfx/{n}{i}.mp3'; loop=n.startswith('loop_'); units=0
    if os.path.exists(f): return f'{n}{i} have'
    for k in range(3):
        for w in range(5):
            r=subprocess.run(['bash','tools/sfx.sh',f+'.t',str(s),str(inf),str(loop).lower(),t],capture_output=True,text=True).stdout
            if ' 200 ' in r: break
            if ' 429 ' not in r: return f'{n}{i} FAIL {r[:300]}'
            time.sleep(3)
        units+=int(r.strip().split()[-1]); a=pcm(f+'.t'); pk=np.abs(a).max(); on=np.argmax(np.abs(a)>pk*.2)/44100
        good=pk>(.05 if loop else .2) and (loop or on<.35)
        if good or k==2: shutil.move(f+'.t',f); return f'{n}{i} {"ok" if good else "WEAK"} peak {pk:.2f} onset {on*1000:.0f}ms tries {k+1} units {units}'
T=[(n,i) for n,v in L.items() for i in range(v[2])]
with ThreadPoolExecutor(4) as x:
    for r in x.map(job,T): print(r,flush=True)
