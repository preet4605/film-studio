import sys,re,statistics
rate=3.8; t=0.8; tot=0; rows=[]; ns=[]
for l in open(sys.argv[1]):
    if '|' not in l: continue
    b,txt,gap,dl,shot=l.rstrip('\n').split('|')
    n=len(re.sub(r"[“”\"'\.…,।!?\-—*]",' ',txt).split()); d=max(n/rate,0.55)
    rows.append((b,t,t+d,txt,gap,dl,shot)); ns.append(n); t+=d+float(gap); tot+=n
print('| # | Time | Beat | Line | Pause after | Delivery | Shot |\n|---|---|---|---|---|---|---|')
for i,(b,a,e,txt,gap,dl,shot) in enumerate(rows,1):
    print(f"| {i} | {a:.1f}-{e:.1f} s | {b} | {txt} | {gap} s | {dl} | {shot} |")
print(f"\n**Totals:** words {tot}, lines {len(rows)}, median {statistics.median(ns):g} words/line, {sum(1 for n in ns if n<=4)} lines of 4 words or fewer, max {max(ns)}, speech ends {t:.1f} s, ~{t+4.5:.0f} s with the 4.5 s end hold, {tot/(t-0.8):.2f} words/s overall")
