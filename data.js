/*
  Everything Saif may want to change lives in this file:
  business name, contact details, options, prices and the showcase builds.
  Prices are in AED and are EXAMPLES until Saif replaces them.
  Keep the option ids (the short "id" values) stable: saved and shared builds refer to them.
*/
window.SITE = {
  brand: "Saif Overland",
  currency: "AED",
  contact: {
    whatsapp: "",      // international format, digits only, e.g. "9715XXXXXXXX"
    email: "",         // e.g. "builds@example.com"
    phone: "",         // shown as text, e.g. "+971 5X XXX XXXX"
    location: "",      // e.g. "Workshop in Al Quoz, Dubai"
    instagram: ""      // full link, e.g. "https://instagram.com/..."
  },

  defaults: {
    model: "90", engine: "300tdi", gearbox: "manual",
    paint: "sand", finish: "gloss", roof: "white",
    wheelFinish: "black", tyres: "at32",
    equipment: ["winch", "rack"], seats: "blackcloth", extras: ["ac"]
  },

  groups: [
    { id: "model", step: "model", title: "Body style", type: "one", options: [
      { id: "90",  name: "90 Station Wagon", note: "Short wheelbase, 3 doors. Nimble in the dunes and easy to park.", price: 165000, weeks: 12 },
      { id: "110", name: "110 Station Wagon", note: "5 doors, up to 7 seats. The classic family expedition truck.", price: 189000, weeks: 14 },
      { id: "130", name: "130 Double Cab Pickup", note: "4 doors and an open load bed for boats, bikes and gear.", price: 205000, weeks: 14 }
    ]},

    { id: "engine", step: "engine", title: "Engine", type: "one", options: [
      { id: "300tdi", name: "300Tdi 2.5 diesel, rebuilt", note: "About 111 hp. Mechanical and simple to fix almost anywhere.", price: 0 },
      { id: "td5", name: "Td5 2.5 diesel, rebuilt", note: "About 122 hp. Smoother and quieter on the highway.", price: 6500 },
      { id: "puma", name: "2.2 TDCi diesel", note: "About 122 hp with a 6-speed manual. The most modern of the diesels.", price: 14000 },
      { id: "ls3", name: "6.2 V8 petrol conversion", note: "About 430 hp. Comes with a 6-speed automatic.", price: 98000, weeks: 6 }
    ]},
    { id: "gearbox", step: "engine", title: "Gearbox", type: "one", options: [
      { id: "manual", name: "Manual", note: "Rebuilt original gearbox and transfer box.", price: 0 },
      { id: "auto", name: "6-speed automatic", note: "Conversion with a matched transfer box. Easier in traffic and soft sand.", price: 26000, weeks: 3 }
    ]},

    { id: "paint", step: "paint", title: "Paint", type: "paint", options: [
      { id: "sand",   name: "Liwa Sand",      hex: "#c8ab7c", price: 0 },
      { id: "bone",   name: "Bone White",     hex: "#e9e5d9", price: 0 },
      { id: "oasis",  name: "Oasis Green",    hex: "#33503f", price: 0 },
      { id: "graph",  name: "Graphite",       hex: "#45494d", price: 0 },
      { id: "dune",   name: "Dune Grey",      hex: "#9b978d", price: 0 },
      { id: "gulf",   name: "Gulf Blue",      hex: "#2f5f80", price: 0 },
      { id: "olive",  name: "Desert Olive",   hex: "#67673f", price: 2500 },
      { id: "ember",  name: "Ember Red",      hex: "#9b2d24", price: 2500 },
      { id: "black",  name: "Stealth Black",  hex: "#1e1f21", price: 2500 },
      { id: "orange", name: "Signal Orange",  hex: "#d8642a", price: 4500 }
    ]},
    { id: "finish", step: "paint", title: "Finish", type: "one", options: [
      { id: "gloss", name: "Gloss", note: "Deep shine, easiest to keep clean.", price: 0 },
      { id: "satin", name: "Satin", note: "Low sheen, hides fine scratches.", price: 6500 },
      { id: "matte", name: "Matte", note: "Flat finish, needs a ceramic coat.", price: 14000, weeks: 1 }
    ]},
    { id: "roof", step: "paint", title: "Roof", type: "one", options: [
      { id: "white", name: "White roof", note: "The classic contrast roof.", price: 0 },
      { id: "body", name: "Body colour", note: "Roof painted to match.", price: 1800 },
      { id: "black", name: "Black roof", note: "Contrast in black.", price: 1800 },
      { id: "safari", name: "Safari roof", note: "Raised second skin with vents that keeps the cabin cooler.", price: 5200 }
    ]},

    { id: "wheelFinish", step: "wheels", title: "Alloy wheels", type: "swatch", options: [
      { id: "black", name: "Black", hex: "#222326", price: 0 },
      { id: "silver", name: "Silver", hex: "#c5c8cb", price: 0 },
      { id: "white", name: "White", hex: "#e9e6dc", price: 1200 },
      { id: "red", name: "Deep red", hex: "#6e1a14", price: 1200 },
      { id: "bronze", name: "Bronze", hex: "#8a6a3d", price: 1800 },
      { id: "body", name: "Body colour", hex: "", price: 1500 }
    ]},
    { id: "tyres", step: "wheels", title: "Tyres", help: "Tyre size is not shown in 3D.", type: "one", options: [
      { id: "at32", name: "32\" all-terrain", note: "Quiet on tarmac, good in sand at low pressure.", price: 0 },
      { id: "mt33", name: "33\" mud-terrain", note: "Chunkier tread and a bit more ground clearance.", price: 3800 },
      { id: "mt35", name: "35\" mud-terrain", note: "Maximum clearance. Needs the 2\" lift, which is added.", price: 7600 }
    ]},

    { id: "equipment", step: "equipment", title: "Exterior equipment", help: "Every truck comes with a raised air intake, sill protection, mud flaps and a rear step. Of these extras, only window tint is shown in 3D.", type: "many", options: [
      { id: "winch", name: "Front bull bar", note: "Steel bar that guards the grille and lights.", price: 6500 },
      { id: "rack", name: "Expedition roof cage", note: "Full-length cage with a roof platform.", price: 9800, weeks: 1 },
      { id: "lightbar", name: "Roof spotlights", note: "Five spotlights on the cage, with a dash switch.", price: 3400, needs: "rack" },
      { id: "cans", name: "Jerrycans and roof box", note: "Two jerrycans and a lockable box on the cage.", price: 2200, needs: "rack" },
      { id: "ladder", name: "Rear ladder", note: "Access to the roof. Station wagons only.", price: 1900, only: ["90", "110"] },
      { id: "tint", name: "Window tint", note: "Cooler cabin and more privacy.", price: 1200 },
      { id: "tent", name: "Roof tent", note: "Hard-shell tent for two, on the cage.", price: 13500, needs: "rack" },
      { id: "lift", name: "2\" suspension lift", note: "Uprated springs and shocks.", price: 9500, weeks: 1 },
      { id: "carrier", name: "Swing-away tyre carrier", note: "Takes the spare off the door.", price: 4200, only: ["90", "110"] },
      { id: "chequer", name: "Wing chequer plates", note: "Protects the wings and bonnet edges.", price: 1400 }
    ]},

    { id: "seats", step: "interior", title: "Seats", help: "The interior is not shown in 3D.", type: "seat", options: [
      { id: "blackcloth", name: "Black cloth", colors: ["#2b2c2e", "#3d3e41"], price: 0 },
      { id: "tweed", name: "Tweed and leather", colors: ["#6f6b5d", "#3b2c22"], price: 8500 },
      { id: "blackleather", name: "Black leather", colors: ["#1b1b1c", "#323234"], price: 11000 },
      { id: "tanleather", name: "Tan leather", colors: ["#a06d40", "#7a5232"], price: 12500 },
      { id: "oxblood", name: "Ox-blood leather", colors: ["#5f211d", "#3d1613"], price: 12500 }
    ]},
    { id: "extras", step: "interior", title: "Comfort and tech", type: "many", options: [
      { id: "ac", name: "Upgraded air conditioning", note: "Bigger compressor and condenser, sized for Gulf summers.", price: 7800 },
      { id: "sound", name: "Sound and heat insulation", note: "Quieter cabin and a cooler floor.", price: 4200 },
      { id: "carplay", name: "Touchscreen head unit", note: "Apple CarPlay, Android Auto and a reversing camera.", price: 3600 },
      { id: "comfort", name: "Comfort front seats", note: "Better support on long drives.", price: 6900 },
      { id: "fridge", name: "Fridge in the rear", note: "40 litre fridge with its own battery.", price: 5200 }
    ]}
  ],

  steps: [
    { id: "model", name: "Model" },
    { id: "engine", name: "Engine" },
    { id: "paint", name: "Paint" },
    { id: "wheels", name: "Wheels" },
    { id: "equipment", name: "Equipment" },
    { id: "interior", name: "Interior" },
    { id: "summary", name: "Summary" }
  ],

  /* Showcase. These three are EXAMPLES: replace them with Saif's real builds.
     "config" uses the same ids as above, so a visitor can open any build in the configurator.
     Optional "photo": a path such as "media/builds/liwa.jpg" shows the real photo instead of the drawing. */
  builds: [
    { name: "Liwa tourer", year: "Example build",
      text: "Set up for two-day trips in the dunes: roof cage with tent, jerrycans, spotlights, a fridge and a safari roof against the heat.",
      config: { model: "90", engine: "td5", gearbox: "manual", paint: "sand", finish: "gloss", roof: "safari",
        wheelFinish: "white", tyres: "mt33",
        equipment: ["winch", "rack", "cans", "tent", "ladder", "lightbar"], seats: "tanleather", extras: ["ac", "fridge", "carplay"] } },
    { name: "Night shift", year: "Example build",
      text: "Short wheelbase with a V8 and automatic, matte black on 35s with red wheels. Weekends in the desert, weekdays in the city.",
      config: { model: "90", engine: "ls3", gearbox: "auto", paint: "black", finish: "matte", roof: "black",
        wheelFinish: "red", tyres: "mt35",
        equipment: ["winch", "lift", "rack", "lightbar", "tint"], seats: "blackleather", extras: ["ac", "sound", "carplay"] } },
    { name: "Coastal wagon", year: "Example build",
      text: "Clean and simple: Gulf Blue, white roof, silver wheels, tinted glass and tweed seats.",
      config: { model: "90", engine: "puma", gearbox: "manual", paint: "gulf", finish: "gloss", roof: "white",
        wheelFinish: "silver", tyres: "at32",
        equipment: ["chequer", "ladder", "tint"], seats: "tweed", extras: ["ac", "sound", "carplay"] } }
  ]
};
