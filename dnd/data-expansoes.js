/**
 * D&D 5.5 (2024) — Expansões oficiais posteriores ao Livro do Jogador.
 *
 * Carregado logo depois de data.js. Faz três coisas:
 *  1. Define a lista de fontes (livros), na ordem em que o app agrupa os menus:
 *     Livro do Jogador, Livro do Mestre, Manual dos Monstros e, depois, os
 *     lançamentos seguintes em ordem de data. O playtest (UA) fica por último.
 *  2. Marca tudo o que já estava em data.js como Livro do Jogador (2024).
 *  3. Acrescenta as classes, espécies, antecedentes, talentos e magias dos
 *     livros oficiais de 2025 em diante, mais o Psiônico do UA9.
 *
 * Os textos das características são resumos em português, escritos para o app;
 * a regra completa está no livro indicado na fonte ("i") de cada item.
 */
(function (D) {
  "use strict";
  if (!D) return;

  /* ------------------------------------------------------------ FONTES */
  D.sources = [
    { id: "phb24", name: "Livro do Jogador", en: "Player's Handbook", data: "2024" },
    { id: "dmg24", name: "Livro do Mestre", en: "Dungeon Master's Guide", data: "2024" },
    { id: "mm24", name: "Manual dos Monstros", en: "Monster Manual", data: "2025" },
    { id: "efa", name: "Eberron: Forja do Artífice", en: "Eberron: Forge of the Artificer", data: "2025" },
    { id: "hof", name: "Forgotten Realms: Heróis de Faerûn", en: "Forgotten Realms: Heroes of Faerûn", data: "nov/2025" },
    { id: "abh", name: "O Livro das Fomes de Astarion", en: "Astarion's Book of Hungers", data: "nov/2025" },
    { id: "lfl", name: "Lorwyn: Primeira Luz", en: "Lorwyn: First Light", data: "nov/2025" },
    { id: "drop2605", name: "D&D Beyond Drops — maio/2026", en: "D&D Beyond Drops (May 2026)", data: "mai/2026" },
    { id: "rhw", name: "Ravenloft: Os Horrores Interiores", en: "Ravenloft: The Horrors Within", data: "jun/2026" },
    { id: "drop2606", name: "D&D Beyond Drops — junho/2026", en: "D&D Beyond Drops (June 2026)", data: "jun/2026" },
    { id: "drop2608", name: "D&D Beyond Drops — agosto/2026", en: "D&D Beyond Drops (August 2026)", data: "ago/2026" },
    { id: "drop2609", name: "D&D Beyond Drops — setembro/2026", en: "D&D Beyond Drops (September 2026)", data: "set/2026" },
    { id: "au", name: "Arcanos Libertos", en: "Arcana Unleashed", data: "set/2026" },
    { id: "lam", name: "Projeto Lamordia", en: "Project Lamordia", data: "out/2026" },
    { id: "drop2610", name: "D&D Beyond Drops — outubro/2026", en: "D&D Beyond Drops (October 2026)", data: "out/2026" },
    { id: "drop2611", name: "D&D Beyond Drops — novembro/2026", en: "D&D Beyond Drops (November 2026)", data: "nov/2026" },
    { id: "wow", name: "Dungeons & Dragons: World of Warcraft", en: "Dungeons & Dragons: World of Warcraft", data: "nov/2026" },
    { id: "ua9", name: "Arcanos Revelados (UA9): Atualização do Psiônico", en: "Unearthed Arcana — Psion Update", data: "02/10/2025", playtest: true }
  ];

  const marcar = (lista, fonte) => (lista || []).forEach(o => { if (o && !o.source) o.source = fonte; });
  (D.classes || []).forEach(c => { marcar([c], "phb24"); marcar(c.subclasses, "phb24"); });
  (D.species || []).forEach(s => { marcar([s], "phb24"); marcar(s.lineages, "phb24"); });
  (D.backgrounds || []).forEach(b => marcar([b], b.isCustom ? "dmg24" : "phb24"));
  marcar(D.feats, "phb24");
  marcar(D.spells, "phb24");
  marcar(D.invocations, "phb24");

  /* ------------------------------------------------- MAGIAS: NOME → ID */
  const norm = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
  const porNomeIngles = new Map();
  const indexar = sp => {
    const m = String(sp.name).match(/\(([^)]+)\)\s*$/);
    porNomeIngles.set(norm(m ? m[1] : sp.name), sp);
  };
  D.spells.forEach(indexar);
  const magia = en => porNomeIngles.get(norm(en)) || null;
  const ids = lista => lista.map(magia).filter(Boolean).map(sp => sp.id);

  /* ----------------------------------------------------- MAGIAS NOVAS */
  const novasMagias = [
    { id: "quick_clothier", name: "Costureiro Instantâneo (Quick Clothier)", level: 1, school: "Transmutação", time: "Ação", range: "Toque", components: "V, S, M (um conjunto de roupas)", duration: "24 horas", classes: ["artificer", "bard", "wizard"], source: "drop2609",
      desc: "Você muda a aparência de um conjunto de roupas não mágicas que ninguém esteja vestindo: cor, estilo, enfeites e corte, desde que o resultado não valha mais de 15 PO. As roupas voltam ao normal quando a magia termina." },
    { id: "conjure_tools", name: "Invocar Ferramentas (Conjure Tools)", level: 2, school: "Invocação", time: "Ação", range: "9 metros", components: "V, S", duration: "8 horas", classes: ["artificer", "bard", "ranger", "wizard"], source: "drop2609",
      desc: "Você cria um conjunto de Ferramentas de Artesão à sua escolha e tem proficiência com ele enquanto durar. Ao fim da magia as ferramentas somem, mas o que foi feito com elas permanece. A magia acaba antes se você conjurá-la de novo ou se as ferramentas ficarem a mais de 3 metros de você. Usando um Espaço de Magia de Círculo Superior. Com um espaço de 3º círculo, você trabalha como duas pessoas ao fabricar itens não mágicos com essas ferramentas." },
    { id: "dueling_ground", name: "Campo de Duelo (Dueling Ground)", level: 2, school: "Abjuração", time: "10 minutos ou Ritual", range: "Toque", components: "V, S, M (uma bandeira de seda que valha 100+ PO)", duration: "1 hora", classes: ["artificer", "bard", "cleric", "druid", "paladin", "ranger", "sorcerer", "warlock", "wizard"], source: "au",
      desc: "Você marca com runas uma Esfera de 4,5 metros de raio e escolhe duas criaturas voluntárias como duelistas. A magia termina se outra criatura entrar na área. Um duelista que chegue a 0 PV fica Estável e é teleportado para fora; um efeito que o mataria na hora o deixa com 0 PV e Inconsciente. Quando resta um só duelista, runas brilham sobre a cabeça dele. Usando um Espaço de Magia de Círculo Superior. Uma criatura voluntária a mais por círculo acima do 2º." },
    { id: "homunculus_servant", name: "Servo Homúnculo (Homunculus Servant)", level: 2, school: "Invocação", time: "1 hora ou Ritual", range: "3 metros", components: "V, S, M (uma gema que valha 100+ PO)", duration: "Instantânea", classes: ["artificer"], source: "efa",
      desc: "Você cria um homúnculo Constructo Miúdo, que substitui outro que você tenha desta magia. Ele age logo depois de você na Iniciativa, obedece sem gastar sua ação e usa Esquivar se não receber ordens. Pode entregar magias de toque que você conjure a até 36 metros (Canalizar Magia). Homúnculo: CA 13; PV 5 + 5 por círculo da magia; Deslocamento 6 m, Voo 9 m; FOR 4, DES 15, CON 12, INT 10, SAB 10, CAR 7; Visão no Escuro 18 m; telepatia com você a 1,6 km; imune a Veneno, Exaustão e Envenenado; Evasão; soma o círculo da magia aos testes e salvaguardas. Golpe de Energia: ataque corpo a corpo (1,5 m) ou à distância (9 m) com o seu bônus de ataque de magia, 1d6 + círculo da magia de dano de Energia. Usando um Espaço de Magia de Círculo Superior. Use o círculo do espaço no bloco do homúnculo." },
    { id: "tortoise_shell", name: "Casco de Tartaruga (Tortoise Shell)", level: 2, school: "Abjuração", time: "Ação", range: "Toque", components: "V, S", duration: "Concentração, até 1 minuto", classes: ["artificer", "druid", "ranger"], source: "drop2606",
      desc: "A pele de uma criatura voluntária endurece como um casco: ela recebe +3 de bônus na CA enquanto ficar parada. Se ela se mover ou usar ação, Ação Bônus ou Reação, o bônus cai para +1 até o início do próximo turno dela." },
    { id: "uncertain_footing", name: "Passo Incerto (Uncertain Footing)", level: 2, school: "Ilusão", time: "Ação", range: "36 metros", components: "V, S, M (uma lente distorcida)", duration: "Concentração, até 1 minuto", classes: ["artificer", "bard", "warlock", "wizard"], source: "au",
      desc: "Obstáculos ilusórios atrapalham até três criaturas à sua vista no alcance. Cada uma faz uma salvaguarda de Inteligência; se falhar, o Deslocamento dela cai pela metade e ela não pode usar a ação Disparada. A criatura repete a salvaguarda no fim de cada turno dela e se livra do efeito com um sucesso." },
    { id: "catnap", name: "Soneca (Catnap)", level: 3, school: "Encantamento", time: "Ação", range: "9 metros", components: "S, M (uma pitada de areia)", duration: "10 minutos", classes: ["artificer", "bard", "sorcerer", "wizard"], source: "au",
      desc: "Até três criaturas voluntárias à sua vista ficam Inconscientes pela duração. Dano ou uma ação de outra criatura as acorda antes. Quem dormir a duração inteira recebe os benefícios de um Descanso Curto e não pode ser afetado por esta magia de novo até terminar um Descanso Longo. Usando um Espaço de Magia de Círculo Superior. Uma criatura a mais por círculo acima do 3º." },
    { id: "distorted_distance", name: "Distância Distorcida (Distorted Distance)", level: 4, school: "Ilusão", time: "Ação", range: "36 metros", components: "V, S", duration: "Concentração, até 10 minutos", classes: ["artificer", "bard", "warlock", "wizard"], source: "au",
      desc: "Você distorce o espaço numa Esfera de 18 metros de raio. Para cada criatura à sua vista lá dentro, escolha um efeito. Alongamento Vertiginoso: salvaguarda de Inteligência; se falhar, sofre 2d10 de dano Psíquico e a Esfera é Terreno Difícil para ela até o fim do turno. Espaço Encurtado: o Deslocamento dela aumenta em 6 metros até o fim do próximo turno. Quem entrar ou terminar o turno na Esfera também pode receber um dos efeitos, no máximo uma vez por turno." },
    { id: "spirit_lantern", name: "Lanterna Espiritual (Spirit Lantern)", level: 5, school: "Necromancia", time: "Ação", range: "Pessoal", components: "V, S, M (uma lanterna negra)", duration: "10 minutos", classes: ["artificer", "cleric", "warlock", "wizard"], source: "au",
      desc: "Uma lanterna fantasmagórica flutua sobre você e emite Penumbra num raio de 18 metros. Cada inimigo que morre nessa luz deixa um fragmento de alma na lanterna (máximo igual ao seu modificador de conjuração; somem no fim da magia). Como Ação Bônus, gaste um fragmento para: Drenar Vida (uma criatura a até 18 m faz salvaguarda de Constituição: 4d8 + seu modificador de dano Necrótico, metade no sucesso); Reparar Morto-Vivo (um Morto-Vivo a até 18 m recupera 4d8 + seu modificador de PV); ou Proteger Aliado (ataques contra uma criatura a até 18 m têm Desvantagem até o início do seu próximo turno)." },
    { id: "telekinetic_crush", name: "Esmagamento Telecinético (Telekinetic Crush)", level: 3, school: "Transmutação", time: "Ação", range: "36 metros", components: "V", duration: "Instantânea", classes: ["psion", "sorcerer", "warlock"], source: "ua9",
      desc: "Uma força esmagadora preenche um Cubo de 9 metros no alcance. Cada criatura nele faz uma salvaguarda de Força: se falhar, sofre 5d6 de dano de Energia e fica Caída; se passar, sofre só metade do dano. Usando um Espaço de Magia de Círculo Superior. O dano aumenta em 1d6 por círculo acima do 3º." },
    { id: "telekinetic_fling", name: "Arremesso Telecinético (Telekinetic Fling)", level: 0, school: "Evocação", time: "Ação", range: "18 metros", components: "S", duration: "Instantânea", classes: ["psion"], source: "ua9",
      desc: "Você ergue um objeto não mágico de 0,5 a 2,5 kg a até 3 metros de você, que ninguém esteja segurando, e o arremessa numa criatura no alcance com um ataque de magia à distância. Se acertar, causa 1d10 de dano de Energia. O objeto cai no chão sem dano. Aprimoramento de Truque. O dano aumenta em 1d10 nos níveis 5 (2d10), 11 (3d10) e 17 (4d10)." },
    { id: "tashas_mind_whip", name: "Chicote Mental de Tasha (Tasha's Mind Whip)", level: 2, school: "Encantamento", time: "Ação", range: "27 metros", components: "V", duration: "Instantânea", classes: ["psion", "sorcerer", "wizard"], source: "ua9",
      desc: "Você açoita a mente de uma criatura à sua vista. Ela faz uma salvaguarda de Inteligência: se falhar, sofre 3d6 de dano Psíquico, não pode fazer Ataques de Oportunidade até o fim do próximo turno dela e, nesse turno, só pode escolher um entre mover-se, uma ação ou uma Ação Bônus. Se passar, sofre metade do dano. Usando um Espaço de Magia de Círculo Superior. Um alvo a mais por círculo acima do 2º." }
  ];
  novasMagias.forEach(sp => {
    if (D.spells.some(x => x.id === sp.id)) return;
    D.spells.push(sp);
    indexar(sp);
  });

  // Listas de magias das classes novas: acrescenta a classe nas magias que já existem.
  const addClasse = (classe, nomes) => nomes.forEach(en => {
    const sp = magia(en);
    if (sp && !sp.classes.includes(classe)) sp.classes.push(classe);
  });
  addClasse("artificer", ["Acid Splash", "Dancing Lights", "Elementalism", "Fire Bolt", "Guidance", "Light", "Mage Hand", "Message", "Poison Spray", "Prestidigitation", "Ray of Frost", "Resistance", "Shocking Grasp", "Spare the Dying", "Thorn Whip", "Thunderclap", "True Strike",
    "Alarm", "Cure Wounds", "Detect Magic", "Disguise Self", "Expeditious Retreat", "Faerie Fire", "False Life", "Feather Fall", "Grease", "Identify", "Jump", "Longstrider", "Purify Food and Drink", "Quick Clothier", "Sanctuary",
    "Aid", "Alter Self", "Arcane Lock", "Arcane Vigor", "Blur", "Conjure Tools", "Continual Flame", "Darkvision", "Dragon's Breath", "Dueling Ground", "Enhance Ability", "Enlarge/Reduce", "Heat Metal", "Homunculus Servant", "Invisibility", "Lesser Restoration", "Levitate", "Magic Mouth", "Magic Weapon", "Protection from Poison", "Rope Trick", "See Invisibility", "Spider Climb", "Tortoise Shell", "Uncertain Footing", "Web",
    "Blink", "Catnap", "Create Food and Water", "Dispel Magic", "Elemental Weapon", "Fly", "Glyph of Warding", "Haste", "Protection from Energy", "Revivify", "Water Breathing", "Water Walk",
    "Arcane Eye", "Distorted Distance", "Fabricate", "Freedom of Movement", "Leomund's Secret Chest", "Mordenkainen's Faithful Hound", "Mordenkainen's Private Sanctum", "Otiluke's Resilient Sphere", "Stone Shape", "Stoneskin", "Summon Construct",
    "Animate Objects", "Bigby's Hand", "Circle of Power", "Creation", "Greater Restoration", "Spirit Lantern", "Wall of Stone"]);
  // O UA9 não traz a lista de magias do Psiônico no texto disponível; ficam as
  // magias que o próprio UA cita como do Psiônico.
  addClasse("psion", ["Minor Illusion", "Telekinetic Fling", "Charm Person", "Command", "Dissonant Whispers", "Mage Armor", "Tasha's Mind Whip", "Telekinetic Crush"]);

  /* ---------------------------------------------- HELPERS DE CLASSE */
  const porNivel = (pares) => {   // [[1,4],[5,6]] -> {1:4,...,4:4,5:6,...}
    const out = {};
    let atual = 0;
    for (let n = 1; n <= 20; n++) {
      const p = pares.find(x => x[0] === n);
      if (p) atual = p[1];
      out[n] = atual;
    }
    return out;
  };
  const ASI = "Aumento no Valor de Atributo (Ability Score Improvement)";
  const EPICA = "Dádiva Épica (Epic Boon)";
  const SUBF = "Característica de Subclasse (Subclass Feature)";
  const CONJ = "Conjuração (Spellcasting)";
  const textos = D.featureTexts = D.featureTexts || {};
  const resumos = D.featureSummaries = D.featureSummaries || {};
  const copiarTexto = (classe, nome) => {
    if (textos[`wizard|${nome}`]) textos[`${classe}|${nome}`] = textos[`wizard|${nome}`];
  };
  const caracteristica = (classe, nome, resumo, texto) => {
    if (!resumos[nome]) resumos[nome] = resumo;
    textos[`${classe}|${nome}`] = texto;
  };

  /* ------------------------------------------------------- ARTÍFICE */
  const artifice = {
    id: "artificer",
    name: "Artífice (Artificer)",
    source: "efa",
    hitDie: 8,
    primaryAbility: ["int"],
    savingThrows: ["con", "int"],
    armorProficiencies: ["Armadura Leve", "Armadura Média", "Escudos"],
    weaponProficiencies: ["Armas Simples"],
    toolProficiencies: ["Ferramentas de Ladrão", "Ferramentas de Funileiro", "Um tipo de Ferramentas de Artesão à escolha"],
    skillChoices: { count: 2, list: ["arcana", "history", "investigation", "medicine", "nature", "perception", "sleight_of_hand"] },
    spellcasting: {
      type: "half",
      ability: "int",
      cantripsKnown: porNivel([[1, 2], [10, 3], [14, 4]]),
      preparedSpells: { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 6, 7: 7, 8: 7, 9: 9, 10: 9, 11: 10, 12: 10, 13: 11, 14: 11, 15: 12, 16: 12, 17: 14, 18: 14, 19: 15, 20: 15 }
    },
    subclassLevel: 3,
    asiLevels: [4, 8, 12, 16, 19],
    grantedSpells: { 1: [{ id: "mending", feature: "Magia de Funileiro" }] },
    limitedUses: [
      { id: "artificer_tinkers_magic", name: "Magia de Funileiro (Tinker's Magic)", recovery: "longo", perAbilityMod: "int", min: 1 },
      { id: "artificer_flash_of_genius", name: "Lampejo de Genialidade (Flash of Genius)", recovery: "longo", perAbilityMod: "int", min: 1, level: 7 },
      { id: "artificer_drain", name: "Funileiro de Itens Mágicos — Drenar", recovery: "longo", byLevel: porNivel([[6, 1]]) },
      { id: "artificer_transmute", name: "Funileiro de Itens Mágicos — Transmutar", recovery: "longo", byLevel: porNivel([[6, 1]]) }
    ],
    featuresByLevel: {
      1: [CONJ, "Magia de Funileiro (Tinker's Magic)"],
      2: ["Replicar Item Mágico (Replicate Magic Item)"],
      3: ["Subclasse de Artífice (Artificer Subclass)"],
      4: [ASI],
      5: [SUBF],
      6: ["Funileiro de Itens Mágicos (Magic Item Tinker)"],
      7: ["Lampejo de Genialidade (Flash of Genius)"],
      8: [ASI],
      9: [SUBF],
      10: ["Adepto em Itens Mágicos (Magic Item Adept)"],
      11: ["Item Armazenador de Magia (Spell-Storing Item)"],
      12: [ASI],
      14: ["Artifício Avançado (Advanced Artifice)"],
      15: [SUBF],
      16: [ASI],
      18: ["Mestre de Itens Mágicos (Magic Item Master)"],
      19: [EPICA],
      20: ["Alma do Artifício (Soul of Artifice)"]
    },
    subclasses: []
  };

  caracteristica("artificer", CONJ, resumos[CONJ],
    "Você conjura magias de Artífice usando Inteligência. Conhece 2 truques (Bolha Ácida e Prestidigitação Arcana são sugeridos), mais um no nível 10 e outro no 14, e pode trocar um truque ao terminar um Descanso Longo. Prepara magias de 1º círculo ou maior pela coluna Magias Preparadas e pode mudar a lista num Descanso Longo. Os espaços voltam no Descanso Longo. Foco de conjuração: Ferramentas de Ladrão, Ferramentas de Funileiro ou outras Ferramentas de Artesão com que tenha proficiência — você precisa segurar uma delas para conjurar magias com componente Material. Multiclasse: some metade dos níveis de Artífice, arredondando para cima.");
  caracteristica("artificer", "Magia de Funileiro (Tinker's Magic)",
    "Conhece Reparar; com Ferramentas de Funileiro, cria objetos simples (INT vezes por Descanso Longo).",
    "Você conhece o truque Reparar. Como uma ação de Magia, segurando Ferramentas de Funileiro, você cria um objeto comum e pequeno de uma lista (como Lamparina, Corda ou Tocha) num espaço livre a até 1,5 metro. O objeto dura até o fim do seu próximo Descanso Longo. Usos: seu modificador de Inteligência (mínimo 1), recuperados num Descanso Longo.");
  caracteristica("artificer", "Replicar Item Mágico (Replicate Magic Item)",
    "Aprende planos de itens mágicos e fabrica itens temporários ao fim do Descanso Longo.",
    "Você aprende planos de itens mágicos (coluna Planos Conhecidos) escolhidos da lista de planos, respeitando o nível mínimo de cada um; ao subir de nível, pode trocar um plano. Ao terminar um Descanso Longo, segurando Ferramentas de Funileiro, você fabrica itens desses planos até o limite da coluna Itens Mágicos (a partir do 6º nível; antes disso, 1 ou 2 conforme o livro). Se você criar um item além do limite, o mais antigo some. Os itens somem 1d4 dias depois da sua morte. Uma varinha ou arma feita assim pode servir como seu foco de conjuração.");
  caracteristica("artificer", "Subclasse de Artífice (Artificer Subclass)",
    "Escolha a especialização do Artífice.",
    "Escolha uma subclasse de Artífice: Alquimista, Armeiro, Artilheiro, Ferreiro de Batalha, Cartógrafo ou Reanimador. Você recebe as características dela nos níveis 3, 5, 9 e 15.");
  caracteristica("artificer", "Funileiro de Itens Mágicos (Magic Item Tinker)",
    "Carregar, Drenar ou Transmutar itens de Replicar Item Mágico.",
    "Com um item criado por Replicar Item Mágico, como Ação Bônus ou ação de Magia: Carregar — gaste um espaço de magia para recarregar o item. Drenar — o item desaparece e você recupera um espaço de magia (1º círculo para item Comum, 2º para Incomum ou Raro); uma vez por Descanso Longo. Transmutar — troque o item por outro de um plano que você conhece; uma vez por Descanso Longo.");
  caracteristica("artificer", "Lampejo de Genialidade (Flash of Genius)",
    "Reação: soma INT a um teste ou salvaguarda que falhou, seu ou de alguém a 9 m.",
    "Quando você ou uma criatura à sua vista a até 9 metros falha num teste de atributo ou numa salvaguarda, você pode usar a Reação para somar seu modificador de Inteligência (mínimo +1) ao resultado, podendo transformá-lo em sucesso. Usos: modificador de Inteligência (mínimo 1), recuperados num Descanso Longo.");
  caracteristica("artificer", "Adepto em Itens Mágicos (Magic Item Adept)",
    "Pode se sintonizar com até 4 itens mágicos.",
    "Você pode estar sintonizado com até quatro itens mágicos ao mesmo tempo.");
  caracteristica("artificer", "Item Armazenador de Magia (Spell-Storing Item)",
    "Guarda uma magia de 1º a 3º círculo num objeto para qualquer um usar.",
    "Ao terminar um Descanso Longo, você toca uma arma Simples ou Marcial ou um item que sirva de foco e guarda nele uma magia de Artífice de 1º a 3º círculo, com tempo de conjuração de uma ação e sem componente Material consumido. Quem segurar o objeto pode, com uma ação de Magia, produzir o efeito da magia usando os seus modificadores de conjuração. Usos: o dobro do seu modificador de Inteligência (mínimo 2); a magia some quando os usos acabam ou quando você guarda outra.");
  caracteristica("artificer", "Artifício Avançado (Advanced Artifice)",
    "Sintonização com 5 itens; recupera um Lampejo de Genialidade no Descanso Curto.",
    "Você pode estar sintonizado com até cinco itens mágicos. Além disso, ao terminar um Descanso Curto, recupera um uso gasto de Lampejo de Genialidade.");
  caracteristica("artificer", "Mestre de Itens Mágicos (Magic Item Master)",
    "Pode se sintonizar com até 6 itens mágicos.",
    "Você pode estar sintonizado com até seis itens mágicos ao mesmo tempo.");
  caracteristica("artificer", "Alma do Artifício (Soul of Artifice)",
    "Desfaz itens para não morrer; recupera Lampejos no Descanso Curto.",
    "Enganar a Morte: quando cairia a 0 PV, você pode desintegrar itens Incomuns ou Raros criados por Replicar Item Mágico; seus PV passam a 20 para cada item desintegrado. Orientação Mágica: ao terminar um Descanso Curto, se estiver sintonizado com pelo menos um item mágico, você recupera todos os usos de Lampejo de Genialidade.");
  [ASI, EPICA, SUBF].forEach(n => copiarTexto("artificer", n));

  const ferramentasDoOficio = (ferramenta, tipo) => ({
    level: 3, name: "Ferramentas do Ofício (Tools of the Trade)",
    resumo: `Proficiência com ${ferramenta}; fabricar ${tipo} custa metade do tempo e do dinheiro.`,
    desc: `Você ganha proficiência com ${ferramenta} (se já tiver, escolha outro tipo de Ferramentas de Artesão). Fabricar ${tipo} leva metade do tempo e custa metade do dinheiro.`
  });

  artifice.subclasses = [
    {
      id: "alchemist", name: "Alquimista (Alchemist)", source: "efa",
      desc: "Especialista em misturar reagentes para produzir elixires de efeitos mágicos, curar e corroer.",
      bonusSpells: { 3: ids(["Healing Word", "Ray of Sickness"]), 5: ids(["Flaming Sphere", "Melf's Acid Arrow"]), 9: ids(["Gaseous Form", "Mass Healing Word"]), 13: ids(["Death Ward", "Vitriolic Sphere"]), 17: ids(["Cloudkill", "Raise Dead"]) },
      limitedUses: [{ id: "alchemist_restorative", name: "Reagentes Restauradores — Restauração Menor", recovery: "longo", perAbilityMod: "int", min: 1, level: 9 }],
      features: [
        ferramentasDoOficio("Suprimentos de Alquimista e Kit de Herbalismo", "poções"),
        { level: 3, name: "Magias de Alquimista", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Alquimista, que não contam no seu limite de magias preparadas." },
        { level: 3, name: "Elixir Experimental (Experimental Elixir)", resumo: "Dois elixires aleatórios por Descanso Longo (mais nos níveis 5, 9 e 15).", desc: "Ao terminar um Descanso Longo, segurando Suprimentos de Alquimista, você produz dois elixires com efeitos sorteados num d6 (cura, rapidez, resiliência, ousadia, voo ou transformação). Você pode criar mais gastando espaços de magia. O número por Descanso Longo sobe para 3 no nível 5, 4 no 9 e 5 no 15." },
        { level: 5, name: "Sábio Alquímico (Alchemical Savant)", resumo: "Soma INT a uma jogada de cura ou de dano Ácido, Ígneo ou Venenoso.", desc: "Ao conjurar uma magia usando Suprimentos de Alquimista como foco, você soma seu modificador de Inteligência (mínimo +1) a uma jogada de cura ou de dano Ácido, Ígneo ou Venenoso dessa magia." },
        { level: 9, name: "Reagentes Restauradores (Restorative Reagents)", resumo: "Restauração Menor grátis (INT vezes por Descanso Longo).", desc: "Você pode conjurar Restauração Menor sem gastar espaço de magia, usando Suprimentos de Alquimista como foco, um número de vezes igual ao seu modificador de Inteligência (mínimo 1), recuperados num Descanso Longo." },
        { level: 15, name: "Maestria Química (Chemical Mastery)", resumo: "Resistência a Ácido e Veneno, imune a Envenenado, +2d8 de Energia e Caldeirão de Tasha grátis.", desc: "Você tem Resistência a dano Ácido e Venenoso e imunidade à condição Envenenado. Uma vez por turno, quando uma magia de Artífice sua causa dano Ácido, Ígneo ou Venenoso, você soma 2d8 de dano de Energia. Você pode conjurar Caldeirão Borbulhante de Tasha sem espaço de magia uma vez por Descanso Longo." }
      ]
    },
    {
      id: "armorer", name: "Armeiro (Armorer)", source: "efa",
      desc: "Transforma a própria armadura numa segunda pele mágica, com armas embutidas e um modelo de combate.",
      bonusSpells: { 3: ids(["Magic Missile", "Thunderwave"]), 5: ids(["Mirror Image", "Shatter"]), 9: ids(["Hypnotic Pattern", "Lightning Bolt"]), 13: ids(["Fire Shield", "Greater Invisibility"]), 17: ids(["Passwall", "Wall of Force"]) },
      limitedUses: [{ id: "armorer_model_uses", name: "Modelo de Armadura (Gigante, Puxão ou Voo)", recovery: "longo", perAbilityMod: "int", min: 1, level: 3 }],
      features: [
        { level: 3, name: "Ferramentas do Ofício (Tools of the Trade)", resumo: "Treinamento com Armadura Pesada e Ferramentas de Ferreiro; fabricar armaduras custa metade.", desc: "Você ganha treinamento com Armadura Pesada e proficiência com Ferramentas de Ferreiro. Fabricar armaduras leva metade do tempo e custa metade do dinheiro." },
        { level: 3, name: "Magias de Armeiro", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Armeiro." },
        { level: 3, name: "Armadura Arcana (Arcane Armor)", resumo: "Transforma a armadura vestida em foco, sem exigência de Força.", desc: "Com uma ação de Magia e Ferramentas de Ferreiro, você transforma a armadura que veste em Armadura Arcana: ela ignora a exigência de Força, pode ser vestida ou retirada como uma ação, não pode ser tirada contra a sua vontade e serve como foco de conjuração." },
        { level: 3, name: "Modelo de Armadura (Armor Model)", resumo: "Couraçado, Guardião ou Infiltrador, cada um com arma especial que usa INT.", desc: "Escolha um modelo (pode trocar num Descanso Curto ou Longo). A arma especial do modelo pode usar Inteligência no ataque e no dano. Couraçado: Demolidor de Energia (1d10 de Energia, Alcance, empurra ou puxa 3 m) e Estatura Gigante (Ação Bônus, 1 minuto; INT vezes por Descanso Longo). Guardião: Pulso Trovejante (1d8 Trovejante; o alvo tem Desvantagem em ataques contra outros) e Campo Defensivo (Ação Bônus enquanto Sangrando: PV temporários iguais ao nível de Artífice). Infiltrador: Lançador de Relâmpagos (1d6 Elétrico, 27/90 m, +1d6 uma vez por turno), Passos Potentes (+1,5 m de Deslocamento) e Campo Amortecedor (Vantagem em Furtividade)." },
        { level: 5, name: "Ataque Extra (Extra Attack)", resumo: "Dois ataques por ação Atacar.", desc: "Você pode atacar duas vezes, em vez de uma, sempre que executar a ação Atacar no seu turno." },
        { level: 9, name: "Armeiro Aprimorado (Improved Armorer)", resumo: "Um plano de armadura extra e +1 na arma do modelo.", desc: "Você aprende um plano adicional de armadura em Replicar Item Mágico, e a arma especial do seu modelo recebe +1 nas jogadas de ataque e de dano." },
        { level: 15, name: "Armadura Aperfeiçoada (Perfected Armor)", resumo: "Melhorias do modelo: dano maior, puxão ou voo.", desc: "Couraçado: o Demolidor causa 2d6 e, em Estatura Gigante, você fica Grande ou Enorme com +3 m de alcance. Guardião: o Pulso causa 1d10 e, como Reação, você puxa uma criatura até 7,5 m (salvaguarda de Força). Infiltrador: o Lançador causa 2d6 e o alvo brilha, e como Ação Bônus você ganha Deslocamento de Voo igual ao dobro do seu Deslocamento. O puxão e o voo têm usos iguais ao modificador de Inteligência (mínimo 1) por Descanso Longo." }
      ]
    },
    {
      id: "artillerist", name: "Artilheiro (Artillerist)", source: "efa",
      desc: "Mestre da artilharia mágica: cria canhões arcanos e transforma varinhas em armas de fogo místicas.",
      bonusSpells: { 3: ids(["Shield", "Thunderwave"]), 5: ids(["Scorching Ray", "Shatter"]), 9: ids(["Fireball", "Wind Wall"]), 13: ids(["Ice Storm", "Wall of Fire"]), 17: ids(["Cone of Cold", "Wall of Force"]) },
      limitedUses: [{ id: "artillerist_cannon", name: "Canhão Místico (grátis)", recovery: "longo", byLevel: porNivel([[3, 1]]) }],
      features: [
        ferramentasDoOficio("Ferramentas de Entalhador e armas Marciais à distância", "varinhas"),
        { level: 3, name: "Magias de Artilheiro", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Artilheiro." },
        { level: 3, name: "Canhão Místico (Eldritch Cannon)", resumo: "Cria um canhão (CA 18, PV 5×nível) com Lança-Chamas, Balista de Energia ou Protetor.", desc: "Com uma ação de Magia e Ferramentas de Ferreiro ou de Entalhador, você cria um canhão Pequeno ou Miúdo num espaço a até 1,5 m (CA 18, PV iguais a 5 × seu nível de Artífice). Uma vez por Descanso Longo de graça, ou gastando um espaço de magia. Como Ação Bônus, você o move até 4,5 m e ativa: Lança-Chamas (Cone de 4,5 m, salvaguarda de Destreza, 2d8 Ígneo), Balista de Energia (ataque de magia a 36 m, 2d8 de Energia e empurra 1,5 m) ou Protetor (PV temporários de 1d8 + INT para você e aliados a 3 m). Dura 1 hora ou até chegar a 0 PV; só um canhão por vez." },
        { level: 5, name: "Arma de Fogo Arcana (Arcane Firearm)", resumo: "Varinha, cajado, bastão ou arma à distância que soma 1d8 a uma magia.", desc: "Num Descanso Longo, você grava sigilos num Bastão, Cajado, Varinha ou arma Marcial à distância. Ao conjurar uma magia de Artífice por ele, soma 1d8 a uma jogada de dano da magia." },
        { level: 9, name: "Canhão Explosivo (Explosive Cannon)", resumo: "+1d8 no canhão e detonação de 3d10 de Energia.", desc: "O dano e os PV temporários do canhão aumentam em 1d8. Como Reação quando o canhão sofre dano, ou como ação, você o detona a até 18 m: criaturas a 6 m dele fazem salvaguarda de Destreza, sofrendo 3d10 de dano de Energia (metade no sucesso)." },
        { level: 15, name: "Posição Fortificada (Fortified Position)", resumo: "Dois canhões ao mesmo tempo e meia cobertura perto deles.", desc: "Você pode manter dois canhões e ativar os dois com a mesma Ação Bônus. Você e seus aliados têm Meia Cobertura enquanto estiverem a até 3 m de um canhão seu." }
      ]
    },
    {
      id: "battle_smith", name: "Ferreiro de Batalha (Battle Smith)", source: "efa",
      desc: "Soldado inventor que luta ao lado de um defensor de aço construído por ele mesmo.",
      bonusSpells: { 3: ids(["Heroism", "Shield"]), 5: ids(["Shining Smite", "Warding Bond"]), 9: ids(["Aura of Vitality", "Conjure Barrage"]), 13: ids(["Aura of Purity", "Fire Shield"]), 17: ids(["Banishing Smite", "Mass Cure Wounds"]) },
      limitedUses: [{ id: "battle_smith_jolt", name: "Descarga Arcana (Arcane Jolt)", recovery: "longo", perAbilityMod: "int", min: 1, level: 9 }],
      features: [
        ferramentasDoOficio("Ferramentas de Ferreiro", "armas"),
        { level: 3, name: "Magias de Ferreiro de Batalha", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Ferreiro de Batalha." },
        { level: 3, name: "Pronto para a Batalha (Battle Ready)", resumo: "Armas Marciais e INT no ataque e no dano com armas mágicas.", desc: "Você ganha proficiência com armas Marciais, pode usar Inteligência nas jogadas de ataque e de dano com armas mágicas e pode usar uma arma como foco de conjuração." },
        { level: 3, name: "Defensor de Aço (Steel Defender)", resumo: "Constructo companheiro que ataca, conserta e desvia ataques.", desc: "Você constrói um Defensor de Aço (CA 12 + INT; PV 5 + 5 × nível de Artífice; Deslocamento 12 m; FOR 14, DES 12, CON 14, INT 4, SAB 10, CAR 6). Ele age logo depois de você. Rasgo Energizado: 1d8 + 2 + INT de dano de Energia. Reparar: 3 vezes por dia, cura 2d8 + INT. Desviar Ataque: Reação para impor Desvantagem a um ataque contra outra criatura a 1,5 m. Se for destruído, você pode revivê-lo em até 1 hora gastando um espaço de magia; num Descanso Longo, pode construir um novo." },
        { level: 5, name: "Ataque Extra (Extra Attack)", resumo: "Dois ataques; pode trocar um pelo ataque do Defensor.", desc: "Você ataca duas vezes ao executar a ação Atacar. Pode trocar um desses ataques por uma ordem para o Defensor de Aço usar o Rasgo Energizado." },
        { level: 9, name: "Descarga Arcana (Arcane Jolt)", resumo: "+2d6 de Energia num acerto, ou cura 2d6 (INT vezes por Descanso Longo).", desc: "Quando você ou o Defensor acerta um ataque, você pode causar 2d6 de dano de Energia extra ou curar 2d6 PV de uma criatura a até 9 m do alvo. Uma vez por turno; usos iguais ao modificador de Inteligência (mínimo 1) por Descanso Longo." },
        { level: 15, name: "Defensor Aprimorado (Improved Defender)", resumo: "Descarga de 4d6 e Desviar Ataque causa dano.", desc: "A Descarga Arcana passa a 4d6. O Desviar Ataque do Defensor causa 1d4 + INT de dano de Energia ao atacante." }
      ]
    },
    {
      id: "cartographer", name: "Cartógrafo (Cartographer)", source: "efa",
      desc: "Explorador que mapeia o mundo com magia, guia aliados e salta entre os pontos do mapa.",
      bonusSpells: { 3: ids(["Faerie Fire", "Guiding Bolt", "Healing Word"]), 5: ids(["Locate Object", "Mind Spike"]), 9: ids(["Call Lightning", "Clairvoyance"]), 13: ids(["Banishment", "Locate Creature"]), 17: ids(["Scrying", "Teleportation Circle"]) },
      limitedUses: [
        { id: "cartographer_faerie_fire", name: "Magia de Mapeamento — Fogo das Fadas grátis", recovery: "longo", perAbilityMod: "int", min: 1, level: 3 },
        { id: "cartographer_find_path", name: "Caminho Infalível — Encontrar o Caminho", recovery: "longo", byLevel: porNivel([[15, 1]]) }
      ],
      features: [
        ferramentasDoOficio("Suprimentos de Calígrafo e Ferramentas de Cartógrafo", "pergaminhos"),
        { level: 3, name: "Magias de Cartógrafo", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Cartógrafo." },
        { level: 3, name: "Atlas do Aventureiro (Adventurer's Atlas)", resumo: "Mapas mágicos: +1d4 de Iniciativa e localização dos portadores.", desc: "Ao terminar um Descanso Longo com Ferramentas de Cartógrafo, você cria mapas para até 1 + INT criaturas (mínimo 2), incluindo você. Quem tem um mapa soma 1d4 à Iniciativa e sabe onde estão os outros portadores no mesmo plano." },
        { level: 3, name: "Magia de Mapeamento (Mapping Magic)", resumo: "Fogo das Fadas grátis e Salto de Portal.", desc: "Você pode conjurar Fogo das Fadas sem espaço de magia um número de vezes igual ao modificador de Inteligência (mínimo 1) por Descanso Longo. Salto de Portal: gastando metade do Deslocamento, você se teleporta até 3 m, ou para um espaço a 1,5 m de um portador de mapa a até 9 m." },
        { level: 5, name: "Precisão Guiada (Guided Precision)", resumo: "Soma INT ao dano de magias ou de ataques contra alvos do Fogo das Fadas.", desc: "Uma vez por turno, soma o modificador de Inteligência a uma jogada de dano de uma magia de Cartógrafo ou de um ataque contra uma criatura afetada pelo seu Fogo das Fadas. O dano que você causa não quebra a sua Concentração no Fogo das Fadas." },
        { level: 9, name: "Movimento Engenhoso (Ingenious Movement)", resumo: "Lampejo de Genialidade também teleporta até 9 m.", desc: "Quando usa Lampejo de Genialidade, você pode teleportar você ou uma criatura voluntária até 9 m como parte da mesma Reação." },
        { level: 15, name: "Atlas Superior (Superior Atlas)", resumo: "Refúgio Seguro para portadores e Encontrar o Caminho grátis.", desc: "Refúgio Seguro: um portador que caia a 0 PV pode destruir o mapa para ficar com PV iguais ao dobro do seu nível de Artífice e se teleportar para perto de você. Caminho Infalível: você conjura Encontrar o Caminho sem espaço nem componentes uma vez por Descanso Longo." }
      ]
    },
    {
      id: "reanimator", name: "Reanimador (Reanimator)", source: "rhw",
      desc: "Inventor sombrio que devolve a vida à carne morta com eletricidade e alquimia.",
      bonusSpells: { 3: ids(["False Life", "Spare the Dying", "Witch Bolt"]), 5: ids(["Blindness/Deafness", "Enhance Ability"]), 9: ids(["Animate Dead", "Lightning Bolt"]), 13: ids(["Blight", "Death Ward"]), 17: ids(["Antilife Shell", "Raise Dead"]) },
      limitedUses: [
        { id: "reanimator_jolt", name: "Choque de Vida (Jolt to Life)", recovery: "longo", perAbilityMod: "int", min: 1, level: 3 },
        { id: "reanimator_raise", name: "Reanimação Refinada — Reviver os Mortos", recovery: "longo", byLevel: porNivel([[15, 1]]) }
      ],
      features: [
        { level: 3, name: "Magias de Reanimador", resumo: "Magias sempre preparadas nos níveis 3, 5, 9, 13 e 17.", desc: "Você sempre tem preparadas as magias da tabela do Reanimador." },
        { level: 3, name: "Kit do Reanimador (Reanimator's Skill Set)", resumo: "Suprimentos de Alquimista e Choque de Vida com Acudir os Moribundos.", desc: "Você ganha proficiência com Suprimentos de Alquimista (ou outro tipo de Ferramentas de Artesão). Choque de Vida: ao conjurar Acudir os Moribundos, o alvo recupera PV iguais ao seu nível de Artífice e criaturas próximas fazem salvaguarda de Destreza ou sofrem 2d4 de dano Elétrico (3d4 no nível 11, 4d4 no 17). Usos: modificador de Inteligência por Descanso Longo." },
        { level: 3, name: "Companheiro Reanimado (Reanimated Companion)", resumo: "Cria um companheiro de carne reanimada.", desc: "Com uma ação de Magia e Ferramentas de Funileiro, você cria um companheiro (CA 10 + INT; PV 5 + 5 × nível de Artífice; Deslocamento 9 m; FOR 11, DES 10, CON 16, INT 4, SAB 10, CAR 6; Resistência a Necrótico e Venenoso; imune a Elétrico; Percepção às Cegas 18 m). Golpe Pavoroso: 1d4 + INT de dano Necrótico. Explosão Mortal ao ser destruído: 2d4 Necrótico. Dura até um Descanso Longo; uma vez por Descanso Longo de graça ou gastando um espaço de magia." },
        { level: 5, name: "Modificações Estranhas (Strange Modifications)", resumo: "Conduto Arcano ou Ferocidade para o companheiro.", desc: "Escolha uma modificação: Conduto Arcano (uma vez por turno, soma INT a uma jogada de dano de magia de Evocação ou Necromancia a até 36 m do companheiro) ou Ferocidade (o Golpe Pavoroso passa a 1d6)." },
        { level: 9, name: "Reanimação Aprimorada (Improved Reanimation)", resumo: "Explosão Mortal de 4d4 e duas modificações.", desc: "A Explosão Mortal causa 4d4 de dano Necrótico e ignora Resistência. O companheiro recebe duas Modificações Estranhas, com as novas opções Inchado, Esquálido e Úmido." },
        { level: 15, name: "Reanimação Refinada (Refined Reanimation)", resumo: "Reviver os Mortos grátis, Transferência de Vida e três modificações.", desc: "Você conjura Reviver os Mortos sem espaço de magia uma vez por Descanso Longo, usando Ferramentas de Funileiro como foco. Transferência de Vida: como Reação, você recupera PV iguais aos PV atuais do companheiro, e ele morre. O companheiro passa a ter três Modificações Estranhas." }
      ]
    }
  ];

  /* ------------------------------------------------------ PSIÔNICO */
  const psionico = {
    id: "psion",
    name: "Psiônico (Psion)",
    source: "ua9",
    hitDie: 6,
    primaryAbility: ["int"],
    savingThrows: ["int", "wis"],
    armorProficiencies: [],
    weaponProficiencies: ["Armas Simples"],
    toolProficiencies: [],
    skillChoices: { count: 2, list: ["arcana", "insight", "intimidation", "investigation", "medicine", "perception", "persuasion"] },
    spellcasting: {
      type: "full",
      ability: "int",
      cantripsKnown: porNivel([[1, 2], [4, 3], [10, 4]]),
      preparedSpells: { 1: 4, 2: 5, 3: 6, 4: 7, 5: 9, 6: 10, 7: 11, 8: 12, 9: 14, 10: 15, 11: 16, 12: 16, 13: 17, 14: 17, 15: 18, 16: 18, 17: 19, 18: 20, 19: 21, 20: 22 }
    },
    subclassLevel: 3,
    asiLevels: [4, 8, 12, 16, 19],
    grantedSpells: { 1: [{ id: "mage_hand", feature: "Telecinese Sutil" }] },
    limitedUses: [
      { id: "psion_energy_dice", name: "Dados de Energia Psiônica (d6 → d8 no 5º, d10 no 11º, d12 no 17º; 1 volta no Descanso Curto)", recovery: "longo", byLevel: porNivel([[1, 4], [5, 6], [9, 8], [13, 10], [17, 12]]) },
      { id: "psion_restoration", name: "Restauração Psiônica (Psionic Restoration)", recovery: "longo", byLevel: porNivel([[5, 1]]) }
    ],
    featuresByLevel: {
      1: ["Poder Psiônico (Psionic Power)", CONJ, "Telecinese Sutil (Subtle Telekinesis)"],
      2: ["Disciplina Psiônica (Psionic Discipline)"],
      3: ["Subclasse de Psiônico (Psion Subclass)"],
      4: [ASI],
      5: ["Restauração Psiônica (Psionic Restoration)"],
      6: [SUBF],
      7: ["Surto Psiônico (Psionic Surge)"],
      8: [ASI],
      10: [SUBF],
      12: [ASI],
      14: [SUBF],
      16: [ASI],
      18: ["Reservas Psiônicas (Psionic Reserves)"],
      19: [EPICA],
      20: ["Força Vital Inflamada (Enkindled Lifeforce)"]
    },
    subclasses: []
  };
  textos[`psion|${CONJ}`] =
    "Você conjura magias de Psiônico usando Inteligência. Conhece 2 truques (Ilusão Menor e Arremesso Telecinético são sugeridos), 3 no nível 4 e 4 no nível 10. Prepara magias pela coluna Magias Preparadas (Enfeitiçar Pessoa, Comando, Sussurros Dissonantes e Armadura Arcana são sugeridas no 1º nível) e recupera os espaços num Descanso Longo. Conjuração Psiônica: suas magias de Psiônico não precisam de componentes Verbais nem Materiais, a não ser Materiais consumidos ou com custo. Atenção: o UA9 traz uma lista própria de magias de Psiônico que não está no texto disponível; o app marca como de Psiônico só as magias que o UA cita — as outras podem ser adicionadas à mão na ficha.";
  caracteristica("psion", "Poder Psiônico (Psionic Power)",
    "Dados de Energia Psiônica que alimentam Propulsão Telecinética, Conexão Telepática e disciplinas.",
    "Você tem Dados de Energia Psiônica (4d6 no nível 1; 6d8 no 5; 8d8 no 9; 8d10 no 11; 10d10 no 13; 12d12 no 17). Recupera um dado gasto num Descanso Curto e todos num Descanso Longo. A CD das salvaguardas dos seus poderes é a CD das suas magias. Propulsão Telecinética: como Ação Bônus, uma criatura Grande ou menor à sua vista a até 9 m faz salvaguarda de Força; se falhar, você a move 1,5 m para perto ou para longe. Em vez disso, você pode rolar um dado e movê-la 1,5 m × o resultado; o dado só é gasto se ela falhar. Conexão Telepática: você tem telepatia a 9 m; como Ação Bônus, role um dado e some 3 m × o resultado ao alcance por 1 hora (o primeiro uso após cada Descanso Longo não gasta dado).");
  caracteristica("psion", "Telecinese Sutil (Subtle Telekinesis)",
    "Conhece Mãos Mágicas, sem componente Somático e podendo ficar invisível.",
    "Você conhece o truque Mãos Mágicas. Ao conjurá-lo, não precisa de componentes Somáticos e pode deixar a mão Invisível.");
  caracteristica("psion", "Disciplina Psiônica (Psionic Discipline)",
    "Duas disciplinas no nível 2; mais uma nos níveis 5, 10, 13 e 17.",
    "Você aprende duas Disciplinas Psiônicas à sua escolha e mais uma nos níveis 5, 10, 13 e 17. Só pode usar uma disciplina por turno, a menos que ela diga o contrário. Ao subir de nível neste Psiônico, pode trocar uma disciplina por outra.");
  caracteristica("psion", "Subclasse de Psiônico (Psion Subclass)",
    "Escolha Metamorfo, Psicocinético ou Telepata.",
    "Escolha uma subclasse de Psiônico: Metamorfo, Psicocinético ou Telepata. Você recebe as características dela nos níveis 3, 6, 10 e 14.");
  caracteristica("psion", "Restauração Psiônica (Psionic Restoration)",
    "Medita 1 minuto para recuperar Dados de Energia Psiônica (1x por Descanso Longo).",
    "Você pode meditar por 1 minuto para recuperar Dados de Energia Psiônica gastos. Uma vez por Descanso Longo.");
  caracteristica("psion", "Surto Psiônico (Psionic Surge)",
    "Gasta um Dado de Vida para tratar 1, 2 ou 3 como 4 nos Dados de Energia Psiônica.",
    "Depois de rolar Dados de Energia Psiônica, você pode gastar um Dado de Vida para tratar qualquer 1, 2 ou 3 desses dados como 4.");
  caracteristica("psion", "Reservas Psiônicas (Psionic Reserves)",
    "Ao rolar Iniciativa, volta a ter pelo menos 4 Dados de Energia Psiônica.",
    "Quando você rola Iniciativa e tem menos de quatro Dados de Energia Psiônica, recupera dados gastos até ficar com quatro.");
  caracteristica("psion", "Força Vital Inflamada (Enkindled Lifeforce)",
    "Gasta 1 ou 2 Dados de Vida para somar dados de energia sem gastá-los.",
    "Uma vez por turno, ao rolar Dados de Energia Psiônica para uma característica ou disciplina de Psiônico, você pode gastar um ou dois Dados de Vida; para cada um, role um Dado de Energia Psiônica a mais e some ao total, sem gastá-lo.");
  [ASI, EPICA, SUBF].forEach(n => copiarTexto("psion", n));

  psionico.subclasses = [
    {
      id: "metamorph", name: "Metamorfo (Metamorph)", source: "ua9",
      desc: "Molda a própria carne com a mente: estica o corpo, forma armas orgânicas e cura ferimentos.",
      bonusSpells: { 3: ids(["Alter Self", "Cure Wounds", "Inflict Wounds", "Lesser Restoration"]), 5: ids(["Aura of Vitality", "Haste"]), 7: ids(["Polymorph", "Stoneskin"]), 9: ids(["Contagion", "Mass Cure Wounds"]) },
      features: [
        { level: 3, name: "Magias de Metamorfo", resumo: "Magias sempre preparadas nos níveis 3, 5, 7 e 9.", desc: "Você sempre tem preparadas as magias da tabela do Metamorfo." },
        { level: 3, name: "Forma Mutável (Mutable Form)", resumo: "Ação Bônus e 1 dado: PV temporários, +1,5 m de alcance e Deslocamento.", desc: "Como Ação Bônus, gaste um Dado de Energia Psiônica para se esticar por 1 minuto: ganha PV temporários iguais ao resultado + INT (mínimo 1), seu alcance e Deslocamento aumentam em 1,5 m, e magias de Toque com tempo de uma ação podem ter alcance de 3 m." },
        { level: 3, name: "Armas Orgânicas (Organic Weapons)", resumo: "Lâmina de Osso, Marreta de Carne ou Lançador de Vísceras, usando INT.", desc: "Com uma ação de Magia, a mão livre vira uma arma que usa Inteligência no ataque e no dano. Lâmina de Osso: corpo a corpo, Acuidade, 1d8 Perfurante, Vantagem se um aliado estiver a 1,5 m do alvo. Marreta de Carne: corpo a corpo, 1d10 Contundente, o alvo tem Desvantagem na próxima salvaguarda de FOR ou CON. Lançador de Vísceras: à distância 9/27 m, 1d6 Ácido e +1d6 Ácido uma vez por turno." },
        { level: 6, name: "Ataque Extra (Extra Attack)", resumo: "Dois ataques; um pode virar truque de Psiônico.", desc: "Você ataca duas vezes ao executar a ação Atacar, e pode trocar um desses ataques por um truque de Psiônico com tempo de conjuração de uma ação." },
        { level: 6, name: "Distorcedor de Carne (Flesh Warper)", resumo: "+2 de CA na Forma Mutável e dado extra nas curas.", desc: "Ao usar Forma Mutável, gaste mais um dado para ganhar +2 de CA. Ao conjurar uma magia de cura com espaço de magia, gaste um dado e some o resultado aos PV recuperados." },
        { level: 10, name: "Forma Mutável Aprimorada (Improved Mutable Form)", resumo: "Dura 10 minutos e ganha Epiderme Pétrea, Passada Superior ou Flexibilidade.", desc: "A Forma Mutável dura 10 minutos. Escolha uma melhoria: Epiderme Pétrea (Vantagem para manter Concentração e Resistência a um tipo de dano), Passada Superior (sem armadura, Disparada como Ação Bônus; Deslocamento de Escalada e Natação iguais ao seu) ou Flexibilidade Antinatural (+1 de CA, passa por frestas de 2,5 cm e escapa de amarras gastando 1,5 m)." },
        { level: 14, name: "Armas que Dobram a Vida (Life-Bending Weapons)", resumo: "Dano Necrótico extra e cura em área ao acertar com Arma Orgânica.", desc: "Ao acertar com uma Arma Orgânica, role um dado (sem gastar) para dano Necrótico extra; ou gaste o dado para causar esse dano e curar criaturas escolhidas numa Emanação de 9 m em resultado + INT. Depois de usar, só de novo no início do seu próximo turno." }
      ]
    },
    {
      id: "psykinetic", name: "Psicocinético (Psykinetic)", source: "ua9",
      desc: "Domina a telecinese bruta: empurra, esmaga, voa e devolve golpes com força pura.",
      bonusSpells: { 3: ids(["Cloud of Daggers", "Levitate", "Shield", "Thunderwave"]), 5: ids(["Slow", "Telekinetic Crush"]), 7: ids(["Otiluke's Resilient Sphere", "Stone Shape"]), 9: ids(["Telekinesis", "Wall of Force"]) },
      features: [
        { level: 3, name: "Magias de Psicocinético", resumo: "Magias sempre preparadas nos níveis 3, 5, 7 e 9.", desc: "Você sempre tem preparadas as magias da tabela do Psicocinético." },
        { level: 3, name: "Telecinese Mais Forte (Stronger Telekinesis)", resumo: "Mãos Mágicas com +9 m de alcance e até 10 kg.", desc: "Ao conjurar Mãos Mágicas, o alcance aumenta em 9 m e a mão pode carregar até 10 kg." },
        { level: 3, name: "Técnicas Telecinéticas (Telekinetic Techniques)", resumo: "Propulsão com 1d4 grátis e efeitos extras.", desc: "A Propulsão Telecinética pode usar 1d4 em vez de gastar um dado. Se o alvo falhar, escolha um efeito: Impulso (+3 m de Deslocamento até o seu próximo turno), Desorientar (o alvo não faz Ataques de Oportunidade até o próximo turno dele) ou Raio Telecinético (dano de Energia igual ao número rolado)." },
        { level: 6, name: "Transe Destrutivo (Destructive Trance)", resumo: "1 dado: voo de 6 m e dado extra no dano das magias por 10 minutos.", desc: "No início do seu turno, gaste um dado para, por 10 minutos, ter Deslocamento de Voo de 6 m (pairando) e, ao conjurar magia de Psiônico com espaço, rolar um dado (sem gastar) e somar a uma jogada de dano." },
        { level: 6, name: "Campo Ricocheteante (Rebounding Field)", resumo: "Quando Escudo Arcano faz um ataque errar, devolve dano de Energia.", desc: "Quando Escudo Arcano faz um ataque errar, gaste um dado: o atacante faz salvaguarda de Destreza e sofre dano de Energia igual ao dado + INT (metade no sucesso). Você ganha PV temporários iguais ao dano causado." },
        { level: 10, name: "Esmagamento Aprimorado (Enhanced Telekinetic Crush)", resumo: "Esmagamento Telecinético reduz o Deslocamento à metade.", desc: "Ao conjurar Esmagamento Telecinético, gaste um dado para reduzir à metade o Deslocamento do alvo até o seu próximo turno (passe ou falhe) e some o resultado a uma jogada de dano." },
        { level: 14, name: "Telecinese Elevada (Heightened Telekinesis)", resumo: "Telecinese sem espaço por 4 dados, sem Concentração.", desc: "Você pode conjurar Telecinese sem espaço de magia gastando quatro dados. Pode dispensar a Concentração (duração de 1 minuto) e afetar criaturas e objetos Imensos." }
      ]
    },
    {
      id: "telepath", name: "Telepata (Telepath)", source: "ua9",
      desc: "Lê e distorce mentes, protege aliados com o pensamento e espalha confusão.",
      bonusSpells: { 3: ids(["Bane", "Command", "Detect Thoughts", "Mind Spike"]), 5: ids(["Counterspell", "Slow"]), 7: ids(["Compulsion", "Confusion"]), 9: ids(["Modify Memory", "Yolande's Regal Presence"]) },
      features: [
        { level: 3, name: "Magias de Telepata", resumo: "Magias sempre preparadas nos níveis 3, 5, 7 e 9.", desc: "Você sempre tem preparadas as magias da tabela do Telepata." },
        { level: 3, name: "Infiltrador Mental (Mind Infiltrator)", resumo: "Detectar Pensamentos sem componentes nem Concentração, sem ser notado.", desc: "Ao conjurar Detectar Pensamentos, gaste um dado para dispensar componentes e Concentração; se o alvo falhar na salvaguarda contra a leitura, não percebe que foi sondado." },
        { level: 3, name: "Distração Telepática (Telepathic Distraction)", resumo: "Reação: subtrai um dado de um ataque que acertou.", desc: "Quando uma criatura à sua vista dentro do alcance da sua telepatia acerta um ataque, use a Reação, role um dado e subtraia o resultado da jogada. O dado só é gasto se o ataque errar." },
        { level: 6, name: "Mente Baluarte (Bulwark Mind)", resumo: "1 dado: Resistência Psíquica e dado extra em salvaguardas mentais por 10 minutos.", desc: "No início do seu turno, gaste um dado para, por 10 minutos, ter Resistência a dano Psíquico e somar um dado (sem gastar) às salvaguardas de INT, SAB e CAR. Não funciona enquanto Incapacitado." },
        { level: 6, name: "Pensamentos Potentes (Potent Thoughts)", resumo: "Telepatia de 18 m e INT no dano dos truques.", desc: "O alcance da sua telepatia passa a 18 m, e você soma o modificador de Inteligência ao dano dos truques de Psiônico." },
        { level: 10, name: "Reforço Telepático (Telepathic Bolstering)", resumo: "Reação: soma um dado a um teste ou ataque que falhou.", desc: "Quando você ou uma criatura à sua vista no alcance da telepatia falha num teste ou erra um ataque, use a Reação e some um dado ao d20. O dado só é gasto se virar sucesso." },
        { level: 14, name: "Embaralhar Mentes (Scramble Minds)", resumo: "Confusão sem espaço por 4 dados, maior e controlada.", desc: "Você pode conjurar Confusão sem espaço de magia gastando quatro dados. A esfera tem 9 m de raio, uma criatura à sua escolha na área passa automaticamente, e você escolhe o comportamento dos afetados no início do turno deles." }
      ]
    }
  ];

  if (!D.classes.some(c => c.id === "artificer")) D.classes.push(artifice);
  if (!D.classes.some(c => c.id === "psion")) D.classes.push(psionico);

  // Escolhas de classe: disciplinas do Psiônico, modelo do Armeiro, planos do Artífice.
  D.classChoices = D.classChoices || [];
  D.classChoices.push(
    {
      id: "psion_disciplines", classId: "psion", level: 2, kind: "multi",
      countByLevel: { 2: 2, 5: 3, 10: 4, 13: 5, 17: 6 },
      label: "Disciplinas Psiônicas",
      desc: "Só uma disciplina por turno, a menos que ela diga o contrário. Ao subir de nível, pode trocar uma.",
      options: [
        { id: "biofeedback", name: "Biorretorno (Biofeedback)", desc: "Em magia de Necromancia ou Transmutação: gasta até INT dados e ganha PV temporários iguais ao total + INT." },
        { id: "bolstering_precognition", name: "Precognição Fortalecedora (Bolstering Precognition)", desc: "Em magia de Abjuração ou Adivinhação: gasta 1 dado; uma criatura a 18 m soma o resultado ao próximo Teste de d20." },
        { id: "destructive_thoughts", name: "Pensamentos Destrutivos (Destructive Thoughts)", desc: "Em magia de Invocação ou Evocação com salvaguarda: gasta até INT dados; o alvo sofre dano Psíquico igual ao total + INT, passe ou falhe." },
        { id: "devilish_tongue", name: "Língua Diabólica (Devilish Tongue)", desc: "Na ação Influenciar, soma 1 dado ao teste; só é gasto se der certo." },
        { id: "expanded_awareness", name: "Percepção Expandida (Expanded Awareness)", desc: "Na ação Procurar, soma 1 dado ao teste; só é gasto se der certo." },
        { id: "id_insinuation", name: "Insinuação do Id (Id Insinuation)", desc: "Em magia de Encantamento ou Ilusão com salvaguarda: gasta 1 dado; um alvo subtrai metade do resultado (para cima) da salvaguarda." },
        { id: "inerrant_aim", name: "Mira Infalível (Inerrant Aim)", desc: "Ao errar um ataque, soma 1 dado; só é gasto se passar a acertar." },
        { id: "observant_mind", name: "Mente Observadora (Observant Mind)", desc: "Na ação Estudar, soma 1 dado ao teste; só é gasto se der certo." },
        { id: "psionic_backlash", name: "Contragolpe Psiônico (Psionic Backlash)", desc: "Reação ao ser atingido: gasta 1 dado e reduz o dano em 2× o resultado + INT; o atacante pode fazer salvaguarda de SAB e sofrer essa quantia em dano Psíquico." },
        { id: "psionic_guards", name: "Guardas Psiônicas (Psionic Guards)", desc: "No início do turno, 1 dado: imune a Enfeitiçado e Amedrontado e Vantagem em salvaguardas de INT até o próximo turno. Permite usar outra disciplina no mesmo turno." },
        { id: "sharpened_mind", name: "Mente Afiada (Sharpened Mind)", desc: "No início do turno, 1 dado (anote o resultado): por 1 minuto, seus ataques e magias ignoram Resistência a Psíquico e, uma vez por turno, troca um dado de dano Psíquico pelo número anotado. Permite usar outra disciplina." }
      ]
    },
    {
      id: "armorer_model", classId: "artificer", subclassId: "armorer", level: 3, kind: "option",
      label: "Modelo de Armadura",
      options: [
        { id: "dreadnaught", name: "Couraçado (Dreadnaught)", desc: "Demolidor de Energia (1d10 de Energia, Alcance, empurra ou puxa 3 m) e Estatura Gigante." },
        { id: "guardian", name: "Guardião (Guardian)", desc: "Pulso Trovejante (1d8 Trovejante, Desvantagem contra outros) e Campo Defensivo." },
        { id: "infiltrator", name: "Infiltrador (Infiltrator)", desc: "Lançador de Relâmpagos (1d6 Elétrico, 27/90 m, +1d6 uma vez por turno), +1,5 m de Deslocamento e Vantagem em Furtividade." }
      ]
    },
    {
      id: "artificer_plans", classId: "artificer", level: 2, kind: "multi",
      countByLevel: { 2: 4, 6: 5, 10: 6, 14: 7, 18: 8 },
      label: "Planos de Replicar Item Mágico",
      desc: "Respeite o nível mínimo de cada plano. (S) = exige Sintonização.",
      options: [
        ["alchemy_jug", "Jarro Alquímico (Alchemy Jug)", 2], ["bag_of_holding", "Bolsa Devoradora (Bag of Holding)", 2], ["cap_water_breathing", "Gorro de Respirar na Água (Cap of Water Breathing)", 2],
        ["goggles_night", "Óculos da Noite (Goggles of Night)", 2], ["returning_weapon", "Arma Retornável (Returning Weapon)", 2], ["rope_climbing", "Corda de Escalada (Rope of Climbing)", 2],
        ["sending_stones", "Pedras da Mensagem (Sending Stones)", 2], ["shield_1", "Escudo +1 (Shield +1)", 2], ["wand_magic_detection", "Varinha de Detecção de Magia (Wand of Magic Detection)", 2],
        ["wand_secrets", "Varinha dos Segredos (Wand of Secrets)", 2], ["weapon_1", "Arma +1 (Weapon +1)", 2], ["wraps_1", "Faixas do Poder Desarmado +1 (Wraps of Unarmed Power +1)", 2],
        ["manifold_tool", "Ferramenta Múltipla (Manifold Tool) (S)", 2], ["repeating_shot", "Disparo Repetido (Repeating Shot) (S)", 2], ["wand_war_mage_1", "Varinha do Mago de Guerra +1 (S)", 2],
        ["common_item", "Item mágico Comum (exceto Poção, Pergaminho ou amaldiçoado)", 2],
        ["armor_1", "Armadura +1 (Armor +1)", 6], ["boots_elvenkind", "Botas Élficas (Boots of Elvenkind)", 6], ["cloak_manta_ray", "Manto da Arraia (Cloak of the Manta Ray)", 6],
        ["eyes_minute_seeing", "Olhos da Visão Minuciosa (Eyes of Minute Seeing)", 6], ["gloves_thievery", "Luvas do Ladrão (Gloves of Thievery)", 6], ["helm_awareness", "Elmo da Percepção (Helm of Awareness)", 6],
        ["lantern_revealing", "Lanterna da Revelação (Lantern of Revealing)", 6], ["pipes_haunting", "Flautas Assombradas (Pipes of Haunting)", 6], ["repulsion_shield", "Escudo de Repulsão (Repulsion Shield)", 6],
        ["ring_swimming", "Anel da Natação (Ring of Swimming)", 6], ["ring_water_walking", "Anel de Caminhar na Água (Ring of Water Walking)", 6], ["sentinel_shield", "Escudo Sentinela (Sentinel Shield)", 6],
        ["wand_magic_missiles", "Varinha de Mísseis Mágicos (Wand of Magic Missiles)", 6], ["boots_winding_path", "Botas do Caminho Sinuoso (S)", 6], ["cloak_elvenkind", "Manto Élfico (Cloak of Elvenkind) (S)", 6],
        ["dazzling_weapon", "Arma Ofuscante (Dazzling Weapon) (S)", 6], ["eyes_charming", "Olhos do Encanto (Eyes of Charming) (S)", 6], ["mind_sharpener", "Afiador Mental (Mind Sharpener) (S)", 6],
        ["necklace_adaptation", "Colar da Adaptação (Necklace of Adaptation) (S)", 6], ["spell_refueling_ring", "Anel Reabastecedor de Magia (S)", 6], ["wand_web", "Varinha de Teia (Wand of Web) (S)", 6],
        ["weapon_warning", "Arma de Alerta (Weapon of Warning) (S)", 6],
        ["dagger_venom", "Adaga do Veneno (Dagger of Venom)", 10], ["elven_chain", "Cota Élfica (Elven Chain)", 10], ["shield_2", "Escudo +2 (Shield +2)", 10],
        ["weapon_2", "Arma +2 (Weapon +2)", 10], ["wraps_2", "Faixas do Poder Desarmado +2", 10], ["armor_resistance", "Armadura de Resistência (S)", 10],
        ["ring_feather_falling", "Anel de Queda Suave (S)", 10], ["ring_jumping", "Anel do Salto (S)", 10], ["ring_mind_shielding", "Anel de Proteção Mental (S)", 10],
        ["wand_war_mage_2", "Varinha do Mago de Guerra +2 (S)", 10], ["uncommon_wondrous", "Item Maravilhoso Incomum (não amaldiçoado)", 10],
        ["armor_2", "Armadura +2 (Armor +2)", 14], ["arrow_catching_shield", "Escudo Apanha-Flechas (S)", 14], ["flame_tongue", "Língua Flamejante (Flame Tongue) (S)", 14],
        ["ring_free_action", "Anel da Ação Livre (S)", 14], ["ring_protection", "Anel de Proteção (S)", 14], ["ring_ram", "Anel do Aríete (S)", 14],
        ["rare_wondrous", "Item Maravilhoso Raro (não amaldiçoado)", 14]
      ].map(([id, name, nivel]) => ({ id: `plan_${id}`, name: `${name} — nível ${nivel}+`, desc: `Plano disponível a partir do ${nivel}º nível de Artífice.` }))
    }
  );

  /* ------------------------------------------------------ ESPÉCIES */
  const T = (name, desc, full, level) => Object.assign({ name, desc, full: full || desc }, level ? { level } : {});
  const magiasDe3e5 = "As magias dos níveis 3 e 5 ficam sempre preparadas: você conjura cada uma uma vez sem espaço de magia por Descanso Longo e também com espaços de magia apropriados. Inteligência, Sabedoria ou Carisma é o atributo de conjuração (escolha ao selecionar).";
  const novasEspecies = [
    // Eberron: Forja do Artífice
    { id: "changeling", name: "Changeling", source: "efa", speed: 9, size: "Médio ou Pequeno", darkvision: 0, lineages: [],
      traits: [
        T("Instintos de Changeling (Changeling Instincts)", "Proficiência em duas entre Enganação, Intuição, Intimidação, Atuação e Persuasão."),
        T("Metamorfo (Shape-Shifter)", "Como ação, muda aparência, voz e tamanho (Médio/Pequeno); Vantagem em testes de Carisma enquanto transformado.", "Tipo de criatura: Fada. Como uma ação, você muda aparência e voz, incluindo altura e peso, e pode passar entre Médio e Pequeno. Pode parecer outra espécie jogável, sem mudar suas estatísticas. Não pode imitar alguém que nunca viu e mantém o mesmo arranjo de membros. Enquanto transformado, tem Vantagem em testes de Carisma. Volta à forma natural gastando uma ação.")
      ] },
    { id: "kalashtar", name: "Kalashtar", source: "efa", speed: 9, size: "Médio", darkvision: 0, lineages: [],
      traits: [
        T("Mente Dupla (Dual Mind)", "Vantagem em salvaguardas de Sabedoria e de Carisma.", "Tipo de criatura: Aberração. Você tem Vantagem em salvaguardas de Sabedoria e de Carisma."),
        T("Disciplina Mental (Mental Discipline)", "Resistência a dano Psíquico."),
        T("Elo Mental (Mind Link)", "Telepatia de 3 m × nível; pode deixar uma criatura responder por 1 hora.", "Você tem telepatia com alcance de 3 metros vezes o seu nível de personagem. Com uma ação de Magia, pode permitir que uma criatura lhe responda telepaticamente por 1 hora ou até você encerrar."),
        T("Separado dos Sonhos (Severed from Dreams)", "Imune à magia Sonho; uma perícia temporária a cada Descanso Longo.", "Você não pode ser alvo da magia Sonho. Ao terminar um Descanso Longo, ganha proficiência numa perícia à sua escolha até terminar outro Descanso Longo.")
      ] },
    { id: "khoravar", name: "Khoravar", source: "efa", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "khoravar_lethargy", name: "Resiliência à Letargia (1 uso; volta após 1d4 Descansos Longos)", recovery: "longo", max: 1 }],
      traits: [
        T("Ancestralidade Feérica (Fey Ancestry)", "Vantagem em salvaguardas para evitar ou encerrar Enfeitiçado."),
        T("Dom Feérico (Fey Gift)", "Conhece Amigos; pode trocá-lo por truque de Clérigo, Druida ou Mago a cada Descanso Longo.", "Você conhece o truque Amigos. Ao terminar um Descanso Longo, pode trocá-lo por um truque da lista de Clérigo, Druida ou Mago. Inteligência, Sabedoria ou Carisma é o atributo de conjuração (escolha ao selecionar)."),
        T("Resiliência à Letargia (Lethargy Resilience)", "Pode transformar em sucesso uma salvaguarda falha contra Inconsciente.", "Quando falha numa salvaguarda contra a condição Inconsciente, você pode ter sucesso em vez disso. Depois, só pode usar de novo após terminar 1d4 Descansos Longos."),
        T("Versatilidade de Perícias (Skill Versatility)", "Uma proficiência em perícia ou ferramenta, trocável a cada Descanso Longo.")
      ] },
    { id: "shifter", name: "Shifter", source: "efa", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineageLabel: "Transformação",
      limitedUses: [{ id: "shifter_shifting", name: "Transformação (Shifting)", recovery: "longo", max: "pb" }],
      traits: [
        T("Instintos Bestiais (Bestial Instincts)", "Proficiência em Acrobacia, Atletismo, Intimidação ou Sobrevivência."),
        T("Transformação (Shifting)", "Ação Bônus: assume aspecto bestial por 1 minuto e ganha 2× Bônus de Proficiência em PV temporários.", "Como Ação Bônus, você assume um aspecto bestial por 1 minuto ou até reverter (Ação Bônus). Ao se transformar, ganha PV temporários iguais a 2 × seu Bônus de Proficiência. Usos iguais ao Bônus de Proficiência, recuperados num Descanso Longo. Você também ganha o benefício da opção de transformação escolhida.")
      ],
      lineages: [
        { id: "beasthide", name: "Pele de Fera (Beasthide)", desc: "+1d6 PV temporários ao se transformar e +1 de CA transformado." },
        { id: "longtooth", name: "Presa Longa (Longtooth)", desc: "Ataque Desarmado com presas: 1d6 + FOR de dano Perfurante." },
        { id: "swiftstride", name: "Passo Veloz (Swiftstride)", desc: "+3 m de Deslocamento transformado; Reação para mover 3 m quando uma criatura termina o turno a 1,5 m." },
        { id: "wildhunt", name: "Caçada Selvagem (Wildhunt)", desc: "Vantagem em testes de Sabedoria transformado; criaturas a 9 m não têm Vantagem em ataques contra você." }
      ] },
    { id: "warforged", name: "Forjado Bélico (Warforged)", source: "efa", speed: 9, size: "Médio ou Pequeno", darkvision: 0, lineages: [],
      traits: [
        T("Resiliência de Constructo (Construct Resilience)", "Resistência a Veneno e Vantagem contra Envenenado.", "Tipo de criatura: Constructo. Você tem Resistência a dano Venenoso e Vantagem em salvaguardas para evitar ou encerrar a condição Envenenado."),
        T("Proteção Integrada (Integrated Protection)", "+1 de CA; a armadura não pode ser removida contra a sua vontade."),
        T("Descanso de Sentinela (Sentry's Rest)", "Não dorme; Descanso Longo em 6 horas inativo e consciente."),
        T("Projeto Especializado (Specialized Design)", "Proficiência em uma perícia e uma ferramenta à escolha."),
        T("Incansável (Tireless)", "Não sofre Exaustão por desidratação, desnutrição ou sufocamento.")
      ] },
    // Lorwyn: Primeira Luz
    { id: "boggart", name: "Boggart", source: "lfl", speed: 9, size: "Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "boggart_fury", name: "Fúria dos Pequenos (Fury of the Small)", recovery: "longo", max: "pb" }],
      traits: [
        T("Ancestralidade Feérica (Fey Ancestry)", "Vantagem em salvaguardas contra Enfeitiçado.", "Tipo de criatura: Humanoide (goblinoide). Você tem Vantagem em salvaguardas para evitar ou encerrar a condição Enfeitiçado."),
        T("Fúria dos Pequenos (Fury of the Small)", "Dano extra igual ao Bônus de Proficiência contra criatura maior (PB vezes por Descanso Longo, 1x por turno)."),
        T("Fuga Ágil (Nimble Escape)", "Desengajar ou Esconder como Ação Bônus.")
      ] },
    { id: "faerie", name: "Fada (Faerie)", source: "lfl", speed: 9, size: "Pequeno", darkvision: 0, lineages: [],
      traits: [
        T("Voo (Flight)", "Deslocamento de Voo igual ao Deslocamento, sem armadura Média ou Pesada; fadas de Shadowmoor têm Visão no Escuro de 36 m.", "Tipo de criatura: Fada. Você tem Deslocamento de Voo igual ao seu Deslocamento, desde que não use armadura Média ou Pesada. Fadas de Shadowmoor também têm Visão no Escuro de 36 metros."),
        T("Magia Feérica (Fairy Magic)", "Arte Druídica; Fogo das Fadas no nível 3 e Aumentar/Reduzir no 5.", "Você conhece o truque Arte Druídica. No nível 3, aprende Fogo das Fadas; no nível 5, Aumentar/Reduzir. " + magiasDe3e5)
      ] },
    { id: "flamekin", name: "Flamekin", source: "lfl", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      traits: [
        T("Resistência a Fogo (Fire Resistance)", "Resistência a dano Ígneo."),
        T("Alcançar a Chama (Reach to the Blaze)", "Criar Chamas; Mãos Flamejantes no nível 3 e Lâmina Flamejante no 5.", "Você conhece o truque Criar Chamas. No nível 3, aprende Mãos Flamejantes; no nível 5, Lâmina Flamejante (sem componentes Materiais). " + magiasDe3e5)
      ] },
    { id: "lorwyn_changeling", name: "Changeling de Lorwyn (Lorwyn Changeling)", source: "lfl", speed: 9, size: "Médio ou Pequeno", darkvision: 36, lineages: [],
      traits: [
        T("Moldar a Si (Shape Self)", "Como ação, assume forma de Humanoide bípede ou de Fera quadrúpede.", "Tipo de criatura: Fada. Como uma ação, você remodela o corpo num Humanoide de duas pernas ou numa Fera de quatro patas. Na forma Humanoide, pode usar roupas e armaduras de um Humanoide do seu tamanho."),
        T("Imitador Encantador (Delightful Imitator)", "Proficiência em Enganação ou Atuação."),
        T("Movimento Imprevisível (Unpredictable Movement)", "Ao rolar Iniciativa, move até metade do Deslocamento (sem Desvantagem na rolagem).")
      ] },
    { id: "rimekin", name: "Rimekin", source: "lfl", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      traits: [
        T("Magia do Fogo Frio (Cold Fire Magic)", "Raio de Gelo; Faca de Gelo no nível 3 e Lâmina Flamejante (dano Gélido) no 5.", "Você conhece o truque Raio de Gelo. No nível 3, aprende Faca de Gelo; no nível 5, Lâmina Flamejante, que causa dano Gélido. " + magiasDe3e5),
        T("Resistência ao Frio (Cold Resistance)", "Resistência a dano Gélido.")
      ] },
    // Ravenloft
    { id: "dhampir", name: "Dhampir", source: "rhw", speed: 10.5, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "dhampir_bite", name: "Mordida Vampírica (Vampiric Bite)", recovery: "longo", max: "pb" }],
      traits: [
        T("Escalar como Aranha (Spider Climb)", "Deslocamento de Escalada igual ao Deslocamento; no nível 3, anda em paredes e tetos com as mãos livres."),
        T("Vestígio de Morte-Viva (Trace of Undeath)", "Resistência a dano Necrótico."),
        T("Mordida Vampírica (Vampiric Bite)", "Ataque Desarmado com mordida (1d4 + CON); pode drenar PV ou fortalecer o próximo teste.", "Ao acertar um Ataque Desarmado, você pode morder: 1d4 + CON de dano Perfurante. Contra criatura que não seja Constructo nem Morto-Vivo, escolha Drenar (recupera PV iguais ao dano) ou Fortalecer (bônus igual ao dano no próximo teste ou ataque em até 1 minuto). Usos iguais ao Bônus de Proficiência por Descanso Longo.")
      ] },
    { id: "hexblood", name: "Sangue-Bruxo (Hexblood)", source: "rhw", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      traits: [
        T("Símbolo Sinistro (Eerie Token)", "Cria um símbolo para mandar mensagens e ver à distância (10 milhas).", "Tipo de criatura: Fada. Como Ação Bônus, você cria um símbolo com cabelo, unha ou algo do tipo. Enquanto existir: Mensagem Distante (ação de Magia; mensagem telepática de até 25 palavras para quem o segura, a até 16 km) e Visão Remota (ação de Magia; vê e ouve pelo símbolo por 1 minuto, a até 16 km). Dura até um Descanso Longo; um por Descanso Longo."),
        T("Magia de Maldição (Hex Magic)", "Disfarçar-se e Danação, cada uma 1x por Descanso Longo sem espaço.", "Você tem Disfarçar-se e Danação sempre preparadas e conjura cada uma uma vez sem espaço de magia por Descanso Longo. Inteligência, Sabedoria ou Carisma é o atributo de conjuração.")
      ] },
    { id: "lupin", name: "Lupin", source: "rhw", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "lupin_howl", name: "Uivo (Howl)", recovery: "longo", max: "pb" }],
      traits: [
        T("Bote Feroz (Feral Pounce)", "Ataque Desarmado Cortante; ao acertar, causa dano e Empurra (1x por turno)."),
        T("Uivo (Howl)", "Ação Bônus: criaturas a 4,5 m fazem salvaguarda de SAB ou têm Desvantagem em ataques e salvaguardas.", "Como Ação Bônus, criaturas à sua escolha a até 4,5 m fazem salvaguarda de Sabedoria (CD 8 + CON + Bônus de Proficiência) ou têm Desvantagem em ataques e salvaguardas até o início do seu próximo turno. Usos iguais ao Bônus de Proficiência por Descanso Longo."),
        T("Instintos de Lobisomem (Werewolf Instincts)", "Proficiência em Percepção, Furtividade ou Sobrevivência.")
      ] },
    { id: "reborn", name: "Renascido (Reborn)", source: "rhw", speed: 9, size: "Médio ou Pequeno", darkvision: 0, lineages: [],
      limitedUses: [{ id: "reborn_past_life", name: "Conhecimento de Vida Passada (+1d6)", recovery: "longo", max: "pb" }],
      traits: [
        T("Escapou da Morte (Escaped Death)", "Vantagem em salvaguardas contra a morte."),
        T("Eterno (Everlasting)", "Sem Exaustão por fome, sede ou sufocamento; não dorme; Descanso Longo em 4 horas."),
        T("Conhecimento de Vida Passada (Knowledge from a Past Life)", "Uma perícia; ao falhar num teste, soma 1d6 (PB vezes por Descanso Longo)."),
        T("Resistência Estranha (Strange Endurance)", "Resistência a Gélido, Necrótico ou Venenoso (à escolha).")
      ] },
    // D&D Beyond Drops
    { id: "duskling", name: "Duskling", source: "drop2609", speed: 9, size: "Médio", darkvision: 18, lineages: [],
      limitedUses: [{ id: "duskling_inner_magic", name: "Magia Interior — trocar benefício", recovery: "longo", max: "pb" }],
      traits: [
        T("Salto Aprimorado (Enhanced Jump)", "+0,6 m no Salto em Altura e +3 m no Salto em Distância com corrida.", "Tipo de criatura: Fada. Com corrida, seu Salto em Altura aumenta 0,6 m e seu Salto em Distância, 3 m."),
        T("Magia Interior (Inner Magic)", "Ardor, Mobilidade ou Vigor; troca como Ação Bônus (PB vezes por Descanso Longo).", "Após um Descanso Longo, escolha um benefício até trocar (Ação Bônus, PB vezes por Descanso Longo). Ardor: Vantagem em testes de Carisma e em salvaguardas contra Amedrontado. Mobilidade: +3 m de Deslocamento; escalar e nadar não custam movimento extra. Vigor: PV temporários iguais ao Bônus de Proficiência e Vantagem em Atletismo e Acrobacia.")
      ] },
    { id: "bariaur", name: "Bariaur", source: "drop2611", speed: 10.5, size: "Médio", darkvision: 18, lineages: [],
      traits: [
        T("Carneiro (Ram)", "Depois de mover 3 m em linha reta, o Ataque Desarmado causa dano e Empurra (1x por turno).", "Tipo de criatura: Celestial. Se você se mover pelo menos 3 metros em linha reta até uma criatura e acertá-la com um Ataque Desarmado como parte da ação Atacar, pode usar as opções Dano e Empurrar juntas. Uma vez por turno."),
        T("Postura Estável (Stable Stance)", "Vantagem em salvaguardas contra Caído."),
        T("Instintos de Andarilho (Wanderer's Instincts)", "Proficiência em Adestrar Animais, Arcanismo, Natureza ou Sobrevivência.")
      ] },
    // World of Warcraft
    { id: "dracthyr", name: "Dracthyr", source: "wow", speed: 9, size: "Médio", darkvision: 18, lineages: [],
      limitedUses: [{ id: "dracthyr_flight", name: "Voo Dracônico (Draconic Flight)", recovery: "longo", max: 1, level: 5 }],
      traits: [
        T("Asas de Planar (Gliding Wings)", "Reduz até 30 m da queda e desliza 0,6 m na horizontal por 0,3 m de descida.", "Tipo de criatura: Dragão. Na forma natural e sem estar Incapacitado, você subtrai até 30 metros da altura de uma queda ao calcular o dano e se move até 0,6 m na horizontal para cada 0,3 m que desce."),
        T("Armas Naturais (Natural Weaponry)", "Na forma natural, Ação Bônus para Empurrar com asas ou cauda."),
        T("Semblante (Visage)", "Ação de Magia: assume ou desfaz um semblante humanoide."),
        T("Voo Dracônico (Draconic Flight)", "No nível 5, Ação Bônus: Voo igual ao Deslocamento por 10 minutos (1x por Descanso Longo).", null, 5)
      ] },
    { id: "draenei", name: "Draenei", source: "wow", speed: 9, size: "Médio", darkvision: 18, lineageLabel: "Linhagem Eredar",
      limitedUses: [{ id: "draenei_heroic_presence", name: "Presença Heroica (Heroic Presence)", recovery: "curto", max: 1 }],
      traits: [
        T("Linhagem Eredar (Eredar Lineage)", "Benefício de nível 1 da linhagem e magias nos níveis 3 e 5.", "Escolha uma linhagem e receba o benefício de nível 1. Nos níveis 3 e 5 você aprende a magia da linhagem. " + magiasDe3e5),
        T("Presença Heroica (Heroic Presence)", "Ao conjurar magia da linhagem sem Inspiração Heroica, você a ganha (1x por Descanso Curto ou Longo).")
      ],
      lineages: [
        { id: "draenei_draenei", name: "Draenei", desc: "Resistência a Necrótico; Acudir os Moribundos; Palavra Curativa no 3 e Oração de Cura no 5." },
        { id: "krokul", name: "Krokul", desc: "Resistência a Venenoso; Rajada de Veneno; Raio Nauseante no 3 e Paralisar Pessoa no 5." },
        { id: "lightforged", name: "Forjado a Luz (Lightforged)", desc: "Resistência a Radiante; Chama Sagrada; Raio Guia no 3 e Auxílio no 5." },
        { id: "manari", name: "Man'ari", desc: "Resistência a Ígneo; Raio de Fogo; Repreensão Diabólica no 3 e Escuridão no 5." }
      ] },
    { id: "earthen", name: "Earthen", source: "wow", speed: 9, size: "Médio", darkvision: 36, lineages: [],
      limitedUses: [{ id: "earthen_azerite", name: "Surto de Azerita (Azerite Surge)", recovery: "longo", max: "pb" }],
      traits: [
        T("Surto de Azerita (Azerite Surge)", "Troca um ataque por Cone de 4,5 m que cura aliados e causa dano Radiante (1d10, aumenta nos níveis 5, 11 e 17).", "Ao executar a ação Atacar, troque um ataque por um Cone de 4,5 m: criaturas escolhidas recuperam 1d10 PV; as outras fazem salvaguarda de Destreza (CD 8 + CON + Bônus de Proficiência) e sofrem 1d10 de dano Radiante (metade no sucesso). Aumenta para 2d10 no nível 5, 3d10 no 11 e 4d10 no 17. Usos iguais ao Bônus de Proficiência por Descanso Longo."),
        T("Resiliência Terrana (Earthen Resilience)", "Resistência a Venenoso e Vantagem contra Envenenado."),
        T("Ingerir Minerais (Ingest Minerals)", "Sem Exaustão por desnutrição."),
        T("Contemplação Silenciosa (Quiet Contemplation)", "+1 PV por Dado de Vida gasto no Descanso Curto.")
      ] },
    { id: "forsaken", name: "Renegado (Forsaken)", source: "wow", speed: 9, size: "Médio ou Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "forsaken_touch", name: "Toque da Sepultura (Touch of the Grave)", recovery: "longo", max: 1 }],
      traits: [
        T("Resistência Mortal (Deathly Endurance)", "Resistência a dano Necrótico.", "Tipo de criatura: Morto-Vivo. Você tem Resistência a dano Necrótico."),
        T("Eterno (Everlasting)", "Sem Exaustão por fome, sede ou sufocamento; não dorme; Descanso Longo em 4 horas."),
        T("Toque da Sepultura (Touch of the Grave)", "Ao causar dano, soma PB×d4 de Necrótico e recupera o mesmo em PV (1x por Descanso Longo)."),
        T("Vontade dos Renegados (Will of the Forsaken)", "Vantagem em salvaguardas contra Enfeitiçado e Amedrontado.")
      ] },
    { id: "goblin_wow", name: "Goblin de Azeroth (Goblin)", source: "wow", speed: 9, size: "Pequeno", darkvision: 18, lineages: [],
      limitedUses: [{ id: "goblin_wow_fury", name: "Fúria dos Pequenos (Fury of the Small)", recovery: "longo", max: "pb" }],
      traits: [
        T("Ancestralidade Feérica (Fey Ancestry)", "Vantagem em salvaguardas contra Enfeitiçado."),
        T("Fúria dos Pequenos (Fury of the Small)", "Dano extra igual ao Bônus de Proficiência contra criatura maior (PB vezes por Descanso Longo, 1x por turno)."),
        T("Fuga Ágil (Nimble Escape)", "Desengajar ou Esconder como Ação Bônus.")
      ] },
    { id: "haranir", name: "Haranir", source: "wow", speed: 9, size: "Médio", darkvision: 36, lineages: [],
      traits: [
        T("Dádiva das Árvores do Mundo (Gift of the World Trees)", "Proficiência em Natureza e Sobrevivência."),
        T("Magia Haranir (Haranir Magic)", "Arte Druídica e Chicote de Espinhos; Emaranhar no 3 e Crescer Espinhos no 5.", "Você conhece Arte Druídica e Chicote de Espinhos. No nível 3, aprende Emaranhar; no nível 5, Crescer Espinhos. " + magiasDe3e5)
      ] },
    { id: "mechagnome", name: "Gnomecânico (Mechagnome)", source: "wow", speed: 9, size: "Pequeno", darkvision: 0, lineages: [],
      limitedUses: [{ id: "mechagnome_success", name: "Feito para o Sucesso (+1d4)", recovery: "longo", max: "pb" }, { id: "mechagnome_failsafe", name: "Segurança de Emergência", recovery: "curto", max: 1 }],
      traits: [
        T("Feito para o Sucesso (Built for Success)", "Soma 1d4 a um Teste de d20 depois de rolar (PB vezes por Descanso Longo).", "Tipo de criatura: Constructo. Depois de rolar um Teste de d20, você pode somar 1d4. Usos iguais ao Bônus de Proficiência por Descanso Longo."),
        T("Segurança de Emergência (Emergency Fail-Safe)", "Sangrando: Reação para gastar um Dado de Vida e se curar (1x por Descanso)."),
        T("Natureza Mecânica (Mechanical Nature)", "Resistência a Venenoso; Vantagem contra Paralisado e Envenenado; sem Exaustão por fome, sede ou sufocamento."),
        T("Descanso de Sentinela (Sentry's Rest)", "Descanso Longo em 6 horas inativo."),
        T("Projeto Especializado (Specialized Design)", "Proficiência com duas ferramentas à escolha.")
      ] },
    { id: "pandaren", name: "Pandaren", source: "wow", speed: 9, size: "Médio", darkvision: 18, lineages: [],
      traits: [
        T("Saltitante (Bouncy)", "Resistência a dano Contundente de queda."),
        T("Paz Interior (Inner Peace)", "+1 PV por Dado de Vida gasto no Descanso Curto."),
        T("Palma Trepidante (Quaking Palm)", "Um acerto corpo a corpo impede Ataques de Oportunidade daquela criatura até o fim do turno.")
      ] },
    { id: "tauren", name: "Tauren", source: "wow", speed: 9, size: "Médio", darkvision: 0, lineageLabel: "Linhagem Tauren",
      traits: [
        T("Chifres (Horns)", "Ataque Desarmado com chifres: 1d6 + FOR Perfurante."),
        T("Investida Perfurante (Goring Rush)", "Depois de Disparada e 6 m de movimento, um Ataque Desarmado como Ação Bônus."),
        T("Chifrada Martelante (Hammering Horns)", "Após acerto corpo a corpo, Ação Bônus para Empurrar 3 m."),
        T("Linhagem Tauren (Tauren Lineage)", "CD = 8 + FOR, CON ou SAB + Bônus de Proficiência.")
      ],
      lineages: [
        { id: "mulgore", name: "Mulgore", desc: "Troca um ataque por pisão: criaturas a 1,5 m fazem salvaguarda de CON ou ficam Atordoadas até o fim do seu turno." },
        { id: "highmountain", name: "Alta Montanha (Highmountain)", desc: "Ação: move o Deslocamento sem Ataques de Oportunidade, atravessando criaturas; quem falhar em FOR sofre PB + FOR e fica Caído." },
        { id: "taunka", name: "Taunka", desc: "+1 de CA e Resistência a dano Gélido." }
      ] },
    { id: "troll", name: "Troll", source: "wow", speed: 9, size: "Médio", darkvision: 18, lineageLabel: "Linhagem Troll",
      traits: [
        T("Frenesi Sangrento (Bloodied Frenzy)", "Vantagem em ataques enquanto Sangrando."),
        T("Cura Troll (Troll Healing)", "Dados de Vida no Descanso Curto curam o máximo + CON.")
      ],
      lineages: [
        { id: "amani", name: "Amani", desc: "Ao gastar Inspiração Heroica, recupera 1 Dado de Vida." },
        { id: "darkspear", name: "Lança Negra (Darkspear)", desc: "Ao usar Disparada, gelo, entulho, neve e mato não custam movimento extra." },
        { id: "zandalari", name: "Zandalari", desc: "Um 1 natural num Teste de d20 dá Inspiração Heroica no fim do turno." }
      ] },
    { id: "vulpera", name: "Vulpera", source: "wow", speed: 9, size: "Pequeno", darkvision: 18, lineages: [],
      traits: [
        T("Resistência a Fogo (Fire Resistance)", "Resistência a dano Ígneo."),
        T("Faro para Encrenca (Nose for Trouble)", "Na primeira vez que sofre dano após a Iniciativa, reduz o dano pelo seu nível."),
        T("Agilidade Vulpera (Vulpera Nimbleness)", "Atravessa o espaço de criaturas um tamanho maior.")
      ] },
    { id: "worgen", name: "Worgen", source: "wow", speed: 9, size: "Médio", darkvision: 18, lineages: [],
      limitedUses: [{ id: "worgen_darkflight", name: "Voo Sombrio (Darkflight)", recovery: "longo", max: "pb" }],
      traits: [
        T("Voo Sombrio (Darkflight)", "Ação Bônus: forma bestial por 1 minuto com 2×PB de PV temporários, +3 m de Deslocamento, Reação de 3 m e Resistência a Necrótico."),
        T("Mudança Instintiva (Instinctual Shift)", "Ao rolar Iniciativa com usos de Voo Sombrio, muda de forma de graça.")
      ] }
  ];
  novasEspecies.forEach(s => {
    if (D.species.some(x => x.id === s.id)) return;
    marcar(s.lineages, s.source);
    D.species.push(s);
  });

  // Novas linhagens élficas de Lorwyn e de World of Warcraft
  const elfo = D.species.find(s => s.id === "elf");
  if (elfo) {
    const lin = (id, name, source, desc, full) => ({ id, name, source, desc, full: full + " " + magiasDe3e5 });
    [
      lin("lorwyn_elf", "Elfo de Lorwyn (Lorwyn Elf)", "lfl", "Chicote de Espinhos (trocável por truque de Druida); Comando no 3 e Silêncio no 5.", "Nível 1: você conhece Chicote de Espinhos e pode trocá-lo por outro truque de Druida a cada Descanso Longo. Nível 3: Comando. Nível 5: Silêncio."),
      lin("shadowmoor_elf", "Elfo de Shadowmoor (Shadowmoor Elf)", "lfl", "Visão no Escuro de 36 m e Fagulha Estelar; Heroísmo no 3 e Repouso Tranquilo no 5.", "Nível 1: sua Visão no Escuro passa a 36 metros e você conhece Fagulha Estelar. Nível 3: Heroísmo. Nível 5: Repouso Tranquilo."),
      lin("blood_elf", "Elfo Sangrento (Blood Elf)", "wow", "Prestidigitação Arcana (trocável por truque de Mago); Detectar Magia no 3 e Vigor Arcano no 5.", "Nível 1: você conhece Prestidigitação Arcana e pode trocá-la por outro truque de Mago a cada Descanso Longo. Nível 3: Detectar Magia. Nível 5: Vigor Arcano."),
      lin("night_elf", "Elfo Noturno (Night Elf)", "wow", "Furtividade e Esconder como Ação Bônus na penumbra; Passos Largos no 3 e Passo Sem Rastro no 5.", "Nível 1: proficiência em Furtividade, e você pode Esconder como Ação Bônus em Penumbra ou Escuridão. Nível 3: Passos Largos. Nível 5: Passo Sem Rastro."),
      lin("nightborne", "Filho da Noite (Nightborne)", "wow", "Visão no Escuro de 36 m e o truque Pulso Arcano; Fogo das Fadas no 3 e Escuridão no 5.", "Nível 1: sua Visão no Escuro passa a 36 metros e você conhece o truque Pulso Arcano (do livro de World of Warcraft). Nível 3: Fogo das Fadas. Nível 5: Escuridão."),
      lin("void_elf", "Elfo Caótico (Void Elf)", "wow", "Visão no Escuro de 36 m e Talho Mental; Abraço Entrópico no 3 e Passo Nebuloso no 5.", "Nível 1: sua Visão no Escuro passa a 36 metros e você conhece Talho Mental. Nível 3: Abraço Entrópico (do livro de World of Warcraft). Nível 5: Passo Nebuloso.")
    ].forEach(l => { if (!elfo.lineages.some(x => x.id === l.id)) elfo.lineages.push(l); });
  }

  /* ------------------------------------------------------ TALENTOS */
  const F = (id, name, type, source, prereq, desc, full) => ({ id, name, type, source, prereq, desc, full: full || desc });
  const ORIGEM = "Nenhum (Talento de Origem)";
  const MARCA = "Campanha de Eberron; nenhum outro talento de Marca do Dragão";
  const DOM = "Campanha de Ravenloft (Dom Sombrio)";
  const marcaTxt = (pericia, poder, magias) =>
    `Intuição da Marca: some 1d4 a testes de ${pericia}. ${poder} Magias da Marca: se você tiver a característica Conjuração, as magias a seguir entram na sua lista de magias de classe — ${magias}.`;
  const novosTalentos = [
    // Marcas do Dragão (Eberron)
    F("aberrant_dragonmark", "Marca do Dragão Aberrante (Aberrant Dragonmark)", "origin", "efa", MARCA, "Reação para somar 1d4 a uma salvaguarda de CON; truque e magia de 1º círculo de Feiticeiro com surto aberrante.",
      "Fortitude Aberrante: como Reação, some 1d4 a uma salvaguarda de Constituição que falhou (1x por Descanso Longo). Magia Aberrante: você aprende um truque de Feiticeiro e uma magia de 1º círculo de Feiticeiro, que conjura uma vez sem espaço por Descanso Curto ou Longo; Constituição é o atributo de conjuração. Surto Aberrante: ao conjurar essa magia, você pode gastar um Dado de Vida; resultado par dá PV temporários iguais à rolagem, ímpar causa dano de Energia igual à rolagem a uma criatura a 9 m (ou a você)."),
    F("mark_of_making", "Marca da Criação (Mark of Making)", "origin", "efa", MARCA, "+1d4 em Arcanismo e Ferramentas de Artesão; Reparar e Arma Mágica.", marcaTxt("Inteligência (Arcanismo) e com Ferramentas de Artesão", "Forjador de Magias: você conhece Reparar e tem Arma Mágica sempre preparada, 1x por Descanso Longo sem espaço.", "1º Identificar, Disco Flutuante de Tenser; 2º Chama Contínua, Arma Espiritual; 3º Invocar Barragem, Arma Elemental; 4º Fabricar, Moldar Rochas; 5º Criação")),
    F("mark_of_sentinel", "Marca da Sentinela (Mark of Sentinel)", "origin", "efa", MARCA, "+1d4 em Intuição e Percepção; Escudo Arcano grátis e troca de lugar para receber um golpe.", marcaTxt("Sabedoria (Intuição ou Percepção)", "Escudo do Guardião: Escudo Arcano sempre preparado, 1x por Descanso Longo sem espaço. Guardião Vigilante: como Reação, troque de lugar com uma criatura adjacente atingida por um ataque e receba o golpe (PB vezes por Descanso Longo).", "1º Duelo Compelido, Escudo da Fé; 2º Vínculo de Proteção, Zona da Verdade; 3º Contramagia, Proteção Contra Energia; 4º Proteção Contra a Morte, Defensor da Fé; 5º Mão de Bigby")),
    F("mark_of_hospitality", "Marca da Hospitalidade (Mark of Hospitality)", "origin", "efa", MARCA, "+1d4 em Persuasão e utensílios; Purificar Alimentos e Servo Invisível grátis.", marcaTxt("Carisma (Persuasão) e com Suprimentos de Cervejeiro ou Utensílios de Cozinheiro", "Magia do Estalajadeiro: Purificar Alimentos e Bebidas e Servo Invisível sempre preparadas, cada uma 1x por Descanso Longo sem espaço; no nível 3, também Acalmar Emoções.", "1º Bom Fruto, Sono; 2º Auxílio, Aprimorar Atributo; 3º Criar Comida e Água, Pequeno Refúgio de Leomund; 4º Aura de Pureza, Santuário Particular de Mordenkainen; 5º Consagrar")),
    F("mark_of_healing", "Marca da Cura (Mark of Healing)", "origin", "efa", MARCA, "+1d4 em Medicina e Kit de Herbalismo; Curar Ferimentos grátis.", marcaTxt("Sabedoria (Medicina) e com Kit de Herbalismo", "Toque Curativo: Curar Ferimentos sempre preparada, 1x por Descanso Longo sem espaço; no nível 3, também Restauração Menor.", "1º Vitalidade Vazia, Palavra Curativa; 2º Vigor Arcano, Oração de Cura; 3º Aura de Vitalidade, Palavra Curativa em Massa; 4º Aura de Vida, Aura de Pureza; 5º Restauração Maior")),
    F("mark_of_warding", "Marca da Proteção (Mark of Warding)", "origin", "efa", MARCA, "+1d4 em Investigação e Ferramentas de Ladrão; Alarme e Armadura Arcana grátis.", marcaTxt("Inteligência (Investigação) e com Ferramentas de Ladrão", "Proteções e Selos: Alarme e Armadura Arcana sempre preparadas, cada uma 1x por Descanso Longo sem espaço; no nível 3, também Tranca Arcana.", "1º Armadura de Agathys, Santuário; 2º Arrombar, Aura Mágica de Nystul; 3º Glifo de Proteção, Círculo Mágico; 4º Arca Secreta de Leomund, Cão Fiel de Mordenkainen; 5º Cúpula Antivida")),
    F("mark_of_storm", "Marca da Tempestade (Mark of Storm)", "origin", "efa", MARCA, "+1d4 em Acrobacia e Ferramentas de Navegador; Resistência Elétrica; Trovão e Lufada de Vento.", marcaTxt("Destreza (Acrobacia) e com Ferramentas de Navegador", "Dádiva da Tempestade: Resistência a dano Elétrico. Magia da Tempestade: você conhece Trovão; no nível 3, Lufada de Vento 1x por Descanso Longo sem espaço.", "1º Queda Suave, Névoa Obscurecente; 2º Levitação, Despedaçar; 3º Nevasca, Muralha de Vento; 4º Invocar Elementais Menores, Controlar Água; 5º Invocar Elemental")),
    F("mark_of_detection", "Marca da Detecção (Mark of Detection)", "origin", "efa", MARCA, "+1d4 em Investigação e Intuição; Detectar Magia e Detectar Veneno e Doença grátis.", marcaTxt("Inteligência (Investigação) ou Sabedoria (Intuição)", "Detecção Mágica: Detectar Magia e Detectar Veneno e Doença sempre preparadas, cada uma 1x por Descanso Longo sem espaço; no nível 3, também Ver o Invisível.", "1º Detectar o Bem e o Mal, Identificar; 2º Detectar Pensamentos, Encontrar Armadilhas; 3º Clarividência, Indetectável; 4º Olho Arcano, Presságio; 5º Lendas e Histórias")),
    F("mark_of_passage", "Marca da Passagem (Mark of Passage)", "origin", "efa", MARCA, "+1,5 m de Deslocamento; +1d4 em Atletismo e Acrobacia; Passo Nebuloso grátis.", marcaTxt("Força (Atletismo) ou Destreza (Acrobacia)", "Velocidade do Mensageiro: +1,5 m de Deslocamento. Passagem Mágica: Passo Nebuloso sempre preparado, 1x por Descanso Longo sem espaço.", "1º Retirada Acelerada, Salto; 2º Convocar Montaria, Passo Sem Rastro; 3º Piscar, Montaria Fantasmagórica; 4º Porta Dimensional, Movimentação Livre; 5º Círculo de Teleporte")),
    F("mark_of_shadow", "Marca da Sombra (Mark of Shadow)", "origin", "efa", MARCA, "+1d4 em Furtividade e Atuação; Ilusão Menor e Invisibilidade grátis.", marcaTxt("Destreza (Furtividade) ou Carisma (Atuação)", "Moldar Sombras: você conhece Ilusão Menor e tem Invisibilidade sempre preparada, 1x por Descanso Longo sem espaço.", "1º Disfarçar-se, Imagem Silenciosa; 2º Escuridão, Passo Sem Rastro; 3º Clarividência, Imagem Maior; 4º Invisibilidade Maior, Terreno Alucinatório; 5º Despistar")),
    F("mark_of_scribing", "Marca da Escrita (Mark of Scribing)", "origin", "efa", MARCA, "+1d4 em História e Suprimentos de Calígrafo; Mensagem e Compreender Idiomas.", marcaTxt("Inteligência (História) e com Suprimentos de Calígrafo", "Perspicácia do Escriba: você conhece Mensagem e tem Compreender Idiomas sempre preparada, 1x por Descanso Longo sem espaço; no nível 3, também Boca Encantada.", "1º Comando, Escrita Ilusória; 2º Mensageiro Animal, Silêncio; 3º Remeter, Línguas; 4º Olho Arcano, Confusão; 5º Sonho")),
    F("mark_of_finding", "Marca da Descoberta (Mark of Finding)", "origin", "efa", MARCA, "+1d4 em Percepção e Sobrevivência; Marca do Predador grátis.", marcaTxt("Sabedoria (Percepção ou Sobrevivência)", "Magia do Descobridor: Marca do Predador sempre preparada, 1x por Descanso Longo sem espaço; no nível 3, também Localizar Objeto.", "1º Fogo das Fadas, Passos Largos; 2º Localizar Animais ou Plantas, Espinho Mental; 3º Clarividência, Falar com Plantas; 4º Presságio, Localizar Criatura; 5º Comunhão com a Natureza")),
    F("mark_of_handling", "Marca do Adestramento (Mark of Handling)", "origin", "efa", MARCA, "+1d4 em Natureza e Adestrar Animais; Amizade Animal e Falar com Animais grátis.", marcaTxt("Inteligência (Natureza) ou Sabedoria (Adestrar Animais)", "Conexão Primal: Amizade Animal e Falar com Animais sempre preparadas, cada uma 1x por Descanso Longo sem espaço. Conexões Monstruosas: no nível 3, essas magias também afetam Monstruosidades com Inteligência 3 ou menos.", "1º Comando, Convocar Familiar; 2º Sentido Feral, Acalmar Emoções; 3º Sinal de Esperança, Invocar Animais; 4º Aura de Vida, Dominar Fera; 5º Despertar")),
    // Heróis de Faerûn
    F("cult_of_the_dragon_initiate", "Iniciado do Culto do Dragão (Cult of the Dragon Initiate)", "origin", "hof", ORIGEM, "Fala Dracônico; ação de Magia para Amedrontar; ganha Inspiração Heroica ao amedrontar.",
      "Língua do Dragão: você conhece Dracônico (ou outro idioma, se já souber). Terror do Dragão: com uma ação de Magia, uma criatura à sua vista a até 9 m faz salvaguarda de Sabedoria (CD 8 + SAB + Bônus de Proficiência) ou fica Amedrontada até o fim do seu próximo turno; quem passar ou se livrar fica imune por 24 horas. Inspirado pelo Medo: ao amedrontar uma criatura, você pode ganhar Inspiração Heroica (1x por Descanso Curto ou Longo)."),
    F("emerald_enclave_fledgling", "Novato do Enclave Esmeralda (Emerald Enclave Fledgling)", "origin", "hof", ORIGEM, "Falar com Animais sempre preparada; ao Ajudar, troca de lugar com um aliado.",
      "Falar com Animais: sempre preparada e conjurável com espaços; como Ritual, dura 8 horas. Inteligência, Sabedoria ou Carisma é o atributo de conjuração. Dupla Afinada: ao executar a ação Ajudar, você pode trocar de lugar com um aliado voluntário a 1,5 m, sem provocar Ataques de Oportunidade."),
    F("tyro_of_the_gauntlet", "Novato da Manopla (Tyro of the Gauntlet)", "origin", "hof", ORIGEM, "Reação para impedir que um aliado seja empurrado; Preparar dá Desvantagem ao próximo ataque contra você.",
      "Juntos como Um: quando um aliado a 1,5 m seria empurrado ou puxado, use a Reação para impedir. Vigilante: ao executar a ação Preparar, o próximo ataque contra você antes do seu próximo turno tem Desvantagem."),
    F("harper_agent", "Agente Harpista (Harper Agent)", "origin", "hof", ORIGEM, "Gíria de Ladrão, um instrumento e Ajuda a até 9 m.",
      "Você conhece Gíria de Ladrão e ganha proficiência com um instrumento musical. Melodia Distrativa: ao usar Ajudar no ataque de um aliado, o inimigo pode estar a até 9 m de você, desde que possa vê-lo ou ouvi-lo."),
    F("lords_alliance_agent", "Agente da Aliança dos Lordes (Lords' Alliance Agent)", "origin", "hof", ORIGEM, "Crítico dá Inspiração Heroica a um aliado; Vantagem contra quem fere aliado adjacente.",
      "Golpe Inspirador: uma vez por turno, ao acertar um Acerto Crítico, um aliado a 9 m sem Inspiração Heroica a ganha. Reafirmar a Honra: quando um inimigo fere um aliado a 1,5 m de você, você tem Vantagem no próximo ataque contra ele até o fim do seu próximo turno."),
    F("purple_dragon_rook", "Recruta do Dragão Púrpura (Purple Dragon Rook)", "origin", "hof", ORIGEM, "Perícia social e Grito de Guerra que dá Inspiração Heroica ao rolar Iniciativa.",
      "Suplicar: proficiência em Intuição, Atuação ou Persuasão. Grito de Guerra: ao rolar Iniciativa, até PB criaturas à sua vista a 9 m ganham Inspiração Heroica (1x por Descanso Longo)."),
    F("spellfire_spark", "Centelha de Fogo Mágico (Spellfire Spark)", "origin", "hof", ORIGEM, "Reduz 1d4 de dano mágico; Chama Sagrada como Ação Bônus.",
      "Absorção Mágica: uma vez por turno, ao sofrer dano de magia ou efeito mágico, reduza-o em 1d4. Chama do Fogo Mágico: você aprende Chama Sagrada (INT, SAB ou CAR) e pode conjurá-la como Ação Bônus PB vezes por Descanso Longo."),
    F("zhentarim_ruffian", "Brutamontes Zhentarim (Zhentarim Ruffian)", "origin", "hof", ORIGEM, "Rola o dano de Ataques de Oportunidade duas vezes; gasta Inspiração para dar Vantagem na Iniciativa.",
      "Explorar a Brecha: ao rolar dano de Ataque de Oportunidade, role duas vezes e use qualquer resultado. Família em Primeiro Lugar: ao rolar Iniciativa com Inspiração Heroica, gaste-a para dar Vantagem na Iniciativa a você e aos aliados."),
    // Astarion
    F("tireless_reveler", "Folião Incansável (Tireless Reveler)", "origin", "abh", ORIGEM, "Quando um aliado gasta Inspiração Heroica, você pode ganhar a sua (PB vezes por Descanso).",
      "Quando um aliado a até 18 m gasta Inspiração Heroica, você pode ganhar Inspiração Heroica se não tiver. Usos iguais ao Bônus de Proficiência por Descanso Curto ou Longo."),
    F("vampires_plaything", "Brinquedo do Vampiro (Vampire's Plaything)", "origin", "abh", ORIGEM, "Cria Poção de Cura ou Antitoxina; Disparada ou Desengajar como Ação Bônus.",
      "Decantação: após um Descanso Longo, cria uma Poção de Cura ou Antitoxina num frasco vazio, que evapora no Descanso Longo seguinte. Retirada Oportuna: Disparada ou Desengajar como Ação Bônus, PB vezes por Descanso Longo. Conexão Vampírica: o Mestre decide o destino do seu antigo mestre vampiro, que pode falar com você telepaticamente no mesmo plano."),
    F("vampire_hunter", "Caçador de Vampiros (Vampire Hunter)", "origin", "abh", ORIGEM, "Vantagem para escapar de amarras; Reação reduz dano Necrótico em PB×d6.",
      "Fuga Hábil: Vantagem em testes para escapar de amarras não mágicas ou da condição Agarrado. Proteção Vital: como Reação, reduza dano Necrótico em um número de d6 igual ao seu Bônus de Proficiência (1x por Descanso Curto ou Longo)."),
    // Lorwyn
    F("child_of_the_sun", "Filho do Sol (Child of the Sun)", "origin", "lfl", ORIGEM, "Vantagem contra Cego para você e aliados próximos; Fogo das Fadas grátis.",
      "Olhos de Eirdu: você e aliados a 3 m têm Vantagem em salvaguardas contra Cego. Você aprende Fogo das Fadas e o conjura 1x por Descanso Longo sem espaço; dano não quebra a Concentração dessa conjuração. Inteligência, Sabedoria ou Carisma é o atributo de conjuração."),
    F("shadowmoor_hexer", "Enfeitiçador de Shadowmoor (Shadowmoor Hexer)", "origin", "lfl", ORIGEM, "Danação grátis; quem estiver amaldiçoado e acertar você sofre dano Psíquico.",
      "Danação sempre preparada, 1x por Descanso Longo sem espaço. Magia de Maldição: uma criatura sob sua Danação que acerte você sofre dano Psíquico igual ao seu Bônus de Proficiência (no máximo 1x por turno)."),
    // Ravenloft
    F("survivor", "Sobrevivente (Survivor)", "origin", "rhw", ORIGEM, "Rerrola Iniciativa de 9 ou menos; Reação soma PB contra Enfeitiçado ou Amedrontado.",
      "Hipervigilância: se o d20 da Iniciativa der 9 ou menos, role de novo e use o novo resultado. Firmeza: como Reação ao falhar numa salvaguarda contra Enfeitiçado ou Amedrontado, some seu Bônus de Proficiência (1x por Descanso Longo)."),
    F("sharp_eye", "Olho Afiado (Sharp Eye)", "origin", "rhw", ORIGEM, "Vantagem nos testes de Procurar e Estudar (PB vezes por Descanso Longo).",
      "Nas ações Procurar ou Estudar, você tem Vantagem no teste de atributo. Usos iguais ao Bônus de Proficiência por Descanso Longo; uma falha não gasta uso."),
    // Dons Sombrios (Ravenloft)
    F("aberrant_anatomy", "Anatomia Aberrante (Aberrant Anatomy)", "dark_gift", "rhw", DOM, "Prende o fôlego por 1 hora; Especialização em Percepção e Percepção às Cegas 4,5 m.",
      "Sem Fôlego: prende a respiração por 1 hora. Percepção Extrassensorial: proficiência e Especialização em Percepção, e Percepção às Cegas de 4,5 m. Carne Distorcida (gatilho): ao tirar 1 natural num Teste de d20, faça salvaguarda de Constituição (CD 13 + PB) ou fique Atordoado até o fim do seu próximo turno."),
    F("echoing_soul", "Alma Ecoante (Echoing Soul)", "dark_gift", "rhw", DOM, "Duas perícias, uma Especialização trocável e um idioma.",
      "Destreza Canalizada: proficiência em duas perícias e Especialização em uma perícia proficiente (troca num Descanso Longo). Línguas Inerentes: um idioma a mais. Ecos Intrusivos (gatilho): ao tirar 1 natural num Teste de d20, salvaguarda de Constituição (CD 13 + PB) ou fica Incapacitado até o fim do próximo turno, com o Deslocamento à metade."),
    F("gathered_whispers", "Sussurros Reunidos (Gathered Whispers)", "dark_gift", "rhw", DOM, "Mensagem e Augúrio; Reação soma PB à CA.",
      "Sussurros Espirituais: você aprende Mensagem (sem componente Material) e tem Augúrio sempre preparado, 1x por Descanso Longo sem espaço nem componentes. Grito Sobrenatural: ao ser atingido, Reação para somar o Bônus de Proficiência à CA contra aquele ataque (PB vezes por Descanso Longo). Vozes do Além (gatilho): ao tirar 1 natural, salvaguarda de Sabedoria (CD 13 + PB) ou fica Surdo até o fim do próximo turno, com Desvantagem em testes e ataques."),
    F("living_shadow", "Sombra Viva (Living Shadow)", "dark_gift", "rhw", DOM, "Mãos Mágicas sem componentes; +3 m de alcance corpo a corpo (PB vezes por Descanso Longo).",
      "Sombra Agarradora: você aprende Mãos Mágicas, sem componentes. Golpe Estendido: num ataque corpo a corpo, aumente o alcance em 3 m (PB vezes por Descanso Longo). Vontade Sinistra (gatilho): ao tirar 1 natural, salvaguarda de Sabedoria (CD 13 + PB) ou fica Incapacitado até o início do próximo turno e rola 1d8 na tabela da Vontade da Sombra."),
    F("mist_walker", "Andarilho da Névoa (Mist Walker)", "dark_gift", "rhw", DOM, "Viaja entre domínios; Reação para teleportar 4,5 m (PB vezes por Descanso Longo).",
      "Viajante dos Domínios: você conta como tendo um talismã da Névoa de um domínio que conhece. Passo na Névoa: ao sofrer dano ou falhar ao escapar de Agarrado ou Contido, Reação para teleportar até 4,5 m (PB vezes por Descanso Longo). Raízes Envenenadas: depois de um Descanso Longo num lugar, cada Descanso Curto num raio de 16 km exige salvaguarda de Constituição (CD 13 + PB), ou o descanso não tem efeito."),
    F("second_skin", "Segunda Pele (Second Skin)", "dark_gift", "rhw", DOM, "Alterar-se sem Concentração 1x por Descanso Longo; transformação involuntária por um gatilho.",
      "Forma Alternativa: Alterar-se sempre preparada, 1x por Descanso Longo sem espaço nem componentes, sem Concentração. Mudança Involuntária: role 1d6 para o seu gatilho (fase da lua, perfume de flor, sinos, melodia, prata na pele ou alguém parecido). Depois do gatilho, faça salvaguarda de Carisma (CD 13 + PB) no início do próximo turno ou se transforma; se a Forma Alternativa já foi usada, fica Atordoado até o próximo turno."),
    F("symbiotic_being", "Ser Simbiótico (Symbiotic Being)", "dark_gift", "rhw", DOM, "Uma perícia e um idioma; Reação para somar um Dado de Vida a uma salvaguarda.",
      "Existência Entrelaçada: o simbionte não pode ser alvo, morre e revive com você. Segunda Mente: proficiência numa perícia (Arcanismo, Enganação, História, Intimidação, Intuição, Investigação, Natureza, Religião, Percepção ou Persuasão) e um idioma. Simbiose Sustentada: ao falhar numa salvaguarda, Reação para gastar um Dado de Vida e somar o resultado (PB vezes por Descanso Longo). Agenda Simbiótica (gatilho): ao tirar 1 natural, salvaguarda de Carisma (CD 13 + PB) ou fica Enfeitiçado por 1d12 horas, obedecendo ao simbionte."),
    F("touch_of_death", "Toque da Morte (Touch of Death)", "dark_gift", "rhw", DOM, "Toque Necrótico sem componentes, que ignora Resistência; Desvantagem em salvaguardas contra a morte.",
      "Toque Mortal: você aprende Toque Necrótico, sem componentes, e o dano Necrótico dele ignora Resistência. Atração da Sepultura: você tem Desvantagem em salvaguardas contra a morte."),
    F("watchers", "Observadores (Watchers)", "dark_gift", "rhw", DOM, "Sentido Feral e Falar com Animais grátis; +1d4 na ação Procurar.",
      "Olhos Emprestados: Sentido Feral e Falar com Animais sempre preparadas, cada uma 1x por Descanso Longo sem espaço. Suspeita Aguçada: na ação Procurar, some 1d4 ao teste. Observadores Incessantes: Desvantagem em salvaguardas contra Vidência. Gatilho: ao tirar 1 natural, salvaguarda de Sabedoria (CD 13 + PB) ou tem Desvantagem em Testes de d20 por 1 minuto (repete no fim de cada turno)."),
    // Pactos Planares (D&D Beyond Drops)
    F("fey_pact", "Pacto Feérico (Fey Pact)", "planar_pact", "drop2605", "Não ter outro talento de Pacto Planar", "Silvestre, Natureza, Arte Druídica e um truque; rerrola um teste de Enganação ou Persuasão.",
      "Elo Feérico: você fala Silvestre (ou outro idioma) e tem proficiência em Natureza. Truques Feéricos: Arte Druídica e um truque de Adivinhação ou Encantamento (INT, SAB ou CAR). Palavras de Mel: ao falhar num teste de Carisma (Enganação ou Persuasão), role de novo; depois de transformar uma falha em sucesso, só no próximo Descanso Longo."),
    F("infernal_pact", "Pacto Infernal (Infernal Pact)", "planar_pact", "drop2605", "Não ter outro talento de Pacto Planar", "Resistência a Ígneo ou Venenoso, Visão no Escuro de 9 m e Enganação.",
      "Resistência Infernal: Resistência a dano Ígneo ou Venenoso. Visão Infernal: Visão no Escuro de 9 m, que enxerga através de Escuridão mágica. Língua de Prata: proficiência em Enganação."),
    F("shadow_pact", "Pacto Sombrio (Shadow Pact)", "planar_pact", "drop2610", "Não ter outro talento de Pacto Planar", "Visão no Escuro de 18 m (ou +9 m), rerrola 1 em curas na penumbra e Manto de Sombras.",
      "Visão no Escuro de 18 m (ou +9 m se já tiver). Sangue Sombrio: em Penumbra ou Escuridão, rerrole 1 nos dados de cura. Manto de Sombras: Ação Bônus para irradiar Penumbra numa Emanação de 1,5 m por 1 minuto (1x por Descanso Curto ou Longo)."),
    F("upper_planes_pact", "Pacto dos Planos Superiores (Upper Planes Pact)", "planar_pact", "drop2611", "Não ter outro talento de Pacto Planar", "Religião, Resistência a Radiante e Detectar o Bem e o Mal grátis.",
      "Saber Celestial: proficiência em Religião. Resistência Celestial: Resistência a dano Radiante. Detectar o Bem e o Mal sempre preparada, 1x sem espaço por Descanso Curto ou Longo (INT, SAB ou CAR)."),
    F("elysium_diplomat", "Diplomata do Elísio (Elysium Diplomat)", "general", "drop2611", "Nível 4+; talento Pacto dos Planos Superiores", "+1 em INT, SAB ou CAR; dois idiomas; Persuasão contra Hostis; Reação para recuar.",
      "Aumente INT, SAB ou CAR em 1 (máximo 20). Dois idiomas a mais. Calma Divina: a atitude Hostil não impõe Desvantagem à sua Persuasão. Retirada Rápida: quando um inimigo termina o turno a 1,5 m, Reação para mover metade do Deslocamento sem Ataques de Oportunidade."),
    F("fey_sentinel", "Sentinela Feérica (Fey Sentinel)", "general", "drop2605", "Nível 4+; talento Pacto Feérico", "+1 em INT, SAB ou CAR; fica Invisível ao ser errado; teleporte na Disparada; Emaranhar.",
      "Aumente INT, SAB ou CAR em 1 (máximo 20). Alvo Evanescente: quando um inimigo erra você, Reação para ficar Invisível até seu próximo turno ou até atacar ou conjurar (1x por Descanso Longo). Passo Feérico: na Disparada, pode teleportar até metade do Deslocamento em vez de mover. Raízes da Natureza: Emaranhar (e no nível 5 Crescimento de Plantas) sempre preparadas, 1x por Descanso Longo sem espaço."),
    F("fey_tormentor", "Atormentador Feérico (Fey Tormentor)", "general", "drop2608", "Nível 4+; talento Pacto Feérico", "+1 em INT, SAB ou CAR; Distorção do Tempo Feérico; Danação grátis.",
      "Aumente INT, SAB ou CAR em 1 (máximo 20). Distorção do Tempo Feérico: Ação Bônus contra até três criaturas a 18 m; salvaguarda de Sabedoria ou −3 m de Deslocamento e −2 de CA até o fim do seu próximo turno (1x por Descanso Longo). Danação da Bruxa: Danação (e no nível 5 Rogar Maldição) sempre preparadas, 1x por Descanso Longo sem espaço."),
    F("infernal_bulwark", "Baluarte Infernal (Infernal Bulwark)", "general", "drop2605", "Nível 4+; talento Pacto Infernal", "+1 em CON ou CAR; CA 10 + DES + atributo sem armadura; Armadura de Agathys de fogo; dano Ígneo ao passar em salvaguarda.",
      "Aumente CON ou CAR em 1 (máximo 20). Carne Diabólica: sem armadura nem escudo, CA = 10 + DES + modificador do atributo aumentado. Proteção Infernal: Armadura de Agathys sempre preparada; 1x por Descanso Longo sem espaço, como magia de 2º círculo e com dano Ígneo (Carisma). Surto Vingativo: ao passar numa salvaguarda forçada por uma criatura a 18 m, Reação para causar 1d10 de dano Ígneo (PB vezes por Descanso Longo)."),
    F("infernal_dragoon", "Dragão Infernal (Infernal Dragoon)", "general", "drop2605", "Nível 4+; talento Pacto Infernal", "+1 em CON ou CAR; aura que Amedronta; +2 num Teste de d20; Arma Mágica de 8 horas.",
      "Aumente CON ou CAR em 1 (máximo 20). Aura Diabólica: ação de Magia, Emanação de 9 m; criaturas escolhidas fazem salvaguarda de Carisma ou ficam Amedrontadas até o fim do próximo turno delas. Favor do Diabo: +2 num Teste de d20 (1x por Descanso Longo). Fortalecimento Diabólico: Arma Mágica sempre preparada; 1x por Descanso Longo sem espaço, com duração de 8 horas."),
    F("shadow_trapper", "Caçador das Sombras (Shadow Trapper)", "general", "drop2610", "Nível 4+; talento Pacto Sombrio", "+1 em FOR ou SAB; Vantagem contra quem estiver no seu Manto de Sombras; dano Psíquico em quem você agarra.",
      "Aumente FOR ou SAB em 1 (máximo 20). Manto Perigoso: Vantagem em ataques contra criaturas na Emanação do seu Manto de Sombras. Abraço Pesaroso: uma criatura que você mantém Agarrada faz salvaguarda de Sabedoria no início do turno dela ou sofre 1d4 + modificador de dano Psíquico."),
    F("shadow_weaver", "Tecelão das Sombras (Shadow Weaver)", "general", "drop2610", "Nível 4+; talento Pacto Sombrio", "+1 em INT, SAB ou CAR; Escuridão grátis e manipulável.",
      "Aumente INT, SAB ou CAR em 1 (máximo 20). Criar Sombra: Escuridão sempre preparada, 1x por Descanso Longo sem espaço. Manipular Sombra: Ação Bônus para mudar o raio da sua Escuridão em 1,5 m (entre 1,5 e 7,5 m) ou movê-la para até 18 m de você."),
    F("ysgardian_warrior", "Guerreiro de Ysgard (Ysgardian Warrior)", "general", "drop2611", "Nível 4+; talento Pacto dos Planos Superiores", "+1 em FOR, DES ou CON; ao ficar Sangrando, Vantagem e dano extra igual ao PB.",
      "Aumente FOR, DES ou CON em 1 (máximo 20). Espírito de Ysgard: ao ficar Sangrando, você tem Vantagem no próximo ataque até o fim do seu próximo turno e, se acertar, causa dano extra igual ao Bônus de Proficiência (1x por Descanso Curto ou Longo)."),
    // Arcanos Libertos
    F("arcane_infiltrator", "Infiltrador Arcano (Arcane Infiltrator)", "origin", "au", ORIGEM, "Truque Amigos; Esquivar como Ação Bônus (PB vezes por Descanso Longo).",
      "Você aprende o truque Amigos (INT, SAB ou CAR). Distração Astuta: Esquivar como Ação Bônus, PB vezes por Descanso Longo."),
    F("arcane_eloquence", "Eloquência Arcana (Arcane Eloquence)", "origin", "au", ORIGEM, "Zombaria Perversa; +1d4 em Enganação, Intimidação e Persuasão.",
      "Você aprende Zombaria Perversa (INT, SAB ou CAR). Lábia: some 1d4 a testes de Carisma (Enganação, Intimidação ou Persuasão)."),
    F("transmuted_anatomy", "Anatomia Transmutada (Transmuted Anatomy)", "origin", "au", ORIGEM, "+1,5 m de Deslocamento; Vantagem contra metamorfose forçada; +1d4 em salvaguarda de CON.",
      "Seu Deslocamento aumenta em 1,5 m. Anatomia Resiliente: Vantagem em salvaguardas contra mudança de forma forçada e, como Reação, some 1d4 a uma salvaguarda de Constituição que falhou (PB vezes por Descanso Longo)."),
    F("arcane_undertaker", "Coveiro Arcano (Arcane Undertaker)", "origin", "au", ORIGEM, "Truque de Necromancia; +1d4 em História e Medicina; Inspiração Heroica ao estabilizar alguém.",
      "Você aprende um truque de Necromancia de Clérigo ou Mago. Conhecimento dos Mortos: some 1d4 a testes de Inteligência (História) ou Sabedoria (Medicina). Compreensão da Morte: ao Ajudar a estabilizar uma criatura com 0 PV, ganha Inspiração Heroica (1x por Descanso Longo)."),
    F("arcane_overload", "Sobrecarga Arcana (Arcane Overload)", "origin", "au", ORIGEM, "Raio de Fogo; soma PB ao dano de uma magia de Evocação (1x por Descanso Longo).",
      "Você aprende Raio de Fogo (INT, SAB ou CAR). Surto de Poder: some o Bônus de Proficiência a uma jogada de dano de magia de Evocação (1x por Descanso Longo)."),
    F("familiar_friend", "Amigo Familiar (Familiar Friend)", "origin", "au", ORIGEM, "Convocar Familiar grátis, familiar mais resistente e Vantagem com ele por perto.",
      "Convocar Familiar sempre preparada, 1x por Descanso Longo sem espaço nem componentes Materiais. Familiar Fortificado: o familiar ganha PV máximos e atuais iguais a 2 × seu nível. Amigo Prestativo: com o familiar a 1,5 m, Vantagem num teste de perícia proficiente (PB vezes por Descanso Longo)."),
    F("portal_jumper", "Saltador de Portais (Portal Jumper)", "origin", "au", ORIGEM, "Resistência a Necrótico, Psíquico ou Radiante; teleporte de 4,5 m gastando movimento.",
      "Resistência a dano Necrótico, Psíquico ou Radiante (à escolha). Passo de Portal: gaste 4,5 m de movimento para teleportar até 4,5 m (PB vezes por Descanso Longo, 1x por turno)."),
    F("arcane_artist", "Artista Arcano (Arcane Artist)", "origin", "au", ORIGEM, "Ilusão Menor; magia de Ilusão dá Inspiração Heroica a um aliado.",
      "Você aprende Ilusão Menor (INT, SAB ou CAR). Magia Inspiradora: ao conjurar uma magia de Ilusão, um aliado a 9 m que o veja ganha Inspiração Heroica (1x por Descanso Longo)."),
    F("arcane_omens", "Presságios Arcanos (Arcane Omens)", "origin", "au", ORIGEM, "Orientação; Reação soma 1d4 a uma salvaguarda (PB vezes por Descanso Longo).",
      "Você aprende Orientação (INT, SAB ou CAR). Premonição Útil: como Reação, some 1d4 a uma salvaguarda sua ou de uma criatura a 9 m (PB vezes por Descanso Longo)."),
    F("arcane_safeguard", "Salvaguarda Arcana (Arcane Safeguard)", "origin", "au", ORIGEM, "Resistência como Ação Bônus; Ajudar dá PV temporários.",
      "Você aprende Resistência e pode conjurá-la como Ação Bônus PB vezes por Descanso Longo. Ajuda Protetora: ao Ajudar um aliado num teste, ele ganha PV temporários iguais ao seu Bônus de Proficiência.")
  ];
  novosTalentos.forEach(f => { if (!D.feats.some(x => x.id === f.id)) D.feats.push(f); });
  const DONS_SOMBRIOS = novosTalentos.filter(f => f.type === "dark_gift").map(f => f.id);
  const PACTOS = novosTalentos.filter(f => f.type === "planar_pact").map(f => f.id);

  /* ---------------------------------------------------- ANTECEDENTES */
  const B = (id, name, source, abilityOptions, feat, featName, skills, tools, equipmentDesc, extra) =>
    Object.assign({ id, name, source, abilityOptions, feat, featName, skills, tools: [tools], equipmentDesc: equipmentDesc + " Ou 50 PO.", startingGold: 50 }, extra || {});
  const ART = "Um tipo de Ferramentas de Artesão";
  const JOGO = "Um tipo de Conjunto de Jogos";
  const escolhaDom = (padrao) => ({ featChoice: true, featOptions: [padrao, ...DONS_SOMBRIOS].filter((v, i, a) => a.indexOf(v) === i) });
  const novosAntecedentes = [
    // Eberron
    B("aberrant_heir", "Herdeiro Aberrante (Aberrant Heir)", "efa", ["str", "con", "cha"], "aberrant_dragonmark", "Marca do Dragão Aberrante", ["history", "intimidation"], "Kit de Disfarce", "Adaga, Kit de Disfarce, Fantasia, Roupas de Viajante, 16 PO."),
    B("archaeologist", "Arqueólogo (Archaeologist)", "efa", ["dex", "int", "wis"], "skilled", "Habilidoso", ["history", "survival"], "Ferramentas de Cartógrafo", "Ferramentas de Cartógrafo, Lanterna Furta-fogo, Mapa, Estojo de Mapas, Pá, Barraca, Roupas de Viajante, 17 PO."),
    B("house_agent", "Agente de Casa (House Agent)", "efa", ["str", "int", "cha"], "lucky", "Sortudo", ["investigation", "persuasion"], ART, "Ferramentas de Artesão, Roupas Finas, 20 PO."),
    B("house_cannith_heir", "Herdeiro da Casa Cannith (House Cannith Heir)", "efa", ["str", "dex", "int"], "mark_of_making", "Marca da Criação", ["investigation", "sleight_of_hand"], ART, "Ferramentas de Artesão, Pé de Cabra, Roupas Finas, 2 Bolsas, 17 PO."),
    B("house_deneith_heir", "Herdeiro da Casa Deneith (House Deneith Heir)", "efa", ["str", "con", "wis"], "mark_of_sentinel", "Marca da Sentinela", ["insight", "perception"], JOGO, "Lança, Arco Curto, 20 Flechas, Conjunto de Jogos, Roupas Finas, Kit de Primeiros Socorros, Aljava, 1 PO."),
    B("house_ghallanda_heir", "Herdeiro da Casa Ghallanda (House Ghallanda Heir)", "efa", ["dex", "wis", "cha"], "mark_of_hospitality", "Marca da Hospitalidade", ["insight", "persuasion"], "Utensílios de Cozinheiro", "Utensílios de Cozinheiro, Roupas Finas, Panela de Ferro, Lamparina, Óleo (5 frascos), Perfume, 26 PO."),
    B("house_jorasco_heir", "Herdeiro da Casa Jorasco (House Jorasco Heir)", "efa", ["dex", "con", "wis"], "mark_of_healing", "Marca da Cura", ["medicine", "stealth"], "Kit de Herbalismo", "Kit de Herbalismo, Roupas Finas, Kit de Primeiros Socorros, 25 PO."),
    B("house_kundarak_heir", "Herdeiro da Casa Kundarak (House Kundarak Heir)", "efa", ["str", "con", "int"], "mark_of_warding", "Marca da Proteção", ["arcana", "investigation"], "Ferramentas de Ladrão", "Ferramentas de Ladrão, Roupas Finas, 10 PO."),
    B("house_lyrandar_heir", "Herdeiro da Casa Lyrandar (House Lyrandar Heir)", "efa", ["str", "dex", "cha"], "mark_of_storm", "Marca da Tempestade", ["acrobatics", "nature"], "Ferramentas de Navegador", "Ferramentas de Navegador, Roupas Finas, 10 PO."),
    B("house_medani_heir", "Herdeiro da Casa Medani (House Medani Heir)", "efa", ["dex", "int", "wis"], "mark_of_detection", "Marca da Detecção", ["insight", "investigation"], "Kit de Disfarce", "Kit de Disfarce, Roupas Finas, 10 PO."),
    B("house_orien_heir", "Herdeiro da Casa Orien (House Orien Heir)", "efa", ["dex", "con", "int"], "mark_of_passage", "Marca da Passagem", ["acrobatics", "athletics"], "Ferramentas de Cartógrafo", "Ferramentas de Cartógrafo, Roupas Finas, Mapa, Estojo de Mapas, 18 PO."),
    B("house_phiarlan_heir", "Herdeiro da Casa Phiarlan (House Phiarlan Heir)", "efa", ["dex", "wis", "cha"], "mark_of_shadow", "Marca da Sombra", ["deception", "stealth"], "Kit de Disfarce", "Kit de Disfarce, Roupas Finas, 10 PO."),
    B("house_sivis_heir", "Herdeiro da Casa Sivis (House Sivis Heir)", "efa", ["int", "wis", "cha"], "mark_of_scribing", "Marca da Escrita", ["history", "perception"], "Suprimentos de Calígrafo", "Suprimentos de Calígrafo, Roupas Finas, Tinta, 5 Penas, Papel (30 folhas), Pergaminho (9 folhas), 8 PO."),
    B("house_tharashk_heir", "Herdeiro da Casa Tharashk (House Tharashk Heir)", "efa", ["con", "int", "wis"], "mark_of_finding", "Marca da Descoberta", ["perception", "survival"], JOGO, "Conjunto de Jogos, Kit de Escalada, Roupas Finas, Armadilha de Caça, Algemas, 2 PO."),
    B("house_thuranni_heir", "Herdeiro da Casa Thuranni (House Thuranni Heir)", "efa", ["dex", "int", "cha"], "mark_of_shadow", "Marca da Sombra", ["performance", "stealth"], "Um Instrumento Musical", "Instrumento Musical, Fantasia, Roupas Finas, 13 PO."),
    B("house_vadalis_heir", "Herdeiro da Casa Vadalis (House Vadalis Heir)", "efa", ["con", "wis", "cha"], "mark_of_handling", "Marca do Adestramento", ["animal_handling", "nature"], "Kit de Herbalismo", "Kit de Herbalismo, Roupas Finas, Rede, 29 PO."),
    B("inquisitive", "Inquiridor (Inquisitive)", "efa", ["con", "int", "cha"], "alert", "Alerta", ["insight", "investigation"], "Ferramentas de Ladrão", "Ferramentas de Ladrão, Lanterna Furta-fogo, Pé de Cabra, Óleo (10 frascos), Roupas de Viajante, 10 PO."),
    // Heróis de Faerûn
    B("chondathan_freebooter", "Bucaneiro Chondathano (Chondathan Freebooter)", "hof", ["str", "dex", "wis"], "skilled", "Habilidoso", ["athletics", "sleight_of_hand"], "Ferramentas de Tecelão", "Adaga, Ferramentas de Tecelão, Mochila, Esferas de Metal, Cesto, Saco de Dormir, Balde, Rações (3 dias), Corda, Apito, Roupas de Viajante, 38 PO."),
    B("dead_magic_dweller", "Habitante da Magia Morta (Dead Magic Dweller)", "hof", ["str", "con", "wis"], "healer", "Curandeiro", ["medicine", "survival"], "Ferramentas de Coureiro", "Clava Grande, Ferramentas de Coureiro, Saco de Dormir, Cobertor, Kit de Primeiros Socorros, Vara, Rações (3 dias), Barraca, Pederneira, 5 Tochas, Roupas de Viajante, Odre, 32 PO."),
    B("dragon_cultist", "Cultista do Dragão (Dragon Cultist)", "hof", ["dex", "con", "int"], "cult_of_the_dragon_initiate", "Iniciado do Culto do Dragão", ["deception", "stealth"], "Suprimentos de Calígrafo", "Suprimentos de Calígrafo, Adaga, Garrafa de Vidro, Lamparina, Algemas, Óleo (5 frascos), 2 Bolsas, Túnica, Corda, 30 PO."),
    B("emerald_enclave_caretaker", "Zelador do Enclave Esmeralda (Emerald Enclave Caretaker)", "hof", ["con", "int", "wis"], "emerald_enclave_fledgling", "Novato do Enclave Esmeralda", ["nature", "survival"], "Kit de Herbalismo", "Arco Curto, 20 Flechas, Kit de Herbalismo, Saco de Dormir, Cobertor, Bolsa, Barraca, Roupas de Viajante, 13 PO."),
    B("flaming_fist_mercenary", "Mercenário do Punho Flamejante (Flaming Fist Mercenary)", "hof", ["str", "con", "cha"], "tough", "Duro de Matar", ["intimidation", "perception"], "Ferramentas de Ferreiro", "Maça, Ferramentas de Ferreiro, Roupas Finas, Algemas, Aríete Portátil, 4 PO."),
    B("genie_touched", "Tocado por Gênio (Genie Touched)", "hof", ["dex", "wis", "cha"], "magic_initiate_wizard", "Iniciado em Magia (Mago)", ["perception", "persuasion"], "Ferramentas de Vidreiro", "Martelo Leve, Ferramentas de Vidreiro, Roupas Finas, Lamparina, Óleo (3 frascos), Odre, 2 PO."),
    B("harper", "Harpista (Harper)", "hof", ["dex", "int", "cha"], "harper_agent", "Agente Harpista", ["performance", "sleight_of_hand"], "Kit de Disfarce", "Kit de Disfarce, Saco de Dormir, Fantasia, Gancho de Escalada, Corda, Roupas de Viajante, 14 PO."),
    B("ice_fisher", "Pescador do Gelo (Ice Fisher)", "hof", ["str", "dex", "con"], "alert", "Alerta", ["animal_handling", "athletics"], "Ferramentas de Entalhador", "Ferramentas de Entalhador, Cesto, Roldana, Balde, Corrente, Armadilha de Caça, Rede, Vara, Rações (3 dias), Corda, Roupas de Viajante, 32 PO."),
    B("knight_of_the_gauntlet", "Cavaleiro da Manopla (Knight of the Gauntlet)", "hof", ["str", "int", "wis"], "tyro_of_the_gauntlet", "Novato da Manopla", ["athletics", "medicine"], "Ferramentas de Ferreiro", "Lança, Ferramentas de Ferreiro, Lanterna Furta-fogo, Símbolo Sagrado, Algemas, Óleo (5 frascos), Pederneira, Roupas de Viajante, 9 PO."),
    B("lords_alliance_vassal", "Vassalo da Aliança dos Lordes (Lords' Alliance Vassal)", "hof", ["str", "int", "cha"], "lords_alliance_agent", "Agente da Aliança dos Lordes", ["insight", "persuasion"], "Suprimentos de Calígrafo", "2 Azagaias, Suprimentos de Calígrafo, Roupas Finas, Tinta, 5 Penas, Pergaminho (9 folhas), 13 PO."),
    B("moonwell_pilgrim", "Peregrino do Poço Lunar (Moonwell Pilgrim)", "hof", ["con", "wis", "cha"], "magic_initiate_druid", "Iniciado em Magia (Druida)", ["nature", "performance"], "Suprimentos de Pintor", "Bordão, Suprimentos de Pintor, Saco de Dormir, Sino, Bolsa, Túnica, Barbante, Roupas de Viajante, Odre, 34 PO."),
    B("mulhorandi_tomb_raider", "Saqueador de Tumbas Mulhorandi (Mulhorandi Tomb Raider)", "hof", ["dex", "con", "int"], "lucky", "Sortudo", ["investigation", "religion"], "Ferramentas de Pedreiro", "Adaga, Martelo Leve, Ferramentas de Pedreiro, Mochila, Saco de Dormir, Pé de Cabra, Escada, Vara, 2 Bolsas, Corda, Barbante, Pederneira, 5 Tochas, Roupas de Viajante, Odre, 26 PO."),
    B("mythalkeeper", "Guardião do Mythal (Mythalkeeper)", "hof", ["int", "wis", "cha"], "crafter", "Artesão", ["arcana", "history"], "Ferramentas de Joalheiro", "Bordão, Ferramentas de Joalheiro, Perfume, Bolsa, Túnica, Pá, Barbante, Odre, 16 PO."),
    B("purple_dragon_squire", "Escudeiro do Dragão Púrpura (Purple Dragon Squire)", "hof", ["str", "wis", "cha"], "purple_dragon_rook", "Recruta do Dragão Púrpura", ["animal_handling", "insight"], "Ferramentas de Navegador", "Lança, Ferramentas de Navegador, Roupas Finas, 9 PO."),
    B("rashemi_wanderer", "Andarilho Rashemita (Rashemi Wanderer)", "hof", ["str", "con", "cha"], "tough", "Duro de Matar", ["intimidation", "perception"], "Ferramentas de Cartógrafo", "Ferramentas de Cartógrafo, Mochila, Saco de Dormir, Lanterna Coberta, Óleo (3 frascos), Corda, Pederneira, Roupas de Viajante, Odre, 23 PO."),
    B("shadowmasters_exile", "Exilado dos Mestres das Sombras (Shadowmasters Exile)", "hof", ["dex", "int", "cha"], "savage_attacker", "Atacante Selvagem", ["acrobatics", "stealth"], "Ferramentas de Ladrão", "2 Adagas, Ferramentas de Ladrão, Estrepes, Fantasia, Gancho de Escalada, Cravos de Ferro, Espelho, 2 Bolsas, Corda, Roupas de Viajante, 3 PO."),
    B("spellfire_initiate", "Iniciado do Fogo Mágico (Spellfire Initiate)", "hof", ["con", "int", "cha"], "spellfire_spark", "Centelha de Fogo Mágico", ["arcana", "perception"], JOGO, "Conjunto de Jogos (o mesmo da proficiência), Foco Arcano (Cristal ou Varinha), 2 Bolsas, Roupas de Viajante, 36 PO."),
    B("zhentarim_mercenary", "Mercenário Zhentarim (Zhentarim Mercenary)", "hof", ["str", "dex", "cha"], "zhentarim_ruffian", "Brutamontes Zhentarim", ["intimidation", "perception"], "Kit de Falsificação", "Clava, Adaga, Kit de Falsificação, Roupas Finas, Lanterna Coberta, Óleo (3 frascos), 2 Bolsas, Barbante, Pederneira, 11 PO."),
    // Astarion
    B("carouser", "Farrista (Carouser)", "abh", ["dex", "int", "cha"], "tireless_reveler", "Folião Incansável", ["deception", "persuasion"], JOGO, "Adaga, Conjunto de Jogos, Roupas Finas, Garrafa de Vidro, Espelho, Perfume, Bolsa, Pederneira, 19 PO."),
    B("vampire_devotee", "Devoto Vampírico (Vampire Devotee)", "abh", ["str", "con", "cha"], "vampires_plaything", "Brinquedo do Vampiro", ["persuasion", "stealth"], "Utensílios de Cozinheiro", "Utensílios de Cozinheiro, Roupas Finas, 2 Garrafas de Vidro, Kit de Primeiros Socorros, Perfume, Lamparina, Óleo (3 frascos), Odre, 19 PO."),
    B("vampire_survivor", "Sobrevivente de Vampiro (Vampire Survivor)", "abh", ["dex", "con", "wis"], "vampire_hunter", "Caçador de Vampiros", ["insight", "religion"], "Ferramentas de Entalhador", "Ferramentas de Entalhador, Pé de Cabra, Lanterna Coberta, Símbolo Sagrado (relicário), Água Benta, Espelho, Óleo (3 frascos), Pederneira, Roupas de Viajante, Odre, 4 PO."),
    // Lorwyn
    B("lorwyn_expert", "Especialista de Lorwyn (Lorwyn Expert)", "lfl", ["str", "con", "wis"], "child_of_the_sun", "Filho do Sol", ["athletics", "nature"], "Ferramentas de Cartógrafo", "Bordão, Ferramentas de Cartógrafo, Mochila, Cesto, Pergaminho (4 folhas), Corda, Roupas de Viajante, 29 PO."),
    B("shadowmoor_expert", "Especialista de Shadowmoor (Shadowmoor Expert)", "lfl", ["dex", "int", "cha"], "shadowmoor_hexer", "Enfeitiçador de Shadowmoor", ["acrobatics", "deception"], "Ferramentas de Vidreiro", "Adaga, Ferramentas de Vidreiro, Mochila, Armadilha de Caça, Lamparina, Óleo (3 frascos), Roupas de Viajante, Odre, 8 PO."),
    // Pacto Planar (Drop de maio/2026)
    B("pact_seeker", "Buscador de Pactos (Pact Seeker)", "drop2605", ["con", "int", "cha"], "fey_pact", "Um talento de Pacto Planar à escolha", ["arcana", "persuasion"], "Suprimentos de Calígrafo", "Livro, Suprimentos de Calígrafo, Tinta, Pena, Pergaminho (10 folhas), Roupas de Viajante, 2 PO.",
      { featChoice: true, featOptions: PACTOS }),
    // Ravenloft
    B("haunted_one", "Assombrado (Haunted One)", "rhw", ["con", "wis", "cha"], "survivor", "Sobrevivente ou um Dom Sombrio", ["arcana", "survival"], JOGO, "Conjunto de Jogos, Pé de Cabra, Água Benta (1 frasco), Espelho, Óleo (2 frascos), Apito, Pederneira, Roupas de Viajante, 5 Tochas, Odre, 14 PO.", escolhaDom("survivor")),
    B("investigator", "Investigador (Investigator)", "rhw", ["int", "wis", "cha"], "sharp_eye", "Olho Afiado ou um Dom Sombrio", ["insight", "investigation"], "Kit de Disfarce", "Kit de Disfarce, Algemas, Pá, Roupas de Viajante, 3 Frascos, 16 PO.", escolhaDom("sharp_eye")),
    B("mist_wanderer", "Andarilho da Névoa (Mist Wanderer)", "rhw", ["dex", "con", "wis"], "mist_walker", "Um Dom Sombrio (Andarilho da Névoa é o sugerido)", ["survival", "stealth"], ART, "Ferramentas de Artesão, Lamparina, Óleo (5 frascos), Bolsa, Corda, Pederneira, Roupas de Viajante, 30 PO.", escolhaDom("mist_walker")),
    B("spirit_medium", "Médium Espiritual (Spirit Medium)", "rhw", ["con", "int", "wis"], "gathered_whispers", "Um Dom Sombrio (Sussurros Reunidos é o sugerido)", ["insight", "religion"], JOGO, "Adaga, Conjunto de Jogos, Cesto, Sino, 8 Velas, Tinta, Pena, Papel (5 folhas), Pederneira, Roupas de Viajante, 32 PO.", escolhaDom("gathered_whispers")),
    // Arcanos Libertos
    B("agent_of_the_ninth_quill", "Agente da Nona Pena (Agent of the Ninth Quill)", "au", ["dex", "int", "cha"], "arcane_infiltrator", "Infiltrador Arcano", ["arcana", "sleight_of_hand"], "Ferramentas de Ladrão", "Adaga, Martelo Leve, Ferramentas de Ladrão, Cravos de Ferro, Corda, Roupas de Viajante, 17 PO."),
    B("bejeweled_conclave_spy", "Espião do Conclave Joiado (Bejeweled Conclave Spy)", "au", ["dex", "wis", "cha"], "arcane_eloquence", "Eloquência Arcana", ["deception", "perception"], "Kit de Disfarce", "Kit de Disfarce, Roupas Finas, Perfume, 5 PO."),
    B("cosmic_dawn_experiment", "Experimento da Aurora Cósmica (Cosmic Dawn Experiment)", "au", ["str", "dex", "con"], "transmuted_anatomy", "Anatomia Transmutada", ["athletics", "survival"], ART, "Ferramentas de Artesão (as mesmas), Mochila, Túnica, Roupas de Viajante, 30 PO."),
    B("covenant_of_the_grave_recruit", "Recruta do Pacto da Sepultura (Covenant of the Grave Recruit)", "au", ["str", "int", "wis"], "arcane_undertaker", "Coveiro Arcano", ["history", "medicine"], "Kit de Herbalismo", "Adaga, Kit de Herbalismo, Livro (anatomia), Pá, 16 PO."),
    B("crucible_storm_chaser", "Caçador de Tempestades do Crisol (Crucible Storm Chaser)", "au", ["str", "con", "int"], "arcane_overload", "Sobrecarga Arcana", ["athletics", "nature"], "Ferramentas de Vidreiro", "Ferramentas de Vidreiro, Mochila, Corda, Roupas de Viajante, 15 PO."),
    B("familiar_trainer", "Treinador de Familiares (Familiar Trainer)", "au", ["con", "int", "wis"], "familiar_friend", "Amigo Familiar", ["animal_handling", "arcana"], JOGO, "Bordão, Conjunto de Jogos (o mesmo), Saco de Dormir, Sino, Barbante, Pederneira, Roupas de Viajante, Odre, 44 PO."),
    B("horizon_weaver_initiate", "Iniciado Tecelão do Horizonte (Horizon Weaver Initiate)", "au", ["dex", "con", "wis"], "portal_jumper", "Saltador de Portais", ["acrobatics", "survival"], "Ferramentas de Tecelão", "Arco Curto, 20 Flechas, Ferramentas de Tecelão, Mapa, Aljava, Corda, Roupas de Viajante, 18 PO."),
    B("phantasmic_circus_trouper", "Artista do Circo Fantasmagórico (Phantasmic Circus Trouper)", "au", ["dex", "con", "cha"], "arcane_artist", "Artista Arcano", ["deception", "performance"], "Kit de Disfarce", "Kit de Disfarce, Conjunto de Jogos, Fantasia, Espelho, Roupas de Viajante, 12 PO."),
    B("seer_apprentice", "Aprendiz de Vidente (Seer Apprentice)", "au", ["int", "wis", "cha"], "arcane_omens", "Presságios Arcanos", ["history", "insight"], "Ferramentas de Navegador", "Ferramentas de Navegador, 8 Velas, Tinta, Pena, Pergaminho (9 folhas), Bolsa, Pederneira, Roupas de Viajante, 11 PO."),
    B("ward_of_the_sheltering_hands", "Tutelado das Mãos Protetoras (Ward of the Sheltering Hands)", "au", ["con", "wis", "cha"], "arcane_safeguard", "Salvaguarda Arcana", ["insight", "medicine"], "Utensílios de Cozinheiro", "Utensílios de Cozinheiro, Cobertor, Kit de Primeiros Socorros, Lamparina, Óleo (3 frascos), Pederneira, Roupas de Viajante, Odre, 40 PO."),
    // Projeto Lamordia
    B("discredited_neural_tuner", "Sintonizador Neural Desacreditado (Discredited Neural Tuner)", "lam", ["str", "dex", "int"], "gathered_whispers", "Sussurros Reunidos ou um Dom Sombrio", ["medicine", "nature"], "Ferramentas de Funileiro", "Ferramentas de Funileiro (kit de engenheiro).", escolhaDom("gathered_whispers")),
    B("fabricated_mind", "Mente Fabricada (Fabricated Mind)", "lam", ["dex", "int", "cha"], "echoing_soul", "Alma Ecoante ou um Dom Sombrio", ["deception", "insight"], "Kit de Falsificação", "Kit de Falsificação, Roupas Finas, Tinta, 2 Penas, 3 Cravos de Ferro, 7 PO.", escolhaDom("echoing_soul")),
    B("mutated_commuter", "Passageiro Mutante (Mutated Commuter)", "lam", ["con", "wis", "cha"], "aberrant_anatomy", "Anatomia Aberrante ou um Dom Sombrio", ["arcana", "investigation"], JOGO, "Conjunto de Jogos, Livro (romance de terror), Cantil, Cadeado, Apito, Roupas de Viajante, 11 PO.", escolhaDom("aberrant_anatomy")),
    B("reconstructed_runaway", "Fugitivo Reconstruído (Reconstructed Runaway)", "lam", ["str", "con", "wis"], "symbiotic_being", "Ser Simbiótico ou um Dom Sombrio", ["athletics", "medicine"], "Ferramentas de Ferreiro", "Ferramentas de Ferreiro (de solda), Lanterna Furta-fogo, Estrepes, Corrente, Pé de Cabra, Gancho de Escalada, Óleo (3 frascos), 9 PO.", escolhaDom("symbiotic_being"))
  ];
  novosAntecedentes.forEach(b => { if (!D.backgrounds.some(x => x.id === b.id)) D.backgrounds.push(b); });
})(typeof DND5E_DATA !== "undefined" ? DND5E_DATA : null);
