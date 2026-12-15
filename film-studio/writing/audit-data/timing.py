import sys,re
rate=3.8  # Shamshan inside-line words/s
t=0.8; tot=0; out=[]
for l in open(sys.argv[1]):
    if '|' not in l: continue
    b,txt,gap=l.rstrip('\n').split('|')
    n=len(re.sub(r"[“”\"'\.…,।!?\-—*]",' ',txt).split()); d=max(n/rate,0.55)
    out.append((b,round(t,1),round(t+d,1),n,txt)); t+=d+float(gap); tot+=n
for o in out: print(*o,sep=' | ')
print('words',tot,'lines',len(out),'speech end',round(t,1),'with 4.5 s end hold',round(t+4.5,1),'overall wps',round(tot/(t-0.8),2))
