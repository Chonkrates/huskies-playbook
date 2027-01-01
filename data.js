// Huskies Defence – Play Builder data (rules model). Canonical: strength = S, weak = W.
// Tokens: S/W + technique (S6i, W3, 0) ; gaps SA..SD / WA..WD. Rows: dl=170, lb=250, edge=190.
window.PB = {
 roster: { sn:["Sn","Sniper","edge"], e:["E","End","dl"], mt:["MT","Monster","dl"], t:["T","Tackle","dl"],
           bl:["Bl","Blood","edge"], sm:["Sm","Sam","lb"], w:["W","Will","lb"] },
 fronts: {
  base: { name:"Base", type:"Front", notion:"https://app.notion.com/p/43444ee9fcb3813680fccb78123b5f6d",
          pos:{ sn:["S9","edge"], e:["S5","dl"], mt:["S1","dl"], t:["W3","dl"], bl:["W6","edge"], sm:["S2","lb"], w:["W4","lb"] } },
  okie: { name:"Okie", type:"Tag", notion:"https://app.notion.com/p/43444ee9fcb381d2a77fcf5602c2cad6",
          pos:{ sn:["S9","edge"], e:["S4","dl"], mt:["0","dl"], t:["W4","dl"], bl:["W6","edge"], sm:["S2","lb"], w:["W2","lb"] } },
  "22i":{ name:"22i", type:"Tag", notion:"https://app.notion.com/p/43444ee9fcb3811397d1cf2cf0facf8f",
          pos:{ sn:["S9","edge"], e:["S5","dl"], mt:["S2i","dl"], t:["W2","dl"], bl:["W5","dl"], sm:["S4","lb"], w:["W4","lb"] } },
  tite: { name:"Tite", type:"Tag", notion:"https://app.notion.com/p/43444ee9fcb381d2b6fec29c0e0e820c",
          pos:{ sn:["S9","edge"], e:["S4i","dl"], mt:["0","dl"], t:["W4i","dl"], bl:["W6",205], sm:["S2","lb"], w:["W2","lb"] } }
 },
 pressures: {
  none:    { name:"— none —", type:"", rush:{} },
  spill:   { name:"Spill", examples:[["base","L"],["base","R"]], type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb3816b8a43d4e41161f086",
             rush:{ e:{slant:"L"}, mt:{slant:"L"}, t:{slant:"L"} },
             notes:["Slant to left side","Each DL slants to next or nearest gap to left side"] },
  strangle:{ name:"Strangle", examples:[["okie","L"],["okie","R"]], type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb38171a240f6dbe1396825",
             rush:{ e:{slant:"R"}, mt:{slant:"R"}, t:{slant:"R"} },
             notes:["Slant to right side","Each DL slants to next or nearest gap to right side"] },
  string:  { name:"String", examples:[["22i","L"],["22i","R"]], type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb381fc8979c6fa7d1c1913",
             rush:{ e:{slant:"S"}, mt:{slant:"S"}, t:{slant:"S"} },
             notes:["Slant to “strong” side","Each DL slants to next or nearest strong side gap"] },
  king:    { name:"King", examples:[["base","L"],["tite","R"]], type:"Blitz", notion:"https://app.notion.com/p/43444ee9fcb381469411d666ff94b210",
             rush:{ e:{gap:"SB"}, mt:{gap:"SA"}, t:{gap:"WA"}, bl:{gap:"WB",seq:1}, w:{gap:"WC",seq:2,delayed:true} },
             notes:["5-man blitz incl. Bl and W","Attacks weak-side edge (W and Bl) and both A gaps (MT, T)",
                    "E must attack outside shoulder of OG (*E may cheat with alignment)","Bl attacks inside shoulder of OT",
                    "W: delay, give Bl enough time","Sm has to scrape and secure C gap / edge"] }
 },
 // Coverages (compact view). Yards: x < 0 = strong side, y = depth from LOS. rush = default rushers when no stunt/blitz is called.
 dbs: { fc:["FC","Field Corner","db"], bc:["BC","Boundary Corner","db"], s:["$","$ting","db"], ws:["wS","Weak Safety","db"] },
 // DB alignment by rule: on a receiver with leverage (in / head / out shade) or on a landmark; depth = LEVEL name or yards
 dbAlign: { fc:{on:"1S",lev:"in",depth:"off"}, bc:{on:"1W",lev:"in",depth:"off"}, s:{lm:"hash",side:"S",depth:8}, ws:{lm:"hash",side:"W",depth:8} },
 offense: { r1s:[-17.2,-0.8,"#1"], r2s:[-11.4,-1.9,"#2"], r2w:[10.7,-1.9,"#2"], r1w:[16.9,-0.8,"#1"], qb:[0,-5,"QB"], rb:[1.6,-5,"RB"] },
 // Formations: eligible keys = 1S 2S 3S 1W 2W TE RB (x<0 = strong side). QB always at [0,-5].
 // Formations: receivers by field landmark (lm: numbers | hash | sideline, off = yards toward the ball),
 // box players by column (col), by tackle (from:"T", off = yards outside), or halfway between two (split). y = yards (- = backfield).
 formations: {
  "2x2":  { name:"2x2", el:{ "1S":{lm:"numbers",side:"S",y:-0.8,label:"#1"}, "2S":{split:["1S","T:S"],y:-1.9,label:"#2"},
                             "2W":{split:["1W","T:W"],y:-1.9,label:"#2"}, "1W":{lm:"numbers",side:"W",y:-0.8,label:"#1"}, RB:[1.6,-5,"RB"] } },
  "3x1":  { name:"3x1", el:{ "1S":{lm:"numbers",side:"S",y:-0.8,label:"#1"}, "3S":{from:"T",side:"S",off:4,y:-1.9,label:"#3"},
                             "2S":{split:["1S","3S"],y:-1.9,label:"#2"}, "1W":{lm:"numbers",side:"W",y:-0.8,label:"#1"}, RB:[1.6,-5,"RB"] } },
  "te":   { name:"2x1 + TE", te:true, el:{ "1S":{lm:"numbers",side:"S",y:-0.8,label:"#1"}, TE:{col:15,side:"S",y:-0.8,label:"TE"},
                             "2W":{split:["1W","T:W"],y:-1.9,label:"#2"}, "1W":{lm:"numbers",side:"W",y:-0.8,label:"#1"}, RB:[1.6,-5,"RB"] } },
  "empty":{ name:"Empty 3x2", el:{ "1S":{lm:"numbers",side:"S",y:-0.8,label:"#1"}, "3S":{from:"T",side:"S",off:4,y:-1.9,label:"#3"},
                             "2S":{split:["1S","3S"],y:-1.9,label:"#2"}, "2W":{split:["1W","T:W"],y:-1.9,label:"#2"}, "1W":{lm:"numbers",side:"W",y:-0.8,label:"#1"} } }
 },

 // Man family (0 / 1): preference lists, rule of least resistance; LBs stay in the box (RB / spy only).
 manRules: {
  order:["1S","1W","3S","TE","2S","2W","RB"],
  pref:{ "1S":["fc","sn","s"], "1W":["bc","ws","bl"], "3S":["sn","s"], "TE":["sn","sm","s"], "2S":["sn","s"], "2S3":["s","sn"],
         "2W":["ws","s","bl"], "RB":["w","sm","bl","sn"] },
  deep:["ws","s"], spy:["sm","w","sn"], robber:["sm","w","sn","s","ws"]  // Bl never robbers: as extra he has the Blood option (blitz / support his side / freelance)
 },
 coverages: {
  none:  { name:"— none (run fits) —" },
  "1":   { name:"1", examples:[["base","none","2x2","L"],["base","none","3x1","L"]], family:"man", group:"Man", notion:"https://app.notion.com/p/43444ee9fcb38126a1a9e25309ab8c59",
           notes:["Man coverage, works with any stunt / blitz","5 eligibles in man; 1st extra = deep support (sideline to sideline), 2nd extra = QB spy, more = Robber",
                  "Sn is the primary pass adjuster (#2 strong, #3 in trips); Bl secondary – a safety takes weak #2 if available",
                  "Free safety: usually wS · Replacement: rule of least resistance, LBs stay in the box",
                  "Blood option (Bl as extra): blitz, support on his side or freelance – Bl never plays Robber"] },
  "0":   { name:"0", examples:[["base","king","empty","L"]], family:"man", group:"Man", notion:"https://app.notion.com/p/43444ee9fcb381999341e0649e7e1000",
           notes:["Man coverage, only the 5 skill players are covered – no deep help","Mandatory when only 5 defenders remain (6 rushers)"] },
  "3m":  { name:"3 (Match)", examples:[["base","none","2x2","L"],["base","none","3x1","L"]], family:"match", group:"Match", notion:"https://app.notion.com/p/43444ee9fcb381baa433cc9428ba2e50",
           // per formation: pid -> [zone, x, y, matched eligible or null]; x<0 = strong side
           byForm:{
            "2x2":  { fc:["deep3",-17.7,17,"1S"], ws:["deepmid",0,17,null], bc:["deep3",17.7,17,"1W"], sn:["flat",-15,8.5,"2S"], s:["curl",-8.5,9,null], sm:["hook",-1,9,"RB"], w:["curl",8,9,null], bl:["flat",15,8.5,"2W"] },
            "3x1":  { fc:["deep3",-17.7,17,"1S"], ws:["deepmid",0,17,null], bc:["deep3",17.7,17,"1W"], sn:["flat",-15.5,8.5,"3S"], s:["curl",-8.5,9,null], sm:["hook",-1,9,"RB"], w:["curl",8,9,null], bl:["flat",15,8.5,"2W"] },
            "te":   { fc:["deep3",-17.7,17,"1S"], ws:["deepmid",0,17,null], bc:["deep3",17.7,17,"1W"], sn:["flat",-12,8.5,"TE"], s:["curl",-6,9,null], sm:["hook",0,9,"RB"], w:["curl",8,9,null], bl:["flat",15,8.5,"2W"] },
            "empty":{ fc:["deep3",-17.7,17,"1S"], ws:["deepmid",0,17,null], bc:["deep3",17.7,17,"1W"], sn:["flat",-15.5,8.5,"3S"], s:["curl",-8.5,9,null], sm:["hook",-1,9,"RB"], w:["curl",8,9,null], bl:["flat",15,8.5,"2W"] } },
           // primary read missing -> next read
           fallback:{ "2W":["RB","1W"], "2S":["RB","1S"], "3S":["2S"], "TE":["RB"], "RB":[] },
           notes:["Man techniques inside a zone framework – looks like zone, every position follows its own priority rules",
                  "OLBs (Sn, Bl): inside-out – carry their receiver while he goes vertical or outside; pass him off when he breaks inside",
                  "ILBs (Sm, W): pass off everything going outside or across – carry only their man (mostly #3: RB / TE) when he goes vertical",
                  "CBs: outside-in · Safeties: outside-in, verticals first; if nothing is vertical, crossers",
                  "4-man rush: the safety in vicinity replaces the blitzer and takes his assignment – only one safety can come down; if wS comes down, $ rotates to the deep middle · 5-man rush: remaining ILB takes the whole middle",
                  "Alignment: same rules as 1/0 · OLBs split the distance between their receiver and the next line player · vs TE: 7 technique",
                  "$ plays the strong curl, wS the deep middle (all formations)","Primary read missing → next read (e.g. Bl vs 3x1: RB if he swings out, otherwise #1)"] },
  "3r":  { name:"3R (Roll)", examples:[["base","none","2x2","L"],["base","none","3x1","L"]], family:"roll", group:"Zone", notion:"https://app.notion.com/p/43444ee9fcb381e38e89fdd7123aa6c9",
           notes:["Defined zone coverage for all players – only works with 4 rushers","2-high look: the safety on the blitz side “rolls” into the flats, the remaining player on that side plays the curl",
                  "Sn or Sm blitz: $ rolls to the strong flats · W or Bl blitz: wS rolls to the weak flats","No blitz called: Bl Green Dog is the 4th rusher, wS rolls weak (p.147) · vs 3x1: roll to the strong side",
                  "3 deep (FC ⅓, BC ⅓, other safety deep middle) + 4 underneath (flat, curl, curl, flat)"] },
  bandit:{ name:"Bandit (6)", examples:[["okie","king","2x2","L"],["okie","king","3x1","L"]], family:"bandit", group:"Replacement", notion:"https://app.notion.com/p/43444ee9fcb38125b419d6e919ca770e",
           notes:["Replacement coverage for exactly 5 rushers – 6 zones: three thirds deep, three thirds underneath",
                  "The safety closest to where most players are rushing comes down into that underneath third (e.g. Sm + Bl → wS weak third)",
                  "Only when Sm and W both rush does wS come down into the middle third · the other safety plays the deep middle third",
                  "Both edges rush (Sn + Bl): keep Sm in the box – $ comes down to the strong third, W plays the weak third"] },
  zombie:{ name:"Z (Zombie)", examples:[["base","none","2x2","L"],["base","none","3x1","L"]], family:"zombie", group:"Drop 8", notion:"https://app.notion.com/p/43444ee9fcb381b2a390d8837a54fc67",
           notes:["FC and BC play man on their #1 – drawn as a lane from flat to deep (outside ⅓), which shrinks the field for the rest",
                  "Safeties play deep halves, horizontally only up to the lanes",
                  "Everyone left underneath plays a conventional zone drop – the area between the lanes is split into as many zones as there are players",
                  "Send as many rushers as you want and still play zone – with 6 rushers one player covers the whole underneath area"] }
 }
};

// Archived calls (coach's selection 2027-01-01): rules are kept here, but hidden from the Play Maker, the call matrix and the Notion sync.
// The cards are in the private Notion page "Archive". To bring one back: move its card into the Call Matrix, then remove its key below.
PB.archived={pressures:{}};
for(const k of ["spill","strangle"]){ PB.archived.pressures[k]=PB.pressures[k]; delete PB.pressures[k]; }
