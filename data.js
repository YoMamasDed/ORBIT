// I diametri medi sono espressi in km, le distanze medie in milioni di km.
// I periodi di rotazione sono siderali e indicati in valore assoluto.
const planets = [
  {
    name: "Mercurio",
    type: "Pianeta roccioso",
    color: "#e4c9ac",
    description:
      "Il pianeta più vicino al Sole. Tra i suoi crateri, il calore del giorno lascia spazio al gelo della notte.",
    diameter: 4879,
    distance: 57.9,
    days: 87.97,
    year: "88 giorni",
    spin: "58,6 giorni",
    gravity: "3,7",
    size: 24,
    facts: [
      [
        "Un giorno lunghissimo",
        "Mercurio compie tre rotazioni su se stesso ogni due orbite intorno al Sole. Da un’alba alla successiva passano circa 176 giorni terrestri, l’equivalente di due anni su Mercurio.",
      ],
      [
        "Ghiaccio vicino al Sole",
        "All’equatore si raggiungono 430 °C. Ai poli, il fondo di alcuni crateri resta sempre in ombra e conserva depositi di ghiaccio d’acqua.",
      ],
    ],
  },
  {
    name: "Venere",
    type: "Pianeta roccioso",
    color: "#ffc980",
    description:
      "Un mondo vulcanico nascosto sotto una fitta coltre di nubi, più caldo di qualsiasi altro pianeta.",
    diameter: 12104,
    distance: 108.2,
    days: 224.7,
    year: "225 giorni",
    spin: "243 giorni",
    gravity: "8,9",
    size: 32,
    facts: [
      [
        "L’alba a occidente",
        "Venere ruota in senso opposto alla Terra. Se si potesse osservare il cielo dalla superficie attraverso le nubi, si vedrebbe il Sole sorgere a ovest e tramontare a est.",
      ],
      [
        "Una serra estrema",
        "L’atmosfera ricca di anidride carbonica trattiene così tanto calore da portare la superficie a circa 465 °C. A quella temperatura il piombo fonde.",
      ],
    ],
  },
  {
    name: "Terra",
    type: "Pianeta roccioso",
    color: "#87c7ff",
    description:
      "Il nostro pianeta azzurro. Oceani, continenti e un sottile strato di atmosfera ospitano la vita.",
    diameter: 12742,
    distance: 149.6,
    days: 365.26,
    year: "365,26 giorni",
    spin: "23 h 56 min",
    gravity: "9,8",
    size: 35,
    facts: [
      [
        "Un mondo d’acqua",
        "Gli oceani ricoprono circa il 71% della superficie terrestre. Le correnti trasportano il calore dall’equatore verso i poli e contribuiscono a regolare il clima.",
      ],
      [
        "Le luci dei poli",
        "Il campo magnetico devia gran parte delle particelle del vento solare. Alcune seguono le linee del campo verso i poli e, incontrando i gas atmosferici, accendono le aurore.",
      ],
    ],
  },
  {
    name: "Marte",
    type: "Pianeta roccioso",
    color: "#ffa582",
    description:
      "Un deserto rosso scolpito da antichi fiumi, con immense distese di polvere e vulcani giganteschi.",
    diameter: 6779,
    distance: 227.9,
    days: 686.98,
    year: "687 giorni",
    spin: "24 h 37 min",
    gravity: "3,7",
    size: 28,
    facts: [
      [
        "La montagna dei giganti",
        "Il monte Olimpo è alto oltre 20 km e si estende per circa 600 km alla base. I suoi pendii sono così dolci che, da vicino, sarebbe difficile coglierne le dimensioni.",
      ],
      [
        "Tracce d’acqua",
        "Antiche valli fluviali, delta e sedimenti raccontano un passato in cui l’acqua scorreva in superficie. Oggi gran parte dell’acqua marziana è ghiacciata ai poli e nel sottosuolo.",
      ],
    ],
  },
  {
    name: "Giove",
    type: "Gigante gassoso",
    color: "#ffce9c",
    description:
      "Il più grande dei pianeti. Tra le sue fasce di nubi vortica una tempesta osservata da secoli.",
    diameter: 139820,
    distance: 778.5,
    days: 4332.59,
    year: "11,86 anni",
    spin: "9 h 56 min",
    gravity: "24,8",
    size: 50,
    facts: [
      [
        "Una tempesta rossa",
        "La Grande Macchia Rossa è un enorme anticiclone dell’emisfero sud. Il vortice cambia forma e colore nel tempo e al suo bordo i venti superano i 400 km/h.",
      ],
      [
        "Un oceano metallico",
        "Nelle profondità di Giove la pressione comprime l’idrogeno fino a renderlo un fluido che conduce elettricità. Il suo movimento alimenta un campo magnetico potentissimo.",
      ],
    ],
  },
  {
    name: "Saturno",
    type: "Gigante gassoso",
    color: "#ffca8a",
    description:
      "Il sesto pianeta dal Sole, celebre per il suo spettacolare sistema di anelli di ghiaccio e roccia.",
    diameter: 116460,
    distance: 1434,
    days: 10759.22,
    year: "29,46 anni",
    spin: "10 h 42 min",
    gravity: "10,4",
    size: 34,
    facts: [
      [
        "Dentro gli anelli",
        "Da lontano sembrano dischi compatti. Da vicino si distinguerebbero miliardi di frammenti di ghiaccio, da minuscoli granelli a blocchi grandi come montagne. Ciascuno segue la propria orbita.",
      ],
      [
        "Un esagono al polo",
        "Una corrente di venti disegna un esagono largo circa 30.000 km attorno al polo nord. Le sonde Voyager ne hanno fotografato i contorni per la prima volta negli anni Ottanta.",
      ],
    ],
  },
  {
    name: "Urano",
    type: "Gigante ghiacciato",
    color: "#89e2ec",
    description:
      "Un pianeta color acquamarina che ruota su un fianco, con stagioni che durano oltre vent’anni.",
    diameter: 50724,
    distance: 2872.5,
    days: 30688.5,
    year: "84 anni",
    spin: "17 h 14 min",
    gravity: "8,7",
    size: 38,
    facts: [
      [
        "Un asse quasi orizzontale",
        "L’asse di rotazione di Urano è inclinato di circa 98°. A ciascun polo il Sole può restare sopra l’orizzonte per 42 anni terrestri, seguiti da una notte altrettanto lunga.",
      ],
      [
        "Toni d’acquamarina",
        "Il metano nell’atmosfera assorbe parte della luce rossa. La luce diffusa dalle nubi e dalle foschie che raggiunge i nostri occhi assume così una tonalità azzurro-verde.",
      ],
    ],
  },
  {
    name: "Nettuno",
    type: "Gigante ghiacciato",
    color: "#8db6ff",
    description:
      "Ai confini del sistema planetario, un mondo blu attraversato dai venti più veloci del Sistema solare.",
    diameter: 49244,
    distance: 4495.1,
    days: 60182,
    year: "164,8 anni",
    spin: "16 h 6 min",
    gravity: "11,2",
    size: 36,
    facts: [
      [
        "Venti supersonici",
        "Le nubi più alte possono viaggiare a oltre 2.000 km/h. Nell’atmosfera compaiono anche grandi vortici scuri, che cambiano posizione e possono dissolversi in pochi anni.",
      ],
      [
        "Una scoperta sulla carta",
        "Nel 1846 Johann Galle puntò il telescopio verso una zona del cielo indicata dai calcoli di Urbain Le Verrier. L’attrazione di un pianeta sconosciuto spiegava le anomalie nell’orbita di Urano.",
      ],
    ],
  },
];
