'use strict';
// Symbole vor den Zutaten: erkennt die Zutat am Namen und zeigt ein passendes Symbol.
// Neue Zutat oder neues Symbol? Einfach in RULES (Suchwörter) oder ICONS (Zeichnung) ergänzen.
(function () {
  var ICONS = {
    flour: ['#F6E3B4', '<path d="M12 22V8M12 8c-2.2-.5-3.2-2.3-3.2-4.5C11 4 12 5.8 12 8zM12 8c2.2-.5 3.2-2.3 3.2-4.5C13 4 12 5.8 12 8zM12 14c-2.2-.5-3.4-2.2-3.4-4.5 2.4.5 3.4 2.2 3.4 4.5zM12 14c2.2-.5 3.4-2.2 3.4-4.5-2.4.5-3.4 2.2-3.4 4.5z"/>'],
    water: ['#CFE6F2', '<path d="M12 3C9 8 6 11 6 14.5a6 6 0 0 0 12 0C18 11 15 8 12 3z"/>'],
    salt: ['#E8E4DC', '<path d="M8 8h8l1 12H7z"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/><path d="M10.5 13h.01M13.5 13h.01M12 16h.01"/>'],
    egg: ['#FBE9A8', '<ellipse cx="12" cy="13" rx="6" ry="8"/>'],
    milk: ['#E1ECF5', '<path d="M8 3h8l2 4v14H6V7z"/><path d="M6 7h12M9 13h6"/>'],
    butter: ['#FBE9A8', '<path d="M3 11l4-5h14l-4 5zM3 11h14v8H3zM17 11l4-5v8l-4 5"/>'],
    cheese: ['#F7D774', '<path d="M3 18v-6l18-6v12zM3 18h18"/><path d="M10 14v.01M15 12.5v.01M7 15v.01"/>'],
    meat: ['#F2C0B0', '<ellipse cx="14.5" cy="9.5" rx="6.5" ry="5" transform="rotate(45 14.5 9.5)"/><path d="M10 14l-5 5"/><circle cx="4.5" cy="18" r="1.6"/><circle cx="6" cy="20" r="1.6"/>'],
    fish: ['#C9DDE8', '<path d="M2 12c3-5 8-6 13-3l6-3v12l-6-3c-5 3-10 2-13-3z"/><path d="M7 11v.01"/>'],
    veg: ['#CFE5B8', '<path d="M5 19c-1-4 3-11 9-12l3 3c-1 6-8 10-12 9z"/><path d="M14 7c0-2 1-4 3-4M17 10c2 0 4-1 4-3"/>'],
    fruit: ['#F4C7C3', '<path d="M12 7c-3-2-8 0-7 6 1 5 4 8 7 7 3 1 6-2 7-7 1-6-4-8-7-6z"/><path d="M12 7c0-2 1-3 3-4"/>'],
    potato: ['#E8D3B0', '<path d="M6 8c3-4 11-3 13 2 2 5-3 11-8 10C6 19 3 12 6 8z"/><path d="M9 11v.01M14 14v.01M12 9v.01"/>'],
    garlic: ['#EFE6D6', '<path d="M12 3c0 3 5 5 5 11a5 5 0 0 1-10 0c0-6 5-8 5-11z"/><path d="M12 9v10"/>'],
    herb: ['#CFE5B8', '<path d="M5 19C5 9 10 4 20 4c0 10-5 15-15 15z"/><path d="M5 19L14 10"/>'],
    oil: ['#E8E4A8', '<path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3z"/><path d="M8 14h8"/>'],
    sugar: ['#F3DDE3', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'],
    bread: ['#EBCB9A', '<path d="M4 11a4 4 0 0 1 3-6h10a4 4 0 0 1 3 6v8H4z"/><path d="M9 14v2M13 14v2"/>'],
    other: ['#EEE3D3', '<circle cx="12" cy="12" r="5"/>']
  };
  // Reihenfolge zählt: die erste passende Regel gewinnt.
  var RULES = [
    ['water', /brühe|fond/],
    ['garlic', /knoblauch|zwiebel|lauch|schalotte/],
    ['egg', /(^|[^a-zäöüß])(ei|eier|eigelb|eiweiß)([^a-zäöüß]|$)/],
    ['fish', /lachs|fisch|forelle|thunfisch|garnele|shrimp|scampi|kabeljau|muschel|seelachs|hering/],
    ['meat', /hähnchen|huhn|hühner|pute|rind|schwein|hack|steak|schnitzel|wurst|speck|schinken|lamm|rippchen|ribs|nugget|fleisch|gulasch|bauch|keule|schenkel|brust|burger|frikadelle|bacon|salami|chorizo|ente|gans|filet/],
    ['cheese', /käse|mozzarella|parmesan|feta|gouda|emmentaler|halloumi|cheddar|camembert|raclette/],
    ['milk', /milch|sahne|joghurt|quark|schmand|crème|creme/],
    ['butter', /butter|margarine|schmalz/],
    ['bread', /brot|brötchen|toast|baguette|ciabatta|croissant|pita|fladen/],
    ['flour', /mehl|stärke|nudel|pasta|spaghetti|reis|hafer|couscous|grieß|semmelbrösel|paniermehl|panko|backpulver|hefe|teig|tortilla|müsli|quinoa|bulgur/],
    ['potato', /kartoffel|pommes|rösti|gnocchi/],
    ['sugar', /zucker|honig|sirup|schoko|kakao|marmelade|konfitüre|streusel/],
    ['oil', /öl([^a-zäöüß]|$)|essig|senf|ketchup|mayo|sojasauce|sojasoße/],
    ['salt', /salz|pfeffer|gewürz|pulver|zimt|curry|kümmel|muskat|vanille|chili/],
    ['herb', /petersilie|basilikum|thymian|rosmarin|oregano|schnittlauch|dill|minze|salbei|kräuter|lorbeer|koriander/],
    ['fruit', /apfel|äpfel|banane|zitrone|orange|beere|birne|pflaume|kirsche|ananas|mango|pfirsich|traube|rosine|obst|limette|zwetschge|aprikose|kokos|nuss|nüsse|mandel|cranberr/],
    ['water', /wasser|wein|saft|bier|kaffee|(^|[^a-zäöüß])tee([^a-zäöüß]|$)/],
    ['veg', /möhre|karotte|tomate|gurke|zucchini|paprika|brokkoli|blumenkohl|kürbis|spinat|kohl|champignon|pilz|aubergine|mais|erbse|bohne|linse|salat|spargel|sellerie|rübe|fenchel|avocado|ingwer|gemüse|petersilienwurzel/]
  ];
  var AMOUNT = /^((?:\d+(?:[.,\/]\d+)?|½|¼|¾)(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?(?:\s*(?:kg|g|ml|l|EL|TL|Stück|Stk\.?|Prisen?|Dosen?|Pck\.|Packung|Bund|Zehen|Zehe|Scheiben?|cm|Msp\.))?)\s+(.+)$/i;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kind(text) {
    var t = String(text).toLowerCase();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(t)) return RULES[i][0];
    return 'other';
  }
  // Eine Zutaten-Zeile als fertiges <li>.
  window.zutatHtml = function (text) {
    var ic = ICONS[kind(text)];
    var m = AMOUNT.exec(String(text).trim());
    var icon = '<span class="zi" style="background:' + ic[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ic[1] + '</svg></span>';
    var body = m ? '<span class="za">' + esc(m[1]) + '</span><span class="zn">' + esc(m[2]) + '</span>' : '<span class="zn">' + esc(text) + '</span>';
    return '<li>' + icon + body + '</li>';
  };
})();
