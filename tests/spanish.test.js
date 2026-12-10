'use strict';
// Golden list for the Spanish pronunciation engine (assets/spanish.js): syllables, stress, respelling and IPA.
const test = require('node:test');
const assert = require('node:assert');
const S = require('../assets/spanish.js');

// word -> syllables, written with "·". Hard cases: diphthongs and hiatus, triphthongs, qu/gu/gü, ll/ch/rr, y as
// consonant or vowel, h, consonant clusters (incl. tl), x, written accents.
const SYL = `
casa ca·sa | perro pe·rro | carro ca·rro | calle ca·lle | mucho mu·cho | noche no·che | llamar lla·mar | ella e·lla
año a·ño | niño ni·ño | mañana ma·ña·na | señor se·ñor | señora se·ño·ra | ciudad ciu·dad | bien bien | bueno bue·no
nueve nue·ve | tiene tie·ne | puedo pue·do | gracias gra·cias | familia fa·mi·lia | abuela a·bue·la | abuelo a·bue·lo
día dí·a | días dí·as | tía tí·a | país pa·ís | oído o·í·do | leer le·er | creer cre·er | poeta po·e·ta | museo mu·se·o
idea i·de·a | teatro te·a·tro | aeropuerto a·e·ro·puer·to | uruguay u·ru·guay | buey buey | muy muy | hoy hoy | rey rey
estoy es·toy | voy voy | hay hay | y y | ya ya | mayo ma·yo | playa pla·ya | ayuda a·yu·da | yo yo | ayudar a·yu·dar
queso que·so | quiero quie·ro | que que | aquí a·quí | pequeño pe·que·ño | guitarra gui·ta·rra | guerra gue·rra
seguir se·guir | pingüino pin·güi·no | vergüenza ver·güen·za | agua a·gua | lengua len·gua | cuando cuan·do
cuánto cuán·to | dónde dón·de | hablar ha·blar | hablo ha·blo | problema pro·ble·ma | libro li·bro | otro o·tro
nosotros no·so·tros | padre pa·dre | madre ma·dre | madrid ma·drid | flor flor | frío frí·o | clase cla·se | siglo si·glo
grande gran·de | atlas a·tlas | atleta a·tle·ta | inglés in·glés | instrucción ins·truc·ción | construir cons·truir
obstáculo obs·tá·cu·lo | transporte trans·por·te | perspectiva pers·pec·ti·va | examen e·xa·men | taxi ta·xi
méxico mé·xi·co | excelente ex·ce·len·te | extranjero ex·tran·je·ro | explicar ex·pli·car | hospital hos·pi·tal
hora ho·ra | ahora a·ho·ra | hijo hi·jo | hermano her·ma·no | ahí a·hí | alcohol al·co·hol | enfermera en·fer·me·ra
médico mé·di·co | medicina me·di·ci·na | dolor do·lor | cabeza ca·be·za | estómago es·tó·ma·go | pastilla pas·ti·lla
intérprete in·tér·pre·te | paciente pa·cien·te | habitación ha·bi·ta·ción | baño ba·ño | cuarto cuar·to | cuenta cuen·ta
cliente clien·te | pregunta pre·gun·ta | momento mo·men·to | espere es·pe·re | llamada lla·ma·da | teléfono te·lé·fo·no
número nú·me·ro | correo co·rre·o | dirección di·rec·ción | tarjeta tar·je·ta | reembolso re·em·bol·so | pedido pe·di·do
cumpleaños cum·ple·a·ños | navidad na·vi·dad | feliz fe·liz | comida co·mi·da | delicioso de·li·cio·so | sopa so·pa
arroz a·rroz | pollo po·llo | pescado pes·ca·do | restaurante res·tau·ran·te | estación es·ta·ción | tren tren
autobús au·to·bús | izquierda iz·quier·da | derecha de·re·cha | recto rec·to | cerca cer·ca | lejos le·jos
precio pre·cio | caro ca·ro | barato ba·ra·to | efectivo e·fec·ti·vo | dinero di·ne·ro | siempre siem·pre
también tam·bién | después des·pués | gusto gus·to | encantado en·can·ta·do | perdón per·dón | disculpe dis·cul·pe
despacio des·pa·cio | podría po·drí·a | repetir re·pe·tir | entiendo en·tien·do | significa sig·ni·fi·ca
español es·pa·ñol | cantonés can·to·nés | mandarín man·da·rín | chino chi·no | árbol ár·bol | lápiz lá·piz | fácil fá·cil
difícil di·fí·cil | útil ú·til | canción can·ción | corazón co·ra·zón | jamón ja·món | sábado sá·ba·do
miércoles miér·co·les | rápido rá·pi·do | último úl·ti·mo | dígamelo dí·ga·me·lo | reír re·ír | maíz ma·íz | baúl ba·úl
oír o·ír | continúa con·ti·nú·a | actúa ac·tú·a | huevo hue·vo | huele hue·le | ahorro a·ho·rro | prohibido pro·hi·bi·do
búho bú·ho | cuidado cui·da·do | ruido rui·do | viuda viu·da | fui fui | guion guion | jueves jue·ves | viernes vier·nes
martes mar·tes | lunes lu·nes | domingo do·min·go | semana se·ma·na | gente gen·te | general ge·ne·ral
gimnasio gim·na·sio | jirafa ji·ra·fa | zapato za·pa·to | cielo cie·lo | cena ce·na | once on·ce | doce do·ce
quince quin·ce | veinte vein·te | treinta trein·ta | seis seis | siete sie·te | ocho o·cho | diez diez | cien cien
mil mil | usted us·ted | ustedes us·te·des | vosotros vo·so·tros | abrazo a·bra·zo | bebé be·bé | café ca·fé
sofá so·fá | menú me·nú | cambio cam·bio | también tam·bién | mundo mun·do | caldo cal·do | algo al·go | tengo ten·go
juego jue·go | cinco cin·co | honra hon·ra | alrededor al·re·de·dor | enviar en·viar | cerveza cer·ve·za
`.trim().split(/\s*[|\n]\s*/).filter(Boolean).map((pair) => pair.split(' '));

test('golden list has at least 150 words', () => {
  assert.ok(SYL.length >= 150, String(SYL.length));
});

test('syllabify: golden list', () => {
  const bad = [];
  for (const [word, want] of SYL) {
    const got = S.syllabify(word).join('·');
    if (got !== want) bad.push(`${word}: want ${want}, got ${got}`);
  }
  assert.deepStrictEqual(bad, []);
});

test('syllabify keeps the original letters, case and accents', () => {
  assert.deepStrictEqual(S.syllabify('Podría'), ['Po', 'drí', 'a']);
  assert.deepStrictEqual(S.syllabify('México'), ['Mé', 'xi', 'co']);
  assert.deepStrictEqual(S.syllabify('Uruguay'), ['U', 'ru', 'guay']);
});

// word -> stressed syllable (0-based) and why
const STRESS = [
  ['casa', 0, 'vowel-n-s'], ['examen', 1, 'vowel-n-s'], ['lunes', 0, 'vowel-n-s'], ['poeta', 1, 'vowel-n-s'],
  ['reembolso', 2, 'vowel-n-s'], ['aeropuerto', 3, 'vowel-n-s'], ['correo', 1, 'vowel-n-s'], ['gracias', 0, 'vowel-n-s'],
  ['ciudad', 1, 'consonant'], ['feliz', 1, 'consonant'], ['hablar', 1, 'consonant'], ['usted', 1, 'consonant'],
  ['estoy', 1, 'consonant'], ['uruguay', 2, 'consonant'], ['español', 2, 'consonant'],
  ['día', 0, 'hiatus'], ['país', 1, 'hiatus'], ['canción', 1, 'accent'], ['árbol', 0, 'accent'], ['teléfono', 1, 'accent'],
  ['médico', 0, 'accent'], ['dígamelo', 0, 'accent'], ['inglés', 1, 'accent'], ['podría', 1, 'hiatus'], ['continúa', 2, 'hiatus'],
  ['muy', 0, 'single'], ['tren', 0, 'single'], ['más', 0, 'diacritic'], ['qué', 0, 'diacritic'], ['cómo', 0, 'diacritic'], ['Shenzhen', 1, 'loan'], ['y', 0, 'single']
];
test('stress: position and reason', () => {
  for (const [w, i, why] of STRESS) assert.deepStrictEqual(S.stress(w), { index: i, reason: why }, w);
});

test('respell: stressed syllable in capitals, syllables joined by dots', () => {
  assert.strictEqual(S.respell('podría'), 'po·DRÍ·a');
  assert.strictEqual(S.respell('ciudad'), 'ciu·DAD');
  assert.strictEqual(S.respell('casa'), 'CA·sa');
  assert.strictEqual(S.respell('Podría'), 'Po·DRÍ·a');
  assert.strictEqual(S.respell('muy'), 'muy');
  assert.strictEqual(S.respell('más'), 'más');
  assert.strictEqual(S.respellText('¿Podría hablar más despacio?'), '¿Po·DRÍ·a ha·BLAR más des·PA·cio?');
  assert.strictEqual(S.respellText('Sí, gracias.'), 'Sí, GRA·cias.');
});

// IPA (Latin American: seseo and yeísmo), each word on its own (starts after a pause).
const IPA = `
casa ˈka.sa | perro ˈpe.ro | pero ˈpe.ɾo | calle ˈka.ʝe | noche ˈno.tʃe | año ˈa.ɲo | mañana maˈɲa.na
teléfono teˈle.fo.no | ciudad sjuˈðað | bueno ˈbwe.no | bien bjen | gracias ˈɡɾa.sjas | agua ˈa.ɣwa | lengua ˈleŋ.ɡwa
hablar aˈβlaɾ | vaca ˈba.ka | uva ˈu.βa | dedo ˈde.ðo | madre ˈma.ðɾe | nada ˈna.ða | cuando ˈkwan.do | ahora aˈo.ɾa
hijo ˈi.xo | gente ˈxen.te | queso ˈke.so | guitarra ɡiˈta.ra | pingüino piŋˈɡwi.no | taxi ˈtak.si | examen ekˈsa.men
méxico ˈme.xi.ko | yo ʝo | ya ʝa | playa ˈpla.ʝa | muy mwi | hielo ˈʝe.lo | auxilio au̯kˈsi.ljo | wifi ˈwai.fai | Shenzhen ʃenˈdʒen | hoy oi̯ | hay ai̯ | rey rei̯ | estoy esˈtoi̯ | ruido ˈrwi.ðo
señor seˈɲoɾ | cerveza seɾˈβe.sa | zapato saˈpa.to | llamar ʝaˈmaɾ | honra ˈon.ra | alrededor al.re.ðeˈðoɾ | día ˈdi.a
país paˈis | leer leˈeɾ | cumpleaños kum.pleˈa.ɲos | inglés iŋˈɡles | cambio ˈkam.bjo | enviar emˈbjaɾ | también tamˈbjen
mundo ˈmun.do | caldo ˈkal.do | algo ˈal.ɣo | tengo ˈteŋ.ɡo | juego ˈxwe.ɣo | huevo ˈwe.βo | cuidado kwiˈða.ðo
viuda ˈbju.ða | fui fwi | jamón xaˈmon | chino ˈtʃi.no | izquierda isˈkjeɾ.ða | doce ˈdo.se | diez djes | mil mil
usted usˈteð | madrid maˈðɾið | atlas ˈa.tlas | siglo ˈsi.ɣlo | transporte tɾansˈpoɾ.te | uruguay u.ɾuˈɣwai̯ | reír reˈiɾ
continúa kon.tiˈnu.a | cinco ˈsiŋ.ko | dirección di.ɾekˈsjon
`.trim().split(/\s*[|\n]\s*/).filter(Boolean).map((pair) => pair.split(' '));

test('ipa (Latin America): golden list', () => {
  const bad = [];
  for (const [word, want] of IPA) {
    const got = S.ipa(word, 'latam');
    if (got !== want) bad.push(`${word}: want ${want}, got ${got}`);
  }
  assert.deepStrictEqual(bad, []);
});

test('ipa (Spain): c before e/i and z are θ', () => {
  const SPAIN = [['ciudad', 'θjuˈðað'], ['gracias', 'ˈɡɾa.θjas'], ['cerveza', 'θeɾˈβe.θa'], ['zapato', 'θaˈpa.to'], ['izquierda', 'iθˈkjeɾ.ða'], ['doce', 'ˈdo.θe'], ['casa', 'ˈka.sa']];
  for (const [w, want] of SPAIN) assert.strictEqual(S.ipa(w, 'spain'), want, w);
  assert.strictEqual(S.ipa('ciudad'), 'sjuˈðað', 'Latin America is the default');
});

test('ipaText links words: b/d/g soften after a vowel, n assimilates across words, punctuation is a pause', () => {
  assert.strictEqual(S.ipaText('¿Podría hablar más despacio?'), 'poˈðɾi.a aˈβlaɾ mas ðesˈpa.sjo');
  assert.strictEqual(S.ipaText('Un vaso de agua'), 'um ˈba.so ðe ˈa.ɣwa');
  assert.strictEqual(S.ipaText('¿Dónde está el baño?'), 'ˈdon.de esˈta el ˈβa.ɲo');
  assert.strictEqual(S.ipaText('Gracias. Buenos días.'), 'ˈɡɾa.sjas ˈbwe.nos ˈði.as');
});

test('tokens split words from punctuation and carry syllables and stress', () => {
  const t = S.tokens('¿Podría hablar, por favor?');
  assert.deepStrictEqual(t.map((x) => x.t), ['¿', 'Podría', ' ', 'hablar', ', ', 'por', ' ', 'favor', '?']);
  const w = t[1];
  assert.deepStrictEqual(w.syl, ['Po', 'drí', 'a']);
  assert.strictEqual(w.stress, 1);
  assert.strictEqual(w.reason, 'hiatus'); // Po·drí·a: the accent splits í from a
  assert.ok(t[0].p && t[2].p && !t[3].p);
  assert.deepStrictEqual(S.tokens('Mi número es 555-0101.').filter((x) => !x.p).map((x) => x.t), ['Mi', 'número', 'es']);
});

test('words the engine cannot read are reported, not guessed', () => {
  assert.deepStrictEqual(S.unknownLetters('café WiFi ok'), []);
  assert.deepStrictEqual(S.unknownLetters('naïve'), ['ï']);
});

test('wifi is /ˈwi.fi/ in Spain and /ˈwai.fai/ in Latin America; loanwords keep their own syllables', () => {
  assert.strictEqual(S.ipa('wifi', 'spain'), 'ˈwi.fi');
  assert.deepStrictEqual(S.syllabify('dumplings'), ['dum', 'plings']);
  assert.strictEqual(S.tokens('Un boleto a Shenzhen').filter((t) => t.loan).length, 1);
});

test('accents on a final vowel mark stress (está, aquí); only one-syllable and question words are diacritic', () => {
  for (const w of ['está', 'aquí', 'comí', 'pasó', 'llegará']) assert.strictEqual(S.stress(w).reason, 'accent', w);
  for (const w of ['qué', 'cómo', 'más', 'sí', 'cuándo']) assert.strictEqual(S.stress(w).reason, 'diacritic', w);
  assert.strictEqual(S.ipa('excelente'), 'ek.seˈlen.te');
  assert.strictEqual(S.ipa('excelente', 'spain'), 'eks.θeˈlen.te');
});

test('an accent on í or ú beside a vowel splits the pair (hiatus): días, país, búho; aquí and está just mark stress', () => {
  for (const w of ['días', 'país', 'río', 'búho', 'Podría', 'reúne']) assert.strictEqual(S.stress(w).reason, 'hiatus', w);
  for (const w of ['aquí', 'está', 'teléfono']) assert.strictEqual(S.stress(w).reason, 'accent', w);
});
