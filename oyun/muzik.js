'use strict';
// Müzik bilgileri ve çıkartmalar (1 Aralık 2026).
// FACTS: kazanma ekranında "Did you know?" kutusu. Bir bölüm ilk kez bitince sıradaki bilgi açılır (save.facts);
//        tekrar oynanınca açılmış bilgilerden biri gösterilir. Her biri en çok 3 satıra sığmalı (~140 harf).
// STICKERS: şarkı başına bir çıkartma, gruplu (besteci, ülke ya da konu). Şarkının bütün bölümleri bitince
//        kazanılır; çok parçalı eserlerde (series) bütün parçalar bitince. Turlar (Master Tour, Two Voices, Prism)
//        ve Golden Ear çıkartma vermez.
(function (root) {
  const FACTS = [
    'Mozart wrote his first little pieces when he was just five years old.',
    '"Twinkle Twinkle", the ABC song and "Baa Baa Black Sheep" all share one tune: a French melody from the 1700s.',
    'Mozart wrote twelve variations on the Twinkle tune, known in French as "Ah vous dirai-je, maman".',
    'A piano has 88 keys: 52 white and 36 black.',
    'The A above middle C usually vibrates 440 times a second. Musicians call that 440 hertz (Hz).',
    'One octave up doubles the speed: high C vibrates exactly twice as fast as middle C.',
    "In this game a comma means one octave lower (G,) and an apostrophe means one octave higher (C').",
    'Do, Re, Mi come from an old Latin hymn: each line started one note higher. A monk, Guido of Arezzo, used it around 1000 AD.',
    'A sharp (♯) raises a note by a half step, a flat (♭) lowers it by a half step.',
    'In Germany the note B is called H, so Bach could spell his own name in notes: B♭ A C B.',
    'Beethoven was almost completely deaf when he wrote his Ninth Symphony, the home of "Ode to Joy".',
    '"Ode to Joy" is the anthem of the European Union, played without words.',
    '"Für Elise" was published about 40 years after Beethoven died. Nobody knows for sure who Elise was.',
    "Beethoven's Fifth opens short-short-short-long. In World War II that rhythm meant V for Victory in Morse code.",
    'Rondo alla Turca imitates the Ottoman Janissary bands, which were the height of fashion in Mozart\'s Vienna.',
    'The Ottoman mehter band is often called the oldest military band in the world.',
    'Scott Joplin, the King of Ragtime, published The Entertainer in 1902. A 1973 film made it famous again.',
    'Ragtime is named after its "ragged time": syncopation puts the accents between the beats.',
    "Pachelbel's Canon was almost forgotten for 250 years. A 1968 recording turned it into a wedding favourite.",
    'In a canon every voice plays the same tune, starting at different times. "Are You Sleeping?" is one too.',
    '"Silent Night" was first sung on Christmas Eve 1818 in Oberndorf, Austria, with a guitar. The story goes the organ was broken.',
    '"Jingle Bells" was one of the first songs played in space: Gemini 6 astronauts played it in 1965.',
    'The "Happy Birthday" tune began as "Good Morning to All", written by sisters Mildred and Patty Hill in 1893.',
    '"Mary Had a Little Lamb" was the first thing ever recorded: Thomas Edison recited it into his phonograph in 1877.',
    'Grieg wrote "Morning Mood" for the play Peer Gynt. It shows a sunrise in the North African desert.',
    '"In the Hall of the Mountain King" gets faster and louder as the trolls chase Peer Gynt.',
    "Tchaikovsky's Swan Lake flopped at its 1877 premiere. Today it is one of the most loved ballets.",
    'Dvořák wrote his "New World" Symphony in America. Its slow melody later became the song "Goin\' Home".',
    "The Can-Can music comes from Offenbach's operetta Orpheus in the Underworld (1858).",
    'Vivaldi\'s "Spring" opens The Four Seasons. Each season comes with a short poem describing the music.',
    "Bach's Prelude in C is built entirely from broken chords, called arpeggios.",
    'The famous Minuet in G from Anna Magdalena Bach\'s notebook was probably written by Christian Petzold.',
    '"Eine kleine Nachtmusik" means "a little night music". Mozart finished it in 1787.',
    "Brahms wrote his Lullaby in 1868 as a gift for a friend's new baby.",
    '"Auld Lang Syne" is Scots for "old long since": days long past. Robert Burns wrote down the words in 1788.',
    'Greensleeves is more than 400 years old. Shakespeare mentions it in The Merry Wives of Windsor.',
    '"Amazing Grace" was written around 1772 by John Newton, a slave-ship captain who later fought against slavery.',
    '"Yankee Doodle" was first sung by British soldiers to mock American colonists, who then sang it proudly.',
    'Stephen Foster wrote "Oh! Susanna" and "Camptown Races". He is often called the father of American music.',
    '"When the Saints Go Marching In" is a New Orleans jazz classic, made famous by Louis Armstrong.',
    '"Sakura" uses a five-note Japanese scale. Cherry blossom season lasts only about two weeks.',
    '"La Cucaracha" means "the cockroach". It is a Spanish folk song that spread through Mexico.',
    '"Alouette" is a French-Canadian song. Each verse names one more of the lark\'s feathers to pluck.',
    'Waltz time (3/4) counts ONE-two-three. "Happy Birthday" and "Amazing Grace" are in 3/4.',
    '6/8 time feels like two big beats, each split into three: the rolling feel of "Row, Row, Row Your Boat".',
    'Tempo is counted in beats per minute (BPM). A resting heart beats about 60 to 80 times a minute.',
    'A pentatonic scale has only five notes. Play just the black keys of a piano and you will hear one.',
    'A dot after a note makes it one and a half times as long.',
    'Some of the oldest instruments ever found are bone flutes more than 35,000 years old.',
    'A symphony orchestra has four families of instruments: strings, woodwinds, brass and percussion.',
  ];

  // Çıkartma grupları (albümdeki sıra) ve şarkı → [simge, grup]. Çok parçalı eserin çıkartması seri kimliğiyle.
  const GROUPS = [
    { id: 'mozart', title: 'Mozart' },
    { id: 'beethoven', title: 'Beethoven' },
    { id: 'baroque', title: 'Baroque masters' },
    { id: 'romantic', title: 'Romantic era' },
    { id: 'americas', title: 'The Americas' },
    { id: 'british', title: 'British Isles' },
    { id: 'france', title: 'France & Canada' },
    { id: 'world', title: 'Around the world' },
    { id: 'xmas', title: 'Christmas' },
  ];
  const STICKERS = {
    nacht: ['🌙', 'mozart'], turca: ['🥁', 'mozart'],
    ode: ['🎉', 'beethoven'], elise: ['🌹', 'beethoven'], fifth: ['⚡', 'beethoven'],
    minuet: ['💃', 'baroque'], spring: ['🌱', 'baroque'], prelude: ['🎹', 'baroque'], canon: ['🎻', 'baroque'],
    lullaby: ['🌛', 'romantic'], danube: ['🌊', 'romantic'], ave: ['🕊', 'romantic'], wedding: ['💍', 'romantic'], morning: ['🌅', 'romantic'], mk: ['👑', 'romantic'], swan: ['🦢', 'romantic'], goinhome: ['🏡', 'romantic'], cancan: ['👠', 'romantic'],
    ent: ['🎩', 'americas'], saints: ['🎺', 'americas'], sus: ['🪕', 'americas'], camptown: ['🏇', 'americas'], yankee: ['🎖️', 'americas'],
    clem: ['⛏️', 'americas'], michael: ['🚣', 'americas'], grace: ['⛪', 'americas'], spider: ['🕷️', 'americas'], ab: ['🐄', 'americas'],
    lamb: ['🐑', 'americas'], birthday: ['🎂', 'americas'], row: ['🛶', 'americas'],
    lb: ['🌉', 'british'], green: ['💚', 'british'], mice: ['🐭', 'british'], oldman: ['👴', 'british'], scarborough: ['🌿', 'british'], sailor: ['⚓', 'british'], auld: ['🤝', 'british'],
    star: ['⭐', 'france'], moon: ['🌕', 'france'], fj: ['🔔', 'france'], alouette: ['🐦', 'france'],
    dd: ['⛵', 'world'], sakura: ['🌸', 'world'], cucaracha: ['🌵', 'world'],
    jb: ['🛷', 'xmas'], silent: ['🕯️', 'xmas'], wish: ['🎄', 'xmas'], deck: ['🎁', 'xmas'], joy: ['🌟', 'xmas'],
  };

  const api = { FACTS, GROUPS, STICKERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SN_MUSIC = api;
})(this);
