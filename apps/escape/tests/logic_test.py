"""Independent solutions of the eight harder rooms from their displayed rules."""
import itertools as it
import json
from pathlib import Path

data=json.loads((Path(__file__).resolve().parents[1]/"content"/"rooms.json").read_text())
rooms={r["id"]:{h["id"]:h for h in r["hotspots"]} for r in data["rooms"]}
def expect(room,stage,answer):
    assert rooms[room][stage]["solution"] == answer, (room,stage,answer)

# Clock offsets, ordering and numeric constraints.
clock={"Turm":11*60+58-8,"Tasche":12*60+6+9,"Wand":11*60+43+6,"Tisch":12*60+3-6,"Stand":11*60+52-1,"Reise":12*60+10-16}
o=sorted(clock,key=clock.get)
expect("clockwork","order",o)
expect("clockwork","minutes",f"{clock[o[0]]%60:02d}{clock[o[-1]]%60:02d}")
gears=[v for v in it.permutations(range(1,5)) if v[0]==2*v[1] and v[0]<v[3]<v[2]]
assert len(gears)==1
expect("clockwork","gears",[n-1 for n in gears[0]])
patterns=list(it.product([0,1],repeat=9))
def counts(p):
    return [sum(p[i:i+3]) for i in [0,3,6]], [sum(p[i::3]) for i in range(3)]
grid=[g for g in patterns if counts(g)==([2,2,2],[2,2,2]) and g[0]==g[4]==0]
assert len(grid)==1
expect("clockwork","exit",list(grid[0]))
# Detectives' object assignment and timeline.
assign=[x for x in it.permutations(["Buch","Schatulle","Schlüssel","Karte"]) if set(x[:2])=={"Buch","Schatulle"} and x[1]!="Buch" and x[2]!="Schlüssel"]
assert len(assign)==1
a=assign[0]; options=["Buch","Schatulle","Schlüssel","Karte"];values=dict(zip(options,[8,3,6,2]))
expect("detective","assign",[options.index(x) for x in a])
expect("detective","safe","".join(str(values[a[i]]) for i in [3,0,2,1]))
word="".join(chr(ord("A")+(ord(ch)-ord("A")-2)%26) for ch in "NCVGT")
expect("detective","word",list(word));expect("detective","exit",f"{ord(word[0])-64:02d}{ord(word[-1])-64:02d}")
# Exhaust all simple directed paths through E. Cost minimization has a unique answer.
edges={"AB":4,"AC":2,"CB":1,"CD":7,"BD":2,"BE":8,"DE":2,"DF":6,"EF":2}
routes=[]
for n in range(1,5):
    for middle in it.permutations("BCDE",n):
        path="A"+"".join(middle)+"F"
        pairs=[path[i:i+2] for i in range(len(path)-1)]
        if "E" in middle and all(x in edges for x in pairs):
            routes.append((sum(edges[x] for x in pairs),path))
routes.sort(); assert routes[0][0]<routes[1][0]
cost,route=routes[0]; expect("railway","route",list(route))
vals=dict(zip("ABCDEF",[5,8,2,7,4,6]))
expect("railway","recorder",f"{sum(vals[x] for x in route[::2]):02d}{sum(vals[x] for x in route[1::2]):02d}")
grid=[g for g in patterns if counts(g)==([1,2,1],[1,2,1]) and g[4]==0 and g[1]==1]
assert len(grid)==1;expect("railway","signals",list(grid[0]));expect("railway","exit",f"{cost*sum(grid[0]):04d}")
# Music intervals, sums and gear constraints.
tones=[2]
for step in [2,-1,2,-4,2]:tones.append(tones[-1]+step)
expect("musicroom","melody",["CDEFGA"[n-1] for n in tones]);expect("musicroom","tacts",f"{sum(tones[::2]):02d}{sum(tones[1::2]):02d}")
g=[x for x in it.permutations(range(1,5)) if x[1]==2*x[0] and x[1]<x[2]<x[3]]
assert len(g)==1;expect("musicroom","mix",[n-1 for n in g[0]])
back=[n*3 for n in g[0][::-1]];expect("musicroom","exit",f"{sum(back[:2]):02d}{sum(back[2:]):02d}")
# Mastermind, guest assignment and two-code calculation.
import re
def score(guess,solution):
    exact=sum(a==b for a,b in zip(guess,solution));return exact,sum(a in solution for a in guess)-exact
records=[]
for id in ["attempts1","attempts2"]:
    records += [(g,int(a),int(b)) for g,a,b in re.findall(r"(\d{4}): (\d) richtig platziert, (\d) richtig",rooms["hotel"][id]["text"])]
assert len(records)==6
possible=["".join(t) for t in it.permutations("0123456789",4) if all(score(g,"".join(t))==(a,b) for g,a,b in records)]
assert possible==["7392"];expect("hotel","case",possible[0])
guests=[v for v in it.permutations([12,23,34,41]) if v[0]<23 and v[1]==v[0]+11 and v[2]==41]
assert len(guests)==1
expect("hotel","keys",[[12,23,34,41].index(n) for n in guests[0]])
bill="".join(str(guests[0][i]%10) for i in [2,3,1,0]);expect("hotel","bill",bill)
expect("hotel","exit",f"{int(possible[0][:2])+int(bill[2:]):03d}{int(possible[0][2:])+int(bill[:2]):03d}")
# Fictional circuit constraints and binary grid.
circuits=[b for b in it.product([0,1],repeat=6) if all(sum(b[i:i+2])==1 for i in [0,2,4]) and b[0]==b[4] and b[1]==b[2] and not b[5]]
assert len(circuits)==1;expect("subsea","switches",list(circuits[0]))
vals=[7,3,5,2,9,4];active=sum(v for v,b in zip(vals,circuits[0]) if b);expect("subsea","checksum",f"{active:02d}{sum(vals)-active:02d}")
grid=[g for g in patterns if counts(g)==([1,3,1],[1,3,1])];assert len(grid)==1
expect("subsea","grid",list(grid[0]));expect("subsea","exit",f"{sum(b*2**(8-i) for i,b in enumerate(grid[0])):04d}")
# Three simultaneous equations plus weighted checksum.
weights=[x for x in it.permutations(range(1,10),3) if x[0]+x[1]==11 and x[1]+x[2]==13 and x[0]+x[2]==10]
assert weights==[(4,7,6)]
w=weights[0];expect("alchemy","weights","".join(map(str,[*w,sum(w)%10])))
runes=[r for r in it.permutations(["Flamme","Welle","Blatt","Kristall"]) if r.index("Welle")==r.index("Blatt")+1 and r.index("Flamme")<r.index("Blatt") and r.index("Kristall")>r.index("Welle")]
assert len(runes)==1;expect("alchemy","order",list(runes[0]))
values=dict(zip(["Flamme","Welle","Blatt","Kristall"],[1,2,3,4]));cube=[values[x]+w[0] for x in runes[0]]
expect("alchemy","cube","".join(map(str,cube)));expect("alchemy","exit",f"{sum((i+1)*v for i,v in enumerate(cube)):04d}")
# Unique 4x4 Sudoku, both diagonals, modular route, weighted product.
cells=rooms["vault"]["matrix"]["cells"]
def valid(board):
    units=[board[i:i+4] for i in range(0,16,4)]+[board[i::4] for i in range(4)]+[[board[r*4+c] for r in range(rr,rr+2) for c in range(cc,cc+2)] for rr in [0,2] for cc in [0,2]]
    return all(len(set(u)-{0})==len([x for x in u if x]) for u in units)
def solve(board):
    if 0 not in board:return [board[:]]
    i=board.index(0);out=[]
    for n in range(1,5):
        board[i]=n
        if valid(board):out+=solve(board)
    board[i]=0;return out
solutions=solve(cells[:]);assert len(solutions)==1;sol=solutions[0]
expect("vault","matrix",[v for v,c in zip(sol,cells) if c==0])
expect("vault","diag","".join(str(sol[i]) for i in [0,5,10,15,3,6,9,12]))
ring=[2]
for step in [3,-2,4,-1,3]:ring.append((ring[-1]-1+step)%6+1)
expect("vault","ring",list(map(str,ring)));expect("vault","exit",f"{sum(ring[::2])*sum(ring[1::2]):04d}")
print("LOGIC: PASS – independently derived unique puzzle answers for eight hard rooms")

# Master pack: independently reconstruct grids and all multi-stage answers.
import re
from collections import Counter
masters=[r for r in data["rooms"] if r.get("master_pack")]
assert len(masters)==8 and all(len(r["hotspots"])==9 for r in masters)
boards={}
def runs(row):
    return [len(s) for s in ''.join(map(str,row)).split('0') if s] or [0]
def solve_six(board):
    if 0 not in board:return [board[:]]
    opts=[]
    for i,v in enumerate(board):
        if v:continue
        r,c=divmod(i,6)
        used=set(board[r*6:r*6+6]+board[c::6]+[board[rr*6+cc] for rr in range(r//2*2,r//2*2+2) for cc in range(c//3*3,c//3*3+3)])
        opts.append((set(range(1,7))-used,i))
    choices,i=min(opts,key=lambda x:len(x[0]))
    out=[]
    for n in choices:
        board[i]=n
        out+=solve_six(board)
        if len(out)>1:break
    board[i]=0
    return out
masks=[]
for i in range(16):
    r,c=divmod(i,4)
    masks.append(sum(1<<j for j in range(16) if abs(j//4-r)+abs(j%4-c)<=1))
reachable={0}
for mask in masks:reachable |= {v^mask for v in reachable}
assert 0 in reachable and len(reachable)>1 # Multiple equivalent press plans are allowed.
for r in masters:
    for h in r["hotspots"]:
        mode=h.get("mode")
        if mode=="matrix":
            cells=h["cells"]
            solved=solve_six(cells[:])
            assert len(solved)==1,(r["id"],h["id"])
            b=solved[0];boards[(r["id"],h["id"])]=b
            expect(r["id"],h["id"],[v for v,c in zip(b,cells) if not c])
        elif mode=="nonogram":
            patterns=list(it.product([0,1],repeat=5))
            lines=[[p for p in patterns if runs(p)==v or (runs(p)==[0] and not v)] for v in h["rows"]]
            sols=[list(it.chain.from_iterable(bs)) for bs in it.product(*lines) if all(runs(col)==v or (runs(col)==[0] and not v) for col,v in zip(zip(*bs),h["cols"]))]
            assert len(sols)==1,(r["id"],h["id"])
            expect(r["id"],h["id"],sols[0]);boards[(r["id"],h["id"])]=sols[0]
        elif mode=="lightsout":
            state=sum(v<<i for i,v in enumerate(h["initial"]))
            assert state!=0
            assert state in reachable
            for i in h["press_plan"]:state^=masks[i]
            assert state==0 and h["solution"]==[0]*16

def letter_sum(s):return sum(ord(c)-64 for c in s)
def weighted(order,values):return sum(i*values[x] for i,x in enumerate(order,1))
r=rooms["cipherarchive"]
ct=re.search(r"Telegramm lautet ([A-Z]+)",r["a"]["text"])[1]
key='NACHT'
w1=''.join(chr((ord(c)-ord(key[i%len(key)]))%26+65) for i,c in enumerate(ct))
ct2=re.search(r"Geheimtext lautet ([A-Z]+)",r["c"]["text"])[1]
cols={j:ct2[i*2:i*2+2] for i,j in enumerate([3,1,4,2])}
w2=''.join(cols[j][i] for i in range(2) for j in range(1,5))
combined=''.join(a+b for a,b in zip(w1[1::2],w2[::2]))+w2[6]
for st,ans in [('d',w1),('e',w2),('g',combined)]:expect("cipherarchive",st,ans)
a,b=letter_sum(combined[::2]),letter_sum(combined[1::2])
expect("cipherarchive","h",f"{a:02d}{b:02d}")
expect("cipherarchive","exit",f"{a*b+letter_sum(w1)+letter_sum(w2):06d}")
orbit=[o for o in it.permutations("MKSVJN") if o.index("K")==o.index("M")+1 and o.index("V")==o.index("S")+1 and o.index("S")>o.index("K") and o.index("J")==o.index("V")+1 and o[-1]=="N"]
assert len(orbit)==1
cycle=[n for n in range(100,700) if (n%7,n%9,n%11)==(3,5,8)]
assert len(cycle)==1
v=weighted(orbit[0],dict(zip("MKSVJN",[4,7,2,9,5,8])))
expect("planetarium","d",list(orbit[0]));expect("planetarium","e",str(cycle[0]));expect("planetarium","h",str(v));expect("planetarium","exit",f"{v*cycle[0]:06d}")
colors=[o for o in it.permutations(["Blau","Bernstein","Rubin","Jade"]) if o.index("Rubin")==o.index("Blau")+2 and o.index("Jade")>o.index("Rubin") and abs(o.index("Bernstein")-o.index("Blau"))==1]
assert len(colors)==1
expect("glassstudio","e",list(colors[0]))
windows=[boards[("glassstudio",s)] for s in ["d","g"]]
counts2=[n for b in windows for n in (sum(b[i] for i in range(25) if i%5 in (1,3)),sum(b[i] for i in range(25) if i//5 in (0,2,4)))]
expect("glassstudio","h","".join(f"{n:02d}" for n in counts2))
cv={"Blau":3,"Bernstein":7,"Rubin":9,"Jade":5}
expect("glassstudio","exit",f"{sum(i*v for i,v in enumerate(counts2,1))*sum(map(sum,windows))+cv[colors[0][0]]+cv[colors[0][-1]]:05d}")
crypt=[(a,b,c,d) for a,b,c,d in it.permutations(range(10),4) if a and b and c and a-b==3 and 11*(a+b)==101*c+10*d]
assert len(crypt)==1
cryptnum="".join(map(str,crypt[0]))
diag=lambda board,anti=False:sum(board[i*6+(5-i if anti else i)] for i in range(6))
da,db=diag(boards[("mathstudy","d")]),diag(boards[("mathstudy","g")],True)
expect("mathstudy","e",cryptnum);expect("mathstudy","h",f"{da:02d}{db:02d}");expect("mathstudy","exit",f"{int(cryptnum)+da*db:06d}")
mastermind=rooms["mineralvault"]
records=re.findall(r"(\d{5}): (\d) exakt, (\d) falsch platziert",mastermind["a"]["text"]+" "+mastermind["b"]["text"])
def match_guess(candidate,guess,exact,misplaced):
    e=sum(a==b for a,b in zip(candidate,guess))
    return e==int(exact) and len(set(candidate)&set(guess))-e==int(misplaced)
safes=[s for s in it.permutations("0123456789",5) if all(match_guess(s,*record) for record in records)]
assert len(safes)==1
safe=''.join(safes[0]);expect("mineralvault","d",safe)
orders=[o for o in it.permutations("ACJORS") if o.index("R")==o.index("A")+3 and o.index("J")==o.index("C")+1 and o.index("S")<o.index("A") and o.index("O")==o.index("R")+1 and o[2]=="C"]
assert len(orders)==1
o=orders[0];expect("mineralvault","e",list(o))
truth=[int(x) for x in [o.index("R")>o.index("J"),o[2]=="A",o[-1]=="O",len(safe)==4,int(safe[0])+int(safe[-1])==7,safe[1]<safe[2]]]
expect("mineralvault","g",truth)
v=weighted(o,dict(zip("ACJORS",[7,2,5,3,8,4])));t=sum(i*x for i,x in enumerate(truth,1))
expect("mineralvault","h",f"{v:03d}{t:02d}");expect("mineralvault","exit",f"{int(safe)+v*t:06d}")
r=rooms["lighthouse"]
edges={a:int(v) for a,v in re.findall(r"([A-H]{2})(\d+)",r["a"]["text"])}
def routes(path,cost):
    if path[-1]=="H":
        return [(cost,path)] if "D" in path and "F" in path and path.index("D")<path.index("F") else []
    return [v for edge,c in edges.items() if edge[0]==path[-1] and edge[1] not in path for v in routes(path+edge[1],cost+c)]
ways=sorted(routes("A",0));assert ways[0][0]<ways[1][0]
cost,path=ways[0]
signal,alphabet=r["c"]["text"].split("\n")
morse={code:letter for letter,code in re.findall(r"([A-Z])=([.-]+)",alphabet)}
word=''.join(morse[s.strip()] for s in signal.removeprefix("Signal: ").split("/"))
expect("lighthouse","d",list(path));expect("lighthouse","e",word)
expect("lighthouse","h",f"{cost:03d}{letter_sum(word):03d}");expect("lighthouse","exit",f"{cost*letter_sum(word)+letter_sum(path):06d}")
orders=[o for o in it.permutations("PQRSTU") if o[0]=="R" and o.index("P")==o.index("R")+1 and o[4]=="S" and o.index("U")==o.index("Q")+1 and o.index("T")>o.index("U")]
assert len(orders)==1
o=orders[0];expect("temple","e",list(o))
a,b,c=sum(boards[("temple","d")]),diag(boards[("temple","g")]),weighted(o,dict(zip("PQRSTU",[3,8,2,4,6,7])))
expect("temple","h",f"{a:02d}{b:02d}{c:03d}");expect("temple","exit",f"{a*b*c:07d}")
bits=[v for v in it.product((0,1),repeat=6) if sum(v)==3 and v[0]!=v[1] and v[1]==v[2] and v[2]!=v[3] and v[4]==v[0] and v[5]!=v[4] and sum(i*x for i,x in enumerate(v,1))%2==0]
assert len(bits)==1
v=bits[0];expect("quantumlab","d",list(v))
a=int(''.join(map(str,v)),2);b=diag(boards[("quantumlab","e")],True)
expect("quantumlab","h",f"{a:03d}{b:03d}");expect("quantumlab","exit",f"{a*b+sum(i*x for i,x in enumerate(v,1)):06d}")
print("MASTER LOGIC: PASS – eight master chapters, unique boards, independently derived chained answers")

# Interactive chapters: recipes exist and consume exactly distinct available
# ingredients, tool targets are available, and final codes follow clues.
interactions=[r for r in data["rooms"] if r.get("interaction_pack") and not r.get("adventure_pack") and not r.get("story")]
assert len(interactions)==2 and all(len(r["hotspots"])==9 for r in interactions)
for r in interactions:
    found=set();consumed=set()
    for h in r["hotspots"]:
        if h.get("mode")=="combine":
            assert len(set(h["solution"]))==2
            assert set(h["solution"])<=found-consumed
            assert set(h["consume"])==set(h["solution"])
            consumed.update(h["consume"])
        if h.get("mode")=="use_item":assert h["solution"] in found-consumed
        if "object" in h:
            assert h["object"]["id"] not in found
            found.add(h["object"]["id"])
    assert len(found)==4 and len(consumed)==2
directions=[1,(1+2)%4,(1+2+1)%4,(1+2+1+2)%4]
expect("gallery","g",directions)
val="".join(str([6,2,8,4][i]) for i in directions)
expect("gallery","h",val);expect("gallery","exit",str(int(val)+137))
directions=[2,(2+2)%4,(2+2+1)%4,(2+2+1+2)%4]
expect("machineworkshop","g",directions)
val="".join(str([9,2,5,7][i]) for i in directions)
expect("machineworkshop","h",val);expect("machineworkshop","exit",str(int(val)+315))
print("INTERACTION LOGIC: PASS – inventory recipes, consumed items, tool prerequisites and code derivation")

# Physics puzzles: independent exhaustive solver, with only genuinely distinct port masks.
directions=((0,-1),(1,0),(0,1),(-1,0))
def plus(p,d):return p[0]+d[0],p[1]+d[1]
def in_board(p,h):return 0<=p[0]<h['width'] and 0<=p[1]<h['height']
def ray(h,a):
    p=tuple(h['source']);d=tuple(h['direction'])
    mirrors=dict(zip(map(tuple,h['mirrors']),a))
    walls=set(map(tuple,h['walls']))
    visited=set()
    while (p,d) not in visited:
        visited.add((p,d));p=plus(p,d)
        if p==tuple(h['target']):return True
        if not in_board(p,h) or p in walls:return False
        if p in mirrors:
            x,y=d;d=(-y,-x) if mirrors[p]==0 else (y,x)
    return False
def light(h,a):
    walls=set(map(tuple,h['walls']));lit=set()
    for p,v in zip(map(tuple,h['lamps']),a):
        if not v:continue
        lit.add(p)
        for d in directions:
            q=plus(p,d)
            while in_board(q,h) and q not in walls:
                lit.add(q);q=plus(q,d)
    return sum(a)==h['count'] and set(map(tuple,h['targets']))<=lit and not set(map(tuple,h['dark']))&lit
def rotate(n,k):return ((n<<k)|(n>>(4-k)))&15
def circuit_solutions(h):
    w=h['width'];ht=h['height'];n=w*ht
    def connected(ports):
        src=tuple(h['source']);dst=tuple(h['target']);pending=[src];seen={src}
        while pending:
            p=pending.pop()
            for j,d in enumerate(directions):
                q=plus(p,d)
                if q in seen:continue
                if p==src:
                    ok=in_board(q,h) and bool(ports[q[1]*w+q[0]]&(1<<((j+2)%4)))
                else:
                    ok=bool(ports[p[1]*w+p[0]]&(1<<j)) and (q==dst or in_board(q,h))
                if ok:
                    seen.add(q)
                    if q!=dst:pending.append(q)
        return dst in seen and len(seen)==n+2
    def fill(board):
        i=len(board)
        if i==n:
            if connected(board):yield tuple(board)
            return
        p=(i%w,i//w)
        for mask in sorted({rotate(h['tiles'][i],k) for k in range(4)}):
            for j,d in enumerate(directions):
                q=plus(p,d);port=bool(mask&(1<<j))
                if not in_board(q,h):
                    if port!=(q in (tuple(h['source']),tuple(h['target']))):break
                elif q[1]*w+q[0]<i:
                    if port!=bool(board[q[1]*w+q[0]]&(1<<((j+2)%4))):break
            else:yield from fill(board+[mask])
    return list(fill([]))
packs=[r for r in data['rooms'] if r.get('mechanism_pack')]
assert len(packs)==4
for r in packs:
    assert len(r['hotspots'])==7
    h={s['id']:s for s in r['hotspots']}
    for key in ['c','e']:
        s=h[key];mode=s['mode'];solution=s['solution']
        if mode in ('mirrors','lamps'):
            test=ray if mode=='mirrors' else light
            solutions=[list(a) for a in it.product(range(2),repeat=len(solution)) if test(s,a)]
            assert solutions==[solution],(r['id'],key,solutions)
            assert not test(s,s['initial'])
        elif mode=='circuit':
            valid=circuit_solutions(s)
            assert len(valid)==1,(r['id'],key,len(valid))
            assert valid[0]==tuple(rotate(n,k) for n,k in zip(s['tiles'],solution))
            assert valid[0]!=tuple(s['tiles'])
        else:
            assert 5<=len(solution)<=7 and set(solution)==set('ABCD')
    regs=[int(re.search(r'Register [IV]+: (\d+)',h[k]['success'])[1]) for k in ('c','e')]
    delta=int(re.search(r'addiere (\d+)',h['d']['text'])[1])
    expect(r['id'],'f',''.join(f'{v:02d}' for v in regs))
    expect(r['id'],'exit',f'{regs[0]*regs[1]+delta:04d}')
print("MECHANISM LOGIC: PASS – unique mirror, circuit and lamp boards; tone sequences and code arithmetic")

# Movement pack: independent shortest-path search and legal replay (arbitrary
# valid move sequences must work), plus exhaustive permutations for the scales.
from collections import deque
from heapq import heappush, heappop
from itertools import count
mv={'U':(0,-1),'R':(1,0),'D':(0,1),'L':(-1,0)}
def neighbor(i,d,w,h):
    x,y=i%w,i//w;dx,dy=mv[d];x+=dx;y+=dy
    return y*w+x if 0<=x<w and 0<=y<h else -1
def shortest(start,transitions,won):
    q=deque([(start,0)]);seen={start}
    while q:
        s,n=q.popleft()
        if won(s):return n
        for t in transitions(s).values():
            if t not in seen:seen.add(t);q.append((t,n+1))
    return None
def sliding_astar(board,w):
    target=tuple(range(1,w*w))+(0,)
    def heuristic(s):
        return sum(abs(i//w-(v-1)//w)+abs(i%w-(v-1)%w) for i,v in enumerate(s) if v)
    serial=count();heap=[(heuristic(board),0,next(serial),board)];best={board:0}
    while heap:
        _,n,_,s=heappop(heap)
        if n!=best[s]:continue
        if s==target:return n
        p=s.index(0)
        for d in mv:
            q=neighbor(p,d,w,w)
            if q<0:continue
            t=list(s);t[p],t[q]=t[q],t[p];t=tuple(t)
            if n+1<best.get(t,999999):
                best[t]=n+1;heappush(heap,(n+1+heuristic(t),n+1,next(serial),t))
def independent_movement(h):
    mode=h['mode'];w=h['width'];ht=h['height']
    grid=''.join(h.get('grid',[]))
    if mode=='maze':
        start=(grid.index('S'),frozenset());end=grid.index('E')
        def transitions(s):
            p,keys=s;out={}
            for d in mv:
                q=neighbor(p,d,w,ht)
                if q<0:continue
                ch=grid[q]
                if ch=='#' or ch in 'AB' and ch.lower() not in keys:continue
                out[d]=(q,keys|{ch} if ch in 'ab' else keys)
            return out
        won=lambda s:s[0]==end and s[1]=={'a','b'}
    elif mode=='sokoban':
        start=(next(i for i,c in enumerate(grid) if c in 'Pp'),frozenset(i for i,c in enumerate(grid) if c in 'bB'))
        targets=frozenset(i for i,c in enumerate(grid) if c in 'GBp')
        def transitions(s):
            p,boxes=s;out={}
            for d in mv:
                q=neighbor(p,d,w,ht)
                if q<0 or grid[q]=='#':continue
                if q in boxes:
                    far=neighbor(q,d,w,ht)
                    if far<0 or grid[far]=='#' or far in boxes:continue
                    out[d]=(q,(boxes-{q})|{far})
                else:out[d]=(q,boxes)
            return out
        won=lambda s:s[1]==targets
    else:
        start=tuple(h['initial'])
        def transitions(s):
            p=s.index(0);out={}
            for d in mv:
                q=neighbor(p,d,w,ht)
                if q<0:continue
                t=list(s);t[p],t[q]=t[q],t[p];out[d]=tuple(t)
            return out
        won=lambda s:s==tuple(range(1,w*ht))+(0,)
    assert not won(start)
    s=start
    for action in h['solution']:
        choices=transitions(s);assert action in choices,(mode,action,s)
        s=choices[action]
    assert won(s),(mode,s)
    minimum=sliding_astar(start,w) if mode=='sliding' else shortest(start,transitions,won)
    assert minimum is not None and minimum>=12,(mode,minimum)
    return minimum
movement=[r for r in data['rooms'] if r.get('movement_pack')]
assert len(movement)==4 and all(len(r['hotspots'])==7 for r in movement)
for r in movement:
    for h in r['hotspots']:
        mode=h.get('mode')
        if mode in ['maze','sokoban','sliding']:
            minimum=independent_movement(h)
            print(r['id'],h['id'],'min moves',minimum)
        elif mode=='balance':
            def good(p):
                if sum(v*a for v,a in zip(p,h['arms'])):return False
                return all((p[i]+p[j] if op=='sum' else p[i]-p[j])==target for op,i,j,target in h['relations'])
            found=[p for p in it.permutations(h['weights']) if good(p)]
            assert found==[tuple(h['weights'][i] for i in h['solution'])]
            assert not good(tuple(h['weights'][i] for i in h['initial']))
expect('gatecrypt','d',str(317)[::-1]);expect('gatecrypt','exit',f'{2*42+3*718:04d}')
expect('freightdepot','d',str(537+246));expect('freightdepot','exit',f'{906-537+14:04d}')
expect('mosaicatelier','d',str(int(str(4631)[::-1])+211));expect('mosaicatelier','exit',f'{sum(map(int,"46318264"))*27:04d}')
x=str(265*3);expect('guildscale','d',x[1:]+x[0]);expect('guildscale','exit',f'{(265+127)*23:04d}')
print("MOVEMENT LOGIC: PASS – shortest paths, legal pushes, sliding puzzle and unique balance arrangements")

# The Secret Chamber pack: independently enumerate every gear/flow setting,
# and search valid switch schedules. Verify clue positions and bonus gates.
from fractions import Fraction
adventures=[r for r in data["rooms"] if r.get("adventure_pack")]
assert len(adventures)==8 and sum(len(r["hotspots"]) for r in adventures)==62
assert sum(len(r["hotspots"]) for r in data["rooms"] if not r.get("story"))==299
seals=set()
for r in adventures:
    assert len(r["zones"])==2 and len(r["goals"])==7
    assert set(r.get("bonus_requires",[]))<=seals
    hs={h["id"]:h for h in r["hotspots"]}
    assert hs["c"]["zone"]=="front" and r["zones"][1]["requires"]==["c"]
    assert hs["b"]["object"]["id"]==hs["e"]["solution"]=="tool"
    assert hs["exit"]["mode"] in ("geartrain","pipes","timing")
    for h in r["hotspots"]:
        mode=h.get("mode")
        if mode=="hidden":
            clue=hs["a" if h["id"]=="b" else "d"]["text"]
            a,b,c=re.findall("„([^“]+)“",clue)
            m=h["motifs"]
            found=[m.index(a),m.index(b)+3,m.index(c)-1]
            assert len(set(found))==3 and m.index(b)<6 and m.index(c)%3!=0
            assert found==h["solution"]
            if "secret_reward" in h:
                assert h["optional"] and h["id"] not in {g["id"] for g in r["goals"]}
                seals.add(h["secret_reward"])
        elif mode=="geartrain":
            def works(p):
                ts=[h["teeth"][i] for i in p]
                return ts[0]==h["anchor"] and [ts[i]+ts[i+1] for i in (0,2,4)]==h["pair_sums"] and Fraction(ts[0]*ts[2]*ts[4],ts[1]*ts[3]*ts[5])==Fraction(*h["ratio"])
            valid=[list(p) for p in it.permutations(range(6)) if works(p)]
            assert valid==[h["solution"]] and not works(h["initial"]),(r["id"],h["id"])
        elif mode=="pipes":
            def output(a):
                incoming=[h["supply"]]+[0]*9
                for i,state in enumerate(a):
                    x,y=h["edges"][i]
                    assert x>i and y>i
                    n=incoming[i]
                    l=n if state==0 else n//2 if state==2 else 0
                    incoming[x]+=l;incoming[y]+=n-l
                assert sum(incoming[6:])==h["supply"]
                return incoming[6:]
            valid=[list(a) for a in it.product(range(3),repeat=6) if output(a)==h["targets"]]
            assert valid==[h["solution"]] and not output(h["initial"])==h["targets"]
            assert h["targets"][-1]==0 and min(h["targets"][:3])>0
        elif mode=="timing":
            checks=dict(h["checks"])
            def progress(a):
                state=0
                for t,v in enumerate(a,1):
                    if v<3:state^=1<<v
                    if state==7 or (t in checks and state!=checks[t]):return False
                return True
            active=[([],0)]
            for t in range(1,h["ticks"]+1):
                active=[(seq+[x],new) for seq,state in active for x in range(4) for new in [state^(1<<x) if x<3 else state] if new!=7 and (t not in checks or new==checks[t])]
            assert len(active)>0 and progress(h["solution"]) and len(h["solution"])==h["ticks"]
            assert min(sum(x<3 for x in seq) for seq,_ in active)>=8
assert len(seals)==6 and sum(bool(r.get("bonus_requires")) for r in adventures)==2
print("ADVENTURE LOGIC: PASS – 8 chapters, clue search, gear ratios, conserved pipe flow, switch timing, 6 seals and 2 bonus gates")

# Campaign topology and independent constraint checks for both route variants.
story=[r for r in data["rooms"] if r.get("story")]
assert len(data["rooms"])==49 and len(story)==8 and sum(len(r["hotspots"]) for r in data["rooms"])==363
for i,r in enumerate(story):
    assert r["story"]==i+1 and len(r["hotspots"])==8
    assert r["story_prev"]==(story[i-1]["id"] if i else "")
    assert r["story_next"]==(story[i+1]["id"] if i<7 else "")
    hs={h["id"]:h for h in r["hotspots"]}
    assert hs["g"]["object"]["name"]==r["story_relic"]["name"]
    if i: assert hs["b"]["solution"]=="carry" and hs["b"]["consume"]==["carry"]
    else: assert hs["b"]["story_choice"] and set(hs["b"]["options"])=={"Archiv","Mechanik"}
    assert hs["x"]["final"] and hs["x"]["requires"]==["g"]
    assert hs["f"]["requires"]==["c","d","e"]
    for h in [hs["c"], hs["e"],hs["g"],*hs["e"].get("route_variants",{}).values()]:
        mode=h["mode"]
        if mode=="geartrain":
            def ok(p):
                v=[h["teeth"][j] for j in p]
                return v[0]==h["anchor"] and [v[j]+v[j+1] for j in (0,2,4)]==h["pair_sums"] and Fraction(v[0]*v[2]*v[4],v[1]*v[3]*v[5])==Fraction(*h["ratio"])
            assert [list(p) for p in it.permutations(range(6)) if ok(p)]==[h["solution"]]
        elif mode=="pipes":
            def flow(p):
                a=[h["supply"]]+[0]*9
                for j,v in enumerate(p):
                    l=a[j] if v==0 else a[j]//2 if v==2 else 0
                    x,y=h["edges"][j];a[x]+=l;a[y]+=a[j]-l
                return a[6:]
            assert [list(p) for p in it.product(range(3),repeat=6) if flow(p)==h["targets"]]==[h["solution"]]
        elif mode=="timing":
            state=0
            for j,v in enumerate(h["solution"],1):
                if v<3: state^=1<<v
                assert state!=7 and (j not in dict(h["checks"]) or state==dict(h["checks"])[j])
        elif mode=="nonogram":
            def nr(row):return [len(x) for x in "".join(map(str,row)).split("0") if x] or [0]
            lines=[[p for p in it.product(range(2),repeat=5) if nr(p)==v] for v in h["rows"]]
            solutions=[list(it.chain.from_iterable(p)) for p in it.product(*lines) if all(nr(col)==v for col,v in zip(zip(*p),h["cols"]))]
            assert solutions==[h["solution"]]
        elif mode=="lightsout":
            board=h["initial"][:]
            for j in h["press_plan"]:
                for k in range(16):
                    if abs(j//4-k//4)+abs(j%4-k%4)<=1:board[k]^=1
            assert board==[0]*16 and h["initial"]!=board
        elif mode=="word":
            assert h["story_word"]==h["solution"] and h["solution"].isalpha()
        else:raise AssertionError(mode)
print("STORY LOGIC: PASS – 8 sequential chapters, 64 stations, either branch, independent boards and carried relics")
