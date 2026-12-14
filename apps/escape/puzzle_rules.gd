extends RefCounted
## Independent physical rules shared by the board renderer and the answer validator.
const DIRS=[Vector2i(0,-1),Vector2i(1,0),Vector2i(0,1),Vector2i(-1,0)]

static func point(a:Array) -> Vector2i:
	return Vector2i(int(a[0]),int(a[1]))

static func points(a:Array) -> Array[Vector2i]:
	var answer:Array[Vector2i]=[]
	for p in a:answer.append(point(p))
	return answer

static func inside(h:Dictionary,p:Vector2i) -> bool:
	return p.x>=0 and p.y>=0 and p.x<int(h.width) and p.y<int(h.height)

static func trace(h:Dictionary,a:Array) -> Dictionary:
	var mirrors=points(h.mirrors)
	var walls=points(h.walls)
	var p=point(h.source)
	var d=point(h.direction)
	var target=point(h.target)
	var path:Array[Vector2i]=[p]
	var visited={}
	for i in range(int(h.width)*int(h.height)*4+1):
		p+=d
		path.append(p)
		if p==target:return {"ok":true,"path":path}
		if not inside(h,p) or p in walls:return {"ok":false,"path":path}
		var state=Vector4i(p.x,p.y,d.x,d.y)
		if visited.has(state):break
		visited[state]=true
		var at=mirrors.find(p)
		if at>=0:d=Vector2i(-d.y,-d.x) if int(a[at])==0 else Vector2i(d.y,d.x)
	return {"ok":false,"path":path}

static func port_mask(mask:int,rotation:int) -> int:
	return ((mask<<rotation)|(mask>>(4-rotation)))&15

static func circuit(h:Dictionary,a:Array) -> Dictionary:
	var w=int(h.width)
	var ht=int(h.height)
	var src=point(h.source)
	var dst=point(h.target)
	var ports:Array[int]=[]
	for i in range(a.size()):ports.append(port_mask(int(h.tiles[i]),int(a[i])))
	var open_ends=0
	for i in range(ports.size()):
		var p=Vector2i(i%w,floori(i/float(w)))
		for j in range(4):
			if not ports[i]&(1<<j):continue
			var q=p+DIRS[j]
			if q==src or q==dst:continue
			if not inside(h,q) or not ports[q.y*w+q.x]&(1<<((j+2)%4)):open_ends+=1
	var active:Array[int]=[]
	var queue:Array[int]=[]
	var power_target=false
	var s=src+Vector2i(1,0)
	if inside(h,s) and ports[s.y*w+s.x]&8:queue.append(s.y*w+s.x)
	while not queue.is_empty():
		var i=queue.pop_front()
		if i in active:continue
		active.append(i)
		var p=Vector2i(i%w,floori(i/float(w)))
		for j in range(4):
			if not ports[i]&(1<<j):continue
			var q=p+DIRS[j]
			if q==dst:power_target=true
			if inside(h,q) and ports[q.y*w+q.x]&(1<<((j+2)%4)) and q.y*w+q.x not in active:queue.append(q.y*w+q.x)
	return {"ok":power_target and active.size()==w*ht and open_ends==0,"active":active,"ports":ports,"receiver":power_target}

static func illumination(h:Dictionary,a:Array) -> Dictionary:
	var walls=points(h.walls)
	var lit:Dictionary={}
	var lamps=points(h.lamps)
	for i in range(lamps.size()):
		if int(a[i])==0:continue
		var p=lamps[i]
		lit[p]=true
		for d in DIRS:
			var q=p+d
			while inside(h,q) and q not in walls:
				lit[q]=true
				q+=d
	var valid=a.count(1)==int(h.count)
	for p in points(h.targets):
		if p not in lit:valid=false
	for p in points(h.dark):
		if p in lit:valid=false
	return {"ok":valid,"lit":lit}

static func validate(h:Dictionary,a:Variant) -> bool:
	if not a is Array or a.size()!=h.solution.size():return false
	var cap=3 if h.mode=="circuit" else 1
	var values:Array[int]=[]
	for v in a:
		if typeof(v) not in [TYPE_INT,TYPE_FLOAT] or int(v)!=float(v) or v<0 or v>cap:return false
		values.append(int(v))
	match str(h.mode):
		"mirrors":return trace(h,values).ok
		"circuit":return circuit(h,values).ok
		"lamps":return illumination(h,values).ok
	return false
