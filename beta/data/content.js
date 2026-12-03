// Kimmie Jo's Coffee — content. Edit freely: jokes and regulars live here.
window.KJC_JOKES = [
  // [setup, punchline, spice]  spice: 1 = Mild, 2 = Cheeky, 3 = Spicy
  ["Why did the coffee file a police report?", "It got mugged.", 1],
  ["What do you call a sad cup of coffee?", "Depresso.", 1],
  ["What do you call a cow who just had a baby?", "Decalfeinated.", 1],
  ["Why are coffee beans like naughty kids?", "They keep getting grounded.", 1],
  ["Why did the espresso go to therapy?", "It was feeling pressed.", 1],
  ["Why did the moon skip dinner?", "It was already full.", 1],
  ["Why did the moon break up with the sun?", "It needed space.", 1],
  ["How does the moon get its hair cut?", "Eclipse it.", 1],
  ["Why don't witches wear flat hats?", "There's no point.", 1],
  ["What's a witch's favorite hair product?", "Scare spray.", 1],
  ["What do you call a witch at the beach?", "A sand-witch.", 1],
  ["Why do witches ride brooms?", "The vacuum cord is too short.", 1],
  ["What's Owlmericano's favorite subject?", "Owl-gebra.", 1],
  ["What do you call a frog who parks illegally?", "Toad.", 1],
  ["How does Moses make his coffee?", "Hebrews it.", 1],
  ["What do you call a fake noodle?", "An impasta.", 1],
  ["Why did the scarecrow win an award?", "He was outstanding in his field.", 1],
  ["Why did the coffee bean dump the sugar cube?", "She wanted someone who could really grind.", 2],
  ["What do a cold brew and a good man have in common?", "Strong, dark, and keeps you up all night.", 2],
  ["Why drink coffee?", "Because adulting is hard and felonies are frowned upon.", 2],
  ["What does an owl call a late-night text?", "A hooty call.", 2],
  ["How do you make holy water?", "Boil the hell out of it.", 2],
  ["What's the best thing about Switzerland?", "I don't know, but the flag is a big plus.", 2],
  ["I told my husband he was drawing his eyebrows too high.", "He looked surprised.", 2],
  ["What did the left eye say to the right eye?", "Between you and me, something smells.", 2],
  ["What do you call a cow with no legs?", "Ground beef.", 2],
  ["What's the difference between a G-spot and a golf ball?", "A man will actually search for a golf ball.", 3],
  ["Marriage is like a deck of cards.", "At the start, all you need is two hearts and a diamond. By the end, you wish you had a club and a spade.", 3],
  ["What's the difference between a boyfriend and a husband?", "About 45 minutes.", 3],
  ["What do you call a woman who knows where her husband is every night?", "A widow.", 3]
];

// Notes from family: they take the joke's place on their date (YYYY-MM-DD).
window.KJC_NOTES = {
  // "2027-01-01": { from: "Gaius", text: "Happy New Year, Mom!" }
};

window.KJC_CREATURES = {
  owlmericano: { name: "Owlmericano", img: "assets/creatures/owlmericano.webp",
    blurb: "Her first regular. Up all night, somehow never tired.", likes: "a second cup", dislikes: "decaf",
    evolvesTo: "owlstellation" },
  owlstellation: { name: "Owlstellation", img: "assets/creatures/owlstellation.webp",
    blurb: "Owlmericano's surprise evolution: lifts out of the mug as an owl made of night sky.",
    likes: "stargazing", dislikes: "light pollution", evolvedFrom: "owlmericano" },
  mokamoff: { name: "Mokamoff", img: "assets/creatures/mokamoff.webp",
    blurb: "Can't resist the café lights.", likes: "porch lights", dislikes: "bedtime",
    evolvesTo: "mothchiato" },
  mothchiato: { name: "Mothchiato", img: "assets/creatures/mothchiato.webp",
    blurb: "A sleek moth in latte layers, with a crema-swirl moon on each wing.",
    likes: "the foam on top", dislikes: "being stirred", evolvedFrom: "mokamoff" },
  carlimelle: { name: "Carlimelle", img: "assets/creatures/carlimelle.webp",
    blurb: "Quick, proud, whip cream tail.", likes: "pup cups", dislikes: "Richard Cranium",
    evolvesTo: "dulcimelle" },
  "simmalin-bun": { name: "Simmalin Bun", img: "assets/creatures/simmalin-bun.webp",
    blurb: "Disguises her poop as latte art.", likes: "sharing her “latte art”", dislikes: "feedback on her “latte art”",
    evolvesTo: "cinnabunksy" },
  ferggaccino: { name: "Ferggaccino", img: "assets/creatures/ferggaccino.webp",
    blurb: "Cool, calm and collected.", likes: "paper straws (strangely)", dislikes: "being called “double pumps”",
    evolvesTo: "ferggazen" },
  brubrrmao: { name: "Brúbrrmao", img: "assets/creatures/brubrrmao.webp",
    blurb: "The witch's cat. Unbothered.", likes: "binging true crime", dislikes: "grocery shopping",
    evolvesTo: "brumystica" },
  "rocco-doppio": { name: "Rocco Doppio", img: "assets/creatures/rocco-doppio.webp",
    blurb: "Finishes everyone's leftover espresso.", likes: "the last sip", dislikes: "lids",
    evolvesTo: "racquequad" },

  // Round 3 evolutions (art: Sheet A, plus Racque'quad from Sheet B)
  dulcimelle: { name: "Dulcimelle", img: "assets/creatures/dulcimelle.webp",
    blurb: "Carlimelle, all grown up: a caramel chanteuse who sings for her supper by moonlight.",
    likes: "tips", dislikes: "Richard Cranium (still holding a grudge)", evolvedFrom: "carlimelle" },
  cinnabunksy: { name: "Cinnabunksy", img: "assets/creatures/cinnabunksy.webp",
    blurb: "An anonymous latte-art street artist. Nobody can prove the art is poop.",
    likes: "anonymity", dislikes: "snitches", evolvedFrom: "simmalin-bun" },
  ferggazen: { name: "Ferggazen", img: "assets/creatures/ferggazen.webp",
    blurb: "Meditates on a blooming moon lotus. Even calmer, somehow.",
    likes: "herbal infusions", dislikes: "adulting", evolvedFrom: "ferggaccino" },
  brumystica: { name: "Brúmystica", img: "assets/creatures/brumystica.webp",
    blurb: "Reads the future in tea leaves. Mostly sees unsolved mysteries.",
    likes: "Robert Stack", dislikes: "re-runs", evolvedFrom: "brubrrmao" },
  racquequad: { name: "Racque'quad", img: "assets/creatures/racquequad.webp",
    blurb: "Four shots deep and proud of it. A trash goblin with impeccable thrift-store taste.",
    likes: "thrifting", dislikes: "paying full price", evolvedFrom: "rocco-doppio" },

  // Round 3 new regulars: they climb out of mystery mugs (art: Sheet B)
  bergamutt: { name: "Bergamutt", img: "assets/creatures/bergamutt.webp",
    blurb: "A very proper greyhound who takes his Earl Grey with milk.",
    likes: "a proper saucer", dislikes: "being rushed" },
  cortadoze: { name: "Cortadoze", img: "assets/creatures/cortadoze.webp",
    blurb: "A cortado-sipping sloth. Arrives eventually.",
    likes: "naps between sips", dislikes: "alarm clocks" },
  penguccino: { name: "Penguccino", img: "assets/creatures/penguccino.webp",
    blurb: "A round penguin in a peppermint scarf. A winter regular.",
    likes: "peppermint everything", dislikes: "lukewarm coffee" }
};

// Order in which new visitors arrive after the tutorial.
window.KJC_ARRIVALS = ["mokamoff", "carlimelle", "simmalin-bun", "ferggaccino", "brubrrmao", "rocco-doppio"];
// Regulars who climb out of mystery mugs, in order (release 3b).
window.KJC_MUG_REGULARS = ["bergamutt", "cortadoze", "penguccino"];
// Base creatures used as puzzle tiles (first 4 for 4x4, first 6 for 6x6).
window.KJC_TILES = ["owlmericano", "mokamoff", "carlimelle", "simmalin-bun", "ferggaccino", "brubrrmao", "rocco-doppio"];
