// Huskies Defence – Play Builder data (rules model). Canonical: strength = S, weak = W.
// Tokens: S/W + technique (S6i, W3, 0) ; gaps SA..SD / WA..WD. Rows: dl=170, lb=250, edge=190.
window.PB = {
 roster: { sn:["Sn","Sniper","edge"], e:["E","End","dl"], mt:["MT","Monster Tackle","dl"], t:["T","Tackle","dl"],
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
  spill:   { name:"Spill", type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb3816b8a43d4e41161f086",
             rush:{ e:{slant:"L"}, mt:{slant:"L"}, t:{slant:"L"} },
             notes:["Slant to left side","Each DL slants to next or nearest gap to left side"] },
  strangle:{ name:"Strangle", type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb38171a240f6dbe1396825",
             rush:{ e:{slant:"R"}, mt:{slant:"R"}, t:{slant:"R"} },
             notes:["Slant to right side","Each DL slants to next or nearest gap to right side"] },
  string:  { name:"String", type:"Stunt", notion:"https://app.notion.com/p/43444ee9fcb381fc8979c6fa7d1c1913",
             rush:{ e:{slant:"S"}, mt:{slant:"S"}, t:{slant:"S"} },
             notes:["Slant to “strong” side","Each DL slants to next or nearest strong side gap"] },
  king:    { name:"King", type:"Blitz", notion:"https://app.notion.com/p/43444ee9fcb381469411d666ff94b210",
             rush:{ e:{gap:"SB"}, mt:{gap:"SA"}, t:{gap:"WA"}, bl:{gap:"WB",seq:1}, w:{gap:"WC",seq:2,delayed:true} },
             notes:["5-man blitz incl. Bl and W","Attacks weak-side edge (W and Bl) and both A gaps (MT, T)",
                    "E must attack outside shoulder of OG (*E may cheat with alignment)","Bl attacks inside shoulder of OT",
                    "W: delay, give Bl enough time","Sm has to scrape and secure C gap / edge"] }
 },
 coverages: { none:{ name:"— coverage layer in design —" } }
};
