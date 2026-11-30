import json,random,datetime
random.seed(7)
prods=[("Bio-Vollmilch 1 l","Milch",1.09,"1 l"),("Butter 250 g","Milch",2.39,"250 g"),("Gouda jung am Stück 400 g","Milch",3.49,"400 g"),("Joghurt Natur 500 g","Milch",0.89,"500 g"),
("Rinderhackfleisch 500 g","Fleisch",4.49,"500 g"),("Hähnchen-Brustfilet 1 kg","Fleisch",8.99,"1 kg"),("Bratwurst 8 Stück","Fleisch",3.99,"8 Stk"),("Lachsfilet 250 g","Fleisch",4.99,"250 g"),
("Bananen 1 kg","Obst",1.49,"1 kg"),("Äpfel Elstar 1 kg","Obst",2.29,"1 kg"),("Erdbeeren 500 g","Obst",2.99,"500 g"),("Tomaten 500 g","Obst",1.79,"500 g"),("Kartoffeln festkochend 2,5 kg","Obst",3.29,"2,5 kg"),
("Toastbrot 500 g","Backwaren",0.99,"500 g"),("Brötchen 6 Stück","Backwaren",1.29,"6 Stk"),("Pizza Salami tiefgekühlt","Tiefkühl",2.19,"1 Stk"),("Eiscreme Vanille 1 l","Tiefkühl",2.49,"1 l"),("Pommes Frites 1 kg","Tiefkühl",1.99,"1 kg"),
("Cola 1,5 l","Getränke",1.19,"1,5 l"),("Mineralwasser 6 x 1,5 l","Getränke",2.99,"6x1,5 l"),("Apfelsaft 1 l","Getränke",1.29,"1 l"),("Röstkaffee 500 g","Getränke",5.99,"500 g"),
("Pils 20 x 0,5 l","Alkohol",13.99,"20x0,5 l"),("Rotwein trocken 0,75 l","Alkohol",3.99,"0,75 l"),("Prosecco 0,75 l","Alkohol",3.49,"0,75 l"),
("Schokolade Vollmilch 100 g","Süßes",0.99,"100 g"),("Kartoffelchips 175 g","Süßes",1.79,"175 g"),("Gummibärchen 200 g","Süßes",1.29,"200 g"),("Haselnüsse 200 g","Süßes",2.49,"200 g"),
("Waschmittel 20 Waschladungen","Drogerie",4.99,"20 WL"),("Toilettenpapier 8 Rollen","Drogerie",3.49,"8 Rollen"),("Duschgel 250 ml","Drogerie",1.49,"250 ml"),("Zahnpasta 75 ml","Drogerie",1.29,"75 ml"),
("Spülmittel 500 ml","Haushalt",1.19,"500 ml"),("Müllbeutel 35 l, 30 Stück","Haushalt",1.79,"30 Stk"),("Batterien AA 8 Stück","Haushalt",4.49,"8 Stk")]
chains={"Penny":1.0,"REWE":1.05,"Kaufland":0.97,"Netto":0.98,"Lidl":0.95,"Aldi Nord":0.94,"Edeka":1.06}
cats={"Milch":"Milch & Käse","Fleisch":"Fleisch & Wurst","Obst":"Obst & Gemüse","Backwaren":"Backwaren","Tiefkühl":"Tiefkühl","Getränke":"Getränke","Alkohol":"Alkohol","Süßes":"Süßes & Snacks","Drogerie":"Drogerie","Haushalt":"Haushalt"}
mon=datetime.date.today(); mon-=datetime.timedelta(days=mon.weekday())
out={}
for ch,f in chains.items():
    offs=[]
    for t,c,p,u in random.sample(prods,random.randint(20,26)):
        old=round(p*random.uniform(1.15,1.7),2); price=round(max(0.29,p*f*random.uniform(0.62,1.0))-0.01,2)
        if random.random()<.18: old=None
        offs.append({"title":t,"price":price,"old":old,"base":u,"unit":u,"from":str(mon),"to":str(mon+datetime.timedelta(days=5)),"cat":cats[c],"note":random.choice(["","","","mit App-Coupon","ab 2 Stück","Aktion"])})
    out[ch]=offs
json.dump(out,open('assets/demo.json','w'),ensure_ascii=False)
print(sum(len(v) for v in out.values()),"Beispielangebote")
