'use strict';
/* Startinhalt: eigene Rezepte. Zeiten und Temperaturen sind Richtwerte. */

const START_CATS = [
  { id: 'heiss',  name: 'Heißluft',   emoji: '🍟', color: '#E8833A' },
  { id: 'grill',  name: 'Grillen',    emoji: '🔥', color: '#B5472E' },
  { id: 'backen', name: 'Backen',     emoji: '🥧', color: '#D9A441' },
  { id: 'kochen', name: 'Kochen',     emoji: '🍲', color: '#6B8F4E' },
  { id: 'dampf',  name: 'Dampfgaren', emoji: '♨️', color: '#4F8A99' },
  { id: 'suess',  name: 'Süßes',      emoji: '🍰', color: '#B8577A' }
];

// R(id, Kategorie, Symbol, Titel, Ninja-Funktion, Minuten, Temperatur, Portionen, "Zutat|Zutat", "Schritt|Schritt")
function R(id, cat, emoji, title, fn, time, temp, serv, ing, steps) {
  return {
    id: id, dev: 'ninja', cat: cat, emoji: emoji, title: title, fn: fn,
    time: time, temp: temp, serv: serv,
    ing: ing.split('|'), steps: steps.split('|'),
    fav: false, img: null, start: true
  };
}

const START_RECIPES = [
  /* ---------- Heißluft ---------- */
  R('h01','heiss','🍗','Knusprige Hähnchenschenkel','Heißluft',35,'200 °C',4,
    '8 Hähnchenunterschenkel|2 EL Öl|2 TL Paprikapulver edelsüß|1 TL Knoblauchpulver|1 TL Salz|1/2 TL Pfeffer',
    'Die Schenkel mit Küchenpapier gut trocken tupfen.|Öl und Gewürze mischen und die Schenkel damit rundum einreiben.|Bei 200 °C etwa 30 bis 35 Minuten garen. Nach der Hälfte der Zeit wenden.|Fertig, wenn der Fleischsaft klar ist (Kerntemperatur ca. 75 °C).'),
  R('h02','heiss','🍟','Selbstgemachte Pommes','Heißluft',25,'200 °C',2,
    '500 g festkochende Kartoffeln|1,5 EL Öl|1/2 TL Salz|1 TL Paprikapulver',
    'Kartoffeln schälen, in Stifte schneiden und 15 Minuten in kaltes Wasser legen.|Gründlich trocken tupfen und mit Öl, Salz und Paprika mischen.|Bei 200 °C 20 bis 25 Minuten garen. Zwischendurch zweimal schütteln.'),
  R('h03','heiss','🍗','Chicken Nuggets','Heißluft',18,'190 °C',3,
    '400 g Hähnchenbrust|2 EL Mehl|1 Ei|60 g Paniermehl|1 TL Paprikapulver|Salz und Pfeffer|1 EL Öl',
    'Hähnchenbrust in mundgerechte Stücke schneiden, salzen und pfeffern.|Nacheinander in Mehl, verquirltem Ei und Paniermehl (mit Paprika gemischt) wenden.|Mit etwas Öl beträufeln.|Bei 190 °C 12 bis 15 Minuten garen, einmal wenden.'),
  R('h04','heiss','🍠','Süßkartoffel-Wedges','Heißluft',25,'200 °C',3,
    '2 große Süßkartoffeln|1,5 EL Öl|1 TL Paprikapulver|1/2 TL Salz|1 TL getrockneter Thymian',
    'Süßkartoffeln gut waschen und in Spalten schneiden.|Mit Öl und Gewürzen vermengen.|Bei 200 °C 20 bis 25 Minuten garen, nach der Hälfte der Zeit wenden.'),
  R('h05','heiss','🐟','Knusprige Fischstäbchen vom Seelachs','Heißluft',14,'200 °C',2,
    '300 g Seelachsfilet|3 EL Mehl|1 Ei|50 g Paniermehl|Salz und Pfeffer|1 Spritzer Zitronensaft',
    'Fisch in fingerdicke Stäbchen schneiden, salzen und mit Zitrone beträufeln.|In Mehl, Ei und Paniermehl wenden.|Bei 200 °C 10 bis 12 Minuten garen, einmal vorsichtig wenden.'),
  R('h06','heiss','🥦','Curry-Blumenkohl','Heißluft',20,'200 °C',3,
    '1 kleiner Blumenkohl|2 EL Öl|1 TL Currypulver|1/2 TL Salz|2 EL geriebener Parmesan',
    'Blumenkohl in kleine Röschen teilen.|Mit Öl, Curry und Salz mischen.|Bei 200 °C 15 bis 18 Minuten garen, zwischendurch schütteln.|In den letzten 3 Minuten den Parmesan darüberstreuen.'),
  R('h07','heiss','🍔','Saftige Frikadellen','Heißluft',18,'180 °C',4,
    '500 g gemischtes Hackfleisch|1 Brötchen vom Vortag|1 Ei|1 kleine Zwiebel|1 TL Senf|Salz, Pfeffer, Paprikapulver',
    'Brötchen in Wasser einweichen und gut ausdrücken. Zwiebel fein würfeln.|Alle Zutaten zu einem Teig verkneten und 8 Frikadellen formen.|Bei 180 °C 15 bis 18 Minuten garen, einmal wenden.'),
  R('h08','heiss','🍯','Hähnchenflügel mit Honig-Senf','Heißluft',28,'200 °C',3,
    '800 g Hähnchenflügel|1 EL Öl|Salz und Pfeffer|2 EL Honig|1 EL Senf|1 EL Sojasauce',
    'Flügel mit Öl, Salz und Pfeffer mischen.|Bei 200 °C 20 Minuten garen, einmal wenden.|Honig, Senf und Sojasauce verrühren und die Flügel damit mischen.|Noch 5 bis 8 Minuten garen, bis sie glänzen und knusprig sind.'),
  R('h09','heiss','🧀','Halloumi-Sticks','Heißluft',10,'190 °C',2,
    '250 g Halloumi|1 EL Öl|1 TL Oregano|1 TL Honig',
    'Halloumi in fingerdicke Stäbchen schneiden.|Mit Öl und Oregano mischen.|Bei 190 °C 8 bis 10 Minuten garen, einmal wenden.|Mit Honig beträufeln und warm servieren.'),
  R('h10','heiss','🥒','Zucchini-Pommes','Heißluft',15,'200 °C',2,
    '2 Zucchini|1 Ei|3 EL Paniermehl|2 EL geriebener Parmesan|Salz und Pfeffer',
    'Zucchini in Stifte schneiden.|Ei verquirlen, Paniermehl und Parmesan mischen.|Die Stifte erst durchs Ei, dann durch die Panade ziehen.|Bei 200 °C 12 bis 15 Minuten garen.'),
  R('h11','heiss','🧆','Falafel','Heißluft',18,'190 °C',3,
    '1 Dose Kichererbsen (ca. 240 g abgetropft)|1 kleine Zwiebel|1 Knoblauchzehe|3 EL Mehl|1 TL Kreuzkümmel|1 Bund Petersilie|Salz|1 EL Öl',
    'Kichererbsen abtropfen lassen und mit Zwiebel, Knoblauch, Petersilie und Gewürzen grob pürieren.|Mehl unterrühren und kleine Bällchen formen.|Mit Öl bestreichen.|Bei 190 °C 15 bis 18 Minuten garen, einmal wenden.'),

  /* ---------- Grillen ---------- */
  R('g01','grill','🥩','Nackensteaks vom Grill','Grillen',14,'hohe Stufe',4,
    '4 Schweinenackensteaks (je ca. 200 g)|2 EL Öl|1 TL Paprikapulver|1 TL Knoblauchpulver|Salz und Pfeffer',
    'Steaks 20 Minuten vor dem Garen aus dem Kühlschrank nehmen.|Mit Öl und Gewürzen einreiben.|Auf Grillstufe je Seite etwa 6 bis 7 Minuten garen.|Zwei Minuten ruhen lassen, dann anschneiden.'),
  R('g02','grill','🍢','Hähnchenspieße mit Joghurt-Marinade','Grillen',20,'hohe Stufe',4,
    '500 g Hähnchenbrust|150 g Joghurt|1 EL Öl|1 TL Paprikapulver|1 TL Kreuzkümmel|1 Knoblauchzehe|1 rote Paprika|Salz',
    'Joghurt mit Öl, Gewürzen und gepresstem Knoblauch verrühren.|Hähnchen würfeln und mindestens 30 Minuten darin marinieren.|Mit Paprikastücken auf Spieße stecken.|Auf Grillstufe 15 bis 18 Minuten garen und dabei mehrmals wenden.'),
  R('g03','grill','🥒','Bunte Gemüsespieße','Grillen',15,'hohe Stufe',3,
    '1 Zucchini|1 rote Paprika|1 gelbe Paprika|1 rote Zwiebel|200 g Champignons|2 EL Öl|Kräuter der Provence|Salz und Pfeffer',
    'Gemüse in gleich große Stücke schneiden.|Mit Öl, Kräutern, Salz und Pfeffer mischen.|Abwechselnd auf Spieße stecken.|Auf Grillstufe 12 bis 15 Minuten garen und zwischendurch wenden.'),
  R('g04','grill','🦐','Knoblauch-Garnelen','Grillen',8,'hohe Stufe',2,
    '300 g Garnelen, geschält|2 Knoblauchzehen|2 EL Olivenöl|1 TL Zitronensaft|Salz|Petersilie',
    'Garnelen mit Öl, Zitronensaft, gepresstem Knoblauch und Salz mischen.|10 Minuten ziehen lassen.|Auf Grillstufe 3 bis 4 Minuten je Seite garen, bis sie rosa sind.|Mit Petersilie bestreuen.'),
  R('g05','grill','🍔','Burger-Patties vom Grill','Grillen',12,'hohe Stufe',4,
    '500 g Rinderhack|1 TL Salz|1/2 TL Pfeffer|4 Burgerbrötchen|4 Scheiben Käse|Salat und Tomate|Burgersauce',
    'Hack mit Salz und Pfeffer vorsichtig mischen und 4 flache Patties formen.|Auf Grillstufe je Seite 4 bis 5 Minuten garen.|Käse in der letzten Minute auflegen.|Brötchen belegen und die Patties hineinsetzen.'),
  R('g06','grill','🌽','Maiskolben mit Kräuterbutter','Grillen',15,'hohe Stufe',4,
    '4 Maiskolben, vorgekocht|2 EL weiche Butter|1 TL Paprikapulver|Salz|1 EL gehackte Petersilie',
    'Butter mit Paprika, Salz und Petersilie verrühren.|Maiskolben mit der Hälfte der Butter einstreichen.|Auf Grillstufe 10 bis 12 Minuten garen und dabei drehen.|Mit der restlichen Butter servieren.'),

  /* ---------- Backen ---------- */
  R('b01','backen','🧁','Schoko-Muffins','Backen',25,'180 °C',6,
    '200 g Mehl|100 g Zucker|2 EL Backkakao|1 TL Backpulver|1 Ei|150 ml Milch|80 ml Öl|80 g Schokotropfen',
    'Mehl, Zucker, Kakao und Backpulver mischen.|Ei, Milch und Öl verrühren und zur Mehlmischung geben.|Schokotropfen unterheben, nicht zu lange rühren.|In Muffinförmchen füllen und bei 180 °C 20 bis 25 Minuten backen.|Mit einem Holzstäbchen testen: es sollte sauber bleiben.'),
  R('b02','backen','🍋','Zitronen-Rührkuchen','Backen',40,'170 °C',8,
    '200 g weiche Butter|180 g Zucker|4 Eier|250 g Mehl|1 TL Backpulver|Saft und Schale von 1 Bio-Zitrone|100 g Puderzucker',
    'Butter und Zucker cremig rühren, Eier einzeln unterrühren.|Mehl und Backpulver untermischen, Zitronenschale und 2 EL Saft zugeben.|In eine kleine, gefettete Kastenform füllen.|Bei 170 °C 35 bis 40 Minuten backen, Stäbchenprobe machen.|Puderzucker mit 2 EL Zitronensaft verrühren und den Kuchen damit glasieren.'),
  R('b03','backen','🥔','Kartoffelgratin','Backen',45,'180 °C',4,
    '800 g festkochende Kartoffeln|200 ml Sahne|100 ml Milch|1 Knoblauchzehe|100 g geriebener Käse|Salz, Pfeffer, Muskat',
    'Kartoffeln schälen und in dünne Scheiben schneiden.|Sahne und Milch mit Knoblauch, Salz, Pfeffer und Muskat verrühren.|Kartoffeln in eine gefettete Form schichten und die Sahnemischung darübergießen.|Mit Käse bestreuen und bei 180 °C etwa 40 bis 45 Minuten backen, bis die Oberfläche goldbraun ist.'),
  R('b04','backen','🍝','Klassische Lasagne','Backen',45,'190 °C',4,
    '250 g Hackfleisch|1 Zwiebel|500 ml passierte Tomaten|9 Lasagneplatten|400 ml Béchamelsauce|100 g geriebener Käse|Salz, Pfeffer, Oregano',
    'Zwiebel und Hack anbraten, Tomaten und Gewürze zugeben und 10 Minuten köcheln lassen.|Abwechselnd Sauce, Platten und Béchamel in eine Form schichten.|Mit Käse bestreuen.|Bei 190 °C etwa 35 bis 40 Minuten backen.'),
  R('b05','backen','🍕','Pizza mit Hefeteig','Backen',18,'220 °C',2,
    '250 g Mehl|1/2 Würfel Frischhefe|150 ml lauwarmes Wasser|1 EL Öl|1 TL Salz|4 EL passierte Tomaten|125 g Mozzarella|Belag nach Wahl',
    'Hefe im Wasser auflösen, mit Mehl, Öl und Salz zu einem glatten Teig kneten.|30 bis 45 Minuten zugedeckt gehen lassen.|Teig ausrollen, mit Tomaten, Mozzarella und Belag belegen.|Bei 220 °C 12 bis 15 Minuten backen.'),
  R('b06','backen','🥧','Lauch-Quiche','Backen',40,'180 °C',6,
    '1 Rolle Mürbeteig|2 Stangen Lauch|100 g Schinkenwürfel|200 ml Sahne|3 Eier|100 g geriebener Käse|Salz und Muskat',
    'Lauch in Ringe schneiden und kurz anbraten.|Teig in eine Form legen und mehrmals mit einer Gabel einstechen.|Lauch und Schinken darauf verteilen.|Sahne, Eier, Käse und Gewürze verquirlen und darübergießen.|Bei 180 °C 35 bis 40 Minuten backen.'),
  R('b07','backen','🍌','Saftiges Bananenbrot','Backen',45,'170 °C',8,
    '3 reife Bananen|200 g Mehl|80 g Zucker|2 Eier|80 ml Öl|1 TL Backpulver|1 TL Zimt',
    'Bananen zerdrücken und mit Eiern, Öl und Zucker verrühren.|Mehl, Backpulver und Zimt unterheben.|In eine gefettete Kastenform füllen.|Bei 170 °C 40 bis 45 Minuten backen, Stäbchenprobe machen.'),

  /* ---------- Kochen ---------- */
  R('k01','kochen','🍚','Lockerer Basmatireis','Kochen',15,'',2,
    '1 Tasse Basmatireis|1,5 Tassen Wasser|1 Prise Salz|1 TL Butter',
    'Reis in einem Sieb kalt abspülen, bis das Wasser klar ist.|Mit Wasser, Salz und Butter in den Topf geben.|Nach Anleitung des Geräts garen, bis das Wasser aufgenommen ist.|Zehn Minuten zugedeckt ruhen lassen und mit einer Gabel auflockern.'),
  R('k02','kochen','🍝','Spaghetti mit Tomatensauce','Kochen',20,'',4,
    '400 g Spaghetti|500 g passierte Tomaten|1 Zwiebel|2 Knoblauchzehen|1 EL Olivenöl|1 TL Zucker|Salz, Pfeffer, Basilikum|Parmesan zum Servieren',
    'Zwiebel und Knoblauch fein würfeln und im Öl anbraten.|Tomaten, etwa 400 ml Wasser, Zucker und Gewürze zugeben.|Spaghetti hineingeben und unter gelegentlichem Rühren garen, bis sie bissfest sind.|Mit Basilikum und Parmesan servieren.'),
  R('k03','kochen','🌶️','Chili con Carne','Kochen',40,'',4,
    '500 g Hackfleisch|1 Zwiebel|2 Knoblauchzehen|1 Dose Kidneybohnen|1 Dose Mais|1 Dose gehackte Tomaten|2 EL Tomatenmark|2 TL Paprikapulver|1 TL Kreuzkümmel|Chili und Salz nach Geschmack',
    'Zwiebel, Knoblauch und Hack anbraten, bis das Fleisch krümelig ist.|Tomatenmark und Gewürze kurz mitbraten.|Tomaten, abgetropfte Bohnen und Mais zugeben.|Etwa 30 Minuten köcheln lassen und abschmecken.'),
  R('k04','kochen','🥣','Bunte Gemüsesuppe','Kochen',30,'',4,
    '3 Möhren|2 Kartoffeln|1 Zucchini|1 Zwiebel|1 l Gemüsebrühe|1 EL Öl|Petersilie|Salz und Pfeffer',
    'Gemüse waschen, schälen und klein würfeln.|Zwiebel im Öl anschwitzen, das restliche Gemüse kurz mitbraten.|Mit Brühe aufgießen und etwa 20 Minuten köcheln lassen.|Abschmecken und mit Petersilie bestreuen.'),
  R('k05','kochen','🥘','Linseneintopf','Kochen',35,'',4,
    '250 g Tellerlinsen|2 Möhren|2 Kartoffeln|1 Zwiebel|1,2 l Brühe|2 Wiener Würstchen|1 EL Essig|1 Lorbeerblatt|Salz und Pfeffer',
    'Gemüse würfeln, Linsen abspülen.|Zwiebel anbraten, Gemüse, Linsen, Lorbeer und Brühe zugeben.|Etwa 25 bis 30 Minuten köcheln, bis die Linsen weich sind.|Würstchen in Scheiben dazugeben, mit Essig, Salz und Pfeffer abschmecken.'),
  R('k06','kochen','🍛','Hähnchen-Curry mit Kokosmilch','Kochen',30,'',4,
    '500 g Hähnchenbrust|1 Zwiebel|2 EL Currypaste|1 Dose Kokosmilch (400 ml)|1 rote Paprika|100 g Erbsen|Salz|Reis zum Servieren',
    'Hähnchen würfeln und mit der Zwiebel anbraten.|Currypaste kurz mitbraten.|Kokosmilch und Paprikastücke zugeben.|Etwa 15 Minuten köcheln lassen, Erbsen zuletzt dazugeben.|Mit Reis servieren.'),
  R('k07','kochen','🍅','Tomaten-Risotto','Kochen',30,'',3,
    '250 g Risottoreis|1 Zwiebel|1 EL Butter|700 ml heiße Brühe|200 g Kirschtomaten|50 g Parmesan|Salz und Pfeffer',
    'Zwiebel in Butter glasig dünsten, Reis kurz mitbraten.|Brühe zugeben und unter Rühren garen, bis der Reis cremig, aber noch bissfest ist.|Halbierte Tomaten in den letzten 5 Minuten zugeben.|Parmesan unterrühren und abschmecken.'),

  /* ---------- Dampfgaren ---------- */
  R('d01','dampf','🐟','Lachs auf Gemüsebett','Dampfgaren',15,'',2,
    '2 Lachsfilets|1 Zucchini|2 Möhren|1/2 Zitrone|Salz und Pfeffer|1 TL Dill',
    'Gemüse in dünne Streifen schneiden und in den Dampfeinsatz legen.|Lachs würzen, mit Zitrone beträufeln und obenauf legen.|Etwa 10 bis 12 Minuten dampfgaren, bis der Fisch glasig-zart ist.|Mit Dill bestreuen.'),
  R('d02','dampf','🥔','Pellkartoffeln','Dampfgaren',25,'',4,
    '800 g kleine Kartoffeln|1 TL Salz|Quark oder Butter zum Servieren',
    'Kartoffeln gründlich waschen, große halbieren.|In den Dampfeinsatz legen.|Etwa 20 bis 25 Minuten dampfgaren, bis sie weich sind (Messerprobe).|Pellen und mit Quark oder Butter servieren.'),
  R('d03','dampf','🥕','Brokkoli und Möhren aus dem Dampf','Dampfgaren',12,'',3,
    '1 Brokkoli|3 Möhren|1 EL Butter|Salz|Muskat',
    'Brokkoli in Röschen teilen, Möhren in Scheiben schneiden.|Die Möhren zuerst in den Dampfeinsatz legen, nach 3 Minuten den Brokkoli dazugeben.|Insgesamt 8 bis 10 Minuten garen.|Mit Butter, Salz und Muskat abschmecken.'),
  R('d04','dampf','🍋','Zitronen-Hähnchenbrust','Dampfgaren',20,'',2,
    '2 Hähnchenbrüste|1/2 Zitrone|1 TL Thymian|Salz und Pfeffer|1 EL Olivenöl',
    'Hähnchenbrüste würzen und mit Zitronensaft und Öl beträufeln.|Zitronenscheiben darauflegen.|Etwa 18 bis 20 Minuten dampfgaren, bis das Fleisch durchgegart ist.|Kurz ruhen lassen und in Scheiben schneiden.'),
  R('d05','dampf','🥚','Frühstückseier nach Wunsch','Dampfgaren',12,'',4,
    '4 bis 6 Eier|Salz und Butter zum Servieren',
    'Eier in den Dampfeinsatz legen.|Für weich etwa 6 bis 7 Minuten, für wachsweich 8 Minuten, für hart 11 bis 12 Minuten dampfgaren.|Kalt abschrecken und servieren.'),

  /* ---------- Süßes ---------- */
  R('s01','suess','🍎','Bratäpfel mit Marzipan','Backen',25,'180 °C',4,
    '4 Äpfel|80 g Marzipan|2 EL gehackte Mandeln|1 EL Rosinen|1 TL Zimt|1 EL Butter|Vanillesauce zum Servieren',
    'Das Kerngehäuse der Äpfel ausstechen.|Marzipan, Mandeln, Rosinen und Zimt mischen und in die Äpfel füllen.|Mit Butterflöckchen belegen.|Bei 180 °C 20 bis 25 Minuten backen, bis die Äpfel weich sind.|Mit Vanillesauce servieren.'),
  R('s02','suess','🍫','Saftige Brownies','Backen',28,'170 °C',9,
    '150 g Zartbitterschokolade|120 g Butter|150 g Zucker|2 Eier|80 g Mehl|1 Prise Salz|50 g gehackte Nüsse (optional)',
    'Schokolade und Butter vorsichtig schmelzen.|Zucker und Eier unterrühren, dann Mehl und Salz einrühren.|Teig in eine kleine, mit Backpapier ausgelegte Form füllen.|Bei 170 °C etwa 22 bis 25 Minuten backen. Innen darf er noch leicht feucht sein.|Auskühlen lassen und in Stücke schneiden.'),
  R('s03','suess','🍌','Gebackene Banane mit Schokolade','Heißluft',10,'180 °C',2,
    '2 Bananen|40 g Schokolade|1 EL gehackte Nüsse|1 Prise Zimt',
    'Bananen mit der Schale der Länge nach aufschneiden, aber nicht durchtrennen.|Schokolade und Nüsse in die Öffnung füllen.|In Alufolie wickeln oder in eine kleine Form setzen.|Bei 180 °C 8 bis 10 Minuten garen und mit Zimt bestäuben.')
];

function buildDefaultState() {
  return {
    appName: 'Rezepte',
    sel: 'ninja',
    devices: [{ id: 'ninja', name: 'Ninja Combi', categories: START_CATS.map(function (c) { return Object.assign({}, c); }) }],
    recipes: START_RECIPES.map(function (r) { return Object.assign({}, r); })
  };
}

// Fotos (Pexels, kostenlos nutzbar): Rezepte, zu denen es ein Bild in img/ gibt
const PHOTO_IDS = ['h01','h02','h03','h04','h05','h06','h07','h08','h09','h10','h11','g01','g02','g03','g04','g05','g06','b01','b02','b03','b04','b05','b06','b07','k01','k02','k03','k04','k05','k06','k07','d01','d02','d03','d04','d05','s01','s02'];
START_RECIPES.forEach(function (r) { if (PHOTO_IDS.indexOf(r.id) >= 0) r.img = 'img/' + r.id + '.jpg'; });
