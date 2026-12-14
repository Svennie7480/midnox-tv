extends RefCounted
## Deterministic mechanical puzzles. Solutions are checked against actual
## constraints rather than a stored answer (except the clue-based search).
const MODES=["hidden","geartrain","pipes","timing"]

static func valid_indices(a:Variant,n:int,maximum:int,exact:bool=false) -> bool:
	if not a is Array or a.size()>n or (exact and a.size()!=n):return false
	for v in a:
		if typeof(v) not in [TYPE_INT,TYPE_FLOAT] or float(v)!=float(int(v)) or int(v)<0 or int(v)>=maximum:return false
	return true

static func initial(h:Dictionary) -> Array:
	return h.get("initial",[]).duplicate(true)

static func evaluate(h:Dictionary,a:Variant) -> Dictionary:
	match str(h.mode):
		"hidden":
			if not valid_indices(a,int(h.count),h.motifs.size()):return {"legal":false,"ok":false}
			var used={}
			for v in a:
				if used.has(int(v)):return {"legal":false,"ok":false}
				used[int(v)]=true
			var ok=a.size()==h.solution.size()
			if ok:
				for i in range(a.size()):
					if int(a[i])!=int(h.solution[i]):ok=false
			return {"legal":true,"ok":ok,"count":a.size()}
		"geartrain":
			if not valid_indices(a,6,h.teeth.size(),true):return {"legal":false,"ok":false}
			var teeth:Array[int]=[]
			var used={}
			for v in a:
				teeth.append(int(h.teeth[int(v)]))
				used[int(v)]=true
			var pair_sums=[teeth[0]+teeth[1],teeth[2]+teeth[3],teeth[4]+teeth[5]]
			var correct=0
			for i in range(3):
				if pair_sums[i]==int(h.pair_sums[i]):correct+=1
			var numerator=teeth[0]*teeth[2]*teeth[4]
			var denominator=teeth[1]*teeth[3]*teeth[5]
			var ratio_ok=numerator*int(h.ratio[1])==denominator*int(h.ratio[0])
			var anchor_ok=teeth[0]==int(h.anchor)
			return {"legal":true,"ok":correct==3 and ratio_ok and anchor_ok and used.size()==6,"teeth":teeth,"pair_sums":pair_sums,"correct":correct,"used":used.size(),"ratio_ok":ratio_ok,"anchor_ok":anchor_ok,"numerator":numerator,"denominator":denominator}
		"pipes":
			if not valid_indices(a,6,3,true):return {"legal":false,"ok":false}
			var flow:Array[int]=[int(h.supply),0,0,0,0,0,0,0,0,0]
			var edge_flow:Array=[]
			for i in range(6):
				var v=int(a[i])
				var left=flow[i] if v==0 else (floori(flow[i]/2.0) if v==2 else 0)
				var right=flow[i]-left
				flow[int(h.edges[i][0])]+=left
				flow[int(h.edges[i][1])]+=right
				edge_flow.append([left,right])
			var correct=0
			for i in range(4):
				if flow[i+6]==int(h.targets[i]):correct+=1
			return {"legal":true,"ok":correct==4,"flow":flow,"edge_flow":edge_flow,"correct":correct}
		"timing":
			if not valid_indices(a,int(h.ticks),4):return {"legal":false,"ok":false}
			var masks:Array[int]=[]
			var state=0
			var overload=false
			for v in a:
				if int(v)<3:state^=1<<int(v)
				masks.append(state)
				if state==7:overload=true
			var correct=0
			for c in h.checks:
				if int(c[0])<=masks.size() and masks[int(c[0])-1]==int(c[1]):correct+=1
			return {"legal":true,"ok":masks.size()==int(h.ticks) and correct==h.checks.size() and not overload,"masks":masks,"correct":correct,"overload":overload}
	return {"legal":false,"ok":false}

static func validate(h:Dictionary,a:Variant) -> bool:
	return bool(evaluate(h,a).get("ok",false))

static func gcd(a:int,b:int) -> int:
	while b!=0:
		var t=a%b
		a=b
		b=t
	return maxi(a,1)
