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
