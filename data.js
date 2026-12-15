'use strict';
/* Startinhalt: eigene Rezepte, angepasst an den Ninja Combi 12-in-1 (SFP700EU).
   Die Kategorien sind die 12 Funktionen des Geräts. Grenzen laut Bedienungsanleitung:
   Heißluft-Frittieren 150–240 °C (bis 1 Std.), Backen 120–210 °C, Grillen bis 30 Min.,
   Combi Meals 150–240 °C (bis 60 Min.), Combi Crisp 150–240 °C (bis 45 Min.),
   Combi Backen 105–210 °C (bis 1 Std. 15 Min.), Teiggare 20–35 °C,
   Anbraten/Sautieren Stufe 1–5 (Tür offen), Slow Cooking LO 6–12 Std. / HI 4–12 Std.
   Zeiten, Temperaturen und Wassermengen sind Richtwerte. */

const NINJA_DATA_VERSION = 8;

const START_CATS = [
  { id: 'heiss',  name: 'Heißluft-Frittieren', color: '#C8553D' },
  { id: 'cm',     name: 'Combi Meals',         color: '#8A5A2B' },
  { id: 'cc',     name: 'Combi Crisp',         color: '#B5472E' },
  { id: 'cb',     name: 'Combi Backen',        color: '#C98A2B' },
  { id: 'backen', name: 'Backen',              color: '#D9A441' },
  { id: 'grill',  name: 'Grillen',             color: '#9C2F2F' },
  { id: 'dampf',  name: 'Dämpfen',             color: '#4F8A99' },
  { id: 'rp',     name: 'Reis/Pasta',          color: '#6B8F4E' },
  { id: 'saut',   name: 'Anbraten/Sautieren',  color: '#A0522D' },
  { id: 'slow',   name: 'Slow Cooking',        color: '#6E4B3A' },
  { id: 'tg',     name: 'Teiggare',            color: '#B8860B' },
  { id: 'aufw',   name: 'Aufwärmen',           color: '#7A6556' }
];

// So wird der Ninja für jede Funktion eingestellt (Standard; einzelne Rezepte können das ergänzen).
const NINJA_SETUP = {
  heiss: 'SmartSwitch auf AIR FRY/COOKER stellen und HEISSLUFT-FRITTIEREN wählen.|Crisper-Gittereinsatz in die Combi-Pfanne legen. Pfanne auf Ebene 1 (unten) einschieben.|Kein Wasser einfüllen. Tipp: 5 Minuten mehr einstellen, dann ist das Gerät vorgeheizt, bevor das Essen hineinkommt.',
  cm: 'SmartSwitch auf COMBI COOKER stellen und COMBI MEALS wählen.|Combi-Pfanne mit Reis oder Nudeln und Flüssigkeit auf Ebene 1 (unten). Backblech mit Fleisch oder Fisch und Gemüse auf Ebene 2 (oben).|Nicht vorheizen. Das Gerät baut erst Dampf auf, dann läuft die Zeit.',
  cc: 'SmartSwitch auf COMBI COOKER stellen und COMBI CRISP wählen.|Wasser in die Combi-Pfanne gießen (Menge steht bei den Zutaten), Crisper-Gittereinsatz hineinlegen. Pfanne auf Ebene 1.|Das Gerät baut erst Dampf auf, dann läuft die Zeit. Innen saftig, außen knusprig.',
  cb: 'SmartSwitch auf COMBI COOKER stellen und COMBI BACKEN wählen (105 bis 210 °C).|Etwa 250 ml Wasser in die Combi-Pfanne gießen, Crisper-Gittereinsatz hineinlegen und die Form daraufstellen. Pfanne auf Ebene 1.|Das Vorheizen (Dampf aufbauen) dauert etwa 20 Minuten. Erst danach läuft die Zeit.',
  backen: 'SmartSwitch auf AIR FRY/COOKER stellen und BACKEN wählen (120 bis 210 °C).|Backblech mit Backpapier oder mit der Form darauf auf Ebene 1 (unten) einschieben.|Das Gerät heizt etwa 3 Minuten vor, dann läuft die Zeit.',
  grill: 'SmartSwitch auf AIR FRY/COOKER stellen und GRILLEN wählen.|Essen auf das Backblech legen und auf Ebene 2 (oben) einschieben, nah an der Hitze.|Grillen geht höchstens 30 Minuten. Nach der Hälfte der Zeit wenden.',
  dampf: 'SmartSwitch auf COMBI COOKER stellen und DÄMPFEN wählen.|Etwa 500 ml Wasser in die Combi-Pfanne gießen, Crisper-Gittereinsatz hineinlegen, Essen auf das Gitter. Pfanne auf Ebene 1.|Das Gerät bringt das Wasser erst zum Kochen, dann läuft die Zeit.',
  rp: 'SmartSwitch auf COMBI COOKER stellen und REIS/PASTA wählen. Mit den Pfeilen zwischen Reis und Pasta umschalten.|Alles kommt direkt in die Combi-Pfanne, ohne Gittereinsatz. Pfanne auf Ebene 1.|Nach dem Garen hält das Gerät warm.',
  saut: 'SmartSwitch auf AIR FRY/COOKER stellen und ANBRATEN/SAUTIEREN wählen.|Combi-Pfanne ohne Gittereinsatz auf Ebene 1. Die Tür bleibt dabei offen.|Stufe 5 (Hi) zum Anbraten, Stufe 2 bis 3 zum Köcheln. Nur Holz- oder Silikonlöffel benutzen, kein Metall.',
  slow: 'Zuerst ANBRATEN/SAUTIEREN (Tür offen) zum Anbraten, wenn das Rezept es sagt.|Dann SLOW COOKING wählen. Nur die Combi-Pfanne ohne Gittereinsatz, Pfanne auf Ebene 1, Tür zu.|LO: 6 bis 12 Stunden, HI: 4 bis 12 Stunden. Danach hält das Gerät automatisch warm.',
  tg: 'Funktion TEIGGARE wählen (20 bis 35 °C).|Crisper-Gittereinsatz in die Combi-Pfanne legen, die Schüssel mit dem Teig daraufstellen. Pfanne auf Ebene 1, Tür zu.|Danach Pfanne und Gitter herausnehmen und zum Backen BACKEN wählen.',
  aufw: 'Funktion AUFWÄRMEN wählen.|Crisper-Gittereinsatz in die Combi-Pfanne legen und das Essen darauf verteilen. Pfanne auf Ebene 1.|Zwischendurch nachsehen, bis alles heiß ist.'
};

// R(id, Kategorie, Titel, Minuten, Temperatur, Portionen, "Zutat|Zutat", "Schritt|Schritt", "Extra-Hinweis zur Einstellung")
function R(id, cat, title, time, temp, serv, ing, steps, setup) {
  var c = START_CATS.find(function (x) { return x.id === cat; });
  return {
    id: id, dev: 'ninja', cat: cat, title: title, fn: c ? c.name : '',
    time: time, temp: temp, serv: serv,
    setup: (NINJA_SETUP[cat] || '').split('|').concat(setup ? setup.split('|') : []),
    ing: ing.split('|'), steps: steps.split('|'),
    fav: false, img: null, start: true
  };
}

const START_RECIPES = [
  /* ========== Heißluft-Frittieren ========== */
  R('h01','heiss','Knusprige Hähnchenschenkel',35,'200 °C',4,
    '8 Hähnchenunterschenkel|2 EL Öl|2 TL Paprikapulver edelsüß|1 TL Knoblauchpulver|1 TL Salz|1/2 TL Pfeffer',
    'Schenkel mit Küchenpapier gut trocken tupfen.|Öl und Gewürze mischen und die Schenkel damit rundum einreiben.|Nebeneinander auf das Gitter legen und bei 200 °C 30 bis 35 Minuten garen. Nach der Hälfte der Zeit mit einer Silikonzange wenden.|Fertig, wenn der Fleischsaft klar ist (Kerntemperatur ca. 75 °C).'),
  R('h02','heiss','Selbstgemachte Pommes',25,'200 °C',2,
    '500 g festkochende Kartoffeln|1,5 EL Öl|1/2 TL Salz|1 TL Paprikapulver',
    'Kartoffeln schälen, in Stifte schneiden und 15 Minuten in kaltes Wasser legen.|Gründlich trocken tupfen und mit Öl, Salz und Paprika mischen.|Auf dem Gitter verteilen und bei 200 °C 20 bis 25 Minuten garen. Zwischendurch zweimal die Pfanne schütteln.'),
  R('h03','heiss','Chicken Nuggets',15,'190 °C',3,
    '400 g Hähnchenbrust|2 EL Mehl|1 Ei|60 g Paniermehl|1 TL Paprikapulver|Salz und Pfeffer|1 EL Öl',
    'Hähnchenbrust in mundgerechte Stücke schneiden, salzen und pfeffern.|Nacheinander in Mehl, verquirltem Ei und Paniermehl (mit Paprika gemischt) wenden.|Mit etwas Öl beträufeln und mit Abstand auf das Gitter legen.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden.'),
  R('h04','heiss','Süßkartoffel-Wedges',25,'200 °C',3,
    '2 große Süßkartoffeln|1,5 EL Öl|1 TL Paprikapulver|1/2 TL Salz|1 TL getrockneter Thymian',
    'Süßkartoffeln gut waschen und in Spalten schneiden.|Mit Öl und Gewürzen vermengen.|Bei 200 °C 20 bis 25 Minuten garen, nach der Hälfte der Zeit wenden.'),
  R('h05','heiss','Knusprige Fischstäbchen vom Seelachs',12,'200 °C',2,
    '300 g Seelachsfilet|3 EL Mehl|1 Ei|50 g Paniermehl|Salz und Pfeffer|1 Spritzer Zitronensaft',
    'Fisch in fingerdicke Stäbchen schneiden, salzen und mit Zitrone beträufeln.|In Mehl, Ei und Paniermehl wenden.|Bei 200 °C 10 bis 12 Minuten garen, einmal vorsichtig wenden.'),
  R('h06','heiss','Curry-Blumenkohl',18,'200 °C',3,
    '1 kleiner Blumenkohl|2 EL Öl|1 TL Currypulver|1/2 TL Salz|2 EL geriebener Parmesan',
    'Blumenkohl in kleine Röschen teilen.|Mit Öl, Curry und Salz mischen.|Bei 200 °C 15 bis 18 Minuten garen, zwischendurch schütteln.|In den letzten 3 Minuten den Parmesan darüberstreuen.'),
  R('h07','heiss','Saftige Frikadellen',18,'180 °C',4,
    '500 g gemischtes Hackfleisch|1 Brötchen vom Vortag|1 Ei|1 kleine Zwiebel|1 TL Senf|Salz, Pfeffer, Paprikapulver',
    'Brötchen in Wasser einweichen und gut ausdrücken. Zwiebel fein würfeln.|Alle Zutaten verkneten und 8 Frikadellen formen.|Auf das Gitter legen und bei 180 °C 15 bis 18 Minuten garen, einmal wenden.'),
  R('h08','heiss','Hähnchenflügel mit Honig-Senf',28,'200 °C',3,
    '800 g Hähnchenflügel|1 EL Öl|Salz und Pfeffer|2 EL Honig|1 EL Senf|1 EL Sojasauce',
    'Flügel mit Öl, Salz und Pfeffer mischen.|Bei 200 °C 20 Minuten garen, einmal wenden.|Honig, Senf und Sojasauce verrühren und die Flügel damit mischen.|Noch 5 bis 8 Minuten garen, bis sie glänzen und knusprig sind.'),
  R('h09','heiss','Halloumi-Sticks',10,'190 °C',2,
    '250 g Halloumi|1 EL Öl|1 TL Oregano|1 TL Honig',
    'Halloumi in fingerdicke Stäbchen schneiden.|Mit Öl und Oregano mischen.|Bei 190 °C 8 bis 10 Minuten garen, einmal wenden.|Mit Honig beträufeln und warm servieren.'),
  R('h10','heiss','Zucchini-Pommes',15,'200 °C',2,
    '2 Zucchini|1 Ei|3 EL Paniermehl|2 EL geriebener Parmesan|Salz und Pfeffer',
    'Zucchini in Stifte schneiden.|Ei verquirlen, Paniermehl und Parmesan mischen.|Die Stifte erst durchs Ei, dann durch die Panade ziehen.|Bei 200 °C 12 bis 15 Minuten garen.'),
  R('h11','heiss','Falafel',18,'190 °C',3,
    '1 Dose Kichererbsen (ca. 240 g abgetropft)|1 kleine Zwiebel|1 Knoblauchzehe|3 EL Mehl|1 TL Kreuzkümmel|1 Bund Petersilie|Salz|1 EL Öl',
    'Kichererbsen abtropfen lassen und mit Zwiebel, Knoblauch, Petersilie und Gewürzen grob pürieren.|Mehl unterrühren und kleine Bällchen formen.|Mit Öl bestreichen.|Bei 190 °C 15 bis 18 Minuten garen, einmal wenden.'),
  R('h12','heiss','Knuspriger Rosenkohl',18,'200 °C',3,
    '500 g Rosenkohl|1,5 EL Öl|1/2 TL Salz|1 EL Honig|1 EL Zitronensaft',
    'Rosenkohl putzen und halbieren.|Mit Öl und Salz mischen.|Bei 200 °C 15 bis 18 Minuten garen, zwischendurch schütteln.|Honig und Zitronensaft verrühren und kurz vor dem Servieren darübergeben.'),
  R('h13','heiss','Cornflakes-Hähnchenschnitzel',18,'190 °C',3,
    '3 kleine Hähnchenbrustfilets|4 EL Mehl|1 Ei|80 g zerdrückte Cornflakes (ungesüßt)|Salz, Pfeffer, Paprikapulver|1 EL Öl',
    'Filets flach klopfen und würzen.|In Mehl, verquirltem Ei und den Cornflakes wenden.|Mit etwas Öl beträufeln.|Bei 190 °C 15 bis 18 Minuten garen, einmal wenden.'),
  R('h14','heiss','Schnitzel Wiener Art',15,'190 °C',2,
    '2 Schweineschnitzel|Salz und Pfeffer|3 EL Mehl|1 Ei|60 g Paniermehl|1 EL Öl|Zitronenspalten',
    'Schnitzel dünn klopfen, salzen und pfeffern.|In Mehl, Ei und Paniermehl wenden und die Panade leicht andrücken.|Mit Öl beträufeln.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden. Mit Zitrone servieren.'),
  R('h15','heiss','Kartoffelecken mit Kräuterquark',25,'200 °C',3,
    '600 g Kartoffeln|2 EL Öl|1 TL Paprikapulver|Salz|250 g Quark|2 EL Milch|1 EL Schnittlauch',
    'Kartoffeln gut waschen und in Spalten schneiden.|Mit Öl, Paprika und Salz mischen.|Bei 200 °C 20 bis 25 Minuten garen, zwischendurch wenden.|Quark mit Milch, Schnittlauch und Salz verrühren und dazu servieren.'),
  R('h16','heiss','Gefüllte Champignons',12,'180 °C',2,
    '8 große Champignons|100 g Frischkäse|1 Knoblauchzehe|2 EL geriebener Käse|1 EL Petersilie|Salz und Pfeffer',
    'Stiele aus den Champignons drehen und fein hacken.|Mit Frischkäse, Knoblauch, Petersilie und Gewürzen verrühren.|Die Köpfe füllen und mit Käse bestreuen.|Aufrecht auf das Gitter setzen und bei 180 °C 10 bis 12 Minuten garen.'),
  R('h17','heiss','Mozzarella-Sticks',8,'200 °C',3,
    '250 g Mozzarella (fest)|2 EL Mehl|1 Ei|60 g Paniermehl|1 TL Oregano|Salz',
    'Mozzarella in Stäbchen schneiden und gut trocken tupfen.|In Mehl, Ei und Paniermehl (mit Oregano) wenden. Für eine dickere Panade wiederholen.|Mindestens 30 Minuten einfrieren, damit der Käse nicht ausläuft.|Gefroren bei 200 °C 6 bis 8 Minuten garen.'),
  R('h18','heiss','Knusprige Zwiebelringe',12,'190 °C',2,
    '2 große Zwiebeln|3 EL Mehl|1 TL Paprikapulver|1 Ei|50 g Paniermehl|Salz',
    'Zwiebeln in dicke Ringe schneiden.|In Mehl mit Paprika, Ei und Paniermehl wenden.|Bei 190 °C 8 bis 12 Minuten garen, einmal wenden.'),
  R('h19','heiss','Möhren-Pastinaken-Chips',15,'160 °C',2,
    '2 Möhren|1 Pastinake|1 EL Öl|Salz|1 Prise Paprikapulver',
    'Gemüse hauchdünn hobeln und trocken tupfen.|Mit Öl, Salz und Paprika mischen.|Bei 160 °C 12 bis 15 Minuten garen, öfter schütteln und auf Bräunung achten.'),
  R('h20','heiss','Lachs mit Honig-Senf-Kruste',12,'190 °C',2,
    '2 Lachsfilets|1 EL Senf|1 EL Honig|2 EL Paniermehl|1 TL Dill|Salz und Pfeffer',
    'Lachs trocken tupfen, salzen und pfeffern.|Senf und Honig verrühren und auf dem Fisch verstreichen.|Paniermehl mit Dill darüberstreuen und andrücken.|Mit der Hautseite nach unten bei 190 °C 10 bis 12 Minuten garen.'),
  R('h21','heiss','Köfte mit Joghurtsauce',15,'190 °C',4,
    '500 g Rinderhack|1 kleine Zwiebel|1 Knoblauchzehe|1 TL Kreuzkümmel|1 TL Paprikapulver|1 EL Petersilie|Salz|200 g Joghurt|1 TL Zitronensaft',
    'Zwiebel reiben und mit Hack, Knoblauch und Gewürzen verkneten.|Längliche Röllchen formen.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden.|Joghurt mit Zitronensaft und Salz verrühren und dazu reichen.'),
  R('h23','heiss','Datteln im Speckmantel',10,'190 °C',4,
    '16 Datteln, entsteint|8 Scheiben Speck|16 Mandeln',
    'In jede Dattel eine Mandel stecken.|Speckscheiben halbieren, die Datteln damit umwickeln und mit einem Zahnstocher fixieren.|Bei 190 °C 8 bis 10 Minuten garen, einmal wenden.'),
  R('h24','heiss','Knusprige Gnocchi',15,'200 °C',2,
    '500 g Gnocchi (Kühlregal)|1 EL Öl|1 TL italienische Kräuter|Salz|2 EL Parmesan|Tomatensauce zum Dippen',
    'Gnocchi mit Öl, Kräutern und Salz mischen.|Bei 200 °C 12 bis 15 Minuten garen, zwischendurch schütteln.|Mit Parmesan bestreuen und mit Tomatensauce servieren.'),
  R('h25','heiss','Gemüse-Frikadellen',15,'190 °C',3,
    '2 Möhren|1 Zucchini|1 Ei|4 EL Semmelbrösel|50 g Feta|Salz und Pfeffer',
    'Möhren und Zucchini fein raspeln und gut ausdrücken.|Mit Ei, Bröseln, zerbröckeltem Feta und Gewürzen verkneten.|Kleine Frikadellen formen.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden.'),
  R('h26','heiss','Garnelen im Knuspermantel',8,'200 °C',2,
    '250 g Garnelen, geschält|2 EL Mehl|1 Ei|50 g Paniermehl|Salz|Zitronenspalten',
    'Garnelen trocken tupfen und salzen.|In Mehl, Ei und Paniermehl wenden.|Bei 200 °C 6 bis 8 Minuten garen, einmal wenden. Mit Zitrone servieren.'),
  R('h27','heiss','Fisch mit Kräuterkruste',12,'190 °C',2,
    '2 Fischfilets (Seelachs oder Kabeljau)|3 EL Paniermehl|1 EL weiche Butter|1 EL Petersilie|1 TL Senf|Salz und Pfeffer',
    'Fisch würzen und dünn mit Senf bestreichen.|Paniermehl, Butter und Petersilie mischen und auf dem Fisch andrücken.|Ein Stück Backpapier auf das Gitter legen, Fisch darauf.|Bei 190 °C 10 bis 12 Minuten garen.'),
  R('h28','heiss','Putenschnitzel mit Parmesankruste',15,'190 °C',2,
    '2 Putenschnitzel|3 EL Paniermehl|3 EL geriebener Parmesan|1 Ei|Salz und Pfeffer',
    'Schnitzel flach klopfen und würzen.|Erst durch das verquirlte Ei, dann durch Paniermehl mit Parmesan ziehen.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden.'),
  R('h29','heiss','Hokkaido-Kürbis-Spalten',20,'200 °C',3,
    '1 kleiner Hokkaido|2 EL Öl|1 TL Paprikapulver|Salz|1 Zweig Rosmarin',
    'Kürbis entkernen und in Spalten schneiden (die Schale darf dranbleiben).|Mit Öl, Gewürzen und Rosmarin mischen.|Bei 200 °C 15 bis 20 Minuten garen, einmal wenden.'),
  R('fr01','heiss','Knuspriger Frühstücksspeck',8,'190 °C',2,
    '8 Scheiben Frühstücksspeck',
    'Speckscheiben nebeneinander auf das Gitter legen, nicht überlappen.|Bei 190 °C 6 bis 8 Minuten garen, bis er knusprig ist.|Auf Küchenpapier abtropfen lassen.'),
  R('fr05','heiss','Süßkartoffel-Hash',20,'200 °C',2,
    '1 große Süßkartoffel|1 Paprika|1 Zwiebel|1 EL Öl|1 TL Paprikapulver|Salz|2 Eier zum Servieren',
    'Süßkartoffel, Paprika und Zwiebel in kleine Würfel schneiden.|Mit Öl, Paprikapulver und Salz mischen.|Ein Stück Backpapier mit Löchern auf das Gitter legen, Würfel darauf verteilen.|Bei 200 °C 15 bis 20 Minuten garen, zwischendurch schütteln. Mit Spiegeleiern servieren.'),
  R('fr07','heiss','French Toast',8,'180 °C',2,
    '4 Scheiben Toast|2 Eier|100 ml Milch|1 TL Zimt|1 EL Zucker|1 EL Butter',
    'Eier, Milch, Zimt und Zucker verquirlen.|Toastscheiben kurz darin wenden.|Mit etwas flüssiger Butter bestreichen und auf Backpapier auf das Gitter legen.|Bei 180 °C 6 bis 8 Minuten garen, einmal wenden.'),
  R('bs03','heiss','Kartoffel-Rösti',18,'200 °C',2,
    '500 g festkochende Kartoffeln|1 kleine Zwiebel|1 EL Öl|Salz und Pfeffer',
    'Kartoffeln und Zwiebel grob raspeln und kräftig ausdrücken.|Mit Öl, Salz und Pfeffer mischen.|Zu flachen Talern formen und auf Backpapier auf das Gitter legen.|Bei 200 °C 15 bis 18 Minuten garen, einmal wenden.'),
  R('bs04','heiss','Süßkartoffelpommes',22,'200 °C',2,
    '500 g Süßkartoffeln|1 EL Öl|1 EL Speisestärke|Salz|1 TL Paprikapulver',
    'Süßkartoffeln in dünne Stifte schneiden.|Mit Stärke, Öl und Gewürzen mischen, damit sie knuspriger werden.|Bei 200 °C 18 bis 22 Minuten garen und zwischendurch schütteln.'),
  R('bs06','heiss','Knusprige Kichererbsen',15,'200 °C',2,
    '1 Dose Kichererbsen|1 EL Öl|1 TL Paprikapulver|1/2 TL Salz|1 Prise Chili',
    'Kichererbsen abspülen und sehr gut trocken tupfen.|Mit Öl und Gewürzen mischen.|Bei 200 °C 12 bis 15 Minuten garen, zwischendurch schütteln.'),
  R('bs07','heiss','Knoblauchbrot',6,'180 °C',4,
    '1 Baguette|80 g weiche Butter|2 Knoblauchzehen|1 EL Petersilie|Salz',
    'Butter mit gepresstem Knoblauch, Petersilie und Salz verrühren.|Baguette einschneiden, ohne ganz durchzuschneiden, und die Butter hineinstreichen. Bei Bedarf halbieren, damit es in die Pfanne passt.|Bei 180 °C 5 bis 6 Minuten knusprig garen.'),
  R('bs10','heiss','Tortilla-Chips selbstgemacht',6,'170 °C',3,
    '4 Weizentortillas|1 EL Öl|1/2 TL Salz|1 TL Paprikapulver',
    'Tortillas mit Öl bestreichen, würzen und in Dreiecke schneiden.|Bei 170 °C 4 bis 6 Minuten garen, bis sie knusprig sind. Auf Bräunung achten, sie werden schnell dunkel.'),
  R('s03','heiss','Gebackene Banane mit Schokolade',10,'180 °C',2,
    '2 Bananen|40 g Schokolade|1 EL gehackte Nüsse|1 Prise Zimt',
    'Bananen mit der Schale der Länge nach aufschneiden, aber nicht durchtrennen.|Schokolade und Nüsse in die Öffnung füllen.|Aufrecht auf das Gitter legen.|Bei 180 °C 8 bis 10 Minuten garen und mit Zimt bestäuben.'),
  R('s07','heiss','Gebackene Ananas mit Zimt',10,'190 °C',2,
    '4 Ananasscheiben|1 EL Honig|1 TL Zimt|Vanilleeis',
    'Ananasscheiben trocken tupfen und mit Honig und Zimt bestreichen.|Bei 190 °C 8 bis 10 Minuten garen, einmal wenden.|Mit einer Kugel Eis servieren.'),

  /* ========== Combi Meals (3 Teile auf einmal) ========== */
  R('k17','cm','Curry-Hähnchen mit Reis und Paprika',20,'200 °C',3,
    'Unten: 200 g Basmatireis|Unten: 400 ml Hühnerbrühe|Oben: 400 g Hähnchenbrust|Oben: 1 rote Paprika|Oben: 1 Zwiebel|1 EL Öl|1 TL Currypulver|Salz und Pfeffer',
    'Reis abspülen und mit der Brühe in die Combi-Pfanne geben.|Hähnchen würfeln, Paprika und Zwiebel in Streifen schneiden. Mit Öl, Curry, Salz und Pfeffer mischen und auf dem Backblech verteilen.|Pfanne auf Ebene 1, Blech auf Ebene 2 einschieben.|COMBI MEALS bei 200 °C 18 bis 20 Minuten.|Reis mit einer Gabel auflockern und alles zusammen servieren.'),
  R('cm01','cm','Lachs mit Zitronenreis und Brokkoli',20,'200 °C',2,
    'Unten: 150 g Basmatireis|Unten: 300 ml Gemüsebrühe|Unten: Schale von 1/2 Bio-Zitrone|Oben: 2 Lachsfilets|Oben: 1 kleiner Brokkoli|1 EL Olivenöl|Salz, Pfeffer, Dill',
    'Reis abspülen und mit Brühe und Zitronenschale in die Combi-Pfanne geben.|Brokkoli in Röschen teilen, mit Öl und Salz mischen und auf das Backblech legen. Lachs würzen und dazulegen.|Pfanne auf Ebene 1, Blech auf Ebene 2.|COMBI MEALS bei 200 °C 16 bis 18 Minuten.|Mit Dill und einem Spritzer Zitrone servieren.'),
  R('cm02','cm','Würstchen mit Kartoffelwürfeln und Möhren',25,'200 °C',3,
    'Unten: 600 g festkochende Kartoffeln|Unten: 250 ml Wasser|Unten: 1/2 TL Salz|Oben: 6 Bratwürste|Oben: 3 Möhren|1 EL Öl|1 TL Paprikapulver',
    'Kartoffeln in kleine Würfel (ca. 2 cm) schneiden und mit Wasser und Salz in die Combi-Pfanne geben.|Möhren in Stifte schneiden, mit Öl und Paprika mischen und mit den Würstchen auf das Backblech legen.|Pfanne auf Ebene 1, Blech auf Ebene 2.|COMBI MEALS bei 200 °C 22 bis 25 Minuten. Würstchen nach 15 Minuten einmal wenden.|Kartoffeln abgießen, falls noch Wasser übrig ist.'),
  R('cm03','cm','Hackbällchen mit Tomaten-Nudeln',20,'190 °C',4,
    'Unten: 250 g kurze Nudeln (z. B. Orzo oder Penne)|Unten: 400 g passierte Tomaten|Unten: 350 ml Gemüsebrühe|Oben: 400 g Rinderhack|Oben: 1 Ei|Oben: 2 EL Paniermehl|Oben: 1 Zucchini|Salz, Pfeffer, Oregano|Parmesan zum Servieren',
    'Nudeln, Tomaten, Brühe, Salz und Oregano in der Combi-Pfanne verrühren.|Hack mit Ei, Paniermehl, Salz und Pfeffer verkneten und kleine Bällchen formen. Mit Zucchinischeiben auf das Backblech legen.|Pfanne auf Ebene 1, Blech auf Ebene 2.|COMBI MEALS bei 190 °C 18 bis 20 Minuten.|Nudeln umrühren, Bällchen daraufsetzen und mit Parmesan servieren.'),

  /* ========== Combi Crisp (innen saftig, außen knusprig) ========== */
  R('wn05','cc','Knuspriges Brathähnchen',45,'200 °C',3,
    '1 kleines Hähnchen (ca. 1,2 kg)|250 ml Wasser für die Pfanne|2 EL Öl|2 TL Paprikapulver|1 TL Salz|1/2 TL Pfeffer|1 Zitrone|Thymian',
    'Hähnchen innen und außen trocken tupfen, mit Öl und Gewürzen einreiben.|Zitrone und Thymian in den Bauchraum geben.|Wasser in die Combi-Pfanne gießen, Gitter einlegen und das Hähnchen mit der Brust nach oben daraufsetzen.|COMBI CRISP bei 200 °C 40 bis 45 Minuten.|Fertig bei klarem Saft an der Keule (ca. 75 °C Kerntemperatur). 10 Minuten ruhen lassen.'),
  R('wn09','cc','Knusprige Entenkeulen',40,'190 °C',2,
    '2 Entenkeulen|250 ml Wasser für die Pfanne|1 TL Salz|1/2 TL Pfeffer|1 TL Majoran|1 Apfel|1 Orange',
    'Entenkeulen trocken tupfen, die Haut mehrfach einstechen und mit Salz, Pfeffer und Majoran einreiben.|Apfel und Orange in Stücke schneiden und ins Wasser in der Combi-Pfanne legen (das gibt Aroma für die Soße).|Gitter einlegen, Keulen mit der Haut nach oben daraufsetzen.|COMBI CRISP bei 190 °C 40 Minuten.|Den Saft aus der Pfanne als Soße benutzen.'),
  R('h22','cc','Zarte Spareribs',40,'180 °C',3,
    '1 kg Schweinerippchen|250 ml Wasser für die Pfanne|2 TL Paprikapulver|1 TL Zucker|1 TL Salz|1/2 TL Pfeffer|3 EL BBQ-Sauce',
    'Auf der Rückseite die dünne Haut ablösen.|Mit Paprika, Zucker, Salz und Pfeffer einreiben und in Stücke teilen, die in die Pfanne passen.|Wasser in die Combi-Pfanne, Gitter einlegen, Rippchen darauf.|COMBI CRISP bei 180 °C 35 Minuten.|Mit BBQ-Sauce bestreichen und mit HEISSLUFT-FRITTIEREN bei 200 °C noch 5 Minuten glasieren.'),
  R('b20','cc','Hähnchenschenkel mit Kartoffeln',35,'200 °C',3,
    '4 Hähnchenschenkel|600 g kleine Kartoffeln|250 ml Wasser für die Pfanne|2 EL Öl|1 TL Paprikapulver|Salz|1 Zweig Rosmarin',
    'Kartoffeln halbieren und mit Öl, Salz und Rosmarin mischen.|Schenkel mit Paprika und Salz einreiben.|Wasser in die Combi-Pfanne, Gitter einlegen. Kartoffeln darauf verteilen, Schenkel obenauf legen.|COMBI CRISP bei 200 °C 30 bis 35 Minuten.'),
  R('bs01','cc','Ofenkartoffeln mit Kräutern',25,'210 °C',4,
    '800 g kleine Kartoffeln|120 ml Wasser für die Pfanne|3 EL Öl|1 TL Salz|1 Zweig Rosmarin|2 Knoblauchzehen',
    'Kartoffeln waschen und halbieren.|Mit Öl, Salz, Rosmarin und angedrücktem Knoblauch mischen.|Wasser in die Combi-Pfanne, Gitter einlegen, Kartoffeln mit der Schnittfläche nach oben darauf.|COMBI CRISP bei 210 °C 22 bis 25 Minuten.'),
  R('bs08','cc','Ofenkartoffel mit Kräuterquark',40,'200 °C',2,
    '2 große Kartoffeln|120 ml Wasser für die Pfanne|1 EL Öl|Salz|250 g Quark|1 EL Schnittlauch|1 TL Zitronensaft',
    'Kartoffeln waschen, mehrmals mit einer Gabel einstechen und mit Öl und Salz einreiben.|Wasser in die Combi-Pfanne, Gitter einlegen, Kartoffeln darauf.|COMBI CRISP bei 200 °C 35 bis 40 Minuten, bis sie weich sind.|Quark mit Schnittlauch, Zitronensaft und Salz verrühren, Kartoffeln einschneiden und füllen.'),
  R('cc01','cc','Krustenbraten-Würfel vom Schweinebauch',40,'200 °C',4,
    '800 g Schweinebauch mit Schwarte|250 ml Wasser für die Pfanne|1 TL Salz|1 TL Kümmel|1/2 TL Pfeffer',
    'Schwarte mit einem scharfen Messer im Abstand von 1 cm einschneiden. Fleisch in Würfel von etwa 4 cm schneiden.|Mit Salz, Kümmel und Pfeffer einreiben, Schwarte gut salzen.|Wasser in die Combi-Pfanne, Gitter einlegen, Würfel mit der Schwarte nach oben darauf.|COMBI CRISP bei 200 °C 40 Minuten, bis die Schwarte aufpoppt.'),

  /* ========== Combi Backen (mit Dampf: saftig) ========== */
  R('b02','cb','Zitronen-Rührkuchen',40,'160 °C',8,
    '200 g weiche Butter|180 g Zucker|4 Eier|250 g Mehl|1 TL Backpulver|Saft und Schale von 1 Bio-Zitrone|100 g Puderzucker',
    'Butter und Zucker cremig rühren, Eier einzeln unterrühren.|Mehl und Backpulver untermischen, Zitronenschale und 2 EL Saft zugeben.|In eine kleine, gefettete Kastenform füllen, die auf das Gitter passt.|COMBI BACKEN bei 160 °C 35 bis 40 Minuten, Stäbchenprobe machen.|Puderzucker mit 2 EL Zitronensaft verrühren und den Kuchen glasieren.'),
  R('b07','cb','Saftiges Bananenbrot',45,'160 °C',8,
    '3 reife Bananen|200 g Mehl|80 g Zucker|2 Eier|80 ml Öl|1 TL Backpulver|1 TL Zimt',
    'Bananen zerdrücken und mit Eiern, Öl und Zucker verrühren.|Mehl, Backpulver und Zimt unterheben.|In eine kleine, gefettete Kastenform füllen.|COMBI BACKEN bei 160 °C 40 bis 45 Minuten, Stäbchenprobe machen.'),
  R('b08','cb','Versunkener Apfelkuchen',40,'160 °C',8,
    '3 Äpfel|150 g weiche Butter|150 g Zucker|3 Eier|200 g Mehl|2 TL Backpulver|1 TL Zimt',
    'Äpfel schälen und in Spalten schneiden.|Butter und Zucker cremig rühren, Eier einzeln unterrühren.|Mehl mit Backpulver unterheben und den Teig in eine gefettete Springform (ca. 20 cm) streichen.|Äpfel eindrücken und mit Zimt bestreuen.|COMBI BACKEN bei 160 °C 35 bis 40 Minuten, Stäbchenprobe machen.'),
  R('b09','cb','Kleiner Käsekuchen',45,'150 °C',6,
    '500 g Quark|150 g Zucker|2 Eier|1 Päckchen Vanillepuddingpulver|100 ml Milch|50 g geschmolzene Butter|Saft von 1 Zitrone',
    'Alle Zutaten zu einer glatten Masse verrühren.|In eine gefettete Springform (ca. 20 cm) gießen.|COMBI BACKEN bei 150 °C 40 bis 45 Minuten. Durch den Dampf reißt die Oberfläche kaum. Die Mitte darf noch leicht wackeln.|Vollständig auskühlen lassen, am besten über Nacht.'),
  R('b10','cb','Quark-Öl-Brötchen',22,'180 °C',6,
    '400 g Mehl|1 Päckchen Backpulver|250 g Quark|6 EL Milch|6 EL Öl|1 Ei|1 TL Salz|Sesam oder Mohn',
    'Alle Zutaten (außer Sesam) zu einem glatten Teig verkneten.|6 Brötchen formen, oben einschneiden, mit Wasser bestreichen und bestreuen.|Mit Abstand auf ein Stück Backpapier auf das Gitter setzen.|COMBI BACKEN bei 180 °C 18 bis 22 Minuten goldbraun backen.'),
  R('b03','cb','Kartoffelgratin',40,'180 °C',4,
    '800 g festkochende Kartoffeln|200 ml Sahne|100 ml Milch|1 Knoblauchzehe|100 g geriebener Käse|Salz, Pfeffer, Muskat',
    'Kartoffeln schälen und in dünne Scheiben hobeln.|Sahne und Milch mit Knoblauch, Salz, Pfeffer und Muskat verrühren.|Kartoffeln in eine gefettete, ofenfeste Form schichten, die auf das Gitter passt, und die Sahne darübergießen.|Mit Käse bestreuen.|COMBI BACKEN bei 180 °C 35 bis 40 Minuten, bis die Kartoffeln weich und die Oberfläche goldbraun ist.'),
  R('b04','cb','Klassische Lasagne',40,'180 °C',4,
    '250 g Hackfleisch|1 Zwiebel|500 ml passierte Tomaten|9 Lasagneplatten|400 ml Béchamelsauce|100 g geriebener Käse|Salz, Pfeffer, Oregano',
    'Sauce vorher in der Combi-Pfanne mit ANBRATEN/SAUTIEREN machen: Zwiebel und Hack auf Stufe 5 anbraten, Tomaten und Gewürze zugeben und auf Stufe 3 10 Minuten köcheln. In eine Schüssel umfüllen, Pfanne ausspülen.|Abwechselnd Sauce, Platten und Béchamel in eine Auflaufform schichten, die auf das Gitter passt.|Mit Käse bestreuen.|COMBI BACKEN bei 180 °C 35 bis 40 Minuten. Durch den Dampf werden die Platten schön weich.'),
  R('b17','cb','Saftiger Hackbraten',40,'180 °C',4,
    '500 g Hackfleisch|1 eingeweichtes Brötchen|1 Ei|1 Zwiebel|1 EL Senf|1 EL Tomatenmark|Salz, Pfeffer, Paprikapulver',
    'Alle Zutaten gut verkneten.|Zu einem Laib formen und in eine kleine Form oder auf Backpapier auf das Gitter legen.|COMBI BACKEN bei 180 °C 35 bis 40 Minuten. Der Dampf hält ihn saftig.|10 Minuten ruhen lassen und in Scheiben schneiden.'),
  R('b18','cb','Schweinebraten mit Kruste',75,'180 °C',4,
    '1 kg Schweinebraten mit Schwarte|1 TL Salz|1 TL Kümmel|1/2 TL Pfeffer|1 Zwiebel|300 ml Brühe statt Wasser für die Pfanne',
    'Schwarte kreuzweise einschneiden und mit Salz, Kümmel und Pfeffer einreiben.|Brühe und Zwiebelstücke in die Combi-Pfanne geben, Gitter einlegen, Braten mit der Schwarte nach oben darauf.|COMBI BACKEN bei 180 °C 65 Minuten.|Für die Kruste HEISSLUFT-FRITTIEREN bei 220 °C 10 Minuten, bis die Schwarte knusprig ist.|15 Minuten ruhen lassen. Die Brühe aus der Pfanne ist die Soße.'),

  /* ========== Backen ========== */
  R('b01','backen','Schoko-Muffins',22,'170 °C',6,
    '200 g Mehl|100 g Zucker|2 EL Backkakao|1 TL Backpulver|1 Ei|150 ml Milch|80 ml Öl|80 g Schokotropfen',
    'Mehl, Zucker, Kakao und Backpulver mischen.|Ei, Milch und Öl verrühren und zur Mehlmischung geben.|Schokotropfen unterheben, nicht zu lange rühren.|In Silikon-Muffinförmchen füllen und auf das Backblech stellen.|BACKEN bei 170 °C 18 bis 22 Minuten. Stäbchenprobe machen.'),
  R('b05','backen','Pizza Margherita',14,'210 °C',2,
    '1 Pizzateig (siehe Rezept „Pizzateig gehen lassen“ unter Teiggare)|4 EL passierte Tomaten|125 g Mozzarella|Basilikum|1 EL Olivenöl|Salz und Oregano',
    'Teig auf Backpapier in Größe des Backblechs ausrollen.|Mit Tomaten bestreichen, würzen und mit Mozzarella belegen.|Mit dem Backpapier auf das Backblech ziehen.|BACKEN bei 210 °C 12 bis 14 Minuten.|Mit Basilikum und Olivenöl servieren.'),
  R('b06','backen','Lauch-Quiche',40,'180 °C',6,
    '1 Rolle Mürbeteig|2 Stangen Lauch|100 g Schinkenwürfel|200 ml Sahne|3 Eier|100 g geriebener Käse|Salz und Muskat',
    'Lauch in Ringe schneiden und in der Combi-Pfanne mit ANBRATEN/SAUTIEREN auf Stufe 4 kurz dünsten. Pfanne herausnehmen.|Teig in eine Quicheform (ca. 22 cm) legen und mit einer Gabel einstechen.|Lauch und Schinken darauf verteilen. Sahne, Eier, Käse und Gewürze verquirlen und darübergießen.|Form auf das Backblech stellen. BACKEN bei 180 °C 35 bis 40 Minuten.'),
  R('b11','backen','Flammkuchen',12,'210 °C',2,
    '1 Rolle Flammkuchenteig|150 g Schmand|100 g Speckwürfel|1 Zwiebel|Salz, Pfeffer, Muskat',
    'Teig auf Backblech-Größe zuschneiden (Rest für einen zweiten Durchgang).|Schmand würzen und auf den Teig streichen.|Zwiebelringe und Speck darauf verteilen.|BACKEN bei 210 °C 10 bis 12 Minuten, bis die Ränder knusprig sind.'),
  R('b13','backen','Ofengemüse mit Feta',30,'200 °C',3,
    '2 Paprika|1 Zucchini|2 Möhren|1 rote Zwiebel|200 g Feta|3 EL Olivenöl|Kräuter der Provence|Salz und Pfeffer',
    'Gemüse in mundgerechte Stücke schneiden und mit Öl, Kräutern, Salz und Pfeffer mischen.|Auf dem Backblech verteilen.|BACKEN bei 200 °C 20 Minuten.|Feta darüberbröckeln und weitere 8 bis 10 Minuten backen.'),
  R('b14','backen','Pizzabrötchen',12,'200 °C',4,
    '4 Brötchen vom Vortag|4 EL passierte Tomaten|100 g geriebener Käse|Salami oder Schinken|1 TL Oregano',
    'Brötchen halbieren.|Mit Tomaten bestreichen und mit Oregano würzen.|Mit Belag und Käse belegen und auf das Backblech setzen.|BACKEN bei 200 °C 10 bis 12 Minuten.'),
  R('b15','backen','Brokkoli-Hähnchen-Auflauf',35,'190 °C',3,
    '400 g Hähnchenbrust|1 Brokkoli|200 ml Sahne|100 g geriebener Käse|1 Knoblauchzehe|Salz und Pfeffer',
    'Brokkoli vorher mit DÄMPFEN 3 Minuten vorgaren.|Hähnchen würfeln und mit Brokkoli in eine Auflaufform geben.|Sahne mit Knoblauch, Salz und Pfeffer verrühren und darübergießen. Mit Käse bestreuen.|Form auf das Backblech stellen. BACKEN bei 190 °C 30 bis 35 Minuten.'),
  R('b16','backen','Gefüllte Paprika',35,'190 °C',4,
    '4 Paprika|300 g Hackfleisch|100 g gekochter Reis|1 Zwiebel|150 g Tomatensauce|50 g geriebener Käse|Salz und Pfeffer',
    'Deckel der Paprika abschneiden und die Kerne entfernen.|Hack mit Zwiebel in der Combi-Pfanne mit ANBRATEN/SAUTIEREN Stufe 5 anbraten, Reis und die Hälfte der Sauce untermischen. Pfanne herausnehmen.|Paprika füllen, in eine Auflaufform stellen, restliche Sauce darum verteilen und Käse darüberstreuen.|Form auf das Backblech. BACKEN bei 190 °C 30 bis 35 Minuten.'),
  R('b19','backen','Lachs-Spinat-Auflauf',30,'190 °C',3,
    '300 g Lachsfilet|300 g Blattspinat (TK, aufgetaut und ausgedrückt)|200 ml Sahne|100 g geriebener Käse|1 Knoblauchzehe|Salz und Pfeffer',
    'Spinat mit Knoblauch, Salz und Pfeffer in eine Auflaufform geben.|Lachs in Stücke schneiden und darauflegen.|Sahne darübergießen und mit Käse bestreuen.|Form auf das Backblech. BACKEN bei 190 °C 25 bis 30 Minuten.'),
  R('s01','backen','Bratäpfel mit Marzipan',25,'180 °C',4,
    '4 Äpfel|80 g Marzipan|2 EL gehackte Mandeln|1 EL Rosinen|1 TL Zimt|1 EL Butter|Vanillesauce zum Servieren',
    'Kerngehäuse der Äpfel ausstechen.|Marzipan, Mandeln, Rosinen und Zimt mischen und in die Äpfel füllen.|Mit Butterflöckchen belegen und in eine kleine Form auf das Backblech setzen.|BACKEN bei 180 °C 20 bis 25 Minuten, bis die Äpfel weich sind.|Mit Vanillesauce servieren.'),
  R('s02','backen','Saftige Brownies',25,'170 °C',9,
    '150 g Zartbitterschokolade|120 g Butter|150 g Zucker|2 Eier|80 g Mehl|1 Prise Salz|50 g gehackte Nüsse (optional)',
    'Schokolade und Butter vorsichtig schmelzen.|Zucker und Eier unterrühren, dann Mehl und Salz einrühren.|Teig in eine eckige Form (ca. 20 x 20 cm) mit Backpapier füllen und auf das Backblech stellen.|BACKEN bei 170 °C 22 bis 25 Minuten. Innen darf er noch leicht feucht sein.|Auskühlen lassen und in Stücke schneiden.'),
  R('s04','backen','Schnelle Zimtschnecken',22,'180 °C',6,
    '300 g Mehl|1 Päckchen Backpulver|75 g Zucker|150 g Quark|5 EL Milch|5 EL Öl|50 g weiche Butter|3 EL Zucker|2 EL Zimt',
    'Mehl, Backpulver, Zucker, Quark, Milch und Öl zu einem Teig kneten.|Zu einem Rechteck ausrollen, mit Butter bestreichen, mit Zimt und Zucker bestreuen.|Aufrollen, in 6 Scheiben schneiden und auf Backpapier auf das Backblech setzen.|BACKEN bei 180 °C 18 bis 22 Minuten.'),
  R('s05','backen','Apfel-Crumble',25,'180 °C',4,
    '4 Äpfel|1 TL Zimt|100 g Mehl|80 g kalte Butter|70 g Zucker|30 g Haferflocken',
    'Äpfel würfeln, mit Zimt mischen und in eine Auflaufform geben.|Mehl, Butter, Zucker und Haferflocken zu Streuseln krümeln und darauf verteilen.|Form auf das Backblech. BACKEN bei 180 °C 20 bis 25 Minuten.|Warm mit Vanillesauce servieren.'),
  R('s06','backen','Schokoküchlein mit flüssigem Kern',11,'180 °C',2,
    '100 g Zartbitterschokolade|80 g Butter|2 Eier|40 g Zucker|1 EL Mehl',
    'Schokolade und Butter schmelzen.|Eier mit Zucker schaumig schlagen, Schokolade und Mehl unterrühren.|In zwei gefettete ofenfeste Förmchen füllen und auf das Backblech stellen.|BACKEN bei 180 °C 9 bis 11 Minuten. Der Kern soll noch weich sein. Sofort stürzen.'),
  R('s08','backen','Haferflocken-Kekse',12,'170 °C',12,
    '100 g weiche Butter|80 g Zucker|1 Ei|120 g Haferflocken|80 g Mehl|1/2 TL Backpulver|50 g Rosinen',
    'Butter, Zucker und Ei verrühren.|Haferflocken, Mehl, Backpulver und Rosinen unterheben.|Kleine Häufchen mit Abstand auf Backpapier auf das Backblech setzen und flach drücken (in 2 Durchgängen).|BACKEN bei 170 °C 10 bis 12 Minuten.'),
  R('s09','backen','Kaiserschmarrn',17,'180 °C',2,
    '3 Eier|150 ml Milch|100 g Mehl|2 EL Zucker|1 EL Butter|1 Handvoll Rosinen|Puderzucker',
    'Eier trennen. Eigelb mit Milch, Mehl und Zucker glatt rühren, Eiweiß steif schlagen und unterheben.|Butter in einer Auflaufform auf dem Backblech kurz schmelzen lassen, Teig einfüllen, Rosinen darüberstreuen.|BACKEN bei 180 °C etwa 12 Minuten, dann mit zwei Gabeln zerreißen und weitere 5 Minuten bräunen.|Mit Puderzucker bestäuben.'),
  R('fr02','backen','Gebackene Eier im Brötchen',18,'180 °C',4,
    '4 Brötchen|4 Eier|50 g geriebener Käse|1 EL Schnittlauch|Salz und Pfeffer',
    'Von den Brötchen einen Deckel abschneiden und eine Mulde aushöhlen.|In jede Mulde ein Ei aufschlagen, würzen und mit Käse bestreuen.|Auf das Backblech setzen. BACKEN bei 180 °C 14 bis 18 Minuten, bis das Eiweiß fest ist.|Mit Schnittlauch bestreuen.'),
  R('fr03','backen','Omelett-Muffins',18,'170 °C',6,
    '6 Eier|100 ml Milch|1 Paprika|60 g Schinkenwürfel|50 g geriebener Käse|Salz und Pfeffer',
    'Eier mit Milch, Salz und Pfeffer verquirlen.|Paprika würfeln und mit Schinken und Käse in Silikon-Muffinförmchen verteilen.|Eiermasse darübergießen und die Förmchen auf das Backblech stellen.|BACKEN bei 170 °C 15 bis 18 Minuten.'),
  R('fr04','backen','Bananen-Hafer-Frühstückskuchen',25,'180 °C',6,
    '2 reife Bananen|150 g Haferflocken|200 ml Milch|1 Ei|1 TL Backpulver|1 TL Zimt|Heidelbeeren (nach Wunsch)',
    'Bananen zerdrücken und mit Ei und Milch verrühren.|Haferflocken, Backpulver und Zimt unterrühren.|In eine kleine Auflaufform füllen, mit Beeren belegen und auf das Backblech stellen.|BACKEN bei 180 °C 22 bis 25 Minuten.'),
  R('wn01','backen','Butterplätzchen zum Ausstechen',10,'170 °C',30,
    '250 g Mehl|125 g kalte Butter|100 g Zucker|1 Ei|1 Päckchen Vanillezucker|1 Prise Salz',
    'Alle Zutaten schnell zu einem glatten Teig kneten und 30 Minuten kühl stellen.|Teig dünn ausrollen und Plätzchen ausstechen.|Auf Backpapier auf das Backblech legen (in mehreren Durchgängen).|BACKEN bei 170 °C 8 bis 10 Minuten hell backen.|Nach Belieben mit Zuckerguss verzieren.'),
  R('wn02','backen','Vanillekipferl',12,'160 °C',30,
    '200 g Mehl|150 g kalte Butter|70 g gemahlene Mandeln|70 g Zucker|2 Päckchen Vanillezucker|Puderzucker',
    'Mehl, Butter, Mandeln und Zucker verkneten und 30 Minuten kühlen.|Kleine Rollen formen und zu Hörnchen biegen.|Auf Backpapier auf das Backblech legen (in mehreren Durchgängen).|BACKEN bei 160 °C 10 bis 12 Minuten hell backen.|Noch warm in Vanillezucker und Puderzucker wenden.'),
  R('wn03','backen','Lebkuchen vom Blech',18,'170 °C',12,
    '250 g Mehl|150 g Honig|100 g Zucker|2 Eier|2 EL Lebkuchengewürz|1 TL Backpulver|100 g gemahlene Haselnüsse|Zuckerguss',
    'Honig leicht erwärmen und mit Zucker und Eiern verrühren.|Mehl, Backpulver, Gewürz und Haselnüsse unterkneten.|Teig auf Backpapier etwa 1 cm dick in Größe des Backblechs ausstreichen.|BACKEN bei 170 °C 15 bis 18 Minuten. Noch warm mit Zuckerguss bestreichen und in Stücke schneiden.'),

  /* ========== Grillen ========== */
  R('g01','grill','Nackensteaks vom Grill',14,'240 °C',4,
    '4 Schweinenackensteaks (je ca. 200 g)|2 EL Öl|1 TL Paprikapulver|1 TL Knoblauchpulver|Salz und Pfeffer',
    'Steaks 20 Minuten vorher aus dem Kühlschrank nehmen.|Mit Öl und Gewürzen einreiben und auf das Backblech legen.|GRILLEN bei 240 °C je Seite 6 bis 7 Minuten.|Zwei Minuten ruhen lassen, dann anschneiden.'),
  R('g02','grill','Hähnchenspieße mit Joghurt-Marinade',16,'240 °C',4,
    '500 g Hähnchenbrust|150 g Joghurt|1 EL Öl|1 TL Paprikapulver|1 TL Kreuzkümmel|1 Knoblauchzehe|1 rote Paprika|Salz|Kurze Holzspieße (passend fürs Blech)',
    'Joghurt mit Öl, Gewürzen und Knoblauch verrühren.|Hähnchen würfeln und mindestens 30 Minuten darin marinieren.|Mit Paprikastücken auf kurze Spieße stecken und auf das Backblech legen.|GRILLEN bei 240 °C 14 bis 16 Minuten, nach der Hälfte wenden.'),
  R('g03','grill','Bunte Gemüsespieße',14,'240 °C',3,
    '1 Zucchini|1 rote Paprika|1 gelbe Paprika|1 rote Zwiebel|200 g Champignons|2 EL Öl|Kräuter der Provence|Salz und Pfeffer|Kurze Holzspieße',
    'Gemüse in gleich große Stücke schneiden.|Mit Öl, Kräutern, Salz und Pfeffer mischen und auf kurze Spieße stecken.|Auf das Backblech legen.|GRILLEN bei 240 °C 12 bis 14 Minuten, zwischendurch wenden.'),
  R('g04','grill','Knoblauch-Garnelen',7,'240 °C',2,
    '300 g Garnelen, geschält|2 Knoblauchzehen|2 EL Olivenöl|1 TL Zitronensaft|Salz|Petersilie',
    'Garnelen mit Öl, Zitronensaft, Knoblauch und Salz mischen und 10 Minuten ziehen lassen.|Nebeneinander auf das Backblech legen.|GRILLEN bei 240 °C 3 bis 4 Minuten je Seite, bis sie rosa sind.|Mit Petersilie bestreuen.'),
  R('g05','grill','Burger-Patties',11,'240 °C',4,
    '500 g Rinderhack|1 TL Salz|1/2 TL Pfeffer|4 Burgerbrötchen|4 Scheiben Käse|Salat und Tomate|Burgersauce',
    'Hack mit Salz und Pfeffer vorsichtig mischen und 4 flache Patties formen.|Auf das Backblech legen. GRILLEN bei 240 °C je Seite 4 bis 5 Minuten.|Käse in der letzten Minute auflegen.|Brötchenhälften mit der Schnittfläche nach oben 1 Minute mitgrillen. Burger belegen.'),
  R('g06','grill','Maiskolben mit Kräuterbutter',12,'240 °C',4,
    '4 Maiskolben, vorgekocht (halbiert, damit sie aufs Blech passen)|2 EL weiche Butter|1 TL Paprikapulver|Salz|1 EL gehackte Petersilie',
    'Butter mit Paprika, Salz und Petersilie verrühren.|Maiskolben mit der Hälfte der Butter einstreichen und auf das Backblech legen.|GRILLEN bei 240 °C 10 bis 12 Minuten, dabei zweimal drehen.|Mit der restlichen Butter servieren.'),
  R('g07','grill','Lammkoteletts mit Rosmarin',8,'240 °C',2,
    '4 Lammkoteletts|1 EL Olivenöl|2 Knoblauchzehen|1 TL Rosmarin|Salz und Pfeffer',
    'Koteletts mit Öl, Knoblauch, Rosmarin und Gewürzen einreiben und 20 Minuten ziehen lassen.|Auf das Backblech legen.|GRILLEN bei 240 °C je Seite 3 bis 4 Minuten.|Zwei Minuten ruhen lassen.'),
  R('g08','grill','Rumpsteak',8,'240 °C',2,
    '2 Rumpsteaks (je ca. 200 g, 2 cm dick)|1 EL Öl|Salz und Pfeffer|1 EL Butter|1 Zweig Thymian',
    'Steaks 30 Minuten vorher aus dem Kühlschrank nehmen und mit Öl einreiben.|Gerät 5 Minuten mit GRILLEN bei 240 °C vorheizen, dann Steaks auf dem Backblech einschieben.|Je Seite 3 bis 4 Minuten grillen (medium).|Salzen, pfeffern und mit Butter und Thymian 3 Minuten ruhen lassen.'),
  R('g09','grill','BBQ-Hähnchenschenkel',25,'220 °C',4,
    '4 Hähnchenschenkel|1 EL Öl|1 TL Paprikapulver|Salz und Pfeffer|3 EL BBQ-Sauce',
    'Schenkel mit Öl und Gewürzen einreiben und auf das Backblech legen.|GRILLEN bei 220 °C etwa 20 Minuten, nach 10 Minuten wenden.|Mit BBQ-Sauce bestreichen und noch 5 Minuten grillen.|Fertig bei klarem Fleischsaft (ca. 75 °C Kerntemperatur).'),
  R('g10','grill','Gegrilltes Mittelmeergemüse',12,'240 °C',3,
    '1 Zucchini|1 Aubergine|2 Paprika|3 EL Olivenöl|Salz|2 EL Balsamico',
    'Gemüse in fingerdicke Scheiben oder Streifen schneiden.|Mit Öl und Salz mischen und auf dem Backblech verteilen.|GRILLEN bei 240 °C je Seite 5 bis 6 Minuten.|Mit Balsamico beträufeln.'),
  R('g11','grill','Lachs vom Grill mit Dill',10,'230 °C',2,
    '2 Lachsfilets mit Haut|1 EL Öl|Salz und Pfeffer|1 EL Dill|1/2 Zitrone',
    'Lachs mit Öl einreiben, salzen und pfeffern.|Mit der Hautseite nach unten auf Backpapier auf das Backblech legen.|GRILLEN bei 230 °C 8 bis 10 Minuten, nicht wenden.|Mit Dill und Zitronensaft servieren.'),
  R('g12','grill','Bratwürste im Brötchen',14,'220 °C',4,
    '4 Bratwürste|4 Brötchen|Senf|Röstzwiebeln',
    'Bratwürste auf das Backblech legen.|GRILLEN bei 220 °C 12 bis 14 Minuten, nach der Hälfte wenden.|Aufgeschnittene Brötchen in der letzten Minute kurz mitgrillen.|Würste mit Senf und Röstzwiebeln in die Brötchen legen.'),
  R('bs05','grill','Überbackene Nachos',5,'240 °C',3,
    '150 g Tortillachips|150 g geriebener Käse|2 EL Jalapeños (Glas)|Salsa|Saure Sahne',
    'Chips auf Backpapier auf dem Backblech verteilen.|Mit Käse und Jalapeños bestreuen.|GRILLEN bei 240 °C 3 bis 5 Minuten, bis der Käse geschmolzen ist. Dabeibleiben, das geht schnell.|Mit Salsa und saurer Sahne servieren.'),

  /* ========== Dämpfen ========== */
  R('d01','dampf','Lachs auf Gemüsebett',12,'',2,
    '2 Lachsfilets|1 Zucchini|2 Möhren|1/2 Zitrone|Salz und Pfeffer|1 TL Dill',
    'Gemüse in dünne Streifen schneiden und auf das Gitter legen.|Lachs würzen, mit Zitrone beträufeln und obenauf legen.|DÄMPFEN 10 bis 12 Minuten, bis der Fisch zart ist.|Mit Dill bestreuen.'),
  R('d02','dampf','Pellkartoffeln',25,'',4,
    '800 g kleine Kartoffeln|1 TL Salz|Quark oder Butter zum Servieren',
    'Kartoffeln gründlich waschen, große halbieren.|Auf das Gitter legen.|DÄMPFEN 20 bis 25 Minuten, bis sie weich sind (Messerprobe).|Pellen und mit Quark oder Butter servieren.'),
  R('d03','dampf','Brokkoli und Möhren',10,'',3,
    '1 Brokkoli|3 Möhren|1 EL Butter|Salz|Muskat',
    'Brokkoli in Röschen teilen, Möhren in Scheiben schneiden.|Möhren auf das Gitter legen und 3 Minuten DÄMPFEN.|Brokkoli dazulegen und weitere 6 bis 7 Minuten dämpfen.|Mit Butter, Salz und Muskat abschmecken.'),
  R('d04','dampf','Zitronen-Hähnchenbrust',20,'',2,
    '2 Hähnchenbrüste|1/2 Zitrone|1 TL Thymian|Salz und Pfeffer|1 EL Olivenöl',
    'Hähnchenbrüste würzen und mit Zitronensaft und Öl beträufeln.|Zitronenscheiben darauflegen und auf das Gitter setzen.|DÄMPFEN 18 bis 20 Minuten, bis das Fleisch durchgegart ist.|Kurz ruhen lassen und in Scheiben schneiden.'),
  R('d05','dampf','Frühstückseier nach Wunsch',11,'',4,
    '4 bis 6 Eier|Salz und Butter zum Servieren',
    'Eier direkt aus dem Kühlschrank auf das Gitter legen.|DÄMPFEN: weich 6 bis 7 Minuten, wachsweich 8 Minuten, hart 11 Minuten.|Kalt abschrecken und servieren.'),
  R('d06','dampf','Blumenkohl mit Butterbröseln',12,'',3,
    '1 Blumenkohl|2 EL Butter|3 EL Paniermehl|Salz|1 Prise Muskat',
    'Blumenkohl in Röschen teilen und auf das Gitter legen.|DÄMPFEN 10 bis 12 Minuten.|Butter in einer kleinen Pfanne auf dem Herd zerlassen und das Paniermehl darin goldbraun rösten (oder Brösel mit Butter vermischt 3 Minuten mit HEISSLUFT-FRITTIEREN bei 180 °C rösten).|Blumenkohl mit Salz und Muskat würzen und die Brösel darübergeben.'),
  R('d07','dampf','Kabeljau mit Zitrone',10,'',2,
    '2 Kabeljaufilets|1/2 Zitrone|Salz und Pfeffer|1 EL Dill|1 EL Butter',
    'Fisch würzen, mit Zitronenscheiben belegen und auf ein Stück Backpapier auf das Gitter legen.|DÄMPFEN 8 bis 10 Minuten, bis er sich leicht zerteilen lässt.|Mit Dill und zerlassener Butter servieren.'),
  R('d08','dampf','Spargel mit Butter',12,'',2,
    '500 g weißer Spargel|1 TL Salz|1 TL Zucker|2 EL Butter|Kartoffeln zum Servieren',
    'Spargel schälen, holzige Enden abschneiden und bei Bedarf halbieren.|Mit Salz und Zucker würzen und auf das Gitter legen.|DÄMPFEN 10 bis 12 Minuten.|Mit zerlassener Butter und Kartoffeln servieren.'),
  R('d09','dampf','Maiskolben aus dem Dampf',18,'',4,
    '4 Maiskolben (halbiert)|2 EL Butter|Salz',
    'Maiskolben von Blättern und Fäden befreien und halbieren.|Auf das Gitter legen.|DÄMPFEN 15 bis 18 Minuten.|Mit Butter und Salz servieren.'),
  R('d10','dampf','Gedämpfte Süßkartoffeln',18,'',3,
    '2 Süßkartoffeln|1 EL Butter|Salz|1 Prise Zimt (nach Wunsch)',
    'Süßkartoffeln schälen und in dicke Scheiben schneiden.|Auf das Gitter legen.|DÄMPFEN 15 bis 18 Minuten, bis sie weich sind.|Mit Butter, Salz und etwas Zimt servieren.'),
  R('d11','dampf','Asia-Hähnchen aus dem Dampf',20,'',2,
    '2 Hähnchenbrüste|1 EL Sojasauce|1 TL frischer Ingwer|1 Knoblauchzehe|1 TL Sesamöl|1 Frühlingszwiebel',
    'Hähnchen mit Sojasauce, Ingwer, Knoblauch und Sesamöl 15 Minuten marinieren.|Auf Backpapier auf das Gitter legen.|DÄMPFEN 18 bis 20 Minuten, bis es durchgegart ist.|In Scheiben schneiden und mit Frühlingszwiebelringen bestreuen.'),
  R('wn08','dampf','Glasierte Möhren',12,'',4,
    '500 g Möhren|1 EL Butter|1 EL Honig|Salz|1 EL Petersilie',
    'Möhren schälen und in Scheiben schneiden.|Auf das Gitter legen und 8 bis 10 Minuten DÄMPFEN.|Gitter herausnehmen, Wasser ausgießen. Butter und Honig in der Combi-Pfanne mit ANBRATEN/SAUTIEREN Stufe 3 schmelzen, Möhren 2 Minuten darin schwenken.|Mit Salz und Petersilie servieren.'),
  R('bs02','dampf','Kartoffelpüree',22,'',4,
    '800 g mehligkochende Kartoffeln|200 ml Milch|40 g Butter|Salz|1 Prise Muskat',
    'Kartoffeln schälen, in gleich große Würfel schneiden und auf das Gitter legen.|DÄMPFEN 18 bis 22 Minuten, bis sie ganz weich sind.|In eine Schüssel geben und kurz ausdampfen lassen.|Mit warmer Milch und Butter stampfen, mit Salz und Muskat abschmecken.'),

  /* ========== Reis/Pasta ========== */
  R('k01','rp','Lockerer Basmatireis',15,'',3,
    '250 g Basmatireis|375 ml Wasser|1 Prise Salz|1 TL Butter',
    'Reis in einem Sieb kalt abspülen, bis das Wasser klar ist.|Mit Wasser, Salz und Butter in die Combi-Pfanne geben und glatt streichen.|REIS/PASTA, Einstellung REIS, starten.|Nach dem Ende 5 Minuten im Warmhalten ruhen lassen und mit einer Gabel auflockern.'),
  R('k02','rp','Spaghetti in Tomatensauce aus einer Pfanne',20,'',4,
    '400 g Spaghetti (halbiert)|500 g passierte Tomaten|700 ml Wasser|1 Zwiebel|2 Knoblauchzehen|1 EL Olivenöl|1 TL Zucker|Salz, Pfeffer, Basilikum|Parmesan',
    'Zwiebel und Knoblauch würfeln und mit ANBRATEN/SAUTIEREN Stufe 4 im Öl 3 Minuten dünsten (Tür offen).|Tomaten, Wasser, Zucker und Gewürze zugeben, Spaghetti hineinlegen, sodass sie bedeckt sind.|Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Einmal umrühren, abschmecken und mit Basilikum und Parmesan servieren.'),
  R('k10','rp','Penne Bolognese aus einer Pfanne',30,'',4,
    '400 g Hackfleisch|1 Zwiebel|1 Möhre|2 EL Tomatenmark|500 g passierte Tomaten|600 ml Wasser|300 g Penne|1 TL Oregano|Salz und Pfeffer',
    'Zwiebel und Möhre fein würfeln. Mit dem Hack bei ANBRATEN/SAUTIEREN Stufe 5 krümelig braten (Tür offen).|Tomatenmark 1 Minute mitrösten, Tomaten, Wasser und Gewürze zugeben.|Penne einrühren, sie sollen bedeckt sein.|Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Umrühren und abschmecken.'),
  R('k18','rp','Penne in Lachs-Sahne-Sauce',20,'',3,
    '300 g Penne|200 g Lachs|200 ml Sahne|500 ml Wasser|1 Zwiebel|1 EL Dill|Salz und Pfeffer|1 Spritzer Zitronensaft',
    'Zwiebel würfeln und mit ANBRATEN/SAUTIEREN Stufe 4 kurz dünsten.|Sahne, Wasser, Salz und Penne zugeben.|Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Lachs würfeln, nach dem Ende unterrühren und 4 Minuten im Warmhalten gar ziehen lassen.|Mit Dill, Pfeffer und Zitrone abschmecken.'),
  R('k07','rp','Tomaten-Risotto',25,'',3,
    '250 g Risottoreis|1 Zwiebel|1 EL Butter|750 ml heiße Brühe|200 g Kirschtomaten|50 g Parmesan|Salz und Pfeffer',
    'Zwiebel in Butter mit ANBRATEN/SAUTIEREN Stufe 3 glasig dünsten, Reis 1 Minute mitrühren.|Brühe zugeben.|Tür schließen, REIS/PASTA, Einstellung REIS, starten.|Halbierte Tomaten und Parmesan unterrühren, 3 Minuten ziehen lassen und abschmecken.'),

  /* ========== Anbraten/Sautieren (wie ein Herd, Tür offen) ========== */
  R('k04','saut','Bunte Gemüsesuppe',30,'Stufe 5 / 3',4,
    '3 Möhren|2 Kartoffeln|1 Zucchini|1 Zwiebel|1 l Gemüsebrühe|1 EL Öl|Petersilie|Salz und Pfeffer',
    'Gemüse waschen, schälen und klein würfeln.|Zwiebel im Öl auf Stufe 5 anschwitzen, Möhren und Kartoffeln kurz mitbraten.|Mit Brühe aufgießen, auf Stufe 3 etwa 20 Minuten köcheln. Zucchini nach 10 Minuten dazugeben.|Abschmecken und mit Petersilie bestreuen.'),
  R('k05','saut','Linseneintopf',35,'Stufe 5 / 3',4,
    '250 g Tellerlinsen|2 Möhren|2 Kartoffeln|1 Zwiebel|1,2 l Brühe|2 Wiener Würstchen|1 EL Essig|1 Lorbeerblatt|Salz und Pfeffer',
    'Gemüse würfeln, Linsen abspülen.|Zwiebel auf Stufe 5 anbraten. Gemüse, Linsen, Lorbeer und Brühe zugeben.|Auf Stufe 3 etwa 25 bis 30 Minuten köcheln, bis die Linsen weich sind.|Würstchenscheiben dazugeben, mit Essig, Salz und Pfeffer abschmecken.'),
  R('k06','saut','Hähnchen-Curry mit Kokosmilch',25,'Stufe 5 / 3',4,
    '500 g Hähnchenbrust|1 Zwiebel|2 EL Currypaste|1 Dose Kokosmilch (400 ml)|1 rote Paprika|100 g Erbsen|Salz|Reis zum Servieren (Rezept unter Reis/Pasta)',
    'Hähnchen würfeln und mit der Zwiebel auf Stufe 5 anbraten.|Currypaste 1 Minute mitbraten.|Kokosmilch und Paprikastücke zugeben, auf Stufe 3 etwa 15 Minuten köcheln. Erbsen zuletzt dazugeben.|Mit Reis servieren.'),
  R('k08','saut','Kartoffelsuppe mit Würstchen',30,'Stufe 5 / 3',4,
    '800 g Kartoffeln|2 Möhren|1 Zwiebel|1 l Brühe|2 Wiener Würstchen|1 TL Majoran|Salz und Pfeffer',
    'Kartoffeln, Möhren und Zwiebel würfeln.|Zwiebel auf Stufe 5 anbraten, Gemüse kurz mitbraten und mit Brühe aufgießen.|Auf Stufe 3 etwa 20 Minuten köcheln, bis alles weich ist.|Einen Teil mit dem Kartoffelstampfer zerdrücken, Würstchenscheiben hineingeben und abschmecken.'),
  R('k11','saut','Cremige Kürbissuppe',25,'Stufe 5 / 3',4,
    '1 Hokkaido-Kürbis (ca. 800 g)|1 Zwiebel|600 ml Brühe|150 ml Kokosmilch|1 TL Ingwer|Salz und Pfeffer',
    'Kürbis entkernen und würfeln (die Schale darf dranbleiben).|Zwiebel auf Stufe 5 anbraten, Kürbis kurz mitbraten, mit Brühe aufgießen.|Auf Stufe 3 etwa 15 Minuten weich köcheln.|Pfanne herausnehmen, mit einem Stabmixer pürieren (Pfanne nicht zerkratzen), Kokosmilch einrühren, abschmecken.'),
  R('k12','saut','Cremiger Milchreis',30,'Stufe 2',3,
    '200 g Milchreis|800 ml Milch|2 EL Zucker|1 Prise Salz|Zimt und Zucker zum Servieren',
    'Milch, Reis, Zucker und Salz in die Combi-Pfanne geben.|Auf Stufe 4 unter Rühren aufkochen lassen.|Auf Stufe 2 schalten und etwa 25 bis 30 Minuten garen. Oft umrühren, damit nichts ansetzt.|Mit Zimt und Zucker servieren.'),
  R('k13','saut','Rotes Linsen-Dal',22,'Stufe 5 / 3',3,
    '200 g rote Linsen|1 Zwiebel|2 Knoblauchzehen|1 TL Curry|1 TL Kurkuma|400 ml Kokosmilch|300 ml Wasser|Salz',
    'Zwiebel und Knoblauch auf Stufe 5 anbraten, Gewürze kurz mitrösten.|Linsen, Kokosmilch und Wasser zugeben.|Auf Stufe 3 etwa 15 bis 20 Minuten köcheln, bis die Linsen zerfallen. Ab und zu umrühren.|Mit Salz abschmecken und mit Reis oder Fladenbrot servieren.'),
  R('k14','saut','Buntes Gemüsecurry',25,'Stufe 5 / 3',4,
    '2 Kartoffeln|1 Paprika|1 Zucchini|1 Zwiebel|2 EL Currypaste|400 ml Kokosmilch|Salz|Reis zum Servieren',
    'Gemüse würfeln, Zwiebel auf Stufe 5 anbraten.|Currypaste kurz mitbraten, Kartoffeln und Kokosmilch zugeben.|Auf Stufe 3 10 Minuten köcheln, dann Paprika und Zucchini dazugeben.|Weitere 8 bis 10 Minuten garen und abschmecken.'),
  R('k15','saut','Grüne Erbsensuppe',20,'Stufe 5 / 3',3,
    '500 g Erbsen (TK)|1 Zwiebel|1 Kartoffel|700 ml Brühe|100 ml Sahne|Salz, Pfeffer, Minze',
    'Zwiebel und Kartoffelwürfel auf Stufe 5 anbraten, mit Brühe aufgießen.|Auf Stufe 3 10 Minuten köcheln, Erbsen zugeben und weitere 5 Minuten garen.|Pürieren, Sahne einrühren und abschmecken.'),
  R('k19','saut','Kartoffel-Lauch-Suppe',25,'Stufe 5 / 3',4,
    '600 g Kartoffeln|2 Stangen Lauch|1 Zwiebel|800 ml Brühe|100 ml Sahne|Salz und Muskat',
    'Kartoffeln würfeln, Lauch in Ringe schneiden.|Zwiebel auf Stufe 5 anbraten, Gemüse kurz mitbraten und mit Brühe aufgießen.|Auf Stufe 3 etwa 20 Minuten köcheln, dann pürieren.|Sahne einrühren und mit Salz und Muskat abschmecken.'),
  R('k20','saut','Cremige Tomatensuppe',20,'Stufe 5 / 3',4,
    '800 g passierte Tomaten|1 Zwiebel|1 Knoblauchzehe|300 ml Brühe|1 TL Zucker|100 ml Sahne|Basilikum|Salz und Pfeffer',
    'Zwiebel und Knoblauch auf Stufe 5 anbraten.|Tomaten, Brühe und Zucker zugeben und auf Stufe 3 15 Minuten köcheln.|Pürieren, Sahne einrühren und abschmecken.|Mit Basilikum servieren.'),
  R('fr08','saut','Porridge mit Apfel',8,'Stufe 3',2,
    '80 g Haferflocken|300 ml Milch|1 Apfel|1 TL Zimt|1 EL Honig',
    'Apfel raspeln.|Haferflocken, Milch und Apfel in die Combi-Pfanne geben.|Auf Stufe 3 unter Rühren 6 bis 8 Minuten köcheln, bis es cremig ist.|Mit Zimt und Honig servieren.'),
  R('bs09','saut','Lockerer Couscous',8,'Stufe 5',3,
    '200 g Couscous|250 ml Brühe|1 EL Olivenöl|1/2 Zitrone|1 EL Petersilie',
    'Brühe und Öl in der Combi-Pfanne auf Stufe 5 aufkochen.|Gerät ausschalten, Couscous einrühren und bei geschlossener Tür 5 Minuten quellen lassen.|Mit einer Gabel auflockern, mit Zitronensaft und Petersilie abschmecken.'),

  /* ========== Slow Cooking ========== */
  R('k03','slow','Chili con Carne',240,'HI',4,
    '500 g Hackfleisch|1 Zwiebel|2 Knoblauchzehen|1 Dose Kidneybohnen|1 Dose Mais|1 Dose gehackte Tomaten|2 EL Tomatenmark|200 ml Wasser|2 TL Paprikapulver|1 TL Kreuzkümmel|Chili und Salz nach Geschmack',
    'Zwiebel, Knoblauch und Hack mit ANBRATEN/SAUTIEREN Stufe 5 krümelig braten (Tür offen).|Tomatenmark und Gewürze 1 Minute mitbraten.|Tomaten, Wasser, abgetropfte Bohnen und Mais einrühren.|Tür schließen, SLOW COOKING auf HI, 4 Stunden.|Abschmecken und servieren.'),
  R('k09','slow','Rindergulasch',420,'LO',4,
    '800 g Rindergulasch|3 Zwiebeln|2 EL Tomatenmark|2 EL Paprikapulver|400 ml Brühe|1 Paprika|Salz, Pfeffer, Kümmel',
    'Fleisch in 2 Portionen mit ANBRATEN/SAUTIEREN Stufe 5 scharf anbraten und herausnehmen.|Zwiebeln anbraten, Tomatenmark und Paprikapulver kurz mitrösten.|Fleisch, Brühe, Paprikawürfel und Gewürze zugeben.|Tür schließen, SLOW COOKING auf LO, 7 Stunden.|Abschmecken. Das Fleisch ist dann butterzart.'),
  R('k16','slow','Hühnersuppe',240,'HI',4,
    '4 Hähnchenschenkel|2 Möhren|1 Zwiebel|100 g Knollensellerie|1,5 l Wasser|2 TL Salz|100 g Suppennudeln',
    'Schenkel, grob geschnittenes Gemüse, Wasser und Salz in die Combi-Pfanne geben.|SLOW COOKING auf HI, 4 Stunden.|Fleisch herausnehmen, von den Knochen lösen und zurückgeben.|Nudeln mit ANBRATEN/SAUTIEREN Stufe 4 (Tür offen) 6 bis 8 Minuten in der Suppe garen. Abschmecken.'),
  R('wn06','slow','Rotkohl',240,'HI',4,
    '1/2 Rotkohl (ca. 600 g)|1 Apfel|1 Zwiebel|3 EL Essig|2 EL Zucker|150 ml Wasser|1 Lorbeerblatt|2 Nelken|Salz',
    'Rotkohl fein hobeln, Apfel und Zwiebel würfeln.|Alles mit Essig, Zucker, Wasser, Lorbeer, Nelken und Salz in die Combi-Pfanne geben und mischen.|SLOW COOKING auf HI, 4 Stunden. Einmal zwischendurch umrühren.|Abschmecken, Lorbeer und Nelken entfernen.'),
  R('wn07','slow','Rinderrouladen',480,'LO',4,
    '4 Rinderrouladen|4 TL Senf|4 Scheiben Speck|2 Gewürzgurken|1 Zwiebel|500 ml Brühe|1 EL Tomatenmark|Salz und Pfeffer',
    'Rouladen salzen, pfeffern und mit Senf bestreichen.|Mit Speck, Zwiebelstreifen und Gurkenstücken belegen, aufrollen und mit Rouladennadeln fixieren.|Mit ANBRATEN/SAUTIEREN Stufe 5 rundum anbraten, Tomatenmark kurz mitrösten, mit Brühe aufgießen.|Tür schließen, SLOW COOKING auf LO, 8 Stunden.|Soße nach Wunsch mit etwas angerührter Stärke binden (Stufe 4, Tür offen).'),
  R('sl01','slow','Pulled Pork',480,'LO',6,
    '1,2 kg Schweinenacken am Stück|2 EL Paprikapulver|1 EL brauner Zucker|1 TL Salz|1 TL Knoblauchpulver|200 ml Apfelsaft|150 ml BBQ-Sauce|Burgerbrötchen und Krautsalat',
    'Gewürze und Zucker mischen und das Fleisch rundum damit einreiben.|Mit ANBRATEN/SAUTIEREN Stufe 5 rundum anbraten (Tür offen).|Apfelsaft angießen.|Tür schließen, SLOW COOKING auf LO, 8 Stunden.|Fleisch mit zwei Gabeln zerzupfen und mit BBQ-Sauce mischen. In Brötchen mit Krautsalat servieren.'),

  /* ========== Teiggare ========== */
  R('tg01','tg','Pizzateig gehen lassen',45,'35 °C',2,
    '250 g Mehl|1/2 Würfel Frischhefe (oder 1 Päckchen Trockenhefe)|150 ml lauwarmes Wasser|1 EL Olivenöl|1 TL Salz',
    'Hefe im Wasser auflösen, mit Mehl, Öl und Salz 5 Minuten zu einem glatten Teig kneten.|In eine ofenfeste Schüssel geben und abdecken.|TEIGGARE bei 35 °C 40 bis 45 Minuten, bis sich der Teig verdoppelt hat.|Weiter geht es mit dem Rezept „Pizza Margherita“ unter Backen.'),
  R('b12','tg','Fladenbrot',65,'35 °C',4,
    '300 g Mehl|1 Päckchen Trockenhefe|180 ml lauwarmes Wasser|1 TL Salz|2 EL Olivenöl|Sesam oder Schwarzkümmel',
    'Alle Zutaten zu einem glatten Teig kneten, in eine Schüssel geben und abdecken.|TEIGGARE bei 35 °C 45 Minuten.|Teig zu einem flachen Fladen in Größe des Backblechs formen, mit Öl bestreichen, Mulden eindrücken und bestreuen.|Gitter und Pfanne herausnehmen. Fladen auf Backpapier auf das Backblech, Ebene 1.|BACKEN bei 200 °C 15 bis 18 Minuten.'),
  R('tg02','tg','Weihnachtlicher Hefezopf',100,'35 °C',10,
    '500 g Mehl|1 Würfel Frischhefe|200 ml lauwarme Milch|70 g Zucker|80 g weiche Butter|1 Ei|1 Prise Salz|1 Eigelb zum Bestreichen|Hagelzucker',
    'Hefe in der Milch auflösen, mit Mehl, Zucker, Butter, Ei und Salz 8 Minuten kneten.|Abgedeckt in einer Schüssel TEIGGARE bei 35 °C 60 Minuten.|In 3 Stränge teilen und einen Zopf flechten, der auf das Backblech passt. Mit Eigelb bestreichen und mit Hagelzucker bestreuen.|Zopf auf Backpapier auf dem Backblech noch 15 Minuten mit TEIGGARE gehen lassen.|BACKEN bei 170 °C 25 bis 30 Minuten goldbraun.'),
  R('tg03','tg','Hefe-Zimtschnecken',100,'35 °C',9,
    '400 g Mehl|1/2 Würfel Frischhefe|180 ml lauwarme Milch|50 g Zucker|60 g weiche Butter|1 Ei|Füllung: 60 g weiche Butter, 80 g brauner Zucker, 2 EL Zimt|Puderzucker-Guss',
    'Hefe in Milch auflösen und mit Mehl, Zucker, Butter und Ei zu einem weichen Teig kneten.|Abgedeckt TEIGGARE bei 35 °C 60 Minuten.|Teig zu einem Rechteck ausrollen, mit Butter bestreichen, Zucker und Zimt daraufstreuen, aufrollen und in 9 Scheiben schneiden.|In eine eckige Form (ca. 20 x 20 cm) setzen und nochmal 15 Minuten TEIGGARE.|Form auf das Backblech. BACKEN bei 170 °C 22 bis 25 Minuten. Mit Guss bestreichen.'),

  /* ========== Aufwärmen ========== */
  R('fr06','aufw','Brötchen aufbacken',6,'',4,
    '4 Brötchen (vom Vortag oder aus dem Tiefkühler)|1 EL Wasser',
    'Brötchen leicht mit Wasser besprühen oder benetzen.|Auf das Gitter legen.|AUFWÄRMEN 4 bis 6 Minuten (tiefgekühlt 8 bis 10 Minuten), bis sie knusprig sind.'),
  R('aw01','aufw','Pizza vom Vortag knusprig aufwärmen',6,'',2,
    '2 bis 4 Stücke Pizza vom Vortag',
    'Pizzastücke nebeneinander auf das Gitter legen.|AUFWÄRMEN 5 bis 6 Minuten.|Der Boden wird wieder knusprig, der Käse schmilzt neu.'),
  R('aw02','aufw','Pommes und Ofenkartoffeln vom Vortag',6,'',2,
    'Reste von Pommes, Wedges oder Ofenkartoffeln',
    'Reste locker auf dem Gitter verteilen, nicht stapeln.|AUFWÄRMEN 5 bis 7 Minuten, nach der Hälfte schütteln.|Sofort servieren, sie sind wieder knusprig.')
];

/* ========== Ninja SLUSHi (FS301EU) ==========
   Programme: Slush, Frozen Cocktail, Frappé, Milkshake, Frozen Juice.
   Regeln laut Anleitung: Füllmenge 475 ml bis 1,9 l, jede Mischung mindestens 5 g Zucker pro 100 ml,
   niemals Eis oder Gefrorenes einfüllen, Frozen Cocktail mit 2,8 bis 16 % Alkohol. */
const SLUSHI_CATS = [
  { id: 'slush',    name: 'Slush',           color: '#3F7CAC' },
  { id: 'juice',    name: 'Frozen Juice',    color: '#E9A23B' },
  { id: 'frappe',   name: 'Frappé',          color: '#7A5230' },
  { id: 'shake',    name: 'Milkshake',       color: '#C27BA0' },
  { id: 'cocktail', name: 'Frozen Cocktail', color: '#9C2F2F' }
];
function slushiSetup(prog) {
  return 'Behälter, Deckel und Tropfschale einsetzen. Füllmenge: mindestens 475 ml, höchstens 1,9 Liter (MAX-Linie).|' +
    'Gerät mit POWER einschalten und das Programm ' + prog + ' wählen.|' +
    'Niemals Eis oder Gefrorenes einfüllen. Die Mischung braucht mindestens 5 g Zucker pro 100 ml, sonst wird sie nicht richtig fest.|' +
    'Tipp: Zutaten vorher im Kühlschrank kalt stellen, dann ist es schneller fertig.|' +
    'Wenn es fertig ist: Becher unter den Hahn stellen und den Hebel langsam ziehen.';
}
const SLUSHI_SETUP = {
  slush: slushiSetup('SLUSH'), juice: slushiSetup('FROZEN JUICE'), frappe: slushiSetup('FRAPPÉ'),
  shake: slushiSetup('MILKSHAKE'), cocktail: slushiSetup('FROZEN COCKTAIL') + '|Der Alkoholgehalt der ganzen Mischung muss zwischen 2,8 und 16 % liegen.'
};
function S(id, cat, title, time, serv, ing, steps) {
  var c = SLUSHI_CATS.find(function (x) { return x.id === cat; });
  return {
    id: id, dev: 'slushi', cat: cat, gen: 'getraenke', title: title, fn: c.name, time: time, temp: '', serv: serv,
    setup: SLUSHI_SETUP[cat].split('|'), ing: ing.split('|'), steps: steps.split('|'), fav: false, img: null, start: true
  };
}
START_RECIPES.push(
  S('sz01','slush','Kirsch-Slush',45,6,
    '1 l Kirschnektar|500 ml Wasser|40 g Zucker',
    'Zucker im Wasser verrühren, bis er sich ganz aufgelöst hat.|Mit dem Kirschnektar mischen und in den Behälter füllen.|Programm SLUSH starten und warten, bis die Anzeige fertig meldet.|In Becher zapfen und mit Strohhalm servieren.'),
  S('sz02','slush','Blaue-Himbeere-Slush',45,6,
    '250 ml Sirup Blaue Himbeere (mit Zucker, nicht zuckerfrei)|1,25 l kaltes Wasser',
    'Sirup und Wasser gut verrühren.|In den Behälter füllen.|Programm SLUSH starten.|Zapfen, wenn es fertig ist.'),
  S('sz03','slush','Zitronen-Slush',45,6,
    '200 ml Zitronensaft (frisch gepresst und durch ein Sieb gegossen)|1,2 l Wasser|180 g Zucker',
    'Zucker im Wasser vollständig auflösen.|Zitronensaft durch ein feines Sieb dazugießen, damit kein Fruchtfleisch hineinkommt.|In den Behälter füllen und Programm SLUSH starten.|Fertig zapfen. Schmeckt auch mit ein paar Minzblättern im Glas.'),
  S('sz04','slush','Waldmeister-Slush',45,6,
    '250 ml Waldmeistersirup (mit Zucker)|1,25 l kaltes Wasser',
    'Sirup und Wasser verrühren.|In den Behälter füllen.|Programm SLUSH starten.|Grün und frisch zapfen.'),
  S('sz05','slush','Apfel-Zimt-Slush für den Winter',45,6,
    '1,2 l klarer Apfelsaft|300 ml Wasser|2 Zimtstangen|1 EL Zucker',
    'Apfelsaft mit Zimtstangen und Zucker in einem Topf kurz erwärmen, 15 Minuten ziehen lassen.|Zimtstangen herausnehmen, Wasser dazugeben und im Kühlschrank ganz kalt werden lassen.|In den Behälter füllen und Programm SLUSH starten.|Wie ein eisiger Bratapfel zapfen.'),
  S('sz06','juice','Frozen Orangensaft',40,6,
    '1,5 l Orangensaft ohne Fruchtfleisch (gekühlt)',
    'Orangensaft gut schütteln. Er muss ohne Fruchtfleisch sein.|In den Behälter füllen.|Programm FROZEN JUICE starten.|Zapfen, wenn es fertig ist.'),
  S('sz07','juice','Frozen Multivitamin',40,6,
    '1,5 l Multivitaminsaft ohne Fruchtfleisch (gekühlt)',
    'Saft schütteln und in den Behälter füllen.|Programm FROZEN JUICE starten.|Fertig zapfen. Kinder lieben es.'),
  S('sz08','juice','Frozen Mango-Maracuja',40,6,
    '1 l Mango-Maracuja-Nektar (ohne Stückchen)|400 ml Wasser|30 g Zucker',
    'Zucker im Wasser auflösen und mit dem Nektar mischen.|In den Behälter füllen.|Programm FROZEN JUICE starten.|Zapfen und mit einer Orangenscheibe servieren.'),
  S('sz09','frappe','Kaffee-Frappé',40,5,
    '600 ml starker Kaffee (abgekühlt)|600 ml Milch (3,5 %)|100 g Zucker',
    'Zucker im noch warmen Kaffee auflösen und den Kaffee ganz abkühlen lassen.|Mit der Milch mischen und in den Behälter füllen.|Programm FRAPPÉ starten.|In Gläser zapfen, nach Wunsch mit Sahne.'),
  S('sz10','frappe','Karamell-Frappé',40,5,
    '600 ml starker Kaffee (abgekühlt)|500 ml Milch (3,5 %)|100 ml Karamellsirup|50 g Zucker',
    'Zucker im warmen Kaffee auflösen, abkühlen lassen.|Mit Milch und Karamellsirup mischen.|In den Behälter füllen und Programm FRAPPÉ starten.|Zapfen und mit etwas Karamellsauce beträufeln.'),
  S('sz11','shake','Vanille-Milchshake',40,5,
    '1 l Milch (3,5 %)|200 ml Sahne|120 g Zucker|1 Päckchen Vanillezucker',
    'Alle Zutaten verrühren, bis sich der Zucker ganz aufgelöst hat.|In den Behälter füllen.|Programm MILKSHAKE starten.|Dick und cremig zapfen.'),
  S('sz12','shake','Schoko-Milchshake',40,5,
    '1,2 l fertige Kakaomilch (gekühlt)|2 EL Zucker',
    'Zucker in der Kakaomilch verrühren.|In den Behälter füllen.|Programm MILKSHAKE starten.|Zapfen und nach Wunsch mit Schokostreuseln bestreuen.'),
  S('sz13','shake','Erdbeer-Milchshake',40,5,
    '1 l Milch (3,5 %)|150 ml Erdbeersirup|50 g Zucker',
    'Sirup und Zucker in die Milch rühren.|In den Behälter füllen.|Programm MILKSHAKE starten.|Rosa und cremig zapfen.'),
  S('sz14','cocktail','Frozen Erdbeer-Daiquiri',50,5,
    '200 ml weißer Rum (37,5 %)|250 ml Erdbeersirup|100 ml Limettensaft (ohne Fruchtfleisch)|650 ml Wasser',
    'Alles gut verrühren. Die Mischung hat etwa 6 % Alkohol, das passt für das Gerät.|In den Behälter füllen.|Programm FROZEN COCKTAIL starten.|Zapfen. Nur für Erwachsene.'),
  S('sz15','cocktail','Frozen Sangria',50,5,
    '750 ml Rotwein (ca. 12,5 %)|500 ml Orangensaft ohne Fruchtfleisch|100 g Zucker|1 Zimtstange',
    'Zucker im Orangensaft auflösen, Zimtstange 30 Minuten darin ziehen lassen und wieder herausnehmen.|Mit dem Rotwein mischen (etwa 7,5 % Alkohol).|In den Behälter füllen und Programm FROZEN COCKTAIL starten.|Zapfen und mit Orangenscheibe servieren. Nur für Erwachsene.'),
  S('sz16','cocktail','Glühwein-Slush',50,6,
    '1 l Glühwein (gut gekühlt)|400 ml klarer Apfelsaft',
    'Glühwein am Vortag in den Kühlschrank stellen. Er muss ganz kalt sein.|Mit dem Apfelsaft mischen (etwa 7 % Alkohol).|In den Behälter füllen und Programm FROZEN COCKTAIL starten.|Zapfen. Der Weihnachtsmarkt-Hit im Eisformat. Nur für Erwachsene.')
);

/* ========== Neu: weiche Brötchen, Fastfood, Nudeln, Fleisch (alle für den Ninja Combi) ========== */
// N(Gruppe, …wie R): wie R, aber mit fester Gruppe für „Was kochst du?“
function N(gen) { var r = R.apply(null, Array.prototype.slice.call(arguments, 1)); r.gen = gen; return r; }
START_RECIPES.push(
  /* ----- Brötchen, die lange weich bleiben ----- */
  N('kuchen','n01','backen','Fluffige Milchbrötchen (bleiben 2 Tage weich)',150,'180 °C',8,
    'Für den Kochstück-Vorteig: 25 g Mehl und 125 ml Milch|375 g Weizenmehl Type 550|120 ml lauwarme Milch|1 Ei|40 g Zucker|1 TL Salz|1 Päckchen Trockenhefe (7 g)|50 g weiche Butter|Zum Bestreichen: 1 Eigelb mit 1 EL Milch und 1 EL Butter',
    'Vorteig: 25 g Mehl mit 125 ml Milch in einem kleinen Topf verrühren und unter Rühren erhitzen, bis ein dicker Pudding entsteht (etwa 2 Minuten). Abkühlen lassen. Das ist der Trick, damit die Brötchen lange weich bleiben.|Mehl, Hefe, Zucker und Salz mischen. Vorteig, Milch und Ei dazugeben und 5 Minuten kneten.|Butter dazugeben und noch 8 bis 10 Minuten kneten, bis der Teig glatt ist und sich dünn ziehen lässt.|Schüssel abdecken und mit TEIGGARE bei 35 °C etwa 60 Minuten gehen lassen, bis der Teig doppelt so groß ist.|Teig in 8 gleiche Stücke teilen, rund formen und mit Abstand auf das Backblech mit Backpapier setzen. Noch einmal 30 Minuten mit TEIGGARE gehen lassen.|Mit Eigelb-Milch bestreichen. BACKEN bei 180 °C 14 bis 16 Minuten, bis sie goldbraun sind.|Direkt nach dem Backen mit Butter bestreichen. Ganz abkühlen lassen, dann in einer Tüte oder Dose aufbewahren. So bleiben sie 2 bis 3 Tage weich.'),
  N('kuchen','n02','backen','Brioche-Burgerbrötchen',150,'180 °C',8,
    '500 g Weizenmehl Type 550|200 ml lauwarme Milch|2 Eier|40 g Zucker|1,5 TL Salz|1 Päckchen Trockenhefe (7 g)|60 g weiche Butter|1 Eigelb mit 1 EL Milch|2 EL Sesam',
    'Mehl, Hefe, Zucker und Salz mischen. Milch und Eier dazugeben und 5 Minuten kneten.|Butter dazugeben und weitere 8 Minuten kneten, bis der Teig glatt und weich ist.|Abgedeckt mit TEIGGARE bei 35 °C 60 Minuten gehen lassen.|Teig in 8 Stücke teilen, zu Kugeln formen und auf dem Backpapier zu Scheiben von etwa 9 cm flach drücken. Noch 40 Minuten mit TEIGGARE gehen lassen.|Mit Eigelb-Milch bestreichen und mit Sesam bestreuen.|BACKEN bei 180 °C 14 bis 16 Minuten. Passen nicht alle aufs Blech, in zwei Runden backen.|Abkühlen lassen und in einer Tüte aufbewahren, dann bleiben sie weich.'),
  N('kuchen','n03','backen','Weiche Hot-Dog-Brötchen',130,'180 °C',8,
    '400 g Weizenmehl Type 550|220 ml lauwarme Milch|1 Ei|30 g Zucker|1 TL Salz|1 Päckchen Trockenhefe (7 g)|40 g weiche Butter|1 EL Milch zum Bestreichen',
    'Alle Zutaten außer der Butter 5 Minuten kneten, dann die Butter dazugeben und noch 8 Minuten kneten.|Abgedeckt mit TEIGGARE bei 35 °C 60 Minuten gehen lassen.|Teig in 8 Stücke teilen und jedes zu einer Rolle von etwa 15 cm formen.|Die Rollen eng nebeneinander aufs Backpapier legen, nur 1 cm Abstand. So backen sie an den Seiten zusammen und bleiben dort schön weich.|Noch 30 Minuten mit TEIGGARE gehen lassen, dann mit Milch bestreichen.|BACKEN bei 180 °C 13 bis 15 Minuten. Nach dem Abkühlen auseinanderzupfen.'),
  N('kuchen','n04','backen','Saftige Kartoffelbrötchen',120,'190 °C',10,
    '250 g mehligkochende Kartoffeln (gekocht, gern vom Vortag)|450 g Weizenmehl Type 550|200 ml lauwarme Milch|1 TL Zucker|1,5 TL Salz|1 Päckchen Trockenhefe (7 g)|30 g weiche Butter|etwas Mehl zum Bestäuben',
    'Kartoffeln pellen und ganz fein zerdrücken. Die Kartoffel hält die Brötchen tagelang saftig.|Mit Mehl, Milch, Zucker, Salz, Hefe und Butter 10 Minuten zu einem weichen Teig kneten.|Abgedeckt mit TEIGGARE bei 35 °C 60 Minuten gehen lassen.|10 Brötchen formen, aufs Backpapier setzen und mit Mehl bestäuben. Noch 30 Minuten mit TEIGGARE gehen lassen.|BACKEN bei 190 °C 16 bis 18 Minuten.|Auf einem Gitter abkühlen lassen und in einer Tüte aufbewahren.'),
  N('kuchen','n05','cb','Knusprige Übernacht-Brötchen',40,'210 °C',8,
    '500 g Weizenmehl Type 550|350 ml kaltes Wasser|1/2 TL Trockenhefe (oder 5 g frische Hefe)|10 g Salz|etwas Mehl für die Arbeitsfläche',
    'Am Abend: Alle Zutaten in einer Schüssel nur kurz verrühren, bis kein trockenes Mehl mehr zu sehen ist. Nicht kneten.|Abdecken und 12 Stunden in den Kühlschrank stellen. Die lange Zeit bringt den Geschmack wie beim Bäcker.|Am Morgen: Teig auf die bemehlte Fläche kippen, einmal von allen Seiten zur Mitte falten und mit einer Teigkarte in 8 Stücke teilen.|Mit der glatten Seite nach oben auf ein Backpapier legen, das auf das Gitter passt. COMBI BACKEN auf 210 °C starten. Während der Dampf aufgebaut wird, ruhen die Brötchen.|Brötchen mit dem Backpapier auf das Gitter setzen und 18 bis 20 Minuten backen, bis sie goldbraun sind und hohl klingen.|Tipp: Knusprige Brötchen sind am selben Tag am besten. Für die Arbeit lieber die weichen Milch- oder Kartoffelbrötchen nehmen, oder diese hier einfrieren und morgens frisch aufbacken.'),
  N('kuchen','n06','backen','Laugenbrötchen',100,'200 °C',8,
    '500 g Weizenmehl Type 550|280 ml lauwarmes Wasser|30 g weiche Butter|1 Päckchen Trockenhefe (7 g)|1,5 TL Salz|1 TL Zucker|Für das Natronbad: 1 l Wasser und 3 EL Natron|grobes Salz',
    'Mehl, Wasser, Butter, Hefe, Salz und Zucker 10 Minuten zu einem festen, glatten Teig kneten.|Abgedeckt mit TEIGGARE bei 35 °C 45 Minuten gehen lassen.|8 straffe Brötchen formen und 15 Minuten ruhen lassen.|Wasser in einem normalen Topf auf dem Herd zum Kochen bringen, Natron vorsichtig einrühren (es schäumt). Hitze klein stellen.|Brötchen nacheinander 30 Sekunden ins Natronbad legen, mit einem Schaumlöffel herausheben und aufs Backpapier setzen.|Oben kreuzweise einschneiden und mit grobem Salz bestreuen.|BACKEN bei 200 °C 16 bis 18 Minuten, bis sie kräftig braun sind.'),
  N('kuchen','n07','backen','Käsebrötchen',110,'190 °C',8,
    '500 g Weizenmehl Type 550|300 ml lauwarmes Wasser|1 Päckchen Trockenhefe (7 g)|1,5 TL Salz|1 TL Zucker|2 EL Olivenöl|150 g geriebener Gouda',
    'Mehl, Wasser, Hefe, Salz, Zucker und Öl 8 Minuten kneten. 100 g Käse kurz unterkneten.|Abgedeckt mit TEIGGARE bei 35 °C 60 Minuten gehen lassen.|8 Brötchen formen und aufs Backpapier setzen. Noch 25 Minuten mit TEIGGARE gehen lassen.|Mit etwas Wasser bestreichen und den restlichen Käse darauf verteilen.|BACKEN bei 190 °C 16 bis 18 Minuten, bis der Käse goldbraun ist.'),
  /* ----- Fastfood ----- */
  N('gefl','n08','heiss','Buffalo Chicken Wings',35,'200 °C',3,
    '1 kg Hähnchenflügel|1 TL Backpulver (macht die Haut extra knusprig)|1 TL Salz|1 TL Paprikapulver|1/2 TL Knoblauchpulver|Für die Sauce: 60 g Butter, 80 ml scharfe Chilisauce, 1 EL Honig|Sour Cream oder Kräuterdip',
    'Flügel gut trocken tupfen. Mit Backpulver, Salz, Paprika und Knoblauch mischen. Öl braucht es nicht.|In einer Lage auf das Gitter legen und bei 200 °C 25 Minuten garen. Nach der Hälfte wenden.|In der Zeit Butter in einem kleinen Topf schmelzen, Chilisauce und Honig einrühren.|Wenn die Flügel goldbraun und knusprig sind, in einer Schüssel mit der Sauce mischen.|Sofort mit dem Dip servieren.'),
  N('gefl','n09','cc','BBQ-Chicken-Wings',35,'210 °C',3,
    '1 kg Hähnchenflügel|250 ml Wasser für die Pfanne|1 EL Öl|1 TL Salz|1 TL geräuchertes Paprikapulver|1/2 TL Pfeffer|100 ml BBQ-Sauce',
    'Flügel trocken tupfen und mit Öl, Salz, Paprika und Pfeffer mischen.|Wasser in die Combi-Pfanne gießen, Gitter einlegen und die Flügel in einer Lage darauf verteilen.|COMBI CRISP bei 210 °C 22 Minuten. Durch den Dampf bleiben sie innen saftig.|Mit BBQ-Sauce bestreichen und noch 5 Minuten weitergaren, bis die Sauce klebrig glänzt.'),
  N('gefl','n10','heiss','Crispy-Chicken-Burger',50,'200 °C',4,
    '2 große Hähnchenbrustfilets|150 ml Buttermilch|1 TL Paprikapulver|1 TL Salz|100 g Cornflakes (ungezuckert)|50 g Paniermehl|1 EL Öl|4 Burgerbrötchen|Salat, Tomate, Gurke|Mayonnaise oder Burgersauce',
    'Filets waagerecht halbieren, so entstehen 4 dünne Schnitzel.|Buttermilch mit Paprika und Salz verrühren und das Fleisch darin 30 Minuten marinieren.|Cornflakes in einem Gefrierbeutel zerdrücken und mit dem Paniermehl mischen. Fleisch abtropfen lassen und darin wälzen, gut andrücken.|Auf das Gitter legen, mit dem Öl beträufeln. Bei 200 °C 14 bis 16 Minuten garen, nach der Hälfte wenden.|Brötchen aufschneiden, mit Sauce, Salat, Tomate, Gurke und dem Hähnchen belegen.'),
  N('fleisch','n11','saut','Smash-Burger aus der Combi-Pfanne',25,'',4,
    '500 g Rinderhack (mit etwa 20 % Fett)|Salz und Pfeffer|4 Scheiben Cheddar|4 Burgerbrötchen|Gewürzgurken in Scheiben|1 kleine Zwiebel, fein gewürfelt|Ketchup, Senf oder Burgersauce|Backpapier',
    'Hack in 8 Kugeln von je etwa 60 g teilen. Nicht kneten.|Combi-Pfanne auf Stufe 5 (Hi) 3 Minuten heiß werden lassen. Die Tür bleibt offen.|2 bis 3 Kugeln hineinlegen, ein Stück Backpapier darauflegen und mit einem flachen Topfboden kräftig flach drücken. Salzen und pfeffern.|Nach 2 Minuten mit einem Silikonwender umdrehen, auf jedes zweite Patty eine Scheibe Käse legen und 1 Minute weiterbraten.|Je zwei Patties übereinander in ein Brötchen legen, mit Gurke, Zwiebel und Sauce belegen.'),
  N('fleisch','n12','backen','Hot Dogs mit Röstzwiebeln',15,'190 °C',4,
    '4 Hot-Dog-Brötchen (gekauft oder nach dem Rezept „Weiche Hot-Dog-Brötchen“)|4 Wiener Würstchen|4 Scheiben Cheddar (nach Wunsch)|Röstzwiebeln|Gewürzgurken in Scheiben|Ketchup und Senf',
    'Würstchen auf das Backblech legen und BACKEN bei 190 °C 6 Minuten.|Brötchen oben einschneiden, jeweils ein Würstchen hineinlegen und nach Wunsch Käse darauf.|Noch 3 Minuten backen, bis die Brötchen warm sind und der Käse schmilzt.|Mit Ketchup, Senf, Röstzwiebeln und Gurken belegen.'),
  N('fleisch','n13','heiss','Currywurst mit Pommes',40,'200 °C',2,
    '600 g festkochende Kartoffeln (oder 400 g Tiefkühl-Pommes)|1 EL Öl|Salz|2 Bratwürste oder Brühwürste|Für die Sauce: 200 ml Ketchup, 2 TL Currypulver, 1 TL Paprikapulver, 1 EL Honig, 50 ml Wasser|Currypulver zum Bestreuen',
    'Kartoffeln schälen, in 1 cm dicke Stifte schneiden, kalt waschen und sehr gut trocken tupfen. Mit Öl mischen.|Auf das Gitter geben und bei 200 °C 25 Minuten garen, alle 8 Minuten durchschütteln. Tiefkühl-Pommes brauchen etwa 18 Minuten.|Nach 15 Minuten die Würste mit auf das Gitter legen.|Inzwischen alle Zutaten für die Sauce in einem kleinen Topf aufkochen.|Würste in Scheiben schneiden, mit Sauce übergießen und mit Curry bestreuen. Pommes salzen und dazu servieren.'),
  N('beilagen','n14','heiss','Chili-Cheese-Fries',30,'200 °C',3,
    '500 g Tiefkühl-Pommes|200 g Chili con Carne (Rest vom Vortag oder aus der Dose)|100 g geriebener Cheddar|2 Frühlingszwiebeln|einige Jalapeño-Scheiben|Saure Sahne',
    'Pommes auf dem Gitter bei 200 °C 18 bis 20 Minuten garen, zweimal durchschütteln.|Chili in einem Topf heiß machen.|Pommes in eine kleine ofenfeste Form geben, die auf das Gitter passt. Chili darauf verteilen und mit Käse bestreuen.|Noch 4 Minuten bei 200 °C, bis der Käse geschmolzen ist.|Mit Frühlingszwiebeln, Jalapeños und einem Klecks Saurer Sahne servieren.'),
  N('fleisch','n15','heiss','Gyros mit Tzatziki',30,'200 °C',4,
    '600 g Schweinenacken in dünnen Streifen|1 Zwiebel in Streifen|3 EL Öl|2 TL Gyrosgewürz (oder je 1 TL Oregano und Paprika, 1/2 TL Kreuzkümmel, 1 Knoblauchzehe)|1 TL Salz|Für das Tzatziki: 250 g griechischer Joghurt, 1/2 Salatgurke, 1 Knoblauchzehe, Salz',
    'Fleisch und Zwiebel mit Öl, Gewürzen und Salz mischen und mindestens 1 Stunde im Kühlschrank ziehen lassen.|Für das Tzatziki die Gurke raspeln, gut ausdrücken und mit Joghurt, zerdrücktem Knoblauch und Salz verrühren.|Fleisch auf dem Gitter verteilen und bei 200 °C 15 bis 18 Minuten garen. Zweimal umrühren, bis es an den Rändern knusprig ist.|Mit Tzatziki, Pommes oder Fladenbrot servieren.'),
  N('gefl','n16','heiss','Chicken-Wraps',25,'200 °C',4,
    '500 g Hähnchenbrust|1 EL Öl|1 TL Paprikapulver|1/2 TL Kreuzkümmel|1/2 TL Knoblauchpulver|Salz|4 große Weizentortillas|Salat, Tomate, Gurke|100 g Mais|100 g geriebener Käse|Knoblauch- oder Joghurtsauce',
    'Hähnchen in dünne Streifen schneiden und mit Öl und Gewürzen mischen.|Auf dem Gitter verteilen und bei 200 °C 12 Minuten garen, nach der Hälfte umrühren.|Tortillas in Alufolie gewickelt 2 Minuten ins noch warme Gerät legen.|Tortillas mit Sauce bestreichen, Salat, Gemüse, Mais, Käse und Hähnchen darauflegen.|Unten einschlagen, fest aufrollen und halbieren. Gut für die Arbeit: in Alufolie gewickelt mitnehmen.'),
  N('gefl','n17','heiss','Popcorn Chicken',25,'200 °C',3,
    '500 g Hähnchenbrust|100 ml Buttermilch|1 TL Salz|1 TL Paprikapulver|1/2 TL Knoblauchpulver|30 g Mehl|80 g Panko oder fein zerdrückte Cornflakes|Öl zum Einsprühen|Dip nach Wahl',
    'Hähnchen in Würfel von etwa 2 cm schneiden und mit Buttermilch und Gewürzen mischen.|Würfel erst im Mehl, dann im Panko wälzen.|In einer Lage auf das Gitter legen und dünn mit Öl einsprühen.|Bei 200 °C 12 Minuten garen, nach 6 Minuten durchschütteln.|Mit Ketchup, Barbecue- oder Honig-Senf-Dip servieren.'),
  N('pizza','n18','backen','Pizza Salami',15,'210 °C',2,
    '1 Pizzateig (siehe „Pizzateig gehen lassen“ unter Teiggare)|4 EL passierte Tomaten|Salz und Oregano|125 g Mozzarella|80 g Salami in Scheiben|1/2 Paprika in Streifen (nach Wunsch)',
    'Teig auf Backpapier in Größe des Backblechs ausrollen.|Mit Tomaten bestreichen, salzen und mit Oregano würzen.|Mozzarella zupfen und verteilen, Salami und Paprika darauflegen.|Mit dem Backpapier auf das Backblech ziehen und BACKEN bei 210 °C 12 bis 14 Minuten.'),
  N('pizza','n19','backen','Calzone',25,'200 °C',2,
    '1 Pizzateig (siehe „Pizzateig gehen lassen“ unter Teiggare)|4 EL passierte Tomaten|100 g gekochter Schinken|80 g Champignons in Scheiben|125 g Mozzarella|Oregano und Salz|1 EL Olivenöl',
    'Teig halbieren und jede Hälfte rund ausrollen (etwa 22 cm).|Eine Hälfte jedes Kreises mit Tomaten bestreichen und mit Schinken, Pilzen und Mozzarella belegen. Würzen.|Die freie Hälfte darüberklappen und den Rand mit einer Gabel fest andrücken.|Oben zweimal einstechen und mit Olivenöl bestreichen. Auf dem Backpapier aufs Backblech legen.|BACKEN bei 200 °C 16 bis 18 Minuten, bis die Calzone goldbraun ist.'),
  N('pizza','n20','backen','Pizza-Toast',12,'200 °C',2,
    '4 Scheiben Toastbrot|4 EL passierte Tomaten|1 TL Oregano|4 Scheiben Salami oder Schinken|4 EL Mais|100 g geriebener Käse',
    'Toast auf das Backblech mit Backpapier legen.|Mit Tomaten bestreichen und mit Oregano würzen.|Mit Salami oder Schinken und Mais belegen, Käse darüberstreuen.|BACKEN bei 200 °C 7 bis 8 Minuten, bis der Käse goldbraun ist.'),
  /* ----- Nudeln ----- */
  N('nudeln','n21','rp','Mac and Cheese',25,'',4,
    '400 g Makkaroni oder Hörnchennudeln|1 l Wasser|1 TL Salz|150 ml Milch|200 g geriebener Cheddar|50 g geriebener Gouda|2 EL Frischkäse|1/2 TL Senf|Pfeffer',
    'Nudeln, Wasser und Salz in die Combi-Pfanne geben und umrühren, bis alle Nudeln bedeckt sind.|Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Wenn sie fertig sind, Milch, Käse, Frischkäse und Senf unterrühren, bis eine cremige Sauce entsteht.|Mit Pfeffer abschmecken. Wer eine Kruste mag: noch etwas Käse darüberstreuen und 3 Minuten GRILLEN.'),
  N('nudeln','n22','backen','Nudelauflauf mit Schinken und Käse',45,'190 °C',4,
    '300 g Penne|200 g gekochter Schinken in Würfeln|150 g Erbsen (tiefgekühlt)|200 ml Sahne|200 ml Milch|2 Eier|150 g geriebener Gouda|Salz, Pfeffer, Muskat',
    'Penne in einem Topf mit Salzwasser 2 Minuten kürzer kochen, als auf der Packung steht. Abgießen.|Mit Schinken und Erbsen mischen und in eine Auflaufform geben, die in das Gerät passt.|Sahne, Milch und Eier verquirlen, kräftig würzen und darübergießen. Mit Käse bestreuen.|Form auf das Backblech stellen und BACKEN bei 190 °C 22 bis 25 Minuten, bis der Käse goldbraun ist.'),
  N('nudeln','n23','rp','Spaghetti Carbonara',25,'',4,
    '400 g Spaghetti (halbiert)|1,1 l Wasser|1 TL Salz|150 g Speckwürfel|3 Eigelb und 1 ganzes Ei|60 g geriebener Parmesan|reichlich Pfeffer',
    'Speck mit ANBRATEN/SAUTIEREN auf Stufe 5 bei offener Tür 4 Minuten knusprig braten. Herausnehmen.|Spaghetti, Wasser und Salz in die Combi-Pfanne geben, die Nudeln sollen bedeckt sein. Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Eigelb, Ei, Parmesan und Pfeffer verquirlen.|Wenn die Nudeln fertig sind, Gerät ausschalten und 1 Minute warten. Dann die Eiermasse und den Speck schnell unterrühren, bis die Sauce cremig ist.|Sofort mit Parmesan und Pfeffer servieren.'),
  N('nudeln','n24','rp','Hähnchen-Sahne-Nudeln',30,'',4,
    '400 g Penne|500 g Hähnchenbrust|1 EL Öl|2 Knoblauchzehen|900 ml Hühnerbrühe|200 ml Sahne|60 g geriebener Parmesan|Salz und Pfeffer|Petersilie',
    'Hähnchen würfeln. Mit ANBRATEN/SAUTIEREN auf Stufe 5 bei offener Tür im Öl 5 Minuten anbraten, Knoblauch 1 Minute mitbraten.|Penne, Brühe und Sahne dazugeben und umrühren, bis alle Nudeln bedeckt sind.|Tür schließen, REIS/PASTA, Einstellung PASTA, starten.|Parmesan unterrühren, mit Salz und Pfeffer abschmecken und mit Petersilie bestreuen.'),
  /* ----- Fleisch ----- */
  N('gefl','n25','cc','Saftige Hähnchenbrust',25,'200 °C',4,
    '4 Hähnchenbrustfilets|250 ml Wasser für die Pfanne|1 EL Öl|1 TL Paprikapulver|1/2 TL Knoblauchpulver|1/2 TL Oregano|1 TL Salz|Pfeffer',
    'Filets trocken tupfen und mit Öl und Gewürzen einreiben.|Wasser in die Combi-Pfanne gießen, Gitter einlegen und das Fleisch darauflegen.|COMBI CRISP bei 200 °C 18 bis 20 Minuten, bis innen 72 °C erreicht sind.|5 Minuten ruhen lassen. Schmeckt warm, kalt auf Brötchen oder im Salat, gut zum Mitnehmen auf die Arbeit.'),
  N('fleisch','n26','cc','Schweinefilet im Speckmantel',35,'200 °C',4,
    '1 Schweinefilet (ca. 500 g)|8 Scheiben Bacon|250 ml Wasser für die Pfanne|1 TL Senf|Salz und Pfeffer|ein paar Zweige Thymian',
    'Filet trocken tupfen, die silbrige Haut abschneiden. Salzen, pfeffern und mit Senf bestreichen.|Thymian darauflegen und das Filet mit dem Bacon umwickeln.|Wasser in die Combi-Pfanne gießen, Gitter einlegen und das Filet darauflegen.|COMBI CRISP bei 200 °C 22 bis 25 Minuten, bis innen 63 °C erreicht sind.|5 Minuten ruhen lassen, dann in Scheiben schneiden.'),
  N('fleisch','n27','heiss','Cordon bleu',35,'190 °C',4,
    '4 Schweineschnitzel (je ca. 150 g, dünn geklopft)|4 Scheiben Kochschinken|4 Scheiben Emmentaler|2 Eier|50 g Mehl|100 g Paniermehl|Salz und Pfeffer|2 EL Öl|Zahnstocher',
    'Schnitzel salzen und pfeffern. Auf eine Hälfte jeweils Schinken und Käse legen, zuklappen und mit Zahnstochern verschließen.|Erst in Mehl, dann im verquirlten Ei und zuletzt im Paniermehl wenden.|Auf das Gitter legen und beide Seiten mit Öl beträufeln.|Bei 190 °C 18 bis 20 Minuten garen, nach der Hälfte wenden.|Zahnstocher entfernen und mit Zitrone und Pommes servieren.'),
  N('fleisch','n28','cc','Roastbeef rosa',55,'200 °C',6,
    '1 kg Roastbeef am Stück|250 ml Wasser für die Pfanne|1 EL Öl|2 TL grobes Salz|Pfeffer aus der Mühle|Fleischthermometer',
    'Fleisch 1 Stunde vorher aus dem Kühlschrank nehmen. Den Fettdeckel rautenförmig einschneiden, nicht ins Fleisch.|Mit Öl, Salz und Pfeffer einreiben.|Wasser in die Combi-Pfanne gießen, Gitter einlegen und das Fleisch mit der Fettseite nach oben darauflegen.|COMBI CRISP bei 200 °C 30 bis 35 Minuten, bis innen 54 bis 56 °C erreicht sind (rosa).|In Alufolie 15 Minuten ruhen lassen und dünn aufschneiden. Kalt ist es perfekt für Brötchen am nächsten Tag.')
);

/* Programm-Knöpfe beim Ninja Combi ohne das Wort „Combi“ (man ist ja schon beim Ninja Combi).
   „Backen“ und „Combi Backen“ sind ein Knopf; welche Taste man am Gerät drückt, steht im Rezept
   unter „So stellst du das Gerät ein“, und auf der Karte steht „Backen mit Dampf“. */
(function () {
  var names = { heiss: 'Heißluft', cm: 'Menüs', cc: 'Knusprig', saut: 'Anbraten' };
  START_CATS.forEach(function (c) { if (names[c.id]) c.name = names[c.id]; });
  for (var i = START_CATS.length - 1; i >= 0; i--) if (START_CATS[i].id === 'cb') START_CATS.splice(i, 1);
  START_RECIPES.forEach(function (r) {
    if (r.dev !== 'ninja') return;
    if (r.cat === 'cb') { r.cat = 'backen'; r.fn = 'Backen mit Dampf'; return; }
    var c = START_CATS.find(function (x) { return x.id === r.cat; });
    if (c) r.fn = c.name;
  });
})();

/* ========== Grillen: Gasgrill, Holzkohlegrill, Elektrogrill ========== */
// Programme = Grill-Methoden. Zeiten und Temperaturen sind Richtwerte, jeder Grill ist etwas anders.
const GAS_CATS = [
  { id: 'direkt',   name: 'Direkt grillen',   color: '#9C2F2F' },
  { id: 'indirekt', name: 'Indirekt grillen', color: '#C8553D' },
  { id: 'platte',   name: 'Grillplatte',      color: '#8A6B3F' },
  { id: 'rauch',    name: 'Räuchern',         color: '#6E4B3A' }
];
const GAS_SETUP = {
  direkt: 'Alle Brenner auf volle Stufe stellen und den Grill mit geschlossenem Deckel 10 bis 15 Minuten vorheizen (etwa 250 °C).|Rost mit der Grillbürste sauber machen und dünn einölen.|Grillgut direkt über die brennenden Brenner legen. Mit geschlossenem Deckel grillen und nur zum Wenden öffnen.',
  indirekt: 'Alle Brenner 10 Minuten auf voller Stufe vorheizen.|Dann die mittleren Brenner ausschalten und die äußeren so einstellen, dass das Deckelthermometer die Temperatur aus dem Rezept zeigt.|Grillgut in die Mitte legen, wo kein Brenner brennt. Deckel zu und möglichst selten öffnen.',
  platte: 'Grillplatte aus Gusseisen (Plancha) auf den Rost legen und 10 bis 15 Minuten auf hoher Stufe mit vorheizen.|Platte dünn mit Öl einpinseln.|Gut für Fisch, Garnelen und kleines Gemüse, weil nichts durch den Rost fällt.',
  rauch: 'Räucherchips (z. B. Buche oder Erle) 30 Minuten in Wasser einweichen und in eine Räucherbox füllen.|Box auf einen äußeren Brenner auf voller Stufe legen, die anderen Brenner aus. So entsteht eine indirekte Seite.|Sobald es raucht, Grillgut auf die indirekte Seite legen und den Deckel schließen. Ziel: 110 bis 140 °C.'
};
const KOHLE_CATS = [
  { id: 'direkt',   name: 'Direkt grillen',   color: '#9C2F2F' },
  { id: 'indirekt', name: 'Indirekt grillen', color: '#C8553D' },
  { id: 'rauch',    name: 'Räuchern',         color: '#6E4B3A' }
];
const KOHLE_SETUP = {
  direkt: 'Anzündkamin mit Briketts oder Holzkohle füllen und mit Anzündwürfeln anzünden. Niemals Spiritus oder Benzin benutzen.|Nach 20 bis 30 Minuten, wenn die Kohle weiß-grau glüht, gleichmäßig unter dem Rost verteilen.|Rost einsetzen, 5 Minuten heiß werden lassen, abbürsten und dünn einölen.|Lüftungen offen lassen: je weiter offen, desto heißer.',
  indirekt: 'Glühende Kohle nur auf eine Seite schieben oder links und rechts in Kohlekörbe füllen.|Auf die freie Stelle eine Aluschale mit etwas Wasser stellen.|Grillgut über die Schale legen, nicht über die Glut. Deckel zu.|Temperatur mit den Lüftungen regeln: weiter auf = heißer, weiter zu = kühler.',
  rauch: 'Nur einen halben Anzündkamin Kohle anzünden und an den Rand legen (indirekt).|Eine Handvoll eingeweichte Räucherchips oder 2 bis 3 Räucherholzstücke auf die Glut legen.|Lüftungen fast schließen, bis der Grill 110 bis 130 °C hat. Deckel zu.|Alle 1 bis 2 Stunden nach der Glut sehen und ein paar Briketts nachlegen.'
};
const ELEKTRO_CATS = [
  { id: 'rost',   name: 'Grillrost',   color: '#9C2F2F' },
  { id: 'platte', name: 'Grillplatte', color: '#8A6B3F' },
  { id: 'deckel', name: 'Mit Deckel',  color: '#C8553D' }
];
const ELEKTRO_SETUP = {
  rost: 'Grill auf die höchste Stufe stellen und mit geschlossenem Deckel 10 Minuten vorheizen.|Rost dünn einölen.|Grillgut auflegen und den Deckel möglichst selten öffnen.|Nie mit Wasser löschen. Erst ausstecken und abkühlen lassen, dann reinigen.',
  platte: 'Grillplatte (glatte Seite) einsetzen und auf höchster Stufe 10 Minuten vorheizen.|Dünn mit Öl einpinseln.|Gut für Fisch, Garnelen und kleines Gemüse.',
  deckel: 'Grill auf mittlere Stufe stellen und mit geschlossenem Deckel vorheizen, bis das Thermometer die Temperatur aus dem Rezept zeigt.|Grillgut in die Mitte legen und den Deckel zu lassen.|Für dickere Stücke, die länger brauchen. Mit einem Fleischthermometer prüfen.'
};
// G(Gerät, Id, Programm, Gruppe, Foto, Titel, Minuten, Temperatur, Portionen, Zutaten, Schritte)
function G(dev, id, cat, gen, pic, title, time, temp, serv, ing, steps) {
  var cats = { gas: GAS_CATS, kohle: KOHLE_CATS, elektro: ELEKTRO_CATS }[dev];
  var setup = { gas: GAS_SETUP, kohle: KOHLE_SETUP, elektro: ELEKTRO_SETUP }[dev];
  var c = cats.find(function (x) { return x.id === cat; });
  return {
    id: id, dev: dev, cat: cat, gen: gen, pic: pic, title: title, fn: c.name, time: time, temp: temp, serv: serv,
    setup: setup[cat].split('|'), ing: ing.split('|'), steps: steps.split('|'), fav: false, img: null, start: true
  };
}
START_RECIPES.push(
  /* ----- Gasgrill ----- */
  G('gas','gs01','direkt','fleisch','g08','Rumpsteak vom Gasgrill',15,'250 °C',2,
    '2 Rumpsteaks (je ca. 250 g, 3 cm dick)|1 EL Öl|grobes Salz|Pfeffer aus der Mühle',
    'Steaks 30 Minuten vorher aus dem Kühlschrank nehmen, trocken tupfen und dünn mit Öl einreiben.|Auf den heißen Rost legen und 2 Minuten grillen. Um 90 Grad drehen und noch 1 Minute grillen, so entsteht das Rautenmuster.|Wenden und die andere Seite genauso grillen.|Brenner unter den Steaks ausschalten und die Steaks mit geschlossenem Deckel 3 bis 5 Minuten ziehen lassen. Innen 54 °C heißt medium.|5 Minuten ruhen lassen, dann salzen und pfeffern.'),
  G('gas','gs02','indirekt','gefl','wn05','Ganzes Hähnchen vom Gasgrill',75,'180 °C',4,
    '1 Hähnchen (ca. 1,5 kg)|2 EL Öl|2 TL Paprikapulver edelsüß|1 TL Salz|1/2 TL Pfeffer|1/2 Zitrone|ein paar Zweige Thymian',
    'Hähnchen trocken tupfen. Öl mit Paprika, Salz und Pfeffer verrühren und das Hähnchen damit einreiben.|Zitrone und Thymian in den Bauchraum geben.|Mit der Brust nach oben in die Mitte des Grills legen, wo kein Brenner brennt. Deckel zu.|Etwa 70 bis 80 Minuten grillen, bis an der dicksten Stelle der Keule 80 °C erreicht sind.|10 Minuten ruhen lassen, dann zerteilen.'),
  G('gas','gs03','platte','fisch','g04','Knoblauch-Garnelen von der Grillplatte',10,'hohe Stufe',2,
    '300 g große Garnelen (geschält, ohne Darm)|3 EL Olivenöl|2 Knoblauchzehen|1 kleine Chili|1/2 Zitrone|Salz|1 EL gehackte Petersilie',
    'Knoblauch fein hacken, Chili in Ringe schneiden. Mit dem Öl mischen und die Garnelen darin wenden.|Garnelen auf die heiße Platte legen und 2 Minuten braten.|Wenden und noch 1 bis 2 Minuten braten, bis sie rosa sind.|Mit Zitronensaft, Salz und Petersilie anrichten.'),
  G('gas','gs04','rauch','fisch','g11','Heißgeräucherter Lachs',45,'120 °C',4,
    '600 g Lachsfilet mit Haut|2 EL brauner Zucker|1 EL Salz|1/2 TL Pfeffer|1 Handvoll Räucherchips (Erle oder Buche)',
    'Zucker, Salz und Pfeffer mischen und auf die Fleischseite des Lachses streuen. 30 Minuten im Kühlschrank ziehen lassen.|Lachs kurz abspülen und trocken tupfen.|Mit der Haut nach unten auf die indirekte Seite legen. Deckel zu.|Etwa 35 bis 45 Minuten räuchern, bis der Lachs innen 55 °C hat und sich leicht zerteilen lässt.|Warm oder kalt servieren.'),
  G('gas','gs05','direkt','gemuese','g10','Gegrillte Paprika und Zucchini',15,'220 °C',4,
    '2 Paprika (rot und gelb)|2 Zucchini|1 rote Zwiebel|4 EL Olivenöl|1 Knoblauchzehe|1 TL getrockneter Oregano|Salz und Pfeffer',
    'Paprika in breite Streifen, Zucchini längs in Scheiben, Zwiebel in Spalten schneiden.|Öl mit zerdrücktem Knoblauch, Oregano, Salz und Pfeffer mischen und das Gemüse darin wenden.|Auf den heißen Rost legen und pro Seite 3 bis 4 Minuten grillen, bis Grillstreifen zu sehen sind.|Warm oder kalt als Beilage servieren.'),
  /* ----- Holzkohlegrill ----- */
  G('kohle','hk01','direkt','fleisch','g12','Bratwurst vom Holzkohlegrill',15,'mittlere Glut',4,
    '8 grobe Bratwürste|8 Brötchen|Senf und Ketchup',
    'Würste nicht einstechen, sonst laufen sie aus.|Am Rand der Glut auflegen, wo es nicht ganz so heiß ist.|Etwa 12 bis 15 Minuten grillen und dabei alle 2 bis 3 Minuten drehen.|Brötchen kurz mit auf den Rost legen und im Brötchen mit Senf servieren.'),
  G('kohle','hk02','direkt','fleisch','g01','Nackensteaks mit Senf-Marinade',15,'starke Glut',4,
    '4 Schweinenackensteaks (je ca. 2 cm dick)|3 EL Öl|2 EL mittelscharfer Senf|1 TL Paprikapulver|1 Knoblauchzehe|Salz und Pfeffer',
    'Öl, Senf, Paprika und zerdrückten Knoblauch verrühren. Steaks damit einreiben und mindestens 1 Stunde im Kühlschrank ziehen lassen.|Steaks über die heiße Glut legen und pro Seite 4 bis 5 Minuten grillen.|Noch 3 Minuten am Rand ziehen lassen.|Salzen, pfeffern und servieren.'),
  G('kohle','hk03','indirekt','fleisch','h22','Spareribs vom Holzkohlegrill',180,'130 °C',4,
    '2 kg Schälrippchen (Spareribs)|3 EL brauner Zucker|2 EL Paprikapulver|1 EL Salz|1 TL Pfeffer|1 TL Knoblauchpulver|200 ml BBQ-Sauce',
    'Auf der Rückseite die dünne Haut abziehen.|Zucker und Gewürze mischen und die Rippchen rundum damit einreiben.|Indirekt bei etwa 130 °C mit der Knochenseite nach unten auflegen, Deckel zu. 2 Stunden grillen.|Rippchen in Alufolie wickeln und 45 Minuten weitergrillen.|Auswickeln, mit BBQ-Sauce bestreichen und noch 15 Minuten grillen, bis die Sauce klebt.'),
  G('kohle','hk04','rauch','fleisch','sl01','Pulled Pork vom Holzkohlegrill',600,'115 °C',8,
    '2,5 kg Schweinenacken am Stück (ohne Knochen)|3 EL brauner Zucker|2 EL Paprikapulver geräuchert|1 EL Salz|1 TL Pfeffer|1 TL Knoblauchpulver|2 Handvoll Räucherholz|Burgerbrötchen und Krautsalat',
    'Am Vorabend: Zucker und Gewürze mischen, das Fleisch rundum damit einreiben und in Folie über Nacht kühl stellen.|Grill indirekt auf 110 bis 120 °C bringen und Räucherholz auf die Glut legen.|Fleisch auf die indirekte Seite legen, Deckel zu. Alle 1 bis 2 Stunden Kohle nachlegen.|Nach etwa 9 bis 10 Stunden, wenn das Fleisch innen 92 °C hat, vom Grill nehmen.|In Folie gewickelt 30 Minuten ruhen lassen, dann mit zwei Gabeln zerzupfen und in Brötchen mit Krautsalat servieren.'),
  G('kohle','hk05','direkt','gemuese','g06','Maiskolben mit Kräuterbutter',20,'mittlere Glut',4,
    '4 Maiskolben (vorgegart)|60 g weiche Butter|1 EL gehackte Kräuter (Petersilie, Schnittlauch)|Salz',
    'Butter mit Kräutern und einer Prise Salz verrühren.|Maiskolben über die Glut legen und 12 bis 15 Minuten grillen. Dabei immer wieder drehen.|Wenn sie rundum leicht gebräunt sind, mit der Kräuterbutter bestreichen und sofort servieren.'),
  /* ----- Elektrogrill ----- */
  G('elektro','eg01','rost','gefl','g02','Hähnchenspieße vom Elektrogrill',15,'höchste Stufe',4,
    '600 g Hähnchenbrust|150 g Naturjoghurt|1 Knoblauchzehe|1 TL Paprikapulver|1/2 TL Kreuzkümmel|1/2 Zitrone|Salz|Holzspieße (vorher 30 Minuten in Wasser legen)',
    'Hähnchen in 3 cm große Würfel schneiden.|Joghurt mit Knoblauch, Gewürzen, Zitronensaft und Salz verrühren und das Fleisch darin 1 Stunde marinieren.|Fleisch auf die Spieße stecken.|Auf den heißen Rost legen und 10 bis 12 Minuten grillen, dabei mehrmals drehen, bis es innen nicht mehr rosa ist.'),
  G('elektro','eg02','rost','fleisch','g05','Burger vom Elektrogrill',15,'höchste Stufe',4,
    '600 g Rinderhack|Salz und Pfeffer|4 Scheiben Cheddar|4 Burgerbrötchen|Salat, Tomate, Zwiebel|Ketchup oder Burgersauce',
    'Hack in 4 Teile teilen und flache Patties formen, etwas größer als die Brötchen. In die Mitte eine kleine Delle drücken.|Patties auf den heißen Rost legen und 4 Minuten grillen.|Wenden, salzen, pfeffern und Käse darauflegen. Noch 3 bis 4 Minuten mit Deckel grillen.|Brötchen kurz anrösten und die Burger belegen.'),
  G('elektro','eg03','platte','gemuese','g03','Gemüsespieße von der Grillplatte',15,'höchste Stufe',4,
    '1 Zucchini|1 Paprika|1 rote Zwiebel|12 Champignons|12 Kirschtomaten|3 EL Olivenöl|1 TL Kräuter der Provence|Salz und Pfeffer|Spieße',
    'Gemüse in mundgerechte Stücke schneiden und abwechselnd auf Spieße stecken.|Öl mit Kräutern, Salz und Pfeffer mischen und die Spieße damit bestreichen.|Auf die heiße Platte legen und 10 bis 12 Minuten braten, dabei immer wieder drehen.'),
  G('elektro','eg04','deckel','gefl','g09','BBQ-Hähnchenschenkel mit Deckel',40,'180 °C',4,
    '4 Hähnchenschenkel|2 EL Öl|1 TL Paprikapulver|1 TL Salz|1/2 TL Pfeffer|100 ml BBQ-Sauce',
    'Schenkel trocken tupfen und mit Öl, Paprika, Salz und Pfeffer einreiben.|Mit der Hautseite nach oben in die Mitte legen und mit geschlossenem Deckel 30 Minuten grillen.|Wenden, mit BBQ-Sauce bestreichen und noch 5 bis 10 Minuten grillen, bis innen 80 °C erreicht sind.')
);

/* ========== Geräte und Allgemein-Kategorien ========== */
// Gerätearten sind die Tabs oben. Darin stehen die Marken und Modelle.
const DEVICE_TYPES = [
  { id: 'kombi', name: 'Combi-Geräte', short: 'Combi', sort: 1 }, // short: Name im Knopf „Alle …“
  { id: 'slush', name: 'Slush-Eis',    sort: 2 },
  { id: 'grill', name: 'Grillen',      short: 'Grills', sort: 3 }
];
const DEVICES = [
  { id: 'ninja',  type: 'kombi', name: 'Ninja Combi', sort: 1, cats: START_CATS,  setup: NINJA_SETUP },
  { id: 'slushi', type: 'slush', name: 'Ninja SLUSHi', sort: 1, cats: SLUSHI_CATS, setup: SLUSHI_SETUP },
  { id: 'gas',     type: 'grill', name: 'Gasgrill',       sort: 1, cats: GAS_CATS,     setup: GAS_SETUP },
  { id: 'kohle',   type: 'grill', name: 'Holzkohlegrill', sort: 2, cats: KOHLE_CATS,   setup: KOHLE_SETUP },
  { id: 'elektro', type: 'grill', name: 'Elektrogrill',   sort: 3, cats: ELEKTRO_CATS, setup: ELEKTRO_SETUP }
];
// Tab „Allgemein“: alle Rezepte, sortiert nach Art des Essens.
const GEN_CATS = [
  { id: 'fleisch',   name: 'Fleisch',              color: '#9C2F2F' },
  { id: 'gefl',      name: 'Geflügel',             color: '#C8553D' },
  { id: 'fisch',     name: 'Fisch',                color: '#3F7CAC' },
  { id: 'gemuese',   name: 'Gemüse & Vegetarisch', color: '#6B8F4E' },
  { id: 'nudeln',    name: 'Reis & Pasta',         color: '#C98A2B' },
  { id: 'suppen',    name: 'Suppen & Eintöpfe',    color: '#A0522D' },
  { id: 'beilagen',  name: 'Beilagen & Snacks',    color: '#8A6B3F' },
  { id: 'pizza',     name: 'Pizza & Flammkuchen',  color: '#B8860B' },
  { id: 'fruehst',   name: 'Frühstück',            color: '#E9A23B' },
  { id: 'kuchen',    name: 'Kuchen, Brot & Gebäck', color: '#D9A441' },
  { id: 'dessert',   name: 'Desserts & Süßes',     color: '#C27BA0' },
  { id: 'getraenke', name: 'Getränke',             color: '#4F8A99' }
];
(function () {
  var g = {
    fleisch: 'h07 h14 h21 cm02 cm03 h22 cc01 b17 b18 b16 g01 g05 g07 g08 g12 k03 k09 wn07 sl01',
    gefl: 'h01 h03 h08 h13 h28 k17 wn05 wn09 b20 b15 g02 g09 d04 d11 k06',
    fisch: 'h05 h20 h26 h27 cm01 b19 g04 g11 d01 d07',
    gemuese: 'h06 h09 h10 h11 h12 h16 h25 h29 b13 g03 g06 g10 d03 d06 d08 d09 wn08 k13 k14',
    nudeln: 'b04 k01 k02 k10 k18 k07',
    suppen: 'k04 k05 k08 k11 k15 k19 k20 k16',
    beilagen: 'h02 h04 h15 h17 h18 h19 h23 h24 bs03 bs04 bs06 bs07 bs10 bs01 bs08 b03 bs05 d02 d10 bs02 bs09 wn06 aw02',
    pizza: 'b05 b06 b11 b14 tg01 aw01',
    fruehst: 'fr01 fr05 fr07 fr02 fr03 fr04 d05 fr08 fr06',
    kuchen: 'b01 b02 b07 b08 b09 b10 s02 s04 s08 wn01 wn02 wn03 tg02 tg03 b12',
    dessert: 's03 s07 s01 s05 s06 s09 k12'
  };
  var map = {};
  Object.keys(g).forEach(function (k) { g[k].split(' ').forEach(function (id) { map[id] = k; }); });
  START_RECIPES.forEach(function (r) { if (!r.gen) r.gen = map[r.id] || 'beilagen'; });
})();

// Fotos: zu jedem Rezept gibt es ein Bild in img/<id>.jpg (Quellen in img/QUELLEN.txt)
// Einige Grill-Rezepte nutzen das Foto eines ähnlichen Gerichts (pic).
const PHOTO_IDS = START_RECIPES.map(function (r) { return r.pic || r.id; }).filter(function (id, i, a) { return a.indexOf(id) === i; });
START_RECIPES.forEach(function (r) { r.img = 'img/' + (r.pic || r.id) + '.jpg'; delete r.pic; });
