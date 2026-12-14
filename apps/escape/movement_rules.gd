extends RefCounted
## Movement and weight rules. Values for movement stations are a legal move
## history, not a hidden exact answer. Any successful legal path is accepted.
const DIRS={"U":Vector2i(0,-1),"R":Vector2i(1,0),"D":Vector2i(0,1),"L":Vector2i(-1,0)}
const MAX_MOVES=1024

static func index_after(p:int,dir:String,w:int,ht:int) -> int:
	if not DIRS.has(dir):return -1
	var q=Vector2i(p%w,floori(p/float(w)))+DIRS[dir]
	if q.x<0 or q.y<0 or q.x>=w or q.y>=ht:return -1
	return q.y*w+q.x

static func evaluate(h:Dictionary,moves:Variant) -> Dictionary:
	if not moves is Array or moves.size()>MAX_MOVES:return {"legal":false,"ok":false}
	var w=int(h.width)
	var ht=int(h.height)
	if h.mode=="sliding":
		var board:Array=h.initial.duplicate()
		var pos=-1
		for i in range(board.size()):
			if int(board[i])==0:pos=i;break
		if pos<0:return {"legal":false,"ok":false}
		for dir in moves:
			if typeof(dir)!=TYPE_STRING:return {"legal":false,"ok":false}
			var q=index_after(pos,str(dir),w,ht)
			if q<0:return {"legal":false,"ok":false}
			board[pos]=board[q]
			board[q]=0
			pos=q
		var correct=0
		for i in range(board.size()-1):
			if int(board[i])==i+1:correct+=1
		return {"legal":true,"ok":correct==board.size()-1,"board":board,"correct":correct,"pos":pos}
	var grid="".join(h.grid)
	var pos=grid.find("S") if h.mode=="maze" else maxi(grid.find("P"),grid.find("p"))
	var boxes:Array[int]=[]
	var targets:Array[int]=[]
	var keys=0
	for i in range(grid.length()):
		var ch=grid.substr(i,1)
		if h.mode=="sokoban":
			if ch in ["b","B"]:boxes.append(i)
			if ch in ["G","B","p"]:targets.append(i)
	for dir in moves:
		if typeof(dir)!=TYPE_STRING:return {"legal":false,"ok":false}
		var q=index_after(pos,str(dir),w,ht)
		if q<0 or grid.substr(q,1)=="#":return {"legal":false,"ok":false}
		if h.mode=="maze":
			var ch=grid.substr(q,1)
			if (ch=="A" and not keys&1) or (ch=="B" and not keys&2):return {"legal":false,"ok":false}
			if ch=="a":keys|=1
			if ch=="b":keys|=2
		elif q in boxes:
			var box_to=index_after(q,str(dir),w,ht)
			if box_to<0 or grid.substr(box_to,1)=="#" or box_to in boxes:return {"legal":false,"ok":false}
			boxes[boxes.find(q)]=box_to
		pos=q
	if h.mode=="maze":
		return {"legal":true,"ok":keys==3 and pos==grid.find("E"),"pos":pos,"keys":keys}
	var placed=0
	for b in boxes:
		if b in targets:placed+=1
	return {"legal":true,"ok":placed==boxes.size(),"pos":pos,"boxes":boxes,"targets":targets,"placed":placed}

static func balance(h:Dictionary,a:Variant) -> Dictionary:
	if not a is Array or a.size()!=h.weights.size():return {"legal":false,"ok":false}
	var used={}
	var left=0
	var right=0
	var values:Array[int]=[]
	for i in range(a.size()):
		var v=a[i]
		if typeof(v) not in [TYPE_INT,TYPE_FLOAT] or int(v)!=float(v) or v<0 or v>=h.weights.size():return {"legal":false,"ok":false}
		used[int(v)]=true
		var weight=int(h.weights[int(v)])
		var arm=int(h.arms[i])
		values.append(weight)
		if arm<0:left+=weight*-arm
		else:right+=weight*arm
	var correct=0
	for rule in h.relations:
		var a1=values[int(rule[1])]
		var b1=values[int(rule[2])]
		if (a1+b1 if rule[0]=="sum" else a1-b1)==int(rule[3]):correct+=1
	return {"legal":true,"ok":used.size()==values.size() and left==right and correct==h.relations.size(),"left":left,"right":right,"used":used.size(),"correct":correct,"values":values}

static func validate(h:Dictionary,a:Variant) -> bool:
	return bool((balance(h,a) if h.mode=="balance" else evaluate(h,a)).get("ok",false))
