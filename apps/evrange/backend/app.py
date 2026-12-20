"""MIDNOX EV Range adapter. Provider keys remain on server; no fake data."""
import os, json, math, time, threading
from collections import defaultdict, deque
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from fastapi import FastAPI, HTTPException, Request as Incoming
from fastapi.responses import JSONResponse

app=FastAPI(title="MIDNOX EV Range API",version="1.0.1")
GH=os.getenv("GRAPHHOPPER_KEY","")
OM=os.getenv("OPEN_METEO_KEY","")
OCM=os.getenv("OPEN_CHARGE_MAP_KEY","")
CAT=Path(os.getenv("CATALOG_PATH",str(Path(__file__).with_name("catalog.json"))))
RATE=int(os.getenv("RATE_PER_MINUTE","20"))
calls=defaultdict(deque);lock=threading.Lock()
@app.middleware("http")
async def rate_limit(request:Incoming,call_next):
    ip=request.client.host if request.client else "unknown"
    now=time.monotonic()
    with lock:
        if len(calls)>10000: calls.clear()
        q=calls[ip]
        while q and q[0]<now-60:q.popleft()
        if len(q)>=RATE:return JSONResponse({"detail":"Zu viele Anfragen. Bitte kurz warten."},429)
        q.append(now)
    return await call_next(request)
def require(key,service):
    if not key:raise HTTPException(503,f"{service} ist serverseitig nicht konfiguriert.")
def get(url,params,provider,body=None):
    u=url+"?"+urlencode(params,doseq=True)
    data=json.dumps(body).encode() if body is not None else None
    headers={"Accept":"application/json","User-Agent":"MIDNOX-EV-Range/1.0.1"}
    if data:headers["Content-Type"]="application/json"
    try:
        with urlopen(Request(u,data=data,headers=headers),timeout=40) as f:
            raw=f.read(10_000_001)
            if len(raw)>10_000_000:raise ValueError()
            return json.loads(raw)
    except HTTPError as e:raise HTTPException(502,f"{provider} meldet HTTP {e.code}. Zugang, Limits und Parameter prüfen.")
    except (URLError,ValueError,TimeoutError):raise HTTPException(502,f"{provider} ist nicht erreichbar oder lieferte ungültige Daten.")
def positions(points,maximum):
    try:
        a=[tuple(map(float,x.split(","))) for x in points.split(";")]
        if not 1<=len(a)<=maximum or any(len(x)!=2 or not all(map(math.isfinite,x)) or abs(x[0])>90 or abs(x[1])>180 for x in a):raise ValueError()
        return a
    except ValueError:raise HTTPException(400,"Ungültige Koordinaten oder zu viele Punkte.")
@app.get("/v1/health")
def health():return {"version":"1.0.1","services":{"GraphHopper":bool(GH),"Open-Meteo":bool(OM),"Open Charge Map":bool(OCM)}}
@app.get("/v1/catalog")
def catalog():
    try:return json.loads(CAT.read_text())
    except (OSError,ValueError):raise HTTPException(503,"Fahrzeugkatalog nicht verfügbar.")
@app.get("/v1/geocode")
def geocode(q:str):
    require(GH,"GraphHopper")
    if not 1<=len(q)<=300:raise HTTPException(400,"Ungültige Adresse.")
    data=get("https://graphhopper.com/api/1/geocode",{"q":q,"locale":"de","limit":5,"key":GH},"GraphHopper")
    return [{"lat":h["point"]["lat"],"lon":h["point"]["lng"],"name":", ".join(dict.fromkeys(str(h[k]) for k in ("name","street","city","postcode","country") if h.get(k)))} for h in data.get("hits",[]) if "point" in h]
def hav(a,b):
    rad=math.radians; dlat=rad(b[1]-a[1]);dlon=rad(b[0]-a[0]);v=math.sin(dlat/2)**2+math.cos(rad(a[1]))*math.cos(rad(b[1]))*math.sin(dlon/2)**2
    return 6371*2*math.asin(math.sqrt(min(1,v)))
def bearing(a,b):
    r=math.radians;d=r(b[0]-a[0]);a1=r(a[1]);b1=r(b[1]);return (math.degrees(math.atan2(math.sin(d)*math.cos(b1),math.cos(a1)*math.sin(b1)-math.sin(a1)*math.cos(b1)*math.cos(d)))+360)%360
def segment_route(geometry,distance,hours,details=None):
    if len(geometry)<2 or distance<=0 or hours<=0:raise HTTPException(502,"Keine verwertbare Straßenroute.")
    lengths=[hav(a,b) for a,b in zip(geometry,geometry[1:])];total=sum(lengths)
    if total<=0:raise HTTPException(502,"Ungültige Routengeometrie.")
    count=min(60,max(1,math.ceil(distance/35)));step=total/count
    # GraphHopper average_speed path detail is an estimated traversable speed, not a legal limit.
    speed_details=(details or {}).get("average_speed",[])
    speeds=[None]*len(lengths)
    for start,end,value in speed_details:
        if isinstance(value,(int,float)) and value>0:
            for j in range(max(0,int(start)),min(len(speeds),int(end))):speeds[j]=value
    rows=[];cursor=0;limit=step;start=geometry[0];prev=start;sum_dist=sum_time=up=down=heading_x=heading_y=0
    fallback=distance/hours
    for i,edge in enumerate(lengths):
        if edge<=0:continue
        pos=0;a,b=geometry[i],geometry[i+1];angle=math.radians(bearing(a,b));ss=speeds[i] or fallback
        while pos<edge-1e-10:
            part=min(edge-pos,limit-cursor)
            if part<=1e-10:limit+=step;continue
            f=(pos+part)/edge
            end=[a[k]+(b[k]-a[k])*f for k in range(min(len(a),len(b)))]
            real=part/total*distance
            sum_dist+=real;sum_time+=real/max(ss,1);heading_x+=part*math.sin(angle);heading_y+=part*math.cos(angle)
            if len(prev)>2 and len(end)>2:
                delta=end[2]-prev[2];up+=max(0,delta);down+=max(0,-delta)
            pos+=part;cursor+=part;prev=end
            if cursor>=limit-1e-8 or (i==len(lengths)-1 and pos>=edge-1e-8):
                if sum_dist>0:rows.append({"distance":sum_dist,"lat":(start[1]+end[1])/2,"lon":(start[0]+end[0])/2,"heading":(math.degrees(math.atan2(heading_x,heading_y))+360)%360,"speed":sum_dist/sum_time,"climb":up,"descent":down})
                start=end;sum_dist=sum_time=up=down=heading_x=heading_y=0;limit+=step
        prev=b
    if sum_dist>1e-6:rows.append({"distance":sum_dist,"lat":(start[1]+prev[1])/2,"lon":(start[0]+prev[0])/2,"heading":bearing(start,prev),"speed":sum_dist/sum_time,"climb":up,"descent":down})
    return rows
@app.get("/v1/route")
def route(points:str,avoidHighway:bool=False,avoidToll:bool=False,avoidFerry:bool=False):
    require(GH,"GraphHopper");coords=positions(points,9)
    if len(coords)<2:raise HTTPException(400,"Start und Ziel erforderlich.")
    body={"points":[[lo,la] for la,lo in coords],"profile":"car","locale":"de","points_encoded":False,"elevation":True,"instructions":False,"details":["average_speed"]}
    rules=[]
    if avoidHighway:rules.append({"if":"road_class == MOTORWAY","multiply_by":"0"})
    if avoidToll:rules.append({"if":"toll != NO","multiply_by":"0"})
    if avoidFerry:rules.append({"if":"road_environment == FERRY","multiply_by":"0"})
    if rules:body.update({"ch.disable":True,"custom_model":{"priority":rules}})
    result=get("https://graphhopper.com/api/1/route",{"key":GH},"GraphHopper",body)
    try:
        path=result["paths"][0];geo=path["points"]["coordinates"];distance=path["distance"]/1000;hours=path["time"]/3600000
        return {"source":"GraphHopper / OpenStreetMap","distance":distance,"hours":hours,"geometry":geo,"segments":segment_route(geo,distance,hours,path.get("details"))}
    except (KeyError,IndexError,TypeError):raise HTTPException(502,"Keine verwertbare Straßenroute.")
@app.get("/v1/weather")
def weather(points:str):
    require(OM,"Open-Meteo");coords=positions(points,60)
    fields={"temperature_2m":"temp","wind_speed_10m":"wind","wind_direction_10m":"windDir","wind_gusts_10m":"gust","precipitation":"precip","rain":"rain","snowfall":"snow","relative_humidity_2m":"humidity","surface_pressure":"pressure","shortwave_radiation":"radiation"}
    data=get("https://customer-api.open-meteo.com/v1/forecast",{"latitude":",".join(str(a) for a,b in coords),"longitude":",".join(str(b) for a,b in coords),"hourly":",".join(fields),"timezone":"GMT","timeformat":"unixtime","forecast_days":16,"wind_speed_unit":"kmh","apikey":OM},"Open-Meteo")
    data=data if isinstance(data,list) else [data];out=[]
    for entry in data:
        hourly=entry.get("hourly",{});rows=[]
        for i,t in enumerate(hourly.get("time",[])):
            row={"time":t}
            for k,v in fields.items():
                values=hourly.get(k,[]);row[v]=values[i] if i<len(values) else None
            rows.append(row)
        out.append(rows)
    if len(out)!=len(coords) or not all(out):raise HTTPException(502,"Fehlende Wetterdaten.")
    return out
@app.get("/v1/chargers")
def chargers(lat:float,lon:float):
    require(OCM,"Open Charge Map");positions(f"{lat},{lon}",1)
    data=get("https://api.openchargemap.io/v3/poi/",{"output":"json","latitude":lat,"longitude":lon,"distance":12,"distanceunit":"KM","maxresults":30,"compact":"true","verbose":"false","key":OCM},"Open Charge Map")
    out=[]
    for c in data:
        address=c.get("AddressInfo") or {};op=c.get("OperatorInfo") or {};conns=c.get("Connections") or []
        powers=[x.get("PowerKW") for x in conns if isinstance(x.get("PowerKW"),(int,float))]
        types=list(dict.fromkeys((x.get("ConnectionType") or {}).get("Title","") for x in conns))
        out.append({"id":c.get("ID"),"name":address.get("Title") or "Ladestation","operator":op.get("Title"),"address":", ".join(str(address[k]) for k in ("AddressLine1","Town","Postcode") if address.get(k)),"lat":address.get("Latitude"),"lon":address.get("Longitude"),"power":max(powers,default=None),"connector":", ".join(x for x in types if x),"price":None,"availability":None})
    return out
