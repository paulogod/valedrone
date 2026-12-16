/**
 * D&D 5.5 (2024) Character Creator & Sheet Engine
 * Vale Drone RPG • Baseado no Livro do Jogador Oficial (2024)
 * Suporte a Ficha 100% Editável, Itens Customizados, Multiclasse, Grimório Completo e Rolador de Dados
 */

// Estado Global do Personagem
let character = createBlankCharacter();
// Quando a pessoa mexeu na tela pela última vez e se uma ficha está sendo
// aberta agora: decidem se o salvamento carimba `editadoEm` (saveToLocalStorage).
let _interacaoUsuarioEm = 0;
let _digitacaoEm = 0;          // só campos de texto/seleção: "está preenchendo agora"
let _carregandoFicha = false;

/**
 * Estado inicial: ficha em branco. Nada de personagem de exemplo — todos os
 * campos começam vazios e o jogador preenche do zero. As únicas exceções são
 * estruturais: nível 1, modo de atributos (compra por pontos, que começa com
 * 8 em tudo) e os contadores zerados.
 */
function createBlankCharacter() {
  return {
    id: "char_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    schemaVersion: 2,
    appMode: "wizard", // 'wizard' ou 'sheet'
    name: "",
    playerName: "",
    class1: "none",
    level1: 1,
    class2: "none",
    level2: 1,
    species: "none",
    lineage: "none",

    // Talento de Origem extra do traço Versátil do Humano. Fica em campo
    // próprio porque não vem do antecedente: o Humano acumula os dois.
    humanOriginFeat: "none",

    // Talentos de Origem avulsos, adicionados à mão. Nem toda origem de
    // talento cabe nas duas regras acima: variantes de mesa, prêmios de
    // aventura e o Mestre que simplesmente concede um. Lista, e não campo
    // único, porque não há limite fixo para quantos podem vir.
    extraOriginFeats: [],
    background: "none",

    // Antecedente que deixa escolher (como o Pirata): perícias e talento de
    // Origem escolhidos pelo jogador. Os oficiais fechados não usam nada disso.
    backgroundSkills: [],
    backgroundFeat: "none",

    // Classe e espécie personalizadas: só nome e um texto livre. O jogador que
    // usa material caseiro escreve aqui o que a mesa combinou; o app não tenta
    // adivinhar mecânica nenhuma a partir disso.
    // Classe personalizada: o que a mesa combinou, nos mesmos termos que o app
    // já entende — dado de vida vira PV, habilidades entram na ficha no nível
    // em que forem ganhas e o tipo de conjurador puxa a tabela oficial de
    // espaços de magia. `spellLists` diz de quais listas ela tira magias.
    customClass1: { name: "", about: "", hitDie: 8, casterType: "none", casterAbility: "cha", spellLists: [], features: [] },
    customClass2: { name: "", about: "", hitDie: 8, casterType: "none", casterAbility: "cha", spellLists: [], features: [] },
    customSpecies: {
      name: "", about: "", size: "Médio", speed: 9, darkvision: 0,
      languages: "", weaponProfs: "", toolProfs: "", traits: []
    },
    alignment: "",
    xp: "",

    // Caderno da campanha (aba Campanha): o que o jogador anota na mesa.
    // As listas guardam objetos com `id` para os "abertos" sobreviverem ao redesenho.
    campanha: { nome: "", mestre: "", sessao: "", notas: "", aliados: [], npcs: [], locais: [], missoes: [] },
    heroicInspiration: false,

    // Idiomas
    languages: [],
    customLanguages: "",

    // Magias que um talento, o antecedente ou a espécie deixam conjurar uma vez
    // por Descanso Longo sem gastar espaço. Guarda só o que já foi usado.
    freeCasts: {},

    // Antecedente Customizado
    customBg: {
      name: "",
      feat: "magic_initiate_wizard",
      skill1: "arcana",
      skill2: "history",
      tool: "calligrapher_supplies",
      toolCustom: "",
      bonusMode: "+2/+1",
      bonusPrimary: "int",
      bonusSecondary: "con",
      bonusTertiary: "wis"
    },

    // Atributos
    abilityMode: "pointbuy", // 'pointbuy', 'standard', 'roll', 'manual'
    baseScores: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },

    // Como contar os Pontos de Vida dos níveis a partir do 2º:
    //   "average" — metade do dado + 1, o padrão do Livro do Jogador
    //   "max"     — dado cheio a cada nível (mesas que jogam com vida completa)
    //   "manual"  — o jogador digita o que rolou em cada nível
    // O 1º nível é sempre o dado cheio nas três: isso é regra, não opção.
    hpMode: "average",
    hpRolls: {},
    backgroundBonusMode: "+2/+1",
    backgroundBonuses: { primary: "none", secondary: "none", tertiary: "none" },

    // Subclasses & Talentos
    subclass1: "none",
    subclass2: "none",
    trainedSkills: [],
    expertSkills: [],
    selectedFeats: [],
    customFeats: [],
    // Marca de que os talentos personalizados desta ficha já foram passados
    // para a lista de escolhidos (ver mergeIntoBlankCharacter)
    customFeatsMigrados: true,
    customFeatures: [],

    // Escolhas exigidas por cada talento (atributo +1, magias, perícias, opções)
    featChoices: {},

    // Invocações Místicas do Bruxo: [{ id, escolha, magias }]. Repetíveis
    // aparecem uma vez por cópia, cada uma com a sua escolha.
    invocations: [],

    // Escolhas de características de classe (Ordem Divina, Metamagia,
    // Especialização...). Chave = id em DND5E_DATA.classChoices; valor = id da
    // opção ou lista de ids, conforme o tipo da escolha.
    classChoices: {},

    // Overrides da ficha oficial editável (campos digitados à mão pelo jogador)
    sheet: {},

    // Magias escolhidas no catálogo. Para quem tem grimório (Mago), é o que
    // está no grimório; `spellsPrepared` diz quais delas estão preparadas hoje.
    // Nas outras classes toda magia escolhida já é preparada.
    spellsKnown: [],
    spellsPrepared: [],
    spellSlotsExpended: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },

    // Armas cuja propriedade de maestria está ativa (ids). A maestria não é
    // automática: a classe define quantas o personagem consegue manter.
    activeMasteries: [],

    // Equipamentos, Armaduras & Itens Customizados
    equippedArmor: "none",
    equippedShield: "none",
    weapons: [],
    customItems: [],

    // Magias de regra da casa: mesmos campos das oficiais, guardadas na ficha
    // (não no catálogo) e reinjetadas em DND5E_DATA.spells a cada carga.
    customSpells: [],
    customAttacks: [],

    // Ajustes temporários de ataque: bônus de uma cena só (Bênção, Arma
    // Mágica, veneno na lâmina) que somam no acerto e no dano de todas as
    // armas e ataques personalizados enquanto estiverem ligados.
    tempAttackMods: [],
    // Magia em que o personagem está concentrado agora (id), marcada na Ficha Online
    concentracao: "",
    inventory: "",
    coins: { po: 0, pp: 0, pe: 0, pc: 0, pl: 0 },

    // Vitals de Combate
    currentHp: 0,
    // Os PV atuais já foram preenchidos uma vez? Até lá, a ficha nasce cheia.
    pvIniciado: false,
    tempHp: 0,
    // Dados de Vida já gastos, por tipo de dado ("d10": 2). Guardado assim
    // porque o multiclasse mistura dados diferentes e cada um se gasta e se
    // recupera por conta.
    hitDiceSpent: {},
    // Condições ativas: ids das que estão marcadas. A Exaustão é a única com
    // níveis, guardada à parte porque vai de 1 a 6.
    conditions: [],
    exhaustionLevel: 0,

    // Usos gastos de característica, por id ("fighter_uses": 1)
    featureUses: {},

    // Últimos acontecimentos de vida (dano, cura, temporários, descansos).
    // Serve para reconstruir o que houve na sessão — "levei 12, curei 7" é o
    // que se esquece primeiro quando a mesa acelera.
    hpLog: [],
    deathSaves: { succ1: false, succ2: false, succ3: false, fail1: false, fail2: false, fail3: false },

    // Biografia & Interpretação (em branco; o dado de cada campo sorteia)
    bio: {
      age: "", height: "", weight: "", eyes: "", skin: "", hair: "",
      personality: "", ideals: "", bonds: "", flaws: "", backstory: ""
    }
  };
}

/* ---------------------------------------------------------------------------
 * FICHA EM BRANCO
 * Enquanto o jogador não escolhe classe, espécie e antecedente, não existe nada
 * a calcular. Os três objetos abaixo entram no lugar dos dados do `data.js` e
 * fazem todo o cálculo rodar sem quebrar, com resultado vazio.
 * ------------------------------------------------------------------------- */

const EMPTY_CLASS = {
  id: "none", name: "", hitDie: 0, primaryAbility: [], savingThrows: [],
  armorProficiencies: [], weaponProficiencies: [], toolProficiencies: [],
  skillChoices: { count: 0, list: [] }, spellcasting: null,
  subclassLevel: 3, asiLevels: [], featuresByLevel: {}, subclasses: []
};

const EMPTY_SPECIES = {
  id: "none", name: "", speed: 0, size: "", darkvision: 0, traits: [], lineages: []
};

const EMPTY_BACKGROUND = {
  id: "none", name: "", abilityOptions: [], feat: null, featName: "",
  skills: [], tools: [], equipmentDesc: "", startingGold: 0, isCustom: false
};

/** Nada escolhido ainda: a ficha inteira fica vazia, pronta para preencher */
function isBlankSheet() {
  return character.class1 === "none" &&
         character.species === "none" &&
         character.background === "none";
}

/* Ligado por recalculateCharacter(); lido por syncOfField/syncOfCheck */
let _ofBlank = true;

/* Modificadores finais da última conta, para o painel de jogo reaproveitar */
let _ultimosMods = {};

// Inicialização ao carregar o DOM
document.addEventListener("DOMContentLoaded", () => {
  initUI();
  bindEvents();
  refreshSessionRestoreButton();
  syncWizardControls();
  populateDropdowns();
  recalculateCharacter();
  abrirFichaDoMestre();
  if (!_fichaDoMestre) restaurarModoDoApp();
  fitSheetToViewport();
  requestAnimationFrame(fitSheetToViewport);
  ajustarAlturaDaNav();
  window.addEventListener("resize", fitSheetToViewport);
  window.addEventListener("resize", ajustarAlturaDaNav);
  window.addEventListener("orientationchange", () => setTimeout(fitSheetToViewport, 150));
});

/* Classe e espécie "Personalizada" existem como entradas de verdade nas listas
   do jogo, sem mecânica alguma: assim todo `find(...)` espalhado pelo app acha
   o objeto e segue reto, em vez de precisar de um caso especial em cada conta.
   O nome e o texto que o jogador digita entram na hora de exibir, via
   resolveClassObj()/resolveSpeciesObj(), porque as duas classes (primária e
   multiclasse) compartilham a mesma entrada da lista. */
const CUSTOM_CLASS_ENTRY = {
  id: "custom", name: "⭐ Personalizada (Custom)", isCustom: true,
  hitDie: 8, primaryAbility: [], savingThrows: [],
  armorProficiencies: [], weaponProficiencies: [], toolProficiencies: [],
  skillChoices: { count: 0, list: [] }, spellcasting: null,
  subclassLevel: 99, asiLevels: [], featuresByLevel: {}, subclasses: []
};
const CUSTOM_SPECIES_ENTRY = {
  id: "custom", name: "⭐ Personalizada (Custom)", isCustom: true,
  speed: 9, size: "Médio", darkvision: 0, traits: [], lineages: []
};

function registerCustomOrigins() {
  if (!DND5E_DATA.classes.some(c => c.id === "custom")) DND5E_DATA.classes.unshift(CUSTOM_CLASS_ENTRY);
  if (!DND5E_DATA.species.some(s => s.id === "custom")) DND5E_DATA.species.unshift(CUSTOM_SPECIES_ENTRY);
}

/** Estado da classe personalizada de um slot (1 = primária, 2 = multiclasse) */
function customClassState(slot) {
  return (slot === 2 ? character.customClass2 : character.customClass1) || {};
}

/* As tabelas de truques e magias preparadas do conjurador personalizado são as
   oficiais: em vez de inventar números, empresta as da primeira classe do livro
   que conjura daquele mesmo jeito (completo, meio ou pacto). */
function tabelaOficialDeConjuracao(tipo) {
  const modelo = DND5E_DATA.classes.find(c => !c.isCustom && c.spellcasting && c.spellcasting.type === tipo);
  return modelo ? modelo.spellcasting : null;
}

/**
 * Guerreiro e Ladino não conjuram, mas o Cavaleiro Místico e o Trapaceiro
 * Arcano sim, a partir do 3º nível. A conjuração mora na subclasse
 * (`spellcasting` do data.js) e entra aqui na classe: assim capacidade,
 * espaços, CD e atributo de conjuração passam a valer sem caso especial.
 */
function comConjuracaoDaSubclasse(base, slot) {
  if (!base || base.spellcasting || !base.subclasses) return base;
  const subId = slot === 2 ? character.subclass2 : character.subclass1;
  const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
  const sub = base.subclasses.find(s => s.id === subId);
  if (!sub || !sub.spellcasting || nivel < (sub.spellcasting.fromLevel || 3)) return base;
  return { ...base, spellcasting: sub.spellcasting };
}

/**
 * Deslocamento extra das classes, com as condições do livro:
 * Movimento Rápido (Bárbaro 5) e Errante (Guardião 6) — +3 m sem armadura
 * pesada; Movimento sem Armadura (Monge) — cresce com o nível, sem armadura
 * nem escudo. Vale o nível na classe, seja primária ou multiclasse.
 */
function getClassSpeedBonus(armorObj, shieldObj) {
  const pesada = !!armorObj && armorObj.id !== "none" && /pesada|heavy/i.test(`${armorObj.type || ""} ${armorObj.category || ""} ${armorObj.name || ""}`);
  const semArmadura = !armorObj || armorObj.id === "none";
  const semEscudo = !shieldObj || shieldObj.id === "none" || !shieldObj.acBonus;
  let bonus = 0;
  if (classLevel("barbarian") >= 5 && !pesada) bonus += 3;
  if (classLevel("ranger") >= 6 && !pesada) bonus += 3;
  getActiveSubclassEffects().forEach(e => { if (e.speed) bonus += e.speed; });
  const monge = classLevel("monk");
  if (monge >= 2 && semArmadura && semEscudo) {
    bonus += monge >= 18 ? 9 : monge >= 14 ? 7.5 : monge >= 10 ? 6 : monge >= 6 ? 4.5 : 3;
  }
  return bonus;
}

/** Nível do personagem numa classe (soma primária e multiclasse se for a mesma) */
function classLevel(classId) {
  let n = 0;
  if (character.class1 === classId) n += character.level1 || 0;
  if (character.class2 && character.class2 !== "none" && character.class2 === classId) n += character.level2 || 0;
  return n;
}

/** Objeto de classe já com tudo o que o jogador preencheu no painel (slot 1 ou 2) */
function resolveClassObj(id, slot) {
  const base = DND5E_DATA.classes.find(c => c.id === id);
  if (!base || !base.isCustom) return comConjuracaoDaSubclasse(base, slot);
  const st = customClassState(slot);

  const featuresByLevel = {};
  (st.features || []).forEach(f => {
    const nivel = Math.min(20, Math.max(1, parseInt(f.level, 10) || 1));
    const texto = [f.name, f.desc].filter(t => (t || "").trim()).join(": ");
    if (!texto) return;
    if (!featuresByLevel[nivel]) featuresByLevel[nivel] = [];
    featuresByLevel[nivel].push(texto);
  });

  let spellcasting = null;
  if (st.casterType && st.casterType !== "none") {
    const modelo = tabelaOficialDeConjuracao(st.casterType);
    spellcasting = {
      type: st.casterType,
      ability: st.casterAbility || "cha",
      cantripsKnown: (modelo && modelo.cantripsKnown) || {},
      preparedSpells: (modelo && modelo.preparedSpells) || {}
    };
  }

  return {
    ...base,
    name: (st.name || "").trim() || "Classe Personalizada",
    about: (st.about || "").trim(),
    hitDie: parseInt(st.hitDie, 10) || 8,
    spellLists: st.spellLists || [],
    featuresByLevel,
    spellcasting
  };
}

/** Idem para a espécie: traços por nível, visão no escuro, idiomas, proficiências */
function resolveSpeciesObj(id) {
  const base = DND5E_DATA.species.find(s => s.id === id);
  if (!base || !base.isCustom) return base;
  const st = character.customSpecies || {};

  const darkvision = parseInt(st.darkvision, 10) || 0;
  const traits = [];
  if (darkvision > 0) {
    traits.push({ name: "Visão no Escuro", desc: `${darkvision} metros.`, level: 1 });
  }
  (st.traits || []).forEach(t => {
    const nome = (t.name || "").trim();
    const desc = (t.desc || "").trim();
    if (!nome && !desc) return;
    traits.push({ name: nome || "Traço", desc, level: Math.min(20, Math.max(1, parseInt(t.level, 10) || 1)) });
  });

  const listaDeTexto = (txt) => String(txt || "").split(",").map(x => x.trim()).filter(Boolean);

  return {
    ...base,
    name: (st.name || "").trim() || "Espécie Personalizada",
    about: (st.about || "").trim(),
    size: st.size || "Médio",
    speed: parseFloat(st.speed) || 9,
    darkvision,
    traits,
    languages: listaDeTexto(st.languages),
    weaponProficiencies: listaDeTexto(st.weaponProfs),
    armorProficiencies: listaDeTexto(st.weaponProfs),
    toolProficiencies: listaDeTexto(st.toolProfs)
  };
}

/**
 * Magias que a espécie concede, por nível de personagem. A chave com linhagem
 * ("elf:drow") vale antes da chave só da espécie.
 */
const SPECIES_SPELLS = {
  "elf:high_elf":     { fonte: "Alto Elfo", porNivel: { 3: ["detect_magic"], 5: ["misty_step"] } },
  "elf:wood_elf":     { fonte: "Elfo da Floresta", porNivel: { 1: ["druidcraft"], 3: ["passos_largos"], 5: ["pass_without_trace"] } },
  "elf:drow":         { fonte: "Drow", porNivel: { 1: ["dancing_lights"], 3: ["faerie_fire"], 5: ["darkness"] } },
  "tiefling:infernal": { fonte: "Legado Infernal", porNivel: { 1: ["fire_bolt"], 3: ["repreensao_diabolica"], 5: ["darkness"] } },
  "tiefling:abyssal": { fonte: "Legado Abissal", porNivel: { 1: ["poison_spray"], 3: ["raio_nauseante"], 5: ["hold_person"] } },
  "tiefling:cthonic": { fonte: "Legado Ctônico", porNivel: { 1: ["chill_touch"], 3: ["vitalidade_vazia"], 5: ["raio_do_enfraquecimento"] } },
  "gnome:forest_gnome": { fonte: "Gnomo do Bosque", porNivel: { 1: ["minor_illusion", "falar_com_animais"] } },
  "gnome:rock_gnome": { fonte: "Gnomo das Rochas", porNivel: { 1: ["prestidigitation", "mending"] } },
  "aasimar":          { fonte: "Aasimar", porNivel: { 1: ["light"] } }
};
/** Truques de traço da espécie que se somam às magias da linhagem */
const SPECIES_SPELLS_BASE = { tiefling: ["thaumaturgy"] };

/** Só os traços da espécie que o personagem já alcançou pelo nível total */
function traitsDaEspecieNoNivel(speciesObj, nivelTotal) {
  return (speciesObj.traits || []).filter(t => !t.level || t.level <= nivelTotal);
}

/* ------------------------------------------------------------ FONTES
 * Cada classe, subclasse, espécie, linhagem, antecedente, talento e magia
 * tem `source` (id de DND5E_DATA.sources). A lista de fontes já vem na ordem
 * dos menus: Livro do Jogador, Livro do Mestre, Manual dos Monstros e os
 * lançamentos seguintes por data; o playtest (UA) fica por último.
 */
function fonteObj(id) {
  return (DND5E_DATA.sources || []).find(s => s.id === (id || "phb24")) || null;
}

function ordemDaFonte(id) {
  const i = (DND5E_DATA.sources || []).findIndex(s => s.id === (id || "phb24"));
  return i < 0 ? 999 : i;
}

/** "Livro do Jogador (2024)", "Arcanos Libertos (set/2026)"... */
function nomeDaFonte(id) {
  const f = fonteObj(id);
  if (!f) return "";
  return `${f.name} (${f.data})${f.playtest ? " — material de playtest" : ""}`;
}

/** Linha "Fonte: ..." que fecha o texto do "i". */
function fonteHtml(obj, padrao) {
  const id = (obj && obj.source) || padrao || "phb24";
  const f = fonteObj(id);
  if (!f) return "";
  const titulo = f.en && f.en !== f.name ? ` title="${f.en}"` : "";
  return `<p class="fonte-livro"${titulo}><i class="fa-solid fa-book"></i> Fonte: ${nomeDaFonte(id)}${obj && obj.page ? `, p. ${obj.page}` : ""}</p>`;
}

/**
 * Preenche um <select> agrupando as opções por livro (<optgroup>), na ordem
 * das fontes. `rotulo(item)` dá o texto; `primeiro` são opções soltas no topo.
 */
function preencherSelectPorFonte(select, itens, rotulo, primeiro) {
  if (!select) return;
  select.innerHTML = primeiro || "";
  const grupos = new Map();
  itens.forEach(item => {
    const id = item.source || "phb24";
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(item);
  });
  [...grupos.keys()].sort((a, b) => ordemDaFonte(a) - ordemDaFonte(b)).forEach(id => {
    const og = document.createElement("optgroup");
    og.label = nomeDaFonte(id) || id;
    grupos.get(id).forEach(item => {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = rotulo(item);
      og.appendChild(opt);
    });
    select.appendChild(og);
  });
}

/** Mesmo agrupamento, em HTML, para os seletores montados por template. */
function opcoesPorFonteHtml(itens, selecionado, rotulo) {
  const grupos = new Map();
  itens.forEach(item => {
    const id = item.source || "phb24";
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(item);
  });
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  return [...grupos.keys()].sort((a, b) => ordemDaFonte(a) - ordemDaFonte(b)).map(id =>
    `<optgroup label="${esc(nomeDaFonte(id) || id)}">${grupos.get(id).map(item =>
      `<option value="${item.id}"${item.id === selecionado ? " selected" : ""}>${esc(rotulo(item))}</option>`).join("")}</optgroup>`
  ).join("");
}

/**
 * Inicializa a interface e preenche os seletores básicos
 */
function initUI() {
  registerCustomOrigins();
  // Preencher seletores de Classes
  const selectClass1 = document.getElementById("selectClass1");
  const selectMulticlass = document.getElementById("selectMulticlass");
  
  // A personalizada fica no topo, fora dos grupos de livro
  const classes = DND5E_DATA.classes.filter(c => !c.isCustom);
  const classesCustom = DND5E_DATA.classes.filter(c => c.isCustom).map(c => `<option value="${c.id}">${c.name}</option>`).join("");
  preencherSelectPorFonte(selectClass1, classes, c => c.name, '<option value="none">— Selecione a Classe —</option>' + classesCustom);
  preencherSelectPorFonte(selectMulticlass, classes, c => c.name, '<option value="none">Nenhuma (Classe Pura)</option>' + classesCustom);

  // Preencher níveis (1 a 20)
  const selectLevel1 = document.getElementById("selectLevel1");
  const selectLevel2 = document.getElementById("selectLevel2");
  selectLevel1.innerHTML = "";
  selectLevel2.innerHTML = "";

  for (let i = 1; i <= 20; i++) {
    const optLvl1 = document.createElement("option");
    optLvl1.value = i;
    optLvl1.textContent = `Nível ${i}`;
    selectLevel1.appendChild(optLvl1);

    const optLvl2 = document.createElement("option");
    optLvl2.value = i;
    optLvl2.textContent = `Nível ${i}`;
    selectLevel2.appendChild(optLvl2);
  }

  // Preencher Espécies
  const selectSpecies = document.getElementById("selectSpecies");
  preencherSelectPorFonte(selectSpecies, DND5E_DATA.species.filter(s => !s.isCustom), s => s.name,
    '<option value="none">— Selecione a Espécie —</option>'
      + DND5E_DATA.species.filter(s => s.isCustom).map(s => `<option value="${s.id}">${s.name}</option>`).join(""));

  // Preencher Antecedentes: o personalizado fica no topo, fora dos grupos de livro
  const selectBackground = document.getElementById("selectBackground");
  const bgCustom = DND5E_DATA.backgrounds.filter(bg => bg.isCustom);
  preencherSelectPorFonte(selectBackground, DND5E_DATA.backgrounds.filter(bg => !bg.isCustom),
    bg => `${bg.name} (${bg.featName})`,
    '<option value="none">— Selecione o Antecedente —</option>'
      + bgCustom.map(bg => `<option value="${bg.id}">⭐ ${getBackgroundLabel(bg)}</option>`).join(""));

  // Preencher seletores do Antecedente Customizado
  const selectCustomBgFeat = document.getElementById("selectCustomBgFeat");
  const selectCustomBgSkill1 = document.getElementById("selectCustomBgSkill1");
  const selectCustomBgSkill2 = document.getElementById("selectCustomBgSkill2");

  if (selectCustomBgFeat) {
    preencherSelectPorFonte(selectCustomBgFeat, DND5E_DATA.feats.filter(f => f.type === "origin"), f => f.name, "");
  }

  if (selectCustomBgSkill1 && selectCustomBgSkill2) {
    selectCustomBgSkill1.innerHTML = "";
    selectCustomBgSkill2.innerHTML = "";
    DND5E_DATA.skills.forEach(sk => {
      const opt1 = document.createElement("option");
      opt1.value = sk.id;
      opt1.textContent = sk.name;
      selectCustomBgSkill1.appendChild(opt1);

      const opt2 = document.createElement("option");
      opt2.value = sk.id;
      opt2.textContent = sk.name;
      selectCustomBgSkill2.appendChild(opt2);
    });
    selectCustomBgSkill2.selectedIndex = 1;
  }

  // Preencher Armaduras & Escudos
  const selectEquippedArmor = document.getElementById("selectEquippedArmor");
  selectEquippedArmor.innerHTML = "";
  DND5E_DATA.armors.forEach(arm => {
    const opt = document.createElement("option");
    opt.value = arm.id;
    opt.textContent = `${arm.name} (CA ${arm.baseAC}${arm.dexMod === 'full' ? ' + DES' : arm.dexMod === 'cap2' ? ' + DES máx 2' : ''})`;
    selectEquippedArmor.appendChild(opt);
  });

  const selectEquippedShield = document.getElementById("selectEquippedShield");
  selectEquippedShield.innerHTML = "";
  DND5E_DATA.shields.forEach(sh => {
    const opt = document.createElement("option");
    opt.value = sh.id;
    opt.textContent = sh.name;
    selectEquippedShield.appendChild(opt);
  });

  renderWeaponSlots();

  renderAbilityInputs();
  renderSpellsCatalog();
  renderCustomItemsList();
  renderTempAtkModsList();
  renderWeaponMasteryButtons();
}

/**
 * Espelha o estado do personagem nos controles do criador
 * (sem isso os selects ficam no 1º item enquanto o personagem é outro)
 */
function syncWizardControls() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set("inputCharName", character.name || "");
  set("inputPlayerName", character.playerName || "");
  set("selectClass1", character.class1);
  set("selectLevel1", character.level1);
  set("selectMulticlass", character.class2 || "none");
  set("selectLevel2", character.level2);
  set("selectSpecies", character.species);
  set("selectBackground", character.background);
  // Tendência escrita à mão na ficha ("Neutro com tendência ao Bem") também
  // aparece no seletor, em vez de deixá-lo em branco
  const selTend = document.getElementById("selectAlignment");
  if (selTend && character.alignment && ![...selTend.options].some(o => o.value === character.alignment)) {
    selTend.add(new Option(character.alignment, character.alignment));
  }
  set("selectAlignment", character.alignment || "");
  set("selectEquippedArmor", character.equippedArmor);
  set("selectEquippedShield", character.equippedShield);
  set("textInventory", character.inventory || "");
  set("inputCustomBgName", (character.customBg && character.customBg.name) || "");
  set("inputCustomLanguagesExtra", character.customLanguages || "");
  set("inputGoldPO", character.coins.po || 0);
  set("inputSilverPP", character.coins.pp || 0);
  set("inputCopperPC", character.coins.pc || 0);
  ["Age", "Height", "Weight", "Eyes", "Skin", "Hair"].forEach(f => set(`input${f}`, character.bio[f.toLowerCase()] || ""));
  ["Personality", "Ideals", "Bonds", "Flaws", "Backstory"].forEach(f => set(`text${f}`, character.bio[f.toLowerCase()] || ""));

  // Modo de atributos (Passo 2): botão ativo e seção de rolagem
  document.querySelectorAll(".ability-mode-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-mode") === character.abilityMode);
  });
  const rollSec = document.getElementById("rollDiceSection");
  if (rollSec) rollSec.style.display = character.abilityMode === "roll" ? "block" : "none";

  const mcRow = document.getElementById("multiclassLevelRow");
  if (mcRow) mcRow.style.display = character.class2 && character.class2 !== "none" ? "grid" : "none";

  renderHumanOriginFeat();
  renderHpPorNivel();
  updateCustomOriginPanels();
}

/* Objetos aninhados do personagem: precisam de merge chave a chave para uma
   ficha antiga (sem `customBg.name`, sem `featChoices`...) não chegar capenga */
const CHARACTER_NESTED_KEYS = ["customBg", "customClass1", "customClass2", "customSpecies", "freeCasts", "baseScores", "backgroundBonuses", "coins",
  "bio", "deathSaves", "spellSlotsExpended", "sheet", "featChoices", "hpRolls", "classChoices", "campanha"];

/** Ficha carregada de fora (JSON, localStorage, lista de salvos) sobre a base vazia */
function mergeIntoBlankCharacter(data) {
  const base = createBlankCharacter();
  const merged = { ...base, ...data };

  // Talento personalizado passou a ser marcado como os oficiais. Numa ficha
  // salva antes disso ele valia sempre, então continua valendo: sem isso o
  // personagem perderia, na abertura, o que já estava em uso.
  if (!data.customFeatsMigrados && Array.isArray(merged.customFeats) && merged.customFeats.length) {
    merged.selectedFeats = Array.isArray(merged.selectedFeats) ? merged.selectedFeats.slice() : [];
    merged.customFeats.forEach(cf => {
      if (cf && cf.id && !merged.selectedFeats.includes(cf.id)) merged.selectedFeats.push(cf.id);
    });
  }
  merged.customFeatsMigrados = true;
  // Ficha de antes do grimório: tudo o que estava nela seguia preparado, e
  // continua — ninguém abre a ficha e descobre as magias "despreparadas".
  if (!Array.isArray(data.spellsPrepared)) {
    merged.spellsPrepared = (merged.spellsKnown || []).filter(id => {
      const sp = DND5E_DATA.spells.find(x => x.id === id);
      return sp && sp.level > 0;
    });
  }
  if (!Array.isArray(merged.invocations)) merged.invocations = [];
  CHARACTER_NESTED_KEYS.forEach(k => {
    if (base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
      merged[k] = { ...base[k], ...(data[k] || {}) };
    }
  });
  // Alto Elfo de antes da escolha de espécie: o truque era uma vaga livre do
  // catálogo. O truque de Mago que nenhuma classe do personagem teria passa a
  // ser a escolha da linhagem, e sai do catálogo para não contar duas vezes.
  if (merged.species === "elf" && merged.lineage === "high_elf"
      && !(merged.classChoices && merged.classChoices.high_elf_cantrip)) {
    const classes = [merged.class1, merged.class2].filter(c => c && c !== "none");
    const doElfo = (merged.spellsKnown || []).filter(id => {
      const sp = DND5E_DATA.spells.find(x => x.id === id);
      return sp && sp.level === 0 && (sp.classes || []).includes("wizard")
        && !(sp.classes || []).some(c => classes.includes(c));
    });
    if (doElfo.length === 1) {
      merged.classChoices = { ...(merged.classChoices || {}), high_elf_cantrip: [doElfo[0]] };
      merged.spellsKnown = merged.spellsKnown.filter(id => id !== doElfo[0]);
    }
  }
  return merged;
}

/**
 * Aplica uma ficha carregada e repinta TUDO: os controles do assistente passo a
 * passo (Passos 1 a 6) e a ficha oficial. Importar um JSON, carregar da lista de
 * salvos e restaurar do localStorage passam todos por aqui — antes cada um
 * atualizava um pedaço diferente da tela, e os campos do assistente ficavam com
 * o conteúdo antigo.
 */
function applyLoadedCharacter(data) {
  // Abrir uma ficha não é editá-la: o recálculo daqui salva, mas não pode
  // carimbar `editadoEm` (senão uma cópia antiga aberta viraria "a mais nova").
  _carregandoFicha = true;
  try { aplicarFichaCarregada(data); } finally {
    _carregandoFicha = false;
    _interacaoUsuarioEm = 0;
  }
}

function aplicarFichaCarregada(data) {
  _ofWeaponsSig = null;
  _ofSpellsSig = null;
  _ultimoMaxHp = null;       // ficha nova na tela: o próximo recálculo só anota o máximo
  character = mergeIntoBlankCharacter(data);
  migrateLegacyCharacter(data);

  syncWizardControls();      // Passos 1, 2, 5 e 6 (campos digitáveis e selects)
  populateDropdowns();       // linhagem, subclasse, bônus, perícias e talentos
  renderLanguagesCheckboxes();
  renderAbilityInputs();
  renderSpellsCatalog();
  renderCustomItemsList();
  renderTempAtkModsList();
  renderDeathSaves();
  renderWeaponMasteryButtons();
  recalculateCharacter();    // ficha oficial + todos os derivados
  if (typeof atualizarBannerMesaDnd === "function") atualizarBannerMesaDnd();
}

/**
 * Ajusta a escala da ficha para caber na largura do painel sem cortar o A4
 */
/* Zoom escolhido à mão pelo jogador; null = ajustar à largura disponível.
   No celular a ficha A4 cabe inteira em ~40%: dá para ver a página toda, mas
   para digitar num campo é preciso aproximar — daí o controle na barra. */
let _sheetZoom = null;
const SHEET_ZOOM_MIN = 0.3;
const SHEET_ZOOM_MAX = 2;

/** Escala que faz a página A4 caber na largura do painel */
function sheetFitScale() {
  const viewport = document.querySelector(".sheet-render-viewport");
  if (!viewport) return null;
  const style = getComputedStyle(viewport);
  const available = viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const pageWidth = 793.7; // 210mm em px a 96dpi
  if (!(available > 0)) return null;
  return Math.min(1, available / pageWidth);
}

/**
 * Com as duas páginas abertas, o ajuste continua sendo pela largura: a altura
 * cresce e o painel rola, que é o comportamento esperado de uma ficha de duas
 * folhas empilhadas.
 */
function fitSheetToViewport() {
  const container = document.getElementById("sheetContainer");
  if (!container) return;
  const fit = sheetFitScale();
  if (fit === null && _sheetZoom === null) return;   // painel escondido
  const scale = _sheetZoom !== null ? _sheetZoom : fit;
  container.style.zoom = scale > 0 ? scale.toFixed(4) : 1;

  const label = document.getElementById("btnSheetZoomFit");
  if (label) label.textContent = _sheetZoom === null ? "Ajustar" : `${Math.round(scale * 100)}%`;

  ajustarTextoDaFicha();
}

/** delta em pontos percentuais; null volta para o ajuste automático */
function changeSheetZoom(delta) {
  if (delta === null) {
    _sheetZoom = null;
  } else {
    const atual = _sheetZoom !== null ? _sheetZoom : (sheetFitScale() || 1);
    _sheetZoom = Math.min(SHEET_ZOOM_MAX, Math.max(SHEET_ZOOM_MIN, atual + delta));
  }
  fitSheetToViewport();
}

/**
 * Preenche e atualiza selects dependentes
 */
function populateDropdowns() {
  updateLineagesDropdown();
  updateSubclassesDropdown();
  updateBackgroundBonusSelectors();
  initCustomBackgroundPanel();
  renderBackgroundChoices();
  updateCustomOriginPanels();
  updateSkillsSelector();
  updateFeatsList();
}

/**
 * Escolhas de um antecedente aberto (o Pirata, por exemplo): as perícias da
 * lista dele e o Talento de Origem.
 *
 * Os antecedentes oficiais fechados já vêm com perícia e talento definidos, e
 * o personalizado tem o painel próprio: nos dois casos este bloco não aparece.
 */
function renderBackgroundChoices() {
  const box = document.getElementById("bgChoicesContainer");
  if (!box) return;
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  const temEscolha = bgObj && !bgObj.isCustom && (bgObj.skillChoices || bgObj.featChoice);
  if (!temEscolha) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;

  const escolhidas = character.backgroundSkills || [];
  const campos = [];

  if (bgObj.skillChoices) {
    const { count, list } = bgObj.skillChoices;
    for (let i = 0; i < count; i++) {
      const outras = new Set(escolhidas.filter((v, j) => j !== i && v));
      const opcoes = DND5E_DATA.skills
        .filter(sk => list.includes(sk.id) && !outras.has(sk.id))
        .map(sk => {
          const ab = DND5E_DATA.abilities.find(a => a.id === sk.ability);
          return `<option value="${sk.id}"${escolhidas[i] === sk.id ? " selected" : ""}>${sk.name} (${ab ? ab.abbr : ""})</option>`;
        }).join("");
      campos.push(`
        <label class="feat-choice-field">
          <span class="feat-choice-label">Perícia ${i + 1}</span>
          <select class="invoc-input" data-bg-skill="${i}">
            <option value="">— escolher —</option>${opcoes}
          </select>
        </label>`);
    }
  }

  if (bgObj.featChoice) {
    // `featOptions` restringe a escolha (ex.: "Sobrevivente ou um Dom Sombrio");
    // sem ela, vale qualquer talento de Origem.
    const lista = bgObj.featOptions
      ? DND5E_DATA.feats.filter(f => bgObj.featOptions.includes(f.id))
      : DND5E_DATA.feats.filter(f => f.type === "origin");
    const opcoes = opcoesPorFonteHtml(lista.slice().sort((a, b) => a.name.localeCompare(b.name)),
      character.backgroundFeat, f => f.name);
    campos.push(`
      <label class="feat-choice-field">
        <span class="feat-choice-label">Talento de Origem</span>
        <select class="invoc-input" data-bg-feat="1">
          <option value="none">— escolher —</option>${opcoes}
        </select>
      </label>`);
  }

  const faltando = [];
  if (bgObj.skillChoices && escolhidas.filter(Boolean).length < bgObj.skillChoices.count) {
    faltando.push(`Faltam ${bgObj.skillChoices.count - escolhidas.filter(Boolean).length} de ${bgObj.skillChoices.count} perícias.`);
  }
  if (bgObj.featChoice && character.backgroundFeat === "none") faltando.push("Escolha o Talento de Origem.");

  box.innerHTML = `
    <div class="feat-choice-box cc-box">
      <div class="feat-choice-title">
        <i class="fa-solid fa-anchor"></i> Escolhas do Antecedente
        <span class="cc-origem">${bgObj.name.split(" (")[0]}</span>
      </div>
      <p class="cc-desc">
        Este antecedente deixa as escolhas em aberto: as perícias saem da lista dele, o Talento de Origem é
        o que você preferir, e os aumentos de atributo estão logo acima, no Passo 2.
      </p>
      <div class="feat-choice-grid">${campos.join("")}</div>
      ${faltando.map(f => `<p class="invoc-aviso"><i class="fa-solid fa-triangle-exclamation"></i> ${f}</p>`).join("")}
    </div>`;

  if (box.dataset.bound) return;
  box.dataset.bound = "1";
  box.addEventListener("change", (e) => {
    const sel = e.target;
    if (!sel.getAttribute) return;
    const idx = sel.getAttribute("data-bg-skill");
    if (idx !== null) {
      const lista = (character.backgroundSkills || []).slice();
      lista[parseInt(idx, 10)] = sel.value;
      character.backgroundSkills = lista;
    } else if (sel.getAttribute("data-bg-feat")) {
      character.backgroundFeat = sel.value;
    } else {
      return;
    }
    _ofSpellsSig = null;
    renderBackgroundChoices();
    renderSpeciesBackgroundSummary();
    updateSkillsSelector();
    updateFeatsList();
    renderSpellsCatalog();
    recalculateCharacter();
  });
}

/**
 * Atualiza o dropdown de Linhagens baseado na Espécie selecionada
 */
function updateLineagesDropdown() {
  const selectSpecies = document.getElementById("selectSpecies").value;
  const selectLineage = document.getElementById("selectLineage");
  const lineageGroup = document.getElementById("lineageGroup");
  const currentSpeciesObj = DND5E_DATA.species.find(s => s.id === selectSpecies);

  selectLineage.innerHTML = "";

  const rotulo = lineageGroup.querySelector("label");
  if (rotulo) rotulo.textContent = (currentSpeciesObj && currentSpeciesObj.lineageLabel) || "Linhagem";

  if (currentSpeciesObj && currentSpeciesObj.lineages && currentSpeciesObj.lineages.length > 0) {
    lineageGroup.style.display = "flex";
    currentSpeciesObj.lineages.forEach(lin => {
      const opt = document.createElement("option");
      opt.value = lin.id;
      opt.textContent = lin.name;
      selectLineage.appendChild(opt);
    });
    if (!character.lineage || !currentSpeciesObj.lineages.find(l => l.id === character.lineage)) {
      character.lineage = currentSpeciesObj.lineages[0].id;
    }
    selectLineage.value = character.lineage;
  } else {
    lineageGroup.style.display = "none";
    character.lineage = "none";
  }

  // Espécie não dá idioma no Livro 2024 (antes o app marcava o "idioma
  // natural" sozinho, regra de 2014, e ele comia uma das duas escolhas).
  renderLanguagesCheckboxes();
  renderSpeciesBackgroundSummary();
}

/**
 * Atualiza os dropdowns de Subclasse da classe primária e da multiclasse.
 * A multiclasse não tinha seletor nenhum: um Guerreiro 3 em multiclasse não
 * podia ser Cavaleiro Místico, e as magias e características de subclasse da
 * segunda classe nunca chegavam à ficha.
 */
function updateSubclassesDropdown() {
  preencherSubclasse(1);
  preencherSubclasse(2);
}

/** Texto da subclasse escolhida: descrição e magias por nível */
function subclassDescHtml(sub, nivel) {
  if (!sub) return "";
  const caracteristicas = (sub.features || []).map(f => {
    const chegou = f.level <= nivel;
    return `<details class="sub-feat${chegou ? "" : " is-futura"}">
        <summary><span class="sub-feat-nivel">Nv ${f.level}</span> <strong>${f.name}</strong>${chegou ? "" : " <em>(ainda não)</em>"}
          <span class="sub-feat-resumo">${f.resumo || ""}</span></summary>
        ${formatarTextoDeRegras(f.desc)}
        ${fonteHtml(sub)}
      </details>`;
  }).join("");
  const jaTem = (sub.features || []).filter(f => f.level <= nivel).length;
  // `about` é a abertura da subclasse no livro (lema + parágrafo); `desc` é o
  // resumo de uma linha que o app usa nas listas.
  return `<h4><i class="fa-solid fa-khanda"></i> ${sub.name}</h4>`
    + `<p class="feat-info-resumo">${sub.desc}</p>`
    + (sub.about ? formatarTextoDeRegras(sub.about) : "")
    + subclassSpellsHtml(sub, nivel) + landSpellsHtml(sub, nivel)
    + fonteHtml(sub)
    + (caracteristicas ? blocoHtml({
        id: `subclasse-${sub.id}`,
        titulo: "Características da subclasse",
        meta: `${jaTem} no seu nível · ${(sub.features || []).length} no total`,
        padrao: false,
        corpo: `<div class="sub-feats">${caracteristicas}</div>`
      }) : "");
}

/**
 * Painel das características de classe do personagem, no Passo 3.
 *
 * `featuresByLevel` só tem o nome da característica; o resumo de uma linha
 * (featureSummaries) serve à ficha impressa, e o texto inteiro do livro
 * (featureTexts) fica aqui, aberto no clique — é o mesmo "i" dos talentos e
 * das magias, para não precisar do livro na mesa.
 */
function renderClassFeaturesPanel() {
  const box = document.getElementById("classFeaturesPanel");
  if (!box) return;

  const partes = [];
  [[resolveClassObj(character.class1, 1), character.level1 || 0, 1],
   character.class2 && character.class2 !== "none"
     ? [resolveClassObj(character.class2, 2), character.level2 || 0, 2] : null]
    .filter(x => x && x[0] && x[0].id && x[0].id !== "none")
    .forEach(([classObj, nivel]) => {
      const linhas = [];
      for (let l = 1; l <= 20; l++) {
        (classObj.featuresByLevel?.[l] || []).forEach(nome => {
          if (/^Característica de Subclasse/.test(nome)) return;   // sai na caixa da subclasse
          const texto = (DND5E_DATA.featureTexts || {})[`${classObj.id}|${nome}`];
          const resumo = (DND5E_DATA.featureSummaries || {})[nome] || "";
          const chegou = l <= nivel;
          linhas.push(`
            <details class="sub-feat${chegou ? "" : " is-futura"}">
              <summary><span class="sub-feat-nivel">Nv ${l}</span> <strong>${nome.split(" (")[0]}</strong>${chegou ? "" : " <em>(ainda não)</em>"}
                <span class="sub-feat-resumo">${resumo}</span></summary>
              ${texto ? formatarTextoDeRegras(texto)
                      : `<p>${resumo || "Característica da classe personalizada."}</p>`}
              ${classObj.isCustom ? "" : fonteHtml(classObj)}
            </details>`);
        });
      }
      if (!linhas.length) return;
      const jaTem = Object.entries(classObj.featuresByLevel || {})
        .filter(([l, arr]) => Number(l) <= nivel)
        .reduce((n, [, arr]) => n + arr.filter(f => !/^Característica de Subclasse/.test(f)).length, 0);
      partes.push(blocoHtml({
        id: `caracteristicas-${classObj.id}`,
        titulo: `Características de ${classObj.name.split(" (")[0]}`,
        icone: "fa-shield-halved",
        meta: `${jaTem} no seu nível`,
        padrao: false,
        corpo: `<div class="sub-feats">${linhas.join("")}</div>`
      }));
    });

  box.innerHTML = partes.join("");
}

function preencherSubclasse(slot) {
  const classId = slot === 2 ? character.class2 : character.class1;
  const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
  const chave = slot === 2 ? "subclass2" : "subclass1";
  const select = document.getElementById(`selectSubclass${slot}`);
  const desc = document.getElementById(`subclass${slot}Desc`);
  if (!select || !desc) return;

  if (slot === 2) {
    const grupo = document.getElementById("subclass2Group");
    const temMulticlasse = classId && classId !== "none";
    if (grupo) grupo.hidden = !temMulticlasse;
    if (!temMulticlasse) return;
  }

  const classObj = DND5E_DATA.classes.find(c => c.id === classId);
  select.innerHTML = "";

  if (nivel < 3 || !classObj || !classObj.subclasses || !classObj.subclasses.length) {
    select.innerHTML = '<option value="none">Disponível a partir do 3º Nível</option>';
    select.disabled = true;
    desc.innerHTML = `<p><em>No D&D 5.5 (2024), a escolha de Subclasse é desbloqueada no <strong>3º nível</strong>${slot === 2 ? " da classe de multiclasse" : ""}. Ao evoluir para o nível 3, você poderá escolher entre as 4 especializações da classe.</em></p>`;
    return;
  }

  select.disabled = false;
  preencherSelectPorFonte(select, classObj.subclasses, sub => sub.name, "");
  if (!character[chave] || character[chave] === "none" || !classObj.subclasses.find(s => s.id === character[chave])) {
    character[chave] = classObj.subclasses[0].id;
  }
  select.value = character[chave];
  desc.innerHTML = subclassDescHtml(classObj.subclasses.find(s => s.id === character[chave]), nivel);
}

/* Painéis de Classe/Multiclasse/Espécie personalizadas: aparecem só quando a
   opção "Personalizada" está escolhida no seletor correspondente. Cada campo
   simples é declarado aqui e ligado ao estado por bindCustomOriginPanels();
   as listas de habilidades por nível têm renderização própria mais abaixo. */
const CUSTOM_ORIGIN_PANELS = [
  {
    chave: "class1", panel: "customClass1Panel", select: "selectClass1",
    state: () => character.customClass1,
    campos: [
      { id: "inputCustomClass1Name", prop: "name" },
      { id: "textCustomClass1About", prop: "about" },
      { id: "selectCustomClass1HitDie", prop: "hitDie", tipo: "int" },
      { id: "selectCustomClass1Caster", prop: "casterType" },
      { id: "selectCustomClass1Ability", prop: "casterAbility" }
    ],
    listas: { grid: "customclass1SpellListsGrid", prop: "spellLists" },
    linhas: { container: "customclass1FeaturesRows", prop: "features", botao: "btnAddCustomClass1Feature", rotulo: "habilidade" }
  },
  {
    chave: "class2", panel: "customClass2Panel", select: "selectMulticlass",
    state: () => character.customClass2,
    campos: [
      { id: "inputCustomClass2Name", prop: "name" },
      { id: "textCustomClass2About", prop: "about" },
      { id: "selectCustomClass2HitDie", prop: "hitDie", tipo: "int" },
      { id: "selectCustomClass2Caster", prop: "casterType" },
      { id: "selectCustomClass2Ability", prop: "casterAbility" }
    ],
    listas: { grid: "customclass2SpellListsGrid", prop: "spellLists" },
    linhas: { container: "customclass2FeaturesRows", prop: "features", botao: "btnAddCustomClass2Feature", rotulo: "habilidade" }
  },
  {
    chave: "species", panel: "customSpeciesPanel", select: "selectSpecies",
    state: () => character.customSpecies,
    campos: [
      { id: "inputCustomSpeciesName", prop: "name" },
      { id: "textCustomSpeciesAbout", prop: "about" },
      { id: "selectCustomSpeciesSize", prop: "size" },
      { id: "inputCustomSpeciesSpeed", prop: "speed", tipo: "float" },
      { id: "selectCustomSpeciesDarkvision", prop: "darkvision", tipo: "int" },
      { id: "inputCustomSpeciesLanguages", prop: "languages" },
      { id: "inputCustomSpeciesWeaponProfs", prop: "weaponProfs" },
      { id: "inputCustomSpeciesToolProfs", prop: "toolProfs" }
    ],
    linhas: { container: "customspeciesTraitsRows", prop: "traits", botao: "btnAddCustomSpeciesTrait", rotulo: "traço" }
  }
];

/** Mostra/esconde os painéis personalizados e espelha o que já está guardado */
function updateCustomOriginPanels() {
  CUSTOM_ORIGIN_PANELS.forEach(cfg => {
    const panel = document.getElementById(cfg.panel);
    const select = document.getElementById(cfg.select);
    if (!panel || !select) return;
    const ativo = select.value === "custom";
    panel.style.display = ativo ? "block" : "none";
    if (!ativo) return;

    const st = cfg.state() || {};
    cfg.campos.forEach(c => {
      const el = document.getElementById(c.id);
      if (el && document.activeElement !== el) el.value = st[c.prop] !== undefined && st[c.prop] !== null ? st[c.prop] : "";
    });

    // Atributo e listas de magia só fazem sentido se a classe conjura
    if (cfg.chave !== "species") {
      const conjura = st.casterType && st.casterType !== "none";
      const grpAb = document.getElementById(`groupCustomClass${cfg.chave.slice(-1)}Ability`);
      const grpLi = document.getElementById(`groupCustomClass${cfg.chave.slice(-1)}SpellLists`);
      if (grpAb) grpAb.style.display = conjura ? "block" : "none";
      if (grpLi) grpLi.style.display = conjura ? "block" : "none";
      if (conjura) renderCustomSpellListsGrid(cfg);
      atualizarDicaDeVida(cfg);
    }

    renderCustomOriginRows(cfg);
  });
}

/** Quanto de PV o dado de vida escolhido rende, para a escolha não ser às cegas */
function atualizarDicaDeVida(cfg) {
  const dica = document.getElementById(`customclass${cfg.chave.slice(-1)}HpHint`);
  if (!dica) return;
  const st = cfg.state() || {};
  const d = parseInt(st.hitDie, 10) || 8;
  const nivel = cfg.chave === "class2" ? character.level2 : character.level1;
  dica.textContent = `1º nível: ${d} + mod. de Constituição. Cada nível seguinte: ${Math.floor(d / 2) + 1} + mod. (${nivel} nível${nivel > 1 ? "is" : ""} nesta classe).`;
}

/** Caixas de seleção das listas de magia de origem da classe personalizada */
function renderCustomSpellListsGrid(cfg) {
  const grid = document.getElementById(cfg.listas.grid);
  if (!grid) return;
  const st = cfg.state() || {};
  const marcadas = st[cfg.listas.prop] || [];

  const fontes = DND5E_DATA.classes.filter(c => !c.isCustom && c.spellcasting);
  grid.innerHTML = fontes.map(c => `
    <label class="lang-checkbox-item">
      <input type="checkbox" value="${c.id}"${marcadas.includes(c.id) ? " checked" : ""}>
      <span>${c.name.split(" (")[0]}</span>
    </label>`).join("") + `
    <label class="lang-checkbox-item">
      <input type="checkbox" value="custom"${marcadas.includes("custom") ? " checked" : ""}>
      <span>⭐ Magias personalizadas</span>
    </label>`;

  if (grid.dataset.ligado !== "1") {
    grid.dataset.ligado = "1";
    grid.addEventListener("change", () => {
      const st2 = cfg.state();
      if (!st2) return;
      st2[cfg.listas.prop] = [...grid.querySelectorAll("input:checked")].map(i => i.value);
      renderSpellsCatalog();
      recalculateCharacter();
    });
  }
}

/* Habilidades por nível: nível + nome + descrição, uma linha por habilidade.
   Redesenha só quando a lista muda de tamanho, para não roubar o cursor de
   quem está digitando dentro de uma linha. */
function renderCustomOriginRows(cfg) {
  const box = document.getElementById(cfg.linhas.container);
  if (!box) return;
  const st = cfg.state();
  if (!st) return;
  if (!Array.isArray(st[cfg.linhas.prop])) st[cfg.linhas.prop] = [];
  const lista = st[cfg.linhas.prop];

  if (box.dataset.qtd === String(lista.length) && box.children.length === lista.length) return;
  box.dataset.qtd = String(lista.length);

  if (lista.length === 0) {
    box.innerHTML = `<p class="custom-rows-empty">Nenhuma ${cfg.linhas.rotulo} ainda. Use o botão abaixo ou uma sugestão.</p>`;
    return;
  }

  box.innerHTML = lista.map((item, i) => `
    <div class="custom-row" data-i="${i}">
      <select class="form-control custom-row-level" data-campo="level" title="Nível em que é ganha">
        ${Array.from({ length: 20 }, (_, n) => `<option value="${n + 1}"${(parseInt(item.level, 10) || 1) === n + 1 ? " selected" : ""}>Nvl ${n + 1}</option>`).join("")}
      </select>
      <input type="text" class="form-control custom-row-name" data-campo="name" placeholder="Nome" value="${String(item.name || "").replace(/"/g, "&quot;")}">
      <input type="text" class="form-control custom-row-desc" data-campo="desc" placeholder="O que faz" value="${String(item.desc || "").replace(/"/g, "&quot;")}">
      <button type="button" class="of-row-del custom-row-del" title="Remover"><i class="fa-solid fa-xmark"></i></button>
    </div>`).join("");

  if (box.dataset.ligado !== "1") {
    box.dataset.ligado = "1";

    const alterou = (e) => {
      const linha = e.target.closest(".custom-row");
      if (!linha) return;
      const i = parseInt(linha.getAttribute("data-i"), 10);
      const campo = e.target.getAttribute("data-campo");
      const alvo = (cfg.state() || {})[cfg.linhas.prop];
      if (!alvo || !alvo[i] || !campo) return;
      alvo[i][campo] = campo === "level" ? parseInt(e.target.value, 10) : e.target.value;
      recalculateCharacter();
    };
    box.addEventListener("input", alterou);
    box.addEventListener("change", alterou);

    box.addEventListener("click", (e) => {
      const del = e.target.closest(".custom-row-del");
      if (!del) return;
      const i = parseInt(del.closest(".custom-row").getAttribute("data-i"), 10);
      const alvo = (cfg.state() || {})[cfg.linhas.prop];
      if (!alvo) return;
      alvo.splice(i, 1);
      renderCustomOriginRows(cfg);
      recalculateCharacter();
    });
  }
}

/** Acrescenta uma linha vazia (ou já preenchida, vinda de uma sugestão) */
function addCustomOriginRow(cfg, dados) {
  const st = cfg.state();
  if (!st) return;
  if (!Array.isArray(st[cfg.linhas.prop])) st[cfg.linhas.prop] = [];
  st[cfg.linhas.prop].push({ level: 1, name: "", desc: "", ...(dados || {}) });
  renderCustomOriginRows(cfg);
  recalculateCharacter();
}

/* Sugestões de preenchimento: a página em branco é o que trava quem cria
   material próprio. Cada chip escreve um exemplo pronto no campo — nome
   substitui, texto longo acrescenta uma linha — e dá para editar depois. */
const SUGESTOES_NOME_CLASSE = ["Feiticeiro de Sangue", "Cavaleiro Rúnico", "Caçador de Sombras", "Alquimista de Guerra", "Guardião das Marés"];
const SUGESTOES_SOBRE_CLASSE = [
  "Conceito: guerreiro que canaliza o próprio sangue como fonte de magia.",
  "Atributo principal: Carisma. Salvaguardas com proficiência: Constituição e Carisma.",
  "Proficiências: armaduras leves, armas simples e um kit à escolha; 2 perícias da lista da classe.",
  "Aumentos de Atributo nos níveis 4, 8, 12, 16 e 19; subclasse à escolha no nível 3.",
  "Equipamento inicial: combinado com o Mestre no lugar da lista oficial."
];
const SUGESTOES_HABILIDADE_CLASSE = [
  { level: 1, name: "Característica de Assinatura", desc: "Efeito principal da classe, utilizável PROF vezes por descanso longo." },
  { level: 2, name: "Estilo de Combate", desc: "Escolha um Estilo de Combate à sua escolha." },
  { level: 3, name: "Subclasse", desc: "Escolha uma subclasse; ela concede características nos níveis 3, 6, 10 e 14." },
  { level: 5, name: "Ataque Extra", desc: "Você ataca duas vezes ao usar a ação de Ataque." },
  { level: 11, name: "Golpe Aprimorado", desc: "Adicione 1d8 de dano do seu tipo mágico uma vez por turno." }
];
const SUGESTOES_NOME_ESPECIE = ["Filho das Marés", "Ferrogrim", "Semi-elemental do Fogo", "Corvino", "Nascido da Bruma"];
const SUGESTOES_SOBRE_ESPECIE = [
  "Origem: povo nascido nas cidades submersas, de pele fria e olhos claros.",
  "Idade: amadurece por volta dos 20 anos e vive cerca de 120.",
  "Tipo de Criatura: Humanoide.",
  "Cultura: clãs pequenos, ligados por juramentos de hospitalidade."
];
const SUGESTOES_IDIOMAS_ESPECIE = ["Comum, Aquan", "Comum, Anão (Dwarvish)", "Comum, Élfico (Elvish)", "Comum, Infernal", "Comum, Primordial"];
const SUGESTOES_PROF_ARMAS = ["Armas Simples", "Armas Simples, Armaduras Leves", "Armas Marciais", "Escudos"];
const SUGESTOES_PROF_FERRAMENTAS = ["Ferramentas de Ferreiro", "Kit de Herborista", "Instrumento Musical à escolha", "Perícia: Percepção", "Perícia: Furtividade"];
const SUGESTOES_TRACO_ESPECIE = [
  { level: 1, name: "Resistência Ancestral", desc: "Você tem Resistência a um tipo de dano à sua escolha." },
  { level: 1, name: "Anfíbio", desc: "Você respira debaixo d'água e tem deslocamento de natação igual ao seu deslocamento." },
  { level: 1, name: "Talento Racial", desc: "Você tem proficiência em uma perícia à sua escolha." },
  { level: 3, name: "Dádiva do Sangue", desc: "Você pode conjurar uma magia de 1º círculo à escolha, uma vez por descanso longo." },
  { level: 5, name: "Sopro Ancestral", desc: "Ação: todas as criaturas em um cone de 4,5 m fazem salvaguarda de Destreza ou sofrem 2d6 de dano." }
];
const SUGESTOES_DESC_MAGIA = [
  "Escolha uma criatura que você possa ver no alcance. Ela deve ser bem-sucedida em uma salvaguarda de Destreza ou sofrerá 3d6 de dano de fogo, ou metade se for bem-sucedida.",
  "Aprimoramento em Círculo Superior. O dano aumenta em 1d6 para cada círculo acima do 1º usado na conjuração.",
  "Aprimoramento de Truque. O dano aumenta em 1d8 nos níveis 5, 11 e 17.",
  "Você ganha 1d4 + seu modificador de conjuração em Pontos de Vida Temporários enquanto a magia durar.",
  "Um alvo Grande ou menor deve ser bem-sucedido em uma salvaguarda de Força ou ficará com a condição Caído."
];

/**
 * Desenha os chips de sugestão de um campo. `modo` diz o que o clique faz:
 * "substituir" (nomes) ou "acrescentar" (textos que se somam em linhas).
 */
function renderSuggestionChips(containerId, targetId, sugestoes, modo = "acrescentar") {
  const box = document.getElementById(containerId);
  const alvo = document.getElementById(targetId);
  if (!box || !alvo || box.dataset.pronto === "1") return;
  box.dataset.pronto = "1";

  box.innerHTML = `<span class="suggestion-label"><i class="fa-solid fa-lightbulb"></i> Sugestões:</span>` +
    sugestoes.map((t, i) => {
      const rotulo = modo === "substituir" ? t : `${t.split(/[:.]/)[0]}…`;
      return `<button type="button" class="suggestion-chip" data-i="${i}" title="${t.replace(/"/g, "&quot;")}">${rotulo}</button>`;
    }).join("");

  box.addEventListener("click", (e) => {
    const chip = e.target.closest(".suggestion-chip");
    if (!chip) return;
    const texto = sugestoes[parseInt(chip.getAttribute("data-i"), 10)];
    if (modo === "substituir") {
      alvo.value = texto;
    } else {
      const atual = alvo.value.trim();
      if (atual.includes(texto)) return;
      alvo.value = atual ? `${atual}\n${texto}` : texto;
    }
    alvo.dispatchEvent(new Event("input", { bubbles: true }));
    alvo.focus();
  });
}

/** Chips que criam uma linha inteira de habilidade/traço já preenchida */
function renderRowSuggestionChips(containerId, cfg, sugestoes) {
  const box = document.getElementById(containerId);
  if (!box || box.dataset.pronto === "1") return;
  box.dataset.pronto = "1";

  box.innerHTML = `<span class="suggestion-label"><i class="fa-solid fa-lightbulb"></i> Sugestões:</span>` +
    sugestoes.map((sug, i) => `<button type="button" class="suggestion-chip" data-i="${i}" title="Nvl ${sug.level} — ${sug.desc.replace(/"/g, "&quot;")}">Nvl ${sug.level} · ${sug.name}</button>`).join("");

  box.addEventListener("click", (e) => {
    const chip = e.target.closest(".suggestion-chip");
    if (!chip) return;
    addCustomOriginRow(cfg, { ...sugestoes[parseInt(chip.getAttribute("data-i"), 10)] });
  });
}

/** Liga os campos dos painéis personalizados ao estado */
function bindCustomOriginPanels() {
  const porChave = (k) => CUSTOM_ORIGIN_PANELS.find(c => c.chave === k);

  [["class1", 1], ["class2", 2]].forEach(([chave, n]) => {
    const cfg = porChave(chave);
    renderSuggestionChips(`inputCustomClass${n}NameSuggestions`, `inputCustomClass${n}Name`, SUGESTOES_NOME_CLASSE, "substituir");
    renderSuggestionChips(`textCustomClass${n}AboutSuggestions`, `textCustomClass${n}About`, SUGESTOES_SOBRE_CLASSE);
    renderRowSuggestionChips(`customclass${n}FeatureSuggestions`, cfg, SUGESTOES_HABILIDADE_CLASSE);
  });

  const cfgEsp = porChave("species");
  renderSuggestionChips("inputCustomSpeciesNameSuggestions", "inputCustomSpeciesName", SUGESTOES_NOME_ESPECIE, "substituir");
  renderSuggestionChips("textCustomSpeciesAboutSuggestions", "textCustomSpeciesAbout", SUGESTOES_SOBRE_ESPECIE);
  renderSuggestionChips("inputCustomSpeciesLanguagesSuggestions", "inputCustomSpeciesLanguages", SUGESTOES_IDIOMAS_ESPECIE, "substituir");
  renderSuggestionChips("inputCustomSpeciesWeaponProfsSuggestions", "inputCustomSpeciesWeaponProfs", SUGESTOES_PROF_ARMAS, "substituir");
  renderSuggestionChips("inputCustomSpeciesToolProfsSuggestions", "inputCustomSpeciesToolProfs", SUGESTOES_PROF_FERRAMENTAS, "substituir");
  renderRowSuggestionChips("customspeciesTraitSuggestions", cfgEsp, SUGESTOES_TRACO_ESPECIE);

  CUSTOM_ORIGIN_PANELS.forEach(cfg => {
    cfg.campos.forEach(campo => {
      const el = document.getElementById(campo.id);
      if (!el) return;
      const evento = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evento, (e) => {
        const st = cfg.state();
        if (!st) return;
        st[campo.prop] = campo.tipo === "int" ? (parseInt(e.target.value, 10) || 0)
          : campo.tipo === "float" ? (parseFloat(e.target.value) || 0)
          : e.target.value;

        // O nome digitado também rotula a opção "Personalizada" no seletor,
        // para o jogador reconhecer o que escolheu sem abrir o painel.
        if (campo.prop === "name") {
          const opt = document.querySelector(`#${cfg.select} option[value="custom"]`);
          if (opt) opt.textContent = `⭐ ${(e.target.value || "").trim() || "Personalizada (Custom)"}`;
        }
        if (campo.prop === "casterType" || campo.prop === "hitDie") updateCustomOriginPanels();
        if (campo.prop === "casterType") renderSpellsCatalog();

        renderSpeciesBackgroundSummary();
        recalculateCharacter();
      });
    });

    const btn = cfg.linhas && document.getElementById(cfg.linhas.botao);
    if (btn) btn.addEventListener("click", () => addCustomOriginRow(cfg));
  });
}

/**
 * Inicializa e sincroniza os seletores do painel de Antecedente Customizado
 */
function initCustomBackgroundPanel() {
  const customPanel = document.getElementById("customBackgroundPanel");
  if (!customPanel) return;

  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  customPanel.style.display = (bgObj && bgObj.isCustom) ? "block" : "none";

  const inputName = document.getElementById("inputCustomBgName");
  if (inputName && document.activeElement !== inputName) {
    inputName.value = character.customBg.name || "";
  }

  const selectMode = document.getElementById("selectCustomBgBonusMode");
  const groupAttr3 = document.getElementById("groupCustomBgAttr3");
  const labelAttr1 = document.getElementById("labelCustomBgAttr1");
  const labelAttr2 = document.getElementById("labelCustomBgAttr2");

  if (selectMode) {
    selectMode.value = character.backgroundBonusMode;
    if (character.backgroundBonusMode === "+2/+1") {
      if (groupAttr3) groupAttr3.style.display = "none";
      if (labelAttr1) labelAttr1.textContent = "Atributo Primário (+2)";
      if (labelAttr2) labelAttr2.textContent = "Atributo Secundário (+1)";
    } else {
      if (groupAttr3) groupAttr3.style.display = "block";
      if (labelAttr1) labelAttr1.textContent = "Primeiro (+1)";
      if (labelAttr2) labelAttr2.textContent = "Segundo (+1)";
    }
  }

  // Dois bônus de antecedente não podem cair no mesmo atributo: cada seletor
  // só lista o que escolheu e o que os outros ainda não pegaram.
  normalizeBackgroundBonuses(ALL_ABILITY_IDS.slice());

  const populateAttr = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const curVal = character.backgroundBonuses[key];
    const tomados = bgBonusKeys().filter(k => k !== key).map(k => character.backgroundBonuses[k]);
    el.innerHTML = "";
    DND5E_DATA.abilities.forEach(ab => {
      if (ab.id !== curVal && tomados.includes(ab.id)) return;
      const opt = document.createElement("option");
      opt.value = ab.id;
      opt.textContent = `${ab.name} (${ab.abbr})`;
      if (ab.id === curVal) opt.selected = true;
      el.appendChild(opt);
    });
  };

  populateAttr("selectCustomBgAttr1", "primary");
  populateAttr("selectCustomBgAttr2", "secondary");
  populateAttr("selectCustomBgAttr3", "tertiary");

  const selectFeat = document.getElementById("selectCustomBgFeat");
  if (selectFeat) {
    selectFeat.innerHTML = "";
    const originFeats = DND5E_DATA.feats.filter(f => f.type === "origin");
    originFeats.forEach(f => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = `${f.name}`;
      if (f.id === character.customBg.feat) opt.selected = true;
      selectFeat.appendChild(opt);
    });
    updateCustomBgFeatPreview();
  }

  const populateSkill = (id, curVal) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = "";
    DND5E_DATA.skills.forEach(sk => {
      const opt = document.createElement("option");
      opt.value = sk.id;
      const abObj = DND5E_DATA.abilities.find(a => a.id === sk.ability);
      opt.textContent = `${sk.name} (${abObj ? abObj.abbr : ''})`;
      if (sk.id === curVal) opt.selected = true;
      el.appendChild(opt);
    });
  };

  populateSkill("selectCustomBgSkill1", character.customBg.skill1);
  populateSkill("selectCustomBgSkill2", character.customBg.skill2);

  const selectTool = document.getElementById("selectCustomBgTool");
  if (selectTool) {
    selectTool.innerHTML = "";
    DND5E_DATA.tools.forEach(cat => {
      const group = document.createElement("optgroup");
      group.label = cat.category;
      cat.items.forEach(t => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.name;
        if (t.id === character.customBg.tool) opt.selected = true;
        group.appendChild(opt);
      });
      selectTool.appendChild(group);
    });
    const optCustom = document.createElement("option");
    optCustom.value = "custom";
    optCustom.textContent = "✨ Outra / Personalizada...";
    if (character.customBg.tool === "custom") optCustom.selected = true;
    selectTool.appendChild(optCustom);

    const groupToolOther = document.getElementById("groupCustomBgToolOther");
    const inputToolOther = document.getElementById("inputCustomBgToolOther");
    if (groupToolOther) {
      groupToolOther.style.display = character.customBg.tool === "custom" ? "block" : "none";
    }
    if (inputToolOther) {
      inputToolOther.value = character.customBg.toolCustom || "";
    }
  }

  renderLanguagesCheckboxes();
}

/**
 * Atualiza o card de preview do talento de origem selecionado
 */
function updateCustomBgFeatPreview() {
  const preview = document.getElementById("customBgFeatPreview");
  if (!preview) return;
  const feat = DND5E_DATA.feats.find(f => f.id === character.customBg.feat);
  if (feat) {
    preview.innerHTML = `<strong>${feat.name}:</strong> ${feat.desc}`;
  } else {
    preview.innerHTML = `<em>Talento de nível 1 concedido pelo antecedente.</em>`;
  }
}

/*
 * Idiomas (Livro 2024, criação do personagem): todo mundo sabe Comum e mais
 * dois da tabela de Idiomas Padrão. Espécie e antecedente não dão idioma; os
 * raros vêm de característica (Druídico, Gíria dos Ladrões, Explorador Hábil)
 * ou do Mestre. Os da classe aparecem marcados e não contam nos dois.
 */
const IDIOMAS_A_ESCOLHER = 2;

/** Idiomas da tabela que o jogador marcou (sem o Comum e sem os da classe) */
function idiomasEscolhidos() {
  const daClasse = new Set(getClassChoiceLanguages());
  return DND5E_DATA.languages
    .filter(l => l.id !== "common" && !daClasse.has(l.name))
    .filter(l => (character.languages || []).includes(l.name) || (character.languages || []).includes(l.id))
    .map(l => l.name);
}

/**
 * Renderiza checkboxes de idiomas conhecidos
 */
function renderLanguagesCheckboxes() {
  const padrao = document.getElementById("customBgLanguagesGrid");
  const raros = document.getElementById("rareLanguagesGrid");
  if (!padrao) return;
  padrao.innerHTML = "";
  if (raros) raros.innerHTML = "";

  const daClasse = new Set(getClassChoiceLanguages());
  const escolhidos = idiomasEscolhidos();
  const cheio = escolhidos.length >= IDIOMAS_A_ESCOLHER;

  DND5E_DATA.languages.forEach(lang => {
    const isCommon = lang.id === "common";
    const fixo = isCommon || daClasse.has(lang.name);
    const marcado = fixo || escolhidos.includes(lang.name);
    const bloqueado = !fixo && !marcado && cheio;

    const label = document.createElement("label");
    label.className = "lang-checkbox-item" + (fixo ? " is-fixo" : "") + (bloqueado ? " is-bloqueado" : "");
    label.title = isCommon ? "Todo personagem sabe Comum"
      : fixo ? "Concedido pela classe"
      : bloqueado ? `Você já escolheu ${IDIOMAS_A_ESCOLHER} idiomas — desmarque um para trocar` : "";
    label.innerHTML = `
      <input type="checkbox" value="${escAttr(lang.name)}" ${marcado ? "checked" : ""} ${fixo || bloqueado ? "disabled" : ""}>
      <span>${lang.name}${fixo && !isCommon ? " (classe)" : ""}</span>
    `;

    if (!fixo) {
      label.querySelector("input").addEventListener("change", (e) => {
        if (e.target.checked) {
          if (idiomasEscolhidos().length >= IDIOMAS_A_ESCOLHER) {
            e.target.checked = false;
            showToast(`Comum + ${IDIOMAS_A_ESCOLHER} idiomas: desmarque um antes de escolher outro.`);
            return;
          }
          if (!character.languages.includes(lang.name)) character.languages.push(lang.name);
        } else {
          character.languages = character.languages.filter(l => l !== lang.name && l !== lang.id);
        }
        renderLanguagesCheckboxes();
        renderSpeciesBackgroundSummary();
        recalculateCharacter();
      });
    }
    (lang.type === "standard" || !raros ? padrao : raros).appendChild(label);
  });

  const contador = document.getElementById("languagesCount");
  if (contador) {
    contador.textContent = `Comum + ${escolhidos.length} / ${IDIOMAS_A_ESCOLHER}`;
    contador.classList.toggle("is-alerta", escolhidos.length !== IDIOMAS_A_ESCOLHER);
  }

  const inputExtra = document.getElementById("inputCustomLanguagesExtra");
  if (inputExtra && inputExtra.value !== (character.customLanguages || "")) {
    inputExtra.value = character.customLanguages || "";
  }
}

/**
 * Nome a exibir para um antecedente. No personalizado vale o nome digitado
 * pelo jogador; sem nome, cai no rótulo genérico "Personalizado".
 */
function getBackgroundLabel(bgObj) {
  if (!bgObj) return "Personalizado";
  if (!bgObj.isCustom) return bgObj.name;
  const typed = ((character.customBg && character.customBg.name) || "").trim();
  return typed || "Personalizado";
}

/**
 * Lista os níveis do personagem, na ordem, dizendo de qual classe cada um veio.
 *
 * O app guarda só quantos níveis o personagem tem em cada classe, não a ordem
 * em que foram ganhos. A convenção aqui é a mesma que o cálculo de vida já
 * usava: primeiro todos os da classe principal, depois os da segunda. Serve
 * tanto para a conta automática quanto para rotular os campos do modo manual.
 */
function listarNiveis(class1Obj, class2Obj) {
  const niveis = [];
  for (let i = 0; i < (character.level1 || 0); i++) {
    niveis.push({ classe: class1Obj, dado: class1Obj.hitDie });
  }
  if (class2Obj && character.level2 > 0) {
    for (let i = 0; i < character.level2; i++) {
      niveis.push({ classe: class2Obj, dado: class2Obj.hitDie });
    }
  }
  return niveis.map((n, i) => ({ ...n, nivel: i + 1 }));
}

/* Último máximo conhecido, para saber de quanto o máximo mudou */
let _ultimoMaxHp = null;

/**
 * Mantém os Pontos de Vida atuais coerentes com o máximo.
 *
 * Qualquer coisa que mexa no máximo — modo de vida, nível, classe,
 * Constituição, talento, valor digitado num nível — passa por aqui. Quem
 * estava ferido continua com o mesmo tanto de dano (o atual anda junto com o
 * máximo), e o atual nunca fica acima do máximo nem abaixo de zero.
 *
 * A primeira passada só anota o máximo: abrir o app ou carregar uma ficha
 * salva não é "mudança" e não pode mexer nos PV que o jogador tinha.
 */
function ajustarPvAtuaisAoMaximo(maxHp) {
  if (!maxHp || maxHp < 1) return;

  // Máximo digitado à mão na ficha manda mais que a conta automática.
  const override = parseInt(hasOv("hpMax") ? sheetOv().hpMax : NaN, 10);
  const teto = Number.isFinite(override) && override > 0 ? override : maxHp;

  const anterior = _ultimoMaxHp;
  _ultimoMaxHp = teto;

  const atual = character.currentHp;

  // Personagem recém-criado nasce com a vida cheia, não com 0. Antes a
  // conferência era "histórico vazio", mas o Assistente anota no histórico
  // (arma equipada, magia preparada, talento) antes de haver classe e PV: a
  // ficha chegava ao fim da criação com 0 PV. Agora vale a marca própria — e,
  // em ficha salva antes dela, o 0 só é real se houve dano ou morte.
  const caiuDeVerdade = (character.hpLog || []).some(e => e.tipo === "dano" || e.tipo === "morte");
  if (atual === null || atual === undefined || (!atual && !character.pvIniciado && !caiuDeVerdade)) {
    character.currentHp = teto;
    character.pvIniciado = true;
    return;
  }
  character.pvIniciado = true;

  // Quem está caído a 0 PV continua caído: subir de nível não levanta ninguém.
  if (atual === 0) return;

  // Primeira passada (abrir o app, carregar ficha salva) só confere o teto.
  if (anterior === null || anterior === teto) {
    character.currentHp = Math.min(atual, teto);
    return;
  }

  const antes = atual;
  character.currentHp = Math.max(0, Math.min(teto, antes + (teto - anterior)));

  if (character.currentHp !== antes) {
    logHpEvent("edicao", `Máximo mudou para ${teto} PV — atuais ajustados`, character.currentHp);
  }
}

/**
 * Pontos de Vida máximos, no modo escolhido no Passo 2.
 *
 * O 1º nível é sempre o dado cheio — o livro não dá opção ali. Do 2º em diante
 * é que entra o modo: metade+1 (padrão), dado cheio (vida completa) ou o valor
 * que o jogador digitou para aquele nível.
 *
 * O modificador de Constituição entra em TODOS os níveis, inclusive nos
 * digitados à mão: o campo manual guarda a rolagem do dado, não o total, senão
 * mudar a Constituição depois deixaria a ficha errada e calada.
 */
function somarPontosDeVida(class1Obj, class2Obj, conMod) {
  const niveis = listarNiveis(class1Obj, class2Obj);
  if (!niveis.length) return 0;

  const modo = character.hpMode || "average";
  let total = 0;

  niveis.forEach((n, i) => {
    if (!n.dado) return;
    let dado;
    if (i === 0) {
      dado = n.dado;                                  // 1º nível: sempre cheio
    } else if (modo === "max") {
      dado = n.dado;
    } else if (modo === "manual") {
      const digitado = parseInt((character.hpRolls || {})[n.nivel], 10);
      dado = Number.isFinite(digitado)
        ? Math.min(n.dado, Math.max(1, digitado))
        : Math.floor(n.dado / 2) + 1;                 // ainda não digitado
    } else {
      dado = Math.floor(n.dado / 2) + 1;
    }
    total += dado + conMod;
  });

  return Math.max(niveis.length, total);   // nunca menos de 1 PV por nível
}

/**
 * Retorna o ID do Talento de Origem concedido pelo Antecedente atual
 * (oficial => bg.feat; personalizado => escolha do jogador no painel custom)
 */
function getOriginFeatId() {
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  if (!bgObj) return null;
  if (bgObj.isCustom) return character.customBg.feat || null;
  // Antecedente com talento à escolha (Pirata): vale o que o jogador marcou
  if (bgObj.featChoice) return character.backgroundFeat !== "none" ? character.backgroundFeat : null;
  return bgObj.feat || null;
}

/**
 * Perícias que o antecedente concede.
 *
 * Três formatos convivem: o oficial fechado (`skills`), o personalizado (duas
 * escolhas no painel) e o que deixa escolher de uma lista (`skillChoices`,
 * como o Pirata). Toda a conta de perícias passa por aqui para não haver três
 * versões da mesma regra espalhadas pelo código.
 */
function getBackgroundSkillIds() {
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  if (!bgObj) return [];
  if (bgObj.isCustom) return [character.customBg.skill1, character.customBg.skill2].filter(Boolean);
  if (bgObj.skillChoices) {
    return (character.backgroundSkills || []).slice(0, bgObj.skillChoices.count).filter(Boolean);
  }
  return (bgObj.skills || []).slice();
}

/**
 * Retorna o objeto do Talento de Origem concedido pelo Antecedente atual
 */
function getOriginFeatObj() {
  const id = getOriginFeatId();
  return id ? (DND5E_DATA.feats.find(f => f.id === id) || null) : null;
}

/**
 * ID do Talento de Origem extra do Humano (traço Versátil), ou null.
 *
 * Guardado separado do talento do antecedente porque o Humano fica com os
 * dois, e trocar de espécie não pode levar junto o talento que veio do
 * antecedente — nem o contrário.
 */
function getHumanOriginFeatId() {
  if (character.species !== "human") return null;
  const id = character.humanOriginFeat;
  if (!id || id === "none") return null;
  return DND5E_DATA.feats.some(f => f.id === id && f.type === "origin") ? id : null;
}

function getHumanOriginFeatObj() {
  const id = getHumanOriginFeatId();
  return id ? (DND5E_DATA.feats.find(f => f.id === id) || null) : null;
}

/** Talentos de Origem adicionados à mão, já resolvidos em objeto */
function getExtraOriginFeatObjs() {
  return (character.extraOriginFeats || [])
    .map(id => DND5E_DATA.feats.find(f => f.id === id && f.type === "origin"))
    .filter(Boolean);
}

/**
 * Adiciona um Talento de Origem avulso.
 *
 * Recusa o que já está valendo por outro caminho — o do antecedente, o do
 * Humano ou um já adicionado: repetir o mesmo talento não dobra efeito nenhum,
 * e a lista ficaria dizendo uma coisa que a ficha não faz.
 */
function addExtraOriginFeat(id) {
  const f = DND5E_DATA.feats.find(x => x.id === id && x.type === "origin");
  if (!f) return;

  if (getActiveFeatIds().includes(id)) {
    showToast(`${f.name} já está valendo nesta ficha.`);
    return;
  }

  if (!Array.isArray(character.extraOriginFeats)) character.extraOriginFeats = [];
  character.extraOriginFeats.push(id);

  renderHumanOriginFeat();
  updateFeatsList();
  renderSpellsCatalog();
  recalculateCharacter();
  saveToLocalStorage();
  showToast(`✨ ${f.name} adicionado como Talento de Origem.`);
}

function removeExtraOriginFeat(id) {
  character.extraOriginFeats = (character.extraOriginFeats || []).filter(x => x !== id);
  updateFeatsList();
  renderSpellsCatalog();
  recalculateCharacter();
  saveToLocalStorage();
}

/**
 * Mostra (ou esconde) o seletor do Talento de Origem extra do Humano e
 * preenche a lista com os talentos de origem do livro.
 */
function renderHumanOriginFeat() {
  const bloco = document.getElementById("humanFeatGroup");
  const select = document.getElementById("selectHumanOriginFeat");
  if (!bloco || !select) return;

  const ehHumano = character.species === "human";
  bloco.style.display = ehHumano ? "" : "none";
  if (!ehHumano) return;

  const originFeats = DND5E_DATA.feats.filter(f => f.type === "origin");
  select.innerHTML = "";

  const vazio = document.createElement("option");
  vazio.value = "none";
  vazio.textContent = "— Escolha o talento extra —";
  select.appendChild(vazio);

  const doAntecedente = getOriginFeatId();
  // O antecedente já concede um: repetir o mesmo talento não dobra nada,
  // então ele fica marcado para o jogador não gastar a escolha à toa.
  const primeiraOpcao = select.querySelector('option[value="none"]');
  preencherSelectPorFonte(select, originFeats,
    f => f.id === doAntecedente ? `${f.name} — já vem do antecedente` : f.name,
    primeiraOpcao ? primeiraOpcao.outerHTML : "");

  select.value = character.humanOriginFeat || "none";

  const previa = document.getElementById("humanFeatPreview");
  if (previa) {
    const escolhido = getHumanOriginFeatObj();
    previa.innerHTML = escolhido
      ? `<strong style="color:#fbbf24;">${escolhido.name}</strong><br>${escolhido.desc}`
      : "";
  }
}

/**
 * Campos de vida por nível do modo "editável por nível".
 *
 * Um campo por nível a partir do 2º, rotulado com o dado daquela classe, para
 * o jogador digitar o que rolou de verdade na mesa. O 1º fica só como leitura:
 * é sempre o dado cheio.
 */
function renderHpPorNivel() {
  const grade = document.getElementById("hpPorNivelGrid");
  const resumo = document.getElementById("hpModeResumo");
  const select = document.getElementById("selectHpMode");
  if (!grade) return;

  if (select) select.value = character.hpMode || "average";

  const class1Obj = resolveClassObj(character.class1, 1);
  const class2Obj = resolveClassObj(character.class2, 2);
  const niveis = class1Obj ? listarNiveis(class1Obj, class2Obj || null) : [];

  const manual = (character.hpMode || "average") === "manual";
  grade.style.display = manual && niveis.length ? "" : "none";

  if (!niveis.length) {
    grade.innerHTML = "";
    _assinaturaHpPorNivel = null;
    if (resumo) resumo.textContent = "Escolha a classe no Passo 1 para o app saber o Dado de Vida.";
    return;
  }

  // Refazer o HTML a cada tecla tiraria o foco do campo que está sendo
  // digitado — e recalculateCharacter roda a cada tecla. Só remonta quando a
  // ESTRUTURA muda: modo, classes ou níveis.
  const assinatura = [character.hpMode, character.class1, character.level1,
                      character.class2, character.level2].join("|");
  if (assinatura === _assinaturaHpPorNivel) {
    atualizarResumoHp(resumo);
    return;
  }
  _assinaturaHpPorNivel = assinatura;

  if (manual) {
    grade.innerHTML = niveis.map((n, i) => {
      const nome = (n.classe.name || "").split(" (")[0];
      if (i === 0) {
        return `
          <label class="hp-nivel-campo is-fixo" title="O 1º nível é sempre o dado cheio">
            <span class="hp-nivel-rotulo">Nív. 1 · d${n.dado}</span>
            <input type="number" class="form-control" value="${n.dado}" disabled>
          </label>`;
      }
      const val = (character.hpRolls || {})[n.nivel];
      return `
        <label class="hp-nivel-campo" title="${nome} — role 1d${n.dado}">
          <span class="hp-nivel-rotulo">Nív. ${n.nivel} · d${n.dado}</span>
          <input type="number" class="form-control hp-nivel-input" data-nivel="${n.nivel}"
                 min="1" max="${n.dado}" inputmode="numeric" placeholder="${Math.floor(n.dado / 2) + 1}"
                 value="${val === undefined || val === "" ? "" : val}">
        </label>`;
    }).join("");
  } else {
    grade.innerHTML = "";
  }

  atualizarResumoHp(resumo);
}

/** Assinatura da última grade montada, para não remontar a cada tecla */
let _assinaturaHpPorNivel = null;

function atualizarResumoHp(resumo) {
  if (!resumo) return;
  const porModo = {
    average: "Cada nível depois do 1º vale metade do Dado de Vida + 1, somado ao seu modificador de Constituição.",
    max: "Cada nível vale o Dado de Vida cheio. Vida bem mais alta — combine com a mesa antes.",
    manual: "Digite o resultado do dado de cada nível. O modificador de Constituição continua sendo somado por fora, então mudar Constituição depois já corrige a ficha sozinho. Campo vazio conta como metade + 1."
  };
  const nivelTotal = character.level1 +
    (character.class2 && character.class2 !== "none" ? character.level2 : 0);

  // No 1º nível os três modos dão o mesmo número: o dado cheio. Dizer isso
  // evita a impressão de que "vida completa" está sem efeito.
  const aviso = nivelTotal <= 1
    ? " No 1º nível o Dado de Vida sempre entra cheio, então este modo só passa a mudar alguma coisa a partir do 2º nível."
    : "";

  resumo.textContent = porModo[character.hpMode || "average"] + aviso;
}

/**
 * Retorna o nome amigável da ferramenta do antecedente personalizado
 */
function getCustomBgToolName() {
  if (character.customBg.tool === "custom") {
    return character.customBg.toolCustom || "Ferramenta Personalizada";
  }
  for (const cat of DND5E_DATA.tools) {
    const found = cat.items.find(i => i.id === character.customBg.tool);
    if (found) return found.name;
  }
  return character.customBg.tool || "Ferramentas de Ladrão";
}

/**
 * Retorna a lista de idiomas formatada do personagem
 */
function getFormattedLanguages() {
  const list = [...character.languages];
  getClassChoiceLanguages().forEach(l => { if (!list.includes(l)) list.push(l); });

  // Idiomas concedidos por uma espécie personalizada entram junto dos demais.
  const spCustom = resolveSpeciesObj(character.species);
  if (spCustom && spCustom.isCustom) {
    (spCustom.languages || []).forEach(l => { if (!list.includes(l)) list.push(l); });
  }
  // Comum entra de brinde só depois que o jogador marcou algum idioma — numa
  // ficha ainda em branco o campo tem que ficar vazio.
  if (list.length && !list.some(l => l.startsWith("Comum"))) {
    list.unshift("Comum (Common)");
  }
  if (character.customLanguages && character.customLanguages.trim()) {
    const extras = character.customLanguages.split(",").map(s => s.trim()).filter(Boolean);
    extras.forEach(ext => {
      if (!list.includes(ext)) list.push(ext);
    });
  }
  return list.join(", ");
}

/**
 * As chaves de bônus do antecedente que valem no modo atual.
 */
function bgBonusKeys() {
  return character.backgroundBonusMode === "+2/+1"
    ? ["primary", "secondary"]
    : ["primary", "secondary", "tertiary"];
}

/**
 * Garante que cada bônus do antecedente caia num atributo diferente.
 *
 * O livro não deixa empilhar dois bônus de antecedente no mesmo atributo, então
 * repetição aqui é estado inválido: a primeira escolha fica de pé e as demais
 * são empurradas para o primeiro atributo ainda livre da lista do antecedente.
 */
function normalizeBackgroundBonuses(validAbilities) {
  if (!validAbilities.length) return;
  const bonuses = character.backgroundBonuses;
  const usados = [];
  bgBonusKeys().forEach(key => {
    let valor = bonuses[key];
    if (!validAbilities.includes(valor) || usados.includes(valor)) {
      valor = validAbilities.find(a => !usados.includes(a)) || validAbilities[0];
    }
    bonuses[key] = valor;
    usados.push(valor);
  });
}

/**
 * Quanto o Antecedente soma num atributo, já sem contar repetição.
 *
 * Os seletores não deixam escolher o mesmo atributo duas vezes, mas uma ficha
 * antiga (ou salva antes disso) pode chegar com repetição. Aqui a segunda
 * aparição simplesmente não conta: o bônus nunca empilha no mesmo atributo.
 */
function bonusDeAntecedente(abId) {
  const bonuses = character.backgroundBonuses;
  const usados = [];
  let total = 0;
  bgBonusKeys().forEach(key => {
    const valor = bonuses[key];
    if (!valor || valor === "none" || usados.includes(valor)) return;
    usados.push(valor);
    if (valor !== abId) return;
    total += (character.backgroundBonusMode === "+2/+1" && key === "primary") ? 2 : 1;
  });
  return total;
}

/**
 * As <option>s de um seletor de bônus, já sem os atributos que os outros
 * seletores pegaram — escolher um atributo o tira das outras listas.
 */
function bgBonusOptions(validAbilities, key, sinal) {
  const bonuses = character.backgroundBonuses;
  const tomados = bgBonusKeys().filter(k => k !== key).map(k => bonuses[k]);
  return validAbilities
    .filter(a => a === bonuses[key] || !tomados.includes(a))
    .map(a => `<option value="${a}" ${bonuses[key] === a ? 'selected' : ''}>${sinal} em ${DND5E_DATA.abilities.find(ab => ab.id === a).name}</option>`)
    .join('');
}

/**
 * Atualiza os seletores de bônus de atributo (+2/+1 ou +1/+1/+1) do Antecedente (Passo 2)
 */
function updateBackgroundBonusSelectors() {
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  const container = document.getElementById("backgroundBonusSelectors");
  const customPanel = document.getElementById("customBackgroundPanel");

  if (!container || !bgObj) return;

  if (bgObj.isCustom) {
    if (customPanel) customPanel.style.display = "block";
  } else {
    if (customPanel) customPanel.style.display = "none";
  }

  const validAbilities = bgObj.abilityOptions || [];

  // O personagem começa sem bônus escolhido ("none"). Assim que um antecedente
  // entra, o estado passa a apontar para opções que existem no seletor — e
  // nunca duas vezes para o mesmo atributo.
  normalizeBackgroundBonuses(validAbilities);
  
  let html = `
    <div class="form-group">
      <label class="form-label">Modo de Distribuição</label>
      <select class="form-control" id="selectBgBonusMode">
        <option value="+2/+1" ${character.backgroundBonusMode === '+2/+1' ? 'selected' : ''}>+2 em um / +1 em outro</option>
        <option value="+1/+1/+1" ${character.backgroundBonusMode === '+1/+1/+1' ? 'selected' : ''}>+1 em três atributos</option>
      </select>
    </div>
  `;

  if (character.backgroundBonusMode === "+2/+1") {
    html += `
      <div class="form-group">
        <label class="form-label">Atributo Primário (+2)</label>
        <select class="form-control" id="selectBgPrimary">
          ${bgBonusOptions(validAbilities, 'primary', '+2')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Atributo Secundário (+1)</label>
        <select class="form-control" id="selectBgSecondary">
          ${bgBonusOptions(validAbilities, 'secondary', '+1')}
        </select>
      </div>
    `;
  } else {
    html += `
      <div class="form-group">
        <label class="form-label">Primeiro (+1)</label>
        <select class="form-control" id="selectBgPrimary">
          ${bgBonusOptions(validAbilities, 'primary', '+1')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Segundo (+1)</label>
        <select class="form-control" id="selectBgSecondary">
          ${bgBonusOptions(validAbilities, 'secondary', '+1')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Terceiro (+1)</label>
        <select class="form-control" id="selectBgTertiary">
          ${bgBonusOptions(validAbilities, 'tertiary', '+1')}
        </select>
      </div>
    `;
  }

  container.innerHTML = html;

  document.getElementById("selectBgBonusMode").addEventListener("change", (e) => {
    character.backgroundBonusMode = e.target.value;
    updateBackgroundBonusSelectors();
    initCustomBackgroundPanel();
    renderSpeciesBackgroundSummary();
    recalculateCharacter();
  });

  // Escolher um atributo tem que tirá-lo das outras listas na hora, então cada
  // troca remonta os seletores em vez de só guardar o valor.
  const aoEscolher = (key) => (e) => {
    character.backgroundBonuses[key] = e.target.value;
    updateBackgroundBonusSelectors();
    initCustomBackgroundPanel();
    renderSpeciesBackgroundSummary();
    recalculateCharacter();
  };

  document.getElementById("selectBgPrimary").addEventListener("change", aoEscolher("primary"));
  document.getElementById("selectBgSecondary").addEventListener("change", aoEscolher("secondary"));

  const tertiaryEl = document.getElementById("selectBgTertiary");
  if (tertiaryEl) tertiaryEl.addEventListener("change", aoEscolher("tertiary"));
}

/**
 * Renderiza o resumo de Espécie e Antecedente no Passo 1
 */
function renderSpeciesBackgroundSummary() {
  const container = document.getElementById("speciesBackgroundSummary");
  const speciesObj = resolveSpeciesObj(character.species);
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);

  // Antes das escolhas o resumo não tem o que mostrar — fica vazio, não velho.
  if (!container) return;
  if (!speciesObj || !bgObj) { container.innerHTML = ""; return; }

  // Os traços da espécie oficial já estão no cartão logo abaixo do seletor
  // (e inteiros no "Ver completa"); aqui ficam só a linhagem escolhida e o
  // que depende das escolhas, para não repetir a mesma lista duas vezes.
  let traitsHtml = "";

  // Espécie personalizada não tem traços de tabela: o resumo mostra o texto
  // que o jogador escreveu, que é tudo o que o app sabe sobre ela.
  if (speciesObj.isCustom) {
    const nivelTotal = character.level1 + (character.class2 && character.class2 !== "none" ? character.level2 : 0);
    const linhas = traitsDaEspecieNoNivel(speciesObj, nivelTotal)
      .map(t => `<strong>${t.level > 1 ? `[Nvl ${t.level}] ` : ""}${t.name}:</strong> ${t.desc}`);
    const sobre = (speciesObj.about || "").replace(/\n/g, "<br>");
    traitsHtml = [sobre, ...linhas].filter(Boolean).join("<br>")
      || "<em>Descreva a espécie nos campos acima: “Sobre”, visão no escuro, idiomas, proficiências e traços por nível.</em>";
  }
  
  if (character.lineage && character.lineage !== "none") {
    const linObj = speciesObj.lineages.find(l => l.id === character.lineage);
    if (linObj) {
      traitsHtml += linObj.full
        ? `<details class="sub-feat">
             <summary><strong>${speciesObj.lineageLabel || "Linhagem"}: ${linObj.name}</strong>
               <span class="sub-feat-resumo">${linObj.desc}</span></summary>
             ${formatarTextoDeRegras(linObj.full)}
             ${fonteHtml(linObj, speciesObj.source)}
           </details>`
        : `<p><strong>${speciesObj.lineageLabel || "Linhagem"} (${linObj.name}):</strong> ${linObj.desc}</p>
           ${linObj.source && linObj.source !== speciesObj.source ? fonteHtml(linObj) : ""}`;
    }
  }

  let featDesc = "";
  let featName = bgObj.featName;
  let skillsDesc = "";
  let toolsDesc = bgObj.tools ? bgObj.tools.join(", ") : "";
  let bonusDesc = "";

  if (bgObj.isCustom) {
    const chosenFeat = DND5E_DATA.feats.find(f => f.id === character.customBg.feat);
    featName = chosenFeat ? chosenFeat.name : "Talento Customizado";
    featDesc = chosenFeat ? (chosenFeat.full || chosenFeat.desc) : "";
    const s1 = DND5E_DATA.skills.find(s => s.id === character.customBg.skill1);
    const s2 = DND5E_DATA.skills.find(s => s.id === character.customBg.skill2);
    skillsDesc = `${s1 ? s1.name : character.customBg.skill1}, ${s2 ? s2.name : character.customBg.skill2}`;
    toolsDesc = getCustomBgToolName();

    if (character.backgroundBonusMode === "+2/+1") {
      const pName = DND5E_DATA.abilities.find(a => a.id === character.backgroundBonuses.primary)?.abbr || "FOR";
      const sName = DND5E_DATA.abilities.find(a => a.id === character.backgroundBonuses.secondary)?.abbr || "CON";
      bonusDesc = `+2 em ${pName}, +1 em ${sName}`;
    } else {
      const pName = DND5E_DATA.abilities.find(a => a.id === character.backgroundBonuses.primary)?.abbr || "FOR";
      const sName = DND5E_DATA.abilities.find(a => a.id === character.backgroundBonuses.secondary)?.abbr || "DES";
      const tName = DND5E_DATA.abilities.find(a => a.id === character.backgroundBonuses.tertiary)?.abbr || "CON";
      bonusDesc = `+1 em ${pName}, +1 em ${sName}, +1 em ${tName}`;
    }
  } else {
    const featObj = getOriginFeatObj();
    featName = featObj ? featObj.name : (bgObj.featChoice ? "— escolha o talento de origem —" : bgObj.featName);
    featDesc = featObj ? (featObj.full || featObj.desc) : "";
    const ids = getBackgroundSkillIds();
    skillsDesc = ids.length
      ? ids.map(s => DND5E_DATA.skills.find(sk => sk.id === s)?.name || s).join(", ")
      : (bgObj.skillChoices ? `— escolha ${bgObj.skillChoices.count} —` : "");
  }

  const langsStr = getFormattedLanguages();

  container.innerHTML = `
    ${traitsHtml ? `<h4><i class="fa-solid fa-dna"></i> ${speciesObj.isCustom ? `Traços da Espécie (${speciesObj.name})` : (speciesObj.lineageLabel || "Linhagem")}</h4>
    <div class="especie-tracos">${traitsHtml}</div>` : ""}
    <h4><i class="fa-solid fa-scroll"></i> Antecedente (${getBackgroundLabel(bgObj)}) • Talento de Origem: ${featName}</h4>
    ${formatarTextoDeRegras(featDesc)}
    ${(() => {
      // Fonte do talento e do antecedente; quando são o mesmo livro, uma linha só.
      const featObj = bgObj.isCustom
        ? DND5E_DATA.feats.find(f => f.id === character.customBg.feat)
        : getOriginFeatObj();
      const doBg = bgObj.source || "phb24";
      const doFeat = featObj ? (featObj.source || "phb24") : doBg;
      return doFeat === doBg
        ? fonteHtml(bgObj)
        : fonteHtml(featObj).replace("Fonte:", "Fonte do talento:") + fonteHtml(bgObj).replace("Fonte:", "Fonte do antecedente:");
    })()}
    <p style="margin-top: 0.3rem; font-size: 0.8rem; color: #94a3b8;">
      <strong>Perícias:</strong> ${skillsDesc} | 
      <strong>Ferramentas:</strong> ${toolsDesc}
      ${bonusDesc ? ` | <strong>Bônus de Atributos:</strong> ${bonusDesc}` : ''}<br>
      <strong>Idiomas Conhecidos:</strong> ${langsStr}
    </p>
  `;
}

/**
 * Renderiza a grade de inputs de atributos no Passo 2
 */
function renderAbilityInputs() {
  const container = document.getElementById("abilityInputsGrid");
  container.innerHTML = "";

  DND5E_DATA.abilities.forEach(ab => {
    const val = character.baseScores[ab.id] || 10;
    const mod = Math.floor((val - 10) / 2);
    const modStr = mod >= 0 ? `+${mod}` : `${mod}`;

    const box = document.createElement("div");
    box.className = "ability-input-box";
    box.id = `box_attr_${ab.id}`;
    box.innerHTML = `
      <span class="ability-name-tag">${ab.abbr}</span>
      <div class="ability-spinner">
        <button class="spin-btn" data-attr="${ab.id}" data-delta="-1" ${character.abilityMode === 'pointbuy' && val <= 8 ? 'disabled' : ''}>-</button>
        <span class="ability-val-display" id="val_attr_${ab.id}">${val}</span>
        <button class="spin-btn" data-attr="${ab.id}" data-delta="1" ${character.abilityMode === 'pointbuy' && val >= 15 ? 'disabled' : ''}>+</button>
      </div>
      <span class="ability-mod-tag" id="mod_attr_${ab.id}">Mod: ${modStr}</span>
      <span class="ability-bonus-sub" id="bonus_sub_${ab.id}">+0 bônus</span>
    `;
    container.appendChild(box);
  });

  container.querySelectorAll(".spin-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const attr = e.target.getAttribute("data-attr");
      const delta = parseInt(e.target.getAttribute("data-delta"));
      modifyBaseScore(attr, delta);
    });
  });

  updatePointBuyBudgetDisplay();
}

/**
 * Modifica o valor base de um atributo
 */
function modifyBaseScore(attr, delta) {
  const current = character.baseScores[attr] || 10;
  const target = current + delta;

  if (character.abilityMode === "pointbuy") {
    if (target < 8 || target > 15) return;
    const newScores = { ...character.baseScores, [attr]: target };
    const cost = calculatePointBuyTotal(newScores);
    if (cost > 27) {
      showToast("⚠️ Pontos insuficientes para esta compra (máximo 27 pontos)!");
      return;
    }
  } else if (character.abilityMode === "manual" || character.abilityMode === "roll") {
    if (target < 3 || target > 30) return;
  }

  character.baseScores[attr] = target;
  renderAbilityInputs();
  recalculateCharacter();
}

/**
 * Calcula o custo de point buy
 */
function calculatePointBuyTotal(scores) {
  let total = 0;
  for (const key in scores) {
    const val = scores[key];
    total += DND5E_DATA.pointBuyCosts[val] !== undefined ? DND5E_DATA.pointBuyCosts[val] : 0;
  }
  return total;
}

/**
 * Atualiza a exibição da barra de orçamento do Point Buy
 */
function updatePointBuyBudgetDisplay() {
  const budgetBar = document.getElementById("pointBuyBudgetBar");
  const budgetVal = document.getElementById("pointBuyRemaining");
  
  if (character.abilityMode === "pointbuy") {
    budgetBar.style.display = "flex";
    const spent = calculatePointBuyTotal(character.baseScores);
    const remaining = 27 - spent;
    budgetVal.textContent = `${remaining} / 27`;
    budgetVal.style.color = remaining === 0 ? "#10b981" : remaining < 0 ? "#ef4444" : "#c084fc";
  } else {
    budgetBar.style.display = "none";
  }
}

/**
 * Rola 4d6 (descarta menor) para os 6 atributos
 */
function roll4d6Stats() {
  const historyEl = document.getElementById("rollResultsHistory");
  const results = [];
  const rolledScores = {};
  const attrs = ["str", "dex", "con", "int", "wis", "cha"];

  attrs.forEach(a => {
    const dice = [
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1
    ];
    dice.sort((x, y) => x - y);
    const dropped = dice[0];
    const sum = dice[1] + dice[2] + dice[3];
    rolledScores[a] = sum;
    results.push(`<strong>${DND5E_DATA.abilities.find(ab => ab.id === a).abbr}:</strong> [${dice.join(", ")} drop ${dropped}] = <strong>${sum}</strong>`);
  });

  character.baseScores = rolledScores;
  historyEl.innerHTML = results.join(" | ");
  renderAbilityInputs();
  recalculateCharacter();
  showToast("🎲 Atributos rolados com sucesso via 4d6!");
}

/**
 * Atualiza o seletor de perícias no Passo 3
 */
function updateSkillsSelector() {
  const container = document.getElementById("skillsSelectorGrid");
  const classObj = resolveClassObj(character.class1, 1) || EMPTY_CLASS;
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background) || EMPTY_BACKGROUND;

  if (!container) return;

  container.innerHTML = "";

  const allowedSkills = classObj.skillChoices ? classObj.skillChoices.list : [];
  const maxChoiceCount = classObj.skillChoices ? classObj.skillChoices.count : 2;
  const bgSkills = getBackgroundSkillIds();

  // A classe dá N perícias da lista dela. Antes dava para marcar qualquer uma,
  // em qualquer quantidade. Perícias fora da lista só entram por outros meios
  // (antecedente, talento, escolhas de classe ou marcando direto na ficha): aqui
  // ficam travadas, mas uma já marcada pode ser desmarcada.
  const outrasFontes = new Set([
    ...getFeatGrantedSkills().trained, ...getFeatGrantedSkills().expert, ...getClassChoiceSkills().trained
  ]);
  const daClasse = character.trainedSkills.filter(id => allowedSkills.includes(id) && !bgSkills.includes(id));
  const cheio = daClasse.length >= maxChoiceCount;

  // O contador mora no cabeçalho do bloco, visível mesmo com ele fechado
  document.getElementById("skillsChoiceLabel").innerHTML =
    `<span style="color: ${daClasse.length > maxChoiceCount ? "#ef4444" : "#c084fc"}; font-weight: 700;">${daClasse.length} / ${maxChoiceCount}</span> da lista da classe`;

  DND5E_DATA.skills.forEach(sk => {
    const isBgSkill = bgSkills.includes(sk.id);
    const isAllowed = allowedSkills.includes(sk.id);
    const isOutra = outrasFontes.has(sk.id);
    const isChecked = character.trainedSkills.includes(sk.id) || isBgSkill || isOutra;
    const travada = isBgSkill || (isOutra && !character.trainedSkills.includes(sk.id))
      || (!isChecked && (!isAllowed || cheio));
    const motivo = isBgSkill ? " [Antecedente]"
      : isOutra && !character.trainedSkills.includes(sk.id) ? " [Talento/Escolha]"
      : isAllowed ? " [Classe]"
      : character.trainedSkills.includes(sk.id) ? " [Fora da lista]" : "";

    const item = document.createElement("label");
    item.className = "skill-select-item";
    item.innerHTML = `
      <input type="checkbox" value="${sk.id}" ${isChecked ? 'checked' : ''} ${travada ? 'disabled' : ''}>
      <span><strong>${sk.name}</strong> <small style="color: #94a3b8;">(${DND5E_DATA.abilities.find(a => a.id === sk.ability).abbr})${motivo}</small></span>
    `;
    if (!isChecked && !isAllowed) item.title = "Fora da lista de perícias da classe";
    else if (!isChecked && cheio) item.title = `A classe já tem as ${maxChoiceCount} perícias`;

    const checkbox = item.querySelector("input");
    checkbox.addEventListener("change", (e) => {
      const skId = e.target.value;
      if (e.target.checked) {
        if (!character.trainedSkills.includes(skId)) {
          character.trainedSkills.push(skId);
        }
      } else {
        character.trainedSkills = character.trainedSkills.filter(s => s !== skId);
      }
      updateSkillsSelector();
      renderClassChoices();
      recalculateCharacter();
    });

    container.appendChild(item);
  });
}

/**
 * Atualiza a lista de talentos oficiais e customizados no Passo 3
 */
/* Filtros da lista de talentos. Ficam fora do `character` de propósito: são
   estado da tela, não escolha do personagem, e não devem ir para a ficha salva. */
let _featFilterState = { busca: "", tipo: "all", soMeus: false };

/* ------------------------------------------- USOS DE CARACTERÍSTICA */

/**
 * Características de uso limitado que a classe concede no nível atual.
 *
 * Os números saem da coluna própria de cada tabela de classe (Fúrias,
 * Recuperar Fôlego, Canalizar Divindade, Inimigo Favorito, Forma Selvagem,
 * Pontos de Foco, Pontos de Feitiçaria) e a recuperação vem do texto da
 * característica: umas voltam no Descanso Curto, outras só no Longo.
 */
function getLimitedUses() {
  const lista = [];

  // Uma classe pode ter mais de uma característica contada. O modelo antigo
  // guardava só uma (`limitedUse`, singular) e por isso o Guerreiro aparecia
  // com Recuperar Fôlego mas sem Surto de Ação, e Bardo, Ladino, Bruxo e Mago
  // apareciam sem característica nenhuma. Agora é lista (`limitedUses`); o
  // campo antigo continua sendo lido para não quebrar uma ficha salva com uma
  // versão de data.js anterior.
  const daClasse = (classId, nivel) => {
    const c = DND5E_DATA.classes.find(x => x.id === classId);
    if (!c || nivel < 1) return;

    const usos = Array.isArray(c.limitedUses) ? c.limitedUses
               : (c.limitedUse ? [c.limitedUse] : []);

    usos.forEach(u => {
      // Característica que só chega mais tarde (Lampejo de Genialidade no 7º)
      if (u.level && nivel < u.level) return;
      // Inspiração de Bardo e afins não têm tabela por nível: são "tantos
      // quanto o seu modificador", e mudam quando o atributo muda.
      const max = u.perAbilityMod
        ? Math.max(u.min || 1, (_ultimosMods || {})[u.perAbilityMod] || 0)
        : (u.byLevel && u.byLevel[nivel]) || 0;
      if (!max) return;

      lista.push({
        id: u.id,
        name: u.name,
        classe: c.name.split(" (")[0],
        max,
        recovery: u.recovery,
        gastos: (character.featureUses && character.featureUses[u.id]) || 0
      });
    });
  };
  daClasse(character.class1, character.level1);
  if (character.class2 && character.class2 !== "none") daClasse(character.class2, character.level2);

  // Espécie e linhagem: Ataque de Sopro, Pico de Adrenalina, Mãos Curativas...
  // `max: "pb"` = tantos quanto o Bônus de Proficiência; `level` = nível de personagem.
  const especie = DND5E_DATA.species.find(s => s.id === character.species);
  if (especie) {
    const nivelTotal = (character.level1 || 0) + (character.class2 && character.class2 !== "none" ? (character.level2 || 0) : 0);
    const pbTotal = 2 + Math.floor((Math.max(1, nivelTotal) - 1) / 4);
    const lin = (especie.lineages || []).find(l => l.id === character.lineage);
    [...(especie.limitedUses || []), ...((lin && lin.limitedUses) || [])].forEach(u => {
      if (u.level && nivelTotal < u.level) return;
      const max = u.max === "pb" ? pbTotal : u.max || 0;
      if (!max || lista.some(x => x.id === u.id)) return;
      lista.push({
        id: u.id, name: u.name, classe: especie.name.split(" (")[0], max, recovery: u.recovery,
        gastos: (character.featureUses && character.featureUses[u.id]) || 0
      });
    });
  }

  // Subclasses com recurso próprio (Dados de Superioridade do Mestre da Batalha)
  [1, 2].forEach(slot => {
    const sub = subclasseEscolhida(slot);
    if (!sub || !Array.isArray(sub.limitedUses)) return;
    const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
    sub.limitedUses.forEach(u => {
      // "SAB vezes por Descanso Longo" e afins: sai do modificador, a partir de `level`
      const max = u.perAbilityMod
        ? (nivel >= (u.level || 3) ? Math.max(u.min || 1, (_ultimosMods || {})[u.perAbilityMod] || 0) : 0)
        : (u.byLevel && u.byLevel[nivel]) || 0;
      if (!max || lista.some(x => x.id === u.id)) return;
      lista.push({
        id: u.id, name: u.name, classe: sub.name.split(" (")[0], max, recovery: u.recovery,
        gastos: (character.featureUses && character.featureUses[u.id]) || 0
      });
    });
  });

  // Talentos com usos contados (Sortudo: Pontos de Sorte = Bônus de Proficiência)
  const nivelDoPersonagem = (character.level1 || 0) + (character.class2 && character.class2 !== "none" ? (character.level2 || 0) : 0);
  const pbDoPersonagem = 2 + Math.floor((Math.max(1, nivelDoPersonagem) - 1) / 4);
  getActiveFeatIds().forEach(fid => {
    const u = USOS_DE_TALENTO[fid];
    const f = DND5E_DATA.feats.find(x => x.id === fid);
    if (!u || !f) return;
    const id = "feat:" + fid;
    lista.push({
      id, name: u.nome || f.name, classe: "Talento", tipo: "talento", recovery: u.recovery, dono: f.name,
      max: u.max === "pb" ? pbDoPersonagem : u.max,
      gastos: (character.featureUses && character.featureUses[id]) || 0
    });
  });

  // Itens com cargas (varinhas, cajados): contam mesmo guardados na mochila
  (character.customItems || []).forEach(item => {
    const max = parseInt(item.charges, 10) || 0;
    if (max <= 0) return;
    const id = "item:" + item.id;
    lista.push({
      id, name: item.name, classe: "Item", tipo: "item", max,
      recovery: item.chargeRecovery || "amanhecer", recarga: item.chargeRegain || "",
      gastos: Math.min(max, (character.featureUses && character.featureUses[id]) || 0)
    });
  });
  return lista;
}

/**
 * Talentos de 2024 com usos que se gastam e voltam no descanso. Os que
 * conjuram uma magia de graça (Tocado pelo Reino Feérico, Iniciado em Magia)
 * já são contados nas conjurações grátis e não entram aqui.
 */
const USOS_DE_TALENTO = {
  lucky: { nome: "Pontos de Sorte (Sortudo)", max: "pb", recovery: "longo" },
  mage_slayer: { nome: "Mente Protegida (Matador de Magos)", max: 1, recovery: "curto" },
  boon_fate: { nome: "Dádiva do Destino", max: 1, recovery: "curto" },
  boon_recovery: { nome: "Última Resistência (Recuperação Heroica)", max: 1, recovery: "longo" }
};

/**
 * Cargas dos itens do catálogo (SRD 5.2): quantas tem e quanto volta ao
 * amanhecer. Entram sozinhas quando o item vem do catálogo; no formulário o
 * jogador ajusta ou preenche as de um item próprio.
 */
const CARGAS_DO_CATALOGO = {
  "wand-of-magic-missiles": [7, "1d6+1"], "wand-of-web": [7, "1d6+1"], "wand-of-fireballs": [7, "1d6+1"],
  "wand-of-lightning-bolts": [7, "1d6+1"], "wand-of-binding": [7, "1d6+1"], "wand-of-paralysis": [7, "1d6+1"],
  "wand-of-fear": [7, "1d6+1"], "wand-of-polymorph": [7, "1d6+1"], "wand-of-wonder": [7, "1d6+1"],
  "wand-of-enemy-detection": [7, "1d6+1"], "wand-of-magic-detection": [3, "1d3"], "wand-of-secrets": [3, "1d3"],
  "staff-of-healing": [10, "1d6+4"], "staff-of-fire": [10, "1d6+4"], "staff-of-frost": [10, "1d6+4"],
  "staff-of-charming": [10, "1d8+2"], "staff-of-swarming-insects": [10, "1d6+4"], "staff-of-the-woodlands": [10, "1d6+4"],
  "staff-of-withering": [3, "1d3"], "staff-of-striking": [10, "1d6+4"], "staff-of-power": [20, "2d8+4"],
  "staff-of-the-magi": [50, "4d6+2"], "ring-of-the-ram": [3, "1d3"], "ring-of-shooting-stars": [6, "1d6"],
  "cape-of-the-mountebank": [1, ""], "rod-of-rulership": [1, ""], "luck-blade": [1, ""],
  "necklace-of-fireballs": [7, "", "nao"]
};

/** Quando o uso volta, em texto: "volta no Descanso Curto", "1d6+1 ao amanhecer" */
function rotuloDeRecuperacao(u) {
  if (u.recovery === "curto") return "volta no Descanso Curto";
  if (u.recovery === "nao") return "não recupera";
  if (u.recovery === "amanhecer") return `${u.recarga ? u.recarga : "todas"} ao amanhecer`;
  return "volta no Descanso Longo";
}

/** Gasta ou devolve um uso, sem passar dos limites. */
function changeFeatureUse(id, delta) {
  const item = getLimitedUses().find(u => u.id === id);
  if (!item) return;
  const novo = Math.max(0, Math.min(item.max, item.gastos + delta));
  if (novo === item.gastos) {
    if (delta > 0) showToast(`Sem usos de ${item.name.split(" (")[0]} disponíveis.`);
    return;
  }
  character.featureUses = character.featureUses || {};
  character.featureUses[id] = novo;
  logHpEvent("uso", `${item.name.split(" (")[0]}: ${item.max - novo} de ${item.max}`,
             character.currentHp || 0);
}

/** Devolve os usos que recuperam no descanso indicado ("curto" ou "longo"). */
function recoverFeatureUses(tipo) {
  const devolvidos = [];
  getLimitedUses().forEach(u => {
    if (u.recovery === "nao") return;
    // o que volta no Descanso Curto também volta no Longo; o que volta "ao
    // amanhecer" (cargas de item) conta no Longo, que é a noite de sono
    const volta = u.recovery === "curto" || tipo === "longo";
    if (!volta || !u.gastos) return;
    const rolagem = u.recarga ? rollDiceExpression(u.recarga) : null;
    const novo = rolagem ? Math.max(0, u.gastos - Math.max(0, rolagem.total)) : 0;
    character.featureUses[u.id] = novo;
    devolvidos.push(rolagem ? `${u.name.split(" (")[0]} (+${u.gastos - novo}, ${u.recarga})` : u.name.split(" (")[0]);
  });
  return devolvidos;
}

function renderFeatureUses() {
  const box = document.getElementById("featureUsesList");
  if (!box) return;
  const lista = getLimitedUses();
  box.innerHTML = lista.length
    ? lista.map(u => {
        const restam = u.max - u.gastos;
        const bolinhas = Array.from({ length: u.max }, (_, i) =>
          `<span class="uso-ponto${i < restam ? " is-cheio" : ""}"></span>`).join("");
        return `<div class="uso-linha">
          <span class="uso-nome">${escHtml(u.name.split(" (")[0])}
            <small>${escHtml(u.classe)} • ${rotuloDeRecuperacao(u)}</small>
          </span>
          <span class="uso-pontos" title="${restam} de ${u.max}">${bolinhas}</span>
          <span class="uso-botoes">
            <button type="button" class="uso-btn" data-uso="${u.id}" data-delta="1"
                    ${restam <= 0 ? "disabled" : ""} title="Gastar um uso">−</button>
            <button type="button" class="uso-btn" data-uso="${u.id}" data-delta="-1"
                    ${u.gastos <= 0 ? "disabled" : ""} title="Devolver um uso">+</button>
          </span>
        </div>`;
      }).join("")
    : '<p class="hp-dado-vazio">Esta classe não tem característica de uso limitado com contador.</p>';
}

/* ------------------------------------------------- ESPAÇOS DE MAGIA */

/**
 * Espaços de magia por círculo, do 1º ao 9º.
 *
 * Sai da mesma fonte da ficha: a tabela da classe, com o total que o jogador
 * tiver escrito à mão por cima. Sem isso, o painel e a ficha discordariam.
 */
/**
 * A linha de nove círculos da tabela oficial, no nível pedido.
 *
 * A Magia de Pacto do Bruxo não tem uma linha de nove círculos: são N espaços,
 * todos do mesmo círculo, e a tabela guarda isso como { count, level }. Quem
 * tratava toda tabela como vetor chamava .map num objeto — qualquer Bruxo
 * derrubava o painel de espaços, e a ficha A4 mostrava nove zeros. Aqui a forma
 * do pacto vira o mesmo vetor de nove posições que as outras usam.
 */
function linhaDeEspacosDaTabela(tipo, nivel) {
  const tabela = DND5E_DATA.spellSlotsTable[tipo] || DND5E_DATA.spellSlotsTable.full;
  const bruta = tabela[nivel];
  if (!bruta) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  return Array.isArray(bruta)
    ? bruta.slice()
    : Array.from({ length: 9 }, (_, i) => (i + 1 === bruta.level ? bruta.count : 0));
}

/**
 * Total de espaços de um círculo: o que o jogador escreveu na ficha vence a
 * tabela — mas só se for número.
 *
 * O campo da ficha guarda texto. Uma ficha ainda em branco guardava "" em todos
 * os círculos, e o painel de jogo descartava a linha inteira — texto vazio não
 * é zero, mas também não é um total: sobrava só o 1º círculo, o único com
 * número. Um zero guardado como texto fazia o contrário, desenhando linhas de
 * "0 de 0" para círculos que o personagem nem tem.
 */
function totalDeEspacos(auto, manual) {
  const n = parseInt(manual, 10);
  return Number.isFinite(n) ? n : auto;
}

/**
 * Espaços de magia pela regra do livro (cap. 2, Conjurador Multiclasse).
 *
 * Uma classe conjuradora só: a tabela dela, no nível DELA — antes o app usava
 * o nível total, e um Guerreiro 5 / Mago 3 tinha os espaços de um Mago 8.
 * Duas classes com Conjuração: soma os níveis de conjurador (inteiro no pleno,
 * metade arredondada para cima no Paladino e Guardião, um terço arredondado
 * para baixo no Cavaleiro Místico e Trapaceiro Arcano) e usa a tabela do
 * conjurador pleno, que é a mesma do multiclasse. A Magia de Pacto do Bruxo é
 * à parte e soma por cima.
 */
function linhaDeEspacosAutomatica() {
  const classes = [
    [resolveClassObj(character.class1, 1), character.level1 || 0],
    character.class2 !== "none" ? [resolveClassObj(character.class2, 2), character.level2 || 0] : null
  ].filter(x => x && x[0] && x[0].spellcasting && x[1] > 0);

  const vazia = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const conjuracao = classes.filter(([c]) => c.spellcasting.type !== "pact");
  const pacto = classes.filter(([c]) => c.spellcasting.type === "pact");

  let linha = vazia.slice();
  if (conjuracao.length === 1) {
    const [c, nivel] = conjuracao[0];
    linha = linhaDeEspacosDaTabela(c.spellcasting.type, nivel);
  } else if (conjuracao.length > 1) {
    const nivelDeConjurador = conjuracao.reduce((soma, [c, nivel]) => {
      const tipo = c.spellcasting.type;
      if (tipo === "half") return soma + Math.ceil(nivel / 2);
      if (tipo === "third") return soma + Math.floor(nivel / 3);
      return soma + nivel;
    }, 0);
    linha = nivelDeConjurador > 0 ? linhaDeEspacosDaTabela("full", Math.min(20, nivelDeConjurador)) : vazia.slice();
  }
  pacto.forEach(([, nivel]) => {
    linhaDeEspacosDaTabela("pact", nivel).forEach((n, i) => { linha[i] += n; });
  });
  return linha;
}

function getSpellSlotRow() {
  const linha = linhaDeEspacosAutomatica();

  const ov = sheetOv();
  return linha.map((auto, i) => {
    const manual = ov.slots && ov.slots[i + 1] ? ov.slots[i + 1].total : undefined;
    return totalDeEspacos(auto, manual);
  });
}

function changeSpellSlot(nivel, delta) {
  const totais = getSpellSlotRow();
  const total = totais[nivel - 1] || 0;
  if (!total) return;
  const gastos = character.spellSlotsExpended[nivel] || 0;
  const novo = Math.max(0, Math.min(total, gastos + delta));
  if (novo === gastos) {
    if (delta > 0) showToast(`Sem espaços de ${nivel}º círculo disponíveis.`);
    return;
  }
  character.spellSlotsExpended[nivel] = novo;
  logHpEvent("magia", `Espaço de ${nivel}º círculo: ${total - novo} de ${total}`, character.currentHp || 0);
}

/**
 * De onde vem cada magia que o personagem tem sem gastar escolha da classe.
 * O antecedente aparece separado do talento comum: no livro de 2024 ele concede
 * um talento de Origem, e é essa a diferença que o jogador quer ver.
 */
function getGrantedSpellsBySource() {
  const grupos = {};
  getGrantedSpellEntries().forEach(g => {
    const sp = DND5E_DATA.spells.find(x => x.id === g.id);
    const tipo = g.tipo || "Espécie";
    (grupos[tipo] = grupos[tipo] || []).push({
      id: g.id,
      nome: sp ? sp.name.split(" (")[0] : g.id,
      circulo: sp ? sp.level : 0,
      fonte: g.source
    });
  });
  return grupos;
}

/* Como uma magia concedida vai para a mesa. Truque é à vontade; o que vem de
   talento, antecedente ou espécie o livro de 2024 deixa conjurar uma vez por
   Descanso Longo sem gastar espaço (e com espaço, se o personagem tiver); o que
   a classe ou a subclasse concede já vem preparado e gasta espaço do círculo. */
function comoSeConjura(tipo, circulo, id) {
  if (circulo === 0) return { chave: "livre", rotulo: "à vontade" };
  // Invocação conjura "sem gastar espaço" sem limite de usos — menos o
  // Presente das Profundezas, que é uma vez por Descanso Longo.
  if (tipo === "Maestria de Magias") return { chave: "livre", rotulo: "à vontade, sem espaço" };
  if (tipo === "Ritual") return { chave: "livre", rotulo: "só como Ritual" };
  if (tipo === "Grimório") {
    if (magiaEstaPreparada(id)) return { chave: "espaco", rotulo: `espaço de ${circulo}º` };
    const sp = DND5E_DATA.spells.find(x => x.id === id);
    return sp && spellIsRitual(sp)
      ? { chave: "livre", rotulo: "só como Ritual" }
      : { chave: "nao", rotulo: "não preparada" };
  }
  if (tipo === "Subclasse (grátis)") return { chave: "gratis", rotulo: "1x por descanso longo" };
  if (tipo === "Arcana Mística") return { chave: "gratis", rotulo: "1x por descanso longo" };
  if (tipo === "Assinatura Mágica") return { chave: "gratis", rotulo: "1x por descanso curto" };
  if (tipo === "Invocação") {
    return INVOCATION_ONCE_SPELLS().has(id)
      ? { chave: "gratis", rotulo: "1x por descanso longo" }
      : { chave: "livre", rotulo: "à vontade, sem espaço" };
  }
  if (tipo === "Talento" || tipo === "Antecedente" || tipo === "Espécie") {
    return { chave: "gratis", rotulo: "1x por descanso longo" };
  }
  return { chave: "espaco", rotulo: `espaço de ${circulo}º` };
}

/**
 * As magias que podem ser conjuradas de graça, uma vez por Descanso Longo.
 *
 * Elas não aparecem na tabela de espaços — o Passo Nebuloso do talento é de 2º
 * círculo num Paladino de 3º nível, que não tem espaço de 2º — e sem um lugar
 * para marcar o uso, a única conta que a mesa tinha era a memória do jogador.
 */
function getFreeCastSpells() {
  return getGrantedSpellEntries().map(g => {
    const sp = DND5E_DATA.spells.find(x => x.id === g.id);
    const circulo = sp ? sp.level : 0;
    const modo = comoSeConjura(g.tipo || "Espécie", circulo, g.id);
    if (modo.chave !== "gratis") return null;
    return {
      id: g.id,
      nome: sp ? sp.name.split(" (")[0] : g.id,
      circulo,
      fonte: g.source,
      tipo: g.tipo || "Espécie",
      gastos: (character.freeCasts && character.freeCasts[g.id]) || 0
    };
  }).filter(Boolean);
}

/** Gasta ou devolve a conjuração grátis de uma magia */
function changeFreeCast(id, delta) {
  const item = getFreeCastSpells().find(m => m.id === id);
  if (!item) return;
  const novo = Math.max(0, Math.min(1, item.gastos + delta));
  if (novo === item.gastos) {
    if (delta > 0) showToast(`${item.nome} já foi conjurada de graça neste descanso.`);
    return;
  }
  character.freeCasts = character.freeCasts || {};
  character.freeCasts[id] = novo;
  logHpEvent("magia", `${item.nome}: conjuração grátis ${novo ? "gasta" : "de volta"}`, character.currentHp || 0);
}

function renderSpellSlots() {
  const box = document.getElementById("spellSlotsPanel");
  if (!box) return;
  const totais = getSpellSlotRow();
  const temAlgum = totais.some(t => t > 0);

  /* Até onde mostrar as linhas de círculo: o maior círculo com espaço, ou o
     maior círculo de magia que está na ficha. Um Paladino de 3º nível com Passo
     Nebuloso pelo talento precisa ver que não tem espaço de 2º — antes a linha
     simplesmente não existia, e a magia aparecia na lista de origem sem nada
     acima dizendo com o que se conjura. */
  const circuloDeMagiaNaFicha = () => {
    const ids = [...(character.spellsKnown || []), ...getGrantedSpellEntries().map(g => g.id)];
    return ids.reduce((maior, id) => {
      const sp = DND5E_DATA.spells.find(x => x.id === id);
      return sp && sp.level > maior ? sp.level : maior;
    }, 0);
  };
  const ultimoCirculo = Math.max(
    totais.reduce((m, t, i) => (t > 0 ? i + 1 : m), 0),
    circuloDeMagiaNaFicha()
  );

  const linhas = totais.map((total, i) => {
    const nivel = i + 1;
    if (!total) {
      // Sem nenhum espaço de magia (Guerreiro, Ladino...), a linha vazia é só
      // ruído: as magias grátis de espécie/talento aparecem logo abaixo.
      if (!temAlgum || nivel > ultimoCirculo) return "";
      return `<div class="uso-linha is-vazia">
        <span class="uso-nome">${nivel}º Círculo <small>sem espaços neste nível</small></span>
      </div>`;
    }
    const gastos = character.spellSlotsExpended[nivel] || 0;
    const restam = total - gastos;
    const bolinhas = Array.from({ length: total }, (_, k) =>
      `<span class="uso-ponto${k < restam ? " is-cheio is-magia" : ""}"></span>`).join("");
    return `<div class="uso-linha">
      <span class="uso-nome">${nivel}º Círculo <small>${restam} de ${total}</small></span>
      <span class="uso-pontos" title="${restam} de ${total}">${bolinhas}</span>
      <span class="uso-botoes">
        <button type="button" class="uso-btn" data-slot="${nivel}" data-delta="1"
                ${restam <= 0 ? "disabled" : ""} title="Gastar um espaço">−</button>
        <button type="button" class="uso-btn" data-slot="${nivel}" data-delta="-1"
                ${gastos <= 0 ? "disabled" : ""} title="Devolver um espaço">+</button>
      </span>
    </div>`;
  }).join("");

  // Conjurações grátis (talento, antecedente, espécie): uma por Descanso Longo,
  // sem gastar espaço. Ficam junto dos espaços porque é ali que se conta o que
  // ainda dá para conjurar hoje.
  const gratis = getFreeCastSpells().map(m => {
    const restam = 1 - m.gastos;
    return `<div class="uso-linha">
      <span class="uso-nome">${m.nome}
        <small>${m.circulo === 0 ? "truque" : `${m.circulo}º círculo`} • ${m.tipo.toLowerCase()}, sem gastar espaço • volta no Descanso Longo</small>
      </span>
      <span class="uso-pontos" title="${restam} de 1"><span class="uso-ponto${restam ? " is-cheio is-magia" : ""}"></span></span>
      <span class="uso-botoes">
        <button type="button" class="uso-btn" data-freecast="${m.id}" data-delta="1"
                ${restam <= 0 ? "disabled" : ""} title="Gastar a conjuração grátis">−</button>
        <button type="button" class="uso-btn" data-freecast="${m.id}" data-delta="-1"
                ${m.gastos <= 0 ? "disabled" : ""} title="Devolver a conjuração grátis">+</button>
      </span>
    </div>`;
  }).join("");

  const grupos = getGrantedSpellsBySource();
  // "Classe" entrou junto das outras: sem ela, as magias concedidas pela
  // própria classe (Destruição Divina, Marca do Predador...) eram contadas na
  // capacidade mas não apareciam em nenhuma linha de origem.
  const ordem = ["Classe", "Subclasse", "Subclasse (grátis)", "Ritual", "Invocação", "Pacto do Tomo", "Arcana Mística", "Maestria de Magias", "Assinatura Mágica", "Espécie", "Talento", "Antecedente"];

  // Uma linha por origem. Capacidade (o que dá para escolher) e concessão (o que
  // já vem pronto) são coisas diferentes e aparecem separadas: um Paladino com
  // Iniciado em Magia tem truques pelo talento, não pela classe.
  const cap = getSpellCapacityInfo(_ultimosMods || {});
  const idsConcedidos = new Set(cap.grantedSpells.map(g => g.id));
  const escolhidas = (character.spellsKnown || []).filter(id => !idsConcedidos.has(id));
  const spellDe = (id) => DND5E_DATA.spells.find(x => x.id === id);
  const ehTruque = (id) => {
    const sp = spellDe(id);
    return sp && sp.level === 0;
  };
  const truquesEscolhidos = escolhidas.filter(ehTruque).length;
  // Com grimório só a preparada conta no limite; as outras ficam no grimório
  const magiasEscolhidas = escolhidas.filter(id => !ehTruque(id) && magiaEstaPreparada(id)).length;

  const porCirculo = (a, b) => (a.circulo - b.circulo) || a.nome.localeCompare(b.nome);

  /* Um item da lista aberta: nome, círculo e o "i" que abre a descrição inteira
     — a mesma do catálogo, para não haver duas versões do mesmo texto. */
  const itemHtml = (m) => {
    const sp = spellDe(m.id);
    const aberta = _magiaInfoAberta.has(m.id);
    const modo = comoSeConjura(m.tipo, m.circulo, m.id);
    // No grimório dá para preparar e despreparar daqui mesmo, depois do
    // Descanso Longo, sem voltar ao Passo 4.
    const prep = m.tipo === "Grimório" ? magiaEstaPreparada(m.id) : null;
    return `<div class="magia-item">
      <span class="magia-item-nome"${m.fonte ? ` title="${String(m.fonte).replace(/"/g, "&quot;")}"` : ""}>
        ${m.nome} <small>${m.circulo === 0 ? "truque" : `${m.circulo}º`}</small>
      </span>
      <span class="magia-item-modo is-${modo.chave}">${modo.rotulo}</span>
      ${prep !== null ? `<button type="button" class="spell-prep-btn${prep ? " is-on" : ""}" data-preparar="${m.id}"
                                 title="${prep ? "Despreparar" : "Preparar"}"><i class="fa-solid ${prep ? "fa-check" : "fa-book"}"></i> ${prep ? "Preparada" : "Preparar"}</button>` : ""}
      ${m.fonte ? `<small class="magia-item-fonte">${m.fonte}</small>` : ""}
      ${sp ? `<button type="button" class="magia-item-info${aberta ? " is-open" : ""}" data-magia-info="${m.id}"
                      title="Ver a descrição da magia"><i class="fa-solid fa-info"></i></button>` : ""}
      ${sp ? `<div class="magia-item-desc" data-magia-desc="${m.id}"${aberta ? "" : " hidden"}>${buildSpellInfoHtml(sp)}</div>` : ""}
    </div>`;
  };

  /* Uma linha de contagem. Quando há magias por trás do número, ganha o "+"
     que abre a lista; o estado de aberto/fechado mora fora do render porque o
     painel se redesenha a cada espaço gasto. */
  const linhaConta = (chave, tipo, texto, magias, alerta) => {
    const lista = (magias || []).slice().sort(porCirculo);
    const temLista = lista.length > 0;
    const aberto = temLista && _magiaOrigemAberta.has(chave);
    return `<div class="magia-conta${alerta ? " is-alerta" : ""}">
         ${temLista
           ? `<button type="button" class="magia-conta-exp" data-origem="${chave}"
                      title="${aberto ? "Fechar" : "Ver as magias"}">${aberto ? "−" : "+"}</button>`
           : `<span class="magia-conta-exp is-vazio"></span>`}
         <span class="magia-conta-tipo">${tipo}</span>
         <span class="magia-conta-num">${texto}</span>
       </div>
       ${temLista ? `<div class="magia-conta-lista" data-origem-lista="${chave}"${aberto ? "" : " hidden"}>${lista.map(itemHtml).join("")}</div>` : ""}`;
  };

  /* Conhecida × preparada, como no livro de 2024. Truque é conhecido; magia que
     só sai como Ritual (Coração Selvagem) ou pela Arcana Mística também é
     conhecida sem entrar na lista de preparadas. O resto — o que foi escolhido
     no catálogo e o que alguma característica deixa sempre preparado — é
     preparada. Dentro de cada seção, uma linha por origem. */
  // "Subclasse (Juramento da Devoção (Oath of Devotion))" → sem o nome em inglês
  const semIngles = (txt) => String(txt || "").replace(/\s\([^()]*\)(?=\))/g, "");
  const ehConhecida = (m) => m.circulo === 0 || m.tipo === "Ritual" || m.tipo === "Arcana Mística";
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const contagem = (lista) => {
    const truques = lista.filter(m => m.circulo === 0).length;
    const partes = [];
    if (truques) partes.push(plural(truques, "truque", "truques"));
    if (lista.length - truques) partes.push(plural(lista.length - truques, "magia", "magias"));
    return partes.join(" · ");
  };

  // Limites: de onde vêm as vagas que o jogador preenche pelo catálogo (a
  // classe, a linhagem do Alto Elfo, a vaga em aberto de um talento).
  const limites = cap.breakdown.map((b, i) => {
    const partes = [];
    if (b.truques) partes.push(plural(b.truques, "truque", "truques"));
    if (b.preparadas) partes.push(plural(b.preparadas, "preparada", "preparadas"));
    const rotulo = b.detalhe === "talento" ? `${b.origem || "Talento"} · ${b.fonte}` : b.fonte.replace(/\s\([^()]*\)/, "");
    return linhaConta(`cap-${i}`, rotulo, partes.join(" · "));
  });

  const escolhidasItens = escolhidas.map(id => {
    const sp = spellDe(id);
    return { id, nome: sp ? sp.name.split(" (")[0] : id, circulo: sp ? sp.level : 0, fonte: "", tipo: "Catálogo" };
  });
  const escTruques = escolhidasItens.filter(m => m.circulo === 0);
  const escMagias = escolhidasItens.filter(m => m.circulo > 0 && magiaEstaPreparada(m.id));

  // Se só uma fonte dá vagas (o Alto Elfo que não é conjurador, por exemplo),
  // o rótulo já diz de onde veio o truque escolhido.
  const fonteUnica = (campo) => {
    const fontes = cap.breakdown.filter(b => b[campo] > 0);
    if (fontes.length !== 1) return "";
    const b = fontes[0];
    return ` (${b.detalhe === "talento" ? b.fonte : b.fonte.replace(/\s\([^()]*\)/, "").replace(/ nível \d+$/, "")})`;
  };

  const conhecidas = [];
  const preparadas = [];
  if (escTruques.length || cap.maxCantrips) {
    conhecidas.push(linhaConta("conh-catalogo", `Escolhidos no catálogo${fonteUnica("truques")}`,
      `${escTruques.length} / ${cap.maxCantrips} truques`, escTruques, truquesEscolhidos > cap.maxCantrips));
  }
  // O grimório inteiro, preparadas e não preparadas: é o livro do Mago
  if (usaGrimorio()) {
    const versado = cap.versado;
    const grats = new Set(versado ? versado.ids : []);
    const noLivro = escolhidasItens.filter(m => m.circulo > 0 && !grats.has(m.id)).map(m => ({ ...m, tipo: "Grimório" }));
    const semPreparar = escolhidasItens.filter(m => m.circulo > 0).length - escMagias.length;
    conhecidas.push(linhaConta("conh-grimorio", "Grimório (Mago)",
      `${noLivro.length} / ${cap.maxGrimorio} · ${semPreparar} sem preparar`, noLivro, noLivro.length > cap.maxGrimorio));
    // As vagas grátis da subclasse aparecem à parte: só aceitam a escola dela
    if (versado) {
      const livres = escolhidasItens.filter(m => grats.has(m.id)).map(m => ({ ...m, tipo: versado.nome }));
      conhecidas.push(linhaConta("conh-versado", `${versado.nome} (grátis)`,
        `${versado.usados} / ${versado.total} de ${versado.escola}`, livres));
    }
  }
  if (escMagias.length || cap.maxPrepared) {
    preparadas.push(linhaConta("prep-catalogo", `Escolhidas no catálogo${fonteUnica("preparadas")}`,
      `${escMagias.length} / ${cap.maxPrepared}`, escMagias, magiasEscolhidas > cap.maxPrepared));
  }

  const acima = escolhidas.map(spellDe).filter(magiaAcimaDoCirculo);
  if (acima.length) {
    preparadas.push(`<p class="invoc-aviso"><i class="fa-solid fa-triangle-exclamation"></i> Acima do círculo que o personagem prepara: ${acima.map(sp => `${sp.name.split(" (")[0]} (${sp.level}º)`).join(", ")}</p>`);
  }

  ordem.filter(k => grupos[k]).forEach(k => {
    const itens = grupos[k].map(m => ({ ...m, tipo: k, fonte: semIngles(m.fonte) }));
    const conh = itens.filter(ehConhecida);
    const prep = itens.filter(m => !ehConhecida(m));
    const linha = (lista) => {
      const fontes = [...new Set(lista.map(m => m.fonte))];
      return fontes.length === 1 && fontes[0]
        ? { rotulo: fontes[0], lista: lista.map(m => ({ ...m, fonte: "" })) }
        : { rotulo: k, lista };
    };
    if (conh.length) { const l = linha(conh); conhecidas.push(linhaConta(`conh-${k}`, l.rotulo, contagem(conh), l.lista)); }
    if (prep.length) { const l = linha(prep); preparadas.push(linhaConta(`prep-${k}`, l.rotulo, `${contagem(prep)} · sempre`, l.lista)); }
  });

  const secao = (icone, titulo, dica, linhasSecao) => linhasSecao.length
    ? `<div class="magia-secao">
         <div class="magia-secao-titulo"><i class="fa-solid ${icone}"></i> ${titulo}</div>
         <p class="magia-contas-dica">${dica}</p>
         ${linhasSecao.join("")}
       </div>`
    : "";

  // Um personagem que não conjura nada não precisa ver "Esta classe não tem
  // espaços de magia" nem uma linha "Escolhidas 0 / 0 truques · 0 / 0
  // preparadas": são três avisos dizendo a mesma coisa, e a mesma coisa é
  // "isto aqui não é para você". O bloco inteiro sai do painel.
  const temMagia = temAlgum
    || cap.maxCantrips > 0
    || cap.maxPrepared > 0
    || cap.grantedSpells.length > 0
    || escolhidas.length > 0;

  const bloco = document.getElementById("blocoMagias");
  if (bloco) bloco.style.display = temMagia ? "" : "none";

  if (!temMagia) {
    box.innerHTML = "";
    return;
  }

  // Aqui já se sabe que o personagem lida com magia de alguma forma. Se ainda
  // assim não tem espaços (um Bruxo de truque só, um Guerreiro com Iniciado em
  // Magia), a frase explica a ausência em vez de deixar um vazio sem motivo.
  box.innerHTML = (temAlgum || linhas ? linhas : '<p class="hp-dado-vazio">Esta classe não tem espaços de magia neste nível.</p>')
    + gratis
    + `<div class="magia-contas">
         <div class="cond-cabeca"><span>Magias</span></div>
         <p class="magia-contas-dica">Toque no <strong>+</strong> para ver as magias de cada origem e no <strong>i</strong> para a descrição.</p>
         ${secao("fa-book-open", "Truques e magias conhecidas", "Não entram na lista de preparadas.", conhecidas)}
         ${secao("fa-wand-sparkles", "Magias preparadas", "As escolhidas no catálogo contam no limite; as outras vêm sempre preparadas.", preparadas)}
         ${secao("fa-scale-balanced", "Limites de escolha", "De onde vêm as vagas preenchidas pelo catálogo.", limites)}
       </div>`;
}

/* Quais origens e quais descrições estão abertas. Fica fora do render porque o
   painel se redesenha inteiro a cada espaço de magia gasto, e fechar na cara do
   jogador o que ele acabou de abrir no meio do turno é perder a informação. */
const _magiaOrigemAberta = new Set();
const _magiaInfoAberta = new Set();

/** Abre/fecha uma origem ou a descrição de uma magia no painel de jogo */
function toggleMagiaPainel(e) {
  const prep = e.target.closest("[data-preparar]");
  if (prep && prep.closest("#spellSlotsPanel")) {
    alternarPreparo(prep.getAttribute("data-preparar"));
    renderSpellsCatalog();
    recalculateCharacter();
    return true;
  }

  const exp = e.target.closest("[data-origem]");
  if (exp) {
    const chave = exp.getAttribute("data-origem");
    const lista = document.querySelector(`[data-origem-lista="${chave}"]`);
    if (!lista) return true;
    const abrir = lista.hidden;
    lista.hidden = !abrir;
    exp.textContent = abrir ? "−" : "+";
    exp.title = abrir ? "Fechar" : "Ver as magias";
    if (abrir) _magiaOrigemAberta.add(chave); else _magiaOrigemAberta.delete(chave);
    return true;
  }

  const info = e.target.closest("[data-magia-info]");
  if (info) {
    const id = info.getAttribute("data-magia-info");
    const desc = document.querySelector(`[data-magia-desc="${id}"]`);
    if (!desc) return true;
    const abrir = desc.hidden;
    desc.hidden = !abrir;
    info.classList.toggle("is-open", abrir);
    if (abrir) _magiaInfoAberta.add(id); else _magiaInfoAberta.delete(id);
    return true;
  }

  return false;
}

/* ------------------------------------------------------------- CONDIÇÕES */

/**
 * Texto da condição na forma do livro: a frase de abertura e, abaixo, um item
 * por efeito com o título em destaque. O parágrafo corrido de antes escondia
 * exatamente a parte que se consulta no meio do turno.
 */
function conditionHtml(c) {
  const itens = (c.effects || []).map(e =>
    `<li><strong>${e.title}.</strong> ${e.text}</li>`).join("");
  return `<strong class="cond-titulo">${c.name}</strong>
    <p class="cond-intro">${c.intro || ""}</p>
    ${itens ? `<ul class="cond-efeitos">${itens}</ul>` : `<p>${c.desc}</p>`}`;
}

function hasCondition(id) {
  return (character.conditions || []).includes(id);
}

/**
 * Liga ou desliga uma condição. A Exaustão é diferente: em vez de ligar e
 * desligar, ela sobe de nível (1 a 6, e no 6 o personagem morre), então os
 * botões dela mexem no nível.
 */
function toggleCondition(id) {
  if (!Array.isArray(character.conditions)) character.conditions = [];
  const cond = DND5E_DATA.conditions.find(c => c.id === id);
  if (!cond) return;
  const i = character.conditions.indexOf(id);
  if (i >= 0) {
    character.conditions.splice(i, 1);
    if (id === "exaustao") character.exhaustionLevel = 0;
    logHpEvent("condicao", `Saiu de ${cond.name.split(" (")[0]}`, character.currentHp || 0);
  } else {
    character.conditions.push(id);
    if (id === "exaustao" && !character.exhaustionLevel) character.exhaustionLevel = 1;
    logHpEvent("condicao", `Ficou ${cond.name.split(" (")[0]}`, character.currentHp || 0);
  }
}

/** Sobe ou desce o nível de Exaustão, entre 0 e 6. */
function changeExhaustion(delta) {
  const antes = character.exhaustionLevel || 0;
  const novo = Math.max(0, Math.min(6, antes + delta));
  if (novo === antes) return;
  character.exhaustionLevel = novo;
  character.conditions = character.conditions || [];
  const marcada = character.conditions.includes("exaustao");
  if (novo > 0 && !marcada) character.conditions.push("exaustao");
  if (novo === 0 && marcada) character.conditions = character.conditions.filter(c => c !== "exaustao");
  logHpEvent("condicao", `Exaustão nível ${novo}`, character.currentHp || 0);
  if (novo === 6) showToast("💀 Exaustão nível 6: o personagem morre.");
}

/**
 * Painel de condições: uma etiqueta por condição, com o texto do livro no
 * clique do "i". As condições mudam rolagem e movimento, e ficar lembrando
 * quais estão ativas de cabeça é o que mais atrasa o turno.
 */
function renderConditions() {
  const box = document.getElementById("conditionsList");
  if (!box) return;
  box.innerHTML = (DND5E_DATA.conditions || []).map(c => {
    const on = hasCondition(c.id);
    const nivel = c.id === "exaustao" ? (character.exhaustionLevel || 0) : 0;
    return `
      <div class="cond-item${on ? " is-on" : ""}">
        <button type="button" class="cond-btn" data-cond="${c.id}" title="${c.name}">
          <i class="fa-solid ${c.icon}"></i>
          <span>${c.name.split(" (")[0]}${c.id === "exaustao" && nivel ? ` ${nivel}` : ""}</span>
        </button>
        ${c.id === "exaustao" ? `
          <span class="cond-niveis">
            <button type="button" class="cond-nivel" data-exaustao="-1" title="Baixar um nível">−</button>
            <button type="button" class="cond-nivel" data-exaustao="1" title="Subir um nível">+</button>
          </span>` : ""}
        <button type="button" class="cond-info" data-cond-info="${c.id}" title="O que diz o livro">
          <i class="fa-solid fa-circle-info"></i>
        </button>
      </div>`;
  }).join("");

  const ativas = (character.conditions || []).length;
  const resumo = document.getElementById("conditionsResumo");
  if (resumo) {
    resumo.textContent = ativas ? `${ativas} ativa(s)` : "nenhuma ativa";
  }
  // A lista das 15 condições fica recolhida; abre sozinha quando alguma
  // está valendo, para não esconder o que muda a rolagem.
  const bloco = document.getElementById("conditionsBloco");
  if (bloco && ativas && !bloco.open) bloco.open = true;
}

/* ---------------------------------------------- CONTROLE DE PONTOS DE VIDA */

const HP_LOG_ICONE = {
  dano: "fa-burst", cura: "fa-kit-medical", temp: "fa-shield-halved",
  dado: "fa-dice-d6", descanso: "fa-moon", condicao: "fa-triangle-exclamation",
  rolagem: "fa-dice-d20", uso: "fa-bolt-lightning",
  magia: "fa-wand-sparkles", arma: "fa-gavel", talento: "fa-star",
  edicao: "fa-pen-to-square", morte: "fa-skull", combate: "fa-flag-checkered"
};

/** Últimos acontecimentos de vida, do mais recente para o mais antigo. */
function renderHpLog() {
  const box = document.getElementById("hpLogLista");
  if (!box) return;
  const log = character.hpLog || [];
  if (!log.length) {
    box.innerHTML = '<p class="hp-log-vazio">Nada registrado ainda. Dano, cura, temporários e descansos aparecem aqui.</p>';
    return;
  }
  box.innerHTML = log.map(e => `
    <div class="hp-log-linha is-${e.tipo}">
      <i class="fa-solid ${HP_LOG_ICONE[e.tipo] || "fa-circle"}"></i>
      <span class="hp-log-texto">${e.texto}</span>
      <span class="hp-log-pv">${e.pv} PV</span>
      <span class="hp-log-hora">${e.hora}</span>
    </div>`).join("");
}

/* Quantos acontecimentos ficam guardados. O suficiente para reconstruir um
   combate sem inchar a ficha salva. */
const HP_LOG_MAX = 30;

/**
 * Anota um acontecimento de vida. `pv` é como o personagem ficou depois dele,
 * para a lista poder ser lida de cima para baixo sem refazer as contas.
 */
function logHpEvent(tipo, texto, pv) {
  if (!Array.isArray(character.hpLog)) character.hpLog = [];
  character.hpLog.unshift({
    tipo,
    texto,
    pv,
    hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  });
  character.hpLog = character.hpLog.slice(0, HP_LOG_MAX);
}

/**
 * Dados de Vida do personagem: um bloco por classe, com o dado e o total.
 * Em multiclasse são dois blocos, e cada um se gasta separado.
 */
function getHitDicePools() {
  const blocos = [];
  const add = (classId, nivel) => {
    const c = DND5E_DATA.classes.find(x => x.id === classId);
    if (!c || !c.hitDie || nivel < 1) return;
    const chave = `d${c.hitDie}`;
    const existente = blocos.find(b => b.chave === chave);
    if (existente) existente.total += nivel;
    else blocos.push({ chave, faces: c.hitDie, total: nivel, classe: c.name.split(" (")[0] });
  };
  add(character.class1, character.level1);
  if (character.class2 && character.class2 !== "none") add(character.class2, character.level2);
  return blocos;
}

function hitDiceSpentOf(chave) {
  return (character.hitDiceSpent && character.hitDiceSpent[chave]) || 0;
}

/**
 * Aplica dano. Os Pontos de Vida Temporários absorvem primeiro e não voltam
 * depois — é assim no livro, e era o erro mais fácil de cometer na mão.
 */
function applyDamage(valor) {
  const dano = Math.max(0, Math.floor(valor) || 0);
  if (!dano) return;
  const temp = character.tempHp || 0;
  const absorvido = Math.min(temp, dano);
  character.tempHp = temp - absorvido;
  character.currentHp = Math.max(0, (character.currentHp || 0) - (dano - absorvido));
  const resto = dano - absorvido;
  logHpEvent("dano", `−${dano}${absorvido ? ` (${absorvido} nos temporários)` : ""}`, character.currentHp);
  showToast(`💥 ${dano} de dano${absorvido ? ` (${absorvido} nos temporários)` : ""} — ${character.currentHp} PV`);
  if (character.currentHp === 0) showToast("💀 Você caiu a 0 PV: comece os testes de resistência de morte.");
  return resto;
}

/** Cura, sem passar do máximo. Não mexe nos temporários, que são à parte. */
function applyHealing(valor, maxHp) {
  const cura = Math.max(0, Math.floor(valor) || 0);
  if (!cura) return;
  const antes = character.currentHp || 0;
  character.currentHp = Math.min(maxHp, antes + cura);
  logHpEvent("cura", `+${character.currentHp - antes}`, character.currentHp);
  showToast(`💚 ${character.currentHp - antes} PV recuperados — ${character.currentHp} de ${maxHp}`);
}

/**
 * Pontos de Vida Temporários não somam: o livro manda escolher entre o valor
 * novo e o que já existe, e ficar com o maior.
 */
function applyTempHp(valor) {
  const novo = Math.max(0, Math.floor(valor) || 0);
  const atual = character.tempHp || 0;
  if (novo <= atual) {
    showToast(`🛡️ Você já tem ${atual} PV temporários — eles não se somam, fica o maior.`);
    return;
  }
  character.tempHp = novo;
  logHpEvent("temp", `${novo} temporários${atual ? ` (no lugar de ${atual})` : ""}`, character.currentHp || 0);
  showToast(`🛡️ ${novo} PV temporários${atual ? ` (substituindo ${atual})` : ""}`);
}

/** Gasta um Dado de Vida: rola o dado + modificador de Constituição e cura. */
function spendHitDie(chave, maxHp, conMod) {
  const bloco = getHitDicePools().find(b => b.chave === chave);
  if (!bloco) return;
  if (hitDiceSpentOf(chave) >= bloco.total) {
    showToast(`Sem Dados de Vida ${chave} disponíveis.`);
    return;
  }
  const rolagem = Math.floor(Math.random() * bloco.faces) + 1;
  const cura = Math.max(0, rolagem + conMod);
  character.hitDiceSpent = character.hitDiceSpent || {};
  character.hitDiceSpent[chave] = hitDiceSpentOf(chave) + 1;
  const antes = character.currentHp || 0;
  character.currentHp = Math.min(maxHp, antes + cura);
  const modStr = conMod >= 0 ? `+${conMod}` : `${conMod}`;
  logHpEvent("dado", `Dado de Vida ${chave}(${rolagem}) ${modStr} = +${character.currentHp - antes}`, character.currentHp);
  showToast(`🎲 Dado de Vida ${chave}(${rolagem}) ${modStr} = ${cura} — ${character.currentHp} de ${maxHp} PV`);
}

/**
 * Descanso Curto: não cura por si só. Quem recupera Pontos de Vida é gastar
 * Dado de Vida, e é isso que o registro deixa claro — anotar o descanso separa
 * um combate do outro na leitura do histórico.
 */
function shortRest() {
  const devolvidos = recoverFeatureUses("curto");
  // Assinatura Mágica volta no Descanso Curto, as outras conjurações grátis só no Longo
  getFreeCastSpells().filter(m => m.tipo === "Assinatura Mágica" && m.gastos).forEach(m => {
    character.freeCasts[m.id] = 0;
    devolvidos.push(m.nome);
  });
  logHpEvent("descanso", `Descanso Curto${devolvidos.length ? ` — ${devolvidos.join(", ")} de volta` : ""}`,
             character.currentHp || 0);
  showToast(`☕ Descanso Curto${devolvidos.length ? ` — ${devolvidos.join(", ")} recuperado(s)` : ""}. Gaste Dados de Vida para recuperar Pontos de Vida.`);
}

/**
 * Descanso Longo: PV cheios, temporários zerados e metade dos Dados de Vida de
 * volta (arredondando para baixo, no mínimo 1), como manda o livro.
 */
function longRest(maxHp) {
  character.currentHp = maxHp;
  character.tempHp = 0;
  const recuperados = [];
  getHitDicePools().forEach(b => {
    const gastos = hitDiceSpentOf(b.chave);
    if (!gastos) return;
    const volta = Math.max(1, Math.floor(b.total / 2));
    const novo = Math.max(0, gastos - volta);
    character.hitDiceSpent[b.chave] = novo;
    recuperados.push(`${gastos - novo} ${b.chave}`);
  });
  character.deathSaves = { succ1: false, succ2: false, succ3: false, fail1: false, fail2: false, fail3: false };
  // "Completar um Descanso Longo remove 1 dos seus níveis de Exaustão."
  if (character.exhaustionLevel > 0) changeExhaustion(-1);
  recoverFeatureUses("longo");
  // Conjurações grátis de talento, antecedente e espécie voltam no Longo
  const gratisGastas = Object.values(character.freeCasts || {}).filter(v => v > 0).length;
  if (gratisGastas) {
    character.freeCasts = {};
    recuperados.push(`${gratisGastas} conjuração(ões) grátis`);
  }

  // "Você recupera todos os espaços de magia gastos" no Descanso Longo
  const gastosAntes = Object.values(character.spellSlotsExpended || {}).reduce((a, b) => a + b, 0);
  if (gastosAntes) {
    for (let n = 1; n <= 9; n++) character.spellSlotsExpended[n] = 0;
    recuperados.push("todos os espaços de magia");
  }
  logHpEvent("descanso", `Descanso Longo${recuperados.length ? ` — ${recuperados.join(" e ")} de volta` : ""}`, maxHp);
  showToast(`🌙 Descanso Longo — ${maxHp} PV${recuperados.length ? `, ${recuperados.join(" e ")} de volta` : ""}`);
}

/**
 * Desenha o painel de vida. Os números vêm da própria ficha, para o painel e a
 * ficha nunca discordarem.
 */
/* Enquanto verdadeiro, o resumo do painel de vida vira os três campos
   editáveis. Um de cada vez, e sempre fechado depois de salvar ou cancelar. */
let _editandoPv = false;

/** Liga os eventos dos campos de edição de PV recém-criados */
function ligarEdicaoDePv() {
  const campos = document.getElementById("hpEditCampos");
  if (!campos) return;

  // O bloco todo mora dentro de um <summary>: qualquer clique que chegue lá
  // abre ou fecha o painel. Ele para aqui.
  campos.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); });

  campos.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); salvarEdicaoDePv(); }
    if (e.key === "Escape") { e.preventDefault(); fecharEdicaoDePv(); }
  });

  const ok = document.getElementById("btnHpEditOk");
  const cancelar = document.getElementById("btnHpEditCancelar");
  if (ok) ok.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); salvarEdicaoDePv(); });
  if (cancelar) cancelar.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); fecharEdicaoDePv(); });

  const atual = document.getElementById("hpEditAtual");
  if (atual) { atual.focus(); atual.select(); }
}

function fecharEdicaoDePv() {
  _editandoPv = false;
  renderHpTracker();
}

/**
 * Grava os três números digitados.
 *
 * O máximo entra como edição manual da ficha (o mesmo caminho de quem digita
 * direto no campo da ficha A4), e não como um valor solto: assim ele sobrevive
 * ao próximo recálculo em vez de ser reescrito pela conta automática.
 */
function salvarEdicaoDePv() {
  const ler = (id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const n = parseInt(el.value, 10);
    return Number.isFinite(n) ? n : null;
  };

  const campoMax = document.getElementById("sheetHpMax");
  const maxAntigo = parseInt(campoMax?.value, 10) || 0;

  let novoMax = ler("hpEditMax");
  if (novoMax === null || novoMax < 1) novoMax = Math.max(1, maxAntigo);

  let novoAtual = ler("hpEditAtual");
  if (novoAtual === null) novoAtual = novoMax;
  novoAtual = Math.max(0, Math.min(novoMax, novoAtual));

  let novoTemp = ler("hpEditTemp");
  novoTemp = novoTemp === null ? 0 : Math.max(0, novoTemp);

  if (campoMax && novoMax !== maxAntigo) {
    campoMax.value = novoMax;
    campoMax.dispatchEvent(new Event("input", { bubbles: true }));
  }

  character.currentHp = novoAtual;
  character.pvIniciado = true;
  character.tempHp = novoTemp;

  _editandoPv = false;
  logHpEvent("edicao", `Vida ajustada à mão — ${novoAtual} / ${novoMax} PV` +
    (novoTemp ? ` +${novoTemp} temp` : ""), novoAtual);
  saveToLocalStorage();
  renderHpTracker();
  showToast(`✏️ ${novoAtual} / ${novoMax} PV${novoTemp ? ` +${novoTemp} temp` : ""}`);
}

function renderHpTracker() {
  const resumo = document.getElementById("hpTrackerResumo");
  const dados = document.getElementById("hpTrackerDados");
  if (!resumo || !dados) return;

  const maxHp = parseInt(document.getElementById("sheetHpMax")?.value, 10) || 0;
  const atual = character.currentHp !== null && character.currentHp !== undefined
    ? character.currentHp : maxHp;
  const temp = character.tempHp || 0;

  // O resumo é o que se vê com o painel recolhido: vida, temporários e as
  // condições ativas, que são o que muda a rolagem do turno.
  const nomesCond = (character.conditions || []).map(id => {
    const c = DND5E_DATA.conditions.find(x => x.id === id);
    if (!c) return null;
    const curto = c.name.split(" (")[0];
    return id === "exaustao" && character.exhaustionLevel
      ? `${curto} ${character.exhaustionLevel}`
      : curto;
  }).filter(Boolean);

  const botaoCaneta = document.getElementById("btnHpEditar");

  if (_editandoPv) {
    // Os três números editáveis ocupam o lugar do resumo. Ficam dentro do
    // <summary>, então tudo aqui precisa impedir a propagação do clique: sem
    // isso, mexer num campo abriria e fecharia o painel a cada toque.
    resumo.innerHTML = `
      <span class="hp-edit-campos" id="hpEditCampos">
        <input type="number" class="hp-edit-num" id="hpEditAtual" inputmode="numeric"
               value="${atual}" title="Pontos de Vida atuais" aria-label="Pontos de Vida atuais">
        <span class="hp-edit-sep">/</span>
        <input type="number" class="hp-edit-num" id="hpEditMax" inputmode="numeric" min="1"
               value="${maxHp}" title="Pontos de Vida máximos" aria-label="Pontos de Vida máximos">
        <span class="hp-edit-rotulo">PV</span>
        <span class="hp-edit-sep">+</span>
        <input type="number" class="hp-edit-num is-temp" id="hpEditTemp" inputmode="numeric" min="0"
               value="${temp}" title="Pontos de Vida Temporários" aria-label="Pontos de Vida Temporários">
        <span class="hp-edit-rotulo">temp</span>
        <button type="button" class="hp-edit-btn is-ok" id="btnHpEditOk" title="Salvar (Enter)">
          <i class="fa-solid fa-check"></i>
        </button>
        <button type="button" class="hp-edit-btn" id="btnHpEditCancelar" title="Cancelar (Esc)">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </span>`;
    if (botaoCaneta) botaoCaneta.style.display = "none";
    ligarEdicaoDePv();
  } else {
    if (botaoCaneta) botaoCaneta.style.display = "";
    resumo.innerHTML = `<strong>${atual}</strong> / ${maxHp} PV` +
      (temp ? ` <span class="hp-temp-tag">+${temp} temp</span>` : "") +
      (atual === 0 ? ' <span class="hp-caido-tag">caído</span>' : "") +
      nomesCond.map(n => ` <span class="hp-cond-tag">${n}</span>`).join("");
  }

  renderHpLog();
  renderCombatSummary();
  renderConditions();
  renderFeatureUses();
  renderSpellSlots();

  const blocos = getHitDicePools();
  dados.innerHTML = blocos.length
    ? blocos.map(b => {
        const gastos = hitDiceSpentOf(b.chave);
        const restantes = b.total - gastos;
        return `<div class="hp-dado-linha">
          <span class="hp-dado-nome">${b.chave} <small>${b.classe}</small></span>
          <span class="hp-dado-conta">${restantes} de ${b.total}</span>
          <button type="button" class="btn btn-secondary btn-sm" data-gastar="${b.chave}"
                  ${restantes <= 0 ? "disabled" : ""} title="Rolar ${b.chave} + Constituição e curar">
            <i class="fa-solid fa-dice-d6"></i> Gastar
          </button>
        </div>`;
      }).join("")
    : '<p class="hp-dado-vazio">Escolha a classe no Passo 1 para o app saber os seus Dados de Vida.</p>';
}

/* ------------------------------------------- RESUMO DE COMBATE (PAINEL DE PV) */

let _editandoCombate = false;

const escHtml = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Rola ataque e dano de uma linha da tabela de ataques.
 * O dano vem como "1d6 +5 Perfurante" ou "1d8 +3 + 1d4 Cortante": a expressão
 * inteira é rolada (antes só o primeiro dado, e o +5 ficava de fora).
 */
function rolarLinhaDeAtaque(row) {
  const texto = String(row.damage || "");
  const m = texto.match(/^([\dd+\-\s]+?)\s*([A-Za-zÀ-ú]{2,}.*)?$/);
  const expr = m ? m[1].replace(/\s+/g, "") : "";
  const tipo = m && m[2] ? m[2].trim() : "";
  const parsed = parseDiceExpression(expr);
  const d20 = Math.floor(Math.random() * 20) + 1;
  const atk = parseInt(row.atk, 10) || 0;
  const atkStr = atk >= 0 ? `+${atk}` : `${atk}`;
  const tag = d20 === 20 ? " 🌟 CRÍTICO!" : d20 === 1 ? " 💀 FALHA CRÍTICA!" : "";
  let danoTxt = "";
  if (parsed) {
    let total = parsed.fixo;
    const partes = parsed.dados.map(d => {
      const rolls = Array.from({ length: d.qtd }, () => Math.floor(Math.random() * d.faces) + 1);
      total += d.sinal * rolls.reduce((a, b) => a + b, 0);
      return `${d.qtd}d${d.faces}[${rolls.join(",")}]`;
    });
    const fixo = parsed.fixo ? (parsed.fixo > 0 ? ` +${parsed.fixo}` : ` ${parsed.fixo}`) : "";
    danoTxt = `<br>💥 <strong>Dano:</strong> ${partes.join(" + ")}${fixo} = <strong>${Math.max(1, total)} ${escHtml(tipo)}</strong>`;
  } else if (texto) {
    danoTxt = `<br>💥 ${escHtml(texto)}`;
  }
  showToast(`⚔️ <strong>${escHtml(row.name)}:</strong> d20(${d20}) ${atkStr} = <strong>${d20 + atk}</strong>${tag}${danoTxt}`);
}

/** Linhas de ataque com nome (armas, itens, ataques e magias da ficha) */
function linhasDeAtaqueDaFicha() {
  return (sheetOv().weaponRows || []).filter(r => r.name && r.name.trim());
}

/** Salvaguardas como estão na ficha (com proficiência e edição manual) */
function salvaguardasDaFicha() {
  return DND5E_DATA.abilities.map(ab => {
    const el = document.querySelector(`.of-prof-line-item.is-save .of-prof-bonus[data-roll="Salvaguarda de ${ab.name}"]`);
    const mod = el ? parseInt(el.getAttribute("data-mod"), 10) || 0 : 0;
    const prof = !!el && !!el.parentElement.querySelector(".of-prof-mark.is-prof");
    const manual = (sheetOv().saveOv || {})[ab.id];
    return { id: ab.id, abbr: ab.abbr, nome: ab.name, mod, prof, manual: manual !== undefined && manual !== null && manual !== "" };
  });
}

/**
 * Quadro logo abaixo dos PV com o que se consulta a cada turno: CA,
 * Iniciativa, Deslocamento, salvaguardas e ataques. Tudo vem da ficha, então
 * edições feitas lá aparecem aqui e vice-versa.
 */
function renderCombatSummary(forcar = false) {
  const box = document.getElementById("combatSummary");
  if (!box) return;
  // Um recálculo no meio da edição não pode apagar o que está sendo digitado
  if (_editandoCombate && !forcar && box.querySelector(".combate-edit")) return;
  const val = (id) => (document.getElementById(id)?.value || "").trim();
  const ca = val("sheetAC"), init = val("sheetInitiative"), desloc = val("sheetSpeed");
  const saves = salvaguardasDaFicha();
  const ataques = linhasDeAtaqueDaFicha();
  const sinal = (n) => (n >= 0 ? `+${n}` : `${n}`);
  const caManual = hasOv("ac");

  if (!character.class1 || character.class1 === "none") {
    box.innerHTML = "";
    box.hidden = true;
    return;
  }
  box.hidden = false;

  if (_editandoCombate) {
    box.innerHTML = `
      <div class="cond-cabeca"><span>Combate — editando</span></div>
      <div class="combate-edit">
        <label class="combate-edit-campo"><span>CA</span>
          <input type="number" class="hp-edit-num" id="combEditCA" inputmode="numeric" value="${escHtml(ca)}"></label>
        ${saves.map(s => `<label class="combate-edit-campo"><span>${s.abbr}</span>
          <input type="text" class="hp-edit-num" data-comb-save="${s.id}" inputmode="numeric" value="${sinal(s.mod)}"
                 title="Salvaguarda de ${s.nome}"></label>`).join("")}
      </div>
      ${ataques.length ? `<div class="combate-edit-ataques">
        ${ataques.map(r => `<div class="combate-edit-ataque" data-comb-row="${escHtml(r.uid)}">
          <span class="combate-atk-nome">${escHtml(r.name)}</span>
          <input type="text" class="hp-edit-num" data-comb-field="atk" value="${escHtml(r.atk)}" title="Bônus de ataque ou CD">
          <input type="text" class="combate-edit-dano" data-comb-field="damage" value="${escHtml(r.damage)}" title="Dano e tipo">
        </div>`).join("")}
      </div>` : ""}
      <div class="combate-edit-acoes">
        <button type="button" class="hp-edit-btn is-ok" id="btnCombEditOk" title="Salvar (Enter)"><i class="fa-solid fa-check"></i></button>
        <button type="button" class="hp-edit-btn" id="btnCombEditCancelar" title="Cancelar (Esc)"><i class="fa-solid fa-xmark"></i></button>
        <button type="button" class="hp-edit-btn combate-auto" id="btnCombEditAuto"
                title="Descarta as edições manuais de CA, salvaguardas e ataques e volta à conta do app">
          <i class="fa-solid fa-rotate-left"></i> Automático</button>
      </div>`;
    ligarEdicaoDeCombate();
    return;
  }

  box.innerHTML = `
    <div class="cond-cabeca">
      <span>Combate</span>
      <button type="button" class="hp-editar" id="btnCombateEditar" title="Editar CA, salvaguardas e ataques" aria-label="Editar combate">
        <i class="fa-solid fa-pen-to-square"></i>
      </button>
    </div>
    <div class="combate-stats">
      <span class="combate-stat${caManual ? " is-manual" : ""}" title="Classe de Armadura${caManual ? " (editada à mão)" : ""}">
        <i class="fa-solid fa-shield-halved"></i><strong>${escHtml(ca || "—")}</strong><small>CA</small></span>
      <button type="button" class="combate-stat is-rola" data-comb-roll="Iniciativa" data-comb-mod="${parseInt(init, 10) || 0}" title="Rolar Iniciativa">
        <i class="fa-solid fa-bolt"></i><strong>${escHtml(init || "—")}</strong><small>Iniciativa</small></button>
      <span class="combate-stat" title="Deslocamento"><i class="fa-solid fa-person-running"></i><strong>${escHtml(desloc || "—")}</strong><small>Desloc.</small></span>
    </div>
    <div class="combate-sub">Salvaguardas <small>clique para rolar</small></div>
    <div class="combate-saves">
      ${saves.map(s => `<button type="button" class="combate-save${s.prof ? " is-prof" : ""}${s.manual ? " is-manual" : ""}"
          data-comb-roll="Salvaguarda de ${s.nome}" data-comb-mod="${s.mod}"
          title="Rolar salvaguarda de ${s.nome}${s.prof ? " (proficiente)" : ""}${s.manual ? " — editada à mão" : ""}">
          <small>${s.abbr}</small><strong>${sinal(s.mod)}</strong></button>`).join("")}
    </div>
    ${ataques.length ? `<div class="combate-sub">Ataques</div><div class="combate-ataques">
      ${ataques.map(r => `<button type="button" class="combate-ataque${r.edited ? " is-manual" : ""}" data-comb-atk="${escHtml(r.uid)}"
          title="Rolar ataque e dano${r.edited ? " (linha editada à mão)" : ""}">
        <span class="combate-atk-nome">${escHtml(r.name)}</span>
        <span class="combate-atk-bonus">${escHtml(r.atk || "—")}</span>
        <span class="combate-atk-dano">${escHtml(r.damage || "")}</span>
        ${r.notes ? `<span class="combate-atk-notas">${escHtml(r.notes)}</span>` : ""}
      </button>`).join("")}
    </div>` : '<p class="hp-dado-vazio">Nenhum ataque na ficha ainda — equipe armas no Passo 5.</p>'}`;

  const caneta = document.getElementById("btnCombateEditar");
  if (caneta) caneta.addEventListener("click", () => { _editandoCombate = true; renderCombatSummary(true); });
  box.querySelectorAll("[data-comb-roll]").forEach(b => b.addEventListener("click", () =>
    rollDiceCheck(b.getAttribute("data-comb-roll"), parseInt(b.getAttribute("data-comb-mod"), 10) || 0)));
  box.querySelectorAll("[data-comb-atk]").forEach(b => b.addEventListener("click", () => {
    const row = linhasDeAtaqueDaFicha().find(r => r.uid === b.getAttribute("data-comb-atk"));
    if (row) rolarLinhaDeAtaque(row);
  }));
}

function ligarEdicaoDeCombate() {
  const box = document.getElementById("combatSummary");
  if (!box.dataset.teclas) {
    box.dataset.teclas = "1";
    box.addEventListener("keydown", (e) => {
      if (!_editandoCombate) return;
      if (e.key === "Enter") { e.preventDefault(); salvarEdicaoDeCombate(); }
      if (e.key === "Escape") { e.preventDefault(); _editandoCombate = false; renderCombatSummary(); }
    });
  }
  document.getElementById("btnCombEditOk").addEventListener("click", salvarEdicaoDeCombate);
  document.getElementById("btnCombEditCancelar").addEventListener("click", () => { _editandoCombate = false; renderCombatSummary(); });
  document.getElementById("btnCombEditAuto").addEventListener("click", () => {
    const ov = sheetOv();
    delete ov.ac;
    ov.saveOv = {};
    ov.weaponRows.forEach(r => { if (r.srcId) r.edited = false; });
    _editandoCombate = false;
    logHpEvent("edicao", "Combate voltou ao cálculo automático (CA, salvaguardas e ataques)", character.currentHp || 0);
    recalculateCharacter();
    showToast("CA, salvaguardas e ataques voltaram ao cálculo do app.");
  });
  const ca = document.getElementById("combEditCA");
  if (ca) { ca.focus(); ca.select(); }
}

/**
 * Grava o que foi digitado como edição manual da ficha — o mesmo caminho de
 * quem digita direto na ficha A4 —, para sobreviver ao próximo recálculo.
 */
function salvarEdicaoDeCombate() {
  const ov = sheetOv();
  const mudancas = [];
  const caEl = document.getElementById("combEditCA");
  const caAtual = (document.getElementById("sheetAC")?.value || "").trim();
  if (caEl && caEl.value.trim() !== caAtual) {
    ov.ac = caEl.value.trim();
    mudancas.push(`CA ${ov.ac}`);
  }
  const saves = salvaguardasDaFicha();
  document.querySelectorAll("[data-comb-save]").forEach(inp => {
    const id = inp.getAttribute("data-comb-save");
    const antes = saves.find(s => s.id === id);
    const n = parseInt(String(inp.value).replace(/\s/g, ""), 10);
    if (!Number.isFinite(n) || !antes || n === antes.mod) return;
    if (!ov.saveOv || typeof ov.saveOv !== "object") ov.saveOv = {};
    ov.saveOv[id] = n >= 0 ? `+${n}` : `${n}`;
    mudancas.push(`Salv. ${antes.abbr} ${ov.saveOv[id]}`);
  });
  document.querySelectorAll("[data-comb-row]").forEach(linha => {
    const row = (ov.weaponRows || []).find(r => r.uid === linha.getAttribute("data-comb-row"));
    if (!row) return;
    linha.querySelectorAll("[data-comb-field]").forEach(inp => {
      const f = inp.getAttribute("data-comb-field");
      if ((row[f] || "") === inp.value) return;
      row[f] = inp.value;
      row.edited = true;
      mudancas.push(`${row.name}: ${f === "atk" ? "acerto" : "dano"} ${inp.value}`);
    });
  });
  _editandoCombate = false;
  if (mudancas.length) {
    logHpEvent("edicao", `Combate ajustado à mão — ${mudancas.join("; ")}`, character.currentHp || 0);
    recalculateCharacter();
    showToast(`✏️ ${mudancas.join(" · ")}`);
  } else {
    renderCombatSummary();
  }
}

/* ------------------------------------ MAGIAS NA TABELA DE ATAQUES */

const ATRIBUTO_CURTO = { "Força": "FOR", "Destreza": "DES", "Constituição": "CON",
                         "Inteligência": "INT", "Sabedoria": "SAB", "Carisma": "CAR" };

/**
 * O atributo de conjuração da classe do personagem, ou null se ele não conjura.
 */
function spellcastingAbilityOf() {
  const c1 = resolveClassObj(character.class1, 1);
  const c2 = character.class2 !== "none" ? resolveClassObj(character.class2, 2) : null;
  const sc = (c1 && c1.spellcasting) || (c2 && c2.spellcasting);
  return sc ? sc.ability : null;
}

/**
 * Lê da descrição o que a magia pede: jogada de ataque, salvaguarda, ou nenhum
 * dos dois. O livro escreve isso em prosa, então a leitura é por padrão de
 * texto — o resultado vai para a ficha como apoio, não como regra fechada.
 */
/**
 * Uma magia exige jogada de ataque de QUEM CONJURA?
 *
 * Procurar só "jogada de ataque" no texto pega errado quase metade dos casos:
 * Bênção soma 1d4 "à jogada de ataque" do aliado, Marca do Predador dá dano
 * extra "sempre que o acertar com uma jogada de ataque", Santuário fala da
 * jogada de ataque do inimigo. Nenhuma delas se rola para acertar, e todas
 * ocupavam linha na tabela de ataques da ficha.
 *
 * O que separa é o sujeito e o modo do verbo: a magia de ataque manda VOCÊ
 * rolar ("Realize um ataque mágico à distância", "você realiza um ataque
 * mágico corpo a corpo"), enquanto as outras descrevem a jogada de outra
 * pessoa ou uma condição. De 43 magias que a regra antiga chamava de ataque,
 * 25 são ataque de verdade.
 */
const RE_ATAQUE_DE_MAGIA =
  /\b(?:realize|faça|você realiza|você faz|pode realizar|pode fazer)\s+(?:imediatamente\s+)?(?:um ataque mágico|uma jogada de ataque|um ataque corpo a corpo com magia|um ataque à distância com magia)/i;

function spellCombatInfo(sp) {
  const desc = sp.desc || "";
  const ataque = RE_ATAQUE_DE_MAGIA.test(desc);
  const mSalva = desc.match(/salvaguarda de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)/i);
  const mDano = desc.match(/(\d+d\d+)[^.]{0,40}?dano (?:de )?(\wÁ-ú+|[A-ZÀ-Ú][a-zà-ú]+)/);
  const dado = desc.match(/\d+d\d+/);
  return {
    ataque,
    salvaguarda: mSalva ? mSalva[1].charAt(0).toUpperCase() + mSalva[1].slice(1).toLowerCase() : null,
    dano: mDano ? `${mDano[1]} ${mDano[2]}` : (dado ? dado[0] : ""),
  };
}

/**
 * Maior círculo de espaço de magia que o personagem tem. Sai da tabela de
 * espaços, não do DOM: assim o cálculo também vale fora da tela renderizada.
 */
/**
 * Maior círculo de magia que o personagem pode PREPARAR: o da tabela de cada
 * classe conjuradora no nível dela (no multiclasse os espaços somam, mas as
 * magias preparadas continuam presas à tabela de cada classe). 0 = não conjura.
 */
function maiorCirculoPreparavel() {
  let maior = 0;
  [[resolveClassObj(character.class1, 1), character.level1 || 0],
   character.class2 !== "none" ? [resolveClassObj(character.class2, 2), character.level2 || 0] : null]
    .filter(x => x && x[0] && x[0].spellcasting && x[1] > 0)
    .forEach(([c, nivel]) => {
      linhaDeEspacosDaTabela(c.spellcasting.type, nivel).forEach((n, i) => { if (n > 0 && i + 1 > maior) maior = i + 1; });
    });
  return maior;
}

/** A magia escolhida está acima do que o personagem consegue preparar? */
function magiaAcimaDoCirculo(sp) {
  if (!sp || !sp.level || character.class1 === "none") return false;
  return sp.level > maiorCirculoPreparavel();
}

function highestSpellSlotLevel() {
  const linha = linhaDeEspacosAutomatica();
  let maior = 0;
  linha.forEach((n, i) => { if (n > 0) maior = i + 1; });
  return Math.max(1, maior);
}

/**
 * Magias que mudam os números de uma arma em vez de atacar sozinhas.
 *
 * Elas não têm jogada de ataque nem salvaguarda na descrição, então a leitura
 * por texto não as pega — e são justamente as que o jogador precisa acompanhar
 * na tabela de ataques. Cada uma diz como calcular a linha resultante.
 */
const SPELL_WEAPON_BUFFS = {
  shillelagh: {
    // Uma linha por Cajado ou Clava em uso — o comum e o mágico (Cajado +1,
    // Cajado do Mago) —, cada um com os próprios bônus de item.
    linhas(ctx) {
      const nivel = ctx.nivelTotal;
      const dado = nivel >= 17 ? "2d6" : nivel >= 11 ? "1d12" : nivel >= 5 ? "1d10" : "1d8";
      const armas = ctx.armas.filter(a => a.base && ["quarterstaff", "clava"].includes(a.base.id));
      const linha = (a) => {
        // A CD da maestria é 8 + proficiência + o modificador DO ATAQUE, e sob
        // Bordão Místico o ataque passa a usar o atributo de conjuração. A linha
        // da arma normal continua com a CD pela Força, que é a certa quando se
        // ataca sem a magia: são dois ataques diferentes, cada um com a sua.
        const cdMaestria = a && isMasteryActive(a.base.id) ? masterySaveDC(a.base, ctx.mod, ctx.pb) : null;
        // O golpe continua sendo um ataque com a arma: Duelismo e afins valem
        const st = a ? getWeaponStyleMods(a.base) : { atk: 0, dmg: 0, notes: [] };
        const atk = ctx.atkMagico + st.atk, dmg = ctx.mod + st.dmg;
        const r = {
          srcId: "spell:shillelagh" + (a && a.item ? ":" + a.srcId : ""),
          name: a && a.item ? `Bordão Místico (${a.nome})` : "Bordão Místico",
          atk: `${atk >= 0 ? "+" : ""}${atk}` +
               (cdMaestria ? ` / CD ${cdMaestria.cd} ${cdMaestria.atributo}` : ""),
          damage: `${dado}${dmg ? (dmg > 0 ? " +" + dmg : " " + dmg) : ""} Energético`,
          notes: `${a ? a.nome : "sem Cajado ou Clava equipado"} • usa o atributo de conjuração no ataque e no dano` +
                 (cdMaestria ? " (e na CD da maestria)" : "") +
                 ` • dano Energético ou o normal da arma` + st.notes.map(n => ` • ${n}`).join(""),
          arma: true,
          armaSrc: a ? a.srcId : null
        };
        if (a) aplicarBonusNaLinha(r, bonusDeItensDaArma(a.srcId));
        return r;
      };
      return armas.length ? armas.map(linha) : [linha(null)];
    }
  },
  true_strike: {
    // Ataque com a arma usando o atributo de conjuração; o dano Radiante extra
    // cresce com o nível do personagem. Uma linha por arma empunhada.
    linhas(ctx) {
      const nivel = ctx.nivelTotal;
      const extra = nivel >= 17 ? "3d6" : nivel >= 11 ? "2d6" : nivel >= 5 ? "1d6" : "";
      const armas = ctx.armas.filter(a => a.base || a.item);
      return armas.map(a => {
        const dado = (a.item && a.item.damage ? String(a.item.damage).match(/^\d*d\d+/i) : null);
        const dadoBase = dado ? dado[0] : (a.base ? a.base.damage : "1d6");
        const tipo = (a.item && a.item.damageType) || (a.base ? a.base.damageType : "");
        const st = getWeaponStyleMods(a.base || ARMA_CORPO_A_CORPO_GENERICA);
        const atk = ctx.atkMagico + st.atk, dmg = ctx.mod + st.dmg;
        const r = {
          srcId: "spell:true_strike:" + a.srcId,
          name: `Golpe Certeiro (${a.nome})`,
          atk: `${atk >= 0 ? "+" : ""}${atk}`,
          damage: `${dadoBase}${dmg ? (dmg > 0 ? " +" + dmg : " " + dmg) : ""} ${tipo}` + (extra ? ` + ${extra} Radiante` : ""),
          notes: "Ação • usa o atributo de conjuração no ataque e no dano • dano Radiante ou o normal da arma" + st.notes.map(n => ` • ${n}`).join(""),
          arma: true,
          armaSrc: a.srcId,
          distancia: !!(a.base && isRangedWeapon(a.base))
        };
        aplicarBonusNaLinha(r, bonusDeItensDaArma(a.srcId));
        return r;
      });
    }
  },
  magic_weapon: {
    linhas(ctx) {
      // +1 no 2º círculo, +2 do 3º ao 5º, +3 do 6º em diante
      const maior = ctx.maiorCirculo;
      const bonus = maior >= 6 ? 3 : maior >= 3 ? 2 : 1;
      return [{
        srcId: "spell:magic_weapon",
        name: "Arma Mágica",
        atk: `+${bonus}`,
        damage: `+${bonus} no dano`,
        notes: `Some no ataque e no dano da arma tocada • +${bonus} com espaço de ${maior}º círculo (+1 no 2º, +2 do 3º ao 5º, +3 do 6º em diante) • ligue em Efeitos de Magia (Passo 5) para somar na arma`
      }];
    }
  }
};

/**
 * Linhas de ataque vindas das magias que o personagem tem na ficha.
 *
 * Um truque de dano ocupa a mesma tabela que as armas na ficha oficial ("ARMAS
 * & TRUQUES DE DANO"), e magias como Bordão Místico ou Arma Mágica mudam os
 * números de um ataque — sem elas ali, o jogador ficava sem onde acompanhar.
 * Magias sem ataque nem salvaguarda ficam de fora: são utilidade, não ataque.
 */
function spellAttackRows(finalMods, pb) {
  const ability = spellcastingAbilityOf();
  if (!ability) return [];
  const mod = finalMods[ability] || 0;
  const cd = 8 + mod + pb;
  const atkMagico = mod + pb;

  const ids = [...new Set([
    ...magiasEscolhidasPreparadas(),
    ...getGrantedSpellEntries().map(g => g.id),
    // Bordão Místico ou Golpe Certeiro ligado em Efeitos de Magia (vindo de
    // talento ou item, fora da lista de magias) também ganha a linha
    ...ajustesTemporariosAtivos().map(a => a.spell).filter(id => id && SPELL_WEAPON_BUFFS[id])
  ])];

  const nivelTotal = (character.level1 || 0) + (character.class2 !== "none" ? (character.level2 || 0) : 0);
  const maiorCirculo = highestSpellSlotLevel();
  const armas = armasEmpunhadas();

  return ids.flatMap(id => {
    const sp = DND5E_DATA.spells.find(x => x.id === id);
    if (!sp) return null;

    const buff = SPELL_WEAPON_BUFFS[id];
    if (buff) {
      const linhas = buff.linhas({ mod, atkMagico, cd, pb, nivelTotal, maiorCirculo, armas });
      // Bordão Místico e Golpe Certeiro são ataques COM A ARMA: os efeitos de
      // magia que valem para armas (Marca do Predador, Favor Divino) somam aqui.
      aplicarAjustesTemporarios(linhas.filter(l => l.arma));
      return linhas;
    }

    // Esta tabela é de ATAQUE: entra o que precisa acertar. Magia de
    // salvaguarda pura (Bola de Fogo, Onda Trovejante) não tem jogada de
    // ataque — ficava aqui com "CD 15 Des" na coluna de bônus, misturando
    // duas mecânicas diferentes na mesma linha e enchendo as oito linhas da
    // ficha impressa com o que não se rola para acertar.
    const info = spellCombatInfo(sp);
    if (!info.ataque) return null;
    // Invocações que mexem no truque escolhido
    const noTruque = (invId) => getActiveInvocations().some(({ inv, entrada }) =>
      inv.id === invId && entrada.escolha === sp.id);
    let dano = info.dano;
    let alcance = sp.range;
    const extras = [];
    if (sp.level === 0 && noTruque("agonizing_blast")) {
      const cha = finalMods.cha || 0;
      if (cha) dano = dano.replace(/^(\d+d\d+)/, `$1 ${cha > 0 ? "+" : "-"}${Math.abs(cha)}`);
      extras.push("Explosão Agonizante");
    }
    if (sp.level === 0 && noTruque("eldritch_spear")) {
      const base = parseFloat(String(sp.range || "").replace(",", ".")) || 0;
      if (base) alcance = `${String(base + 9 * warlockLevel()).replace(".", ",")} metros`;
      extras.push("Lança Mística");
    }
    if (sp.level === 0 && noTruque("repelling_blast")) extras.push("empurra 3 m (Explosão Repulsiva)");
    getChosenClassOptions().forEach(({ op }) => {
      const cd = op.cantripDamage;
      if (!cd || sp.level !== 0 || !(sp.classes || []).includes(cd.spellClass)) return;
      const m = finalMods[cd.ability] || 0;
      if (m) dano = dano.replace(/^(\d+d\d+)/, `$1 ${m > 0 ? "+" : "-"}${Math.abs(m)}`);
      extras.push(op.name);
    });
    const notas = [
      formatSpellLevel(sp.level),
      sp.time,
      alcance,
      spellNeedsConcentration(sp) ? "Concentração" : null,
      ...extras
    ].filter(Boolean).join(" • ");
    const linha = {
      srcId: "spell:" + sp.id,
      name: sp.name.split(" (")[0],
      atk: `${atkMagico >= 0 ? "+" : ""}${atkMagico}`,
      damage: dano,
      notes: notas
    };
    // Item que soma em magia de ataque (Varinha do Mago de Guerra +1)
    aplicarBonusNaLinha(linha, itemBonusesForSpells("attack"));
    // Efeitos de magia que valem para magias de ataque (Marca do Predador, Bênção)
    aplicarAjustesTemporarios([linha]);
    return [linha];
  }).filter(Boolean);
}

/**
 * Quantas armas o personagem pode manter com a propriedade de maestria ativa.
 *
 * Vem da coluna "Maestria em Arma" das tabelas de Bárbaro e Guerreiro e do texto
 * da característica no Paladino, Guardião e Ladino (dois tipos, fixo). Quem não
 * tem a característica não usa maestria nenhuma — antes o app mostrava a
 * maestria de toda arma equipada, como se fosse sempre válida.
 */
function getWeaponMasteryLimit() {
  const conta = (classId, nivel) => {
    const c = DND5E_DATA.classes.find(x => x.id === classId);
    if (!c || !c.weaponMasteryByLevel || nivel < 1) return 0;
    return c.weaponMasteryByLevel[nivel] || 0;
  };
  // Em multiclasse vale a maior das duas, não a soma: a característica é a mesma.
  // O talento Mestre das Armas soma mais um tipo de arma.
  return Math.max(conta(character.class1, character.level1),
                  conta(character.class2, character.level2))
    + (getActiveFeatIds().includes("weapon_master") ? 1 : 0);
}

function isMasteryActive(weaponId) {
  return (character.activeMasteries || []).includes(weaponId);
}

/**
 * Liga ou desliga a maestria de uma arma, respeitando o limite da classe.
 */
function toggleWeaponMastery(weaponId) {
  if (!weaponId || weaponId === "none") return;
  character.activeMasteries = character.activeMasteries || [];
  const i = character.activeMasteries.indexOf(weaponId);
  if (i >= 0) {
    character.activeMasteries.splice(i, 1);
  } else {
    const limite = getWeaponMasteryLimit();
    if (character.activeMasteries.length >= limite) {
      showToast(limite === 0
        ? "Esta classe não tem a característica Maestria em Arma."
        : `Você já usa ${limite} maestria(s) — desative uma antes.`);
      return;
    }
    character.activeMasteries.push(weaponId);
  }
  const wm = DND5E_DATA.weapons.find(x => x.id === weaponId);
  if (wm) logHpEvent("arma", `${i >= 0 ? "Desligou" : "Ligou"} a maestria ${wm.masteryName.split(" (")[0]} (${wm.name.split(" (")[0]})`,
                     character.currentHp || 0);
  renderWeaponMasteryButtons();
  recalculateCharacter();
  saveToLocalStorage();
}

/**
 * Lista de armas equipadas: um select por arma, com o botão de maestria e o de
 * remover. A quantidade é livre — o jogador adiciona quantas quiser, e a ficha
 * oficial avisa se passarem das linhas que cabem no papel.
 */
function renderWeaponSlots() {
  const container = document.getElementById("weaponSlots");
  if (!container) return;
  if (!Array.isArray(character.weapons)) character.weapons = [];

  const limite = getWeaponMasteryLimit();
  const opcoes = (selecionado) => ['<option value="none">Nenhuma arma</option>']
    .concat(DND5E_DATA.weapons.map(w =>
      `<option value="${w.id}"${w.id === selecionado ? " selected" : ""}>` +
      `${w.name} [${w.damage} ${w.damageType}] • ${w.category} ${w.type}` +
      (w.mastery ? ` • Maestria: ${w.masteryName}` : "") +
      `</option>`)).join("");

  container.innerHTML = character.weapons.map((wId, i) => {
    const w = wId && wId !== "none" ? DND5E_DATA.weapons.find(x => x.id === wId) : null;
    const on = w && isMasteryActive(w.id);
    return `
      <div class="weapon-slot">
        <select class="form-control weapon-slot-select" data-slot="${i}" aria-label="Arma ${i + 1}">${opcoes(wId)}</select>
        ${w && w.mastery && limite > 0
          ? `<button type="button" class="btn btn-secondary btn-sm weapon-mastery-btn${on ? " is-on" : ""}" data-slot="${i}"
               title="${on ? "Maestria ativa" : "Ativar a maestria desta arma"}. ${masteryDesc(w.mastery).replace(/"/g, "&quot;")}">
               <i class="fa-solid ${on ? "fa-toggle-on" : "fa-toggle-off"}"></i> ${w.masteryName}
             </button>`
          : ""}
        <button type="button" class="btn btn-secondary btn-sm weapon-slot-remove" data-slot="${i}" title="Remover esta arma">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>`;
  }).join("") || '<p class="feat-empty-msg">Nenhuma arma equipada. Use "Adicionar arma".</p>';

  const ativas = (character.activeMasteries || []).filter(id => character.weapons.includes(id));
  const ajuda = document.getElementById("weaponMasteryHelp");
  if (ajuda) {
    ajuda.textContent = limite === 0
      ? "Esta classe não tem a característica Maestria em Arma — nenhuma propriedade de maestria se aplica."
      : `Maestria em Arma: ${ativas.length} de ${limite} ativa(s). Trocar de arma é livre a cada Descanso Longo.`;
    ajuda.classList.toggle("is-off", limite === 0);
  }
}

/* Nome antigo, mantido porque o resto do app ainda chama por ele */
function renderWeaponMasteryButtons() {
  renderWeaponSlots();
}

/**
 * CD da salvaguarda que a maestria da arma impõe, quando ela impõe alguma.
 *
 * O texto da maestria é a fonte: procura "salvaguarda de <Atributo>" na
 * descrição em vez de manter uma lista à parte, que sairia do lugar assim que
 * o data.js mudasse. Hoje só Derrubar (Topple) cai aqui; a fórmula é a do
 * livro, 8 + bônus de proficiência + o modificador do atributo do ataque.
 */
function masterySaveDC(w, atkAbilityMod, pb) {
  if (!w || !w.mastery) return null;
  const m = DND5E_DATA.weaponMasteries.find(x => x.id === w.mastery);
  if (!m) return null;
  const achou = String(m.desc || "")
    .match(/salvaguarda de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)/i);
  if (!achou) return null;
  const nome = achou[1].charAt(0).toUpperCase() + achou[1].slice(1).toLowerCase();
  return { cd: 8 + pb + atkAbilityMod, atributo: ATRIBUTO_CURTO[nome] || nome.slice(0, 3) };
}

function masteryDesc(id) {
  const m = DND5E_DATA.weaponMasteries.find(x => x.id === id);
  return m ? m.desc : "";
}

/**
 * Quantas escolhas de talento o personagem tem até o nível atual.
 *
 * `asiLevels` já estava no data.js e não era usado por ninguém: o app nunca
 * dizia ao jogador quantos talentos ele podia escolher, então passar do limite
 * não dava nenhum aviso.
 */
function getFeatSlotInfo() {
  const partes = [];
  let total = 0;

  const contar = (classObj, nivel, rotulo) => {
    if (!classObj || !classObj.asiLevels || nivel < 1) return;
    const niveis = classObj.asiLevels.filter(n => n <= nivel);
    if (!niveis.length) return;
    total += niveis.length;
    partes.push(`${rotulo} nível ${nivel}: ${niveis.length} (níveis ${niveis.join(", ")})`);
  };

  contar(DND5E_DATA.classes.find(c => c.id === character.class1), character.level1,
         classLabelOf(character.class1));
  if (character.class2 && character.class2 !== "none") {
    contar(DND5E_DATA.classes.find(c => c.id === character.class2), character.level2,
           classLabelOf(character.class2));
  }

  return {
    total,
    detalhe: partes.length
      ? partes.join(" · ")
      : "Escolha classe e nível no Passo 1 para o app calcular quantos talentos você tem."
  };
}

/** Nome curto de uma classe pelo id ("wizard" -> "Mago") */
function classLabelOf(id) {
  const c = DND5E_DATA.classes.find(x => x.id === id);
  return c ? c.name.split(" (")[0] : "Classe";
}

function updateFeatsList() {
  renderClassChoices();
  renderInvocations();
  const container = document.getElementById("featsContainer");
  if (!container) return;

  container.innerHTML = "";

  const originFeat = getOriginFeatObj();
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background);

  // Talentos de Origem são concedidos pelo Antecedente, nunca marcados à mão.
  // Limpa qualquer resquício de antecedente anterior salvo no personagem.
  //
  // O talento personalizado não está no catálogo do livro: quem filtrava só
  // pelo catálogo o apagava da lista de escolhidos a cada redesenho, e marcar a
  // caixa não tinha efeito nenhum — o talento voltava desmarcado.
  character.selectedFeats = character.selectedFeats.filter(id => {
    if ((character.customFeats || []).some(cf => cf.id === id)) return true;
    const f = DND5E_DATA.feats.find(x => x.id === id);
    return f && f.type !== "origin";
  });

  // ---------- 1. Talentos de Origem: do Antecedente e, no Humano, o extra ----
  // O Humano acumula os dois pelo traço Versátil. O extra dele é escolha do
  // jogador, então aqui ele vem com o próprio seletor em vez do cadeado.
  const humanFeat = getHumanOriginFeatObj();
  const ehHumano = character.species === "human";
  const originFeats = DND5E_DATA.feats.filter(f => f.type === "origin");

  // O seletor de adicionar só oferece o que ainda não está valendo: repetir um
  // talento não dobra efeito nenhum, e a lista passaria a prometer o que a
  // ficha não faz.
  const extraFeats = getExtraOriginFeatObjs();
  const jaValendo = new Set(getActiveFeatIds());
  const disponiveis = originFeats.filter(f => !jaValendo.has(f.id));

  const grantedSection = document.createElement("div");
  grantedSection.className = "feat-list-block";
  grantedSection.innerHTML = `
    <h4 class="feat-block-title" style="color: #fbbf24;">Talento de Origem (concedido pelo Antecedente)</h4>
    ${originFeat ? `
      <div class="feat-list">
        <div class="feat-row is-granted">
          <span class="feat-row-lock" title="Concedido automaticamente pelo antecedente"><i class="fa-solid fa-lock"></i></span>
          <span class="feat-row-name">${originFeat.name}</span>
          <span class="feat-row-tag tag-origin">Origem • ${bgObj ? getBackgroundLabel(bgObj) : "Antecedente"}</span>
          <button type="button" class="feat-info-btn" data-info="${originFeat.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
        </div>
        <div class="feat-info-panel" data-panel="${originFeat.id}" hidden>${buildFeatInfoHtml(originFeat)}</div>
        ${buildFeatChoiceBoxHtml(originFeat, true)}
      </div>
    ` : `<p class="feat-empty-msg">Este antecedente ainda não define um talento de origem. Escolha um no painel de Antecedente Personalizado (Passo 1).</p>`}

    ${ehHumano ? `
      <h4 class="feat-block-title" style="color: #fbbf24; margin-top: 0.9rem;">
        Talento de Origem Extra (Versátil, do Humano)
      </h4>
      <div class="feat-choice-box">
        <div class="feat-choice-title"><i class="fa-solid fa-award"></i> Escolha o talento extra</div>
        <select class="form-control" id="selectHumanOriginFeatStep3">
          <option value="none">— Escolha o talento extra —</option>
          ${opcoesPorFonteHtml(originFeats, character.humanOriginFeat || "none",
            f => f.id === getOriginFeatId() ? `${f.name} — já vem do antecedente` : f.name)}
        </select>
      </div>
      ${humanFeat ? `
        <div class="feat-list">
          <div class="feat-row is-granted">
            <span class="feat-row-lock" title="Concedido pelo traço Versátil do Humano"><i class="fa-solid fa-award"></i></span>
            <span class="feat-row-name">${humanFeat.name}</span>
            <span class="feat-row-tag tag-origin">Origem • Humano</span>
            <button type="button" class="feat-info-btn" data-info="${humanFeat.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
          </div>
          <div class="feat-info-panel" data-panel="${humanFeat.id}" hidden>${buildFeatInfoHtml(humanFeat)}</div>
          ${buildFeatChoiceBoxHtml(humanFeat, true)}
        </div>
      ` : ""}
    ` : ""}

    <h4 class="feat-block-title" style="color: #fbbf24; margin-top: 0.9rem;">
      Talentos de Origem Extras (à mão)
    </h4>
    <p class="feat-slots-note">
      Para o que não vem do antecedente nem do traço do Humano: variante de mesa,
      prêmio de aventura ou concessão do Mestre. Não gasta vaga de talento.
    </p>
    ${extraFeats.length ? `
      <div class="feat-list">
        ${extraFeats.map(f => `
          <div class="feat-row is-granted">
            <span class="feat-row-lock" title="Talento de Origem adicionado à mão"><i class="fa-solid fa-plus"></i></span>
            <span class="feat-row-name">${f.name}</span>
            <span class="feat-row-tag tag-origin">Origem • Extra</span>
            <button type="button" class="feat-info-btn" data-info="${f.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
            <button type="button" class="feat-del-btn" data-remove-extra-origin="${f.id}" title="Remover este talento de origem">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="feat-info-panel" data-panel="${f.id}" hidden>${buildFeatInfoHtml(f)}</div>
          ${buildFeatChoiceBoxHtml(f, true)}
        `).join("")}
      </div>
    ` : ""}
    ${blocoHtml({
      id: "origem-extra",
      titulo: "Adicionar Talento de Origem",
      meta: "variante de mesa, prêmio ou concessão do Mestre",
      icone: "fa-plus",
      padrao: false,
      corpo: `
    <div class="feat-choice-box origem-extra-add">
      <div class="origem-extra-linha">
        <select class="form-control" id="selectExtraOriginFeat" aria-label="Talento de origem a adicionar">
          ${disponiveis.length
            ? opcoesPorFonteHtml(disponiveis, null, f => f.name)
            : '<option value="none">Todos os talentos de origem já estão na ficha</option>'}
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btnAddExtraOriginFeat"
                ${disponiveis.length ? "" : "disabled"}>
          <i class="fa-solid fa-plus"></i> Adicionar
        </button>
      </div>
    </div>`
    })}
  `;
  container.appendChild(grantedSection);

  const btnAddOrigem = grantedSection.querySelector("#btnAddExtraOriginFeat");
  if (btnAddOrigem) {
    btnAddOrigem.addEventListener("click", () => {
      const sel = grantedSection.querySelector("#selectExtraOriginFeat");
      if (sel && sel.value && sel.value !== "none") addExtraOriginFeat(sel.value);
    });
  }

  grantedSection.querySelectorAll("[data-remove-extra-origin]").forEach(btn => {
    btn.addEventListener("click", () => {
      removeExtraOriginFeat(btn.getAttribute("data-remove-extra-origin"));
    });
  });

  // O seletor do Passo 3 é o mesmo campo do Passo 1: escreve no mesmo lugar e
  // manda os dois se redesenharem, para não existirem duas verdades.
  const selStep3 = grantedSection.querySelector("#selectHumanOriginFeatStep3");
  if (selStep3) {
    selStep3.addEventListener("change", (e) => {
      character.humanOriginFeat = e.target.value;
      renderHumanOriginFeat();
      updateFeatsList();
      renderSpellsCatalog();
      recalculateCharacter();
    });
  }

  // ---------- 2. Demais talentos (lista + botão "i") ----------
  const selectable = DND5E_DATA.feats.filter(f => f.type !== "origin");
  // Estilo de Luta não gasta escolha de talento: vem de característica de classe.
  // Contá-lo junto fazia o painel mostrar coisas como "3 / 1" num Paladino de
  // nível 4. A quantidade fica livre de propósito — subclasses e variantes de
  // mesa concedem estilos extras, e travar isso atrapalharia mais que ajudaria.
  // O talento personalizado gasta escolha como qualquer outro: ele é um talento
  // do personagem, não um enfeite. Antes ficava fora da conta e o painel dizia
  // "0 / 1" com um talento já criado e em uso.
  const escolhidos = [
    ...selectable.filter(f => character.selectedFeats.includes(f.id) && f.type !== "fighting_style"),
    ...getSelectedCustomFeats()
  ];
  const estilos = selectable.filter(f =>
    character.selectedFeats.includes(f.id) && f.type === "fighting_style");
  const vagas = getFeatSlotInfo();
  // O Aumento no Valor de Atributo é repetível: ele gasta uma vaga por vez que
  // foi pego, e não uma só por estar marcado.
  const vagasUsadas = escolhidos.reduce((n, f) => n + vagasQueOTalentoUsa(f), 0);

  const busca = (_featFilterState.busca || "").toLowerCase().trim();
  const tipo = _featFilterState.tipo || "all";
  const soMeus = !!_featFilterState.soMeus;

  const visiveis = selectable.filter(f => {
    const meu = character.selectedFeats.includes(f.id);
    if (soMeus && !meu) return false;
    if (tipo !== "all" && f.type !== tipo) return false;
    if (!busca) return true;
    // A busca também varre o texto completo do livro, não só o resumo.
    const texto = `${f.desc || ""} ${f.full || ""}`.toLowerCase();
    return f.name.toLowerCase().includes(busca) || texto.includes(busca);
  });

  const GRUPOS = [
    ["general", "Talentos Gerais"],
    ["fighting_style", "Estilos de Luta"],
    ["epic_boon", "Dádivas Épicas"]
  ];

  const linhaDoTalento = (f) => {
    const meu = character.selectedFeats.includes(f.id);
    return `
      <div class="feat-row${meu ? " is-selected" : ""}" data-row="${f.id}">
        <input type="checkbox" class="feat-check" id="featChk_${f.id}" value="${f.id}" ${meu ? "checked" : ""}>
        <label class="feat-row-name" for="featChk_${f.id}">${f.name}</label>
        ${f.prereq ? `<span class="feat-row-prereq" title="Pré-requisito: ${String(f.prereq).replace(/"/g, "&quot;")}"><i class="fa-solid fa-lock-open"></i> ${f.prereq}</span>` : ""}
        <span class="feat-row-tag tag-${f.type}">${featTypeLabel(f.type)}</span>
        <button type="button" class="feat-info-btn" data-info="${f.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
      </div>
      <div class="feat-info-panel" data-panel="${f.id}" hidden>${buildFeatInfoHtml(f)}</div>
      ${buildFeatChoiceBoxHtml(f, meu)}`;
  };

  const officialSection = document.createElement("div");
  officialSection.className = "feat-list-block";
  officialSection.innerHTML = `
    <h4 class="feat-block-title">Talentos do Personagem</h4>

    <div class="feat-slots-card">
      <div class="feat-slots-line">
        <span class="feat-slots-num${vagasUsadas > vagas.total ? " is-over" : ""}">${vagasUsadas} / ${vagas.total}</span>
        <span class="feat-slots-label">escolhas de talento usadas</span>
      </div>
      <p class="feat-slots-note">${vagas.detalhe}</p>
      ${escolhidos.length
        ? `<p class="feat-slots-mine"><i class="fa-solid fa-check"></i> ${escolhidos.map(f => {
             const n = vagasQueOTalentoUsa(f);
             return `${f.name.split(" (")[0]}${n > 1 ? ` ×${n}` : ""}`;
           }).join(" · ")}</p>`
        : `<p class="feat-slots-mine is-empty">Nenhum talento escolhido ainda.</p>`}
      ${estilos.length
        ? `<p class="feat-slots-mine"><i class="fa-solid fa-shield"></i> Estilos de Luta (livres, não gastam escolha de talento): ${estilos.map(f => f.name.split(" (")[0]).join(" · ")}</p>`
        : ""}
    </div>

    <div class="feat-filter-bar">
      <input type="text" class="form-control" id="featSearchInput" placeholder="Buscar talento..." value="${busca.replace(/"/g, "&quot;")}">
      <select class="form-control" id="featFilterType">
        <option value="all"${tipo === "all" ? " selected" : ""}>Todos os tipos</option>
        <option value="general"${tipo === "general" ? " selected" : ""}>Gerais</option>
        <option value="fighting_style"${tipo === "fighting_style" ? " selected" : ""}>Estilos de Luta</option>
        <option value="epic_boon"${tipo === "epic_boon" ? " selected" : ""}>Dádivas Épicas</option>
      </select>
      <button type="button" class="btn btn-secondary feat-filter-toggle${soMeus ? " is-on" : ""}" id="featFilterMine"
              aria-pressed="${soMeus}" title="Mostrar só os talentos do personagem">
        <i class="fa-solid fa-list-check"></i> Só os meus${escolhidos.length + estilos.length ? ` (${escolhidos.length + estilos.length})` : ""}
      </button>
    </div>

    ${visiveis.length === 0
      ? `<p class="feat-empty-msg">Nenhum talento encontrado para esses filtros.</p>`
      : GRUPOS.map(([id, rotulo]) => {
          const doGrupo = visiveis.filter(f => f.type === id);
          if (!doGrupo.length) return "";
          const meus = doGrupo.filter(f => character.selectedFeats.includes(f.id)).length;
          return blocoHtml({
            id: `talentos-${id}`,
            titulo: rotulo,
            meta: `${doGrupo.length} talentos${meus ? ` · ${meus} no personagem` : ""}`,
            // Busca ou filtro ligado abre o grupo: o jogador está procurando algo
            padrao: !!busca || tipo !== "all" || soMeus || meus > 0,
            corpo: `<div class="feat-list">${doGrupo.map(linhaDoTalento).join("")}</div>`
          });
        }).join("")}
  `;
  container.appendChild(officialSection);

  // ---------- 3. Talentos Personalizados ----------
  const customSection = document.createElement("div");
  customSection.className = "feat-list-block";

  if (character.customFeats.length === 0) {
    customSection.innerHTML = `
      <h4 class="feat-block-title" style="color: #fbbf24;">Talentos Personalizados</h4>
      <p class="feat-empty-msg">Nenhum talento customizado adicionado ainda. Clique em "+ Novo Talento Personalizado".</p>
    `;
  } else {
    customSection.innerHTML = `
      <h4 class="feat-block-title" style="color: #fbbf24;">Talentos Personalizados</h4>
      <div class="feat-list">
        ${character.customFeats.map(cf => `
          <div class="feat-row${customFeatIsSelected(cf) ? " is-selected" : ""}" data-row="${cf.id}">
            <input type="checkbox" class="feat-check" id="featChk_${cf.id}" value="${cf.id}" ${customFeatIsSelected(cf) ? "checked" : ""}>
            <label class="feat-row-name" for="featChk_${cf.id}">${cf.name}</label>
            <span class="feat-row-tag tag-custom">${featTypeLabel(cf.type)}</span>
            <button type="button" class="feat-info-btn" data-info="${cf.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
            <button type="button" class="feat-del-btn btn-delete-custom-feat" data-id="${cf.id}" title="Excluir talento"><i class="fa-solid fa-trash"></i></button>
          </div>
          <div class="feat-info-panel" data-panel="${cf.id}" hidden>
            <p>${cf.desc}</p>
            ${cf.abilityBonus && cf.abilityBonus !== 'none' ? `<p class="feat-info-meta"><strong>Bônus:</strong> +1 em ${DND5E_DATA.abilities.find(a => a.id === cf.abilityBonus)?.name || cf.abilityBonus}</p>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }
  container.appendChild(customSection);

  // ---------- Eventos (delegação única no container, vinculada uma só vez) ----------
  if (!container.dataset.delegateBound) {
    container.dataset.delegateBound = "1";

    // A lista é redesenhada a cada tecla, então o foco e o cursor da busca
    // precisam ser devolvidos — sem isso digitar fica impossível.
    container.addEventListener("input", (e) => {
      if (e.target.id !== "featSearchInput") return;
      _featFilterState.busca = e.target.value;
      const pos = e.target.selectionStart;
      updateFeatsList();
      const novo = document.getElementById("featSearchInput");
      if (novo) { novo.focus(); novo.setSelectionRange(pos, pos); }
    });

    container.addEventListener("change", (e) => {
      if (e.target.id !== "featFilterType") return;
      _featFilterState.tipo = e.target.value;
      updateFeatsList();
    });

    container.addEventListener("click", (e) => {
      const btnMeus = e.target.closest("#featFilterMine");
      if (btnMeus) {
        _featFilterState.soMeus = !_featFilterState.soMeus;
        updateFeatsList();
        return;
      }

      const infoBtn = e.target.closest(".feat-info-btn");
      if (infoBtn) {
        const id = infoBtn.getAttribute("data-info");
        const panel = container.querySelector(`.feat-info-panel[data-panel="${id}"]`);
        if (panel) {
          panel.hidden = !panel.hidden;
          infoBtn.classList.toggle("is-open", !panel.hidden);
        }
        return;
      }

      const delBtn = e.target.closest(".btn-delete-custom-feat");
      if (delBtn) {
        const id = delBtn.getAttribute("data-id");
        character.customFeats = character.customFeats.filter(f => f.id !== id);
        character.selectedFeats = (character.selectedFeats || []).filter(f => f !== id);
        updateFeatsList();
        recalculateCharacter();
        showToast("Talento personalizado removido.");
      }
    });

    // Escolhas do talento (atributo, magia, perícia, opção)
    container.addEventListener("change", (e) => {
      const sel = e.target.closest(".feat-choice-input");
      if (sel) aplicarEscolhaDeTalento(sel);
    });
  }

  container.querySelectorAll(".feat-check").forEach(chk => {
    chk.addEventListener("change", (e) => {
      const fId = e.target.value;
      const feat = DND5E_DATA.feats.find(f => f.id === fId)
        || (character.customFeats || []).find(f => f.id === fId);
      const nomeTalento = feat ? feat.name.split(" (")[0] : fId;
      if (e.target.checked) {
        if (!character.selectedFeats.includes(fId)) character.selectedFeats.push(fId);
        logHpEvent("talento", `Adicionou ${nomeTalento}`, character.currentHp || 0);
      } else {
        character.selectedFeats = character.selectedFeats.filter(f => f !== fId);
        logHpEvent("talento", `Removeu ${nomeTalento}`, character.currentHp || 0);
      }
      renderHpLog();
      const row = container.querySelector(`.feat-row[data-row="${fId}"]`);
      if (row) row.classList.toggle("is-selected", e.target.checked);
      const box = container.querySelector(`.feat-choice-box[data-choice-box="${fId}"]`);
      if (box) box.hidden = !e.target.checked;
      recalculateCharacter();
    });
  });
}

/**
 * ===========================================================================
 * ESCOLHAS DE TALENTO, ESTILOS DE LUTA E CONCESSÕES AUTOMÁTICAS
 * ---------------------------------------------------------------------------
 * Um talento raramente é só texto: quase todos concedem +1 em um atributo à
 * escolha, e vários concedem magias, perícias ou opções (elemento, resistência).
 * Este bloco descreve essas escolhas, desenha a caixa de seleção dentro da
 * linha do talento e aplica o resultado no personagem e na ficha.
 * ===========================================================================
 */

const ABBR_TO_ABILITY = { FOR: "str", DES: "dex", CON: "con", INT: "int", SAB: "wis", CAR: "cha" };
const ALL_ABILITY_IDS = ["str", "dex", "con", "int", "wis", "cha"];

/**
 * Lê a primeira frase da descrição do talento e devolve os atributos elegíveis
 * ao +1. Cobre "+1 em CAR", "+1 em FOR ou DES", "+1 em INT, SAB ou CAR",
 * "+1 no atributo escolhido (...)" e "+1 em um atributo".
 */
function parseFeatAbilityOptions(desc) {
  if (!desc) return [];
  const head = String(desc).split(".")[0];
  if (!/\+1/.test(head)) return [];
  const abbrs = head.match(/\b(FOR|DES|CON|INT|SAB|CAR)\b/g) || [];
  const ids = Array.from(new Set(abbrs.map(a => ABBR_TO_ABILITY[a])));
  if (ids.length) return ids;
  if (/atributo/i.test(head)) return ALL_ABILITY_IDS.slice();
  return [];
}

/** Atalho para montar as três escolhas de um talento Iniciado em Magia */
function magicInitiateSlots(classId, listLabel) {
  return [
    { key: "c1", label: `Truque 1 — lista de ${listLabel}`, level: 0, classes: [classId] },
    { key: "c2", label: `Truque 2 — lista de ${listLabel}`, level: 0, classes: [classId] },
    { key: "s1", label: `Magia de 1º Círculo — lista de ${listLabel}`, level: 1, classes: [classId] }
  ];
}

/* ------------------------------- AUMENTO NO VALOR DE ATRIBUTO (o talento) */

/**
 * No Livro do Jogador de 2024 o aumento de atributo é um talento como qualquer
 * outro — e o mais escolhido de todos, já que é o padrão das vagas de nível 4,
 * 8, 12, 16 e 19. Ele é o único repetível, e o único que dá +2 num atributo em
 * vez de +1, então não cabe na caixa de escolhas genérica.
 *
 * As escolhas moram em `featChoices.ability_score_improvement.options`, com as
 * chaves `asiVezes`, `asi0a`, `asi0b`, `asi1a`… Assim tudo continua sendo
 * `kind: "option"` para o mesmo ouvinte de sempre, e salva junto com o resto do
 * personagem sem nenhum formato novo.
 */
const ASI_FEAT_ID = "ability_score_improvement";
const ASI_MAX_VEZES = 5;   // as cinco vagas de talento de uma classe só

/** Quantas vezes o talento de aumento de atributo foi pego (1 a 5) */
function asiVezes() {
  const n = parseInt(featChoicesFor(ASI_FEAT_ID).options.asiVezes, 10);
  return Math.min(Math.max(n || 1, 1), ASI_MAX_VEZES);
}

/** Os dois +1 de cada vez que o talento foi pego; o mesmo atributo duas vezes é +2 */
function asiEscolhas() {
  const ch = featChoicesFor(ASI_FEAT_ID);
  const pares = [];
  for (let i = 0; i < asiVezes(); i++) {
    pares.push([ch.options[`asi${i}a`] || "", ch.options[`asi${i}b`] || ""]);
  }
  return pares;
}

/** Quantas escolhas de talento um talento consome (o aumento pode valer por vários) */
function vagasQueOTalentoUsa(feat) {
  return feat && feat.id === ASI_FEAT_ID ? asiVezes() : 1;
}

/**
 * Escolhas que não dá para deduzir da descrição.
 * `grants` = magias fixas que o talento concede (vão direto para a ficha).
 * `spells` = magias que o jogador escolhe. `skills` / `expertise` = perícias.
 * `options` = listas fechadas (elemento, tipo de dano).
 * `asi` = a caixa própria do Aumento no Valor de Atributo.
 */
const FEAT_EXTRA_CHOICES = {
  ability_score_improvement: { asi: true },

  magic_initiate_cleric: { spells: magicInitiateSlots("cleric", "Clérigo") },
  magic_initiate_druid: { spells: magicInitiateSlots("druid", "Druida") },
  magic_initiate_wizard: { spells: magicInitiateSlots("wizard", "Mago") },

  fey_touched: {
    grants: ["misty_step"],
    spells: [{ key: "s1", label: "Magia de 1º Círculo (Adivinhação ou Encantamento)", level: 1, schools: ["Adivinhação", "Encantamento"] }]
  },
  shadow_touched: {
    grants: ["invisibility"],
    spells: [{ key: "s1", label: "Magia de 1º Círculo (Ilusão ou Necromancia)", level: 1, schools: ["Ilusão", "Necromancia"] }]
  },
  telekinetic: { grants: ["mage_hand"] },
  telepathic: { grants: ["detect_thoughts"], grantNames: { detect_thoughts: "Detectar Pensamentos (Detect Thoughts)" } },
  // Conjurador Ritualista: tantas magias de ritual quanto o Bônus de Proficiência.
  ritual_caster: {
    get spells() {
      const nivel = (character.level1 || 0) + (character.class2 && character.class2 !== "none" ? (character.level2 || 0) : 0);
      const pb = 2 + Math.floor((Math.max(1, nivel) - 1) / 4);
      return Array.from({ length: pb }, (_, i) =>
        ({ key: `r${i + 1}`, label: `Magia de Ritual ${i + 1} (1º Círculo)`, level: 1, ritual: true }));
    }
  },

  observant: {
    skills: [{ key: "s1", label: "Observador Atento (proficiência, ou Especialização se já tiver)", only: ["insight", "investigation", "perception"], upgrade: true }]
  },
  keen_mind: {
    skills: [{ key: "s1", label: "Conhecimento Vasto (proficiência, ou Especialização se já tiver)", only: ["arcana", "history", "investigation", "nature", "religion"], upgrade: true }]
  },
  boon_skill: {
    expertise: { key: "exp", label: "Especialização (dobro do PB) em 1 perícia" }
  },

  skilled: {
    skills: [
      { key: "s1", label: "Perícia 1" },
      { key: "s2", label: "Perícia 2" },
      { key: "s3", label: "Perícia 3" }
    ]
  },
  skill_expert: {
    skills: [{ key: "s1", label: "Proficiência em 1 perícia" }],
    expertise: { key: "exp", label: "Especialização (dobro do PB) em 1 perícia treinada" }
  },

  elemental_adept: {
    options: [{ key: "element", label: "Tipo de dano", values: ["Fogo", "Frio", "Elétrico", "Ácido", "Trovão"] }]
  },
  boon_energy_resistance: {
    options: [
      { key: "res1", label: "Resistência 1", values: ["Ácido", "Elétrico", "Frio", "Fogo", "Necrótico", "Psíquico", "Radiante", "Trovão", "Veneno"] },
      { key: "res2", label: "Resistência 2", values: ["Ácido", "Elétrico", "Frio", "Fogo", "Necrótico", "Psíquico", "Radiante", "Trovão", "Veneno"] }
    ]
  }
};

/** Descreve tudo que um talento pede ao jogador */
function getFeatChoiceSpec(feat) {
  if (!feat) return { abilityOptions: [], spells: [], skills: [], options: [], grants: [], expertise: null, asi: false, hasChoices: false };
  const extra = FEAT_EXTRA_CHOICES[feat.id] || {};
  const abilityOptions = extra.abilityOptions || parseFeatAbilityOptions(feat.desc);
  const spells = extra.spells || [];
  const skills = extra.skills || [];
  const options = extra.options || [];
  const grants = extra.grants || [];
  const expertise = extra.expertise || null;
  const asi = !!extra.asi;
  const hasStyleEffect = !!FIGHTING_STYLE_EFFECTS[feat.id];
  return {
    abilityOptions, spells, skills, options, grants, expertise, asi, hasStyleEffect,
    hasChoices: !!(abilityOptions.length || spells.length || skills.length ||
                   options.length || grants.length || expertise || asi || hasStyleEffect)
  };
}

/** Escolhas já feitas para um talento (cria sob demanda) */
function featChoicesFor(featId) {
  if (!character.featChoices || typeof character.featChoices !== "object") character.featChoices = {};
  if (!character.featChoices[featId]) character.featChoices[featId] = {};
  const c = character.featChoices[featId];
  if (!c.spells || typeof c.spells !== "object") c.spells = {};
  if (!c.skills || typeof c.skills !== "object") c.skills = {};
  if (!c.options || typeof c.options !== "object") c.options = {};
  return c;
}

/**
 * Talentos que estão realmente valendo: os marcados, o de Origem do
 * antecedente e o extra do Humano.
 *
 * É por aqui que passam magias concedidas, escolhas de talento e os efeitos
 * mecânicos — quem entra nesta lista vale para tudo.
 */
/** Um talento personalizado está no personagem quando foi marcado, como os oficiais */
function customFeatIsSelected(cf) {
  return (character.selectedFeats || []).includes(cf.id);
}

/** Os talentos personalizados marcados */
function getSelectedCustomFeats() {
  return (character.customFeats || []).filter(customFeatIsSelected);
}

/**
 * Grava a escolha feita num seletor de talento (atributo, magia, perícia,
 * opção). Serve à lista de talentos e ao talento de Origem que vem pelas
 * Lições dos Grandes Antigos, no painel de invocações.
 */
function aplicarEscolhaDeTalento(sel) {
  const featId = sel.getAttribute("data-choice-feat");
  const kind = sel.getAttribute("data-choice-kind");
  const key = sel.getAttribute("data-choice-key");
  const ch = featChoicesFor(featId);
  const value = sel.value;

  if (kind === "ability") ch.ability = value || undefined;
  else if (kind === "expertise") ch.expertise = value || undefined;
  else if (kind === "spell") { if (value) ch.spells[key] = value; else delete ch.spells[key]; }
  else if (kind === "skill") { if (value) ch.skills[key] = value; else delete ch.skills[key]; }
  else if (kind === "option") { if (value) ch.options[key] = value; else delete ch.options[key]; }

  _ofSpellsSig = null;
  updateSkillsSelector();
  recalculateCharacter();
  // Mudar quantas vezes o aumento foi pego muda o número de caixas e a
  // contagem de vagas: aqui a lista precisa ser redesenhada mesmo.
  if (key === "asiVezes") updateFeatsList();

  const feat = DND5E_DATA.feats.find(f => f.id === featId);
  if (value && feat) showToast(`✔ ${feat.name}: escolha aplicada na ficha.`);
}

function getActiveFeatIds() {
  const ids = (character.selectedFeats || []).slice();
  [getOriginFeatId(), getHumanOriginFeatId(), ...(character.extraOriginFeats || []), ...getInvocationFeatIds()]
    .forEach(id => {
      if (id && !ids.includes(id)) ids.push(id);
    });
  return ids;
}

/* ------------------------------------------- PENDÊNCIAS DE CADA PASSO */

/** Vagas de talento já usadas (o Estilo de Luta não gasta vaga) */
function vagasDeTalentoUsadas() {
  const selecionaveis = DND5E_DATA.feats.filter(f => f.type !== "origin" && f.type !== "fighting_style");
  return [...selecionaveis.filter(f => character.selectedFeats.includes(f.id)), ...getSelectedCustomFeats()]
    .reduce((n, f) => n + vagasQueOTalentoUsa(f), 0);
}

/** Perícias da lista da classe já marcadas (as do antecedente não contam) */
function pericasDaClasseEscolhidas() {
  const classObj = resolveClassObj(character.class1, 1) || EMPTY_CLASS;
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background) || EMPTY_BACKGROUND;
  const bgSkills = getBackgroundSkillIds();
  const lista = (classObj.skillChoices || {}).list || [];
  return {
    escolhidas: character.trainedSkills.filter(id => lista.includes(id) && !bgSkills.includes(id)).length,
    total: (classObj.skillChoices || {}).count || 0
  };
}

/**
 * O que ainda falta escolher em cada passo do assistente.
 *
 * Vira uma bolinha no número do passo: sem isso, só se descobre que faltou
 * escolher a subclasse (ou metade das manobras) rolando os seis passos de novo.
 * Só entra o que o livro pede de verdade — biografia e equipamento são
 * opcionais e não viram cobrança.
 */
function pendenciasDoWizard() {
  const p = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  if (isBlankSheet()) return p;      // ficha em branco: nada a cobrar ainda

  // Passo 1 — origens
  if (!character.name.trim()) p[1].push("Nome do personagem");
  if (character.class1 === "none") p[1].push("Classe");
  if (character.species === "none") p[1].push("Espécie");
  if (character.background === "none") p[1].push("Antecedente");
  const bgAberto = DND5E_DATA.backgrounds.find(b => b.id === character.background);
  if (bgAberto && !bgAberto.isCustom) {
    if (bgAberto.skillChoices) {
      const feitas = getBackgroundSkillIds().length;
      if (feitas < bgAberto.skillChoices.count) p[1].push(`Perícias do antecedente (${feitas} de ${bgAberto.skillChoices.count})`);
    }
    if (bgAberto.featChoice && !getOriginFeatId()) p[1].push("Talento de Origem do antecedente");
  }
  const nIdiomas = idiomasEscolhidos().length;
  if (nIdiomas < IDIOMAS_A_ESCOLHER) p[1].push(`Idiomas (${nIdiomas} de ${IDIOMAS_A_ESCOLHER})`);
  else if (nIdiomas > IDIOMAS_A_ESCOLHER) p[1].push(`Idiomas acima do limite (${nIdiomas} de ${IDIOMAS_A_ESCOLHER})`);

  // Passo 2 — atributos
  const scores = character.baseScores || {};
  if (DND5E_DATA.abilities.every(a => (scores[a.id] || 8) === 8)) p[2].push("Distribuir os valores de atributo");
  if (character.background !== "none" && character.backgroundBonuses.primary === "none") {
    p[2].push("Bônus de atributo do antecedente");
  }

  // Passo 3 — subclasse, perícias, escolhas de classe, invocações e talentos
  [1, 2].forEach(slot => {
    const classId = slot === 2 ? character.class2 : character.class1;
    const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
    if (classId === "none" || nivel < 3) return;
    const classObj = DND5E_DATA.classes.find(c => c.id === classId);
    if (classObj && (classObj.subclasses || []).length && !subclasseEscolhida(slot)) {
      p[3].push(`Subclasse de ${classLabelOf(classId)}`);
    }
  });
  const per = pericasDaClasseEscolhidas();
  if (per.total && per.escolhidas < per.total) p[3].push(`Perícias da classe (${per.escolhidas} de ${per.total})`);
  getActiveClassChoices().forEach(ch => {
    const n = classChoiceCount(ch);
    const feitas = ch.kind === "option" ? (classChoiceValue(ch.id) ? 1 : 0) : classChoiceList(ch).length;
    const pedidas = ch.kind === "option" ? 1 : n;
    if (feitas < pedidas) p[3].push(pedidas > 1 ? `${ch.label} (${feitas} de ${pedidas})` : ch.label);
  });
  if (warlockLevel()) {
    const max = maxInvocations();
    const usadas = invocationEntries().length;
    if (usadas < max) p[3].push(`Invocações Místicas (${usadas} de ${max})`);
    getActiveInvocations().forEach(({ inv, entrada }) => {
      if (inv.choice && inv.choice !== "tomo" && !entrada.escolha) p[3].push(`Escolha de ${inv.name.split(" (")[0]}`);
    });
  }
  const vagas = getFeatSlotInfo().total;
  const usadasEmTalento = vagasDeTalentoUsadas();
  if (usadasEmTalento < vagas) p[3].push(`Talentos (${usadasEmTalento} de ${vagas})`);

  // Passo 4 — magias
  const cap = getSpellCapacityInfo(_ultimosMods || {});
  if (cap.currentCantripsCount < cap.maxCantrips) p[4].push(`Truques (${cap.currentCantripsCount} de ${cap.maxCantrips})`);
  if (usaGrimorio() && cap.grimorio < cap.maxGrimorio) p[4].push(`Grimório (${cap.grimorio} de ${cap.maxGrimorio})`);
  if (cap.versado && cap.versado.usados < cap.versado.total) p[4].push(`${cap.versado.nome} (${cap.versado.usados} de ${cap.versado.total})`);
  if (cap.currentPreparedCount < cap.maxPrepared) p[4].push(`Magias preparadas (${cap.currentPreparedCount} de ${cap.maxPrepared})`);

  return p;
}

/** Desenha a bolinha de pendência em cada passo da trilha */
function renderWizardPendencias() {
  const pend = pendenciasDoWizard();
  document.querySelectorAll(".step-tab-btn").forEach(btn => {
    const passo = parseInt(btn.getAttribute("data-step"), 10);
    const itens = pend[passo] || [];
    let marca = btn.querySelector(".step-pend");
    if (!marca) {
      marca = document.createElement("span");
      marca.className = "step-pend";
      btn.appendChild(marca);
    }
    marca.hidden = itens.length === 0;
    marca.textContent = itens.length ? String(itens.length) : "";

    // Aviso visível embaixo do passo, com o texto do que falta (a bolinha só
    // dá o número, e o title não aparece no celular).
    // Número, título e bolinha ficam juntos numa linha; o aviso vai embaixo.
    let cabeca = btn.querySelector(".step-head");
    if (!cabeca) {
      cabeca = document.createElement("span");
      cabeca.className = "step-head";
      [...btn.childNodes].forEach(n => cabeca.appendChild(n));
      btn.appendChild(cabeca);
    }
    if (marca.parentNode !== cabeca) cabeca.appendChild(marca);
    let aviso = btn.querySelector(".step-alert");
    if (!aviso) {
      aviso = document.createElement("span");
      aviso.className = "step-alert";
      btn.appendChild(aviso);
    }
    aviso.hidden = itens.length === 0;
    aviso.innerHTML = itens.length
      ? `<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span class="step-alert-txt">${itens.map(t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;")).join(" · ")}</span>`
      : "";
    if (itens.length) {
      marca.title = `Falta escolher: ${itens.join(" · ")}`;
      btn.setAttribute("aria-description", `${itens.length} escolha(s) em aberto: ${itens.join("; ")}`);
      btn.title = `Falta escolher: ${itens.join(" · ")}`;
    } else {
      btn.removeAttribute("aria-description");
      btn.removeAttribute("title");
    }
  });
}

/* --------------------------------- AVISO DE PENDÊNCIAS AO TROCAR DE PASSO */

/*
 * Assinatura das pendências que o jogador já disse para ignorar, por passo.
 * Sem isso, quem escolheu "Continuar assim" levaria o mesmo aviso toda vez que
 * passasse pelo passo. Se a lista mudar (subiu de nível e apareceu escolha
 * nova), a assinatura muda e o aviso volta a aparecer.
 */
const _pendenciasAceitas = {};

/* O que fazer se o jogador escolher "Continuar assim", e para onde devolver o
   foco quando a caixa fechar. */
let _pendenciaAoContinuar = null;
let _pendenciaFoco = null;

/* Só o texto do botão do passo: o número da trilha e a bolinha de pendência
   são elementos à parte e não entram no nome. */
function nomeDoPassoDoWizard(passo) {
  const btn = document.querySelector(`.step-tab-btn[data-step="${passo}"]`);
  if (!btn || !btn.childNodes) return `Passo ${passo}`;
  const texto = Array.from(btn.childNodes)
    .filter(n => n.nodeType === 3)
    .map(n => n.textContent)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return texto || `Passo ${passo}`;
}

function passoAtualDoWizard() {
  const ativo = document.querySelector(".step-tab-btn.active");
  return ativo ? parseInt(ativo.getAttribute("data-step"), 10) : 1;
}

/** Fecha a caixa e devolve o foco para quem a abriu */
function fecharModalPendencias() {
  const modal = document.getElementById("pendingStepModal");
  if (modal) modal.classList.remove("active");
  if (_pendenciaFoco && document.contains(_pendenciaFoco)) _pendenciaFoco.focus();
  _pendenciaFoco = null;
  _pendenciaAoContinuar = null;
}

/**
 * Mostra o que falta no passo antes de deixar avançar.
 * "Ajustar agora" fica no passo; "Continuar assim" segue e não pergunta de
 * novo enquanto a lista for a mesma.
 */
function abrirModalPendencias(passo, itens, aoContinuar) {
  const modal = document.getElementById("pendingStepModal");
  const lista = document.getElementById("pendingStepList");
  const desc = document.getElementById("pendingStepDesc");
  if (!modal || !lista || !desc) { aoContinuar(); return; }

  const nomeDoPasso = nomeDoPassoDoWizard(passo);
  desc.innerHTML = `No passo <strong>${nomeDoPasso}</strong> ${itens.length === 1 ? "falta uma escolha" : `faltam ${itens.length} escolhas`}:`;
  lista.innerHTML = itens.map(i => `<li>${i}</li>`).join("");

  _pendenciaAoContinuar = aoContinuar;
  _pendenciaFoco = document.activeElement;
  modal.classList.add("active");
  const btnAjustar = document.getElementById("btnPendingAdjust");
  if (btnAjustar) btnAjustar.focus();
}

/**
 * Troca de passo passando pelo aviso de pendências.
 * Só o botão "Próximo" passa por aqui: clicar direto numa aba da trilha é um
 * pedido explícito de ir para lá, e atravessar um aviso nesse caso só atrapalha.
 */
function avancarPassoComAviso(destino) {
  const atual = passoAtualDoWizard();
  const itens = (pendenciasDoWizard()[atual] || []);
  const assinatura = itens.join("|");
  // `destino` é o número do passo seguinte ou, no Finalizar, a ação de saída
  const seguir = typeof destino === "function" ? destino : () => setWizardStep(destino);
  if (!itens.length || _pendenciasAceitas[atual] === assinatura) {
    seguir();
    return;
  }
  abrirModalPendencias(atual, itens, () => {
    _pendenciasAceitas[atual] = assinatura;
    seguir();
  });
}

/**
 * Finalizar o assistente: a ficha está pronta, então o app passa para a aba
 * Ficha Editável e mostra a página do começo.
 */
function finalizarAssistente() {
  recalculateCharacter();
  const btnSheet = document.getElementById("btnModeSheet");
  if (btnSheet) btnSheet.click();
  irParaOTopo();
  showToast("✅ Personagem pronto — esta é a ficha editável.");
}

/** Topo da página: é por onde o passo novo (ou a ficha) começa a ser lido. */
function irParaOTopo() {
  const menosMovimento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: menosMovimento ? "auto" : "smooth" });
}

/* ------------------------------------------------- BLOCOS QUE ABREM E FECHAM */

/*
 * As listas do assistente são longas por natureza (40 talentos, 28 invocações,
 * 20 manobras, 400 magias). Em vez de rolar tudo, cada lista vira um bloco
 * `<details>` com título, contagem e seta. O estado de aberto/fechado mora
 * aqui, fora do `character`: é estado de tela e não vai para a ficha salva.
 * Sem isso, cada redesenho (que é frequente) fecharia tudo de novo.
 */
const BLOCOS_CHAVE = "dnd55_blocos_abertos";

const _blocosAbertos = (() => {
  try {
    const bruto = localStorage.getItem(BLOCOS_CHAVE);
    const dados = bruto ? JSON.parse(bruto) : null;
    return dados && typeof dados === "object" ? dados : {};
  } catch (err) {
    return {};   // navegador sem localStorage ou dado corrompido: começa limpo
  }
})();

/* Gravar a cada clique seria escrita demais; um tempinho depois basta. */
let _blocosTimer = null;
function guardarBlocos() {
  clearTimeout(_blocosTimer);
  _blocosTimer = setTimeout(() => {
    try { localStorage.setItem(BLOCOS_CHAVE, JSON.stringify(_blocosAbertos)); } catch (err) { /* sem espaço ou modo anônimo */ }
  }, 400);
}

function blocoEstaAberto(id, padrao) {
  return _blocosAbertos[id] === undefined ? !!padrao : _blocosAbertos[id];
}

/**
 * HTML de um bloco retrátil.
 * `meta` é o resumo que fica visível com o bloco fechado (ex.: "3 de 40").
 */
function blocoHtml({ id, titulo, meta, corpo, padrao, icone }) {
  const aberto = blocoEstaAberto(id, padrao);
  return `<details class="bloco" data-bloco="${id}"${aberto ? " open" : ""}>
      <summary class="bloco-head">
        <i class="fa-solid fa-chevron-right bloco-seta"></i>
        <span class="bloco-titulo">${icone ? `<i class="fa-solid ${icone}"></i> ` : ""}${titulo}</span>
        ${meta ? `<span class="bloco-meta">${meta}</span>` : ""}
      </summary>
      <div class="bloco-corpo">${corpo}</div>
    </details>`;
}

/* `toggle` não sobe na árvore: o ouvinte é único, na fase de captura. */
document.addEventListener("toggle", (e) => {
  const alvo = e.target;
  if (alvo && alvo.tagName === "DETAILS" && alvo.hasAttribute("data-bloco")) {
    _blocosAbertos[alvo.getAttribute("data-bloco")] = alvo.open;
    guardarBlocos();
  }
}, true);

/* ------------------------------------------------------ ESCOLHAS DE CLASSE */

/** Slot (1 ou 2) em que a classe da escolha está; 0 se o personagem não a tem */
function classChoiceSlot(ch) {
  if (character.class1 === ch.classId) return 1;
  if (character.class2 && character.class2 !== "none" && character.class2 === ch.classId) return 2;
  return 0;
}

/** Quantas seleções a escolha pede no nível atual da classe */
function classChoiceCount(ch) {
  if (ch.kind === "option") return 1;
  if (!ch.countByLevel) return ch.count || 0;
  const nivel = classLevel(ch.classId);
  let n = 0;
  Object.keys(ch.countByLevel).map(Number).sort((a, b) => a - b)
    .forEach(l => { if (nivel >= l) n = ch.countByLevel[l]; });
  return n;
}

/** Valor bruto guardado para a escolha */
function classChoiceValue(id) {
  if (!character.classChoices || typeof character.classChoices !== "object") character.classChoices = {};
  const v = character.classChoices[id];
  // Escolha que o livro já preenche (o Alto Elfo conhece Prestidigitação
  // Arcana): vale o padrão até o jogador trocar.
  if (v === undefined) {
    const ch = (DND5E_DATA.classChoices || []).find(c => c.id === id);
    if (ch && ch.default !== undefined) return Array.isArray(ch.default) ? ch.default.slice() : ch.default;
  }
  return v;
}

/** Valores de uma escolha de lista, cortados na quantidade que o nível permite */
function classChoiceList(ch) {
  const v = classChoiceValue(ch.id);
  const lista = Array.isArray(v) ? v : [];
  return lista.slice(0, classChoiceCount(ch)).filter(Boolean);
}

/** A escolha vale agora? Nível na classe, subclasse certa e condição `showIf` */
function isClassChoiceActive(ch) {
  // Escolha de espécie (Sentidos Aguçados do Elfo): vale enquanto a espécie for essa.
  if (ch.speciesId) return character.species === ch.speciesId && (!ch.lineageId || character.lineage === ch.lineageId);
  const slot = classChoiceSlot(ch);
  if (!slot || classLevel(ch.classId) < ch.level) return false;
  if (ch.subclassId) {
    const sub = subclasseEscolhida(slot);
    if (!sub || sub.id !== ch.subclassId) return false;
  }
  if (ch.showIf && classChoiceValue(ch.showIf.choice) !== ch.showIf.value) return false;
  return true;
}

function getActiveClassChoices() {
  return (DND5E_DATA.classChoices || []).filter(isClassChoiceActive);
}

/** Opções escolhidas nas escolhas de uma opção só (Ordem Divina, Fúria Elemental...) */
function getChosenClassOptions() {
  return getActiveClassChoices()
    .filter(ch => ch.kind === "option")
    .map(ch => ({ ch, op: (ch.options || []).find(o => o.id === classChoiceValue(ch.id)) }))
    .filter(x => x.op);
}

/** Perícias vindas das escolhas de classe. Especialização só vale em perícia treinada. */
function getClassChoiceSkills() {
  const ativas = getActiveClassChoices();
  const trained = ativas.filter(ch => ch.kind === "skill").flatMap(ch => [...(ch.fixedSkills || []), ...classChoiceList(ch)]);
  const treinadas = new Set([...getTrainedSkillsWithoutClassExpertise(), ...trained]);
  const expert = ativas.filter(ch => ch.kind === "expertise").flatMap(classChoiceList)
    .filter(id => treinadas.has(id));
  return { trained, expert };
}

/** Perícias treinadas por classe, antecedente e talentos (sem passar pelas especializações de classe) */
function getTrainedSkillsWithoutClassExpertise() {
  const bgSkills = getBackgroundSkillIds();
  const feat = getFeatGrantedSkills();
  const daClasse = (DND5E_DATA.classChoices || [])
    .filter(ch => ch.kind === "skill" && isClassChoiceActive(ch)).flatMap(ch => [...(ch.fixedSkills || []), ...classChoiceList(ch)]);
  return [...new Set([...(character.trainedSkills || []), ...bgSkills, ...feat.trained, ...feat.expert, ...daClasse])].filter(Boolean);
}

/** Bônus fixo em perícia (Taumaturgo e Xamã: Sabedoria, mínimo +1) */
function getClassSkillBonus(skId, finalMods) {
  return [...getChosenClassOptions().map(x => x.op), ...getActiveSubclassEffects()].reduce((soma, op) => {
    const b = op.skillBonus;
    if (!b || !b.skills.includes(skId)) return soma;
    return soma + Math.max(b.min || 0, (finalMods || {})[b.ability] || 0);
  }, 0);
}

/** Idiomas das escolhas de classe: os fixos (Druídico, Gíria dos Ladrões) e os escolhidos */
function getClassChoiceLanguages() {
  return getActiveClassChoices()
    .filter(ch => ch.kind === "language")
    .flatMap(ch => [...(ch.fixed || []), ...classChoiceList(ch)]);
}

/** Resumo da escolha para a ficha ("" se nada foi escolhido) */
function describeClassChoice(ch) {
  const nomeSkill = (id) => (DND5E_DATA.skills.find(sk => sk.id === id) || {}).name || id;
  if (ch.kind === "option") {
    const op = (ch.options || []).find(o => o.id === classChoiceValue(ch.id));
    return op ? `${op.name} — ${op.desc}` : "";
  }
  const lista = classChoiceList(ch);
  if (ch.kind === "multi") {
    return lista.map(id => {
      const op = (ch.options || []).find(o => o.id === id);
      return op ? op.name : id;
    }).join("; ");
  }
  if (ch.kind === "skill" || ch.kind === "expertise") return [...(ch.fixedSkills || []), ...lista].map(nomeSkill).join(", ");
  if (ch.kind === "language") return [...(ch.fixed || []), ...lista].join(", ");
  if (ch.kind === "spell") return lista.map(id => spellDisplayName(id).split(" (")[0]).join(", ");
  return "";
}

/** Nomes de idioma que o personagem pode escolher (os da tabela do livro) */
function classChoiceLanguageNames() {
  return DND5E_DATA.languages.map(l => l.name);
}

/**
 * Painel "Escolhas de Classe" do Passo 3. Uma caixa por característica que
 * pede escolha e que o personagem já alcançou; o que falta escolher fica
 * marcado, e o que é escolhido vai direto para a ficha.
 */
function renderClassChoices() {
  const box = document.getElementById("classChoicesContainer");
  if (!box) return;
  const ativas = getActiveClassChoices();
  if (!ativas.length) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const treinadas = getTrainedSkillsWithoutClassExpertise();
  const expertJaEscolhidas = (excetoId) => new Set(ativas
    .filter(ch => ch.kind === "expertise" && ch.id !== excetoId).flatMap(classChoiceList));

  const selectLista = (ch, i, opcoes, atual) => `
    <label class="feat-choice-field">
      <span class="feat-choice-label">${classChoiceCount(ch) > 1 ? `${i + 1}ª escolha` : "Escolha"}</span>
      <select class="invoc-input" data-cc="${ch.id}" data-cc-idx="${i}">
        <option value="">— escolher —</option>
        ${opcoes.map(o => `<option value="${esc(o.id)}"${o.id === atual ? " selected" : ""}>${esc(o.name)}</option>`).join("")}
      </select>
    </label>`;

  const caixa = (ch) => {
    const n = classChoiceCount(ch);
    const lista = Array.isArray(classChoiceValue(ch.id)) ? classChoiceValue(ch.id) : [];
    const avisos = [];
    let corpo = "";

    if (ch.kind === "option") {
      const atual = classChoiceValue(ch.id);
      corpo = `<div class="cc-opcoes">${(ch.options || []).map(o => `
        <label class="cc-opcao${atual === o.id ? " is-on" : ""}">
          <input type="radio" name="cc_${ch.id}" value="${o.id}" data-cc="${ch.id}" ${atual === o.id ? "checked" : ""}>
          <span><strong>${o.name}</strong><small>${o.desc}</small></span>
        </label>`).join("")}</div>`;
      if (!atual) avisos.push("Escolha uma das opções.");
    } else if (ch.kind === "multi") {
      const escolhidas = lista.filter(Boolean);
      corpo = `<div class="cc-opcoes cc-multi">${(ch.options || []).map(o => {
        const marcado = lista.includes(o.id);
        const cheio = !marcado && lista.filter(Boolean).length >= n;
        // O texto do livro fica num <details> fora do <label>: dentro dele,
        // qualquer clique marcaria a caixa de seleção.
        return `<div class="cc-opcao-wrap">
          <label class="cc-opcao${marcado ? " is-on" : ""}${cheio ? " is-off" : ""}">
            <input type="checkbox" value="${o.id}" data-cc-multi="${ch.id}" ${marcado ? "checked" : ""} ${cheio ? "disabled" : ""}>
            <span><strong>${o.name}</strong><small>${o.desc}</small></span>
          </label>
          ${o.full ? `<details class="sub-feat cc-opcao-livro">
            <summary>Texto do livro</summary>${formatarTextoDeRegras(o.full)}
          </details>` : ""}
        </div>`;
      }).join("")}</div>`;
      corpo = blocoHtml({
        id: `cc-${ch.id}`,
        titulo: escolhidas.length ? escolhidas.map(id => ((ch.options || []).find(o => o.id === id) || {}).name || id).join(" · ") : "Nenhuma escolhida ainda",
        meta: `${escolhidas.length} de ${n} · ${(ch.options || []).length} opções`,
        padrao: escolhidas.length < n,
        corpo
      });
    } else {
      const campos = [];
      for (let i = 0; i < n; i++) {
        const outros = new Set(lista.filter((v, j) => j !== i && j < n && v));
        let opcoes = [];
        if (ch.kind === "skill") {
          const permitidas = ch.useClassSkills
            ? ((DND5E_DATA.classes.find(c => c.id === ch.classId) || {}).skillChoices || {}).list || []
            : ch.skills || DND5E_DATA.skills.map(sk => sk.id);
          const jaTem = new Set(treinadas.filter(id => !lista.includes(id)));
          opcoes = DND5E_DATA.skills
            .filter(sk => permitidas.includes(sk.id) && (!jaTem.has(sk.id) || lista[i] === sk.id) && !outros.has(sk.id))
            .map(sk => ({ id: sk.id, name: sk.name }));
        } else if (ch.kind === "expertise") {
          const bloqueadas = expertJaEscolhidas(ch.id);
          opcoes = DND5E_DATA.skills
            .filter(sk => (!ch.skills || ch.skills.includes(sk.id)) && (treinadas.includes(sk.id) || lista[i] === sk.id)
              && !outros.has(sk.id) && !bloqueadas.has(sk.id))
            .map(sk => ({ id: sk.id, name: sk.name }));
          if (lista[i] && !treinadas.includes(lista[i])) avisos.push(`${(DND5E_DATA.skills.find(sk => sk.id === lista[i]) || {}).name || lista[i]} não é uma perícia treinada: a Especialização não vale.`);
        } else if (ch.kind === "language") {
          const jaTem = new Set([...(character.languages || []), ...(ch.fixed || [])]);
          opcoes = classChoiceLanguageNames()
            .filter(nome => (!jaTem.has(nome) || lista[i] === nome) && !outros.has(nome))
            .map(nome => ({ id: nome, name: nome }));
        } else if (ch.kind === "spell") {
          opcoes = DND5E_DATA.spells
            .filter(sp => sp.level === ch.spell.level && (!ch.spell.classes || (sp.classes || []).some(c => ch.spell.classes.includes(c))) && !outros.has(sp.id))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(sp => ({ id: sp.id, name: sp.name }));
        }
        campos.push(selectLista(ch, i, opcoes, lista[i] || ""));
      }
      if (ch.fixed && ch.fixed.length) corpo += `<p class="feat-choice-granted"><i class="fa-solid fa-language"></i> Já vem com: ${ch.fixed.join(", ")}</p>`;
      if (ch.fixedSkills && ch.fixedSkills.length) corpo += `<p class="feat-choice-granted"><i class="fa-solid fa-check"></i> Já vem com: ${ch.fixedSkills.map(id => (DND5E_DATA.skills.find(sk => sk.id === id) || {}).name || id).join(", ")}</p>`;
      if (campos.length) corpo += `<div class="feat-choice-grid">${campos.join("")}</div>`;
      if (ch.kind === "expertise" && !treinadas.length) avisos.push("Marque primeiro as perícias treinadas.");
    }

    const feitas = ch.kind === "option" ? (classChoiceValue(ch.id) ? 1 : 0) : lista.slice(0, n).filter(Boolean).length;
    if (ch.kind !== "option" && n > 0 && feitas < n) avisos.push(`Faltam ${n - feitas} de ${n}.`);
    const classe = ch.speciesId ? "Espécie" : `${classLabelOf(ch.classId)} ${ch.level}`;

    return `<div class="feat-choice-box invoc-box cc-box">
      <div class="feat-choice-title">
        <i class="fa-solid fa-sliders"></i> ${ch.label}
        <span class="cc-origem">${classe}${n > 1 && ch.kind !== "option" ? ` · ${feitas}/${n}` : ""}</span>
      </div>
      ${ch.desc ? `<p class="cc-desc">${ch.desc}</p>` : ""}
      ${corpo}
      ${avisos.map(a => `<p class="invoc-aviso"><i class="fa-solid fa-triangle-exclamation"></i> ${a}</p>`).join("")}
    </div>`;
  };

  box.innerHTML = `
    <h4 class="feat-block-title"><i class="fa-solid fa-list-check"></i> Escolhas de Classe e Espécie</h4>
    <p class="feat-slots-note">O que as características da sua classe pedem para escolher até o nível atual. Tudo o que for escolhido aqui vai direto para a ficha.</p>
    ${ativas.map(caixa).join("")}
  `;

  if (box.dataset.bound) return;
  box.dataset.bound = "1";

  const depoisDeMudar = () => {
    _ofSpellsSig = null;
    _ofWeaponsSig = null;
    renderClassChoices();
    updateFeatsList();
    renderSpellsCatalog();
    recalculateCharacter();
  };

  box.addEventListener("change", (e) => {
    const alvo = e.target;
    const multi = alvo.getAttribute && alvo.getAttribute("data-cc-multi");
    if (multi) {
      const ch = (DND5E_DATA.classChoices || []).find(c => c.id === multi);
      let lista = (Array.isArray(classChoiceValue(multi)) ? classChoiceValue(multi) : []).filter(Boolean);
      if (alvo.checked) { if (!lista.includes(alvo.value) && lista.length < classChoiceCount(ch)) lista.push(alvo.value); }
      else lista = lista.filter(v => v !== alvo.value);
      character.classChoices[multi] = lista;
      depoisDeMudar();
      return;
    }
    const id = alvo.getAttribute && alvo.getAttribute("data-cc");
    if (!id) return;
    const ch = (DND5E_DATA.classChoices || []).find(c => c.id === id);
    if (!ch) return;
    if (ch.kind === "option") {
      character.classChoices[id] = alvo.value;
    } else {
      const idx = parseInt(alvo.getAttribute("data-cc-idx"), 10) || 0;
      const lista = Array.isArray(classChoiceValue(id)) ? classChoiceValue(id).slice() : [];
      lista[idx] = alvo.value;
      character.classChoices[id] = lista;
    }
    depoisDeMudar();
  });
}

/* ------------------------------------------------------ INVOCAÇÕES MÍSTICAS */

/** Espaços de escolha do Livro das Sombras (Pacto do Tomo) */
const TOME_SLOTS = [
  { key: "c1", label: "Truque 1", level: 0 },
  { key: "c2", label: "Truque 2", level: 0 },
  { key: "c3", label: "Truque 3", level: 0 },
  { key: "r1", label: "Ritual de 1º círculo 1", level: 1, ritual: true },
  { key: "r2", label: "Ritual de 1º círculo 2", level: 1, ritual: true }
];

/** Magias de invocação que são uma vez por Descanso Longo, não à vontade */
function INVOCATION_ONCE_SPELLS() {
  return new Set((DND5E_DATA.invocations || []).flatMap(i => i.grantsOnce || []));
}

function invocationById(id) {
  return (DND5E_DATA.invocations || []).find(i => i.id === id) || null;
}

/** Nível de Bruxo do personagem, somando classe primária e multiclasse */
function wizardLevel() {
  let n = 0;
  if (character.class1 === "wizard") n += character.level1 || 0;
  if (character.class2 === "wizard") n += character.level2 || 0;
  return n;
}

/* Grimório do Mago (Livro 2024): começa com seis magias de 1º círculo e ganha
   duas a cada nível de Mago. Magia do grimório não está preparada por estar
   lá — prepara-se a cada Descanso Longo até o limite da tabela. As que têm a
   marca Ritual saem como Ritual mesmo sem preparar (Adepto Ritualístico).
   Truque não vai para o grimório: é sempre conhecido. */
function usaGrimorio() { return wizardLevel() > 0; }

function limiteDoGrimorio() {
  const n = wizardLevel();
  return n ? 6 + 2 * (n - 1) : 0;
}

/*
 * Versado em <Escola> (Abjurador, Adivinhador, Evocador, Ilusionista): no
 * nível 3 de Mago duas magias da escola (de até 2º círculo) entram de graça
 * no grimório, e mais uma a cada novo círculo de espaços de Mago (níveis 5,
 * 7, 9, 11, 13, 15 e 17). Essas vagas são só da escola: as magias dela no
 * grimório ocupam primeiro as vagas grátis e só o que sobra conta no limite
 * normal de 6 + 2 por nível.
 */
const VERSADO_ESCOLA = { abjuration: "Abjuração", divination: "Adivinhação", evocation: "Evocação", illusion: "Ilusão" };

/** Escola, vagas e magias do Versado do Mago, ou null sem a subclasse */
function versadoInfo() {
  const slot = character.class1 === "wizard" ? 1 : character.class2 === "wizard" ? 2 : 0;
  const sub = slot ? subclasseEscolhida(slot) : null;
  const escola = sub && VERSADO_ESCOLA[sub.id];
  if (!escola) return null;
  const nivel = wizardLevel();
  const total = 2 + [5, 7, 9, 11, 13, 15, 17].filter(n => nivel >= n).length;
  const concedidas = new Set(getGrantedSpellEntries().map(g => g.id));
  const daEscola = (character.spellsKnown || []).filter(id => {
    if (concedidas.has(id)) return false;
    const sp = DND5E_DATA.spells.find(x => x.id === id);
    return sp && sp.level > 0 && sp.school === escola && (sp.classes || []).includes("wizard");
  });
  return {
    escola, total,
    nome: `Versado em ${escola}`,
    ids: daEscola.slice(0, total),
    usados: Math.min(daEscola.length, total)
  };
}

/** Magia escolhida no catálogo que está preparada (truque sempre está) */
function magiaEstaPreparada(id) {
  if (!usaGrimorio()) return true;
  const sp = DND5E_DATA.spells.find(x => x.id === id);
  if (!sp || sp.level === 0) return true;
  return (character.spellsPrepared || []).includes(id);
}

/** As escolhidas no catálogo que valem na ficha: truques e preparadas */
function magiasEscolhidasPreparadas() {
  return (character.spellsKnown || []).filter(magiaEstaPreparada);
}

/** Prepara ou despreparar uma magia do grimório */
function alternarPreparo(id) {
  const sp = DND5E_DATA.spells.find(x => x.id === id);
  const nome = sp ? sp.name.split(" (")[0] : id;
  const lista = character.spellsPrepared = (character.spellsPrepared || []).slice();
  const i = lista.indexOf(id);
  if (i >= 0) {
    lista.splice(i, 1);
    logHpEvent("magia", `Despreparou ${nome}`, character.currentHp || 0);
  } else {
    if (!(character.spellsKnown || []).includes(id)) character.spellsKnown = [...(character.spellsKnown || []), id];
    lista.push(id);
    logHpEvent("magia", `Preparou ${nome}`, character.currentHp || 0);
    const cap = getSpellCapacityInfo(_ultimosMods || {});
    if (cap.currentPreparedCount > cap.maxPrepared) {
      showToast(`⚠ ${nome} passa do limite: ${cap.currentPreparedCount} preparadas de ${cap.maxPrepared}.`);
    }
  }
}

function warlockLevel() {
  let n = 0;
  if (character.class1 === "warlock") n += character.level1 || 0;
  if (character.class2 === "warlock") n += character.level2 || 0;
  return n;
}

/** Quantas invocações a tabela do Bruxo concede no nível atual */
function maxInvocations() {
  const nivel = warlockLevel();
  const bruxo = DND5E_DATA.classes.find(c => c.id === "warlock");
  if (!nivel || !bruxo || !bruxo.invocationsByLevel) return 0;
  return bruxo.invocationsByLevel[Math.min(nivel, 20)] || 0;
}

/** Entradas escolhidas, sem lixo de ficha antiga */
function invocationEntries() {
  if (!Array.isArray(character.invocations)) character.invocations = [];
  character.invocations = character.invocations.filter(e => e && invocationById(e.id));
  return character.invocations;
}

/** Texto do pré-requisito, como o livro escreve */
function invocationPrereqText(inv) {
  const partes = [];
  if (inv.level > 1) partes.push(`Bruxo Nível ${inv.level}+`);
  if (inv.requires) {
    const req = invocationById(inv.requires);
    partes.push(req ? req.name.split(" (")[0] : inv.requires);
  }
  if (inv.cantrip === "dano") partes.push("Truque de Bruxo que cause dano");
  if (inv.cantrip === "ataque") partes.push("Truque de Bruxo de dano com jogada de ataque");
  if (inv.cantrip === "alcance") partes.push("Truque de Bruxo de dano com alcance de 3 m+");
  return partes.join(", ");
}

/**
 * O que impede a invocação de valer: nível de Bruxo baixo ou falta da
 * invocação exigida. O truque não entra aqui — ele é escolhido no Passo 4,
 * depois deste, e travar a invocação por isso obrigaria a voltar.
 */
function invocationBlockReason(inv, entradas) {
  const lista = entradas || invocationEntries();
  if (warlockLevel() < (inv.level || 1)) return `exige Bruxo nível ${inv.level}`;
  if (inv.requires && !lista.some(e => e.id === inv.requires)) {
    const req = invocationById(inv.requires);
    return `exige ${req ? req.name.split(" (")[0] : inv.requires}`;
  }
  return null;
}

/** Invocações valendo na ficha: com nível de Bruxo e pré-requisitos atendidos */
function getActiveInvocations() {
  if (!warlockLevel()) return [];
  const entradas = invocationEntries();
  return entradas
    .map(entrada => ({ inv: invocationById(entrada.id), entrada }))
    .filter(({ inv }) => inv && !invocationBlockReason(inv, entradas));
}

/** Talentos de Origem vindos das Lições dos Grandes Antigos */
function getInvocationFeatIds() {
  return getActiveInvocations()
    .filter(({ inv, entrada }) => inv.choice === "talento_origem" && entrada.escolha)
    .map(({ entrada }) => entrada.escolha);
}

/** O truque serve para a invocação? ("dano", "ataque" ou "alcance") */
function cantripFitsInvocation(sp, tipo) {
  if (!sp || sp.level !== 0) return false;
  const info = spellCombatInfo(sp);
  if (!info.dano) return false;
  if (tipo === "ataque") return info.ataque;
  if (tipo === "alcance") {
    const metros = parseFloat(String(sp.range || "").replace(",", "."));
    return metros >= 3;
  }
  return true;
}

/**
 * Truques que a invocação aceita: os de Bruxo do catálogo e os do Livro das
 * Sombras (que funcionam como magias de Bruxo). Os já conhecidos vêm primeiro.
 */
function cantripOptionsForInvocation(inv) {
  const doTomo = new Set(getActiveInvocations()
    .filter(({ inv: i }) => i.choice === "tomo")
    .flatMap(({ entrada }) => Object.values(entrada.magias || {})));
  const conhecidos = new Set([...(character.spellsKnown || []), ...doTomo]);
  return DND5E_DATA.spells
    .filter(sp => ((sp.classes || []).includes("warlock") || doTomo.has(sp.id)) && cantripFitsInvocation(sp, inv.cantrip))
    .map(sp => ({ sp, conhecido: conhecidos.has(sp.id) }))
    .sort((a, b) => (b.conhecido - a.conhecido) || a.sp.name.localeCompare(b.sp.name));
}

/** Complemento do nome da invocação na ficha: o truque ou talento escolhido */
function describeInvocationChoice(inv, entrada) {
  if (inv.choice === "truque" || inv.choice === "talento_origem") {
    const lista = inv.choice === "truque" ? DND5E_DATA.spells : DND5E_DATA.feats;
    const alvo = lista.find(x => x.id === entrada.escolha);
    return alvo ? ` (${alvo.name.split(" (")[0]})` : "";
  }
  if (inv.choice === "tomo") {
    const nomes = TOME_SLOTS.map(s => (entrada.magias || {})[s.key]).filter(Boolean)
      .map(id => spellDisplayName(id).split(" (")[0]);
    return nomes.length ? ` (${nomes.join(", ")})` : "";
  }
  return "";
}

/**
 * Painel das Invocações Místicas no Passo 3. Só aparece para quem tem nível
 * de Bruxo. Cada invocação mostra o pré-requisito; as que o personagem ainda
 * não atende ficam travadas, e as já escolhidas que deixaram de valer (nível
 * baixado, pacto removido) ficam marcadas em vermelho e fora da ficha.
 */
function renderInvocations() {
  const box = document.getElementById("invocationsContainer");
  if (!box) return;
  const nivel = warlockLevel();
  if (!nivel) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  box.hidden = false;

  const entradas = invocationEntries();
  const max = maxInvocations();
  const usadas = entradas.length;
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  const selectTruque = (inv, entrada, idx) => {
    const usadosPorOutras = new Set(entradas
      .filter((e, i) => e.id === inv.id && i !== idx && e.escolha).map(e => e.escolha));
    const opts = cantripOptionsForInvocation(inv)
      .filter(({ sp }) => !usadosPorOutras.has(sp.id))
      .map(({ sp, conhecido }) => `<option value="${sp.id}"${entrada.escolha === sp.id ? " selected" : ""}>${sp.name}${conhecido ? "" : " — ainda não conhecido"}</option>`)
      .join("");
    return `<label class="feat-choice-field">
        <span class="feat-choice-label">Truque</span>
        <select class="invoc-input" data-invoc-idx="${idx}" data-invoc-kind="escolha">
          <option value="">— escolher —</option>${opts}
        </select>
      </label>`;
  };

  const selectTalento = (inv, entrada, idx) => {
    const ativos = new Set(getActiveFeatIds());
    const opts = DND5E_DATA.feats
      .filter(f => f.type === "origin" && (f.id === entrada.escolha || !ativos.has(f.id)))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(f => `<option value="${f.id}"${entrada.escolha === f.id ? " selected" : ""}>${f.name}</option>`).join("");
    return `<label class="feat-choice-field">
        <span class="feat-choice-label">Talento de Origem</span>
        <select class="invoc-input" data-invoc-idx="${idx}" data-invoc-kind="escolha">
          <option value="">— escolher —</option>${opts}
        </select>
      </label>`;
  };

  const selectsTomo = (entrada, idx) => TOME_SLOTS.map(slot => {
    const opts = DND5E_DATA.spells
      .filter(sp => sp.level === slot.level && (!slot.ritual || spellIsRitual(sp)))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(sp => `<option value="${sp.id}"${(entrada.magias || {})[slot.key] === sp.id ? " selected" : ""}>${sp.name}</option>`).join("");
    return `<label class="feat-choice-field">
        <span class="feat-choice-label">${slot.label}</span>
        <select class="invoc-input" data-invoc-idx="${idx}" data-invoc-kind="tomo" data-invoc-key="${slot.key}">
          <option value="">— escolher —</option>${opts}
        </select>
      </label>`;
  }).join("");

  /* Caixa de uma cópia escolhida: as escolhas que ela pede e o aviso do que
     falta. Repetíveis têm uma caixa por cópia. */
  const caixaDaEntrada = (inv, entrada, idx, copia, totalCopias) => {
    const campos = [];
    const avisos = [];
    const bloqueio = invocationBlockReason(inv, entradas);
    if (bloqueio) avisos.push(`Pré-requisito não atendido (${bloqueio}): não vai para a ficha.`);

    if (inv.choice === "truque") {
      campos.push(selectTruque(inv, entrada, idx));
      if (!entrada.escolha) avisos.push("Escolha o truque que recebe a invocação.");
      else if (!(character.spellsKnown || []).includes(entrada.escolha) &&
               !cantripOptionsForInvocation(inv).some(o => o.sp.id === entrada.escolha && o.conhecido)) {
        avisos.push("Esse truque ainda não está entre as magias do personagem (Passo 4).");
      }
    }
    if (inv.choice === "talento_origem") {
      campos.push(selectTalento(inv, entrada, idx));
      const feat = DND5E_DATA.feats.find(f => f.id === entrada.escolha);
      if (feat && !bloqueio) campos.push(buildFeatChoiceBoxHtml(feat, true));
    }
    if (inv.choice === "tomo") campos.push(selectsTomo(entrada, idx));

    const concedidas = [...(inv.grants || []), ...(inv.grantsOnce || [])];
    if (!campos.length && !concedidas.length && !avisos.length && totalCopias === 1) return "";
    return `<div class="feat-choice-box invoc-box">
        <div class="feat-choice-title">
          <i class="fa-solid fa-sliders"></i> ${totalCopias > 1 ? `${copia}ª vez` : "Escolhas desta invocação"}
          ${totalCopias > 1 ? `<button type="button" class="feat-del-btn" data-invoc-remove="${idx}" title="Remover esta cópia"><i class="fa-solid fa-xmark"></i></button>` : ""}
        </div>
        ${campos.length ? `<div class="feat-choice-grid">${campos.join("")}</div>` : ""}
        ${concedidas.length ? `<p class="feat-choice-granted"><i class="fa-solid fa-wand-sparkles"></i> Vai direto para as magias:
            ${concedidas.map(id => spellDisplayName(id).split(" (")[0]).join(", ")}</p>` : ""}
        ${avisos.map(a => `<p class="invoc-aviso"><i class="fa-solid fa-triangle-exclamation"></i> ${a}</p>`).join("")}
      </div>`;
  };

  const linha = (inv) => {
    const copias = entradas.map((e, i) => ({ e, i })).filter(x => x.e.id === inv.id);
    const meu = copias.length > 0;
    const bloqueio = invocationBlockReason(inv, entradas);
    const prereq = invocationPrereqText(inv);
    const travada = !meu && !!bloqueio;
    const caixas = copias.map((x, n) => caixaDaEntrada(inv, x.e, x.i, n + 1, copias.length)).join("");
    return `
      <div class="feat-row${meu ? " is-selected" : ""}${travada ? " is-locked" : ""}${meu && bloqueio ? " is-invalid" : ""}">
        <input type="checkbox" class="invoc-check" id="invocChk_${inv.id}" value="${inv.id}"
               ${meu ? "checked" : ""} ${travada ? "disabled" : ""}>
        <label class="feat-row-name" for="invocChk_${inv.id}">${inv.name}</label>
        ${prereq ? `<span class="feat-row-prereq" title="Pré-requisito: ${esc(prereq)}"><i class="fa-solid ${bloqueio ? "fa-lock" : "fa-lock-open"}"></i> ${esc(prereq)}</span>` : ""}
        ${inv.repeatable ? `<span class="feat-row-tag" title="Pode ser pega mais de uma vez, com escolha diferente">Repetível</span>` : ""}
        <button type="button" class="feat-info-btn" data-invoc-info="${inv.id}" title="Mais informações"><i class="fa-solid fa-info"></i></button>
      </div>
      <div class="feat-info-panel" data-invoc-panel="${inv.id}" hidden>
        ${formatarTextoDeRegras(inv.desc)}
        ${prereq ? `<p class="feat-info-meta"><strong>Pré-requisito:</strong> ${esc(prereq)}</p>` : ""}
        ${fonteHtml(inv)}
      </div>
      ${caixas}
      ${meu && inv.repeatable && !bloqueio
        ? `<button type="button" class="btn btn-secondary btn-sm invoc-mais" data-invoc-add="${inv.id}">
             <i class="fa-solid fa-plus"></i> Pegar ${inv.name.split(" (")[0]} mais uma vez
           </button>`
        : ""}`;
  };

  // Disponíveis primeiro, na ordem do livro; as travadas por nível vão para o fim
  const todas = (DND5E_DATA.invocations || []).slice();
  const disponiveis = todas.filter(i => entradas.some(e => e.id === i.id) || !invocationBlockReason(i, entradas));
  const travadas = todas.filter(i => !disponiveis.includes(i));

  box.innerHTML = `
    <h4 class="feat-block-title"><i class="fa-solid fa-hand-sparkles"></i> Invocações Místicas (Bruxo nível ${nivel})</h4>
    <div class="feat-slots-card">
      <div class="feat-slots-line">
        <span class="feat-slots-num${usadas > max ? " is-over" : ""}">${usadas} / ${max}</span>
        <span class="feat-slots-label">invocações escolhidas</span>
      </div>
      <p class="feat-slots-note">
        A tabela do Bruxo concede 1 invocação no nível 1, 3 no 2, 5 no 5, 6 no 7, 7 no 9, 8 no 12, 9 no 15 e 10 no 18.
        Invocações com cadeado exigem um nível de Bruxo maior ou um Pacto.
      </p>
    </div>
    ${blocoHtml({
      id: "invocacoes-disponiveis",
      titulo: "Disponíveis",
      meta: `${disponiveis.length} invocações · ${usadas} escolhidas`,
      padrao: usadas < max,
      corpo: `<div class="feat-list">${disponiveis.map(linha).join("")}</div>`
    })}
    ${travadas.length ? blocoHtml({
      id: "invocacoes-travadas",
      titulo: "Pré-requisito não atendido",
      meta: `${travadas.length} invocações`,
      padrao: false,
      corpo: `<div class="feat-list">${travadas.map(linha).join("")}</div>`
    }) : ""}
  `;

  if (box.dataset.bound) return;
  box.dataset.bound = "1";

  const depoisDeMudar = () => {
    _ofSpellsSig = null;
    _ofWeaponsSig = null;
    renderInvocations();
    renderSpellsCatalog();
    updateSkillsSelector();
    recalculateCharacter();
  };

  box.addEventListener("click", (e) => {
    const info = e.target.closest("[data-invoc-info]");
    if (info) {
      const panel = box.querySelector(`[data-invoc-panel="${info.getAttribute("data-invoc-info")}"]`);
      if (panel) {
        panel.hidden = !panel.hidden;
        info.classList.toggle("is-open", !panel.hidden);
      }
      return;
    }
    const add = e.target.closest("[data-invoc-add]");
    if (add) {
      invocationEntries().push({ id: add.getAttribute("data-invoc-add"), escolha: "", magias: {} });
      depoisDeMudar();
      return;
    }
    const rem = e.target.closest("[data-invoc-remove]");
    if (rem) {
      invocationEntries().splice(parseInt(rem.getAttribute("data-invoc-remove"), 10), 1);
      depoisDeMudar();
    }
  });

  box.addEventListener("change", (e) => {
    const chk = e.target.closest(".invoc-check");
    if (chk) {
      const id = chk.value;
      const inv = invocationById(id);
      const lista = invocationEntries();
      if (chk.checked) {
        lista.push({ id, escolha: "", magias: {} });
        logHpEvent("talento", `Adicionou a invocação ${inv.name.split(" (")[0]}`, character.currentHp || 0);
      } else {
        // O livro não deixa trocar uma invocação que é pré-requisito de outra
        const dependentes = lista
          .map(x => invocationById(x.id))
          .filter(x => x && x.requires === id);
        if (dependentes.length) {
          chk.checked = true;
          showToast(`${inv.name.split(" (")[0]} é pré-requisito de ${[...new Set(dependentes.map(d => d.name.split(" (")[0]))].join(", ")}. Remova essas primeiro.`);
          return;
        }
        character.invocations = lista.filter(x => x.id !== id);
        logHpEvent("talento", `Removeu a invocação ${inv.name.split(" (")[0]}`, character.currentHp || 0);
      }
      depoisDeMudar();
      return;
    }

    const sel = e.target.closest(".invoc-input");
    if (sel) {
      const entrada = invocationEntries()[parseInt(sel.getAttribute("data-invoc-idx"), 10)];
      if (!entrada) return;
      if (sel.getAttribute("data-invoc-kind") === "tomo") {
        entrada.magias = entrada.magias || {};
        if (sel.value) entrada.magias[sel.getAttribute("data-invoc-key")] = sel.value;
        else delete entrada.magias[sel.getAttribute("data-invoc-key")];
      } else {
        entrada.escolha = sel.value;
      }
      depoisDeMudar();
      return;
    }

    // Escolhas do talento de Origem das Lições dos Grandes Antigos
    const featSel = e.target.closest(".feat-choice-input");
    if (featSel) {
      aplicarEscolhaDeTalento(featSel);
      renderInvocations();
    }
  });
}

/** Nome de exibição de uma magia pelo id, com fallback para talentos fora do catálogo */
function spellDisplayName(id, fallback) {
  const sp = DND5E_DATA.spells.find(s => s.id === id);
  if (sp) return sp.name;
  return fallback || id;
}

/** Magias elegíveis para um slot de escolha de talento */
function getFeatSpellOptions(slot) {
  return DND5E_DATA.spells
    .filter(sp => {
      if (slot.level !== undefined && sp.level !== slot.level) return false;
      if (slot.classes && !(sp.classes || []).some(c => slot.classes.includes(c))) return false;
      if (slot.schools && !slot.schools.some(s => String(sp.school || "").startsWith(s))) return false;
      if (slot.ritual && !/Ritual/i.test(`${sp.school} ${sp.time} ${sp.desc}`)) return false;
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Caixa de escolhas exibida dentro da linha do talento.
 * Fica no DOM mesmo com o talento desmarcado (apenas `hidden`), para que marcar
 * a caixa não exija reconstruir a lista inteira e perder o foco.
 */
function buildFeatChoiceBoxHtml(feat, isActive) {
  const spec = getFeatChoiceSpec(feat);
  if (!spec.hasChoices) return "";
  const ch = featChoicesFor(feat.id);
  const fields = [];

  const field = (label, inner) => `
    <label class="feat-choice-field">
      <span class="feat-choice-label">${label}</span>
      ${inner}
    </label>`;

  if (spec.abilityOptions.length) {
    const opts = spec.abilityOptions.map(id => {
      const ab = DND5E_DATA.abilities.find(a => a.id === id);
      return `<option value="${id}"${ch.ability === id ? " selected" : ""}>${ab ? `${ab.name} (${ab.abbr})` : id}</option>`;
    }).join("");
    fields.push(field("Atributo a aumentar (+1)",
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="ability">
         <option value="">— escolher —</option>${opts}
       </select>`));
  }

  spec.spells.forEach(slot => {
    const opts = getFeatSpellOptions(slot).map(sp =>
      `<option value="${sp.id}"${ch.spells[slot.key] === sp.id ? " selected" : ""}>${sp.name}</option>`).join("");
    fields.push(field(slot.label,
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="spell" data-choice-key="${slot.key}">
         <option value="">— escolher —</option>${opts}
       </select>`));
  });

  spec.skills.forEach(slot => {
    const opts = DND5E_DATA.skills.filter(sk => !slot.only || slot.only.includes(sk.id)).map(sk => {
      const ab = DND5E_DATA.abilities.find(a => a.id === sk.ability);
      return `<option value="${sk.id}"${ch.skills[slot.key] === sk.id ? " selected" : ""}>${sk.name} (${ab ? ab.abbr : ""})</option>`;
    }).join("");
    fields.push(field(slot.label,
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="skill" data-choice-key="${slot.key}">
         <option value="">— escolher —</option>${opts}
       </select>`));
  });

  if (spec.expertise) {
    const trained = DND5E_DATA.skills.filter(sk => feat.id === "boon_skill" || character.trainedSkills.includes(sk.id));
    const pool = trained.length ? trained : DND5E_DATA.skills;
    const opts = pool.map(sk =>
      `<option value="${sk.id}"${ch.expertise === sk.id ? " selected" : ""}>${sk.name}</option>`).join("");
    fields.push(field(spec.expertise.label,
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="expertise">
         <option value="">— escolher —</option>${opts}
       </select>`));
  }

  spec.options.forEach(slot => {
    const opts = slot.values.map(v =>
      `<option value="${v}"${ch.options[slot.key] === v ? " selected" : ""}>${v}</option>`).join("");
    fields.push(field(slot.label,
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="option" data-choice-key="${slot.key}">
         <option value="">— escolher —</option>${opts}
       </select>`));
  });

  if (spec.asi) {
    const vezes = asiVezes();
    const selAtributo = (chave) => `
      <select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="option" data-choice-key="${chave}">
        <option value="">— escolher —</option>
        ${DND5E_DATA.abilities.map(a =>
          `<option value="${a.id}"${ch.options[chave] === a.id ? " selected" : ""}>${a.name} (${a.abbr})</option>`).join("")}
      </select>`;
    fields.push(field("Quantas vezes você pegou este talento",
      `<select class="feat-choice-input" data-choice-feat="${feat.id}" data-choice-kind="option" data-choice-key="asiVezes">
         ${Array.from({ length: ASI_MAX_VEZES }, (_, i) => i + 1).map(n =>
           `<option value="${n}"${vezes === n ? " selected" : ""}>${n}x</option>`).join("")}
       </select>`));
    for (let i = 0; i < vezes; i++) {
      const prefixo = vezes > 1 ? `${i + 1}º aumento — ` : "";
      fields.push(field(`${prefixo}primeiro +1`, selAtributo(`asi${i}a`)));
      fields.push(field(`${prefixo}segundo +1 (repita o atributo para +2)`, selAtributo(`asi${i}b`)));
    }
  }

  const grantLine = spec.grants.length
    ? `<p class="feat-choice-granted"><i class="fa-solid fa-wand-sparkles"></i> Vai direto para a ficha:
         ${spec.grants.map(id => spellDisplayName(id, (FEAT_EXTRA_CHOICES[feat.id]?.grantNames || {})[id])).join(", ")}</p>`
    : "";

  const styleNote = FIGHTING_STYLE_EFFECTS[feat.id]
    ? `<p class="feat-choice-granted"><i class="fa-solid fa-gears"></i> Aplicado na ficha: ${FIGHTING_STYLE_EFFECTS[feat.id].note}</p>`
    : "";

  return `
    <div class="feat-choice-box" data-choice-box="${feat.id}"${isActive ? "" : " hidden"}>
      <div class="feat-choice-title"><i class="fa-solid fa-sliders"></i> Escolhas deste talento</div>
      ${fields.length ? `<div class="feat-choice-grid">${fields.join("")}</div>` : ""}
      ${grantLine}${styleNote}
    </div>`;
}

/**
 * Resumo, em uma linha, do que as escolhas daquele talento aplicaram — é o
 * comentário que acompanha o talento na ficha.
 */
function describeFeatChoices(feat) {
  const spec = getFeatChoiceSpec(feat);
  if (!spec.hasChoices) return "";
  const ch = featChoicesFor(feat.id);

  const parts = [];

  if (ch.ability) {
    const ab = DND5E_DATA.abilities.find(a => a.id === ch.ability);
    parts.push(`+1 em ${ab ? ab.abbr : ch.ability}`);
  }
  const spells = [
    ...spec.grants,
    ...spec.spells.map(slot => ch.spells[slot.key]).filter(Boolean)
  ];
  if (spells.length) {
    const names = FEAT_EXTRA_CHOICES[feat.id]?.grantNames || {};
    parts.push(`magias: ${spells.map(id => spellDisplayName(id, names[id])).join(", ")}`);
  }
  const skills = Object.values(ch.skills || {}).filter(Boolean)
    .map(id => (DND5E_DATA.skills.find(s => s.id === id) || {}).name || id);
  if (skills.length) parts.push(`perícias: ${skills.join(", ")}`);
  if (ch.expertise) {
    const sk = DND5E_DATA.skills.find(s => s.id === ch.expertise);
    parts.push(`especialização: ${sk ? sk.name : ch.expertise}`);
  }
  if (spec.asi) {
    asiEscolhas().forEach((par, i) => {
      const soma = {};
      par.filter(Boolean).forEach(id => { soma[id] = (soma[id] || 0) + 1; });
      const txt = Object.keys(soma).map(id => {
        const ab = DND5E_DATA.abilities.find(a => a.id === id);
        return `+${soma[id]} em ${ab ? ab.abbr : id}`;
      }).join(", ");
      if (txt) parts.push(asiEscolhas().length > 1 ? `${i + 1}º aumento: ${txt}` : txt);
    });
  } else {
    Object.values(ch.options || {}).filter(Boolean).forEach(v => parts.push(v));
  }

  const styleEffect = FIGHTING_STYLE_EFFECTS[feat.id];
  if (styleEffect) parts.push(styleEffect.note);

  return parts.length ? ` [aplicado — ${parts.join("; ")}]` : "";
}

/** Perícias e especializações que vieram de escolhas de talento */
function getFeatGrantedSkills() {
  const trained = [];
  const expert = [];
  // Mente Aguçada e Analítico: proficiência na perícia ou, se já tiver,
  // Especialização. Só olha as fontes "de base" para não entrar em ciclo.
  const jaTreinadas = new Set([...(character.trainedSkills || []), ...getBackgroundSkillIds()]);
  getActiveFeatIds().forEach(fid => {
    const ch = featChoicesFor(fid);
    const slots = (FEAT_EXTRA_CHOICES[fid] || {}).skills || [];
    Object.entries(ch.skills || {}).forEach(([key, s]) => {
      if (!s) return;
      const slot = slots.find(x => x.key === key);
      if (slot && slot.upgrade && jaTreinadas.has(s)) expert.push(s);
      else trained.push(s);
    });
    if (ch.expertise) expert.push(ch.expertise);
    // Dádiva da Proficiência em Perícia: todas as perícias
    if (fid === "boon_skill") DND5E_DATA.skills.forEach(sk => trained.push(sk.id));
  });
  return { trained, expert };
}

/** +1 de atributo escolhido nos talentos ativos */
function getFeatAbilityBonus(abilityId) {
  let bonus = 0;
  getActiveFeatIds().forEach(fid => {
    if (featChoicesFor(fid).ability === abilityId) bonus += 1;
    // O Aumento no Valor de Atributo tem dois +1 por vez que foi pego, e os
    // dois podem cair no mesmo atributo (que é o +2 do livro).
    if (fid === ASI_FEAT_ID) {
      asiEscolhas().forEach(par => par.forEach(id => { if (id === abilityId) bonus += 1; }));
    }
  });
  return bonus;
}

/**
 * Todas as magias concedidas sem passar pelo catálogo do Passo 4:
 * subclasse, espécie/linhagem e talentos (fixas e escolhidas).
 */
/**
 * Tabelas de terreno do Círculo da Terra.
 *
 * É o único caso do livro em que as magias não são fixas: o Druida escolhe um
 * terreno a cada Descanso Longo e usa a tabela correspondente. O app não modela
 * essa escolha, então as quatro tabelas ficam só descritas — conceder as de um
 * terreno fixo daria magias que o personagem pode não ter.
 */
function landSpellsHtml(sub, nivel) {
  if (!sub || !sub.landSpells) return "";
  const nomeDaMagia = (id) => {
    const sp = DND5E_DATA.spells.find(s => s.id === id);
    return sp ? sp.name.split(" (")[0] : id;
  };
  const blocos = Object.keys(sub.landSpells).map(terreno => {
    const tab = sub.landSpells[terreno];
    const linhas = Object.keys(tab).map(Number).sort((a, b) => a - b).map(n => {
      const chegou = n <= nivel;
      return `<span style="opacity: ${chegou ? 1 : 0.45}">Nível ${n}: ${tab[n].map(nomeDaMagia).join(", ")}</span>`;
    });
    return `<div style="margin-top: 0.25rem;"><strong>${terreno}</strong><br>${linhas.join("<br>")}</div>`;
  });
  return `<div style="margin-top: 0.3rem; font-size: 0.8rem; color: #fbbf24; line-height: 1.5;">
    <strong>Magias de Círculo Druídico</strong> — escolha um terreno a cada Descanso Longo
    e prepare a lista dele até o seu nível. Como a escolha muda a cada descanso, o app não
    adiciona essas magias à ficha automaticamente.
    ${blocos.join("")}
  </div>`;
}

/**
 * Lista das magias da subclasse por nível, marcando o que ainda não chegou.
 * Mostrar a tabela inteira ajuda a planejar; marcar o que falta evita a
 * impressão de que a magia já está disponível.
 */
function subclassSpellsHtml(sub, nivel) {
  if (!sub || !sub.bonusSpells) return "";
  const niveis = Object.keys(sub.bonusSpells).map(Number).sort((a, b) => a - b);
  if (!niveis.length) return "";
  const nomeDaMagia = (id) => {
    const sp = DND5E_DATA.spells.find(s => s.id === id);
    return sp ? sp.name.split(" (")[0] : id;
  };
  const linhas = niveis.map(n => {
    const chegou = n <= nivel;
    return `<span style="opacity: ${chegou ? 1 : 0.45}">Nível ${n}: ${sub.bonusSpells[n].map(nomeDaMagia).join(", ")}${chegou ? "" : " (ainda não)"}</span>`;
  });
  return `<p style="margin-top: 0.3rem; font-size: 0.8rem; color: #fbbf24; line-height: 1.5;">
    <strong>Magias Concedidas:</strong><br>${linhas.join("<br>")}</p>`;
}

/**
 * Magias que a subclasse já concede até o nível informado.
 *
 * `bonusSpells` é um mapa nível -> ids, direto da tabela "Magias de <Subclasse>"
 * do capítulo 3. Subclasse sem tabela no livro (colégios de Bardo, escolas de
 * Mago, Caçador, Mestre das Feras, Círculo da Terra e Círculo das Estrelas) não
 * tem a chave — o Círculo da Terra tem, mas por tipo de terreno escolhido a cada
 * Descanso Longo, que o app não modela.
 */
function subclassSpellsUpTo(sub, nivel) {
  if (!sub || !sub.bonusSpells || nivel < 1) return [];
  return Object.keys(sub.bonusSpells)
    .map(Number)
    .filter(n => n <= nivel)
    .sort((a, b) => a - b)
    .flatMap(n => sub.bonusSpells[n]);
}

function getGrantedSpellEntries() {
  const out = [];
  // `tipo` é o rótulo curto da etiqueta; `source` é a frase completa do tooltip.
  // Antes só existia `source`, e quem precisava do rótulo o adivinhava com uma
  // expressão sobre o começo da frase, caindo em "Espécie" para tudo que não
  // reconhecia — foi assim que a Destruição Divina, concedida pelo Paladino,
  // apareceu etiquetada como espécie.
  const push = (id, source, name, tipo) => {
    if (!id) return;
    const found = out.find(e => e.id === id);
    if (found) { if (!found.source.includes(source)) found.source += `, ${source}`; return; }
    out.push({ id, source, tipo: tipo || "Espécie", name: name || spellDisplayName(id, name) });
  };

  const class1Obj = resolveClassObj(character.class1, 1);
  const class2Obj = character.class2 !== "none" ? resolveClassObj(character.class2, 2) : null;

  // As magias de subclasse chegam por nível, conforme a tabela do livro (3, 5, 7
  // e 9 no conjurador pleno; 3, 5, 9, 13 e 17 no Paladino e no Guardião). Antes
  // a lista era achatada e vinha inteira já no nível 3 — um Paladino de nível 4
  // aparecia com magias de 2º e 3º círculo.
  const somarSubclasse = (classObj, subId, nivel) => {
    if (!classObj || !classObj.subclasses) return;
    const sub = classObj.subclasses.find(x => x.id === subId);
    if (!sub || !sub.bonusSpells) return;
    subclassSpellsUpTo(sub, nivel).forEach(id => push(id, `Subclasse (${sub.name})`, null, "Subclasse"));
  };
  somarSubclasse(class1Obj, character.subclass1, character.level1);
  if (class2Obj) somarSubclasse(class2Obj, character.subclass2, character.level2);

  // Magias que uma característica de subclasse deixa sempre preparadas (Magia
  // Fascinante, Rompe-Magia...), só como Ritual (Coração Selvagem) ou uma vez
  // sem espaço (Mestre Telecinético).
  [1, 2].forEach(slot => {
    const sub = subclasseEscolhida(slot);
    if (!sub || !sub.featureSpells) return;
    const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
    const tipo = sub.featureSpellsMode === "ritual" ? "Ritual"
      : sub.featureSpellsMode === "gratis" ? "Subclasse (grátis)" : "Subclasse";
    Object.keys(sub.featureSpells).map(Number).filter(n => n <= nivel)
      .forEach(n => sub.featureSpells[n].forEach(id => push(id, `Subclasse (${sub.name})`, null, tipo)));
  });

  // Magias que a PRÓPRIA classe concede por característica, sempre preparadas.
  // Faltava este caminho: só subclasse, espécie e talento concediam. O
  // Paladino de nível 2 aparecia tendo de preparar a Destruição Divina, quando
  // ela vem de graça com a Destruição do Paladino — e ainda comia uma vaga do
  // limite de preparadas. Vale o mesmo para a Montaria Fiel do 5º, a Marca do
  // Caçador do Guardião e o Contatar Patrono do Bruxo.
  const somarClasse = (classObj, nivel) => {
    if (!classObj || !classObj.grantedSpells || nivel < 1) return;
    Object.keys(classObj.grantedSpells)
      .map(Number)
      .filter(n => n <= nivel)
      .sort((a, b) => a - b)
      .forEach(n => classObj.grantedSpells[n].forEach(g => {
        const classe = classObj.name.split(" (")[0];
        push(g.id, `${classe} (${g.feature})`, null, "Classe");
      }));
  };
  somarClasse(class1Obj, character.level1);
  if (class2Obj) somarClasse(class2Obj, character.level2);

  // Magias de espécie e linhagem: truque no nível 1 e magias nos níveis 3 e 5
  // DE PERSONAGEM (não de classe). O truque do Alto Elfo é uma escolha de
  // espécie (high_elf_cantrip), que já vem com Prestidigitação Arcana e entra
  // pelas escolhas de classe abaixo. Antes era uma vaga livre de truque, e a
  // Prestidigitação que o livro dá no nível 1 não aparecia sozinha.
  const nivelPersonagem = (character.level1 || 0) + (class2Obj ? (character.level2 || 0) : 0);
  const chave = `${character.species}:${character.lineage}`;
  const magias = SPECIES_SPELLS[chave] || SPECIES_SPELLS[character.species];
  if (magias) {
    Object.keys(magias.porNivel).map(Number).filter(n => n <= nivelPersonagem)
      .forEach(n => magias.porNivel[n].forEach(id => push(id, magias.fonte, null, "Espécie")));
  }
  // Traço da espécie que vale junto com a linhagem (Taumaturgia do Tiferino)
  (SPECIES_SPELLS_BASE[character.species] || []).forEach(id =>
    push(id, (resolveSpeciesObj(character.species) || {}).name?.split(" (")[0] || "Espécie", null, "Espécie"));

  // O talento de origem do antecedente aparece como "Antecedente": para o
  // jogador ele veio da escolha do Passo 1, não de uma escolha de talento.
  const featOrigem = getOriginFeatObj();
  getActiveFeatIds().forEach(fid => {
    const feat = DND5E_DATA.feats.find(f => f.id === fid);
    if (!feat) return;
    const tipo = featOrigem && featOrigem.id === fid ? "Antecedente" : "Talento";
    const spec = getFeatChoiceSpec(feat);
    const names = FEAT_EXTRA_CHOICES[fid]?.grantNames || {};
    spec.grants.forEach(id => push(id, `Talento (${feat.name})`, names[id], tipo));
    const ch = featChoicesFor(fid);
    spec.spells.forEach(slot => push(ch.spells[slot.key], `Talento (${feat.name})`, null, tipo));
  });

  getActiveClassChoices().filter(ch => ch.kind === "spell").forEach(ch => {
    const fonte = ch.label.split(" — ")[0];
    classChoiceList(ch).forEach(id => push(id, fonte, null, ch.grantTipo || "Classe"));
  });

  getActiveInvocations().forEach(({ inv, entrada }) => {
    const fonte = `Invocação (${inv.name.split(" (")[0]})`;
    [...(inv.grants || []), ...(inv.grantsOnce || [])].forEach(id => push(id, fonte, null, "Invocação"));
    if (inv.choice === "tomo") {
      TOME_SLOTS.forEach(slot => push((entrada.magias || {})[slot.key], fonte, null, "Pacto do Tomo"));
    }
  });

  return out;
}

/* ------------------------------------------------------ ESTILOS DE LUTA */

/**
 * Efeito mecânico de cada Estilo de Luta.
 * `atk` / `dmg` entram no cálculo das linhas de arma; `ac` entra na Classe de
 * Armadura; `note` é o comentário que acompanha o número na ficha.
 */
const FIGHTING_STYLE_EFFECTS = {
  fighting_style_archery: { applies: "ranged", atk: 2, note: "Arqueirismo: +2 no ataque à distância" },
  fighting_style_dueling: { applies: "melee_one_hand", dmg: 2, note: "Duelismo: +2 no dano (uma mão, sem outra arma)" },
  fighting_style_thrown_weapon: { applies: "thrown", dmg: 2, note: "Armas de Arremesso: +2 no dano" },
  fighting_style_great_weapon: { applies: "two_handed", note: "Grandes Armas: rerrola 1 e 2 no dado de dano" },
  fighting_style_two_weapon: { applies: "light", note: "Duas Armas: soma o modificador no ataque bônus" },
  fighting_style_unarmed: { applies: "none", note: "Combate Desarmado: 1d6+FOR desarmado (1d8 com as mãos livres)" },
  fighting_style_defense: { applies: "armor", ac: 1, note: "Defesa: +1 na CA usando armadura" },
  fighting_style_blind_fighting: { applies: "none", note: "Luta Cega: Percepção às Cegas de 3 m" },
  fighting_style_interception: { applies: "none", note: "Interceptação: Reação reduz 1d10+PB de dano" },
  fighting_style_protection: { applies: "none", note: "Proteção: Reação impõe Desvantagem no ataque" }
};

/** Estilos de luta ativos, na ordem em que aparecem na lista de talentos */
function getActiveFightingStyles() {
  return getActiveFeatIds()
    .filter(id => FIGHTING_STYLE_EFFECTS[id])
    .map(id => ({ id, feat: DND5E_DATA.feats.find(f => f.id === id), effect: FIGHTING_STYLE_EFFECTS[id] }));
}

/** Uma arma tem a propriedade? (compara pelo prefixo, pois há "Arremesso (alcance 6/18m)") */
/**
 * Dado de Artes Marciais do Monge no nível de monge informado (d6 → d12).
 *
 * Fica no data.js, junto da classe, porque é tabela de regra e não conta.
 * Devolve null para quem não é monge — é isso que separa o ataque desarmado do
 * monge (dado que cresce, atributo à escolha) do de todo mundo (1 de dano).
 */
function getMartialArtsDie(classId, nivel) {
  const c = DND5E_DATA.classes.find(x => x.id === classId);
  if (!c || !c.martialArtsByLevel || nivel < 1) return null;
  return c.martialArtsByLevel[Math.min(20, nivel)] || null;
}

/** O melhor dado de Artes Marciais entre as duas classes do personagem */
function getMonkMartialArtsDie() {
  const d1 = getMartialArtsDie(character.class1, character.level1 || 0);
  const d2 = getMartialArtsDie(character.class2, character.level2 || 0);
  if (!d1) return d2;
  if (!d2) return d1;
  const faces = (d) => parseInt(String(d).split("d")[1], 10) || 0;
  return faces(d1) >= faces(d2) ? d1 : d2;
}

/**
 * Linha de ataque desarmado ou de arma improvisada, que não seguem a conta das
 * armas comuns.
 *
 * Desarmado (Livro do Jogador 2024): 1 de dano Contundente mais o modificador
 * de Força, e todo personagem é proficiente. O Monge troca esse 1 pelo dado de
 * Artes Marciais e pode usar Destreza no lugar de Força — o app já entrega os
 * dois com o maior dos dois modificadores somado.
 *
 * Improvisada: 1d4 e SEM bônus de proficiência, salvo quando o objeto lembra
 * uma arma que o personagem sabe usar. Como isso depende do objeto na mão, a
 * linha sai sem o bônus e diz o motivo nas observações, em vez de somar um
 * número que pode estar errado na mesa.
 */
function linhaDeAtaqueSemArma(w, finalMods, pb) {
  const strMod = finalMods["str"] || 0;
  const dexMod = finalMods["dex"] || 0;

  if (w.id === "improvised") {
    const atkMod = strMod;
    return {
      srcId: "weapon:" + w.id,
      name: w.name,
      atk: `${atkMod >= 0 ? "+" : ""}${atkMod}`,
      damage: `1d4${strMod !== 0 ? (strMod > 0 ? " +" + strMod : " " + strMod) : ""} ${w.damageType}`,
      notes: "Sem proficiência (some o bônus se o objeto lembrar uma arma que você usa)"
    };
  }

  const dadoMonge = getMonkMartialArtsDie();
  const usaDex = !!dadoMonge && dexMod > strMod;
  const mod = usaDex ? dexMod : strMod;
  const atkMod = mod + pb;
  const dano = dadoMonge || "1";

  return {
    srcId: "weapon:" + w.id,
    name: dadoMonge ? "Ataque Desarmado (Artes Marciais)" : w.name,
    atk: `${atkMod >= 0 ? "+" : ""}${atkMod}`,
    damage: `${dano}${mod !== 0 ? (mod > 0 ? " +" + mod : " " + mod) : ""} ${w.damageType}`,
    notes: dadoMonge
      ? `Artes Marciais ${dadoMonge} • usa ${usaDex ? "Destreza" : "Força"} (o maior dos dois)`
      : "Proficiente"
  };
}

function weaponHasProp(w, prop) {
  return (w.properties || []).some(p => String(p).toLowerCase().startsWith(prop.toLowerCase()));
}

/** A arma é de ataque à distância? (o dado usa "Distância" / "Corpo a Corpo") */
function isRangedWeapon(w) {
  return /dist/i.test(String(w.type || ""));
}

/** O estilo se aplica a esta arma? */
function styleAppliesToWeapon(effect, w) {
  switch (effect.applies) {
    case "ranged": return isRangedWeapon(w);
    case "melee_one_hand": return !isRangedWeapon(w) && !weaponHasProp(w, "Duas Mãos");
    case "thrown": return weaponHasProp(w, "Arremesso");
    case "two_handed": return weaponHasProp(w, "Duas Mãos") || weaponHasProp(w, "Versátil");
    case "light": return weaponHasProp(w, "Leve");
    default: return false;
  }
}

/**
 * Arma de faz de conta para um item-arma sem arma base conhecida: corpo a
 * corpo de uma mão, o caso mais comum (espada mágica com nome próprio). Assim
 * o Duelismo também vale para ela; quem usa arco escolhe a Arma base no item.
 */
const ARMA_CORPO_A_CORPO_GENERICA = { id: "", name: "", type: "Corpo a Corpo", properties: [] };

/** Bônus e comentários que os estilos de luta somam a uma arma */
function getWeaponStyleMods(w) {
  const mods = { atk: 0, dmg: 0, notes: [] };
  if (!w) return mods;
  getActiveFightingStyles().forEach(({ effect }) => {
    if (!styleAppliesToWeapon(effect, w)) return;
    mods.atk += effect.atk || 0;
    mods.dmg += effect.dmg || 0;
    mods.notes.push(effect.note);
  });
  return mods;
}

/** Bônus e comentário que os estilos de luta somam à armadura */
function getArmorStyleMods(armorObj) {
  const mods = { ac: 0, notes: [] };
  getActiveFightingStyles().forEach(({ effect }) => {
    if (effect.applies !== "armor") return;
    if (!armorObj || armorObj.id === "none") return;
    mods.ac += effect.ac || 0;
    mods.notes.push(effect.note);
  });
  return mods;
}

/**
 * Painel do Passo 5 que explica, em texto, o que os estilos de luta mudaram
 * na armadura e em cada arma equipada.
 */
function renderStyleEffectsPanel(ctx) {
  const panel = document.getElementById("styleEffectsPanel");
  if (!panel) return;

  const styles = getActiveFightingStyles();
  if (!styles.length) {
    panel.hidden = true;
    panel.innerHTML = "";
    return;
  }

  const armorObj = DND5E_DATA.armors.find(a => a.id === character.equippedArmor) || DND5E_DATA.armors[0];
  const armorMods = getArmorStyleMods(armorObj);
  const lines = [];

  if (armorMods.ac) {
    lines.push(`<li><strong>${armorObj.name}:</strong> CA ${ctx.ac - armorMods.ac} → <strong>${ctx.ac}</strong> · ${armorMods.notes.join(" · ")}</li>`);
  } else if (styles.some(s => s.effect.applies === "armor")) {
    lines.push(`<li><strong>Sem armadura:</strong> o estilo Defesa só vale usando armadura — equipe uma para ganhar o +1 de CA.</li>`);
  }

  character.weapons.forEach(wId => {
    if (!wId || wId === "none") return;
    const w = DND5E_DATA.weapons.find(x => x.id === wId);
    if (!w) return;
    const m = getWeaponStyleMods(w);
    if (!m.notes.length) return;
    const deltas = [
      m.atk ? `ataque ${m.atk > 0 ? "+" : ""}${m.atk}` : "",
      m.dmg ? `dano ${m.dmg > 0 ? "+" : ""}${m.dmg}` : ""
    ].filter(Boolean).join(", ");
    lines.push(`<li><strong>${w.name}:</strong> ${deltas ? `${deltas} · ` : ""}${m.notes.join(" · ")}</li>`);
  });

  const inactive = styles.filter(s => s.effect.applies === "none");
  inactive.forEach(s => lines.push(`<li><strong>${s.feat ? s.feat.name : s.id}:</strong> ${s.effect.note} <em>(sem efeito numérico — vai como anotação na ficha)</em></li>`));

  panel.hidden = false;
  panel.innerHTML = `
    <h4><i class="fa-solid fa-hand-fist"></i> Efeitos dos Estilos de Luta aplicados</h4>
    <ul class="style-effects-list">${lines.join("") || "<li>Nenhum dos estilos ativos altera as armas ou a armadura equipadas.</li>"}</ul>`;
}

/**
 * Rótulo legível do tipo de talento
 */
function featTypeLabel(type) {
  if (type === "origin") return "Origem";
  if (type === "fighting_style") return "Estilo de Luta";
  if (type === "epic") return "Épico";
  if (type === "custom") return "Personalizado";
  if (type === "dark_gift") return "Dom Sombrio";
  if (type === "planar_pact") return "Pacto Planar";
  return "Geral";
}

/**
 * Conteúdo do painel "i" de um talento
 */
/* Conectivos que ainda deixam um título parecer título ("Magia de 1º Círculo.") */
const CONECTIVOS_DE_TITULO = new Set(["de", "do", "da", "dos", "das", "em", "e", "ou", "a", "o",
  "à", "às", "ao", "aos", "com", "no", "na", "nos", "nas", "por", "para", "um", "uma", "seu",
  "sua", "apenas", "após", "the"]);

/** Um trecho é título de benefício quando toda palavra é maiúscula ou conectivo */
function pareceTituloDeRegra(frase) {
  const palavras = frase.replace(/\.$/, "").split(/\s+/);
  if (!palavras.length || palavras.length > 9) return false;
  return palavras.every((p, i) => {
    const limpa = p.replace(/^[("']+|[)"',;:]+$/g, "");
    if (!limpa) return true;
    if (/^[0-9]/.test(limpa)) return true;                       // "1º", "1/Dia"
    if (i > 0 && CONECTIVOS_DE_TITULO.has(limpa.toLowerCase())) return true;
    return /^[A-ZÀ-Ú]/.test(limpa);
  });
}

/**
 * Texto de regra do livro em parágrafos legíveis.
 *
 * O livro escreve cada benefício como "Título. Texto do benefício." tudo
 * corrido. Aqui o título vira negrito e abre parágrafo — o painel do "i" fica
 * parecido com a página impressa em vez de um bloco único de texto.
 */
function formatarTextoDeRegras(txt) {
  if (!txt) return "";
  const escapado = String(txt)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const partes = escapado.split(/(?<=\.)\s+/);
  const paragrafos = [];
  partes.forEach(parte => {
    const m = parte.match(/^([^.]{2,48}\.)\s*([\s\S]*)$/);
    if (m && pareceTituloDeRegra(m[1])) {
      paragrafos.push(`<p><strong>${m[1]}</strong>${m[2] ? ` ${m[2]}` : ""}</p>`);
    } else if (paragrafos.length) {
      const ultimo = paragrafos.pop();
      paragrafos.push(ultimo.replace(/<\/p>$/, ` ${parte}</p>`));
    } else {
      paragrafos.push(`<p>${parte}</p>`);
    }
  });
  return paragrafos.join("").replace(/(?:\s*•\s*[^•<]+)+/g, trecho => {
    // O livro usa marcadores "•" no meio do parágrafo; viram lista de verdade.
    const itens = trecho.split("•").map(x => x.trim()).filter(Boolean);
    return itens.length < 2 ? trecho : `</p><ul class="regra-lista">${
      itens.map(x => `<li>${x}</li>`).join("")}</ul><p>`;
  }).replace(/<p>\s*<\/p>/g, "");
}

/* Rótulos que abrem uma linha própria no bloco de estatísticas */
const ROTULOS_DE_BLOCO = ["CA", "PV", "Deslocamento", "Resistências", "Imunidades",
  "Vulnerabilidades", "Sentidos", "Idiomas", "ND"];
const SECOES_DE_BLOCO = ["Traços", "Ações Bônus", "Ações", "Reações"];

/**
 * Bloco de estatísticas da criatura invocada, em linhas.
 *
 * No livro isso é uma tabela; extraído, vira uma linha só ("CA 12 + o círculo
 * da magia PV 50 Deslocamento 12 m ..."). Aqui cada rótulo volta a abrir a sua
 * linha, e Traços/Ações passam pelo formatador de regras.
 */
function formatarBlocoDeCriatura(txt) {
  if (!txt) return "";
  let t = String(txt).replace(/\s+/g, " ").trim();

  // O nome vem colado no tipo ("Espírito ÍnferoÍnfero Grande, Neutro")
  t = t.replace(/^(.+?)((?:Aberração|Besta|Fera|Celestial|Constructo|Construto|Elemental|Feérico|Ínfero|Morto-vivo|Morto-Vivo|Planta|Humanoide|Monstruosidade|Dragão)\b)/,
                (_, nome, tipo) => `${nome.trim()} — ${tipo}`);

  // Separa a parte de tabela do texto de Traços/Ações
  const secao = new RegExp(`(${SECOES_DE_BLOCO.join("|")})(?=[A-ZÀ-Ú])`, "g");
  let corte = -1;
  for (let m = secao.exec(t); m; m = secao.exec(t)) {
    if (m.index === 0 || !/[A-Za-zÀ-ú]/.test(t[m.index - 1])) { corte = m.index; break; }
  }

  let tabela = corte >= 0 ? t.slice(0, corte) : t;
  let resto = corte >= 0 ? t.slice(corte) : "";
  tabela = tabela.trim();

  ROTULOS_DE_BLOCO.forEach(r => {
    tabela = tabela.replace(new RegExp(`\\s(${r})\\s`, "g"), `\n$1 `);
  });
  tabela = tabela.replace(/\sSG(?=For)/g, "\nAtributos ");

  const linhas = tabela.split("\n").map(l => l.trim()).filter(Boolean)
    .map(l => {
      const m = l.match(/^(Atributos|CA|PV|Deslocamento|Resistências|Imunidades|Vulnerabilidades|Sentidos|Idiomas|ND)\s+([\s\S]*)$/);
      return m ? `<p><strong>${m[1]}</strong> ${m[2]}</p>` : `<p>${l}</p>`;
    }).join("");

  SECOES_DE_BLOCO.forEach(sec => {
    resto = resto.replace(new RegExp(`(^|[^A-Za-zÀ-ú])${sec}(?=[A-ZÀ-Ú])`, "g"), `\n### ${sec}\n`);
  });
  const corpo = resto.split("\n").map(p => p.trim()).filter(Boolean)
    .map(p => p.startsWith("### ")
      ? `<h6 class="bloco-secao">${p.slice(4)}</h6>`
      : formatarTextoDeRegras(p)).join("");

  return linhas + corpo;
}

function buildFeatInfoHtml(f) {
  // `full` é o texto completo do livro; `desc` é o resumo curto que o app usa
  // na busca e nas caixas de escolha. O painel mostra os dois: resumo em cima,
  // regra inteira embaixo.
  const completo = f.full && f.full !== f.desc ? formatarTextoDeRegras(f.full) : "";
  return `
    <p class="feat-info-meta"><strong>Tipo:</strong> ${featTypeLabel(f.type)}${f.prereq ? ` &nbsp;•&nbsp; <strong>Pré-requisito:</strong> ${f.prereq}` : ''}</p>
    ${completo ? `<p class="feat-info-resumo">${f.desc}</p><div class="feat-info-completo">${completo}</div>`
               : `<p>${f.desc}</p>`}
    ${f.type === "custom" ? "" : fonteHtml(f)}
  `;
}

/**
 * Renderiza e gerencia a lista de Itens Customizados (Armas Mágicas, Armaduras, Poções, etc.)
 */
function renderCustomItemsList() {
  const container = document.getElementById("customItemsContainer");
  if (!container) return;

  container.innerHTML = "";

  if (character.customItems.length === 0) {
    container.innerHTML = `<p style="grid-column: 1 / -1; color: #94a3b8; font-size: 0.82rem; font-style: italic;">Nenhum item ainda. Use as sugestões acima, o catálogo do livro ou "+ Novo Item Customizado".</p>`;
    return;
  }

  const sintonizados = itensSintonizados().length;
  const ativos = new Set(itensAtivos());

  character.customItems.forEach(item => {
    const card = document.createElement("div");
    const requer = itemRequerSintonia(item);
    const sint = itemSintonizado(item);
    const semSintonia = item.equipped && requer && !sint;
    const repetido = itemVale(item) && !ativos.has(item);
    card.className = `custom-item-card ${item.equipped ? 'is-equipped' : ''}${semSintonia || repetido ? ' is-inerte' : ''}`;
    
    let typeName = "Item Mágico";
    if (item.type === "weapon") typeName = "Arma";
    else if (item.type === "armor") typeName = "Armadura";
    else if (item.type === "shield") typeName = "Escudo";
    else if (item.type === "potion") typeName = "Poção";
    else if (item.type === "scroll") typeName = "Pergaminho";
    else if (item.type === "ring") typeName = "Anel / Amuleto";
    else if (item.type === "wondrous") typeName = "Item Maravilhoso";
    const slot = ITEM_SLOTS.find(sl => sl.id === item.slot);
    const caNaoVale = item.acBonus > 0 && item.equipped && !caDoItemVale(item);

    card.innerHTML = `
      <div>
        <div class="custom-item-header">
          <span class="custom-item-title">${escAttr(item.name)} ${botaoInfoDoItem(item.slug, item.name)}</span>
          <div style="display: flex; gap: 4px;">
            <button class="btn btn-secondary btn-sm btn-edit-custom-item" data-id="${item.id}" style="padding: 2px 6px;" title="Editar item">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="btn btn-secondary btn-sm btn-delete-custom-item" data-id="${item.id}" style="color: #f87171; padding: 2px 6px;" title="Excluir item">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
        <div class="custom-item-checks">
          <label class="custom-item-check" title="Vestido, empunhado ou ativo agora (poção: marque enquanto o efeito dura)">
            <input type="checkbox" class="chk-item-em-uso" ${item.equipped ? "checked" : ""}> Em uso
          </label>
          ${requer ? `<label class="custom-item-check is-sint" title="Até ${LIMITE_DE_SINTONIA} itens sintonizados (${sintonizados} agora)">
            <input type="checkbox" class="chk-item-sint" ${sint ? "checked" : ""}> Sintonizado
          </label>` : ""}
        </div>
        <div class="custom-item-meta" style="margin: 3px 0;">
          <span style="color: #fbbf24; font-weight: 600;">${typeName}</span>
          ${item.rar ? `<span>• ${RARIDADE_PT[item.rar] || escAttr(item.rar)}</span>` : ''}
          ${slot ? `<span>• ${slot.nome}</span>` : ''}
          ${item.damage ? `<span>• Dano: ${escAttr(item.damage)} ${item.damageType || ''}</span>` : ''}
          ${item.acBonus > 0 ? `<span${caNaoVale ? ' class="is-off" title="Só sem armadura e sem escudo"' : ''}>• +${item.acBonus} CA</span>` : ''}
          ${item.mastery ? `<span>• Maestria: ${escAttr(item.mastery)}</span>` : ''}
          ${requer ? '<span style="color: #a855f7;">• Sintonização</span>' : ''}
          ${itemBonusesOf(item).map(b => `<span class="custom-item-bonus" title="${b.fromText ? 'Lido da descrição' : 'Escolhido no item'}">• ${escAttr(describeItemBonus(b))}</span>`).join("")}
        </div>
        ${semSintonia ? '<p class="custom-item-aviso">Sem Sintonização: os bônus não valem.</p>' : ''}
        ${repetido ? '<p class="custom-item-aviso">Outra cópia já está em uso: efeitos de mesmo nome não somam.</p>' : ''}
        <p class="custom-item-desc">${escAttr(item.desc || 'Sem descrição.')}</p>
      </div>
      <div style="font-size: 0.72rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 0.25rem; margin-top: 0.25rem; display: flex; justify-content: space-between;">
        <span>Peso: ${escAttr(item.weight || '-')}</span>
        <span>Valor: ${escAttr(item.cost || '-')}</span>
      </div>
    `;

    card.querySelector(".chk-item-em-uso").addEventListener("change", (e) => {
      item.equipped = e.target.checked;
      // Item antigo, sem a caixa de Sintonização, guarda o estado de agora
      if (requer && item.attuned === undefined) item.attuned = sint;
      renderCustomItemsList();
      recalculateCharacter();
      showToast(`${item.name} ${item.equipped ? 'em uso' : 'guardado'}.`);
    });

    const chkSint = card.querySelector(".chk-item-sint");
    if (chkSint) chkSint.addEventListener("change", (e) => {
      if (e.target.checked && itensSintonizados().length >= LIMITE_DE_SINTONIA) {
        e.target.checked = false;
        showToast(`🔗 Limite de ${LIMITE_DE_SINTONIA} itens sintonizados. Desmarque outro antes.`);
        return;
      }
      item.attuned = e.target.checked;
      renderCustomItemsList();
      recalculateCharacter();
      showToast(`${item.name} ${item.attuned ? 'sintonizado' : 'sem sintonização'}.`);
    });

    card.querySelector(".btn-edit-custom-item").addEventListener("click", () => openCustomItemModal(item));

    card.querySelector(".btn-delete-custom-item").addEventListener("click", () => {
      if (confirm(`Deseja excluir o item customizado "${item.name}"?`)) {
        character.customItems = character.customItems.filter(i => i.id !== item.id);
        renderCustomItemsList();
        recalculateCharacter();
        showToast("Item removido.");
      }
    });

    container.appendChild(card);
  });
}

/**
 * Renderiza a lista de Ajustes Temporários de ataque e dano (Passo 5).
 *
 * Cada linha é editável na hora: o que o jogador digita já vale na ficha, sem
 * abrir janela nenhuma — o efeito costuma durar uma cena e não compensa o
 * caminho de um modal para ligar e desligar.
 */
function renderTempAtkModsList() {
  const container = document.getElementById("tempAtkModsContainer");
  if (!container) return;
  if (!Array.isArray(character.tempAttackMods)) character.tempAttackMods = [];
  preencherSeletorDeEfeitos();

  container.innerHTML = "";

  if (!character.tempAttackMods.length) {
    container.innerHTML = `<p class="temp-atk-empty">Nenhum efeito ligado. Escolha uma magia em "+ Magia..." (Marca do Predador, Bênção, Escudo da Fé...) ou clique em "+ Novo Ajuste" para digitar o seu.</p>`;
    return;
  }

  const opcoesArma = itemBonusWeaponOptions().filter(o => o.value !== "weapon:unarmed");
  const linhaExtra = (a) => {
    const ef = EFEITOS_DE_MAGIA.find(e => chaveDoEfeito(e) === a.efeito);
    const alvo = a.alvo || "armas";
    const circulos = ef && efeitoCresce(ef)
      ? `<label>Círculo <select class="form-control" data-f="circulo">${[...Array(10 - ef.base).keys()].map(i => ef.base + i)
          .map(c => `<option value="${c}"${c === (parseInt(a.circulo, 10) || ef.base) ? " selected" : ""}>${c}º</option>`).join("")}</select></label>`
      : "";
    const umaArma = alvo === "uma"
      ? `<select class="form-control" data-f="ref">${opcoesArma.length ? "" : '<option value="">— nenhuma arma —</option>'}${opcoesArma.map(o =>
          `<option value="${escAttr(o.value)}"${o.value === a.ref ? " selected" : ""}>${escAttr(o.label)}</option>`).join("")}</select>`
      : "";
    const defesa = a.caMin ? `<span class="temp-atk-tag">CA mínima ${a.caMin}</span>`
      : a.caSemArmadura ? `<span class="temp-atk-tag">CA ${a.caSemArmadura} + DES sem armadura</span>` : "";
    return `
      <div class="temp-atk-extra">
        <label>Vale para <select class="form-control" data-f="alvo">${ALVOS_DE_AJUSTE.map(o =>
          `<option value="${o.id}"${o.id === alvo ? " selected" : ""}>${o.nome}</option>`).join("")}</select></label>
        ${umaArma}
        ${circulos}
        <label>CA <input type="text" class="form-control temp-atk-curto" data-f="ca" value="${escAttr(a.ca || "")}" placeholder="+2"></label>
        <label>Salvag. <input type="text" class="form-control temp-atk-curto" data-f="salva" value="${escAttr(a.salva || "")}" placeholder="1d4"></label>
        ${defesa}
        ${a.spell ? `<a class="temp-atk-info" href="#" data-act="info" title="Ver a descrição da magia">ⓘ</a>` : ""}
      </div>
      ${ef ? `<p class="temp-atk-nota">${escAttr(ef.nota)}</p>` : ""}
      ${a.spell ? `<p class="temp-atk-desc" hidden>${escAttr((DND5E_DATA.spells.find(x => x.id === a.spell) || {}).desc || "")}</p>` : ""}`;
  };

  const ca = efeitosNaCA();
  const sv = efeitosNaSalvaguarda();
  const resumo = [];
  if (ca.nomes.length) resumo.push(`<strong>CA</strong> ${ca.soma ? comSinal(ca.soma) : ""}${ca.minimo ? ` (mín. ${ca.minimo})` : ""}${ca.semArmadura ? ` (base ${ca.semArmadura} + DES)` : ""} <small>${escAttr(ca.nomes.join(", "))}</small>`);
  if (sv.nomes.length) resumo.push(`<strong>Salvaguardas</strong> ${[sv.num ? comSinal(sv.num) : "", ...sv.textos].filter(Boolean).join(" ")} <small>${escAttr(sv.nomes.join(", "))}${sv.textos.length ? " — o dado se rola na hora, a ficha soma só o número" : ""}</small>`);
  const concentracao = ajustesTemporariosAtivos().filter(a => {
    const sp = a.spell && DND5E_DATA.spells.find(x => x.id === a.spell);
    return sp && spellNeedsConcentration(sp) && idsDeMagiasDoPersonagem().has(sp.id);
  });
  if (concentracao.length > 1) resumo.push(`⚠️ <strong>Concentração</strong>: ${escAttr(concentracao.map(a => a.name).join(", "))} — você só mantém uma magia de Concentração por vez.`);

  container.innerHTML = (resumo.length ? `<div class="temp-atk-resumo">${resumo.map(r => `<span>${r}</span>`).join("")}</div>` : "") + `
    <div class="temp-atk-head">
      <span>Nome</span><span>Acerto</span><span>Dano</span><span></span>
    </div>
  ` + character.tempAttackMods.map(a => `
    <div class="temp-atk-row ${a.active === false ? 'is-off' : ''}" data-id="${escAttr(a.id)}">
      <input type="text" class="form-control" data-f="name" value="${escAttr(a.name || '')}" placeholder="Ex: Bênção">
      <input type="text" class="form-control" data-f="atk" value="${escAttr(a.atk || '')}" placeholder="+2 ou 1d4">
      <input type="text" class="form-control" data-f="dmg" value="${escAttr(a.dmg || '')}" placeholder="+2 ou 1d6 Fogo">
      <div class="temp-atk-actions">
        <button type="button" class="btn btn-sm ${a.active === false ? 'btn-secondary' : 'btn-gold'}" data-act="toggle" title="${a.active === false ? 'Ligar ajuste' : 'Desligar ajuste'}">
          <i class="fa-solid ${a.active === false ? 'fa-toggle-off' : 'fa-toggle-on'}"></i>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-act="del" style="color: #f87171;" title="Excluir ajuste">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
      ${linhaExtra(a)}
    </div>
  `).join("");
}

/** Lista "+ Magia...": primeiro as magias do personagem, depois as que um aliado ou inimigo lança nele */
function preencherSeletorDeEfeitos() {
  const sel = document.getElementById("selAddSpellEffect");
  if (!sel) return;
  const minhas = idsDeMagiasDoPersonagem();
  const op = e => `<option value="${chaveDoEfeito(e)}">${escAttr(nomeDoEfeito(e))}${e.base ? ` (${e.base}º)` : " (truque)"}</option>`;
  const doPersonagem = EFEITOS_DE_MAGIA.filter(e => minhas.has(e.id));
  const outras = EFEITOS_DE_MAGIA.filter(e => !minhas.has(e.id));
  sel.innerHTML = '<option value="">+ Magia...</option>' +
    (doPersonagem.length ? `<optgroup label="Suas magias">${doPersonagem.map(op).join("")}</optgroup>` : "") +
    `<optgroup label="${doPersonagem.length ? "Outras (aliados, inimigos, itens)" : "Magias"}">${outras.map(op).join("")}</optgroup>`;
}

/** Liga um efeito de magia da lista */
function adicionarEfeitoDeMagia(chave) {
  const ef = EFEITOS_DE_MAGIA.find(e => chaveDoEfeito(e) === chave);
  if (!ef) return;
  if (!Array.isArray(character.tempAttackMods)) character.tempAttackMods = [];
  const ja = character.tempAttackMods.find(a => a.efeito === chave);
  if (ja) {
    ja.active = true;
    showToast(`${ja.name} já estava na lista — ligado.`);
  } else {
    const aj = { id: "tmod_" + Date.now(), name: nomeDoEfeito(ef), active: true, efeito: chave, spell: ef.id, alvo: ef.alvo || "armas" };
    if (aj.alvo === "uma") {
      // A arma mais provável: o primeiro item-arma em uso, senão a primeira arma da lista
      const armas = armasEmpunhadas();
      aj.ref = (armas.find(x => x.item) || armas[0] || {}).srcId || "";
    }
    aplicarEfeitoNoAjuste(aj, ef);
    character.tempAttackMods.push(aj);
    showToast(`✨ ${aj.name} ligado.`);
  }
  renderTempAtkModsList();
  recalculateCharacter();
  saveToLocalStorage();
}

/** O ajuste da linha clicada/editada */
function acharAjusteTemporario(el) {
  const linha = el.closest(".temp-atk-row");
  if (!linha) return null;
  return character.tempAttackMods.find(a => a.id === linha.getAttribute("data-id")) || null;
}

/** Liga os eventos da lista de ajustes temporários (uma vez, na carga) */
function setupTempAtkMods() {
  const container = document.getElementById("tempAtkModsContainer");
  const btnAdd = document.getElementById("btnAddTempAtkMod");
  if (!container || !btnAdd) return;

  btnAdd.addEventListener("click", () => {
    if (!Array.isArray(character.tempAttackMods)) character.tempAttackMods = [];
    character.tempAttackMods.push({ id: "tmod_" + Date.now(), name: "", atk: "", dmg: "", active: true });
    renderTempAtkModsList();
    const ultimo = container.querySelector(".temp-atk-row:last-child input");
    if (ultimo) ultimo.focus();
    saveToLocalStorage();
  });

  const selMagia = document.getElementById("selAddSpellEffect");
  if (selMagia) selMagia.addEventListener("change", () => {
    const v = selMagia.value;
    selMagia.value = "";
    if (v) adicionarEfeitoDeMagia(v);
  });

  // Texto digitado vale na hora; os seletores (Vale para, Círculo, arma)
  // redesenham a linha porque mudam o que ela mostra.
  const mudou = (e, redesenhar) => {
    const input = e.target.closest("[data-f]");
    if (!input) return;
    const ajuste = acharAjusteTemporario(input);
    if (!ajuste) return;
    const campo = input.getAttribute("data-f");
    ajuste[campo] = input.value;
    if (campo === "circulo") {
      const ef = EFEITOS_DE_MAGIA.find(x => chaveDoEfeito(x) === ajuste.efeito);
      if (ef) aplicarEfeitoNoAjuste(ajuste, ef);
    }
    if (campo === "alvo" && input.value === "uma" && !ajuste.ref) {
      const armas = armasEmpunhadas();
      ajuste.ref = (armas.find(x => x.item) || armas[0] || {}).srcId || "";
    }
    if (redesenhar) renderTempAtkModsList();
    recalculateCharacter();
    saveToLocalStorage();
  };
  container.addEventListener("input", (e) => { if (e.target.tagName !== "SELECT") mudou(e, false); });
  container.addEventListener("change", (e) => {
    if (e.target.tagName === "SELECT") mudou(e, true);
    else if (["ca", "salva"].includes(e.target.getAttribute("data-f"))) renderTempAtkModsList();
  });

  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const ajuste = acharAjusteTemporario(btn);
    if (!ajuste) return;
    e.preventDefault();

    if (btn.getAttribute("data-act") === "info") {
      const desc = btn.closest(".temp-atk-row").querySelector(".temp-atk-desc");
      if (desc) desc.hidden = !desc.hidden;
      return;
    }
    if (btn.getAttribute("data-act") === "toggle") {
      ajuste.active = ajuste.active === false;
      showToast(`${ajuste.name || "Ajuste"} ${ajuste.active ? "ligado" : "desligado"}.`);
    } else {
      character.tempAttackMods = character.tempAttackMods.filter(a => a.id !== ajuste.id);
      showToast("Ajuste temporário removido.");
    }
    renderTempAtkModsList();
    recalculateCharacter();
    saveToLocalStorage();
  });
}

/**
 * Calcula a capacidade de magias
 */
function getSpellCapacityInfo(finalMods) {
  const class1Obj = resolveClassObj(character.class1, 1);
  const class2Obj = character.class2 !== "none" ? resolveClassObj(character.class2, 2) : null;

  let maxCantrips = 0;
  let maxPrepared = 0;
  // Cada parcela da soma fica registrada aqui para o painel poder explicá-la.
  const breakdown = [];
  const soma = (fonte, truques, preparadas, detalhe, origem) => {
    if (!truques && !preparadas) return;
    maxCantrips += truques;
    maxPrepared += preparadas;
    breakdown.push({ fonte, truques, preparadas, detalhe, origem: origem || "Classe" });
  };

  const somaClasse = (classObj, nivel, rotuloNivel) => {
    if (!classObj || !classObj.spellcasting || nivel < 1) return;
    const sc = classObj.spellcasting;
    const truques = (sc.cantripsKnown && sc.cantripsKnown[nivel]) || 0;
    let preparadas = 0;
    if (sc.calcPrepared) {
      preparadas = sc.calcPrepared(nivel, finalMods[sc.ability] || 0);
    } else if (sc.preparedSpells) {
      preparadas = sc.preparedSpells[nivel] || 0;
    }
    soma(`${classObj.name} nível ${nivel}`, truques, preparadas, `tabela de ${rotuloNivel}`);
  };

  somaClasse(class1Obj, character.level1, "classe");
  somaClasse(class2Obj, character.level2, "multiclasse");

  getChosenClassOptions().forEach(({ ch, op }) => {
    if (op.extraCantrips) soma(`${ch.label} (${op.name})`, op.extraCantrips, 0, "característica de classe");
  });

  const grantedSpells = getGrantedSpellEntries();

  // Talentos que dão magia (Iniciado em Magia, Tocado pelas Fadas…) têm caixas
  // próprias de escolha. O que o jogador escolheu ali chega como concedido e não
  // gasta nada. O que ele deixou em branco vira folga na capacidade, para poder
  // escolher pelo catálogo — sem isso, um Paladino com Iniciado em Magia ficava
  // com "2 / 0 truques", já que a classe dele não tem truques nenhum.
  // De onde o talento veio: o do antecedente é o Talento de Origem que ele
  // concede, o do Humano vem do traço Versátil. O painel de jogo mostra essas
  // capacidades em linhas separadas, que é a divisão que o jogador procura.
  const origemDoTalento = (fid) => {
    if (fid === getOriginFeatId()) return "Antecedente";
    if (fid === getHumanOriginFeatId()) return "Espécie";
    return "Talento";
  };

  getActiveFeatIds().forEach(fid => {
    const feat = DND5E_DATA.feats.find(f => f.id === fid);
    if (!feat) return;
    const spec = getFeatChoiceSpec(feat);
    if (!spec.spells.length) return;
    const escolhas = featChoicesFor(fid).spells || {};
    let truques = 0, preparadas = 0;
    spec.spells.forEach(slot => {
      if (escolhas[slot.key]) return;              // já veio como concedida
      if (slot.level === 0) truques++; else preparadas++;
    });
    soma(feat.name.split(" (")[0], truques, preparadas, "talento", origemDoTalento(fid));
  });

  // Magia concedida por subclasse, espécie ou talento não ocupa a capacidade da
  // classe. Uma ficha antiga pode ter a mesma magia nas duas listas — escolhida
  // antes de a subclasse concedê-la —, e aí ela era contada duas vezes.
  const idsConcedidos = new Set(grantedSpells.map(g => g.id));
  const contaPorNivel = (querTruque, lista) => lista.filter(id => {
    if (idsConcedidos.has(id)) return false;
    const sp = DND5E_DATA.spells.find(s => s.id === id);
    return sp && (querTruque ? sp.level === 0 : sp.level > 0);
  }).length;

  // Com grimório, preparada é só a marcada como preparada; o grimório inteiro
  // tem conta própria (6 + 2 por nível de Mago).
  return {
    maxCantrips,
    currentCantripsCount: contaPorNivel(true, character.spellsKnown),
    maxPrepared,
    currentPreparedCount: contaPorNivel(false, magiasEscolhidasPreparadas()),
    grimorio: usaGrimorio() ? contaPorNivel(false, character.spellsKnown) - (versadoInfo() || { usados: 0 }).usados : 0,
    maxGrimorio: limiteDoGrimorio(),
    versado: versadoInfo(),
    grantedSpells,
    breakdown
  };
}

/**
 * Mostra de onde vem cada parcela dos limites de truques e magias preparadas.
 * Sem isso o painel dá só o total, e não há como o jogador conferir se o número
 * bate com a tabela da classe dele.
 */
function renderSpellCapacityBreakdown(capInfo) {
  const box = document.getElementById("spellCapacityBreakdown");
  if (!box) return;

  if (!capInfo.breakdown.length) {
    box.innerHTML = '<span class="cap-bd-empty">Nenhuma fonte de conjuração: esta combinação de classe e nível não concede truques nem magias preparadas.</span>';
    return;
  }

  const linha = (rotulo, detalhe, truques, preparadas, classe) => {
    const partes = [];
    if (truques) partes.push(`${truques > 0 ? "+" : ""}${truques} truque${Math.abs(truques) > 1 ? "s" : ""}`);
    if (preparadas) partes.push(`${preparadas > 0 ? "+" : ""}${preparadas} preparada${Math.abs(preparadas) > 1 ? "s" : ""}`);
    return `<div class="cap-bd-row ${classe || ""}">
      <span class="cap-bd-src">${rotulo}${detalhe ? ` <em>(${detalhe})</em>` : ""}</span>
      <span class="cap-bd-num">${partes.join(" · ")}</span>
    </div>`;
  };

  let html = capInfo.breakdown
    .map(b => linha(b.fonte, b.detalhe, b.truques, b.preparadas))
    .join("");

  html += linha("Total", "", capInfo.maxCantrips, capInfo.maxPrepared, "is-total")
    .replace(/\+(\d+)/g, "$1");

  if (capInfo.grantedSpells.length) {
    const fontes = [...new Set(capInfo.grantedSpells.map(g => g.source))].join("; ");
    html += `<div class="cap-bd-note">
      <i class="fa-solid fa-gift"></i> ${capInfo.grantedSpells.length} magia(s) concedida(s) por ${fontes} — elas já vêm preparadas e <strong>não ocupam</strong> os limites acima.
    </div>`;
  }

  box.innerHTML = html;
}

/**
 * Renderiza o catálogo de magias com filtros
 */
/* As magias personalizadas moram na ficha, mas o app inteiro procura magia em
   DND5E_DATA.spells (ficha, ataques, limites por círculo). Em vez de espalhar
   um "ou nas customizadas" por cada busca, elas são reinjetadas no catálogo. */
function syncCustomSpellsIntoCatalog() {
  const lista = character.customSpells || [];
  const semCustom = DND5E_DATA.spells.filter(sp => !sp.isCustom);
  DND5E_DATA.spells.length = 0;
  DND5E_DATA.spells.push(...semCustom, ...lista);
}

/* Marca em quais listas de classe a magia nova entra. Vem das classes
   conjuradoras do catálogo, para o filtro do Passo 4 continuar valendo. */
function renderCustomSpellClassesGrid() {
  const grid = document.getElementById("customSpellClassesGrid");
  if (!grid) return;

  // Refeita a cada abertura: a classe personalizada pode ter virado conjuradora
  // desde a última vez, e aí ela também é uma lista possível.
  const conjuradoras = DND5E_DATA.classes.filter(c => !c.isCustom && c.spellcasting);
  const custom1 = resolveClassObj(character.class1, 1);
  const custom2 = resolveClassObj(character.class2, 2);
  [custom1, custom2].forEach(c => {
    if (c && c.isCustom && c.spellcasting && !conjuradoras.some(x => x.id === "custom")) conjuradoras.push(c);
  });
  grid.innerHTML = conjuradoras.map(c => `
    <label class="lang-checkbox-item">
      <input type="checkbox" value="${c.id}"${c.id === character.class1 || c.id === character.class2 ? " checked" : ""}>
      <span>${c.name.split(" (")[0]}</span>
    </label>`).join("");
}

/** Todas as listas de magia de onde as classes personalizadas do personagem tiram magias */
function listasDaClassePersonalizada() {
  const listas = [];
  [["class1", character.class1], ["class2", character.class2]].forEach(([, id], i) => {
    if (id !== "custom") return;
    (customClassState(i + 1).spellLists || []).forEach(l => { if (!listas.includes(l)) listas.push(l); });
  });
  return listas;
}

let _filtroMagiasAnterior = null;
function renderSpellsCatalog() {
  syncCustomSpellsIntoCatalog();
  const container = document.getElementById("spellsCatalogList");
  const filterClass = document.getElementById("spellFilterClass") ? document.getElementById("spellFilterClass").value : "all";
  const filterLevel = document.getElementById("spellFilterLevel") ? document.getElementById("spellFilterLevel").value : "all";
  const filterSchool = document.getElementById("spellFilterSchool") ? document.getElementById("spellFilterSchool").value : "all";
  const soSelecionadas = document.getElementById("spellFilterSelected")
    ? document.getElementById("spellFilterSelected").getAttribute("aria-pressed") === "true"
    : false;
  // "Selecionadas" mostra o que está na ficha: o que o jogador escolheu mais o
  // que subclasse, espécie e talentos concedem — que também aparece na ficha.
  const idsNaFicha = new Set([
    ...character.spellsKnown,
    ...getGrantedSpellEntries().map(g => g.id)
  ]);
  const searchQuery = (document.getElementById("spellSearchInput") ? document.getElementById("spellSearchInput").value : "").toLowerCase().trim();

  if (!container) return;
  container.innerHTML = "";

  const filteredSpells = DND5E_DATA.spells.filter(sp => {
    const matchClass = filterClass === "all"
      || (filterClass === "__custom__" ? !!sp.isCustom
      : filterClass === "__customclass__" ? ((sp.classes || []).includes("custom")
          || listasDaClassePersonalizada().some(l => l === "custom" ? !!sp.isCustom : (sp.classes || []).includes(l)))
      : (sp.classes && sp.classes.includes(filterClass)));
    const matchLevel = filterLevel === "all" || sp.level.toString() === filterLevel;
    const matchSchool = filterSchool === "all" || sp.school === filterSchool;
    const matchSearch = sp.name.toLowerCase().includes(searchQuery) || sp.desc.toLowerCase().includes(searchQuery);
    const matchSelected = !soSelecionadas || idsNaFicha.has(sp.id);
    return matchClass && matchLevel && matchSchool && matchSearch && matchSelected;
  });

  const btnSelecionadas = document.getElementById("spellFilterSelected");
  if (btnSelecionadas) {
    const total = idsNaFicha.size;
    btnSelecionadas.classList.toggle("is-on", soSelecionadas);
    const contador = btnSelecionadas.querySelector(".spell-selected-count");
    if (contador) contador.textContent = total ? ` (${total})` : "";
  }

  if (filteredSpells.length === 0) {
    container.innerHTML = `<p class="spells-empty-msg">${soSelecionadas
      ? "Nenhuma magia na ficha ainda. Use <strong>Adicionar</strong> para levar magias para lá."
      : "Nenhuma magia encontrada para os filtros selecionados."}</p>`;
    return;
  }

  // Barra de abrir/fechar todos os círculos de uma vez
  const barra = document.createElement("div");
  barra.className = "spell-groups-bar";
  barra.innerHTML = `
    <button type="button" class="btn btn-secondary btn-sm" data-grupos="abrir"><i class="fa-solid fa-chevron-down"></i> Abrir todos os círculos</button>
    <button type="button" class="btn btn-secondary btn-sm" data-grupos="fechar"><i class="fa-solid fa-chevron-right"></i> Fechar todos</button>`;
  barra.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-grupos]");
    if (!btn) return;
    const abrir = btn.getAttribute("data-grupos") === "abrir";
    [...porCirculo.keys()].forEach(n => { _blocosAbertos[`magias-circulo-${n}`] = abrir; });
    guardarBlocos();
    renderSpellsCatalog();
  });
  container.appendChild(barra);

  // Uma <table> por círculo dentro deste bloco (ver .spells-table no CSS). O
  // nome `table` ficou: os cliques continuam delegados a ele.
  const table = document.createElement("div");
  table.className = "spells-table-groups" + (usaGrimorio() ? " tem-grimorio" : "");
  const colunas = `<colgroup><col class="col-name"><col class="col-school"><col class="col-classes"><col class="col-info"><col class="col-action"></colgroup>`;

  // De onde veio cada magia concedida, para a etiqueta na linha
  const origemPorId = {};
  getGrantedSpellEntries().forEach(g => { origemPorId[g.id] = { fonte: g.source, tipo: g.tipo }; });

  // Agrupado por círculo: 391 linhas corridas não se navegam sem um filtro.
  const porCirculo = new Map();
  filteredSpells.forEach(sp => {
    if (!porCirculo.has(sp.level)) porCirculo.set(sp.level, []);
    porCirculo.get(sp.level).push(sp);
  });

  const grimorio = usaGrimorio();
  const linhaDaMagia = (sp) => {
    const isKnown = character.spellsKnown.includes(sp.id);
    const origem = origemPorId[sp.id];
    const noGrimorio = grimorio && sp.level > 0;
    const preparada = isKnown && magiaEstaPreparada(sp.id);
    return `
      <tr class="spell-row${isKnown ? " is-known" : ""}${origem ? " is-granted" : ""}" data-row="${sp.id}">
        <td class="col-name">
          <span class="spell-row-name">${sp.name}</span>
          ${spellTagsHtml(sp, origem)}
          ${!origem && magiaAcimaDoCirculo(sp) ? `<span class="spell-tag is-acima" title="Seu personagem ainda não prepara magias de ${sp.level}º círculo (máximo: ${maiorCirculoPreparavel() ? maiorCirculoPreparavel() + "º" : "nenhum"})">acima do seu círculo</span>` : ""}
        </td>
        <td class="col-school">${spellSchoolHtml(sp.school)}</td>
        <td class="col-classes">${formatSpellClasses(sp)}</td>
        <td class="col-info">
          <button type="button" class="spell-info-btn" data-info="${sp.id}" title="Detalhes da magia"><i class="fa-solid fa-info"></i></button>
          ${sp.isCustom ? `<button type="button" class="spell-info-btn btn-del-custom-spell" data-del="${sp.id}" title="Excluir esta magia personalizada"><i class="fa-solid fa-trash"></i></button>` : ""}
        </td>
        <td class="col-action">
          ${origem
            ? `<span class="spell-granted-lock" title="Concedida por ${String(origem.fonte).replace(/"/g, "&quot;")} — já vem na ficha"><i class="fa-solid fa-gift"></i><span class="btn-txt"> Concedida</span></span>`
            : noGrimorio
            /* Grimório: dois botões lado a lado. O livro guarda a magia; a
               preparação é outra escolha, refeita a cada Descanso Longo.
               Preparar uma que ainda não está no livro já a põe lá. */
            ? `<div class="spell-acoes">
                 <button type="button" class="btn btn-sm ${isKnown ? "btn-gold" : "btn-secondary"} btn-toggle-spell" data-id="${sp.id}"
                         title="${isKnown ? "No grimório — clique para tirar do grimório" : "Pôr no grimório"}">
                   <i class="fa-solid ${isKnown ? "fa-book" : "fa-plus"}"></i><span class="btn-txt"> Grimório</span>
                 </button>
                 <button type="button" class="btn btn-sm ${preparada ? "btn-prep-on" : "btn-secondary"} btn-prep-spell" data-preparar="${sp.id}"
                         title="${preparada ? "Preparada — clique para despreparar" : isKnown ? "No grimório, não preparada — clique para preparar" : "Pôr no grimório e preparar"}">
                   <i class="fa-solid ${preparada ? "fa-check" : "fa-hand-sparkles"}"></i><span class="btn-txt"> ${preparada ? "Preparada" : "Preparar"}</span>
                 </button>
               </div>`
            : `<button type="button" class="btn btn-sm ${isKnown ? "btn-gold" : "btn-secondary"} btn-toggle-spell" data-id="${sp.id}">
                 <i class="fa-solid ${isKnown ? "fa-check" : "fa-plus"}"></i><span class="btn-txt"> ${isKnown ? "Na ficha" : "Adicionar"}</span>
               </button>`}
        </td>
      </tr>
      <tr class="spell-info-row" data-panel="${sp.id}" hidden>
        <td colspan="5">${buildSpellInfoHtml(sp)}</td>
      </tr>`;
  };

  // `<details>` não vale dentro de tabela: aqui o próprio cabeçalho do círculo
  // é o botão, e as linhas dele ganham `hidden` quando o grupo está fechado.
  // Um filtro ou uma busca em uso abre tudo — quem procura quer ver o resultado.
  const filtrando = !!searchQuery || filterLevel !== "all" || filterClass !== "all"
    || filterSchool !== "all" || soSelecionadas;
  // O filtro só decide o ponto de partida (tudo aberto). Antes ele forçava os
  // círculos abertos, e com a classe filtrada "Fechar todos", "Abrir todos" e
  // o clique no cabeçalho não faziam nada. Trocar o filtro reabre tudo.
  const assinaturaFiltro = [searchQuery, filterLevel, filterClass, filterSchool, soSelecionadas].join("|");
  if (assinaturaFiltro !== _filtroMagiasAnterior) {
    if (_filtroMagiasAnterior !== null && filtrando) {
      Object.keys(_blocosAbertos).filter(k => k.startsWith("magias-circulo-")).forEach(k => delete _blocosAbertos[k]);
    }
    _filtroMagiasAnterior = assinaturaFiltro;
  }
  const corpo = [...porCirculo.keys()].sort((a, b) => a - b).map(nivel => {
    const todas = porCirculo.get(nivel);
    const naFicha = todas.filter(sp => idsNaFicha.has(sp.id)).length;
    const idBloco = `magias-circulo-${nivel}`;
    // O círculo aberto mostra todas as magias de uma vez. Antes vinham lotes
    // de 25 com "Mostrar mais", e achar uma magia pedia vários cliques.
    // Fechado por padrão: o catálogo inteiro são 400 linhas. Abre sozinho o
    // círculo que já tem magia na ficha — ali há o que conferir.
    const aberto = blocoEstaAberto(idBloco, filtrando || naFicha > 0);
    return `<table class="spells-table">${colunas}<tbody>
      <tr class="spell-group-row">
        <th colspan="5" class="spell-group-head${aberto ? " is-aberto" : ""}" data-grupo="${idBloco}"
            role="button" tabindex="0" aria-expanded="${aberto}">
          <i class="fa-solid fa-chevron-right bloco-seta"></i>
          <span class="spell-group-title">${formatSpellLevel(nivel)}</span>
          <span class="spell-group-count">${todas.length} magia${todas.length > 1 ? "s" : ""}${naFicha ? ` · ${naFicha} na ficha` : ""}</span>
        </th>
      </tr>
      ${aberto ? todas.map(linhaDaMagia).join("") : ""}
      </tbody></table>`;
  }).join("");

  table.innerHTML = `
    <table class="spells-table">${colunas}
    <thead>
      <tr>
        <th class="col-name">Magia</th>
        <th class="col-school">Escola</th>
        <th class="col-classes">Classes</th>
        <th class="col-info">Info</th>
        <th class="col-action">Ficha</th>
      </tr>
    </thead>
    </table>
    ${corpo}
  `;

  // O cabeçalho do círculo é um botão: Enter e Espaço abrem e fecham, como um <details>
  table.addEventListener("keydown", (e) => {
    const grupo = e.target.closest && e.target.closest("[data-grupo]");
    if (!grupo || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    grupo.click();
  });

  table.addEventListener("click", (e) => {
    const infoBtn = e.target.closest(".spell-info-btn");
    if (infoBtn) {
      const id = infoBtn.getAttribute("data-info");
      const panel = table.querySelector(`.spell-info-row[data-panel="${id}"]`);
      if (panel) {
        panel.hidden = !panel.hidden;
        infoBtn.classList.toggle("is-open", !panel.hidden);
      }
      return;
    }

    const delBtn = e.target.closest(".btn-del-custom-spell");
    if (delBtn) {
      const id = delBtn.getAttribute("data-del");
      const alvo = (character.customSpells || []).find(x => x.id === id);
      if (alvo && confirm(`Excluir a magia personalizada "${alvo.name}"?`)) {
        character.customSpells = character.customSpells.filter(x => x.id !== id);
        character.spellsKnown = character.spellsKnown.filter(x => x !== id);
        syncCustomSpellsIntoCatalog();
        renderSpellsCatalog();
        updateFeatsList();
        recalculateCharacter();
        showToast("Magia personalizada removida.");
      }
      return;
    }

    const grupo = e.target.closest("[data-grupo]");
    if (grupo) {
      const id = grupo.getAttribute("data-grupo");
      _blocosAbertos[id] = !blocoEstaAberto(id, grupo.classList.contains("is-aberto"));
      guardarBlocos();
      renderSpellsCatalog();
      return;
    }

    const prepBtn = e.target.closest("[data-preparar]");
    if (prepBtn) {
      alternarPreparo(prepBtn.getAttribute("data-preparar"));
      renderSpellsCatalog();
      renderHpLog();
      recalculateCharacter();
      return;
    }

    const toggleBtn = e.target.closest(".btn-toggle-spell");
    if (toggleBtn) {
      const spId = toggleBtn.getAttribute("data-id");
      const sp = DND5E_DATA.spells.find(x => x.id === spId);
      const nomeMagia = sp ? sp.name.split(" (")[0] : spId;
      if (character.spellsKnown.includes(spId)) {
        character.spellsKnown = character.spellsKnown.filter(id => id !== spId);
        character.spellsPrepared = (character.spellsPrepared || []).filter(id => id !== spId);
        logHpEvent("magia", `Removeu ${nomeMagia}`, character.currentHp || 0);
      } else if (usaGrimorio() && sp && sp.level > 0) {
        // Só entra no grimório; preparar é o botão ao lado
        character.spellsKnown.push(spId);
        logHpEvent("magia", `${nomeMagia} no grimório`, character.currentHp || 0);
        const versado = versadoInfo();
        showToast(versado && versado.ids.includes(spId)
          ? `📖 ${nomeMagia} entrou no grimório de graça (${versado.nome} ${versado.usados}/${versado.total}). Use Preparar para levá-la à ficha.`
          : `📖 ${nomeMagia} entrou no grimório. Use Preparar para levá-la à ficha.`);
      } else {
        character.spellsKnown.push(spId);
        logHpEvent("magia", `Adicionou ${nomeMagia}`, character.currentHp || 0);
        if (magiaAcimaDoCirculo(sp)) {
          const max = maiorCirculoPreparavel();
          showToast(`⚠ ${nomeMagia} é de ${sp.level}º círculo; ${max ? `seu personagem prepara até o ${max}º` : "seu personagem ainda não tem espaços de magia"}.`);
        }
      }
      renderSpellsCatalog();
      renderHpLog();
      recalculateCharacter();
    }
  });

  container.appendChild(table);
}

/**
 * Ícone e cor de cada escola de magia. Ler "Evocação" em texto no meio da linha
 * é mais lento do que reconhecer o glifo, e a cor separa os grupos de relance.
 */
const SPELL_SCHOOLS = {
  "Abjuração":    { icon: "fa-shield-halved",   slug: "abjuracao" },
  "Adivinhação":  { icon: "fa-eye",             slug: "adivinhacao" },
  "Encantamento": { icon: "fa-wand-sparkles",   slug: "encantamento" },
  "Evocação":     { icon: "fa-fire",            slug: "evocacao" },
  "Ilusão":       { icon: "fa-masks-theater",   slug: "ilusao" },
  "Invocação":    { icon: "fa-hand-sparkles",   slug: "invocacao" },
  "Necromancia":  { icon: "fa-skull",           slug: "necromancia" },
  "Transmutação": { icon: "fa-arrows-spin",     slug: "transmutacao" }
};

function spellSchoolHtml(school) {
  const info = SPELL_SCHOOLS[school];
  if (!info) return school || "-";
  return `<span class="spell-school is-${info.slug}" title="${school}">
    <i class="fa-solid ${info.icon}"></i><span class="spell-school-name">${school}</span>
  </span>`;
}

/** Uma magia exige Concentração? (o livro põe isso na Duração) */
function spellNeedsConcentration(sp) {
  return /Concentração/i.test(sp.duration || "");
}

/** Pode ser conjurada como Ritual? (o livro põe isso no Tempo de Conjuração) */
function spellIsRitual(sp) {
  return /Ritual/i.test(sp.time || "");
}

/**
 * Etiquetas da linha da magia. Concentração e ritual decidem escolha e ficavam
 * enterrados no texto de duração e tempo de conjuração; a origem separa o que o
 * jogador escolheu do que a subclasse, a espécie ou um talento deram.
 */
function spellTagsHtml(sp, origem) {   // origem: { fonte, tipo } ou nada
  const tags = [];
  if (spellNeedsConcentration(sp)) {
    tags.push('<span class="spell-tag is-conc" title="Exige Concentração">C</span>');
  }
  if (spellIsRitual(sp)) {
    tags.push('<span class="spell-tag is-ritual" title="Pode ser conjurada como Ritual">R</span>');
  }
  if (/\bM\b/.test(sp.components || "") && /\(/.test(sp.components || "")) {
    tags.push('<span class="spell-tag is-mat" title="Componente Material específico: ' +
              String(sp.components).replace(/"/g, "&quot;") + '">M</span>');
  }
  if (sp.isCustom) {
    tags.push('<span class="spell-tag is-origin" title="Magia personalizada, criada por você">⭐ Personalizada</span>');
  }
  if (origem) {
    // A fonte completa é longa ("Subclasse (Domínio da Vida (Life Domain))") e
    // não cabe numa etiqueta: na linha vai só o tipo, o resto fica no tooltip.
    tags.push(`<span class="spell-tag is-origin" title="Concedida por ${String(origem.fonte).replace(/"/g, "&quot;")}">${origem.tipo}</span>`);
  }
  return tags.length ? `<span class="spell-tags">${tags.join("")}</span>` : "";
}

/**
 * "Truque" ou "Nº Círculo"
 */
function formatSpellLevel(level) {
  return level === 0 ? "Truque" : `${level}º Círculo`;
}

/**
 * Lista de classes de uma magia com nomes em português
 */
function formatSpellClasses(sp) {
  if (!sp.classes || sp.classes.length === 0) return "-";
  return sp.classes.map(c => {
    const cls = DND5E_DATA.classes.find(cl => cl.id === c);
    // Só a parte em português: "Bardo (Bard), Mago (Wizard)" não cabe na coluna
    return cls ? cls.name.split(" (")[0] : c;
  }).join(", ");
}

/**
 * Conteúdo do painel "i" de uma magia (mesmos campos da ficha editável)
 */
function buildSpellInfoHtml(sp) {
  return `
    <div class="spell-info-grid">
      <div><span class="spell-info-label">Escola</span><span class="spell-info-value">${sp.school}</span></div>
      <div><span class="spell-info-label">Tempo de Conjuração</span><span class="spell-info-value">${sp.time}</span></div>
      <div><span class="spell-info-label">Alcance</span><span class="spell-info-value">${sp.range}</span></div>
      <div><span class="spell-info-label">Componentes</span><span class="spell-info-value">${sp.components}</span></div>
      <div><span class="spell-info-label">Duração</span><span class="spell-info-value">${sp.duration}</span></div>
      <div><span class="spell-info-label">Classes</span><span class="spell-info-value">${formatSpellClasses(sp)}</span></div>
    </div>
    <div class="spell-info-desc">${formatarTextoDeRegras(sp.desc)}</div>
    ${sp.isCustom || sp.custom ? "" : fonteHtml(sp)}
    ${sp.bloco ? `<div class="spell-info-bloco">
      <h5 class="spell-info-bloco-titulo"><i class="fa-solid fa-paw"></i> Bloco de Estatísticas da Criatura</h5>
      ${formatarBlocoDeCriatura(sp.bloco)}
    </div>` : ""}
  `;
}

/**
 * MOTOR CENTRAL DE RECÁLCULO REATIVO DO PERSONAGEM
 * Sincroniza Wizard + Ficha Editável 3-Páginas + LocalStorage
 */
function recalculateCharacter() {
  _ofBlank = isBlankSheet();
  syncCustomSpellsIntoCatalog();

  const class1Obj = resolveClassObj(character.class1, 1) || EMPTY_CLASS;
  const class2Obj = character.class2 !== "none" ? resolveClassObj(character.class2, 2) : null;
  const speciesObj = resolveSpeciesObj(character.species) || EMPTY_SPECIES;
  const bgObj = DND5E_DATA.backgrounds.find(b => b.id === character.background) || EMPTY_BACKGROUND;

  // 1. Nível Total e Bônus de Proficiência (PB)
  const totalLevel = character.level1 + (class2Obj ? character.level2 : 0);
  const pb = Math.floor((totalLevel - 1) / 4) + 2;

  const displayTotalLevel = document.getElementById("displayTotalLevel");
  if (displayTotalLevel) displayTotalLevel.value = totalLevel;

  // Mudou nível ou classe: a grade do modo manual ganha ou perde linhas, e o
  // dado de cada linha pode ter mudado junto.
  renderHpPorNivel();
  renderClassFeaturesPanel();

  // 2. Atributos Finais
  const finalScores = {};
  const finalMods = {};
  const scoresSemItens = {};

  DND5E_DATA.abilities.forEach(ab => {
    // Base, antecedente e talentos; os itens mágicos vêm por cima
    scoresSemItens[ab.id] = abilityScoreSemItens(ab.id);
    const score = efeitoDeItensNoAtributo(ab.id, scoresSemItens[ab.id]).depois;

    finalScores[ab.id] = score;
    finalMods[ab.id] = Math.floor((score - 10) / 2);

    const bonusSub = document.getElementById(`bonus_sub_${ab.id}`);
    if (bonusSub) {
      const diff = score - (character.baseScores[ab.id] || 10);
      bonusSub.textContent = diff > 0 ? `+${diff} bônus (Total: ${score})` : `(Total: ${score})`;
    }
  });

  // 3. Capacidade de Magias
  // Guardado para o painel de jogo poder recalcular a capacidade sem refazer a
  // conta de atributos inteira.
  _ultimosMods = finalMods;
  const capInfo = getSpellCapacityInfo(finalMods);
  const cantripsCountEl = document.getElementById("cantripsCapacityCount");
  const preparedCountEl = document.getElementById("preparedCapacityCount");
  const grantedCountEl = document.getElementById("grantedSpellsCount");
  const sourceLabel = document.getElementById("spellcastingSourceLabel");

  if (cantripsCountEl && preparedCountEl) {
    cantripsCountEl.textContent = `${capInfo.currentCantripsCount} / ${capInfo.maxCantrips}`;
    cantripsCountEl.style.color = capInfo.currentCantripsCount > capInfo.maxCantrips ? "#ef4444" : "#c084fc";

    preparedCountEl.textContent = `${capInfo.currentPreparedCount} / ${capInfo.maxPrepared}`;
    preparedCountEl.style.color = capInfo.currentPreparedCount > capInfo.maxPrepared ? "#ef4444" : "#c084fc";

    const grimorioStat = document.getElementById("grimorioCapacityStat");
    if (grimorioStat) {
      grimorioStat.hidden = !usaGrimorio();
      const el = document.getElementById("grimorioCapacityCount");
      if (el) el.textContent = `${capInfo.grimorio} / ${capInfo.maxGrimorio}` +
        (capInfo.versado ? ` + ${capInfo.versado.usados} / ${capInfo.versado.total} ${capInfo.versado.escola}` : "");
    }

    if (grantedCountEl) {
      grantedCountEl.textContent = `${capInfo.grantedSpells.length} concedidas`;
    }

    if (sourceLabel) {
      sourceLabel.textContent = class1Obj.id === "none"
        ? "Classe Conjuradora: — escolha a classe no Passo 1 —"
        : `Classe Conjuradora: ${[class1Obj, class2Obj].filter(Boolean).map(c => `${c.name} (${c.spellcasting
            ? { full: "conjurador pleno", half: "meio conjurador", third: "1/3 de conjurador", pact: "Magia de Pacto" }[c.spellcasting.type] || "conjurador"
            : "não conjurador"})`).join(" / ")}`;
    }

    renderSpellCapacityBreakdown(capInfo);
  }

  // 4. Pontos de Vida (HP)
  const conMod = finalMods["con"];
  let maxHp = somarPontosDeVida(class1Obj, class2Obj, conMod);

  if (character.species === "dwarf") maxHp += totalLevel;
  // Resiliência Dracônica: +1 PV por nível na classe (3 ao chegar no nível 3)
  getActiveSubclassEffects().forEach(e => { if (e.hpPerLevel) maxHp += e.hpPerLevel * e.nivelDaClasse; });
  if (getActiveFeatIds().includes("tough")) {
    maxHp += totalLevel * 2;
  }

  ajustarPvAtuaisAoMaximo(maxHp);

  // 5. Classe de Armadura (CA) Dinâmica + Itens Customizados
  const dexMod = finalMods["dex"];
  const armorObj = DND5E_DATA.armors.find(a => a.id === character.equippedArmor) || DND5E_DATA.armors[0];
  const shieldObj = DND5E_DATA.shields.find(s => s.id === character.equippedShield) || DND5E_DATA.shields[0];
  let ac = 10 + dexMod;

  const efeitosCA = efeitosNaCA();
  if (armorObj.id === "none") {
    // Armadura Arcana: base 13 + Destreza
    if (efeitosCA.semArmadura) ac = Math.max(ac, efeitosCA.semArmadura + dexMod);
    // Defesa sem Armadura: o Bárbaro pode usar Escudo, o Monge não. Com as
    // duas classes vale a que der mais (o livro manda escolher uma só).
    const semEscudo = !shieldObj || shieldObj.id === "none" || !shieldObj.acBonus;
    if (classLevel("barbarian")) ac = Math.max(ac, 10 + dexMod + finalMods["con"]);
    if (classLevel("monk") && semEscudo) ac = Math.max(ac, 10 + dexMod + finalMods["wis"]);
    // Resiliência Dracônica e Ginga Fascinante: 10 + DES + CAR
    getActiveSubclassEffects().forEach(e => {
      if (e.ac && (e.ac.shieldOk || semEscudo)) ac = Math.max(ac, 10 + dexMod + (finalMods[e.ac.ability] || 0));
    });
  } else {
    if (armorObj.dexMod === "full") ac = armorObj.baseAC + dexMod;
    else if (armorObj.dexMod === "cap2") ac = armorObj.baseAC + Math.min(dexMod, 2);
    else ac = armorObj.baseAC;
  }

  ac += shieldObj.acBonus;

  // Bônus de CA dos itens em uso (sintonizados, quando pedem; sem cópias repetidas)
  itensAtivos().filter(i => (parseInt(i.acBonus) || 0) > 0 && caDoItemVale(i)).forEach(i => {
    ac += parseInt(i.acBonus) || 0;
  });

  // Estilos de Luta que alteram a armadura (ex.: Defesa +1 CA)
  const armorStyleMods = getArmorStyleMods(armorObj);
  ac += armorStyleMods.ac;

  // Efeitos de magia ligados no Passo 5: Escudo da Fé +2, Celeridade +2...
  // Pele-Casca garante 17 no fim de tudo — "se a CA for menor que isso".
  ac += efeitosCA.soma;
  if (efeitosCA.minimo) ac = Math.max(ac, efeitosCA.minimo);

  // 6. Iniciativa & Deslocamento
  let init = dexMod;
  if (getActiveFeatIds().includes("alert")) {
    init += pb;
  }
  // Emboscador das Sombras (Vigilante das Sombras): soma SAB à Iniciativa
  getActiveSubclassEffects().forEach(e => { if (e.initiative) init += finalMods[e.initiative] || 0; });
  // Iniciativa é teste de Destreza: Pedra da Sorte e afins somam
  init += itemBonusDeAtributo("check", "dex");

  let speed = speciesObj.speed || 9;
  if (character.species === "elf" && character.lineage === "wood_elf") speed = 10.5;
  speed += getClassSpeedBonus(armorObj, shieldObj);
  // Talentos que aumentam o Deslocamento base: Velocista (+3 m) e Dádiva da
  // Velocidade (+9 m).
  const featIds = getActiveFeatIds();
  if (featIds.includes("speedster")) speed += 3;
  if (featIds.includes("boon_speed")) speed += 9;

  // 7. Salvaguardas & Perícias
  const proficientSaves = class1Obj.savingThrows || ["str", "con"];
  const bgSkills = getBackgroundSkillIds();
  const featSkills = getFeatGrantedSkills();
  const classSkills = getClassChoiceSkills();
  const allTrainedSkills = Array.from(new Set([
    ...character.trainedSkills, ...bgSkills, ...featSkills.trained, ...featSkills.expert, ...classSkills.trained
  ]));
  const allExpertSkills = Array.from(new Set([...character.expertSkills, ...featSkills.expert, ...classSkills.expert]));
  
  // Passiva = 10 + a mesma conta da perícia (especialização e Pau pra Toda Obra inclusos)
  const passiva = (skId, ab) => 10 + finalMods[ab] + getClassSkillBonus(skId, finalMods) + itemBonusDeAtributo("check", ab) + (allExpertSkills.includes(skId) ? pb * 2
    : allTrainedSkills.includes(skId) ? pb : getJackOfAllTradesBonus(pb));
  const passivePerception = passiva("perception", "wis");
  const passiveInsight = passiva("insight", "wis");
  const passiveInvestigation = passiva("investigation", "int");

  // 8. Magias & CD de Conjuração
  let spellCastingClass = class1Obj.spellcasting ? class1Obj : class2Obj && class2Obj.spellcasting ? class2Obj : null;
  let spellAbility = spellCastingClass ? spellCastingClass.spellcasting.ability : "int";
  let spellMod = finalMods[spellAbility] || 0;
  let spellDC = 8 + pb + spellMod;
  let spellAtk = pb + spellMod;
  // Itens equipados (Varinha do Mago de Guerra, Amuleto...): só a parte numérica
  // cabe no cabeçalho; um dado (1d4) segue nas linhas de ataque.
  spellAtk += somarBonus(itemBonusesForSpells("attack").map(p => p.b), "atk").num;
  spellDC += somarBonus(itemBonusesForSpells("save").map(p => p.b), "atk").num;

  // =========================================================================
  // FICHA OFICIAL EDITÁVEL (2 PÁGINAS) — espelho da ficha editável do PDF
  // =========================================================================
  renderOfficialSheet({
    class1Obj, class2Obj, speciesObj, bgObj,
    totalLevel, pb, finalScores, finalMods, dexMod,
    maxHp, ac, init, speed,
    allTrainedSkills, allExpertSkills, passivePerception, passiveInsight, passiveInvestigation,
    spellCastingClass, spellAbility, spellMod, spellDC, spellAtk, capInfo,
    armorObj, armorStyleMods
  });

  renderStyleEffectsPanel({ ac, armorStyleMods });
  renderMagicItemSummary(scoresSemItens);
  renderMagicItemSuggestions();
  preencherSeletorDeEfeitos();   // "Suas magias" acompanha as magias escolhidas
  renderDeathSaves();
  renderLanguagesCheckboxes();   // idioma da classe (Druídico, Gíria) muda com as escolhas
  renderWizardPendencias();

  character.resumo = montarResumoDoMestre({
    class1Obj, class2Obj, speciesObj, totalLevel, maxHp, ac, init, speed, passivePerception
  });

  saveToLocalStorage();
  if (typeof renderOrigemCards === "function") renderOrigemCards();
}

/**
 * Resumo do personagem para o painel do Mestre (rpg/). Vai junto no JSON
 * exportado porque CA, PV máximo, iniciativa e percepção são calculados aqui,
 * e refazer essas contas lá seria duplicar o app inteiro. Respeita o que o
 * jogador digitou à mão na ficha: o Mestre vê o mesmo número que o jogador.
 */
function montarResumoDoMestre(ctx) {
  const { class1Obj, class2Obj, speciesObj, totalLevel, maxHp, ac, init, speed, passivePerception } = ctx;
  const ov = (key, auto) => (hasOv(key) ? sheetOv()[key] : auto);
  const num = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
  const pvMax = num(ov("hpMax", maxHp));
  const passiva = num(ov("passivePerception", passivePerception));
  return {
    versao: 1,
    atualizadoEm: new Date().toISOString(),
    nome: character.name || "",
    jogador: character.playerName || "",
    classe: ov("className", class2Obj ? `${class1Obj.name} / ${class2Obj.name}` : class1Obj.name) || "",
    subclasse: ov("subclassText", getSubclassLabel(class1Obj)) || "",
    especie: ov("speciesText", getLineageLabel(speciesObj)) || "",
    nivel: totalLevel,
    nivelTexto: ov("levelText", class2Obj ? `${character.level1}/${character.level2}` : String(character.level1)),
    pvMax,
    pvAtual: character.currentHp !== null && character.currentHp !== undefined ? character.currentHp : pvMax,
    pvTemp: character.tempHp || 0,
    ca: num(ov("ac", ac)),
    iniciativa: num(ov("initiative", init)),
    percepcaoPassiva: passiva,
    percepcao: passiva !== null ? passiva - 10 : null,
    deslocamento: ov("speed", `${speed} m`)
  };
}

/**
 * ===========================================================================
 * FICHA OFICIAL EDITÁVEL (2 PÁGINAS) — espelho da "D&D 5.5 - Ficha editável"
 * ---------------------------------------------------------------------------
 * Todo campo do PDF existe aqui e é editável. Os valores são preenchidos
 * automaticamente a partir do criador; ao digitar em um campo, o texto vira
 * um "override" do jogador e deixa de ser sobrescrito pelo recálculo.
 * O botão "Recalcular Campos" limpa os overrides.
 * ===========================================================================
 */

/** Acesso ao objeto de overrides da ficha (cria sob demanda) */
function sheetOv() {
  if (!character.sheet || typeof character.sheet !== "object") character.sheet = {};
  const sh = character.sheet;
  if (!Array.isArray(sh.weaponRows)) sh.weaponRows = [];
  if (!Array.isArray(sh.spellRows)) sh.spellRows = [];
  if (!Array.isArray(sh.attunement)) sh.attunement = ["", "", ""];
  if (!Array.isArray(sh.attunementChecks)) sh.attunementChecks = [false, false, false];
  if (!sh.slots || typeof sh.slots !== "object") sh.slots = {};
  return sh;
}

/** Um campo tem override quando o jogador digitou algo nele */
function hasOv(key) {
  const v = sheetOv()[key];
  return v !== undefined && v !== null;
}

/** Preenche um input da ficha respeitando o override do jogador */
/**
 * Campos que são texto do próprio jogador (nome, tendência, bio, inventário,
 * moedas...). Eles aparecem sempre: o modo em branco só apaga o que seria
 * *derivado* de classe, espécie ou antecedente.
 */
const OF_PLAYER_FIELDS = new Set([
  "sheetCharName", "sheetPlayerNameDisplay", "sheetXP", "sheetAlignment",
  "sheetAppearance", "sheetBackstoryDisplay", "sheetLanguages", "sheetEquipment",
  "sheetHpCurrent", "sheetHpTemp", "sheetAttune_1", "sheetAttune_2", "sheetAttune_3",
  "sheetCoinPC", "sheetCoinPP", "sheetCoinPE", "sheetCoinPO", "sheetCoinPL"
]);

function syncOfField(id, autoValue, key) {
  const el = document.getElementById(id);
  if (!el) return;
  if (document.activeElement === el) return;
  const hasManual = key && hasOv(key);
  const blank = _ofBlank && !OF_PLAYER_FIELDS.has(id);
  const val = hasManual ? sheetOv()[key] : (blank ? "" : autoValue);
  el.value = val === undefined || val === null ? "" : val;
}

/** Preenche um checkbox da ficha respeitando o override do jogador */
function syncOfCheck(id, autoValue, key) {
  const el = document.getElementById(id);
  if (!el) return;
  el.checked = key && hasOv(key) ? !!sheetOv()[key] : (_ofBlank ? false : !!autoValue);
}

/** Identificador estável de linha de tabela da ficha */
function newRowUid() {
  return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/**
 * Ponto de entrada: repinta as duas páginas da ficha oficial
 */
/* Menor letra tolerada num campo da ficha, em fração do tamanho de projeto.
   Abaixo disso o texto cabe mas não se lê, o que não é ganho nenhum. */
const FICHA_LETRA_MIN = 0.62;

/**
 * Encolhe a letra dos campos da ficha cujo valor não cabe na largura do papel.
 *
 * A ficha é uma réplica do A4 oficial: as larguras vêm da folha impressa e não
 * podem crescer. Quando o texto passa, o navegador simplesmente esconde o
 * excedente — "Escola de Abjuração (School of Abjuration)" virava "Escola de
 * Abjuraçã" na tela e no PDF, sem nenhum sinal de que havia mais.
 *
 * São duas passadas porque a relação entre tamanho da letra e largura do texto
 * não é exatamente linear: a primeira chega perto, a segunda fecha a conta.
 */
function ajustarTextoDeUmCampo(campo) {
  campo.style.fontSize = "";
  if (!campo.value) return;

  for (let passada = 0; passada < 2; passada++) {
    const cabe = campo.clientWidth;
    const precisa = campo.scrollWidth;
    if (!cabe || precisa <= cabe + 1) return;

    const atual = parseFloat(getComputedStyle(campo).fontSize);
    const base = parseFloat(campo.dataset.letraBase || atual);
    const alvo = Math.max(base * FICHA_LETRA_MIN, atual * (cabe / precisa));
    if (alvo >= atual - 0.05) return;

    campo.dataset.letraBase = base;
    campo.style.fontSize = alvo.toFixed(2) + "px";
  }
}

/* Largura da ficha na última vez que o ajuste rodou: enquanto ela não muda,
   refazer a conta dá o mesmo resultado e só custa layout. */
let _larguraDoUltimoAjuste = null;

function ajustarTextoDaFicha() {
  const pagina = document.querySelector(".sheet-page.active-page");
  if (!pagina) return;

  const largura = pagina.clientWidth;
  if (!largura) return;                       // painel escondido: nada a medir
  if (largura === _larguraDoUltimoAjuste) return;
  _larguraDoUltimoAjuste = largura;

  const campos = document.querySelectorAll(".sheet-page .of-input");

  campos.forEach(campo => { campo.style.fontSize = ""; });

  // Ler e escrever em blocos separados: intercalar as duas coisas obriga o
  // navegador a recalcular o layout a cada campo, e são mais de cem.
  for (let passada = 0; passada < 2; passada++) {
    const ajustes = [];

    campos.forEach(campo => {
      if (!campo.value) return;
      const cabe = campo.clientWidth;
      const precisa = campo.scrollWidth;
      if (!cabe || precisa <= cabe + 1) return;

      const atual = parseFloat(getComputedStyle(campo).fontSize);
      const base = parseFloat(campo.dataset.letraBase || atual);
      const alvo = Math.max(base * FICHA_LETRA_MIN, atual * (cabe / precisa));
      if (alvo < atual - 0.05) ajustes.push([campo, base, alvo]);
    });

    if (!ajustes.length) break;
    ajustes.forEach(([campo, base, alvo]) => {
      campo.dataset.letraBase = base;
      campo.style.fontSize = alvo.toFixed(2) + "px";
    });
  }

  // O que continua sem caber no menor tamanho legível leva o texto inteiro na
  // dica: cortado na tela, mas nunca perdido.
  campos.forEach(campo => {
    const cortado = campo.value && campo.scrollWidth > campo.clientWidth + 1;
    if (cortado) campo.title = campo.value;
    else if (campo.title === campo.value) campo.removeAttribute("title");
  });
}

function renderOfficialSheet(ctx) {
  renderOfSheetHeader(ctx);
  renderOfAbilities(ctx);
  renderOfProficienciesBox(ctx);
  renderOfStatStrip(ctx);
  syncSheetWeaponRows(ctx);
  renderOfWeaponsTable();
  renderOfFeatureAreas(ctx);
  renderOfCastingHeader(ctx);
  renderOfSpellSlots(ctx);
  syncSheetSpellRows();
  renderOfSpellsTable();
  renderOfSideColumn(ctx);
  _larguraDoUltimoAjuste = null;   // valores novos: refazer mesmo sem redimensionar
  ajustarTextoDaFicha();
  // O painel de PV é desenhado no cabeçalho, antes das salvaguardas e ataques:
  // o resumo de combate precisa ser refeito com a ficha já pronta.
  renderCombatSummary();
  renderFichaOnline();   // lê os campos da ficha: vem depois de tudo pintado
  renderCampanha();
}

/* ---------------------------------------------------------------- CABEÇALHO */
function renderOfSheetHeader(ctx) {
  const { class1Obj, class2Obj, speciesObj, bgObj, totalLevel, maxHp, ac } = ctx;

  syncOfField("sheetCharName", character.name || "");
  syncOfField("sheetPlayerNameDisplay", character.playerName || "");
  syncOfField("sheetOrigin", getBackgroundLabel(bgObj), "origin");
  syncOfField("sheetClassName", class2Obj ? `${class1Obj.name} / ${class2Obj.name}` : class1Obj.name, "className");
  syncOfField("sheetLevel", class2Obj ? `${character.level1}/${character.level2}` : String(character.level1), "levelText");
  syncOfField("sheetSpecies", getLineageLabel(speciesObj), "speciesText");
  syncOfField("sheetSubclass", getSubclassLabel(class1Obj), "subclassText");
  syncOfField("sheetXP", character.xp);

  syncOfField("sheetAC", ac, "ac");
  syncOfCheck("sheetShieldCheck", character.equippedShield && character.equippedShield !== "none", "shieldEquipped");

  const hpEl = document.getElementById("sheetHpCurrent");
  if (hpEl && document.activeElement !== hpEl) {
    hpEl.value = character.currentHp !== null && character.currentHp !== undefined ? character.currentHp : maxHp;
  }
  syncOfField("sheetHpTemp", character.tempHp || 0);
  // O painel de PV lê o máximo da ficha: precisa vir depois dele, senão a
  // primeira pintura depois de escolher a classe mostrava "33 / 0 PV"
  syncOfField("sheetHpMax", maxHp, "hpMax");
  renderHpTracker();

  syncOfField("sheetHitDiceSpent", 0, "hitDiceSpent");
  const hitDiceAuto = class2Obj
    ? `${character.level1}d${class1Obj.hitDie} + ${character.level2}d${class2Obj.hitDie}`
    : `${totalLevel}d${class1Obj.hitDie}`;
  syncOfField("sheetHitDiceMax", hitDiceAuto, "hitDiceMax");
}

function getLineageLabel(speciesObj) {
  if (!speciesObj) return "";
  const lin = speciesObj.lineages ? speciesObj.lineages.find(l => l.id === character.lineage) : null;
  return lin ? `${speciesObj.name} (${lin.name})` : speciesObj.name;
}

function getSubclassLabel() {
  return [1, 2].map(slot => {
    const sub = subclasseEscolhida(slot);
    return sub ? sub.name : "";
  }).filter(Boolean).join(" / ");
}

/**
 * Efeitos numéricos das subclasses já alcançados (`effects` no data.js):
 * CA alternativa, PV por nível, deslocamento, salvaguardas, proficiências e
 * bônus em perícia. Cada item vem com o nível da classe daquele slot.
 */
function getActiveSubclassEffects() {
  const lista = [];
  [1, 2].forEach(slot => {
    const sub = subclasseEscolhida(slot);
    if (!sub || !Array.isArray(sub.effects)) return;
    const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
    sub.effects.filter(e => nivel >= e.level).forEach(e => lista.push({ ...e, nivelDaClasse: nivel, sub }));
  });
  return lista;
}

/** Características de subclasse até o nível atual de um slot */
function subclassFeaturesUpTo(slot) {
  const sub = subclasseEscolhida(slot);
  if (!sub || !Array.isArray(sub.features)) return [];
  const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
  return sub.features.filter(f => f.level <= nivel).map(f => ({ ...f, sub }));
}

/** Subclasse valendo num slot (1 = primária, 2 = multiclasse), já no nível 3 */
function subclasseEscolhida(slot) {
  const classId = slot === 2 ? character.class2 : character.class1;
  const nivel = (slot === 2 ? character.level2 : character.level1) || 0;
  if (!classId || classId === "none" || nivel < 3) return null;
  const classObj = DND5E_DATA.classes.find(c => c.id === classId);
  if (!classObj || !classObj.subclasses) return null;
  return classObj.subclasses.find(s => s.id === (slot === 2 ? character.subclass2 : character.subclass1)) || null;
}

/* ------------------------------------------------- ATRIBUTOS, SALVAS E PERÍCIAS */

/** Salvaguardas proficientes (override do jogador tem prioridade) */
function getSaveProfs(class1Obj) {
  const ov = sheetOv();
  if (Array.isArray(ov.saveProfs)) return ov.saveProfs;
  const base = class1Obj && class1Obj.savingThrows ? class1Obj.savingThrows : ["str", "con"];
  // Sobrevivente Disciplinado (Monge 14): todas. Mente Escorregadia (Ladino 15): SAB e CAR.
  if (classLevel("monk") >= 14) return ["str", "dex", "con", "int", "wis", "cha"];
  const extras = getActiveSubclassEffects().flatMap(e => e.saves || []);
  if (classLevel("rogue") >= 15) extras.push("wis", "cha");
  return extras.length ? [...new Set([...base, ...extras])] : base;
}

/** Aura de Proteção (Paladino 6): Carisma nas salvaguardas, no mínimo +1 */
function getAuraOfProtectionBonus(finalMods) {
  if (classLevel("paladin") < 6) return 0;
  return Math.max(1, (finalMods && finalMods.cha) || 0);
}

/** Pau pra Toda Obra (Bardo 2): metade do BP, para baixo, em perícia sem proficiência */
function getJackOfAllTradesBonus(pb) {
  return classLevel("bard") >= 2 ? Math.floor(pb / 2) : 0;
}

function renderOfAbilities(ctx) {
  const { finalScores, finalMods, pb, class1Obj, allTrainedSkills } = ctx;
  const allExpertSkills = ctx.allExpertSkills || character.expertSkills;
  const colA = document.getElementById("sheetAbilitiesColA");
  const colB = document.getElementById("sheetAbilitiesColB");
  if (!colA || !colB) return;

  const saveProfs = getSaveProfs(class1Obj);
  const layout = [["str", "dex", "con"], ["int", "wis", "cha"]];

  [colA, colB].forEach((col, ci) => {
    col.querySelectorAll(".of-ability").forEach(el => el.remove());
    layout[ci].forEach(abId => {
      const ab = DND5E_DATA.abilities.find(a => a.id === abId);
      const mod = finalMods[abId];
      const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
      const isSaveProf = saveProfs.includes(abId);
      const saveAuto = mod + (isSaveProf ? pb : 0) + getAuraOfProtectionBonus(finalMods) + itemBonusDeAtributo("save", abId) + efeitosNaSalvaguarda().num;
      // Valor digitado à mão no resumo de combate vale sobre a conta
      const saveManual = (sheetOv().saveOv || {})[abId];
      const saveBonus = saveManual !== undefined && saveManual !== null && saveManual !== ""
        ? (parseInt(saveManual, 10) || 0) : saveAuto;
      const skills = DND5E_DATA.skills.filter(sk => sk.ability === abId);

      const show = v => _ofBlank ? "" : v;   // ficha em branco: caixas vazias

      const block = document.createElement("div");
      block.className = "of-ability";
      block.innerHTML = `
        <div class="of-ability-name">${ab.name}</div>
        <div class="of-ability-scores">
          <div class="of-field of-ability-mod">
            <input type="text" class="of-input of-input-center" data-ability-mod="${abId}" value="${show(modStr)}">
            <span class="of-label">Modificador</span>
          </div>
          <div class="of-field">
            <input type="number" class="of-input of-input-center" data-ability-score="${abId}" value="${show(finalScores[abId])}">
            <span class="of-label">Valor</span>
          </div>
        </div>
        <div class="of-prof-line-item is-save">
          <button type="button" class="of-prof-mark ${isSaveProf && !_ofBlank ? 'is-prof' : ''}" data-save-mark="${abId}" title="Proficiência em salvaguarda"></button>
          <span class="of-prof-name" data-roll="Salvaguarda de ${ab.name}" data-mod="${saveBonus}">Salvaguarda</span>
          <span class="of-prof-bonus" data-roll="Salvaguarda de ${ab.name}" data-mod="${saveBonus}">${show(`${saveBonus >= 0 ? '+' : ''}${saveBonus}`)}</span>
        </div>
        ${skills.map(sk => {
          const isExpert = allExpertSkills.includes(sk.id);
          const isProf = allTrainedSkills.includes(sk.id);
          const bonus = mod + getClassSkillBonus(sk.id, finalMods) + itemBonusDeAtributo("check", abId) + (isExpert ? pb * 2 : isProf ? pb : getJackOfAllTradesBonus(pb));
          return `
            <div class="of-prof-line-item">
              <button type="button" class="of-prof-mark ${_ofBlank ? '' : isExpert ? 'is-expert' : isProf ? 'is-prof' : ''}" data-skill-mark="${sk.id}" title="Clique: nenhum → proficiente → especialista"></button>
              <span class="of-prof-name" data-roll="${sk.name}" data-mod="${bonus}">${sk.name}</span>
              <span class="of-prof-bonus" data-roll="${sk.name}" data-mod="${bonus}">${show(`${bonus >= 0 ? '+' : ''}${bonus}`)}</span>
            </div>
          `;
        }).join('')}
      `;
      col.appendChild(block);
    });
  });

  const insp = document.getElementById("sheetInspiration");
  if (insp) insp.classList.toggle("is-on", !!character.heroicInspiration);

  syncOfField("sheetPB", `+${pb}`, "pb");
}

/* --------------------------------------- EQUIPAMENTO, TREINO & PROFICIÊNCIAS */
/** Treinamento com armadura e arma que os talentos concedem. */
const FEAT_PROFICIENCIES = {
  lightly_armored: { armor: ["Leves", "Escudos"] },
  moderately_armored: { armor: ["Armadura Média"] },
  heavily_armored: { armor: ["Armadura Pesada"] },
  martial_weapon_training: { weapons: ["Armas Marciais"] }
};

function renderOfProficienciesBox(ctx) {
  const { class1Obj, class2Obj, bgObj, speciesObj } = ctx;
  const armorProfs = [
    ...(class1Obj.armorProficiencies || []),
    ...(class2Obj ? class2Obj.armorProficiencies || [] : []),
    ...getChosenClassOptions().flatMap(({ op }) => op.armor || []),
    ...getActiveSubclassEffects().flatMap(e => e.armor || []),
    ...getActiveFeatIds().flatMap(fid => (FEAT_PROFICIENCIES[fid] || {}).armor || []),
    ...(speciesObj && speciesObj.isCustom ? speciesObj.armorProficiencies || [] : [])
  ].join(" ").toLowerCase();

  syncOfCheck("sheetArmorLight", armorProfs.includes("leve"), "armorLight");
  syncOfCheck("sheetArmorMedium", armorProfs.includes("média") || armorProfs.includes("media"), "armorMedium");
  syncOfCheck("sheetArmorHeavy", armorProfs.includes("pesada"), "armorHeavy");
  syncOfCheck("sheetArmorShields", armorProfs.includes("escudo"), "armorShields");

  const weaponAuto = [...new Set([
    ...(class1Obj.weaponProficiencies || []),
    ...(class2Obj ? class2Obj.weaponProficiencies || [] : []),
    ...getChosenClassOptions().flatMap(({ op }) => op.weapons || []),
    ...getActiveSubclassEffects().flatMap(e => e.weapons || []),
    ...getActiveFeatIds().flatMap(fid => (FEAT_PROFICIENCIES[fid] || {}).weapons || []),
    ...(speciesObj && speciesObj.isCustom ? speciesObj.weaponProficiencies || [] : [])
  ])].join(", ");
  syncOfField("sheetWeaponProfs", weaponAuto, "weaponProfs");

  const toolAuto = [...new Set([
    ...(class1Obj.toolProficiencies || []),
    ...getActiveSubclassEffects().flatMap(e => e.tools || []),
    ...(speciesObj && speciesObj.isCustom ? speciesObj.toolProficiencies || [] : []),
    ...(bgObj.isCustom ? [getCustomBgToolName()] : bgObj.tools || [])
  ])].filter(Boolean).join(", ");
  syncOfField("sheetToolProfs", toolAuto, "toolProfs");
}

/* --------------------------------------------------------- FAIXA DE STATUS */
function renderOfStatStrip(ctx) {
  const { init, speed, speciesObj, passivePerception } = ctx;
  syncOfField("sheetInitiative", init >= 0 ? `+${init}` : `${init}`, "initiative");
  syncOfField("sheetSpeed", `${speed} m`, "speed");
  syncOfField("sheetSize", speciesObj && speciesObj.size ? speciesObj.size : "Médio", "size");
  syncOfField("sheetPassivePerception", passivePerception, "passivePerception");
}

/* ------------------------------------------- BÔNUS MÁGICOS DOS ITENS */

/*
 * Varinha do Mago de Guerra +1, Espada +2, Amuleto que soma na CD: o item diz
 * ONDE o bônus vale e quanto soma no acerto e no dano. Antes o "+1" ficava só
 * escrito na descrição e a ficha não mudava. Cada alvo sabe a quais linhas da
 * tabela de ataques (ou ao cabeçalho de conjuração) ele se aplica.
 */
const ITEM_BONUS_TARGETS = [
  { id: "spell_attack",   label: "Magias de ataque (ataque mágico e dano)", curto: "Magias de ataque" },
  { id: "spell_save",     label: "Magias de área / salvaguarda (CD e dano)", curto: "Magias de área (CD)" },
  { id: "spell_all",      label: "Todas as magias (ataque, CD e dano)",      curto: "Todas as magias" },
  { id: "this_weapon",    label: "Este item (quando for arma)",              curto: "Este item" },
  { id: "weapon",         label: "Arma específica",                          curto: "Arma" },
  { id: "weapons_all",    label: "Todas as armas",                           curto: "Todas as armas" },
  { id: "weapons_melee",  label: "Armas corpo a corpo",                      curto: "Armas corpo a corpo" },
  { id: "weapons_ranged", label: "Armas à distância",                        curto: "Armas à distância" },
  { id: "unarmed",        label: "Ataques desarmados",                       curto: "Desarmado" },
  { id: "ability",        label: "Atributo (soma no valor: +2 Destreza)",    curto: "Atributo" },
  { id: "ability_set",    label: "Atributo fixo (Força 19, Constituição 19)", curto: "Atributo fixo" },
  { id: "save",           label: "Salvaguarda (uma ou todas)",               curto: "Salvaguardas" },
  { id: "check",          label: "Testes de atributo (perícias e Iniciativa)", curto: "Testes" }
];

/** Alvos que mexem num atributo, e não em ataque: escolhem o atributo e não têm dano */
const ITEM_BONUS_DE_ATRIBUTO = ["ability", "ability_set", "save", "check"];

/** O item pede Sintonização? */
function itemRequerSintonia(item) {
  return item.attunement === true || item.attunement === "true";
}

/** Sintonizado. Item salvo antes da caixa de Sintonização conta como sintonizado se estava equipado. */
function itemSintonizado(item) {
  if (!itemRequerSintonia(item)) return false;
  return item.attuned === undefined ? !!item.equipped : !!item.attuned;
}

/** Quantos itens dá para ter sintonizados ao mesmo tempo (regra de 2024) */
const LIMITE_DE_SINTONIA = 3;

function itensSintonizados() {
  return (character.customItems || []).filter(itemSintonizado);
}

/** O item mexe na ficha agora? Em uso e, se pedir, sintonizado */
function itemVale(item) {
  return !!item.equipped && (!itemRequerSintonia(item) || itemSintonizado(item));
}

/** Nome sem caixa e espaços, para achar cópias do mesmo item */
function nomeBaseDoItem(item) {
  return String(item.name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Itens que valem na ficha. Duas cópias do mesmo item (dois Anéis de
 * Proteção) não somam: efeitos de mesmo nome não se combinam, vale um só.
 */
function itensAtivos() {
  const vistos = new Set();
  return (character.customItems || []).filter(itemVale).filter(item => {
    const k = nomeBaseDoItem(item);
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

/** A CA do item vale? Braçadeiras de Defesa só sem armadura e sem escudo. */
function caDoItemVale(item) {
  if (item.cond !== "sem_armadura_escudo") return true;
  const semArmadura = !character.equippedArmor || character.equippedArmor === "none";
  const semEscudo = !character.equippedShield || character.equippedShield === "none";
  const outroItem = itensAtivos().some(i => i !== item && (i.type === "armor" || i.type === "shield"));
  return semArmadura && semEscudo && !outroItem;
}

/** Soma dos bônus numéricos de um alvo de atributo ("save" ou "check") para um atributo */
function itemBonusDeAtributo(alvo, abId) {
  const pares = activeItemBonuses().filter(({ b }) => b.target === alvo && (b.ref === abId || b.ref === "all"));
  return somarBonus(pares.map(p => p.b), "atk").num;
}

/**
 * Valor do atributo com os itens. "+2 até 20" sobe sem passar do máximo;
 * "Força 19" é o valor do atributo enquanto o item estiver em uso, mas só se
 * for maior — e dois valores fixos não somam: vale o maior.
 */
function efeitoDeItensNoAtributo(abId, scoreSemItens) {
  const pares = activeItemBonuses().filter(({ b }) => b.ref === abId && (b.target === "ability" || b.target === "ability_set"));
  let score = scoreSemItens;
  const somas = [];
  pares.filter(p => p.b.target === "ability").forEach(({ item, b }) => {
    const n = parseInt(b.atk, 10) || 0;
    const max = parseInt(b.max, 10) || 30;
    const novo = Math.max(score, Math.min(score + n, max));
    somas.push({ item, n, efetivo: novo - score, max });
    score = novo;
  });
  const fixos = pares.filter(p => p.b.target === "ability_set")
    .map(({ item, b }) => ({ item, v: parseInt(b.atk, 10) || 0 }))
    .sort((a, b) => b.v - a.v);
  const fixo = fixos[0] || null;
  if (fixo && fixo.v > score) score = fixo.v;
  return { antes: scoreSemItens, depois: score, somas, fixo, fixoVale: !!fixo && fixo.v === score && fixo.v > scoreSemItens, fixosIgnorados: fixos.slice(1) };
}

/**
 * Bônus que o texto do item já anuncia ("+1 no Spell Attack", "+1 na CD de
 * magia", "Espada Longa +2"). Assim um item criado antes das opções — ou
 * descrito só em texto — já mexe na ficha sem o jogador refazê-lo.
 */
function bonusesFromItemText(item) {
  const desc = String(item.desc || "");
  const out = [];
  const num = (s) => comSinal(parseInt(s, 10));

  const mAtk = desc.match(/([+-]\d+)[^.\n+]{0,40}?(?:spell attacks?|ataques? (?:m[aá]gicos?|de magias?|com magias?)|jogadas? de ataque (?:m[aá]gico|de magias?|com magias?))/i);
  if (mAtk) out.push({ target: "spell_attack", atk: num(mAtk[1]), dmg: "" });

  const mCd = desc.match(/([+-]\d+)[^.\n+]{0,40}?\b(?:CD|DC)\b/);
  if (mCd) out.push({ target: "spell_save", atk: num(mCd[1]), dmg: "" });

  // Arma com "+N" no nome: soma no acerto; no dano só se o jogador ainda não
  // escreveu o modificador no campo de dano ("1d8+1"), para não contar duas vezes.
  const ehArma = item.type === "weapon" || item.damage;
  const mNome = String(item.name || "").match(/\+(\d+)\s*$/);
  if (ehArma && mNome) {
    const jaNoDano = /\d*d\d+\s*[+-]\s*\d+/i.test(item.damage || "");
    out.push({ target: "this_weapon", atk: num(mNome[1]), dmg: jaNoDano ? "" : num(mNome[1]) });
  }
  return out.map(b => ({ ...b, fromText: true }));
}

/** Bônus do item: os escolhidos no formulário e, nos alvos que eles não cobrem, os lidos do texto */
function itemBonusesOf(item) {
  const escolhidos = (Array.isArray(item.bonuses) ? item.bonuses : []).filter(b => b && b.target && (b.atk || b.dmg)
    && (!ITEM_BONUS_DE_ATRIBUTO.includes(b.target) || b.ref));
  const doTexto = bonusesFromItemText(item).filter(t => !escolhidos.some(b => b.target === t.target));
  return [...escolhidos, ...doTexto];
}

/** Bônus de todos os itens que valem na ficha, cada um com o item de onde veio */
function activeItemBonuses() {
  const out = [];
  itensAtivos().forEach(item => {
    itemBonusesOf(item).forEach(b => out.push({ item, b }));
  });
  return out;
}

/** O bônus vale para esta linha da tabela de ataques? */
function itemBonusAppliesToRow(b, item, row) {
  const src = String(row.srcId || "");
  if (b.target === "weapon") return b.ref === src;
  if (b.target === "this_weapon") return src === "item:" + item.id;
  if (src.startsWith("atk:")) return false;   // ataque digitado à mão: só quando escolhido de propósito

  const wId = src.startsWith("weapon:") ? src.slice(7) : null;
  const itemDaLinha = src.startsWith("item:") ? (character.customItems || []).find(i => "item:" + i.id === src) : null;
  const w = wId ? DND5E_DATA.weapons.find(x => x.id === wId) : armaBaseDoItem(itemDaLinha);
  const desarmado = wId === "unarmed";
  const arma = src.startsWith("weapon:") || src.startsWith("item:") || src.startsWith("feature:psychic_blade");
  if (!arma) return false;

  if (b.target === "unarmed") return desarmado;
  if (b.target === "weapons_all") return !desarmado && wId !== "improvised";
  // Item sem arma base conhecida e Lâmina Psíquica contam como corpo a corpo
  const distancia = w ? isRangedWeapon(w) : false;
  if (b.target === "weapons_melee") return !desarmado && wId !== "improvised" && !distancia;
  if (b.target === "weapons_ranged") return distancia;
  return false;
}

/** Soma uma lista de bônus: números vão para a conta, dados ficam como texto */
function somarBonus(lista, campo) {
  let num = 0;
  const textos = [];
  lista.forEach(b => {
    const v = String(b[campo] || "").trim();
    if (!v) return;
    const n = ajusteNumerico(v);
    if (n === null) textos.push(v); else num += n;
  });
  return { num, textos };
}

/** Aplica o acerto e o dano dos bônus nas linhas, anotando de qual item vieram */
function aplicarBonusNaLinha(r, pares) {
  if (!pares.length) return;
  const bs = pares.map(p => p.b);
  const atk = somarBonus(bs, "atk");
  const dmg = somarBonus(bs, "dmg");
  if (atk.num || atk.textos.length) r.atk = aplicarAjusteNoAcerto(r.atk, atk.num, atk.textos);
  if (dmg.num || dmg.textos.length) r.damage = aplicarAjusteNoDano(r.damage, dmg.num, dmg.textos);
  const nomes = [...new Set(pares.map(p => p.item.name))];
  r.notes = [r.notes, `Item: ${nomes.join(", ")}`].filter(Boolean).join(" • ");
}

/**
 * A arma comum por trás de um item-arma: "Cajado +1" é um Cajado, o Cajado do
 * Mago é um Cajado. Vale o campo "Arma base" do formulário; item antigo, sem
 * ele, é reconhecido pelo nome. Sem isso o Bordão Místico não enxergava um
 * Cajado mágico, e a conta do item ignorava Acuidade, estilo e maestria.
 */
const NOMES_DE_ARMA_EXTRA = [
  [/\bbord[aã]o\b|\bquarterstaff\b|\bstaff\b/i, "quarterstaff"],
  [/\bclub\b/i, "clava"]
];

function armaBaseDoItem(item) {
  if (!item) return null;
  const armas = DND5E_DATA.weapons.filter(w => w.id !== "none" && w.id !== "unarmed" && w.id !== "improvised");
  if (item.baseWeapon) return armas.find(w => w.id === item.baseWeapon) || null;
  if (/^staff-of-/.test(item.catalogId || "") && item.type === "weapon") return armas.find(w => w.id === "quarterstaff") || null;
  const tirar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const nome = tirar(item.name);
  // O nome mais comprido primeiro: "Besta Pesada" antes de "Besta"
  const achada = armas.slice().sort((a, b) => b.name.length - a.name.length).find(w => {
    const n = tirar(w.name.split(" (")[0]);
    return n && new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(nome);
  });
  if (achada) return achada;
  const extra = NOMES_DE_ARMA_EXTRA.find(([re]) => re.test(item.name || ""));
  return extra ? armas.find(w => w.id === extra[1]) || null : null;
}

/**
 * Armas que o personagem empunha: as comuns da lista e os itens-arma em uso,
 * cada uma com o srcId da sua linha (para os bônus de item seguirem junto).
 */
function armasEmpunhadas() {
  const out = [];
  (character.weapons || []).forEach(wId => {
    const w = DND5E_DATA.weapons.find(x => x.id === wId);
    if (w && !["none", "unarmed", "improvised"].includes(w.id)) out.push({ srcId: "weapon:" + w.id, nome: w.name.split(" (")[0], base: w, item: null });
  });
  (character.customItems || []).filter(i => i.equipped && (i.type === "weapon" || i.damage)).forEach(item => {
    out.push({ srcId: "item:" + item.id, nome: item.name, base: armaBaseDoItem(item), item });
  });
  return out;
}

/** Bônus dos itens que valem para a linha de uma arma (o +1 do Cajado +1, um Anel que soma em armas) */
function bonusDeItensDaArma(srcId) {
  const linha = { srcId };
  return activeItemBonuses().filter(({ item, b }) => !b.target.startsWith("spell_") && !ITEM_BONUS_DE_ATRIBUTO.includes(b.target)
    && itemBonusAppliesToRow(b, item, linha));
}

/** Bônus de itens nas linhas de arma, item e ataque personalizado */
function aplicarBonusDeItensNasArmas(linhas) {
  const ativos = activeItemBonuses().filter(({ b }) => !b.target.startsWith("spell_") && !ITEM_BONUS_DE_ATRIBUTO.includes(b.target));
  if (!ativos.length) return;
  linhas.forEach(r => aplicarBonusNaLinha(r, ativos.filter(({ item, b }) => itemBonusAppliesToRow(b, item, r))));
}

/** Bônus de itens para um tipo de magia: "attack" (jogada de ataque) ou "save" (área / CD) */
function itemBonusesForSpells(tipo) {
  const alvos = tipo === "attack" ? ["spell_attack", "spell_all"] : ["spell_save", "spell_all"];
  return activeItemBonuses().filter(({ b }) => alvos.includes(b.target));
}

/** Texto curto do bônus para o card do item: "+1 acerto • +1d6 dano (Magias de ataque)" */
function describeItemBonus(b) {
  if (ITEM_BONUS_DE_ATRIBUTO.includes(b.target)) {
    const ab = DND5E_DATA.abilities.find(a => a.id === b.ref);
    const nome = ab ? ab.name : "todos";
    if (b.target === "ability_set") return `${nome} ${b.atk}`;
    if (b.target === "ability") return `${b.atk} ${nome}${b.max && parseInt(b.max, 10) < 30 ? ` (máx. ${b.max})` : ""}`;
    const tipo = b.target === "save" ? "salvaguarda" : "teste";
    return b.ref === "all" ? `${b.atk} em ${tipo}s (todas)`.replace("testes (todas)", "testes (todos)")
                           : `${b.atk} em ${tipo} de ${nome}`;
  }
  const alvo = ITEM_BONUS_TARGETS.find(t => t.id === b.target);
  let onde = alvo ? alvo.curto : b.target;
  if (b.target === "weapon" && b.ref) {
    const op = itemBonusWeaponOptions().find(o => o.value === b.ref);
    onde = op ? op.label : "Arma";
  }
  const ehCd = b.target === "spell_save";
  const partes = [];
  if (b.atk) partes.push(`${b.atk} ${ehCd ? "CD" : "acerto"}`);
  if (b.dmg) partes.push(`${b.dmg} dano`);
  return `${partes.join(" e ")} (${onde})`;
}

/** Armas que dá para escolher em "Arma específica": as equipadas, os itens-arma e os ataques personalizados */
function itemBonusWeaponOptions(itemAtual) {
  const ops = [];
  (character.weapons || []).forEach(wId => {
    const w = DND5E_DATA.weapons.find(x => x.id === wId);
    if (w && w.id !== "none") ops.push({ value: "weapon:" + w.id, label: w.name.split(" (")[0] });
  });
  if (!ops.some(o => o.value === "weapon:unarmed")) ops.push({ value: "weapon:unarmed", label: "Ataque Desarmado" });
  (character.customItems || []).filter(i => i !== itemAtual && (i.type === "weapon" || i.damage))
    .forEach(i => ops.push({ value: "item:" + i.id, label: i.name }));
  (character.customAttacks || []).forEach(a => ops.push({ value: "atk:" + a.id, label: a.name }));
  return ops;
}

/* ------------------------------------------ FORMULÁRIO DE ITEM CUSTOMIZADO */

/** Item sendo editado no modal (null = criando um novo) */
let _editingItemId = null;
/** Linhas de bônus do formulário, antes de salvar */
let _itemBonusDraft = [];
/** Origem no catálogo (link do AideDD, raridade) do item novo que está no formulário */
let _itemCatalogMeta = {};

/**
 * Abre o modal de item vazio (novo), preenchido com um item existente
 * (editar) ou com um item do catálogo (`doCatalogo`: cria um novo já pronto).
 */
function openCustomItemModal(item, doCatalogo) {
  const form = document.getElementById("customItemForm");
  form.reset();
  _editingItemId = item && !doCatalogo ? item.id : null;
  _itemBonusDraft = item && Array.isArray(item.bonuses) ? item.bonuses.map(b => ({ ...b })) : [];
  _itemCatalogMeta = doCatalogo && item ? { catalogId: item.catalogId, slug: item.slug, rar: item.rar, cond: item.cond } : {};
  preencherCatalogoDoModal();

  if (item) {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v == null ? "" : v; };
    set("customItemName", item.name);
    set("customItemType", item.type || "other");
    set("customItemDamage", item.damage);
    const selTipo = document.getElementById("customItemDamageType");
    if (selTipo && item.damageType && ![...selTipo.options].some(o => o.value === item.damageType)) selTipo.add(new Option(item.damageType, item.damageType));
    set("customItemDamageType", item.damageType || "Cortante");
    set("customItemMastery", item.mastery);
    set("customItemAcBonus", item.acBonus || 0);
    set("customItemAttunement", String(item.attunement === true || item.attunement === "true"));
    set("customItemWeight", item.weight);
    set("customItemCost", item.cost);
    set("customItemDesc", item.desc);
    set("customItemSlot", item.slot || "");
    const base = armaBaseDoItem(item);
    set("customItemBaseWeapon", base ? base.id : "");
    set("customItemCharges", item.charges || "");
    set("customItemChargeRecovery", item.chargeRecovery || "amanhecer");
    set("customItemChargeRegain", item.chargeRegain || "");
    document.getElementById("customItemEquipNow").checked = !!item.equipped;
  }
  document.getElementById("customItemType").dispatchEvent(new Event("change"));

  const modal = document.getElementById("customItemModal");
  modal.querySelector(".modal-title").innerHTML = _editingItemId
    ? '<i class="fa-solid fa-shield-cat"></i> Editar Item / Arma Personalizada'
    : '<i class="fa-solid fa-shield-cat"></i> Adicionar Item / Arma Personalizada';
  renderItemBonusEditor();
  modal.classList.add("active");
}

/** Desenha as linhas de bônus do formulário */
function renderItemBonusEditor() {
  const lista = document.getElementById("customItemBonusList");
  if (!lista) return;
  const itemAtual = _editingItemId ? character.customItems.find(i => i.id === _editingItemId) : null;
  const armas = itemBonusWeaponOptions(itemAtual);

  const opcoes = (lista, atual) => lista.map(o => `<option value="${escAttr(o.value)}" ${o.value === atual ? "selected" : ""}>${escAttr(o.label)}</option>`).join("");
  const atributos = DND5E_DATA.abilities.map(a => ({ value: a.id, label: a.name }));

  lista.innerHTML = _itemBonusDraft.map((b, i) => {
    const deAtributo = ITEM_BONUS_DE_ATRIBUTO.includes(b.target);
    const refOps = b.target === "weapon" ? armas
      : b.target === "save" || b.target === "check" ? [{ value: "all", label: b.target === "save" ? "Todas as salvaguardas" : "Todos os testes" }, ...atributos]
      : atributos;
    const dica = {
      spell_save: ["CD +1", "Soma na CD de magia"],
      ability: ["+2", "Soma no valor do atributo (máximo 30)"],
      ability_set: ["19", "O atributo passa a valer este número, se for maior"],
      save: ["+1", "Soma na salvaguarda"],
      check: ["+1", "Soma no teste de atributo e nas perícias dele"]
    }[b.target] || ["Acerto +1", "Soma no acerto"];
    return `
    <div class="item-bonus-row${deAtributo ? " is-atributo" : ""}" data-i="${i}">
      <select class="form-control" data-f="target" title="Onde o bônus vale">
        ${ITEM_BONUS_TARGETS.map(t => `<option value="${t.id}" ${t.id === b.target ? "selected" : ""}>${t.label}</option>`).join("")}
      </select>
      <select class="form-control" data-f="ref" title="${b.target === "weapon" ? "Qual arma" : "Qual atributo"}" ${b.target === "weapon" || deAtributo ? "" : "hidden"}>
        ${refOps.length ? opcoes(refOps, b.ref) : '<option value="">Nenhuma arma equipada</option>'}
      </select>
      <input type="text" class="form-control" data-f="atk" value="${escAttr(b.atk || "")}" placeholder="${dica[0]}" title="${dica[1]}">
      <input type="text" class="form-control" data-f="dmg" value="${escAttr(b.dmg || "")}" placeholder="Dano +1 / 1d6" title="Soma no dano" ${deAtributo ? "hidden" : ""}>
      <button type="button" class="btn btn-secondary btn-sm" data-act="del" title="Remover bônus"><i class="fa-solid fa-trash"></i></button>
    </div>`;
  }).join("");
  atualizarBonusDetectado();
}

/** Mostra, sob a descrição, o que foi lido do texto e ainda não está nas linhas */
function atualizarBonusDetectado() {
  const el = document.getElementById("customItemBonusDetect");
  if (!el) return;
  const rascunho = {
    name: document.getElementById("customItemName").value,
    type: document.getElementById("customItemType").value,
    damage: document.getElementById("customItemDamage").value,
    desc: document.getElementById("customItemDesc").value
  };
  const lidos = bonusesFromItemText(rascunho).filter(t => !_itemBonusDraft.some(b => b.target === t.target && (b.atk || b.dmg)));
  el.textContent = lidos.length
    ? "✨ Lido do texto (já vale na ficha): " + lidos.map(describeItemBonus).join(" • ")
    : "";
}

/** Liga os eventos do editor de bônus (uma vez, na carga) */
function setupItemBonusEditor() {
  const lista = document.getElementById("customItemBonusList");
  const btnAdd = document.getElementById("btnAddItemBonus");
  if (!lista || !btnAdd) return;

  btnAdd.addEventListener("click", () => {
    const tipo = document.getElementById("customItemType").value;
    _itemBonusDraft.push({ target: tipo === "weapon" ? "this_weapon" : "spell_attack", ref: "", atk: "", dmg: "" });
    renderItemBonusEditor();
    const ultimo = lista.querySelector(".item-bonus-row:last-child [data-f='atk']");
    if (ultimo) ultimo.focus();
  });

  const atualizar = (e) => {
    const campo = e.target.closest("[data-f]");
    const linha = e.target.closest(".item-bonus-row");
    if (!campo || !linha) return;
    const b = _itemBonusDraft[parseInt(linha.getAttribute("data-i"), 10)];
    if (!b) return;
    const f = campo.getAttribute("data-f");
    b[f] = campo.value;
    if (f === "target") {
      const ehAtributo = (id) => DND5E_DATA.abilities.some(a => a.id === id);
      if (b.target === "weapon") {
        const itemAtual = _editingItemId ? character.customItems.find(i => i.id === _editingItemId) : null;
        const armas = itemBonusWeaponOptions(itemAtual);
        if (!armas.some(o => o.value === b.ref)) b.ref = armas[0] ? armas[0].value : "";
      } else if (b.target === "save" || b.target === "check") {
        if (b.ref !== "all" && !ehAtributo(b.ref)) b.ref = "all";
      } else if (ITEM_BONUS_DE_ATRIBUTO.includes(b.target)) {
        if (!ehAtributo(b.ref)) b.ref = "str";
      }
      if (ITEM_BONUS_DE_ATRIBUTO.includes(b.target)) b.dmg = "";
      renderItemBonusEditor();
    } else {
      atualizarBonusDetectado();
    }
  };
  lista.addEventListener("input", atualizar);
  lista.addEventListener("change", atualizar);

  lista.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act='del']");
    if (!btn) return;
    _itemBonusDraft.splice(parseInt(btn.closest(".item-bonus-row").getAttribute("data-i"), 10), 1);
    renderItemBonusEditor();
  });

  ["customItemName", "customItemDesc", "customItemDamage"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", atualizarBonusDetectado);
  });
}

/* ------------------------------------- CATÁLOGO DE ITENS MÁGICOS (SRD 5.2) */

/*
 * Os itens do livro já prontos: nome, raridade, Sintonização e o bônus que
 * mexe na ficha (Anel de Proteção soma CA e salvaguardas, Manoplas fixam a
 * Força em 19). O "i" abre o texto inteiro no AideDD. Vem de itens-magicos.js.
 */
const RARIDADE_PT = {
  Common: "Comum", Uncommon: "Incomum", Rare: "Raro", "Very Rare": "Muito Raro",
  Legendary: "Lendário", Artifact: "Artefato", Varies: "Varia"
};

/** Onde o item é vestido. `unico`: o livro só deixa vestir um de cada (Pedra Ioun: até três). */
const ITEM_SLOTS = [
  { id: "anel",     nome: "Anel" },
  { id: "pescoco",  nome: "Pescoço (amuleto, colar)" },
  { id: "cabeca",   nome: "Cabeça (elmo, tiara)",     unico: 1 },
  { id: "olhos",    nome: "Olhos (óculos, lentes)",   unico: 1 },
  { id: "manto",    nome: "Costas (manto, capa)",     unico: 1 },
  { id: "corpo",    nome: "Corpo (túnica)",           unico: 1 },
  { id: "armadura", nome: "Armadura",                 unico: 1 },
  { id: "escudo",   nome: "Escudo",                   unico: 1 },
  { id: "bracos",   nome: "Braços (braçadeiras)",     unico: 1 },
  { id: "maos",     nome: "Mãos (luvas, manoplas)",   unico: 1 },
  { id: "cintura",  nome: "Cintura (cinto)",          unico: 1 },
  { id: "pes",      nome: "Pés (botas)",              unico: 1 },
  { id: "ioun",     nome: "Pedra Ioun (orbitando)",   unico: 3 }
];

/** Itens sugeridos por classe, do mais útil para o menos; a raridade filtra pelo nível */
const SUGESTOES_DE_ITENS = {
  barbarian: ["gauntlets-of-ogre-power", "weapon-1", "cloak-of-protection", "belt-of-hill-giant-strength", "boots-of-striding-and-springing", "amulet-of-health", "weapon-2"],
  bard:      ["cloak-of-protection", "stone-of-good-luck-(luckstone)", "wand-of-the-war-mage-1", "cloak-of-elvenkind", "ring-of-protection", "hat-of-disguise", "wand-of-the-war-mage-2"],
  cleric:    ["shield-1", "armor-1", "cloak-of-protection", "periapt-of-wound-closure", "pearl-of-power", "staff-of-healing", "ring-of-protection"],
  druid:     ["cloak-of-protection", "staff-of-the-python", "pearl-of-power", "wand-of-the-war-mage-1", "staff-of-the-woodlands", "ring-of-protection"],
  fighter:   ["weapon-1", "armor-1", "shield-1", "gauntlets-of-ogre-power", "bracers-of-archery", "cloak-of-protection", "weapon-2", "belt-of-hill-giant-strength"],
  monk:      ["bracers-of-defense", "cloak-of-protection", "stone-of-good-luck-(luckstone)", "boots-of-striding-and-springing", "ring-of-protection", "ioun-stone-agility"],
  paladin:   ["armor-1", "shield-1", "weapon-1", "gauntlets-of-ogre-power", "cloak-of-protection", "amulet-of-health", "holy-avenger"],
  ranger:    ["bracers-of-archery", "ammunition-1", "weapon-1", "cloak-of-elvenkind", "boots-of-elvenkind", "efficient-quiver", "weapon-2"],
  rogue:     ["cloak-of-elvenkind", "boots-of-elvenkind", "weapon-1", "stone-of-good-luck-(luckstone)", "dagger-of-venom", "bag-of-holding", "cloak-of-displacement"],
  sorcerer:  ["wand-of-the-war-mage-1", "cloak-of-protection", "ring-of-protection", "bracers-of-defense", "pearl-of-power", "stone-of-good-luck-(luckstone)", "wand-of-the-war-mage-2"],
  warlock:   ["wand-of-the-war-mage-1", "cloak-of-protection", "ring-of-protection", "amulet-of-health", "stone-of-good-luck-(luckstone)", "wand-of-the-war-mage-2"],
  wizard:    ["wand-of-the-war-mage-1", "headband-of-intellect", "bracers-of-defense", "pearl-of-power", "cloak-of-protection", "ring-of-protection", "wand-of-the-war-mage-2"]
};
const SUGESTOES_PARA_TODOS = ["potion-of-healing", "bag-of-holding"];

function catalogoDeItens() {
  return Array.isArray(window.ITENS_MAGICOS) ? window.ITENS_MAGICOS : [];
}

function linkAidedd(slug) {
  return slug ? `https://www.aidedd.org/magic-item/${slug}` : "";
}

/** O "i" que abre o texto do item no AideDD */
function botaoInfoDoItem(slug, nome) {
  const url = linkAidedd(slug);
  return url ? `<a class="item-info-link" href="${url}" target="_blank" rel="noopener" title="Texto completo de ${escAttr(nome)} no AideDD (2024) · Fonte: Livro do Mestre (2024)" aria-label="Abrir ${escAttr(nome)} no AideDD">i</a>` : "";
}

/** Raridades que costumam aparecer até o nível (tabelas de tesouro do Guia do Mestre) */
function raridadesDoNivel(nivel) {
  const r = ["Common", "Uncommon"];
  if (nivel >= 5) r.push("Rare");
  if (nivel >= 11) r.push("Very Rare");
  if (nivel >= 17) r.push("Legendary");
  return r;
}

/** Item do catálogo virando item do personagem */
function itemDoCatalogo(c) {
  return {
    name: c.n, type: c.tipo, damage: c.dano || "", damageType: c.dt || "Cortante", mastery: "",
    acBonus: c.ca || 0, attunement: String(!!c.sint), weight: "", cost: "", desc: c.d || "",
    equipped: c.tipo !== "potion" && c.tipo !== "scroll",
    bonuses: (c.b || []).map(b => ({ ...b })), slot: c.slot || "",
    catalogId: c.id, slug: c.slug, rar: c.rar, cond: c.cond,
    charges: (CARGAS_DO_CATALOGO[c.id] || [])[0] || "",
    chargeRegain: (CARGAS_DO_CATALOGO[c.id] || [])[1] || "",
    chargeRecovery: (CARGAS_DO_CATALOGO[c.id] || [])[2] || "amanhecer"
  };
}

/**
 * "+ Adicionar" do catálogo. Arma sem dado de dano (Arma +1) abre o
 * formulário para o jogador dizer qual é a arma; o resto entra direto.
 */
function adicionarDoCatalogo(id) {
  const c = catalogoDeItens().find(x => x.id === id);
  if (!c) return;
  const item = itemDoCatalogo(c);
  if (c.tipo === "weapon" && !c.dano) {
    openCustomItemModal(item, true);
    showToast(`Informe o dano da arma base de "${c.n}" e salve.`);
    return;
  }
  item.id = "item_" + Date.now();
  if (itemRequerSintonia(item)) item.attuned = item.equipped && itensSintonizados().length < LIMITE_DE_SINTONIA;
  character.customItems.push(item);
  renderCustomItemsList();
  recalculateCharacter();
  if (itemRequerSintonia(item) && item.equipped && !item.attuned) {
    showToast(`⚠️ "${c.n}" adicionado, mas já há ${LIMITE_DE_SINTONIA} itens sintonizados.`);
  } else {
    showToast(`✨ ${c.n} adicionado${item.equipped ? " e em uso" : ""}.`);
  }
}

/** Texto curto do que o item do catálogo faz na ficha: "+1 CA • +1 em salvaguardas (todas)" */
function efeitoDoCatalogo(c) {
  const partes = [];
  if (c.ca) partes.push(`+${c.ca} CA${c.cond === "sem_armadura_escudo" ? " (sem armadura e escudo)" : ""}`);
  (c.b || []).forEach(b => partes.push(describeItemBonus(b).replace(/ \(Este item\)$/, "")));
  return partes.join(" • ");
}

/** Lista de nomes do catálogo no campo "Começar de um item do livro" do formulário */
let _catalogoNoModal = false;
function preencherCatalogoDoModal() {
  if (_catalogoNoModal) return;
  const dl = document.getElementById("customItemCatalogList");
  if (!dl) return;
  dl.innerHTML = catalogoDeItens().map(c => `<option value="${escAttr(c.n)}">${escAttr(c.en)} · ${RARIDADE_PT[c.rar] || c.rar}</option>`).join("");
  _catalogoNoModal = true;
}

/** Escolheu um item do livro no formulário: preenche tudo, o jogador ajusta e salva */
function aplicarCatalogoNoModal(nome) {
  const busca = String(nome || "").trim().toLowerCase();
  const c = catalogoDeItens().find(x => x.n.toLowerCase() === busca || x.en.toLowerCase() === busca);
  if (!c) return;
  const editando = _editingItemId;
  openCustomItemModal(itemDoCatalogo(c), true);
  // Editando um item que já existe: ele continua sendo o mesmo, só com os dados do livro
  if (editando) {
    _editingItemId = editando;
    document.querySelector("#customItemModal .modal-title").innerHTML = '<i class="fa-solid fa-shield-cat"></i> Editar Item / Arma Personalizada';
  }
}

/** Sugestões para a classe e o nível do personagem que ele ainda não tem */
function sugestoesDeItens() {
  const classes = [character.class1, character.class2].filter(c => c && c !== "none");
  const nivel = (character.level1 || 1) + (character.class2 && character.class2 !== "none" ? character.level2 || 0 : 0);
  const raridades = raridadesDoNivel(nivel);
  const tem = new Set((character.customItems || []).flatMap(i => [i.catalogId, nomeBaseDoItem(i)]));
  const ids = [...new Set([...classes.flatMap(c => SUGESTOES_DE_ITENS[c] || []), ...SUGESTOES_PARA_TODOS])];
  const cat = catalogoDeItens();
  return ids.map(id => cat.find(c => c.id === id)).filter(c => c && raridades.includes(c.rar)
    && !tem.has(c.id) && !tem.has(c.n.toLowerCase())).slice(0, 8);
}

function renderMagicItemSuggestions() {
  const box = document.getElementById("magicItemSuggestions");
  if (!box) return;
  const sug = sugestoesDeItens();
  const classe = DND5E_DATA.classes.find(c => c.id === character.class1);
  if (!catalogoDeItens().length || !sug.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<span class="mi-sug-titulo">💡 Sugestões${classe ? ` para ${escAttr(classe.name.split(" (")[0])}` : ""}:</span>
    ${sug.map(c => `<span class="mi-sug-chip" title="${escAttr(c.d || "")}">
        ${escAttr(c.n)} <small>${RARIDADE_PT[c.rar] || c.rar}</small>
        ${botaoInfoDoItem(c.slug, c.n)}
        <button type="button" class="mi-sug-add" data-mc-add="${escAttr(c.id)}" title="Adicionar ${escAttr(c.n)}">+</button>
      </span>`).join("")}`;
}

/** Lista filtrada do catálogo (no máximo 60 linhas; a busca afina) */
function renderMagicCatalog() {
  const lista = document.getElementById("magicCatalogList");
  if (!lista) return;
  const cat = catalogoDeItens();
  if (!cat.length) { lista.innerHTML = '<p class="feat-empty-msg">Catálogo não carregou.</p>'; return; }
  const sem = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const busca = sem(document.getElementById("magicCatalogSearch").value).trim();
  const rar = document.getElementById("magicCatalogRarity").value;
  const tipo = document.getElementById("magicCatalogType").value;
  const soFicha = document.getElementById("magicCatalogOnlySheet").checked;

  const achados = cat.filter(c => (!busca || sem(c.n + " " + c.en + " " + (c.d || "")).includes(busca))
    && (!rar || c.rar === rar) && (!tipo || c.tipo === tipo) && (!soFicha || c.ca || (c.b && c.b.length)));
  const tem = new Set((character.customItems || []).map(i => i.catalogId).filter(Boolean));

  lista.innerHTML = achados.slice(0, 60).map(c => {
    const efeito = efeitoDoCatalogo(c);
    return `<div class="mc-row">
      <div class="mc-main">
        <div class="mc-nome"><strong>${escAttr(c.n)}</strong> <small>${escAttr(c.en)}</small> ${botaoInfoDoItem(c.slug, c.n)}</div>
        <div class="mc-meta"><span class="mc-rar is-${sem(c.rar).replace(/\s+/g, "-")}">${RARIDADE_PT[c.rar] || c.rar}</span>${c.sint ? '<span class="mc-sint">Sintonização</span>' : ""}${efeito ? `<span class="mc-efeito">${escAttr(efeito)}</span>` : ""}</div>
        ${c.d ? `<div class="mc-desc">${escAttr(c.d)}</div>` : ""}
      </div>
      <button type="button" class="btn ${tem.has(c.id) ? "btn-secondary" : "btn-gold"} btn-xs" data-mc-add="${escAttr(c.id)}">${tem.has(c.id) ? "+ Outro" : "+ Adicionar"}</button>
    </div>`;
  }).join("") + (achados.length > 60 ? `<p class="mc-mais">Mostrando 60 de ${achados.length}. Refine a busca.</p>` : "")
    + (achados.length ? "" : '<p class="feat-empty-msg">Nenhum item com esse filtro.</p>');
}

/**
 * Resumo do que os itens fazem juntos: sintonização (até 3), bônus somados
 * por alvo e o que não soma — cópias do mesmo item, dois valores fixos no
 * mesmo atributo, dois itens no mesmo lugar do corpo, Braçadeiras de Defesa
 * com armadura.
 */
function renderMagicItemSummary(scoresSemItens) {
  const box = document.getElementById("magicItemSummary");
  if (!box) return;
  const itens = character.customItems || [];
  if (!itens.length) { box.innerHTML = ""; return; }

  const sint = itensSintonizados();
  const ativos = itensAtivos();
  const pares = activeItemBonuses();
  const linhas = [];
  const avisos = [];
  const fmt = (n) => (n >= 0 ? "+" : "") + n;
  const fontes = (lista) => lista.map(x => `${escAttr(x.item.name)} ${x.txt}`).join(", ");

  // CA
  const ca = ativos.filter(i => (parseInt(i.acBonus, 10) || 0) > 0).map(i => ({ item: i, n: parseInt(i.acBonus, 10), vale: caDoItemVale(i) }));
  const caVale = ca.filter(x => x.vale);
  if (caVale.length) linhas.push(`<strong>CA ${fmt(caVale.reduce((s, x) => s + x.n, 0))}</strong> <small>(${fontes(caVale.map(x => ({ item: x.item, txt: fmt(x.n) })))})</small>`);
  ca.filter(x => !x.vale).forEach(x => avisos.push(`${escAttr(x.item.name)}: a CA só vale sem armadura e sem escudo — hoje não soma.`));

  // Salvaguardas e testes: "todas" e as de um atributo só
  [["save", "Salvaguardas", "Salvaguarda"], ["check", "Testes de atributo", "Teste"]].forEach(([alvo, plural, singular]) => {
    const deste = pares.filter(p => p.b.target === alvo);
    if (!deste.length) return;
    const todas = deste.filter(p => p.b.ref === "all");
    const nTodas = somarBonus(todas.map(p => p.b), "atk").num;
    if (todas.length) linhas.push(`<strong>${plural} ${fmt(nTodas)}</strong> em todas <small>(${fontes(todas.map(p => ({ item: p.item, txt: p.b.atk })))})</small>`);
    DND5E_DATA.abilities.forEach(ab => {
      const so = deste.filter(p => p.b.ref === ab.id);
      if (!so.length) return;
      const n = nTodas + somarBonus(so.map(p => p.b), "atk").num;
      linhas.push(`<strong>${singular} de ${ab.name} ${fmt(n)}</strong> <small>(${fontes(so.map(p => ({ item: p.item, txt: p.b.atk })))}${todas.length ? ` + ${fmt(nTodas)} de todas` : ""})</small>`);
    });
  });

  // Atributos
  DND5E_DATA.abilities.forEach(ab => {
    const antes = scoresSemItens ? scoresSemItens[ab.id] : null;
    if (antes == null) return;
    const ef = efeitoDeItensNoAtributo(ab.id, antes);
    if (!ef.somas.length && !ef.fixo) return;
    const partes = ef.somas.map(x => ({ item: x.item, txt: x.efetivo === x.n ? fmt(x.n) : `${fmt(x.efetivo)} de ${fmt(x.n)}, máx. ${x.max}` }));
    if (ef.fixo) partes.push({ item: ef.fixo.item, txt: `= ${ef.fixo.v}${ef.fixoVale ? "" : " (sem efeito)"}` });
    linhas.push(`<strong>${ab.name} ${antes} → ${ef.depois}</strong> <small>(${fontes(partes)})</small>`);
    if (ef.fixo && !ef.fixoVale) avisos.push(`${escAttr(ef.fixo.item.name)}: ${ab.name} já é ${ef.depois} sem ele — o valor fixo ${ef.fixo.v} não muda nada.`);
    ef.fixosIgnorados.forEach(x => avisos.push(`${escAttr(x.item.name)} (${ab.name} ${x.v}) não soma com ${escAttr(ef.fixo.item.name)} (${ef.fixo.v}): valores fixos não se acumulam, vale o maior.`));
    ef.somas.filter(x => x.efetivo < x.n).forEach(x => avisos.push(`${escAttr(x.item.name)}: só sobe ${ab.name} até ${x.max}, então rende ${fmt(x.efetivo)}.`));
  });

  // Magias e armas
  const atkMag = itemBonusesForSpells("attack");
  if (atkMag.length) linhas.push(`<strong>Ataque mágico ${fmt(somarBonus(atkMag.map(p => p.b), "atk").num)}</strong> <small>(${fontes(atkMag.map(p => ({ item: p.item, txt: p.b.atk || p.b.dmg })))})</small>`);
  const cd = itemBonusesForSpells("save").filter(p => p.b.atk);
  if (cd.length) linhas.push(`<strong>CD de magia ${fmt(somarBonus(cd.map(p => p.b), "atk").num)}</strong> <small>(${fontes(cd.map(p => ({ item: p.item, txt: p.b.atk })))})</small>`);
  const armas = pares.filter(p => !p.b.target.startsWith("spell_") && !ITEM_BONUS_DE_ATRIBUTO.includes(p.b.target));
  if (armas.length) linhas.push(`<strong>Armas</strong> <small>(${armas.map(p => `${escAttr(p.item.name)}: ${escAttr(describeItemBonus(p.b))}`).join("; ")})</small>`);

  // O que não soma
  const porNome = {};
  itens.filter(itemVale).forEach(i => { (porNome[nomeBaseDoItem(i)] = porNome[nomeBaseDoItem(i)] || []).push(i); });
  Object.values(porNome).filter(l => l.length > 1).forEach(l => avisos.push(`${escAttr(l[0].name)} está em uso ${l.length} vezes: efeitos de mesmo nome não se somam, só um vale.`));
  ITEM_SLOTS.filter(sl => sl.unico).forEach(sl => {
    const no = itens.filter(i => i.equipped && i.slot === sl.id);
    if (no.length > sl.unico) avisos.push(`${no.length} itens em ${sl.nome} (${no.map(i => escAttr(i.name)).join(", ")}): só dá para vestir ${sl.unico === 1 ? "um" : sl.unico}.`);
  });
  const semSintonia = itens.filter(i => i.equipped && itemRequerSintonia(i) && !itemSintonizado(i));
  if (semSintonia.length) avisos.push(`Em uso sem Sintonização, sem bônus na ficha: ${semSintonia.map(i => escAttr(i.name)).join(", ")}. Sintonizar leva um Descanso Curto.`);
  if (sint.length > LIMITE_DE_SINTONIA) avisos.push(`${sint.length} itens sintonizados: o limite é ${LIMITE_DE_SINTONIA}. Desmarque um.`);
  const caItens = ativos.filter(i => i.type === "armor" && (parseInt(i.acBonus, 10) || 0) > 0);
  if (caItens.length && (!character.equippedArmor || character.equippedArmor === "none")) {
    avisos.push(`${caItens.map(i => escAttr(i.name)).join(", ")}: escolha a armadura base em Armadura Equipada — o bônus soma em cima dela.`);
  }
  const escItens = ativos.filter(i => i.type === "shield" && (parseInt(i.acBonus, 10) || 0) > 0);
  if (escItens.length && (!character.equippedShield || character.equippedShield === "none")) {
    avisos.push(`${escItens.map(i => escAttr(i.name)).join(", ")}: marque o escudo em Escudo Equipado — o bônus soma em cima dos +2 dele.`);
  }

  const cheio = sint.length >= LIMITE_DE_SINTONIA;
  box.innerHTML = `
    <div class="mi-sum-top">
      <span class="mi-sint${sint.length > LIMITE_DE_SINTONIA ? " is-over" : cheio ? " is-full" : ""}" title="Até ${LIMITE_DE_SINTONIA} itens sintonizados ao mesmo tempo">
        🔗 Sintonização ${sint.length}/${LIMITE_DE_SINTONIA}${sint.length ? `: ${sint.map(i => escAttr(i.name)).join(", ")}` : ""}
      </span>
      <span class="mi-em-uso">✋ Em uso: ${itens.filter(i => i.equipped).length} de ${itens.length}</span>
    </div>
    ${linhas.length ? `<ul class="mi-sum-lista">${linhas.map(l => `<li>${l}</li>`).join("")}</ul>` : '<p class="mi-sum-vazio">Nenhum bônus de item valendo na ficha agora.</p>'}
    ${avisos.length ? `<ul class="mi-sum-avisos">${avisos.map(a => `<li>⚠️ ${a}</li>`).join("")}</ul>` : ""}
    <p class="mi-sum-regra">Itens diferentes somam (Anel + Manto de Proteção = +2 CA e +2 nas salvaguardas). Cópias do mesmo item e atributos fixos (Força 19, 21...) não somam: vale um, o maior.</p>`;
}

/** Liga a busca e os botões do catálogo (uma vez, na carga) */
function setupMagicCatalog() {
  const sel = document.getElementById("magicCatalogRarity");
  if (sel) sel.innerHTML = '<option value="">Toda raridade</option>' + Object.entries(RARIDADE_PT).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  const baseSel = document.getElementById("customItemBaseWeapon");
  if (baseSel) {
    baseSel.innerHTML = '<option value="">— Nenhuma / não sei —</option>' + DND5E_DATA.weapons
      .filter(w => !["none", "unarmed", "improvised"].includes(w.id))
      .map(w => `<option value="${w.id}">${escAttr(w.name.split(" (")[0])} (${w.damage} ${escAttr(w.damageType)})</option>`).join("");
    // Escolher a arma base completa o dano que estiver vazio
    baseSel.addEventListener("change", () => {
      const w = DND5E_DATA.weapons.find(x => x.id === baseSel.value);
      if (!w) return;
      const dano = document.getElementById("customItemDamage");
      if (dano && !dano.value.trim()) dano.value = w.damage;
      const tipo = document.getElementById("customItemDamageType");
      if (tipo) {
        if (![...tipo.options].some(o => o.value === w.damageType)) tipo.add(new Option(w.damageType, w.damageType));
        tipo.value = w.damageType;
      }
      atualizarBonusDetectado();
    });
  }
  const slotSel = document.getElementById("customItemSlot");
  if (slotSel) slotSel.innerHTML = '<option value="">— Não ocupa lugar —</option>' + ITEM_SLOTS.map(s => `<option value="${s.id}">${s.nome}</option>`).join("");
  const det = document.getElementById("magicCatalog");
  if (det) det.addEventListener("toggle", () => { if (det.open) renderMagicCatalog(); });
  ["magicCatalogSearch", "magicCatalogRarity", "magicCatalogType", "magicCatalogOnlySheet"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(el.tagName === "INPUT" && el.type !== "checkbox" ? "input" : "change", renderMagicCatalog);
  });
  const passo = document.getElementById("step5");
  if (passo) passo.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mc-add]");
    if (btn) adicionarDoCatalogo(btn.getAttribute("data-mc-add"));
  });
  const pick = document.getElementById("customItemCatalogPick");
  if (pick) pick.addEventListener("change", () => aplicarCatalogoNoModal(pick.value));
  const total = document.getElementById("magicCatalogCount");
  if (total) total.textContent = catalogoDeItens().length;
}

/* ------------------------------------ AJUSTES TEMPORÁRIOS DE ATAQUE */

/*
 * Bênção, Arma Mágica, veneno na lâmina: efeitos de uma cena só que somam no
 * acerto e no dano de tudo que o personagem empunha. Sem isso o jogador
 * reescrevia linha por linha da tabela de ataques — e, quando o efeito
 * acabava, já não lembrava qual era o número original. O ajuste fica no
 * Passo 5, liga e desliga, e a ficha refaz as contas sozinha.
 */

/** Ajustes ligados e que de fato mexem em alguma coisa (ataque, dano, CA, salvaguarda ou linha de magia) */
function ajustesTemporariosAtivos() {
  return (character.tempAttackMods || []).filter(a => a && a.active !== false &&
    (a.atk || a.dmg || a.ca || a.caMin || a.caSemArmadura || a.salva || SPELL_WEAPON_BUFFS[a.spell]));
}

/**
 * Efeitos de magia prontos para o jogador ligar no Passo 5, com os números do
 * Livro do Jogador 2024. `calc(circulo)` devolve o que soma; `base` é o
 * círculo da magia e, quando ela cresce com o espaço, o jogador escolhe o
 * círculo usado e os números se refazem.
 *
 * Magia que muda a arma em vez de somar (Bordão Místico, Golpe Certeiro) não
 * soma nada: ligada, ela põe a linha própria na tabela de ataques.
 * Ficam de fora as que não mexem em número da ficha (Vantagem, condição,
 * resistência) — o jogador as lê na descrição.
 */
const nd = (n, d) => `${n}d${d}`;
const EFEITOS_DE_MAGIA = [
  // Ataque e dano
  { id: "shillelagh", base: 0, alvo: "corpo", transforma: true,
    nota: "Cajado ou Clava: ataque e dano pelo atributo de conjuração, dado d8 (cresce no 5º, 11º e 17º nível). Aparece como linha própria na tabela de ataques.",
    calc: () => ({}) },
  { id: "true_strike", base: 0, alvo: "armas", transforma: true,
    nota: "Ataque com a arma pelo atributo de conjuração; +1d6 Radiante no 5º nível, 2d6 no 11º, 3d6 no 17º. Aparece como linha própria.",
    calc: () => ({}) },
  { id: "hunters_mark", base: 1, alvo: "ataques",
    nota: "+1d6 Energético em todo acerto com jogada de ataque contra o alvo marcado. Concentração. Círculo maior só aumenta a duração.",
    calc: () => ({ dmg: "1d6 Energético" }) },
  { id: "hex", base: 1, alvo: "ataques",
    nota: "+1d6 Necrótico em todo acerto com jogada de ataque contra o alvo amaldiçoado. Concentração.",
    calc: () => ({ dmg: "1d6 Necrótico" }) },
  { id: "bless", base: 1, alvo: "ataques",
    nota: "+1d4 nas jogadas de ataque e nas salvaguardas. Concentração.",
    calc: () => ({ atk: "1d4", salva: "1d4" }) },
  { id: "bane", base: 1, alvo: "ataques",
    nota: "Lançada por um inimigo e você falhou na salvaguarda: −1d4 nas jogadas de ataque e salvaguardas.",
    calc: () => ({ atk: "-1d4", salva: "-1d4" }) },
  { id: "divine_favor", base: 1, alvo: "armas",
    nota: "+1d4 Radiante nos acertos com arma. 1 minuto, sem Concentração.",
    calc: () => ({ dmg: "1d4 Radiante" }) },
  { id: "magic_weapon", base: 2, alvo: "uma",
    nota: "+1 no ataque e no dano da arma tocada; +2 com espaço de 3º a 5º círculo, +3 do 6º em diante.",
    calc: (c) => { const b = c >= 6 ? 3 : c >= 3 ? 2 : 1; return { atk: comSinal(b), dmg: comSinal(b) }; } },
  { id: "arma_elemental", base: 3, alvo: "uma",
    nota: "+1 no ataque e +1d4 do tipo escolhido (Ácido, Elétrico, Gélido, Ígneo ou Trovejante); +2 e 2d4 no 5º-6º círculo, +3 e 3d4 do 7º em diante. Troque o tipo no campo Dano.",
    calc: (c) => { const b = c >= 7 ? 3 : c >= 5 ? 2 : 1; return { atk: comSinal(b), dmg: `${nd(b, 4)} Ígneo` }; } },
  { id: "crusaders_mantle", base: 3, alvo: "armas",
    nota: "+1d4 Radiante nos acertos com arma ou Ataque Desarmado, para você e aliados na aura de 9 m. Concentração.",
    calc: () => ({ dmg: "1d4 Radiante" }) },
  { id: "aumentar_reduzir", base: 2, alvo: "armas", nome: "Aumentar (Enlarge)",
    nota: "Aumentado: +1d4 de dano nos ataques com arma e Vantagem em testes e salvaguardas de Força. Concentração.",
    calc: () => ({ dmg: "1d4" }) },
  { id: "aumentar_reduzir", chave: "reduzir", base: 2, alvo: "armas", nome: "Reduzir (Reduce)",
    nota: "Reduzido: −1d4 de dano nos ataques com arma (mínimo 1) e Desvantagem em testes e salvaguardas de Força.",
    calc: () => ({ dmg: "-1d4" }) },
  // Destruições: um golpe só, depois de acertar
  { id: "divine_smite", base: 1, alvo: "corpo",
    nota: "Depois de acertar com arma corpo a corpo ou Ataque Desarmado: 2d8 Radiante, +1d8 por círculo acima do 1º e +1d8 contra Ínfero ou Morto-vivo. Desligue depois do golpe.",
    calc: (c) => ({ dmg: `${nd(1 + c, 8)} Radiante` }) },
  { id: "destruicao_cauterizante", base: 1, alvo: "corpo",
    nota: "No acerto: +1d6 Ígneo por círculo, e o alvo queima 1d6 por círculo no início de cada turno até passar na salvaguarda de Constituição.",
    calc: (c) => ({ dmg: `${nd(c, 6)} Ígneo` }) },
  { id: "wrathful_smite", base: 1, alvo: "corpo",
    nota: "No acerto: +1d6 Necrótico por círculo e salvaguarda de Sabedoria contra Amedrontado.",
    calc: (c) => ({ dmg: `${nd(c, 6)} Necrótico` }) },
  { id: "thunderous_smite", base: 1, alvo: "corpo",
    nota: "No acerto: 2d6 Trovejante, +1d6 por círculo acima do 1º; salvaguarda de Força ou é empurrado 3 m e fica Caído.",
    calc: (c) => ({ dmg: `${nd(1 + c, 6)} Trovejante` }) },
  { id: "destruicao_radiante", base: 2, alvo: "corpo",
    nota: "No acerto: 2d6 Radiante, +1d6 por círculo acima do 2º; ataques contra o alvo têm Vantagem. Concentração.",
    calc: (c) => ({ dmg: `${nd(c, 6)} Radiante` }) },
  { id: "destruicao_cegante", base: 3, alvo: "corpo",
    nota: "No acerto: 3d8 Radiante, +1d8 por círculo acima do 3º, e o alvo fica Cego até passar na salvaguarda de Constituição.",
    calc: (c) => ({ dmg: `${nd(c, 8)} Radiante` }) },
  { id: "destruicao_atordoante", base: 4, alvo: "corpo",
    nota: "No acerto: 4d6 Psíquico, +1d6 por círculo acima do 4º; salvaguarda de Sabedoria ou Atordoado.",
    calc: (c) => ({ dmg: `${nd(c, 6)} Psíquico` }) },
  { id: "banishing_smite", base: 5, alvo: "corpo",
    nota: "No acerto: 5d10 Energético; com 50 PV ou menos, salvaguarda de Carisma ou é banido. Concentração.",
    calc: () => ({ dmg: "5d10 Energético" }) },
  // Defesa
  { id: "shield_of_faith", base: 1, nota: "+2 na CA. Concentração, até 10 minutos.", calc: () => ({ ca: 2 }) },
  { id: "haste", base: 3, nota: "+2 na CA, deslocamento dobrado, Vantagem em salvaguardas de Destreza e uma ação extra. Concentração.", calc: () => ({ ca: 2 }) },
  { id: "shield", base: 1, nota: "Reação: +5 na CA até o início do seu próximo turno (inclusive contra o ataque que a ativou).", calc: () => ({ ca: 5 }) },
  { id: "vinculo_de_protecao", base: 2, nota: "Quem recebe: +1 na CA e nas salvaguardas e Resistência a todo dano (quem conjura sofre o mesmo dano).", calc: () => ({ ca: 1, salva: "+1" }) },
  { id: "mage_armor", base: 1, nota: "Sem armadura: CA base 13 + Destreza (o escudo ainda soma). 8 horas.", calc: () => ({ caSemArmadura: 13 }) },
  { id: "barkskin", base: 2, nota: "A CA não fica abaixo de 17. 1 hora, sem Concentração.", calc: () => ({ caMin: 17 }) },
  { id: "slow", base: 3, nota: "Lançada por um inimigo e você falhou: −2 na CA e nas salvaguardas de Destreza, metade do deslocamento, sem Reações.", calc: () => ({ ca: -2 }) }
];

/** Chave única do efeito (Aumentar e Reduzir vêm da mesma magia) */
function chaveDoEfeito(e) { return e.chave || e.id; }

/** Nome do efeito: o da magia em português, sem o original entre parênteses */
function nomeDoEfeito(e) {
  if (e.nome) return e.nome.split(" (")[0];
  const sp = DND5E_DATA.spells.find(x => x.id === e.id);
  return sp ? sp.name.split(" (")[0] : e.id;
}

/** O efeito cresce com o círculo do espaço? (os números mudam entre o círculo base e o 9º) */
function efeitoCresce(e) {
  if (e.base === 0) return false;
  return JSON.stringify(e.calc(e.base)) !== JSON.stringify(e.calc(9));
}

/** Preenche o ajuste com os números do efeito no círculo escolhido */
function aplicarEfeitoNoAjuste(aj, e) {
  const circ = Math.max(e.base, parseInt(aj.circulo, 10) || e.base);
  const v = e.calc(circ);
  Object.assign(aj, {
    atk: v.atk || "", dmg: v.dmg || "",
    ca: v.ca || 0, caMin: v.caMin || 0, caSemArmadura: v.caSemArmadura || 0, salva: v.salva || "",
    circulo: e.base ? circ : 0
  });
}

/** Magias que o personagem tem (preparadas, concedidas e truques) */
function idsDeMagiasDoPersonagem() {
  return new Set([...(character.spellsKnown || []), ...getGrantedSpellEntries().map(g => g.id)]);
}

/** Soma de CA dos efeitos ligados: { soma, minimo, semArmadura, nomes } */
function efeitosNaCA() {
  const out = { soma: 0, minimo: 0, semArmadura: 0, nomes: [] };
  ajustesTemporariosAtivos().forEach(a => {
    const ca = parseInt(a.ca, 10) || 0;
    if (ca) out.soma += ca;
    if (a.caMin) out.minimo = Math.max(out.minimo, parseInt(a.caMin, 10) || 0);
    if (a.caSemArmadura) out.semArmadura = Math.max(out.semArmadura, parseInt(a.caSemArmadura, 10) || 0);
    if (ca || a.caMin || a.caSemArmadura) out.nomes.push(a.name || "Efeito");
  });
  return out;
}

/** Bônus de salvaguarda dos efeitos ligados: número soma na ficha, dado fica como lembrete */
function efeitosNaSalvaguarda() {
  const valem = ajustesTemporariosAtivos().filter(a => String(a.salva || "").trim());
  return { ...somarBonus(valem.map(a => ({ atk: a.salva })), "atk"), nomes: valem.map(a => a.name || "Efeito") };
}

/** "+2" / "-1" / "2" → número; "1d4" e afins → null (entram como texto) */
function ajusteNumerico(v) {
  const t = String(v || "").trim();
  return /^[+-]?\d+$/.test(t) ? parseInt(t, 10) : null;
}

/** Número com o sinal sempre à mostra: 2 → "+2" */
function comSinal(n) {
  return (n >= 0 ? "+" : "") + n;
}

/**
 * Soma o ajuste na coluna de acerto.
 *
 * O bônus numérico entra no número que já está lá ("+5" vira "+7") para a
 * coluna continuar com um valor só de ler; o que não é número (o 1d4 da
 * Bênção) fica somando à parte, porque se rola na hora.
 */
function aplicarAjusteNoAcerto(atk, num, textos) {
  let out = String(atk || "").trim();
  if (num) {
    if (/^[+-]?\d+/.test(out)) {
      out = out.replace(/^([+-]?\d+)/, n => comSinal(parseInt(n, 10) + num));
    } else {
      out = out ? `${comSinal(num)} ${out}` : comSinal(num);
    }
  }
  textos.forEach(t => { out = juntarTexto(out, t); });
  return out;
}

/** "+5" e "1d4" → "+5 + 1d4"; "-1d4" → "+5 - 1d4" */
function juntarTexto(out, t) {
  const neg = /^-\s*/.test(t);
  const limpo = t.replace(/^[+-]\s*/, "");
  return out ? `${out} ${neg ? "-" : "+"} ${limpo}` : `${neg ? "-" : "+"} ${limpo}`;
}

/**
 * Soma o ajuste na coluna de dano.
 *
 * O dano vem como "1d8 +3 Cortante": o número entra no modificador depois do
 * dado, sem encostar no tipo de dano que fecha a linha.
 */
function aplicarAjusteNoDano(dmg, num, textos) {
  let out = String(dmg || "").trim();
  if (num) {
    const m = out.match(/^(\d*d\d+)\s*([+-]\s*\d+)?/i);
    if (m) {
      const total = (m[2] ? parseInt(m[2].replace(/\s+/g, ""), 10) : 0) + num;
      const resto = out.slice(m[0].length).trim();   // o tipo de dano, que fecha a linha
      out = [m[1], total ? comSinal(total) : "", resto].filter(Boolean).join(" ");
    } else {
      out = out ? `${comSinal(num)} ${out}` : comSinal(num);
    }
  }
  textos.forEach(t => { out = juntarTexto(out, t); });
  return out;
}

/**
 * Onde vale um ajuste temporário. "armas" é o que todo ajuste antigo fazia;
 * as magias pedem mais: a Marca do Predador soma em qualquer jogada de ataque
 * (arma ou magia), as Destruições só no golpe corpo a corpo, a Arma Mágica
 * numa arma só.
 */
const ALVOS_DE_AJUSTE = [
  { id: "armas", nome: "Todas as armas" },
  { id: "corpo", nome: "Armas corpo a corpo" },
  { id: "distancia", nome: "Armas à distância" },
  { id: "uma", nome: "Uma arma" },
  { id: "ataques", nome: "Armas e magias de ataque" },
  { id: "magias", nome: "Só magias de ataque" }
];

/** Que tipo de ataque é a linha: corpo, distancia, magia ou livre (digitado à mão) */
function tipoDaLinhaDeAtaque(r) {
  const src = String(r.srcId || "");
  if (src.startsWith("spell:")) return r.arma ? (r.distancia ? "distancia" : "corpo") : "magia";
  if (src.startsWith("atk:")) return "livre";
  if (src.startsWith("weapon:")) {
    const w = DND5E_DATA.weapons.find(x => x.id === src.slice(7));
    return w && isRangedWeapon(w) ? "distancia" : "corpo";
  }
  if (src.startsWith("item:")) {
    const base = armaBaseDoItem((character.customItems || []).find(i => "item:" + i.id === src));
    return base && isRangedWeapon(base) ? "distancia" : "corpo";
  }
  return "corpo";   // Lâmina Psíquica
}

/** O ajuste vale para esta linha da tabela de ataques? */
function ajusteValeNaLinha(a, r) {
  const tipo = tipoDaLinhaDeAtaque(r);
  switch (a.alvo || "armas") {
    case "armas": return tipo !== "magia";
    case "corpo": return tipo === "corpo";
    case "distancia": return tipo === "distancia";
    case "uma": return !!a.ref && (r.srcId === a.ref || r.armaSrc === a.ref);
    case "ataques": return true;
    case "magias": return tipo === "magia";
    default: return false;
  }
}

/**
 * Aplica os ajustes ligados nas linhas da tabela de ataques, cada um só onde
 * vale (veja ALVOS_DE_AJUSTE).
 *
 * Roda sobre as linhas recém-montadas a cada recálculo, então ligar e desligar
 * um ajuste nunca acumula: o número de partida é sempre o da arma.
 */
function aplicarAjustesTemporarios(linhas) {
  const ajustes = ajustesTemporariosAtivos().filter(a => a.atk || a.dmg);
  if (!ajustes.length || !linhas.length) return;

  linhas.forEach(r => {
    const valem = ajustes.filter(a => ajusteValeNaLinha(a, r));
    if (!valem.length) return;
    let somaAtk = 0, somaDmg = 0;
    const txtAtk = [], txtDmg = [], nomes = [];
    valem.forEach(a => {
      const nAtk = ajusteNumerico(a.atk);
      const nDmg = ajusteNumerico(a.dmg);
      if (a.atk) { if (nAtk === null) txtAtk.push(String(a.atk).trim()); else somaAtk += nAtk; }
      if (a.dmg) { if (nDmg === null) txtDmg.push(String(a.dmg).trim()); else somaDmg += nDmg; }
      nomes.push(String(a.name || "").trim() || "Ajuste");
    });
    r.atk = aplicarAjusteNoAcerto(r.atk, somaAtk, txtAtk);
    r.damage = aplicarAjusteNoDano(r.damage, somaDmg, txtDmg);
    r.notes = [r.notes, `Efeito: ${nomes.join(", ")}`].filter(Boolean).join(" • ");
  });
}

/* -------------------------------------------------- ARMAS & TRUQUES DE DANO */
const OF_WEAPON_MIN_ROWS = 8;

function syncSheetWeaponRows(ctx) {
  const { finalMods, pb, dexMod } = ctx;
  const ov = sheetOv();
  if (!Array.isArray(ov.weaponRows)) ov.weaponRows = [];

  const auto = [];

  character.weapons.forEach(wId => {
    if (!wId || wId === "none") return;
    const w = DND5E_DATA.weapons.find(wep => wep.id === wId);
    if (!w) return;

    // Desarmado e improvisada têm conta própria e saem por outro caminho.
    if (w.id === "unarmed" || w.id === "improvised") {
      auto.push(linhaDeAtaqueSemArma(w, finalMods, pb));
      return;
    }

    const isFinesse = weaponHasProp(w, "Acuidade");
    const atkAbility = isRangedWeapon(w) || (isFinesse && dexMod > finalMods["str"]) ? "dex" : "str";
    const style = getWeaponStyleMods(w);
    const atkMod = finalMods[atkAbility] + pb + style.atk;
    const dmgMod = finalMods[atkAbility] + style.dmg;

    // Maestria que faz o alvo rolar salvaguarda (hoje só Derrubar) precisa da
    // CD na ficha: sem ela o jogador acerta o golpe e para a mesa para
    // recalcular 8 + PB + atributo no meio do turno.
    const cdMaestria = isMasteryActive(w.id) ? masterySaveDC(w, finalMods[atkAbility], pb) : null;

    auto.push({
      srcId: "weapon:" + w.id,
      name: w.name,
      atk: `${atkMod >= 0 ? '+' : ''}${atkMod}` + (cdMaestria ? ` / CD ${cdMaestria.cd} ${cdMaestria.atributo}` : ""),
      damage: `${w.damage}${dmgMod !== 0 ? (dmgMod > 0 ? ' +' + dmgMod : ' ' + dmgMod) : ''} ${w.damageType}`,
      notes: [isMasteryActive(w.id) ? `Maestria: ${w.masteryName}` : null, ...style.notes]
        .filter(Boolean).join(" • ")
    });
  });

  // O Monge sempre luta desarmado: a linha entra sozinha, sem ele precisar
  // "equipar" um punho na lista de armas. Se ele já tiver escolhido o Ataque
  // Desarmado na lista, o laço acima já a criou e esta não se repete.
  if (getMonkMartialArtsDie() && !character.weapons.includes("unarmed")) {
    const punho = DND5E_DATA.weapons.find(w => w.id === "unarmed");
    if (punho) auto.push(linhaDeAtaqueSemArma(punho, finalMods, pb));
  }

  // Adaga Espiritual: as Lâminas Psíquicas entram sozinhas (Acuidade, Psíquico,
  // maestria Afligir). Se o jogador já cadastrou a lâmina como item ou ataque
  // próprio, a dele prevalece e esta não se repete.
  const temLaminaPropria = [...character.customItems.filter(i => i.equipped), ...character.customAttacks]
    .some(x => /l[aâ]mina ps[ií]quica/i.test(x.name || ""));
  if ([1, 2].some(slot => (subclasseEscolhida(slot) || {}).id === "soulknife") && !temLaminaPropria) {
    const ab = dexMod > finalMods["str"] ? dexMod : finalMods["str"];
    const atk = ab + pb;
    const dano = (dado) => `${dado}${ab !== 0 ? (ab > 0 ? " +" + ab : " " + ab) : ""} Psíquico`;
    auto.push({ srcId: "feature:psychic_blade", name: "Lâmina Psíquica", atk: `${atk >= 0 ? "+" : ""}${atk}`,
      damage: dano("1d6"), notes: "Arremesso 18/36 m • Maestria: Afligir" });
    auto.push({ srcId: "feature:psychic_blade_bonus", name: "Lâmina Psíquica (Ação Bônus)", atk: `${atk >= 0 ? "+" : ""}${atk}`,
      damage: dano("1d4"), notes: "Após atacar com a primeira lâmina; outra mão livre" });
  }

  character.customItems.filter(i => i.equipped && (i.type === "weapon" || i.damage)).forEach(item => {
    // Com a arma base conhecida (Cajado +1 → Cajado), a conta é a da arma:
    // Força ou Destreza pela Acuidade/distância, estilo de luta e maestria.
    const base = armaBaseDoItem(item);
    const atkAbility = base
      ? (isRangedWeapon(base) || (weaponHasProp(base, "Acuidade") && dexMod > finalMods["str"]) ? "dex" : "str")
      : (dexMod > finalMods["str"] ? "dex" : "str");
    // Estilo de luta (Duelismo, Arqueirismo...) vale também no item mágico;
    // sem arma base, ele conta como arma corpo a corpo de uma mão
    const style = getWeaponStyleMods(base || ARMA_CORPO_A_CORPO_GENERICA);
    const atkMod = finalMods[atkAbility] + pb + style.atk;
    const dado = item.damage || (base ? base.damage : "1d6");
    // O dado digitado no item pode já trazer o modificador ("1d8+1"): aí o
    // atributo não entra de novo. Só o dado ("1d8"): o atributo soma, como em
    // qualquer arma — antes isso só acontecia com a arma base escolhida.
    // O estilo soma sempre: ninguém o escreve no dado do item.
    const dmgMod = (!/\d*d\d+\s*[+-]\s*\d+/i.test(dado) ? finalMods[atkAbility] : 0) + style.dmg;
    const maestria = base && isMasteryActive(base.id) ? `Maestria: ${base.masteryName}` : (item.mastery ? `Maestria: ${item.mastery}` : null);
    auto.push({
      srcId: "item:" + item.id,
      name: item.name,
      atk: `${atkMod >= 0 ? '+' : ''}${atkMod}`,
      damage: `${dado}${dmgMod ? (dmgMod > 0 ? " +" + dmgMod : " " + dmgMod) : ""} ${item.damageType || (base ? base.damageType : "Cortante")}`,
      notes: [base ? `${base.name} mágico` : "Item mágico", maestria, ...style.notes].filter(Boolean).join(" • ")
    });
  });

  character.customAttacks.forEach(ca => {
    auto.push({ srcId: "atk:" + ca.id, name: ca.name, atk: ca.bonus || "", damage: ca.damage || "", notes: "" });
  });

  // Os ajustes temporários valem para arma, item e ataque personalizado —
  // tudo que o jogador empunha. As magias ficam de fora: cada uma traz o
  // próprio bônus de conjuração.
  aplicarAjustesTemporarios(auto);
  aplicarBonusDeItensNasArmas(auto);

  // Tudo acima é arma; as magias vêm à parte porque disputam as mesmas linhas e
  // perdem a disputa. Uma arma equipada é escolha já feita pelo jogador; uma
  // magia de ataque ele pode conjurar sem estar na folha.
  const armas = auto.slice();
  const magiasTodas = spellAttackRows(finalMods, pb);

  const vagas = Math.max(0, OF_WEAPON_MIN_ROWS - armas.length);
  const magias = escolherMagiasDeAtaque(magiasTodas, vagas);
  _magiasDeAtaqueDeFora = magiasTodas.length - magias.length;

  // O modal de escolha precisa refazer as linhas das magias para mostrá-las
  // com bônus e dano; guardamos o contexto do último cálculo em vez de
  // recalcular a ficha inteira só para abrir uma janela.
  _ultimosCtxAtaque = { finalMods, pb };
  _vagasParaMagias = vagas;

  // Insere as novas, atualiza as que o jogador não editou, remove as que saíram
  const linhas = [...armas, ...magias];
  linhas.forEach(a => {
    const existing = ov.weaponRows.find(r => r.srcId === a.srcId);
    if (!existing) {
      ov.weaponRows.push({ uid: newRowUid(), edited: false, ...a });
    } else if (!existing.edited) {
      Object.assign(existing, a);
    }
  });
  const autoIds = linhas.map(a => a.srcId);
  ov.weaponRows = ov.weaponRows.filter(r => !r.srcId || autoIds.includes(r.srcId));

  padSheetRows(ov.weaponRows, OF_WEAPON_MIN_ROWS, () => ({ uid: newRowUid(), name: "", atk: "", damage: "", notes: "" }));
  ordenarLinhasDeAtaque(ov.weaponRows);
  atualizarAvisoDeMagias();
}

/* ---------------------------------------------- ORDEM DA TABELA DE ATAQUES */

/** Quantas magias de ataque não couberam na ficha */
let _magiasDeAtaqueDeFora = 0;
/** Vagas que sobraram para magias depois das armas, no último cálculo */
let _vagasParaMagias = 0;
/** Modificadores e bônus de proficiência do último cálculo da ficha */
let _ultimosCtxAtaque = null;

/**
 * Quais magias de ataque entram, quando não cabem todas.
 *
 * A escolha do jogador (`sheet.spellAttackPicks`) manda; o que ela não
 * preencher é completado na ordem em que as magias aparecem, para a ficha
 * nunca ficar com linha vazia sobrando enquanto há magia de fora.
 */
function escolherMagiasDeAtaque(magias, vagas) {
  if (vagas <= 0) return [];
  if (magias.length <= vagas) return magias;

  const escolhidas = sheetOv().spellAttackPicks || [];
  const preferidas = magias.filter(m => escolhidas.includes(m.srcId));
  const resto = magias.filter(m => !escolhidas.includes(m.srcId));
  return [...preferidas, ...resto].slice(0, vagas);
}

/**
 * Põe as armas encostadas no topo e as magias encostadas na base, com as
 * linhas livres no meio.
 *
 * Numa ficha impressa isso importa: quem procura um ataque de arma olha para o
 * começo do bloco e quem procura magia olha para o fim, sem varrer a lista
 * inteira. As linhas que o jogador digitou à mão ficam logo depois das armas,
 * que é onde ele as escreveu.
 */
function ordenarLinhasDeAtaque(rows) {
  const ehMagia = r => String(r.srcId || "").startsWith("spell:");
  const ehVazia = r => !r.srcId && !(r.name || "").trim() && !(r.atk || "").trim() &&
                       !(r.damage || "").trim() && !(r.notes || "").trim();

  const armas = rows.filter(r => r.srcId && !ehMagia(r));
  const magias = rows.filter(ehMagia);
  const aMao = rows.filter(r => !r.srcId && !ehVazia(r));
  const vazias = rows.filter(ehVazia);

  // As linhas em branco ficam no meio, e o padSheetRows só sabe aparar as do
  // FIM — que agora são magia. Sem cortar aqui, cada troca de arma ou de
  // classe deixava mais um vazio encalhado no meio e a tabela crescia sem
  // parar. O tamanho é o das oito linhas da folha, ou o que o conteúdo exigir.
  const ocupadas = armas.length + aMao.length + magias.length;
  const brancosNecessarios = Math.max(0, OF_WEAPON_MIN_ROWS - ocupadas);

  rows.length = 0;
  rows.push(...armas, ...aMao, ...vazias.slice(0, brancosNecessarios), ...magias);
}

/**
 * Monta o modal de escolha das magias de ataque que entram na ficha.
 *
 * Mostra todas as magias de ataque do personagem e quantas vagas sobraram
 * depois das armas. Marcar além do limite não é bloqueado no clique — o
 * excedente é cortado ao aplicar, na ordem da lista, e o contador avisa antes.
 */
function abrirEscolhaDeMagiasDeAtaque() {
  const modal = document.getElementById("spellAttackPickModal");
  const lista = document.getElementById("spellAttackPickLista");
  const ajuda = document.getElementById("spellAttackPickAjuda");
  if (!modal || !lista) return;

  const ctx = _ultimosCtxAtaque || {};
  const magias = spellAttackRows(ctx.finalMods || _ultimosMods || {}, ctx.pb || 2);
  const vagas = _vagasParaMagias;
  const escolhidas = new Set(sheetOv().spellAttackPicks || []);

  if (ajuda) {
    ajuda.textContent = vagas > 0
      ? `As armas ocupam o resto das oito linhas da ficha. Sobraram ${vagas} vaga(s) para magias — escolha quais entram.`
      : "As armas ocupam as oito linhas da ficha. Para pôr uma magia ali, remova uma arma no Passo 5 ou use o + da tabela para abrir outra linha.";
  }

  lista.innerHTML = magias.map(m => `
    <label class="skill-select-item">
      <input type="checkbox" data-pick="${m.srcId}"${escolhidas.has(m.srcId) ? " checked" : ""}${vagas > 0 ? "" : " disabled"}>
      <span>${m.name} <small style="color:#94a3b8">${m.atk} • ${m.damage || "—"}</small></span>
    </label>`).join("") ||
    '<p class="feat-empty-msg">Nenhuma magia de ataque na ficha ainda.</p>';

  modal.classList.add("active");
}

/**
 * Avisa quando sobrou magia de fora e oferece a escolha.
 *
 * A ficha oficial tem oito linhas e elas não esticam: se as armas as ocupam,
 * as magias ficam de fora, e o jogador precisa saber disso e decidir quais
 * quer ali — não é decisão do app.
 */
function atualizarAvisoDeMagias() {
  const caixa = document.getElementById("avisoMagiasAtaque");
  const texto = document.getElementById("avisoMagiasTexto");
  if (!caixa || !texto) return;

  caixa.hidden = _magiasDeAtaqueDeFora <= 0;
  if (caixa.hidden) return;

  texto.textContent = _magiasDeAtaqueDeFora === 1
    ? "1 magia de ataque não coube: as armas têm preferência."
    : `${_magiasDeAtaqueDeFora} magias de ataque não couberam: as armas têm preferência.`;
}

/** Mantém a tabela com o número de linhas em branco da ficha impressa */
function padSheetRows(rows, minRows, factory) {
  const isBlank = r => !r.srcId && !r.spellId && !(r.name || "").trim() && !(r.notes || "").trim();
  while (rows.length && isBlank(rows[rows.length - 1]) && rows.length > minRows) rows.pop();
  while (rows.length < minRows) rows.push(factory());
}

let _ofWeaponsSig = null;
function renderOfWeaponsTable() {
  const body = document.getElementById("sheetWeaponsTableBody");
  if (!body) return;
  const rows = sheetOv().weaponRows;
  const sig = rows.map(r => r.uid).join("|");
  const dirty = rows.some(r => r._dirty);

  if (sig === _ofWeaponsSig && body.children.length && !dirty) {
    rows.forEach(r => {
      const tr = body.querySelector(`tr[data-uid="${r.uid}"]`);
      if (!tr) return;
      ["name", "atk", "damage", "notes"].forEach(f => {
        const input = tr.querySelector(`[data-field="${f}"]`);
        if (input && document.activeElement !== input) input.value = r[f] || "";
      });
    });
    return;
  }

  _ofWeaponsSig = sig;
  rows.forEach(r => delete r._dirty);
  body.innerHTML = rows.map(r => `
    <tr data-uid="${r.uid}">
      <td><input type="text" class="of-input" data-field="name" value="${escAttr(r.name)}"></td>
      <td><input type="text" class="of-input of-input-center" data-field="atk" value="${escAttr(r.atk)}"></td>
      <td><input type="text" class="of-input" data-field="damage" value="${escAttr(r.damage)}"></td>
      <td><input type="text" class="of-input" data-field="notes" value="${escAttr(r.notes)}"></td>
      <td class="of-row-actions">
        <button type="button" class="of-row-del of-row-roll" title="Rolar ataque e dano"><i class="fa-solid fa-dice-d20"></i></button>
        <button type="button" class="of-row-del" title="Limpar linha"><i class="fa-solid fa-xmark"></i></button>
      </td>
    </tr>
  `).join('');
}

/* ------------------------------------------- CARACTERÍSTICAS, RAÇA E TALENTOS */

/**
 * Nome da característica de classe seguido do resumo de uma linha.
 *
 * `featuresByLevel` só guarda o nome ("Fúria (Rage)"), e o jogador ficava sem
 * saber o que a característica faz — na tela e, pior, no PDF impresso, longe do
 * livro. O resumo vem de `DND5E_DATA.featureSummaries`; o que não estiver lá
 * sai só com o nome, como antes.
 */
function comResumoDaCaracteristica(nome) {
  const resumo = (DND5E_DATA.featureSummaries || {})[nome];
  return resumo ? `${nome}: ${resumo}` : nome;
}

function renderOfFeatureAreas(ctx) {
  const { class1Obj, class2Obj, speciesObj, totalLevel } = ctx;

  const classFeatures = [];
  // Com a subclasse escolhida, a linha genérica "Característica de Subclasse"
  // dá lugar às características de verdade, cada uma no seu nível.
  const generica = (f, slot) => /^Característica de Subclasse/.test(f) && subclasseEscolhida(slot);
  for (let l = 1; l <= character.level1; l++) {
    if (class1Obj.featuresByLevel && class1Obj.featuresByLevel[l]) {
      class1Obj.featuresByLevel[l].filter(f => !generica(f, 1)).forEach(f => classFeatures.push(`[Nvl ${l}] ${comResumoDaCaracteristica(f)}`));
    }
    subclassFeaturesUpTo(1).filter(f => f.level === l)
      .forEach(f => classFeatures.push(`[Nvl ${l} • ${f.sub.name.split(" (")[0]}] ${f.name}: ${f.resumo}`));
  }
  if (class2Obj) {
    for (let l = 1; l <= character.level2; l++) {
      if (class2Obj.featuresByLevel && class2Obj.featuresByLevel[l]) {
        class2Obj.featuresByLevel[l].filter(f => !generica(f, 2)).forEach(f => classFeatures.push(`[${class2Obj.name} ${l}] ${comResumoDaCaracteristica(f)}`));
      }
      subclassFeaturesUpTo(2).filter(f => f.level === l)
        .forEach(f => classFeatures.push(`[${class2Obj.name.split(" (")[0]} ${l} • ${f.sub.name.split(" (")[0]}] ${f.name}: ${f.resumo}`));
    }
  }
  // O texto livre da classe personalizada entra junto das características:
  // é o único lugar da ficha onde essa descrição tem onde caber.
  getActiveClassChoices().filter(ch => !ch.speciesId).forEach(ch => {
    const texto = describeClassChoice(ch);
    if (texto) classFeatures.push(`[Escolha] ${ch.label}: ${texto}`);
  });
  getActiveInvocations().forEach(({ inv, entrada }) => {
    classFeatures.push(`[Invocação] ${inv.name.split(" (")[0]}${describeInvocationChoice(inv, entrada)}: ${inv.resumo}`);
  });
  if (class1Obj.isCustom && class1Obj.about) classFeatures.push(`${class1Obj.name}: ${class1Obj.about}`);
  if (class2Obj && class2Obj.isCustom && class2Obj.about) classFeatures.push(`${class2Obj.name}: ${class2Obj.about}`);

  [1, 2].forEach(slot => {
    const subObj = subclasseEscolhida(slot);
    // Subclasse sem características cadastradas (não deveria acontecer) ainda mostra a descrição
    if (subObj && !(subObj.features || []).length) classFeatures.push(`Subclasse — ${subObj.name}: ${subObj.desc}`);
  });
  character.customFeatures.forEach(cf => classFeatures.push(`${cf.title}: ${cf.desc}`));

  const half = Math.ceil(classFeatures.length / 2);
  syncOfField("sheetClassFeatures", classFeatures.slice(0, half).join("\n"), "classFeatures");
  syncOfField("sheetClassFeatures2", classFeatures.slice(half).join("\n"), "classFeatures2");

  // Traço de espécie com nível só aparece depois que o personagem chega lá —
  // é o mesmo critério das características de classe, logo acima.
  const traitLines = traitsDaEspecieNoNivel(speciesObj, totalLevel)
    .map(t => `${t.level > 1 ? `[Nvl ${t.level}] ` : ""}${t.name}: ${t.desc}`);
  if (speciesObj.isCustom && speciesObj.about) traitLines.unshift(speciesObj.about);
  if (!speciesObj.isCustom) {
    // Visão no Escuro e linhagem não estão na lista de traços da espécie
    const visao = character.species === "elf" && character.lineage === "drow" ? 36 : speciesObj.darkvision || 0;
    if (visao) traitLines.unshift(`Visão no Escuro: ${visao} m.`);
    const lin = (speciesObj.lineages || []).find(l => l.id === character.lineage);
    if (lin) traitLines.push(`${speciesObj.lineageLabel || "Linhagem"} (${lin.name}): ${lin.desc}`);
  }
  getActiveClassChoices().filter(ch => ch.speciesId).forEach(ch => {
    const texto = describeClassChoice(ch);
    if (texto) traitLines.push(`${ch.label.split(" — ").pop()}: ${texto}`);
  });
  const traits = traitLines.join("\n");
  syncOfField("sheetSpeciesTraits", traits, "speciesTraits");

  const featLines = [];
  const originFeat = getOriginFeatObj();
  if (originFeat) featLines.push(`[Origem] ${originFeat.name}: ${originFeat.desc}${describeFeatChoices(originFeat)}`);

  const humanFeat = getHumanOriginFeatObj();
  if (humanFeat) featLines.push(`[Origem • Humano] ${humanFeat.name}: ${humanFeat.desc}${describeFeatChoices(humanFeat)}`);

  getExtraOriginFeatObjs().forEach(f => {
    featLines.push(`[Origem • Extra] ${f.name}: ${f.desc}${describeFeatChoices(f)}`);
  });
  getInvocationFeatIds().forEach(fid => {
    const f = DND5E_DATA.feats.find(x => x.id === fid);
    if (f) featLines.push(`[Origem • Invocação] ${f.name}: ${f.desc}${describeFeatChoices(f)}`);
  });
  character.selectedFeats.forEach(fId => {
    const f = DND5E_DATA.feats.find(x => x.id === fId);
    if (f) featLines.push(`${f.name}: ${f.desc}${describeFeatChoices(f)}`);
  });
  getSelectedCustomFeats().forEach(cf => featLines.push(`[Custom] ${cf.name}: ${cf.desc}`));
  syncOfField("sheetFeatsText", featLines.join("\n"), "featsText");
}

/* ------------------------------------------------------ PÁGINA 2: CONJURAÇÃO */
function renderOfCastingHeader(ctx) {
  const { spellAbility, spellMod, spellDC, spellAtk } = ctx;
  const abObj = DND5E_DATA.abilities.find(a => a.id === spellAbility);
  syncOfField("sheetSpellAbility", abObj ? abObj.abbr : "INT", "spellAbility");
  syncOfField("sheetSpellMod", spellMod >= 0 ? `+${spellMod}` : `${spellMod}`, "spellMod");
  syncOfField("sheetSpellDC", spellDC, "spellDC");
  syncOfField("sheetSpellAttack", spellAtk >= 0 ? `+${spellAtk}` : `${spellAtk}`, "spellAttack");
}

/** Máximo de espaços por círculo na ficha oficial (nº de bolinhas "Gastos") */
const OF_SLOT_BOXES = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 };

function renderOfSpellSlots(ctx) {
  const { spellCastingClass, totalLevel } = ctx;
  const grid = document.getElementById("sheetSpellSlotsGrid");
  if (!grid) return;

  const slotsRow = linhaDeEspacosAutomatica();

  const ov = sheetOv();
  if (!ov.slots || typeof ov.slots !== "object") ov.slots = {};

  grid.innerHTML = "";
  for (let lvl = 1; lvl <= 9; lvl++) {
    const auto = slotsRow[lvl - 1] || 0;
    const st = ov.slots[lvl] || {};
    const total = totalDeEspacos(auto, st.total);
    const used = character.spellSlotsExpended[lvl] || 0;

    const cell = document.createElement("div");
    cell.className = "of-slot-cell";
    cell.innerHTML = `
      <span class="of-slot-lvl">Nível ${lvl}</span>
      <input type="text" class="of-input of-input-center" data-slot-total="${lvl}" value="${_ofBlank ? "" : total}" title="Total de espaços">
      <span class="of-slot-used">
        ${Array(OF_SLOT_BOXES[lvl]).fill(0).map((_, i) =>
          `<input type="checkbox" class="of-dot" data-slot-used="${lvl}" data-idx="${i}" ${i < used ? 'checked' : ''} title="Espaço gasto">`
        ).join('')}
      </span>
    `;
    grid.appendChild(cell);
  }
}

/* ---------------------------------------- PÁGINA 2: TRUQUES & MAGIAS PREPARADAS */
const OF_SPELL_MIN_ROWS = 24;

function buildSpellRowFromData(sp) {
  return {
    uid: newRowUid(),
    spellId: sp.id,
    edited: false,
    level: sp.level === 0 ? "T" : String(sp.level),
    name: sp.name,
    time: sp.time,
    range: sp.range,
    c: /Concentração/i.test(sp.duration),
    // só o tempo de conjuração diz se a magia é ritual ("Ação ou Ritual"); a
    // descrição pode citar a palavra sem que a magia tenha a marca.
    r: /Ritual/i.test(sp.time || ""),
    m: /M/.test((sp.components || "").split(",").map(s => s.trim()).join(",")),
    notes: `${sp.school} • ${sp.components} • ${sp.duration}`
  };
}

/** Acrescenta o comentário de origem à anotação da linha, sem duplicar */
function withGrantNote(notes, source) {
  const tag = `Concedida: ${source}`;
  const base = String(notes || "").split(" • ").filter(t => t && !t.startsWith("Concedida: "));
  base.push(tag);
  return base.join(" • ");
}

function syncSheetSpellRows() {
  const ov = sheetOv();
  if (!Array.isArray(ov.spellRows)) ov.spellRows = [];

  // Na ficha vão os truques e as preparadas: a do grimório que não está
  // preparada hoje não se conjura (fora como Ritual) e não ocupa linha.
  const preparadas = magiasEscolhidasPreparadas();
  preparadas.forEach(id => {
    if (ov.spellRows.some(r => r.spellId === id)) return;
    const sp = DND5E_DATA.spells.find(s => s.id === id);
    if (sp) ov.spellRows.push(buildSpellRowFromData(sp));
  });

  // Magias que a subclasse, a espécie ou um talento concedem entram sozinhas
  const granted = getGrantedSpellEntries();
  const grantedIds = granted.map(g => g.id);
  granted.forEach(g => {
    const existing = ov.spellRows.find(r => r.spellId === g.id);
    if (existing) {
      existing.grantSrc = g.source;
      if (!existing.edited) existing.notes = withGrantNote(existing.notes, g.source);
      return;
    }
    const sp = DND5E_DATA.spells.find(x => x.id === g.id);
    const row = sp ? buildSpellRowFromData(sp) : {
      uid: newRowUid(), spellId: g.id, edited: false,
      level: "", name: g.name || g.id, time: "", range: "", c: false, r: false, m: false, notes: ""
    };
    row.grantSrc = g.source;
    row.notes = withGrantNote(row.notes, g.source);
    ov.spellRows.push(row);
  });

  ov.spellRows.forEach(r => {
    if (r.grantSrc && !grantedIds.includes(r.spellId)) delete r.grantSrc;
  });

  // Magia de área não tem linha na tabela de ataques: o dano extra de um item
  // (o "+N" na CD já está no cabeçalho) vai como anotação na linha da magia.
  const danoEmArea = itemBonusesForSpells("save").filter(({ b }) => b.dmg);
  ov.spellRows.forEach(r => {
    if (!r.spellId || r.edited) return;
    const base = String(r.notes || "").split(" • ").filter(t => t && !t.startsWith("Item: "));
    const sp = DND5E_DATA.spells.find(x => x.id === r.spellId);
    const info = sp ? spellCombatInfo(sp) : null;
    if (danoEmArea.length && info && info.salvaguarda && !info.ataque && info.dano) {
      const dmg = somarBonus(danoEmArea.map(p => p.b), "dmg");
      const extra = [dmg.num ? comSinal(dmg.num) : "", ...dmg.textos].filter(Boolean).join(" + ");
      base.push(`Item: ${extra} no dano (${[...new Set(danoEmArea.map(p => p.item.name))].join(", ")})`);
    }
    r.notes = base.join(" • ");
  });

  ov.spellRows = ov.spellRows.filter(r =>
    !r.spellId || preparadas.includes(r.spellId) || grantedIds.includes(r.spellId));

  ov.spellRows.sort((a, b) => {
    const rank = r => (r.spellId ? 0 : 1);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (!a.spellId) return 0;
    const lv = r => (r.level === "T" ? -1 : parseInt(r.level) || 0);
    return lv(a) - lv(b) || (a.name || "").localeCompare(b.name || "");
  });

  padSheetRows(ov.spellRows, OF_SPELL_MIN_ROWS, () => ({
    uid: newRowUid(), level: "", name: "", time: "", range: "", c: false, r: false, m: false, notes: ""
  }));
}

let _ofSpellsSig = null;
function renderOfSpellsTable() {
  const body = document.getElementById("sheetSpellsTableBody");
  if (!body) return;
  const rows = sheetOv().spellRows;
  const sig = rows.map(r => r.uid).join("|");

  if (sig === _ofSpellsSig && body.children.length) {
    rows.forEach(r => {
      const tr = body.querySelector(`tr[data-uid="${r.uid}"]`);
      if (!tr) return;
      ["level", "name", "time", "range", "notes"].forEach(f => {
        const input = tr.querySelector(`[data-field="${f}"]`);
        if (input && document.activeElement !== input) input.value = r[f] || "";
      });
      // C / R / M também: sem isto a linha que o app atualizou sozinha (uma
      // magia concedida, por exemplo) ficava com as bolinhas da renderização
      // anterior, e a ficha discordava do que ia para o PDF.
      ["c", "r", "m"].forEach(f => {
        const box = tr.querySelector(`[data-field="${f}"]`);
        if (box) box.checked = !!r[f];
      });
    });
    return;
  }

  _ofSpellsSig = sig;
  body.innerHTML = rows.map(r => `
    <tr data-uid="${r.uid}"${r.spellId ? ` data-spell="${r.spellId}"` : ''}>
      <td><input type="text" class="of-input of-input-center" data-field="level" value="${escAttr(r.level)}"></td>
      <td><input type="text" class="of-input" data-field="name" value="${escAttr(r.name)}"></td>
      <td><input type="text" class="of-input" data-field="time" value="${escAttr(r.time)}"></td>
      <td><input type="text" class="of-input" data-field="range" value="${escAttr(r.range)}"></td>
      <td class="of-crm-cell">
        <input type="checkbox" class="of-dot" data-field="c" ${r.c ? 'checked' : ''} title="Concentração">
        <input type="checkbox" class="of-dot" data-field="r" ${r.r ? 'checked' : ''} title="Ritual">
        <input type="checkbox" class="of-dot" data-field="m" ${r.m ? 'checked' : ''} title="Material necessário">
      </td>
      <td><input type="text" class="of-input" data-field="notes" value="${escAttr(r.notes)}"></td>
      <td class="of-row-actions"><button type="button" class="of-row-del" title="Limpar linha"><i class="fa-solid fa-xmark"></i></button></td>
    </tr>
  `).join('');
}

/* ----------------------------------------------- PÁGINA 2: COLUNA DA DIREITA */
function renderOfSideColumn(ctx) {
  const { bgObj } = ctx;
  const b = character.bio || {};

  const appearance = [
    b.age ? `Idade: ${b.age}` : "",
    b.height ? `Altura: ${b.height}` : "",
    b.weight ? `Peso: ${b.weight}` : "",
    b.eyes ? `Olhos: ${b.eyes}` : "",
    b.skin ? `Pele: ${b.skin}` : "",
    b.hair ? `Cabelo: ${b.hair}` : ""
  ].filter(Boolean).join("\n");
  syncOfField("sheetAppearance", appearance, "appearance");

  const history = [
    b.personality ? `Traços: ${b.personality}` : "",
    b.ideals ? `Ideais: ${b.ideals}` : "",
    b.bonds ? `Vínculos: ${b.bonds}` : "",
    b.flaws ? `Defeitos: ${b.flaws}` : "",
    b.backstory ? `\n${b.backstory}` : ""
  ].filter(Boolean).join("\n");
  syncOfField("sheetBackstoryDisplay", history, "history");

  syncOfField("sheetAlignment", character.alignment);
  syncOfField("sheetLanguages", getFormattedLanguages(), "languages");

  const equipment = [
    character.inventory || "",
    bgObj && bgObj.equipmentDesc ? `\n${getBackgroundLabel(bgObj)}: ${bgObj.equipmentDesc}` : "",
    character.customItems.length
      ? "\n" + character.customItems.map(i => `${i.name}${i.equipped ? " (equipado)" : ""}`).join(", ")
      : ""
  ].filter(Boolean).join("\n");
  syncOfField("sheetEquipment", equipment, "equipment");

  const attune = itensSintonizados();
  const ov = sheetOv();
  if (!Array.isArray(ov.attunement)) ov.attunement = ["", "", ""];
  if (!Array.isArray(ov.attunementChecks)) ov.attunementChecks = [false, false, false];
  [1, 2, 3].forEach(i => {
    const auto = attune[i - 1] ? attune[i - 1].name : "";
    const el = document.getElementById(`sheetAttune_${i}`);
    if (el && document.activeElement !== el) el.value = ov.attunement[i - 1] || auto;
    const chk = document.getElementById(`sheetAttuneChk_${i}`);
    if (chk) chk.checked = !!ov.attunementChecks[i - 1];
  });

  ["PC", "PP", "PE", "PO", "PL"].forEach(c => syncOfField(`sheetCoin${c}`, character.coins[c.toLowerCase()] || 0));
}

/** Escapa aspas para uso em atributos HTML */
function escAttr(v) {
  return String(v === undefined || v === null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/**
 * Liga (uma única vez) todos os eventos da ficha oficial editável
 */
function bindOfficialSheetEvents() {
  const page1 = document.getElementById("sheetPage1");
  const page2 = document.getElementById("sheetPage2");
  if (!page1 || !page2) return;

  // Texto digitado à mão na ficha também encolhe para caber: sem isto o ajuste
  // só valeria para o que vem do criador. Um campo por vez, que é o que mudou.
  [page1, page2].forEach(pagina => {
    pagina.addEventListener("input", (e) => {
      const campo = e.target;
      if (!campo.classList || !campo.classList.contains("of-input")) return;
      ajustarTextoDeUmCampo(campo);
    });
  });

  // ---- Campos simples com override (id -> chave em character.sheet) ----
  const OVERRIDABLE = {
    sheetOrigin: "origin", sheetClassName: "className", sheetLevel: "levelText",
    sheetSpecies: "speciesText", sheetSubclass: "subclassText", sheetAC: "ac",
    sheetHpMax: "hpMax", sheetHitDiceSpent: "hitDiceSpent", sheetHitDiceMax: "hitDiceMax",
    sheetPB: "pb", sheetInitiative: "initiative", sheetSpeed: "speed", sheetSize: "size",
    sheetPassivePerception: "passivePerception", sheetWeaponProfs: "weaponProfs",
    sheetToolProfs: "toolProfs", sheetClassFeatures: "classFeatures",
    sheetClassFeatures2: "classFeatures2", sheetSpeciesTraits: "speciesTraits",
    sheetFeatsText: "featsText", sheetSpellAbility: "spellAbility", sheetSpellMod: "spellMod",
    sheetSpellDC: "spellDC", sheetSpellAttack: "spellAttack", sheetAppearance: "appearance",
    // História e Personalidade ficou de fora daqui até 11/09/2026: das quatro
    // caixas da coluna da direita, era a única sem override. Quem escrevia a
    // história direto na ficha via o texto desaparecer na próxima repintura
    // (qualquer mudança no criador, ou só recarregar a página) — e, como o PDF
    // lê a ficha, ele saía com a caixa vazia.
    sheetBackstoryDisplay: "history",
    sheetLanguages: "languages", sheetEquipment: "equipment"
  };
  Object.entries(OVERRIDABLE).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => { sheetOv()[key] = el.value; saveToLocalStorage(); });
  });

  const OV_CHECKS = {
    sheetShieldCheck: "shieldEquipped", sheetArmorLight: "armorLight",
    sheetArmorMedium: "armorMedium", sheetArmorHeavy: "armorHeavy", sheetArmorShields: "armorShields"
  };
  Object.entries(OV_CHECKS).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => { sheetOv()[key] = el.checked; saveToLocalStorage(); });
  });

  // ---- Campos espelhados no criador ----
  bindSheetMirror("sheetCharName", "input", v => { character.name = v; setVal("inputCharName", v); });
  bindSheetMirror("sheetPlayerNameDisplay", "input", v => { character.playerName = v; setVal("inputPlayerName", v); });
  bindSheetMirror("sheetAlignment", "input", v => {
    character.alignment = v;
    const sel = document.getElementById("selectAlignment");
    if (sel && v && ![...sel.options].some(o => o.value === v)) sel.add(new Option(v, v));
    setVal("selectAlignment", v);
  });
  bindSheetMirror("sheetXP", "input", v => { character.xp = v; });
  bindSheetMirror("sheetHpCurrent", "change", v => { character.currentHp = parseInt(v) || 0; character.pvIniciado = true; });
  bindSheetMirror("sheetHpTemp", "change", v => { character.tempHp = parseInt(v) || 0; });
  ["PC", "PP", "PE", "PO", "PL"].forEach(c => {
    bindSheetMirror(`sheetCoin${c}`, "change", v => { character.coins[c.toLowerCase()] = parseInt(v) || 0; });
  });
  [1, 2, 3].forEach(i => {
    const el = document.getElementById(`sheetAttune_${i}`);
    if (el) el.addEventListener("input", () => { sheetOv().attunement[i - 1] = el.value; saveToLocalStorage(); });
    const chk = document.getElementById(`sheetAttuneChk_${i}`);
    if (chk) chk.addEventListener("change", () => { sheetOv().attunementChecks[i - 1] = chk.checked; saveToLocalStorage(); });
  });

  // ---- Salvaguardas contra a morte ----
  ["1", "2", "3"].forEach(i => {
    const s = document.getElementById(`ds_succ_${i}`);
    const f = document.getElementById(`ds_fail_${i}`);
    if (s) s.addEventListener("change", e => { character.deathSaves[`succ${i}`] = e.target.checked; saveToLocalStorage(); });
    if (f) f.addEventListener("change", e => { character.deathSaves[`fail${i}`] = e.target.checked; saveToLocalStorage(); });
  });

  // ---- Inspiração Heroica ----
  const inspBox = document.getElementById("sheetInspirationBox");
  if (inspBox) inspBox.addEventListener("click", () => {
    character.heroicInspiration = !character.heroicInspiration;
    recalculateCharacter();
    showToast(character.heroicInspiration ? "⭐ Inspiração Heroica concedida!" : "Inspiração Heroica gasta.");
  });

  // ---- Iniciativa clicável ----
  const initBadge = document.getElementById("sheetInitiativeBadge");
  if (initBadge) initBadge.addEventListener("dblclick", () => {
    rollDiceCheck("Iniciativa", parseInt(document.getElementById("sheetInitiative").value) || 0);
  });

  // ---- Atributos, salvaguardas e perícias (delegação) ----
  page1.addEventListener("click", (e) => {
    const saveMark = e.target.closest("[data-save-mark]");
    if (saveMark) {
      const abId = saveMark.getAttribute("data-save-mark");
      const cls = DND5E_DATA.classes.find(c => c.id === character.class1);
      const current = getSaveProfs(cls).slice();
      const idx = current.indexOf(abId);
      if (idx >= 0) current.splice(idx, 1); else current.push(abId);
      sheetOv().saveProfs = current;
      recalculateCharacter();
      return;
    }

    const skillMark = e.target.closest("[data-skill-mark]");
    if (skillMark) {
      const skId = skillMark.getAttribute("data-skill-mark");
      const isProf = character.trainedSkills.includes(skId);
      const isExpert = character.expertSkills.includes(skId);
      if (!isProf && !isExpert) {
        character.trainedSkills.push(skId);
      } else if (isProf && !isExpert) {
        character.expertSkills.push(skId);
      } else {
        character.trainedSkills = character.trainedSkills.filter(s => s !== skId);
        character.expertSkills = character.expertSkills.filter(s => s !== skId);
      }
      updateSkillsSelector();
      recalculateCharacter();
      return;
    }

    const roll = e.target.closest("[data-roll]");
    if (roll) rollDiceCheck(roll.getAttribute("data-roll"), parseInt(roll.getAttribute("data-mod")) || 0);
  });

  page1.addEventListener("change", (e) => {
    const score = e.target.closest("[data-ability-score]");
    if (score) {
      const abId = score.getAttribute("data-ability-score");
      const desired = parseInt(score.value);
      if (!isNaN(desired)) {
        const shown = getDisplayedAbilityScore(abId);
        character.baseScores[abId] = (character.baseScores[abId] || 10) + (desired - shown);
      }
      renderAbilityInputs();
      recalculateCharacter();
      return;
    }

    const modEl = e.target.closest("[data-ability-mod]");
    if (modEl) {
      const abId = modEl.getAttribute("data-ability-mod");
      const desiredMod = parseInt(modEl.value);
      if (!isNaN(desiredMod)) {
        const shown = getDisplayedAbilityScore(abId);
        character.baseScores[abId] = (character.baseScores[abId] || 10) + ((10 + desiredMod * 2) - shown);
      }
      renderAbilityInputs();
      recalculateCharacter();
    }
  });

  // ---- Tabela de armas ----
  const weaponsBody = document.getElementById("sheetWeaponsTableBody");
  if (weaponsBody) {
    weaponsBody.addEventListener("input", (e) => {
      const input = e.target.closest("[data-field]");
      if (!input) return;
      const row = findSheetRow(sheetOv().weaponRows, input.closest("tr"));
      if (!row) return;
      row[input.getAttribute("data-field")] = input.value;
      row.edited = true;
      saveToLocalStorage();
    });
    weaponsBody.addEventListener("click", (e) => {
      const rollBtn = e.target.closest(".of-row-roll");
      if (rollBtn) {
        const tr = rollBtn.closest("tr");
        const row = findSheetRow(sheetOv().weaponRows, tr);
        if (row && row.name) rolarLinhaDeAtaque(row);
        return;
      }
      const delBtn = e.target.closest(".of-row-del");
      if (!delBtn) return;
      const tr = delBtn.closest("tr");
      const rows = sheetOv().weaponRows;
      const row = findSheetRow(rows, tr);
      if (!row) return;
      if (row.srcId) {
        showToast("Esta arma vem do criador — remova-a no Passo 5 para tirá-la da ficha.");
        return;
      }
      Object.assign(row, { name: "", atk: "", damage: "", notes: "" });
      row._dirty = true;
      renderOfWeaponsTable();
      saveToLocalStorage();
    });
  }

  // ---- Tabela de magias ----
  const spellsBody = document.getElementById("sheetSpellsTableBody");
  if (spellsBody) {
    const commit = (e) => {
      const input = e.target.closest("[data-field]");
      if (!input) return;
      const row = findSheetRow(sheetOv().spellRows, input.closest("tr"));
      if (!row) return;
      const f = input.getAttribute("data-field");
      row[f] = input.type === "checkbox" ? input.checked : input.value;
      row.edited = true;
      saveToLocalStorage();
    };
    spellsBody.addEventListener("input", commit);
    spellsBody.addEventListener("change", commit);
    spellsBody.addEventListener("click", (e) => {
      const delBtn = e.target.closest(".of-row-del");
      if (!delBtn) return;
      const row = findSheetRow(sheetOv().spellRows, delBtn.closest("tr"));
      if (!row) return;
      if (row.grantSrc && !character.spellsKnown.includes(row.spellId)) {
        showToast(`Esta magia vem de ${row.grantSrc} — mude a origem no Passo 3 para tirá-la da ficha.`);
        return;
      }
      // Magia do grimório sai da ficha despreparada, mas continua no grimório
      if (row.spellId && usaGrimorio() && (character.spellsPrepared || []).includes(row.spellId)) {
        alternarPreparo(row.spellId);
        renderSpellsCatalog();
        recalculateCharacter();
        return;
      }
      if (row.spellId) {
        character.spellsKnown = character.spellsKnown.filter(id => id !== row.spellId);
        renderSpellsCatalog();
        recalculateCharacter();
        return;
      }
      Object.assign(row, { level: "", name: "", time: "", range: "", c: false, r: false, m: false, notes: "" });
      _ofSpellsSig = null;
      renderOfSpellsTable();
      saveToLocalStorage();
    });
  }

  // ---- Espaços de magia ----
  const slotsGrid = document.getElementById("sheetSpellSlotsGrid");
  if (slotsGrid) {
    slotsGrid.addEventListener("input", (e) => {
      const t = e.target.closest("[data-slot-total]");
      if (!t) return;
      const lvl = t.getAttribute("data-slot-total");
      if (!sheetOv().slots) sheetOv().slots = {};
      sheetOv().slots[lvl] = { ...(sheetOv().slots[lvl] || {}), total: t.value };
      saveToLocalStorage();
    });
    slotsGrid.addEventListener("change", (e) => {
      const u = e.target.closest("[data-slot-used]");
      if (!u) return;
      const lvl = u.getAttribute("data-slot-used");
      const count = slotsGrid.querySelectorAll(`[data-slot-used="${lvl}"]:checked`).length;
      character.spellSlotsExpended[lvl] = count;
      saveToLocalStorage();
    });
  }

  // ---- Botões de adicionar linha ----
  const addWeapon = document.getElementById("btnAddSheetWeaponRow");
  if (addWeapon) addWeapon.addEventListener("click", () => {
    sheetOv().weaponRows.push({ uid: newRowUid(), name: "", atk: "", damage: "", notes: "" });
    _ofWeaponsSig = null;
    renderOfWeaponsTable();
    saveToLocalStorage();
  });

  const addSpell = document.getElementById("btnAddSheetSpellRow");
  if (addSpell) addSpell.addEventListener("click", () => {
    sheetOv().spellRows.push({ uid: newRowUid(), level: "", name: "", time: "", range: "", c: false, r: false, m: false, notes: "" });
    _ofSpellsSig = null;
    renderOfSpellsTable();
    saveToLocalStorage();
  });

  // ---- Recalcular campos (limpa overrides) ----
  const btnReset = document.getElementById("btnResetSheetOverrides");
  if (btnReset) btnReset.addEventListener("click", () => {
    if (!confirm("Isso descarta as edições feitas diretamente na ficha e volta a preencher tudo a partir do criador. Continuar?")) return;
    character.sheet = {};
    _ofWeaponsSig = null;
    _ofSpellsSig = null;
    recalculateCharacter();
    showToast("🔄 Campos da ficha recalculados a partir do criador.");
  });
}

/** Atributo com base, antecedente e talentos — tudo menos os itens mágicos */
function abilityScoreSemItens(abId) {
  let score = character.baseScores[abId] || 10;
  // Bônus do Antecedente 2024
  score += bonusDeAntecedente(abId);
  // Bônus de Talentos Customizados (só os que estão no personagem)
  getSelectedCustomFeats().forEach(cf => { if (cf.abilityBonus === abId) score += 1; });
  // Bônus do atributo escolhido na caixa de escolhas de cada talento oficial
  score += getFeatAbilityBonus(abId);
  return score;
}

/** Valor de atributo atualmente exibido na ficha (base + bônus aplicados, itens inclusos) */
function getDisplayedAbilityScore(abId) {
  return efeitoDeItensNoAtributo(abId, abilityScoreSemItens(abId)).depois;
}

function findSheetRow(rows, tr) {
  if (!tr || !Array.isArray(rows)) return null;
  return rows.find(r => r.uid === tr.getAttribute("data-uid")) || null;
}

function bindSheetMirror(id, evt, apply) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener(evt, () => { apply(el.value); saveToLocalStorage(); });
}

function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v;
}

/**
 * Renderiza Salvaguardas da Morte
 */
function renderDeathSaves() {
  ["1", "2", "3"].forEach(i => {
    const succ = document.getElementById(`ds_succ_${i}`);
    const fail = document.getElementById(`ds_fail_${i}`);
    if (succ) succ.checked = !!character.deathSaves[`succ${i}`];
    if (fail) fail.checked = !!character.deathSaves[`fail${i}`];
  });
}

/**
 * Rolador de Dados Interativo com Toast
 */
function rollDiceCheck(label, modifier) {
  const d20 = Math.floor(Math.random() * 20) + 1;
  const total = d20 + modifier;
  const modStr = modifier >= 0 ? `+${modifier}` : `${modifier}`;
  
  let tag = "";
  if (d20 === 20) tag = " 🌟 CRÍTICO!";
  else if (d20 === 1) tag = " 💀 FALHA CRÍTICA!";

  showToast(`🎯 <strong>${label}:</strong> d20(${d20}) ${modStr} = <strong>${total}</strong>${tag}`);
}

/**
 * Lê uma expressão de dados: "2d6+3", "d20", "1d8+1d6-2", "4d6 + 2".
 *
 * Devolve os termos separados para o resultado poder mostrar cada dado, que é o
 * que se confere na mesa — só o total não deixa ninguém checar a rolagem.
 * Devolve null se a expressão não fizer sentido.
 */
function parseDiceExpression(texto) {
  const limpo = String(texto || "").replace(/\s+/g, "").toLowerCase();
  if (!limpo) return null;
  // cada termo é "+2d6", "-d8" ou "+3"; o primeiro pode vir sem sinal
  const termos = limpo.match(/[+-]?(\d*d\d+|\d+)/g);
  if (!termos || termos.join("") !== limpo) return null;

  const dados = [];
  let fixo = 0;
  for (const t of termos) {
    const sinal = t.startsWith("-") ? -1 : 1;
    const corpo = t.replace(/^[+-]/, "");
    const m = corpo.match(/^(\d*)d(\d+)$/);
    if (m) {
      const qtd = m[1] === "" ? 1 : parseInt(m[1], 10);
      const faces = parseInt(m[2], 10);
      if (qtd < 1 || qtd > 100 || faces < 2 || faces > 1000) return null;
      dados.push({ qtd, faces, sinal });
    } else {
      fixo += sinal * parseInt(corpo, 10);
    }
  }
  if (!dados.length && !fixo) return null;
  return { dados, fixo };
}

/**
 * Rola a expressão e devolve o total com o detalhe de cada dado.
 */
function rollDiceExpression(texto) {
  const exp = parseDiceExpression(texto);
  if (!exp) return null;
  let total = exp.fixo;
  const partes = [];
  for (const d of exp.dados) {
    const valores = [];
    for (let i = 0; i < d.qtd; i++) {
      const v = Math.floor(Math.random() * d.faces) + 1;
      valores.push(v);
      total += d.sinal * v;
    }
    partes.push(`${d.sinal < 0 ? "−" : ""}${d.qtd}d${d.faces} [${valores.join(", ")}]`);
  }
  if (exp.fixo) partes.push(`${exp.fixo > 0 ? "+" : "−"}${Math.abs(exp.fixo)}`);
  // d20 sozinho ainda merece o destaque de crítico
  const soUmD20 = exp.dados.length === 1 && exp.dados[0].qtd === 1 && exp.dados[0].faces === 20;
  const bruto = soUmD20 ? total - exp.fixo : null;
  return {
    total,
    detalhe: partes.join(" "),
    tag: bruto === 20 ? " 🌟 CRÍTICO!" : bruto === 1 ? " 💀 FALHA CRÍTICA!" : ""
  };
}

function rollAttackAndDamage(weaponName, atkBonus, dmgFormula, dmgBonus, dmgType) {
  const d20 = Math.floor(Math.random() * 20) + 1;
  const atkTotal = d20 + atkBonus;
  const atkStr = atkBonus >= 0 ? `+${atkBonus}` : `${atkBonus}`;

  const match = dmgFormula.match(/(\d+)d(\d+)/);
  let dmgRollSum = 0;
  if (match) {
    const count = parseInt(match[1]);
    const sides = parseInt(match[2]);
    for (let i = 0; i < count; i++) {
      dmgRollSum += Math.floor(Math.random() * sides) + 1;
    }
  } else {
    dmgRollSum = parseInt(dmgFormula) || 4;
  }

  const finalDmg = Math.max(1, dmgRollSum + dmgBonus);
  const dmgBonusStr = dmgBonus !== 0 ? (dmgBonus >= 0 ? `+${dmgBonus}` : `${dmgBonus}`) : '';

  showToast(`⚔️ <strong>Ataque (${weaponName}):</strong> d20(${d20}) ${atkStr} = <strong>${atkTotal}</strong><br>💥 <strong>Dano:</strong> [${dmgFormula}](${dmgRollSum}) ${dmgBonusStr} = <strong>${finalDmg} ${dmgType}</strong>`);
}

/**
 * Exibe notificação Toast
 */
function showToast(msg) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = msg;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(50px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Vincula todos os eventos de formulários, botões e navegação
 */
function bindEvents() {
  // Alternador de Modo do Aplicativo: Assistente, Ficha Online e Ficha Editável
  document.querySelectorAll("#appModeTabs .app-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => trocarModoDoApp(btn.getAttribute("data-mode")));
  });

  bindCampanha();

  // Zoom da ficha (barra de ferramentas da ficha)
  const zoomIn = document.getElementById("btnSheetZoomIn");
  const zoomOut = document.getElementById("btnSheetZoomOut");
  const zoomFit = document.getElementById("btnSheetZoomFit");
  if (zoomIn) zoomIn.addEventListener("click", () => changeSheetZoom(0.15));
  if (zoomOut) zoomOut.addEventListener("click", () => changeSheetZoom(-0.15));
  if (zoomFit) zoomFit.addEventListener("click", () => changeSheetZoom(null));

  const btnAba = document.getElementById("btnOpenSheetTab");
  if (btnAba) btnAba.addEventListener("click", abrirFichaEmOutraAba);

  // Navegação do Wizard (Passos 1 a 6)
  const wizardTabs = document.querySelectorAll(".step-tab-btn");
  wizardTabs.forEach(btn => {
    btn.addEventListener("click", () => {
      const step = btn.getAttribute("data-step");
      setWizardStep(parseInt(step));
    });
  });

  document.getElementById("btnPrevStep").addEventListener("click", () => {
    const currentStep = parseInt(document.querySelector(".step-tab-btn.active").getAttribute("data-step"));
    if (currentStep > 1) setWizardStep(currentStep - 1);
  });

  document.getElementById("btnNextStep").addEventListener("click", () => {
    const currentStep = passoAtualDoWizard();
    avancarPassoComAviso(currentStep < 6 ? currentStep + 1 : finalizarAssistente);
  });

  // Caixa de pendências: ajustar (fica no passo) ou continuar assim
  const modalPend = document.getElementById("pendingStepModal");
  if (modalPend) {
    document.getElementById("btnPendingContinue").addEventListener("click", () => {
      const seguir = _pendenciaAoContinuar;
      fecharModalPendencias();
      if (seguir) seguir();
    });
    document.getElementById("btnPendingAdjust").addEventListener("click", fecharModalPendencias);
    document.getElementById("closePendingStepModal").addEventListener("click", fecharModalPendencias);
    // Clique no fundo escuro e Esc equivalem a "Ajustar": na dúvida, fica.
    modalPend.addEventListener("click", (e) => { if (e.target === modalPend) fecharModalPendencias(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalPend.classList.contains("active")) fecharModalPendencias();
    });
  }

  // As duas páginas ficam abertas, uma embaixo da outra. Os botões deixaram de
  // trocar de página e passaram a ligar e desligar cada uma — dá para ver as
  // duas ao mesmo tempo ou esconder a que não interessa agora.
  const pageTabs = document.querySelectorAll(".page-tab-btn");
  pageTabs.forEach(btn => {
    btn.addEventListener("click", () => {
      const page = btn.getAttribute("data-page");
      const alvo = document.getElementById(`sheetPage${page}`);
      if (!alvo) return;

      const visiveis = [...document.querySelectorAll(".sheet-page.active-page")];
      const ligada = alvo.classList.contains("active-page");
      // esconder a última visível deixaria o painel vazio sem motivo
      if (ligada && visiveis.length === 1) {
        showToast("Deixe ao menos uma página visível.");
        return;
      }

      alvo.classList.toggle("active-page", !ligada);
      btn.classList.toggle("active", !ligada);
      btn.setAttribute("aria-pressed", String(!ligada));
      fitSheetToViewport();
    });
    btn.setAttribute("aria-pressed", String(btn.classList.contains("active")));
  });

  // Ficha oficial editável (2 páginas): todos os campos, tabelas e marcações
  bindOfficialSheetEvents();

  // Inputs Básicos (Passo 1 do Wizard)
  document.getElementById("inputCharName").addEventListener("input", (e) => {
    character.name = e.target.value;
    recalculateCharacter();
  });

  document.getElementById("inputPlayerName").addEventListener("input", (e) => {
    character.playerName = e.target.value;
    recalculateCharacter();
  });

  // Tendência: sem este ouvinte a escolha ficava só na tela — não ia para a
  // ficha, para o salvamento, para o JSON exportado nem para o PDF.
  document.getElementById("selectAlignment").addEventListener("change", (e) => {
    character.alignment = e.target.value;
    recalculateCharacter();
    saveToLocalStorage();
  });

  document.getElementById("selectClass1").addEventListener("change", (e) => {
    character.class1 = e.target.value;
    updateCustomOriginPanels();
    updateSubclassesDropdown();
    updateSkillsSelector();
    renderSpellsCatalog();
    recalculateCharacter();
  });

  document.getElementById("selectLevel1").addEventListener("change", (e) => {
    character.level1 = parseInt(e.target.value);
    updateCustomOriginPanels();
    updateSubclassesDropdown();
    renderSpellsCatalog();
    recalculateCharacter();
  });

  // Botões "+" e "−" de nível. Reaproveitam o próprio <select>: mudam o valor
  // e disparam o "change" que já existe, para não haver dois caminhos
  // diferentes para a mesma mudança.
  document.querySelectorAll(".level-step-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const passo = parseInt(btn.getAttribute("data-level-step"), 10);
      const alvo = btn.getAttribute("data-level-target");
      const select = document.getElementById(`selectLevel${alvo}`);
      if (!select) return;

      const atual = parseInt(select.value, 10) || 1;
      const novo = atual + passo;
      const existe = [...select.options].some(o => parseInt(o.value, 10) === novo);
      if (!existe) {
        showToast(passo > 0 ? "Já está no nível máximo (20)." : "O nível mínimo é 1.");
        return;
      }

      select.value = String(novo);
      select.dispatchEvent(new Event("change", { bubbles: true }));
      showToast(passo > 0 ? `⬆️ Nível ${novo}` : `Nível ${novo}`);
    });
  });

  document.getElementById("selectMulticlass").addEventListener("change", (e) => {
    character.class2 = e.target.value;
    const row = document.getElementById("multiclassLevelRow");
    row.style.display = character.class2 !== "none" ? "grid" : "none";
    updateCustomOriginPanels();
    updateSubclassesDropdown();
    updateFeatsList();
    renderSpellsCatalog();
    recalculateCharacter();
  });

  document.getElementById("selectLevel2").addEventListener("change", (e) => {
    character.level2 = parseInt(e.target.value);
    updateCustomOriginPanels();
    updateSubclassesDropdown();
    updateFeatsList();
    renderSpellsCatalog();
    recalculateCharacter();
  });

  document.getElementById("selectSpecies").addEventListener("change", (e) => {
    character.species = e.target.value;
    // Sair do Humano descarta o talento extra: ele vem do traço Versátil e não
    // teria de onde vir em outra espécie.
    if (character.species !== "human") character.humanOriginFeat = "none";
    updateCustomOriginPanels();
    updateLineagesDropdown();
    renderHumanOriginFeat();
    updateFeatsList();
    recalculateCharacter();
  });

  const selHumanFeat = document.getElementById("selectHumanOriginFeat");
  if (selHumanFeat) {
    selHumanFeat.addEventListener("change", (e) => {
      character.humanOriginFeat = e.target.value;
      renderHumanOriginFeat();
      updateFeatsList();
      renderSpellsCatalog();
      recalculateCharacter();
    });
  }

  // ---- Modo de Pontos de Vida (Passo 2) ----
  const selHpMode = document.getElementById("selectHpMode");
  if (selHpMode) {
    selHpMode.addEventListener("change", (e) => {
      character.hpMode = e.target.value;
      renderHpPorNivel();
      recalculateCharacter();
    });
  }

  const gradeHp = document.getElementById("hpPorNivelGrid");
  if (gradeHp) {
    gradeHp.addEventListener("input", (e) => {
      const campo = e.target;
      if (!campo.classList || !campo.classList.contains("hp-nivel-input")) return;

      const nivel = campo.getAttribute("data-nivel");
      const bruto = campo.value.trim();
      if (!character.hpRolls) character.hpRolls = {};

      if (bruto === "") delete character.hpRolls[nivel];
      else {
        const teto = parseInt(campo.getAttribute("max"), 10) || 12;
        character.hpRolls[nivel] = Math.min(teto, Math.max(1, parseInt(bruto, 10) || 1));
      }
      recalculateCharacter();
    });
  }

  document.getElementById("selectLineage").addEventListener("change", (e) => {
    character.lineage = e.target.value;
    renderSpeciesBackgroundSummary();
    recalculateCharacter();
  });

  document.getElementById("selectBackground").addEventListener("change", (e) => {
    character.background = e.target.value;
    // Escolhas do antecedente anterior não valem para o novo
    character.backgroundSkills = [];
    character.backgroundFeat = "none";
    // Antecedente com lista própria ("Sobrevivente ou um Dom Sombrio") já
    // começa no talento sugerido pelo livro; o jogador troca se quiser.
    const novoBg = DND5E_DATA.backgrounds.find(b => b.id === character.background);
    if (novoBg && novoBg.featChoice && novoBg.featOptions && novoBg.featOptions.includes(novoBg.feat)) {
      character.backgroundFeat = novoBg.feat;
    }
    initCustomBackgroundPanel();
    updateBackgroundBonusSelectors();
    renderBackgroundChoices();
    renderSpeciesBackgroundSummary();
    updateSkillsSelector();
    renderHumanOriginFeat();
    updateFeatsList();
    recalculateCharacter();
  });

  bindCustomOriginPanels();

  // Painel de Antecedente Personalizado (Passo 1)
  const bindCustomBg = (id, evt, handler) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(evt, handler);
  };

  bindCustomBg("selectCustomBgBonusMode", "change", (e) => {
    character.backgroundBonusMode = e.target.value;
    character.customBg.bonusMode = e.target.value;
    initCustomBackgroundPanel();
    updateBackgroundBonusSelectors();
    recalculateCharacter();
  });

  [["selectCustomBgAttr1", "primary"], ["selectCustomBgAttr2", "secondary"], ["selectCustomBgAttr3", "tertiary"]].forEach(([id, key]) => {
    bindCustomBg(id, "change", (e) => {
      character.backgroundBonuses[key] = e.target.value;
      // Remonta os dois painéis para o atributo escolhido sair das outras listas
      initCustomBackgroundPanel();
      updateBackgroundBonusSelectors();
      renderSpeciesBackgroundSummary();
      recalculateCharacter();
    });
  });

  bindCustomBg("inputCustomBgName", "input", (e) => {
    character.customBg.name = e.target.value;
    // O nome aparece no select do Passo 1, no resumo, na lista de talentos e no
    // campo Origem da ficha — todos passam por getBackgroundLabel().
    const label = getBackgroundLabel({ isCustom: true });
    const opt = document.querySelector('#selectBackground option[value="custom"]');
    if (opt) opt.textContent = `⭐ ${label}`;
    const originTag = document.querySelector("#featsContainer .tag-origin");
    if (originTag) originTag.textContent = `Origem • ${label}`;
    renderSpeciesBackgroundSummary();
    recalculateCharacter();
  });

  bindCustomBg("selectCustomBgFeat", "change", (e) => {
    character.customBg.feat = e.target.value;
    updateCustomBgFeatPreview();
    renderSpeciesBackgroundSummary();
    updateFeatsList();
    recalculateCharacter();
  });

  bindCustomBg("selectCustomBgSkill1", "change", (e) => {
    character.customBg.skill1 = e.target.value;
    updateSkillsSelector();
    recalculateCharacter();
  });

  bindCustomBg("selectCustomBgSkill2", "change", (e) => {
    character.customBg.skill2 = e.target.value;
    updateSkillsSelector();
    recalculateCharacter();
  });

  bindCustomBg("selectCustomBgTool", "change", (e) => {
    character.customBg.tool = e.target.value;
    const groupToolOther = document.getElementById("groupCustomBgToolOther");
    if (groupToolOther) groupToolOther.style.display = e.target.value === "custom" ? "block" : "none";
    recalculateCharacter();
  });

  bindCustomBg("inputCustomBgToolOther", "input", (e) => {
    character.customBg.toolCustom = e.target.value;
    recalculateCharacter();
  });

  bindCustomBg("inputCustomLanguagesExtra", "input", (e) => {
    character.customLanguages = e.target.value;
    recalculateCharacter();
  });

  // Modos de Atributos (Passo 2)
  document.querySelectorAll(".ability-mode-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".ability-mode-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      character.abilityMode = btn.getAttribute("data-mode");

      const rollSec = document.getElementById("rollDiceSection");
      rollSec.style.display = character.abilityMode === "roll" ? "block" : "none";

      if (character.abilityMode === "standard") {
        character.baseScores = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
      } else if (character.abilityMode === "pointbuy") {
        character.baseScores = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
      }

      renderAbilityInputs();
      recalculateCharacter();
    });
  });

  document.getElementById("btnRollAllStats").addEventListener("click", roll4d6Stats);

  // Subclasse (Passo 3)
  [1, 2].forEach(slot => {
    const sel = document.getElementById(`selectSubclass${slot}`);
    if (!sel) return;
    sel.addEventListener("change", (e) => {
      character[`subclass${slot}`] = e.target.value;
      _ofSpellsSig = null;
      preencherSubclasse(slot);
      updateFeatsList();
      renderSpellsCatalog();
      recalculateCharacter();
    });
  });

  // Filtros de Magias (Passo 4)
  const spellFilterClass = document.getElementById("spellFilterClass");
  if (spellFilterClass) spellFilterClass.addEventListener("change", renderSpellsCatalog);

  const spellFilterLevel = document.getElementById("spellFilterLevel");
  if (spellFilterLevel) spellFilterLevel.addEventListener("change", renderSpellsCatalog);

  const spellFilterSchool = document.getElementById("spellFilterSchool");
  if (spellFilterSchool) spellFilterSchool.addEventListener("change", renderSpellsCatalog);

  const spellFilterSelected = document.getElementById("spellFilterSelected");
  if (spellFilterSelected) spellFilterSelected.addEventListener("click", () => {
    const ligado = spellFilterSelected.getAttribute("aria-pressed") === "true";
    spellFilterSelected.setAttribute("aria-pressed", ligado ? "false" : "true");
    renderSpellsCatalog();
  });

  const spellSearchInput = document.getElementById("spellSearchInput");
  if (spellSearchInput) spellSearchInput.addEventListener("input", renderSpellsCatalog);

  // Equipamentos (Passo 5)
  document.getElementById("selectEquippedArmor").addEventListener("change", (e) => {
    character.equippedArmor = e.target.value;
    recalculateCharacter();
  });

  document.getElementById("selectEquippedShield").addEventListener("change", (e) => {
    character.equippedShield = e.target.value;
    recalculateCharacter();
  });

  const listaArmas = document.getElementById("weaponSlots");
  if (listaArmas) {
    listaArmas.addEventListener("change", (e) => {
      const sel = e.target.closest(".weapon-slot-select");
      if (!sel) return;
      const i = Number(sel.getAttribute("data-slot"));
      const anterior = character.weapons[i];
      character.weapons[i] = sel.value;
      const nomeDe = (id) => {
        const w = DND5E_DATA.weapons.find(x => x.id === id);
        return w ? w.name.split(" (")[0] : null;
      };
      const saiuNome = nomeDe(anterior), entrouNome = nomeDe(sel.value);
      if (saiuNome !== entrouNome) {
        logHpEvent("arma", entrouNome
          ? `Equipou ${entrouNome}${saiuNome ? ` no lugar de ${saiuNome}` : ""}`
          : `Desequipou ${saiuNome}`, character.currentHp || 0);
      }
      // trocar a arma do espaço solta a maestria que estava presa a ela
      if (anterior && anterior !== sel.value && !character.weapons.includes(anterior)) {
        character.activeMasteries = (character.activeMasteries || []).filter(w => w !== anterior);
      }
      renderWeaponSlots();
      recalculateCharacter();
    });

    listaArmas.addEventListener("click", (e) => {
      const btnMaestria = e.target.closest(".weapon-mastery-btn");
      if (btnMaestria) {
        toggleWeaponMastery(character.weapons[Number(btnMaestria.getAttribute("data-slot"))]);
        return;
      }
      const btnRemover = e.target.closest(".weapon-slot-remove");
      if (btnRemover) {
        const i = Number(btnRemover.getAttribute("data-slot"));
        const saiu = character.weapons[i];
        const wSaiu = DND5E_DATA.weapons.find(x => x.id === saiu);
        if (wSaiu) logHpEvent("arma", `Removeu ${wSaiu.name.split(" (")[0]}`, character.currentHp || 0);
        character.weapons.splice(i, 1);
        if (saiu && !character.weapons.includes(saiu)) {
          character.activeMasteries = (character.activeMasteries || []).filter(w => w !== saiu);
        }
        renderWeaponSlots();
        recalculateCharacter();
      }
    });
  }

  // ---- painel de Pontos de Vida ----
  const hpValor = () => {
    const el = document.getElementById("hpTrackerValor");
    const v = parseInt(el?.value, 10) || 0;
    if (el) el.value = "";
    return v;
  };
  const hpMaximo = () => parseInt(document.getElementById("sheetHpMax")?.value, 10) || 0;
  const hpDepois = () => { renderHpTracker(); recalculateCharacter(); saveToLocalStorage(); };

  const btnDano = document.getElementById("btnHpDano");
  if (btnDano) btnDano.addEventListener("click", () => { applyDamage(hpValor()); hpDepois(); });

  const btnCura = document.getElementById("btnHpCura");
  if (btnCura) btnCura.addEventListener("click", () => { applyHealing(hpValor(), hpMaximo()); hpDepois(); });

  const btnTemp = document.getElementById("btnHpTemp");
  if (btnTemp) btnTemp.addEventListener("click", () => { applyTempHp(hpValor()); hpDepois(); });

  // ---- usos de característica ----
  const listaUsos = document.getElementById("featureUsesList");
  if (listaUsos) listaUsos.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-uso]");
    if (!btn) return;
    changeFeatureUse(btn.getAttribute("data-uso"), Number(btn.getAttribute("data-delta")));
    renderFeatureUses(); renderHpLog(); recalculateCharacter(); saveToLocalStorage();
  });

  // ---- espaços de magia ----
  const painelEspacos = document.getElementById("spellSlotsPanel");
  if (painelEspacos) painelEspacos.addEventListener("click", (e) => {
    // Abrir uma origem ou uma descrição não muda nada do personagem: mexe só
    // no DOM e sai, sem o redesenho que fecharia o que acabou de abrir.
    if (toggleMagiaPainel(e)) return;

    const gratis = e.target.closest("[data-freecast]");
    if (gratis) {
      changeFreeCast(gratis.getAttribute("data-freecast"), Number(gratis.getAttribute("data-delta")));
      renderSpellSlots(); renderHpLog(); recalculateCharacter(); saveToLocalStorage();
      return;
    }

    const btn = e.target.closest("[data-slot]");
    if (!btn) return;
    changeSpellSlot(Number(btn.getAttribute("data-slot")), Number(btn.getAttribute("data-delta")));
    renderSpellSlots(); renderHpLog(); recalculateCharacter(); saveToLocalStorage();
  });

  // ---- condições ----
  const listaCond = document.getElementById("conditionsList");
  if (listaCond) listaCond.addEventListener("click", (e) => {
    const nivel = e.target.closest("[data-exaustao]");
    if (nivel) {
      changeExhaustion(Number(nivel.getAttribute("data-exaustao")));
      renderConditions(); recalculateCharacter(); saveToLocalStorage();
      return;
    }
    const info = e.target.closest("[data-cond-info]");
    if (info) {
      const c = DND5E_DATA.conditions.find(x => x.id === info.getAttribute("data-cond-info"));
      const box = document.getElementById("conditionsDetalhe");
      if (c && box) {
        const jaAberta = !box.hidden && box.dataset.cond === c.id;
        box.hidden = jaAberta;
        box.dataset.cond = c.id;
        box.innerHTML = conditionHtml(c);
      }
      return;
    }
    const btn = e.target.closest("[data-cond]");
    if (btn) {
      toggleCondition(btn.getAttribute("data-cond"));
      renderConditions(); renderHpLog(); recalculateCharacter(); saveToLocalStorage();
    }
  });

  const btnCurto = document.getElementById("btnDescansoCurto");
  if (btnCurto) btnCurto.addEventListener("click", () => { shortRest(); hpDepois(); });

  // Caneta do painel de vida. O botão mora dentro do <summary>, então precisa
  // barrar o clique: sem isso, abrir a edição fecharia o painel junto.
  // ---- Escolha das magias de ataque que entram na ficha ----
  const btnEscolherMagias = document.getElementById("btnEscolherMagiasAtaque");
  const modalMagias = document.getElementById("spellAttackPickModal");
  if (btnEscolherMagias && modalMagias) {
    btnEscolherMagias.addEventListener("click", abrirEscolhaDeMagiasDeAtaque);

    const fechar = () => modalMagias.classList.remove("active");
    document.getElementById("closeSpellAttackPickModal").addEventListener("click", fechar);

    document.getElementById("btnSpellAttackPickOk").addEventListener("click", () => {
      const marcadas = [...modalMagias.querySelectorAll("[data-pick]:checked")]
        .map(c => c.getAttribute("data-pick"));
      // Guarda a escolha inteira, mesmo além das vagas: se o jogador remover
      // uma arma depois, as magias que ele já tinha marcado entram sozinhas.
      sheetOv().spellAttackPicks = marcadas;
      fechar();
      recalculateCharacter();
      saveToLocalStorage();
      showToast(marcadas.length
        ? `✨ ${marcadas.length} magia(s) de ataque priorizada(s) na ficha.`
        : "Escolha limpa: o app volta a preencher as vagas na ordem da lista.");
    });

    document.getElementById("btnSpellAttackPickAuto").addEventListener("click", () => {
      sheetOv().spellAttackPicks = [];
      fechar();
      recalculateCharacter();
      saveToLocalStorage();
      showToast("O app volta a preencher as vagas na ordem da lista.");
    });

    modalMagias.addEventListener("click", (e) => { if (e.target === modalMagias) fechar(); });
  }

  const btnHpEditar = document.getElementById("btnHpEditar");
  if (btnHpEditar) {
    btnHpEditar.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      const painel = document.getElementById("hpTracker");
      if (painel) painel.open = true;   // editar de painel fechado seria às cegas
      _editandoPv = true;
      renderHpTracker();
    });
  }

  const btnLimpar = document.getElementById("btnHpLogLimpar");
  if (btnLimpar) btnLimpar.addEventListener("click", () => {
    character.hpLog = [];
    hpDepois();
    showToast("Histórico de vida limpo.");
  });

  const btnLongo = document.getElementById("btnDescansoLongo");
  if (btnLongo) btnLongo.addEventListener("click", () => { longRest(hpMaximo()); hpDepois(); });

  const listaDados = document.getElementById("hpTrackerDados");
  if (listaDados) listaDados.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gastar]");
    if (!btn) return;
    // O modificador vem da ficha, que já tem os bônus de espécie e talentos —
    // os baseScores são só o que o jogador digitou na compra por pontos.
    const conEl = document.querySelector('[data-ability-mod="con"]');
    const conMod = conEl ? (parseInt(conEl.value, 10) || 0)
                         : Math.floor(((character.baseScores?.con || 10) - 10) / 2);
    spendHitDie(btn.getAttribute("data-gastar"), hpMaximo(), conMod);
    hpDepois();
  });

  const btnAddArma = document.getElementById("btnAddWeaponSlot");
  if (btnAddArma) btnAddArma.addEventListener("click", () => {
    character.weapons.push("none");
    renderWeaponSlots();
    recalculateCharacter();
  });

  document.getElementById("textInventory").addEventListener("input", (e) => {
    character.inventory = e.target.value;
    recalculateCharacter();
  });

  document.getElementById("inputGoldPO").addEventListener("input", (e) => {
    character.coins.po = parseInt(e.target.value) || 0;
    recalculateCharacter();
  });
  document.getElementById("inputSilverPP").addEventListener("input", (e) => {
    character.coins.pp = parseInt(e.target.value) || 0;
    recalculateCharacter();
  });
  document.getElementById("inputCopperPC").addEventListener("input", (e) => {
    character.coins.pc = parseInt(e.target.value) || 0;
    recalculateCharacter();
  });

  // Biografia (Passo 6)
  ["Age", "Height", "Weight", "Eyes", "Skin", "Hair"].forEach(f => {
    document.getElementById(`input${f}`).addEventListener("input", (e) => {
      character.bio[f.toLowerCase()] = e.target.value;
      recalculateCharacter();
    });
  });

  ["Personality", "Ideals", "Bonds", "Flaws", "Backstory"].forEach(f => {
    document.getElementById(`text${f}`).addEventListener("input", (e) => {
      character.bio[f.toLowerCase()] = e.target.value;
      recalculateCharacter();
    });
  });

  // Botões do Cabeçalho e Ações Globais
  document.getElementById("btnNewChar").addEventListener("click", resetCharacter);
  document.getElementById("btnRandomChar").addEventListener("click", generateRandomCharacter);
  const btnRestore = document.getElementById("btnRestoreSession");
  if (btnRestore) btnRestore.addEventListener("click", restoreCachedSession);
  document.getElementById("btnExportJson").addEventListener("click", exportCharacterJson);
  document.getElementById("inputImportJson").addEventListener("change", importCharacterJson);
  // "Imprimir / PDF" é ligado em pdf-export.js: ele gera a ficha oficial preenchida
  // e abre a impressão dela, em vez de imprimir o HTML da tela.
  // Salvar do cabeçalho. O ouvinte tinha saído junto com os botões de d20 fixo
  // que o rolador abaixo substituiu, e o botão ficou na tela sem fazer nada.
  const btnQuickSave = document.getElementById("btnQuickSave");
  if (btnQuickSave) btnQuickSave.addEventListener("click", () => {
    saveToLocalStorage(true);
    renderSavedCharsList();
    showToast("💾 Ficha salva no navegador!");
  });

  // Rolador de expressão: "2d6+3", "d20", "4d6-1". Substituiu os dois botões
  // de d20 fixo — na mesa se rola de tudo, não só d20.
  const rolarExpressao = (origem) => {
    const el = document.getElementById(origem);
    const texto = (el?.value || "").trim() || "1d20";
    const r = rollDiceExpression(texto);
    if (!r) {
      showToast(`⚠️ Não entendi "${texto}". Use algo como 2d6+3, d20 ou 1d8-1.`);
      return;
    }
    // O texto vem do campo, então é escapado antes de virar HTML no histórico
    const expEscapada = texto.replace(/[&<>"]/g, ch =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
    logHpEvent("rolagem", `${expEscapada}: ${r.detalhe} = <strong>${r.total}</strong>${r.tag}`,
               character.currentHp || 0);
    renderHpLog();
    saveToLocalStorage();
    showToast(`🎲 <strong>${texto}:</strong> ${r.detalhe} = <strong>${r.total}</strong>${r.tag}`);
  };
  const inputDados = document.getElementById("diceInputGlobal");
  if (inputDados) inputDados.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); rolarExpressao("diceInputGlobal"); }
  });

  const btnRolarGlobal = document.getElementById("btnRollDiceGlobal");
  if (btnRolarGlobal) btnRolarGlobal.addEventListener("click", () => rolarExpressao("diceInputGlobal"));

  // Modal: Magia Personalizada
  const customSpellModal = document.getElementById("customSpellModal");
  const btnAddCustomSpell = document.getElementById("btnAddCustomSpellModalBtn");
  if (customSpellModal && btnAddCustomSpell) {
    const fecharMagia = () => customSpellModal.classList.remove("active");

    btnAddCustomSpell.addEventListener("click", () => {
      renderCustomSpellClassesGrid();
      renderSuggestionChips("customSpellDescSuggestions", "customSpellDesc", SUGESTOES_DESC_MAGIA);
      customSpellModal.classList.add("active");
      document.getElementById("customSpellName").focus();
    });
    document.getElementById("closeCustomSpellModal").addEventListener("click", fecharMagia);
    document.getElementById("btnCancelCustomSpell").addEventListener("click", fecharMagia);

    document.getElementById("customSpellForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (id) => (document.getElementById(id).value || "").trim();
      const name = val("customSpellName");
      const desc = val("customSpellDesc");
      if (!name || !desc) return;

      const classes = [...document.querySelectorAll("#customSpellClassesGrid input:checked")].map(i => i.value);

      character.customSpells.push({
        id: "customspell_" + Date.now(),
        isCustom: true,
        name,
        level: parseInt(document.getElementById("customSpellLevel").value, 10),
        school: document.getElementById("customSpellSchool").value,
        time: val("customSpellTime"),
        range: val("customSpellRange"),
        components: val("customSpellComponents"),
        duration: val("customSpellDuration"),
        classes,
        desc
      });

      fecharMagia();
      document.getElementById("customSpellForm").reset();
      document.getElementById("customSpellClassesGrid").innerHTML = "";
      syncCustomSpellsIntoCatalog();
      renderSpellsCatalog();
      // As caixas de escolha de magia dos talentos (Iniciado em Magia, Tocado
      // pelas Fadas...) montam as opções a partir do catálogo: sem redesenhar,
      // a magia nova só apareceria lá na próxima vez que a lista fosse montada.
      updateFeatsList();
      recalculateCharacter();
      showToast(`✨ Magia personalizada "${name}" criada! Use "Adicionar" para levá-la à ficha.`);
    });
  }

  // Modal: Talento Customizado
  const customFeatModal = document.getElementById("customFeatModal");
  document.getElementById("btnAddCustomFeatModalBtn").addEventListener("click", () => {
    customFeatModal.classList.add("active");
  });
  document.getElementById("closeCustomFeatModal").addEventListener("click", () => {
    customFeatModal.classList.remove("active");
  });
  document.getElementById("btnCancelCustomFeat").addEventListener("click", () => {
    customFeatModal.classList.remove("active");
  });

  document.getElementById("customFeatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("customFeatName").value.trim();
    const type = document.getElementById("customFeatType").value;
    const abilityBonus = document.getElementById("customFeatAbilityBonus").value;
    const desc = document.getElementById("customFeatDesc").value.trim();

    if (name && desc) {
      const idNovo = "custom_" + Date.now();
      character.customFeats.push({ id: idNovo, name, type, abilityBonus, desc });
      // Quem acabou de criar o talento quer usá-lo: entra já marcado, e a caixa
      // de seleção na lista serve para tirar depois, se for o caso.
      if (!character.selectedFeats.includes(idNovo)) character.selectedFeats.push(idNovo);
      customFeatModal.classList.remove("active");
      document.getElementById("customFeatForm").reset();
      updateFeatsList();
      recalculateCharacter();
      showToast(`✨ Talento personalizado "${name}" adicionado!`);
    }
  });

  // Modal: Item Customizado
  const customItemModal = document.getElementById("customItemModal");
  const btnAddCustomItem = document.getElementById("btnAddCustomItemModalBtn");
  if (btnAddCustomItem) {
    btnAddCustomItem.addEventListener("click", () => openCustomItemModal(null));
  }
  setupItemBonusEditor();
  setupMagicCatalog();
  document.getElementById("closeCustomItemModal").addEventListener("click", () => {
    customItemModal.classList.remove("active");
  });
  document.getElementById("btnCancelCustomItem").addEventListener("click", () => {
    customItemModal.classList.remove("active");
  });

  const selectCustomItemType = document.getElementById("customItemType");
  const weaponFields = document.getElementById("customItemWeaponFields");
  const protectionFields = document.getElementById("customItemProtectionFields");

  selectCustomItemType.addEventListener("change", (e) => {
    const t = e.target.value;
    weaponFields.style.display = t === "weapon" ? "grid" : "none";
    protectionFields.style.display = (t === "armor" || t === "shield" || t === "ring" || t === "wondrous") ? "grid" : "none";
    atualizarBonusDetectado();
  });

  document.getElementById("customItemForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("customItemName").value.trim();
    const type = document.getElementById("customItemType").value;
    const damage = document.getElementById("customItemDamage").value.trim();
    const damageType = document.getElementById("customItemDamageType").value;
    const mastery = document.getElementById("customItemMastery").value.trim();
    const acBonus = parseInt(document.getElementById("customItemAcBonus").value) || 0;
    const attunement = document.getElementById("customItemAttunement").value;
    const weight = document.getElementById("customItemWeight").value.trim();
    const cost = document.getElementById("customItemCost").value.trim();
    const desc = document.getElementById("customItemDesc").value.trim();
    const equipped = document.getElementById("customItemEquipNow").checked;

    if (name) {
      const bonuses = _itemBonusDraft
        .filter(b => b.target && (String(b.atk || "").trim() || String(b.dmg || "").trim()))
        .map(b => ({ target: b.target,
                     ref: b.target === "weapon" || ITEM_BONUS_DE_ATRIBUTO.includes(b.target) ? b.ref : undefined,
                     max: b.target === "ability" && b.max ? b.max : undefined,
                     atk: String(b.atk || "").trim(), dmg: String(b.dmg || "").trim() }));
      const slot = document.getElementById("customItemSlot").value;
      const baseWeapon = type === "weapon" ? document.getElementById("customItemBaseWeapon").value : "";
      const charges = Math.max(0, parseInt(document.getElementById("customItemCharges").value, 10) || 0) || "";
      const chargeRecovery = document.getElementById("customItemChargeRecovery").value;
      const chargeRegain = document.getElementById("customItemChargeRegain").value.trim();
      const dados = { name, type, damage, damageType, mastery, acBonus, attunement, weight, cost, desc, equipped, bonuses, slot, baseWeapon,
                      charges, chargeRecovery, chargeRegain };
      const editando = _editingItemId && character.customItems.find(i => i.id === _editingItemId);
      if (editando) Object.assign(editando, dados, _itemCatalogMeta);
      else {
        const novo = { id: "item_" + Date.now(), ...dados, ..._itemCatalogMeta };
        // Item novo que pede Sintonização já entra sintonizado, se couber
        if (itemRequerSintonia(novo)) novo.attuned = equipped && itensSintonizados().length < LIMITE_DE_SINTONIA;
        character.customItems.push(novo);
        if (itemRequerSintonia(novo) && equipped && !novo.attuned) {
          showToast(`⚠️ Já há ${LIMITE_DE_SINTONIA} itens sintonizados: "${name}" ficou sem sintonizar.`);
        }
      }
      _itemCatalogMeta = {};

      customItemModal.classList.remove("active");
      document.getElementById("customItemForm").reset();
      _editingItemId = null;
      renderCustomItemsList();
      recalculateCharacter();
      showToast(editando ? `🛡️ Item "${name}" atualizado!` : `🛡️ Item customizado "${name}" criado com sucesso!`);
    }
  });

  setupTempAtkMods();
  setupFichaOnline();

  // Modal: Ataque Personalizado na Ficha
  const customAttackModal = document.getElementById("customAttackModal");
  const btnAddSheetAttack = document.getElementById("btnAddSheetAttackRowBtn");
  if (btnAddSheetAttack) {
    btnAddSheetAttack.addEventListener("click", () => {
      customAttackModal.classList.add("active");
    });
  }
  document.getElementById("closeCustomAttackModal").addEventListener("click", () => {
    customAttackModal.classList.remove("active");
  });
  document.getElementById("btnCancelCustomAttack").addEventListener("click", () => {
    customAttackModal.classList.remove("active");
  });

  document.getElementById("customAttackForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("customAtkName").value.trim();
    const bonus = document.getElementById("customAtkBonus").value.trim();
    const damage = document.getElementById("customAtkDamage").value.trim();

    if (name) {
      character.customAttacks.push({
        id: "atk_" + Date.now(),
        name,
        bonus,
        damage
      });
      customAttackModal.classList.remove("active");
      document.getElementById("customAttackForm").reset();
      recalculateCharacter();
      showToast(`⚔️ Ataque "${name}" adicionado à ficha!`);
    }
  });

  // Modal: Característica Personalizada na Ficha
  const customFeatureModal = document.getElementById("customFeatureModal");
  const btnAddSheetFeature = document.getElementById("btnAddSheetFeatureBtn");
  if (btnAddSheetFeature) {
    btnAddSheetFeature.addEventListener("click", () => {
      customFeatureModal.classList.add("active");
    });
  }
  document.getElementById("closeCustomFeatureModal").addEventListener("click", () => {
    customFeatureModal.classList.remove("active");
  });
  document.getElementById("btnCancelCustomFeature").addEventListener("click", () => {
    customFeatureModal.classList.remove("active");
  });

  document.getElementById("customFeatureForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("customFeatureTitle").value.trim();
    const desc = document.getElementById("customFeatureDesc").value.trim();

    if (title) {
      character.customFeatures.push({
        id: "feat_" + Date.now(),
        title,
        desc
      });
      customFeatureModal.classList.remove("active");
      document.getElementById("customFeatureForm").reset();
      recalculateCharacter();
      showToast(`📜 Característica "${title}" adicionada à ficha!`);
    }
  });

  // Gerenciador de Fichas Salvas
  const manageModal = document.getElementById("manageCharsModal");
  document.getElementById("btnManageChars").addEventListener("click", () => {
    renderSavedCharsList();
    manageModal.classList.add("active");
    if (typeof sincronizarFichasJogadorComDrive === "function" && window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
      sincronizarFichasJogadorComDrive(true);
    }
  });
  document.getElementById("closeManageCharsModal").addEventListener("click", () => {
    manageModal.classList.remove("active");
  });
  document.getElementById("btnCloseSavedChars").addEventListener("click", () => {
    manageModal.classList.remove("active");
  });
  document.getElementById("btnSaveCurrentChar").addEventListener("click", () => {
    saveToLocalStorage(true);
    renderSavedCharsList();
    showToast("💾 Ficha salva com sucesso no navegador!");
  });
  const btnDupCurrent = document.getElementById("btnDuplicateCurrentChar");
  if (btnDupCurrent) {
    btnDupCurrent.addEventListener("click", () => {
      if (typeof duplicarFichaParaSalvos === "function") {
        duplicarFichaParaSalvos(character, true);
      }
    });
  }
}

/**
 * Leva a tela ao começo do passo recém-aberto.
 *
 * Sem isso, quem clicava em "Próximo" no fim de um passo continuava com a
 * página rolada: o passo novo aparecia já no meio (ou no fim, quando é mais
 * curto que o anterior), como se tivesse carregado de baixo para cima. A
 * rolagem é suave, menos para quem pediu menos animação no sistema.
 */
/**
 * Mede a trilha de passos e publica a altura em `--wizard-nav-h`.
 *
 * A trilha é fixa no topo; quem gruda embaixo dela (o cabeçalho de cada
 * círculo do catálogo) precisa saber dessa altura para não ficar escondido.
 * Ela muda com a largura da tela (no desktop os passos quebram em duas linhas).
 */
function ajustarAlturaDaNav() {
  const nav = document.getElementById("wizardNav");
  if (!nav) return;
  document.documentElement.style.setProperty("--wizard-nav-h", `${Math.round(nav.getBoundingClientRect().height)}px`);
  // Os avisos de pendência mudam a altura sem redimensionar a janela:
  // o observador remede sempre que a trilha cresce ou encolhe.
  if (!nav._observada && typeof ResizeObserver === "function") {
    nav._observada = true;
    new ResizeObserver(() => ajustarAlturaDaNav()).observe(nav);
  }
}

/**
 * Altera o passo ativo do Wizard
 */
function setWizardStep(stepNum, opcoes) {
  document.querySelectorAll(".step-tab-btn").forEach(btn => {
    btn.classList.toggle("active", parseInt(btn.getAttribute("data-step")) === stepNum);
  });
  document.querySelectorAll(".step-content").forEach(content => {
    content.classList.toggle("active", content.id === `step${stepNum}`);
  });

  document.getElementById("btnPrevStep").disabled = stepNum === 1;
  document.getElementById("btnNextStep").innerHTML = stepNum === 6 ? 'Finalizar <i class="fa-solid fa-check"></i>' : 'Próximo <i class="fa-solid fa-chevron-right"></i>';

  // Revalida o conteúdo dependente de classe/nível/antecedente ao entrar no passo
  if (stepNum === 3) {
    updateSubclassesDropdown();
    updateSkillsSelector();
    updateFeatsList();
  } else if (stepNum === 4) {
    renderSpellsCatalog();
  }

  // Foco no título do passo: leitor de tela anuncia onde parou, e o teclado
  // continua a navegação do começo do conteúdo, não de onde estava antes.
  const titulo = document.querySelector(`#step${stepNum} .section-title`);
  if (titulo) {
    titulo.setAttribute("tabindex", "-1");
    if (!opcoes || opcoes.foco !== false) titulo.focus({ preventScroll: true });
  }
  if (!opcoes || opcoes.rolar !== false) irParaOTopo();
}

/**
 * Reseta o personagem para o padrão
 */
function resetCharacter() {
  if (confirm("Deseja criar um novo personagem? As alterações não salvas serão perdidas.")) {
    _ofWeaponsSig = null;
    _ofSpellsSig = null;
    _ultimoMaxHp = null;
    character = createBlankCharacter();

    localStorage.removeItem("dnd55_active_character");
    hideSessionRestoreButton();
    syncWizardControls();
    populateDropdowns();
    renderAbilityInputs();
    renderSpellsCatalog();
    renderCustomItemsList();
    renderTempAtkModsList();
    updateFeatsList();
    renderDeathSaves();
    recalculateCharacter();
    showToast("✨ Ficha nova em branco — pode preencher do zero!");
  }
}

/** Um item qualquer da lista (ou undefined se vazia) */
function sortear(lista) {
  return lista.length ? lista[Math.floor(Math.random() * lista.length)] : undefined;
}

/** `n` itens diferentes da lista, em ordem aleatória */
function sortearVarios(lista, n) {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, Math.max(0, n));
}

/**
 * Preenche no personagem aleatório o que a classe pede para escolher: Estilo de
 * Luta, escolhas de característica (Ordem Divina, Metamagia, Especialização...)
 * e Invocações Místicas. Sem isso o sorteio saía com metade da ficha em aberto.
 */
function sortearEscolhasDeClasse() {
  character.classChoices = {};
  character.invocations = [];
  character.featChoices = {};
  character.selectedFeats = [];

  // As escolhas de uma opção vêm primeiro: outras dependem delas (showIf).
  const porTipo = (DND5E_DATA.classChoices || []).slice().sort((a, b) => (a.kind === "option" ? -1 : 0) - (b.kind === "option" ? -1 : 0));
  porTipo.forEach(ch => {
    if (!isClassChoiceActive(ch)) return;
    const n = classChoiceCount(ch);
    if (ch.kind === "option") {
      character.classChoices[ch.id] = (sortear(ch.options) || {}).id;
    } else if (ch.kind === "multi") {
      character.classChoices[ch.id] = sortearVarios(ch.options.map(o => o.id), n);
    } else if (ch.kind === "skill") {
      const treinadas = new Set(getTrainedSkillsWithoutClassExpertise());
      const permitidas = ch.useClassSkills
        ? ((DND5E_DATA.classes.find(c => c.id === ch.classId) || {}).skillChoices || {}).list || []
        : ch.skills || DND5E_DATA.skills.map(sk => sk.id);
      character.classChoices[ch.id] = sortearVarios(permitidas.filter(id => !treinadas.has(id)), n);
    } else if (ch.kind === "expertise") {
      const jaEspecialista = new Set(getClassChoiceSkills().expert);
      const pool = getTrainedSkillsWithoutClassExpertise().filter(id => (!ch.skills || ch.skills.includes(id)) && !jaEspecialista.has(id));
      character.classChoices[ch.id] = sortearVarios(pool, n);
    } else if (ch.kind === "language") {
      const ja = new Set([...(character.languages || []), ...(ch.fixed || [])]);
      character.classChoices[ch.id] = sortearVarios(classChoiceLanguageNames().filter(l => !ja.has(l) && !/^Comum/.test(l)), n);
    } else if (ch.kind === "spell") {
      const pool = DND5E_DATA.spells.filter(sp => sp.level === ch.spell.level && (!ch.spell.classes || (sp.classes || []).some(c => ch.spell.classes.includes(c))));
      character.classChoices[ch.id] = sortearVarios(pool.map(sp => sp.id), n);
    }
  });

  // Estilo de Luta: Guerreiro 1, Paladino e Guardião 2 (se não pegaram a alternativa)
  const estilos = DND5E_DATA.feats.filter(f => f.type === "fighting_style");
  const querEstilo = classLevel("fighter") >= 1
    || (classLevel("paladin") >= 2 && character.classChoices.paladin_fighting_style === "fighting_style")
    || (classLevel("ranger") >= 2 && character.classChoices.ranger_fighting_style === "fighting_style");
  if (querEstilo && estilos.length) character.selectedFeats.push(sortear(estilos).id);

  // Invocações: primeiro as sem pré-requisito de invocação, depois as que dependem delas
  const max = maxInvocations();
  for (let rodada = 0; rodada < 2 && character.invocations.length < max; rodada++) {
    const candidatas = (DND5E_DATA.invocations || []).filter(inv =>
      !inv.repeatable && !character.invocations.some(e => e.id === inv.id)
      && !invocationBlockReason(inv, character.invocations) && (rodada === 1 || !inv.requires));
    sortearVarios(candidatas, max - character.invocations.length).forEach(inv => {
      if (inv.requires && !character.invocations.some(e => e.id === inv.requires)) return;
      character.invocations.push({ id: inv.id, escolha: "", magias: {} });
    });
  }
  if (warlockLevel() && !character.spellsKnown.includes("eldritch_blast")) character.spellsKnown.push("eldritch_blast");
}

function generateRandomCharacter() {
  // Se a ficha atual já estava salva na lista, cria um novo ID para não sobrescrever o personagem anterior
  try {
    const salvas = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    if (salvas.some(c => c.id === character.id)) {
      character.id = "char_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
      delete character.driveFileId;
      delete character.driveModifiedTime;
      delete character.mesaVinculada;
      delete character.mesasVinculadas;
    }
  } catch (e) {}

  // A classe e a espécie "Personalizada" não têm mecânica para sortear
  const classes = DND5E_DATA.classes.filter(c => !c.isCustom);
  const speciesList = DND5E_DATA.species.filter(sp => !sp.isCustom);
  const bgs = DND5E_DATA.backgrounds;

  const randClass = classes[Math.floor(Math.random() * classes.length)];
  const randSpecies = speciesList[Math.floor(Math.random() * speciesList.length)];
  const randBg = bgs[Math.floor(Math.random() * bgs.length)];

  character.name = `Herói de ${randSpecies.name}`;
  character.class1 = randClass.id;
  character.level1 = Math.floor(Math.random() * 5) + 1;
  character.class2 = "none";
  character.species = randSpecies.id;
  character.lineage = randSpecies.lineages.length > 0 ? randSpecies.lineages[0].id : "none";
  character.background = randBg.id;

  character.baseScores = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };

  if (character.level1 >= 3 && randClass.subclasses.length > 0) {
    character.subclass1 = randClass.subclasses[Math.floor(Math.random() * randClass.subclasses.length)].id;
  } else {
    character.subclass1 = "none";
  }

  // Antecedente que deixa escolher (Pirata): sorteia as perícias e o talento
  character.backgroundSkills = [];
  character.backgroundFeat = "none";
  if (randBg.skillChoices) character.backgroundSkills = sortearVarios(randBg.skillChoices.list, randBg.skillChoices.count);
  if (randBg.featChoice) {
    const lista = randBg.featOptions
      ? DND5E_DATA.feats.filter(f => randBg.featOptions.includes(f.id))
      : DND5E_DATA.feats.filter(f => f.type === "origin");
    character.backgroundFeat = (sortear(lista) || {}).id || "none";
  }

  character.trainedSkills = randClass.skillChoices
    ? sortearVarios(randClass.skillChoices.list.filter(id => !(randBg.skills || []).includes(id)), randClass.skillChoices.count)
    : ["athletics", "perception"];
  character.expertSkills = [];
  character.spellsKnown = [];
  character.spellsPrepared = [];
  character.weapons = ["longsword", "dagger", "shortbow"];
  sortearEscolhasDeClasse();

  document.getElementById("inputCharName").value = character.name;
  document.getElementById("selectClass1").value = character.class1;
  document.getElementById("selectLevel1").value = character.level1;
  document.getElementById("selectMulticlass").value = "none";
  document.getElementById("selectSpecies").value = character.species;
  document.getElementById("selectBackground").value = character.background;

  populateDropdowns();
  renderAbilityInputs();
  renderSpellsCatalog();
  renderCustomItemsList();
  renderTempAtkModsList();
  recalculateCharacter();
  showToast(`🎲 Personagem aleatório gerado: ${randSpecies.name} ${randClass.name} Nvl ${character.level1}!`);
}

/**
 * Exporta JSON
 */
/* ------------------------------------------- A FICHA NUMA ABA SÓ DELA */

/**
 * Copia a ficha da tela para uma aba nova, pronta para ler ou imprimir.
 *
 * `innerHTML` não leva o que o jogador digitou: `value` é propriedade do
 * elemento, não atributo, então uma cópia crua abriria a ficha em branco. Aqui
 * cada campo é percorrido e o valor vira atributo — `value` nos inputs, texto
 * dentro da textarea, `checked` nas caixas.
 */
function fichaEmHtmlParaAba() {
  const origem = document.getElementById("sheetContainer");
  if (!origem) return null;

  const copia = origem.cloneNode(true);
  copia.style.zoom = "";   // o zoom da tela não vale na folha impressa

  const campos = origem.querySelectorAll("input, textarea, select");
  const alvos = copia.querySelectorAll("input, textarea, select");
  campos.forEach((el, i) => {
    const alvo = alvos[i];
    if (!alvo) return;
    if (el.type === "checkbox" || el.type === "radio") {
      if (el.checked) alvo.setAttribute("checked", "checked");
      else alvo.removeAttribute("checked");
    } else if (el.tagName === "TEXTAREA") {
      alvo.textContent = el.value;
    } else if (el.tagName === "SELECT") {
      Array.from(alvo.options).forEach(op => {
        if (op.value === el.value) op.setAttribute("selected", "selected");
        else op.removeAttribute("selected");
      });
    } else {
      alvo.setAttribute("value", el.value);
    }
  });

  // As duas páginas sempre saem: esconder uma é conveniência da tela, e quem
  // abre a aba quer a ficha inteira.
  copia.querySelectorAll(".sheet-page").forEach(p => p.classList.add("active-page"));
  return copia.outerHTML;
}

/** As folhas de estilo desta página, para a aba nova ficar igual */
function estilosDestaPagina() {
  return Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map(el => (el.tagName === "LINK" ? `<link rel="stylesheet" href="${el.href}">` : el.outerHTML))
    .join("\n");
}

/**
 * Abre a ficha preenchida em outra aba, com um botão de imprimir.
 *
 * O `sheet.css` já tem o bloco `@media print` que transforma as duas páginas em
 * duas folhas A4 — é o mesmo daqui, então a aba nova imprime igual sem CSS
 * novo. O que esta função acrescenta é só a barra de cima (que some na
 * impressão) e o travamento dos campos: a cópia é para ler e imprimir, e editar
 * ali não voltaria para o app.
 */
function abrirFichaEmOutraAba() {
  const ficha = fichaEmHtmlParaAba();
  if (!ficha) { showToast("⚠️ A ficha ainda não está montada."); return; }

  const aba = window.open("", "_blank");
  if (!aba) {
    showToast("⚠️ O navegador bloqueou a aba nova. Libere os pop-ups deste site e tente de novo.");
    return;
  }

  const titulo = typeof nomePadraoDeArquivo === "function"
    ? nomePadraoDeArquivo() : (character.name || "Ficha");

  aba.document.open();
  aba.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escAttr(titulo)} — Ficha de D&amp;D</title>
<base href="${location.href}">
${estilosDestaPagina()}
<style>
  body {
    margin: 0; padding: 16px; background: #0f172a;
    display: flex; flex-direction: column; align-items: center; gap: 16px;
  }
  .aba-barra {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.6rem;
    width: 100%; max-width: 210mm;
    padding: 0.7rem 0.9rem; border-radius: 12px;
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: rgba(139, 92, 246, 0.1);
    color: #cbd5e1; font-family: system-ui, sans-serif; font-size: 0.82rem;
  }
  .aba-barra button {
    padding: 0.45rem 0.9rem; border-radius: 8px; cursor: pointer;
    border: 1px solid rgba(148, 163, 184, 0.35);
    background: #8b5cf6; color: #fff; font-weight: 700; font-size: 0.82rem;
  }
  .sheet-preview-container {
    zoom: 1 !important; display: flex; flex-direction: column;
    align-items: center; gap: 16px;
  }
  /* cópia para ler e imprimir: mexer aqui não voltaria para o app */
  .sheet-preview-container input,
  .sheet-preview-container textarea,
  .sheet-preview-container button { pointer-events: none; }
  .of-row-actions, .of-mini-btn, .of-row-del { display: none !important; }
  /* a folha tem 210 mm fixos: no celular ela encolhe para caber, e a
     impressão volta ao tamanho real pelo @media print do sheet.css */
  @media (max-width: 820px) {
    body { padding: 8px; }
    .sheet-preview-container { zoom: 0.55 !important; }
  }
  @media print {
    body { padding: 0; background: #fff; gap: 0; display: block; }
    .aba-barra { display: none !important; }
    .sheet-preview-container { gap: 0 !important; display: block !important; }
  }
</style>
</head>
<body>
<div class="aba-barra">
  <button type="button" onclick="window.print()">🖨️ Imprimir / Salvar em PDF</button>
  <span>Esta é a ficha do app, só para ler e imprimir — as edições continuam na outra aba.
  Para salvar em PDF, escolha "Salvar como PDF" na janela de impressão.</span>
</div>
${ficha}
</body>
</html>`);
  aba.document.close();
}

/* ------------------------------------------------ NOME DO ARQUIVO EXPORTADO */

/** Tira do nome o que nenhum sistema de arquivos aceita */
function limparNomeDeArquivo(nome) {
  return String(nome || "").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * "Rhogar - Nível 5": o padrão de todo arquivo que o app exporta.
 *
 * `nomeAlternativo` existe para a exportação do PDF, que prefere o nome que
 * está na ficha da tela — o jogador pode ter trocado por lá.
 */
function nomePadraoDeArquivo(nomeAlternativo) {
  const nome = limparNomeDeArquivo(nomeAlternativo || character.name) || "Personagem";
  const multi = character.class2 && character.class2 !== "none";
  const nivel = (character.level1 || 1) + (multi ? (character.level2 || 0) : 0);
  return `${nome} - Nível ${nivel}`;
}

/**
 * Pergunta o nome do arquivo antes de exportar e devolve o nome escolhido, já
 * limpo e sem extensão — ou `null` se o jogador cancelar.
 *
 * Os `on*` no lugar de addEventListener são de propósito: o diálogo é um só,
 * reaproveitado pelos três botões de exportação, e com addEventListener cada
 * abertura deixaria mais um ouvinte pendurado no mesmo formulário.
 */
function pedirNomeDeArquivo(opcoes) {
  const { titulo, extensao } = opcoes || {};
  const sugestao = (opcoes && opcoes.nome) || nomePadraoDeArquivo();
  const modal = document.getElementById("exportNameModal");
  const form = document.getElementById("exportNameForm");
  const input = document.getElementById("exportNameInput");
  const btnCancelar = document.getElementById("btnCancelExportName");
  const btnFechar = document.getElementById("closeExportNameModal");
  // Sem o diálogo (uma página antiga em cache, por exemplo) exporta com o nome
  // padrão em vez de travar o botão.
  if (!modal || !form || !input) return Promise.resolve(sugestao);

  const elTitulo = document.getElementById("exportNameTitle");
  const elExt = document.getElementById("exportNameExt");
  if (elTitulo) elTitulo.textContent = titulo || "Salvar arquivo";
  if (elExt) elExt.textContent = extensao || "";
  input.value = sugestao;
  modal.classList.add("active");
  setTimeout(() => { input.focus(); input.select(); }, 50);

  return new Promise(resolve => {
    const fechar = (valor) => {
      modal.classList.remove("active");
      form.onsubmit = null;
      if (btnCancelar) btnCancelar.onclick = null;
      if (btnFechar) btnFechar.onclick = null;
      resolve(valor);
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const limpo = limparNomeDeArquivo(input.value);
      if (!limpo) { input.focus(); return; }
      fechar(limpo);
    };
    if (btnCancelar) btnCancelar.onclick = () => fechar(null);
    if (btnFechar) btnFechar.onclick = () => fechar(null);
  });
}

async function exportCharacterJson() {
  const nome = await pedirNomeDeArquivo({
    titulo: "Exportar ficha (JSON)", extensao: ".json"
  });
  if (!nome) return;
  const jsonStr = JSON.stringify(character, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nome}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`💾 Ficha exportada como "${nome}.json".`);
}

/**
 * Importa JSON
 */
function importCharacterJson(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (data && data.class1) {
        // Garante um ID único caso o JSON não tenha ID ou colida com outra ficha de nome diferente
        try {
          const salvas = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
          const conflito = salvas.find(c => c.id === data.id);
          if (!data.id || (conflito && (conflito.name || "").trim() !== (data.name || "").trim())) {
            data.id = "char_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
            delete data.driveFileId;
          }
        } catch (err) {}
        applyLoadedCharacter(data);
        saveToLocalStorage(true);
        showToast(`✅ Ficha "${character.name || "sem nome"}" importada e salva!`);
      } else {
        alert("Formato de arquivo JSON inválido para ficha de D&D.");
      }
    } catch (err) {
      alert("Erro ao ler o arquivo JSON: " + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

/**
 * Persistência no LocalStorage.
 *
 * `forceSlot` é o que separa salvar de digitar: só os botões "Salvar Ficha"
 * criam uma entrada nova na lista de fichas salvas. Sem isso, cada tecla
 * digitada empurrava mais um rascunho sem nome para dentro de Salvos.
 * Uma ficha que já está na lista continua sendo atualizada a cada mudança —
 * quem já salvou não precisa salvar de novo a cada campo.
 *
 * "dnd55_active_character" é o cache da sessão: gravado a cada mudança, nunca
 * restaurado sozinho. Quem o traz de volta é o botão do cabeçalho.
 * Veja getCachedSession().
 */
function saveToLocalStorage(forceSlot = false, skipDriveSync = false) {
  // Ficha aberta pelo painel do Mestre: é consulta, não pode tomar o lugar da
  // sessão nem da lista de salvos de quem usa o criador neste navegador.
  // Salvar de propósito (botão) continua valendo.
  if (_fichaDoMestre && !forceSlot) return;
  try {
    if (!skipDriveSync && typeof registrarEdicaoLocalDnd === "function") {
      registrarEdicaoLocalDnd();
    }
    // `editadoEm` diz quando a PESSOA mudou a ficha. É o que decide qual cópia
    // vale entre aparelhos e a mesa — o horário de envio não serve, porque
    // reenviar uma cópia antiga também gera um horário novo.
    if (!skipDriveSync && !_carregandoFicha && Date.now() - _interacaoUsuarioEm < 3000) {
      character.editadoEm = new Date().toISOString();
    }
    localStorage.setItem("dnd55_active_character", JSON.stringify(character));
    // A partir da primeira edição o cache é o trabalho em andamento, não uma
    // sessão anterior — oferecer "restaurar" aqui só confundiria.
    hideSessionRestoreButton();

    const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    const existingIndex = savedList.findIndex(c => c.id === character.id);
    if (existingIndex >= 0) {
      savedList[existingIndex] = character;
    } else if (forceSlot) {
      savedList.push(character);
    } else {
      if (!skipDriveSync && character.driveFileId && typeof agendarSalvarFichaNoDrive === "function") {
        agendarSalvarFichaNoDrive(character, false);
      }
      return;                       // rascunho ainda não salvo: não vira entrada
    }
    localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));
    if (!skipDriveSync && typeof agendarSalvarFichaNoDrive === "function") {
      agendarSalvarFichaNoDrive(character, forceSlot);
    }
  } catch (err) {
    console.error("Erro ao salvar no LocalStorage:", err);
  }
}

/**
 * Migração de fichas antigas: remove as escolhas que o app costumava pré-marcar
 * (magias e talento de origem embutidos no estado inicial) sem apagar escolhas reais.
 */
function migrateLegacyCharacter(parsed) {
  if (parsed && parsed.schemaVersion >= 2) return;

  const LEGACY_SPELLS = ["fire_bolt", "mage_hand", "minor_illusion", "magic_missile", "shield", "detect_magic"];
  const known = character.spellsKnown || [];
  const isLegacyPreset = known.length === LEGACY_SPELLS.length && LEGACY_SPELLS.every(id => known.includes(id));
  if (isLegacyPreset) character.spellsKnown = [];

  // Talentos de Origem passam a vir do antecedente, nunca da lista marcável.
  // Os personalizados não estão no catálogo e ficam.
  character.selectedFeats = (character.selectedFeats || []).filter(id => {
    if ((character.customFeats || []).some(cf => cf.id === id)) return true;
    const f = DND5E_DATA.feats.find(x => x.id === id);
    return f && f.type !== "origin";
  });

  character.schemaVersion = 2;
}

/**
 * O painel do Mestre (rpg/) abre uma ficha aqui com ?ficha=<token>: ele deixa
 * o JSON em localStorage sob "dnd55_mestre_<token>" e abre esta página em outra
 * aba. A entrada é consumida na hora (senão acumularia uma por clique) e fica
 * no sessionStorage da aba, para recarregar a página não perder a ficha.
 */
let _fichaDoMestre = false;

function abrirFichaDoMestre() {
  let token;
  try { token = new URLSearchParams(location.search).get("ficha"); } catch (err) { return; }
  if (!token || !/^[\w-]+$/.test(token)) return;
  const chave = "dnd55_mestre_" + token;
  let bruto = null;
  try {
    bruto = localStorage.getItem(chave);
    if (bruto) {
      localStorage.removeItem(chave);
      sessionStorage.setItem(chave, bruto);
    } else {
      bruto = sessionStorage.getItem(chave);
    }
  } catch (err) { /* armazenamento bloqueado */ }

  if (!bruto) {
    showToast("A ficha enviada pelo painel do Mestre não foi encontrada. Clique na lupa de novo.");
    return;
  }
  try {
    const dados = JSON.parse(bruto);
    if (!dados || !dados.class1) throw new Error("não é uma ficha de D&D 5.5");
    _fichaDoMestre = true;
    applyLoadedCharacter(dados);
    const btnSheet = document.getElementById("btnModeSheet");
    if (btnSheet) btnSheet.click();
    hideSessionRestoreButton();
    document.title = `${character.name || "Ficha"} — D&D 5.5`;
    showToast(`🔍 Ficha de ${character.name || "sem nome"} aberta pelo painel do Mestre.`);
  } catch (err) {
    showToast("Não foi possível abrir a ficha: " + err.message);
  }
}

/**
 * A página abre sempre em branco, mas a sessão anterior não é jogada fora.
 *
 * O app restaurava "dnd55_active_character" sozinho no carregamento, e a ficha
 * de outra sessão reaparecia para quem só queria começar do zero. Agora ela
 * fica guardada e só volta se o jogador pedir, pelo botão que aparece no
 * cabeçalho quando há algo para restaurar.
 */
function getCachedSession() {
  try {
    const bruto = localStorage.getItem("dnd55_active_character");
    if (!bruto) return null;
    const dados = JSON.parse(bruto);
    // Uma ficha intocada não vale um botão: só conta se tiver algo preenchido.
    const temConteudo = (dados.name || "").trim() !== ""
      || (dados.class1 && dados.class1 !== "none")
      || (dados.species && dados.species !== "none")
      || (dados.spellsKnown || []).length > 0;
    return temConteudo ? dados : null;
  } catch (err) {
    console.error("Erro ao ler a sessão anterior:", err);
    return null;
  }
}

function hideSessionRestoreButton() {
  const btn = document.getElementById("btnRestoreSession");
  if (btn) btn.hidden = true;
}

/**
 * Mostra o botão de restaurar quando há sessão guardada. Só é chamado na
 * abertura da página: depois disso o cache já é a sessão atual.
 */
function refreshSessionRestoreButton() {
  const btn = document.getElementById("btnRestoreSession");
  if (!btn) return;
  const sessao = getCachedSession();
  if (!sessao) {
    btn.hidden = true;
    return;
  }
  const nome = (sessao.name || "").trim() || "sem nome";
  btn.hidden = false;
  btn.title = `Voltar para a ficha da sessão anterior (${nome})`;
  const rotulo = btn.querySelector(".restore-session-name");
  if (rotulo) rotulo.textContent = nome;
}

function restoreCachedSession() {
  const sessao = getCachedSession();
  if (!sessao) {
    showToast("Não há sessão anterior guardada neste navegador.");
    hideSessionRestoreButton();
    return;
  }
  applyLoadedCharacter(sessao);
  hideSessionRestoreButton();
  showToast(`↩️ Sessão anterior restaurada${sessao.name ? `: ${sessao.name}` : ""}.`);
}

function duplicarFichaParaSalvos(fichaOrigem, carregarCopia = false) {
  if (!fichaOrigem) return null;
  const copia = JSON.parse(JSON.stringify(fichaOrigem));
  copia.id = "char_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  const nomeBase = (copia.name || "Personagem").trim();
  const novoNome = prompt("Nome para a nova ficha (cópia):", `${nomeBase} (2)`);
  if (novoNome === null) return null;
  copia.name = novoNome.trim() || `${nomeBase} (2)`;
  delete copia.driveFileId;
  delete copia.driveModifiedTime;
  delete copia._fichaDoMestre;
  // Mantém a ficha desvinculada até o jogador clicar em Vincular (ou pode vincular na hora)
  delete copia.mesaVinculada;
  copia.mesasVinculadas = [];

  try {
    const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    savedList.push(copia);
    localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));
  } catch (e) {}

  if (carregarCopia) {
    applyLoadedCharacter(copia);
    saveToLocalStorage(true);
  } else if (typeof agendarSalvarFichaNoDrive === "function") {
    agendarSalvarFichaNoDrive(copia, true);
  }
  renderSavedCharsList();
  showToast(`📋 Nova ficha "${copia.name}" criada!`);
  return copia;
}

function renderSavedCharsList() {
  const container = document.getElementById("savedCharsList");
  const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");

  if (!container) return;
  container.innerHTML = "";
  if (typeof atualizarBarraDriveModal === "function") atualizarBarraDriveModal();
  if (typeof atualizarSeletoresDeMesaDnd === "function") atualizarSeletoresDeMesaDnd();

  if (savedList.length === 0) {
    container.innerHTML = '<p style="color: #94a3b8; font-size: 0.85rem; text-align: center;">Nenhuma ficha salva ainda. Crie uma ficha e clique em Salvar ou sincronize com o Google Drive.</p>';
    return;
  }

  const convite = typeof obterConviteMesaAtivo === "function" ? obterConviteMesaAtivo() : null;

  savedList.forEach(c => {
    const item = document.createElement("div");
    item.className = "info-selection-card";
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    item.style.gap = "0.5rem";
    item.style.flexWrap = "wrap";

    const seloDrive = c.driveFileId
      ? `<span class="drive-badge-chip" title="Salva online no Google Drive"><i class="fa-brands fa-google-drive"></i> Drive</span>`
      : "";

    const mesasDaFicha = typeof obterMesasDaFicha === "function" ? obterMesasDaFicha(c) : [];
    const selosMesasHtml = mesasDaFicha.map(m => `
      <span class="mesa-badge-chip" title="Vinculada à mesa: ${escHtml(m.nomeMesa || m.mesaId)}${m.mestreEmail ? ' (' + escHtml(m.mestreEmail) + ')' : ''}">
        <i class="fa-solid fa-link"></i> ${escHtml(m.nomeMesa || "Mesa")}
        <button type="button" class="mesa-chip-del" data-unlink-mesa="${escAttr(m.mesaId)}" title="Desvincular desta mesa">×</button>
      </span>
    `).join("");

    const jaNaMesaAlvo = convite && mesasDaFicha.some(m => m.mesaId === convite.mesaId);
    const nomeMesaAlvoCurto = convite ? (convite.nomeMesa || "Mesa").slice(0, 22) : "Mesa";

    item.innerHTML = `
      <div style="flex:1;min-width:180px;">
        <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
          <strong style="color: #f3e8ff;">${escHtml(c.name || "(Sem nome)")}</strong>
          ${seloDrive}
          ${selosMesasHtml}
        </div>
        <p style="font-size: 0.78rem; color: #94a3b8; margin-top: 0.15rem;">${escHtml(c.species || "—")} • ${escHtml(c.class1 || "—")} Nvl ${(c.level1 || 1) + (c.class2 && c.class2 !== "none" ? (c.level2 || 0) : 0)}</p>
      </div>
      <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
        <button class="btn btn-primary btn-sm btn-load-char" data-id="${c.id}">Carregar</button>
        ${convite ? `<button class="btn ${jaNaMesaAlvo ? "btn-secondary" : "btn-gold"} btn-sm btn-link-char" data-id="${c.id}" title="${jaNaMesaAlvo ? "Reenviar/sincronizar esta ficha com " + escAttr(convite.nomeMesa) : "Vincular esta ficha a " + escAttr(convite.nomeMesa)}">
          <i class="fa-solid ${jaNaMesaAlvo ? "fa-rotate" : "fa-link"}"></i> ${jaNaMesaAlvo ? "Na " + escHtml(nomeMesaAlvoCurto) : "Vincular à " + escHtml(nomeMesaAlvoCurto)}
        </button>` : ""}
        <button class="btn btn-secondary btn-sm btn-other-mesa-char" data-id="${c.id}" title="Vincular esta mesma ficha também a outra mesa">
          <i class="fa-solid fa-plus"></i> +Mesa
        </button>
        <button class="btn btn-secondary btn-sm btn-dup-char" data-id="${c.id}" title="Duplicar esta ficha para criar outro personagem">
          <i class="fa-solid fa-copy"></i>
        </button>
        <button class="btn btn-secondary btn-sm btn-del-char" data-id="${c.id}" style="color: #f87171;" title="Excluir ficha"><i class="fa-solid fa-trash"></i></button>
      </div>
    `;

    item.querySelector(".btn-load-char").addEventListener("click", () => {
      applyLoadedCharacter(c);
      document.getElementById("manageCharsModal").classList.remove("active");
      atualizarBannerMesaDnd();
      showToast(`Ficha "${c.name || "sem nome"}" carregada!`);
    });

    const btnLink = item.querySelector(".btn-link-char");
    if (btnLink) {
      btnLink.addEventListener("click", async () => {
        if (typeof vincularFichaEspecificaAMesa === "function") {
          await vincularFichaEspecificaAMesa(c, convite);
        }
      });
    }

    const btnOtherMesa = item.querySelector(".btn-other-mesa-char");
    if (btnOtherMesa) {
      btnOtherMesa.addEventListener("click", async () => {
        if (typeof vincularFichaAOutraMesaDialog === "function") {
          await vincularFichaAOutraMesaDialog(c);
        }
      });
    }

    const btnDup = item.querySelector(".btn-dup-char");
    if (btnDup) {
      btnDup.addEventListener("click", () => {
        duplicarFichaParaSalvos(c, false);
      });
    }

    item.querySelectorAll("[data-unlink-mesa]").forEach(btnUnlink => {
      btnUnlink.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        const mid = btnUnlink.getAttribute("data-unlink-mesa");
        if (typeof desvincularFichaDaMesa === "function") {
          await desvincularFichaDaMesa(c.id, mid);
        }
      });
    });

    item.querySelector(".btn-del-char").addEventListener("click", async () => {
      const logado = window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn();
      const aviso = `Excluir a ficha "${c.name || "sem nome"}"?`
        + (logado ? "\n\nEla sai deste aparelho, da sua conta (vai para a lixeira do Google Drive) e das mesas em que estiver." : "");
      if (!confirm(aviso)) return;
      await excluirFichaEmTodaParte(c);
    });

    container.appendChild(item);
  });
}

/* ==========================================================================
   FICHA ONLINE
   A ficha para jogar na tela, em blocos e no tamanho do celular. Ela não tem
   estado próprio: cada campo `data-proxy` aponta para o campo da Ficha
   Editável de mesmo papel, escreve nele e dispara o evento que a ficha já
   escuta. Assim a edição vale nos dois lugares, no PDF e no salvamento, sem
   uma segunda cópia dos dados para sair de sincronia.
   ========================================================================== */

/** A aba Combate está aberta? */
function modoCombateLigado() {
  return character.appMode === "combate";
}

/** Detalhes ("i") abertos na Ficha Online, para sobreviverem ao redesenho */
const _onAbertos = new Set();
/** Busca e grupo escolhidos em Habilidades */
const _onFiltro = { busca: "", grupo: "todas" };

/** Troca entre Assistente, Ficha Online e Ficha Editável */
function trocarModoDoApp(modo) {
  const workspace = document.getElementById("mainWorkspace");
  if (!workspace) return;
  modo = ["wizard", "online", "combate", "sheet", "campanha"].includes(modo) ? modo : "wizard";
  document.querySelectorAll("#appModeTabs .app-mode-btn").forEach(b =>
    b.classList.toggle("active", b.getAttribute("data-mode") === modo));
  workspace.classList.toggle("mode-sheet", modo === "sheet");
  workspace.classList.toggle("mode-campanha", modo === "campanha");
  // Combate é a Ficha Online recortada: o mesmo painel, só com o turno
  workspace.classList.toggle("mode-online", modo === "online" || modo === "combate");
  character.appMode = modo;
  try { localStorage.setItem("dnd55_modo_app", modo); } catch (err) { /* sem armazenamento */ }
  if (modo === "online" || modo === "combate") {
    renderFichaOnline();
    window.scrollTo({ top: workspace.offsetTop - 8 });
  }
  if (modo === "campanha") {
    renderCampanha();
    window.scrollTo({ top: workspace.offsetTop - 8 });
  }
  fitSheetToViewport();
}

/** Volta para a aba em que o jogador estava (só o modo, por navegador) */
function restaurarModoDoApp() {
  let modo = null;
  try { modo = localStorage.getItem("dnd55_modo_app"); } catch (err) { /* sem armazenamento */ }
  if (modo && modo !== "wizard" && !isBlankSheet()) trocarModoDoApp(modo);
}

function fichaOnlineVisivel() {
  const w = document.getElementById("mainWorkspace");
  return !!w && w.classList.contains("mode-online");
}

/** Copia os valores da Ficha Editável para os campos espelho (menos o que está sendo digitado) */
function sincronizarCamposOnline(painel) {
  painel.querySelectorAll("[data-proxy]").forEach(el => {
    if (el === document.activeElement) return;
    const alvo = document.getElementById(el.getAttribute("data-proxy"));
    if (!alvo) return;
    if (el.type === "checkbox") el.checked = !!alvo.checked;
    else el.value = alvo.value;
  });
}

/** Redesenha um bloco, a não ser que o jogador esteja digitando nele */
function pintarBlocoOnline(id, html) {
  const el = document.getElementById(id);
  if (!el) return;
  const ativo = document.activeElement;
  if (ativo && el.contains(ativo) && ativo.matches("input, textarea, select")) return;
  el.innerHTML = html;
}

/** Chamado no fim de cada repintura da ficha e ao abrir a aba */
function renderFichaOnline() {
  const painel = document.getElementById("onlinePanel");
  if (!painel || !fichaOnlineVisivel()) return;
  sincronizarCamposOnline(painel);
  const insp = document.getElementById("onInspiracao");
  if (insp) insp.classList.toggle("is-on", !!character.heroicInspiration);
  pintarBlocoOnline("onConcentracao", htmlConcentracaoOnline());
  pintarBlocoOnline("onAtributosCorpo", htmlAtributosOnline());
  pintarBlocoOnline("onAtaquesCorpo", htmlAtaquesOnline());
  pintarBlocoOnline("onHabGrupos", htmlGruposDeHabilidades());
  pintarBlocoOnline("onHabilidadesCorpo", htmlHabilidadesOnline());
  pintarBlocoOnline("onMagiasCorpo", htmlMagiasOnline());
  const combate = modoCombateLigado();
  painel.classList.toggle("is-combate", combate);
  if (combate) pintarBlocoOnline("onModoCombateCorpo", htmlModoCombate());
  const temMagia = !!spellcastingAbilityOf() || (sheetOv().spellRows || []).some(r => r.name);
  const card = document.getElementById("onMagias");
  if (card) card.hidden = !temMagia;
  const nav = document.getElementById("onNavMagias");
  if (nav) nav.hidden = !temMagia;
}

/* ---------------------------------------------------------- atributos */

/** Lê atributos, salvaguardas e perícias da própria Ficha Editável (com as edições à mão) */
function htmlAtributosOnline() {
  const blocos = [...document.querySelectorAll("#sheetAbilitiesColA .of-ability, #sheetAbilitiesColB .of-ability")];
  if (!blocos.length) return '<p class="on-vazio">Escolha a classe no Assistente para ver os atributos.</p>';
  return blocos.map(b => {
    const scoreEl = b.querySelector("[data-ability-score]");
    const ab = scoreEl.getAttribute("data-ability-score");
    const nome = (b.querySelector(".of-ability-name") || {}).textContent || ab;
    const mod = (b.querySelector("[data-ability-mod]") || {}).value || "";
    const modNum = parseInt(mod, 10) || 0;
    const linha = (item, ehSalva) => {
      const marca = item.querySelector(".of-prof-mark");
      const nomeEl = item.querySelector(".of-prof-name");
      const bonus = (item.querySelector(".of-prof-bonus") || {}).textContent || "";
      const rotulo = nomeEl.getAttribute("data-roll");
      const estado = marca.classList.contains("is-expert") ? "is-expert" : marca.classList.contains("is-prof") ? "is-prof" : "";
      const sel = ehSalva ? `[data-save-mark="${ab}"]` : `[data-skill-mark="${marca.getAttribute("data-skill-mark")}"]`;
      return `<div class="on-pericia${ehSalva ? " is-save" : ""}">
        <button type="button" class="on-marca ${estado}" data-on-click='${sel}'
                title="${ehSalva ? "Proficiência em salvaguarda" : "Nenhuma → proficiente → especialista"}"></button>
        <button type="button" class="on-pericia-nome" data-on-roll="${escAttr(rotulo)}" data-on-mod="${parseInt(bonus, 10) || 0}">${escHtml(ehSalva ? "Salvaguarda" : nomeEl.textContent)}</button>
        <span class="on-pericia-bonus">${escHtml(bonus)}</span>
      </div>`;
    };
    const itens = [...b.querySelectorAll(".of-prof-line-item")];
    return `<div class="on-attr">
      <div class="on-attr-topo">
        <button type="button" class="on-attr-nome" data-on-roll="Teste de ${escAttr(nome)}" data-on-mod="${modNum}" title="Rolar teste de ${escAttr(nome)}">${escHtml(nome)}</button>
        <span class="on-attr-mod">${escHtml(mod)}</span>
        <input type="number" class="on-attr-valor" data-on-score="${ab}" value="${escAttr(scoreEl.value)}" title="Valor de ${escAttr(nome)}">
      </div>
      ${itens.map(it => linha(it, it.classList.contains("is-save"))).join("")}
    </div>`;
  }).join("");
}

/* ------------------------------------------------------------ ataques */

function htmlAtaquesOnline() {
  const linhas = (sheetOv().weaponRows || []).filter(r => r.srcId || (r.name || r.atk || r.damage || r.notes));
  if (!linhas.length) return '<p class="on-vazio">Nenhuma arma ou magia de ataque. Equipe armas no Passo 5 ou clique em +.</p>';
  return `<div class="on-ataques">${linhas.map(r => `
    <div class="on-ataque${r.srcId && String(r.srcId).startsWith("spell:") ? " is-magia" : ""}" data-uid="${escAttr(r.uid)}">
      <input type="text" class="form-control on-atk-nome" data-on-atk="name" value="${escAttr(r.name)}" placeholder="Nome">
      <input type="text" class="form-control on-atk-bonus" data-on-atk="atk" value="${escAttr(r.atk)}" placeholder="+5" title="Bônus de ataque ou CD">
      <input type="text" class="form-control on-atk-dano" data-on-atk="damage" value="${escAttr(r.damage)}" placeholder="1d8 +3 Cortante" title="Dano e tipo">
      <span class="on-atk-acoes">
        <button type="button" class="on-mini" data-on-atk-rolar title="Rolar ataque e dano"><i class="fa-solid fa-dice-d20"></i></button>
        <button type="button" class="on-mini" data-on-atk-limpar title="${r.srcId ? "Vem do Assistente: remova no Passo 5" : "Limpar linha"}"><i class="fa-solid fa-xmark"></i></button>
      </span>
      <input type="text" class="form-control on-atk-notas" data-on-atk="notes" value="${escAttr(r.notes)}" placeholder="Anotações (alcance, propriedades, maestria)">
      ${r.edited ? '<small class="on-editado" title="Editado à mão: o Assistente não muda mais esta linha. Recalcular Campos (Ficha Editável) volta à conta.">editado</small>' : ""}
    </div>`).join("")}</div>`;
}

/* -------------------------------------------------------- habilidades */

/** Compara nomes sem acento, caixa e o original em inglês entre parênteses */
function chaveDeNome(n) {
  return String(n || "").split(" (")[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Tudo o que o personagem sabe fazer, já separado por origem e com o texto
 * completo: é a mesma lista das caixas de Características da ficha, mas em
 * itens — cada um com nome, nível, resumo e o "i" com a regra inteira.
 */
function listaDeHabilidades() {
  const out = [];
  const add = (grupo, origem, nome, resumo, texto, nivel) => {
    if (!nome) return;
    // A escolha de classe repete o nome da característica (Idioma Druídico,
    // Ordem Primal): junta numa linha só, com o que foi escolhido no resumo.
    const igual = out.find(h => h.grupo === grupo && chaveDeNome(h.nomeCompleto) === chaveDeNome(nome));
    if (igual) {
      if (resumo && !igual.resumo.includes(resumo)) igual.resumo = [igual.resumo, resumo].filter(Boolean).join(" — ");
      if (!igual.texto && texto) igual.texto = texto;
      return;
    }
    out.push({ grupo, origem, nome: String(nome).split(" (")[0], nomeCompleto: nome, resumo: resumo || "", texto: texto || "", nivel: nivel || 0 });
  };
  const classes = [[resolveClassObj(character.class1, 1), character.level1 || 0, 1],
    character.class2 && character.class2 !== "none" ? [resolveClassObj(character.class2, 2), character.level2 || 0, 2] : null]
    .filter(x => x && x[0] && x[0].id && x[0].id !== "none");
  classes.forEach(([c, nivel, slot]) => {
    const nomeClasse = c.name.split(" (")[0];
    for (let l = 1; l <= nivel; l++) {
      (c.featuresByLevel?.[l] || []).forEach(f => {
        if (/^Característica de Subclasse/.test(f) && subclasseEscolhida(slot)) return;
        if (/^Aumento no Valor de Atributo/.test(f)) return;   // já está nos atributos
        add("classe", nomeClasse, f, (DND5E_DATA.featureSummaries || {})[f], (DND5E_DATA.featureTexts || {})[`${c.id}|${f}`], l);
      });
    }
    subclassFeaturesUpTo(slot).forEach(f => add("classe", `${nomeClasse} • ${f.sub.name.split(" (")[0]}`, f.name, f.resumo, f.desc, f.level));
    const sub = subclasseEscolhida(slot);
    if (sub && !(sub.features || []).length) add("classe", nomeClasse, sub.name, "", sub.desc, 3);
    if (c.isCustom && c.about) add("classe", nomeClasse, c.name, "", c.about, 1);
  });
  getActiveClassChoices().forEach(ch => {
    const texto = describeClassChoice(ch);
    if (texto) add(ch.speciesId ? "especie" : "classe", "Escolha", ch.label.split(" — ").pop(), texto, "", 0);
  });
  getActiveInvocations().forEach(({ inv, entrada }) =>
    add("classe", "Invocação Mística", inv.name + describeInvocationChoice(inv, entrada), inv.resumo, inv.desc || inv.full || "", 0));
  (character.customFeatures || []).forEach(cf => add("classe", "Personalizada", cf.title, "", cf.desc, 0));

  const especie = DND5E_DATA.species.find(s => s.id === character.species);
  if (especie) {
    const nomeEsp = especie.name.split(" (")[0];
    const nivelTotal = (character.level1 || 0) + (character.class2 && character.class2 !== "none" ? (character.level2 || 0) : 0);
    if (!especie.isCustom) {
      const visao = character.species === "elf" && character.lineage === "drow" ? 36 : especie.darkvision || 0;
      if (visao) add("especie", nomeEsp, "Visão no Escuro", `Enxerga na penumbra a até ${visao} m como se fosse Luz Plena, e no escuro como penumbra (só em tons de cinza).`, "", 0);
    }
    traitsDaEspecieNoNivel(especie, nivelTotal).forEach(t => add("especie", nomeEsp, t.name, t.desc, t.full, t.level));
    const lin = (especie.lineages || []).find(l => l.id === character.lineage);
    if (lin) add("especie", nomeEsp, `${especie.lineageLabel || "Linhagem"}: ${lin.name}`, "", lin.desc, 0);
    if (especie.isCustom && especie.about) add("especie", nomeEsp, especie.name, "", especie.about, 0);
  }

  const talento = (f, origem) => f && add("talento", origem, f.name, f.desc + describeFeatChoices(f), f.full, 0);
  talento(getOriginFeatObj(), "Talento de Origem");
  talento(getHumanOriginFeatObj(), "Origem • Humano");
  getExtraOriginFeatObjs().forEach(f => talento(f, "Origem • Extra"));
  getInvocationFeatIds().forEach(fid => talento(DND5E_DATA.feats.find(x => x.id === fid), "Origem • Invocação"));
  (character.selectedFeats || []).forEach(fid => talento(DND5E_DATA.feats.find(x => x.id === fid), "Talento"));
  getSelectedCustomFeats().forEach(cf => add("talento", "Personalizado", cf.name, "", cf.desc, 0));

  // Cargas: cada contador vai para a habilidade de mesmo nome; o que não achar
  // dono (Dados de Superioridade, Pontos de Foco) vira item próprio no topo.
  const usos = getLimitedUses();
  usos.forEach(u => {
    const dono = out.find(h => chaveDeNome(h.nomeCompleto) === chaveDeNome(u.dono || u.name) && !h.uso);
    if (dono) { dono.uso = u; return; }
    const item = u.tipo === "item" ? (character.customItems || []).find(i => "item:" + i.id === u.id) : null;
    const resumo = rotuloDeRecuperacao(u);
    out.unshift({ grupo: item ? "item" : "recurso", origem: u.classe, nome: u.name.split(" (")[0],
      resumo: resumo.charAt(0).toUpperCase() + resumo.slice(1) + ".", texto: item ? item.desc || "" : "", nivel: 0, uso: u });
  });
  return out;
}

const GRUPOS_DE_HABILIDADE = [
  { id: "todas", nome: "Todas" },
  { id: "cargas", nome: "Com cargas" },
  { id: "classe", nome: "Classe" },
  { id: "especie", nome: "Espécie" },
  { id: "talento", nome: "Talentos" },
  { id: "item", nome: "Itens" }
];

function htmlGruposDeHabilidades() {
  const lista = listaDeHabilidades();
  const conta = g => g === "todas" ? lista.length : g === "cargas" ? lista.filter(h => h.uso).length : lista.filter(h => h.grupo === g).length;
  return GRUPOS_DE_HABILIDADE.filter(g => g.id === "todas" || conta(g.id)).map(g =>
    `<button type="button" class="on-chip${_onFiltro.grupo === g.id ? " is-on" : ""}" data-on-grupo="${g.id}">${g.nome} <small>${conta(g.id)}</small></button>`).join("");
}

/** Bolinhas de carga com − e +, iguais às do painel de jogo */
function htmlCargas(u) {
  const restam = u.max - u.gastos;
  return `<span class="on-cargas" title="${restam} de ${u.max} • ${rotuloDeRecuperacao(u)}">
    <button type="button" class="uso-btn" data-on-uso="${u.id}" data-delta="1" ${restam <= 0 ? "disabled" : ""} title="Gastar um uso">−</button>
    <span class="uso-pontos">${Array.from({ length: u.max }, (_, i) => `<span class="uso-ponto${i < restam ? " is-cheio" : ""}"></span>`).join("")}</span>
    <button type="button" class="uso-btn" data-on-uso="${u.id}" data-delta="-1" ${u.gastos <= 0 ? "disabled" : ""} title="Devolver um uso">+</button>
  </span>`;
}

function htmlHabilidadesOnline() {
  const busca = chaveDeNome(_onFiltro.busca);
  const lista = listaDeHabilidades().filter(h => {
    if (_onFiltro.grupo === "cargas" && !h.uso) return false;
    if (!["todas", "cargas"].includes(_onFiltro.grupo) && h.grupo !== _onFiltro.grupo && !(h.grupo === "recurso" && _onFiltro.grupo === "classe")) return false;
    if (busca && !chaveDeNome(`${h.nome} ${h.resumo} ${h.origem}`).includes(busca)) return false;
    return true;
  });
  if (!lista.length) return `<p class="on-vazio">${_onFiltro.busca ? "Nada encontrado com essa busca." : "Escolha classe, espécie e origem no Assistente para ver as habilidades."}</p>`;
  return `<div class="on-habs">${lista.map(h => htmlItemDeHabilidade(h, "hab")).join("")}</div>`;
}

/* ------------------------------------------------------------- magias */

function htmlMagiasOnline() {
  const rows = (sheetOv().spellRows || []).filter(r => r.spellId || r.name || r.notes);
  if (!rows.length) return '<p class="on-vazio">Nenhuma magia preparada. Escolha no Passo 4 do Assistente ou clique em +.</p>';
  const nivelDe = r => r.level === "T" || r.level === "0" ? 0 : (parseInt(r.level, 10) || 99);
  const grupos = {};
  rows.forEach(r => { (grupos[nivelDe(r)] = grupos[nivelDe(r)] || []).push(r); });
  const espacos = getSpellSlotRow();
  return Object.keys(grupos).map(Number).sort((a, b) => a - b).map(n => {
    const total = n >= 1 && n <= 9 ? espacos[n - 1] || 0 : 0;
    const gastos = total ? (character.spellSlotsExpended[n] || 0) : 0;
    const cab = n === 0 ? "Truques" : n === 99 ? "Sem círculo" : `${n}º círculo`;
    const slots = total ? `<span class="on-cargas" title="${total - gastos} de ${total} espaços">
        <button type="button" class="uso-btn" data-on-slot="${n}" data-delta="1" ${gastos >= total ? "disabled" : ""} title="Gastar um espaço">−</button>
        <span class="uso-pontos">${Array.from({ length: total }, (_, i) => `<span class="uso-ponto${i < total - gastos ? " is-cheio" : ""}"></span>`).join("")}</span>
        <button type="button" class="uso-btn" data-on-slot="${n}" data-delta="-1" ${gastos <= 0 ? "disabled" : ""} title="Recuperar um espaço">+</button>
      </span>` : "";
    return `<div class="on-magia-grupo">
      <div class="on-magia-cab"><strong>${cab}</strong>${slots}</div>
      ${grupos[n].map(r => htmlLinhaDeMagia(r, "mag")).join("")}
    </div>`;
  }).join("");
}


/**
 * Uma magia da ficha: nome, marcas, o "i" com a regra e, ao lado, o botão de
 * conjurar (que gasta o espaço e marca a Concentração). `prefixo` separa o
 * aberto/fechado da lista de Magias do da tela de combate.
 */
function htmlLinhaDeMagia(r, prefixo) {
  const sp = r.spellId ? DND5E_DATA.spells.find(x => x.id === r.spellId) : null;
  const chave = `${prefixo}:${r.uid}`;
  const tags = [r.c ? '<span class="on-tag" title="Concentração">C</span>' : "", r.r ? '<span class="on-tag" title="Ritual">R</span>' : "",
                r.m ? '<span class="on-tag" title="Componente material">M</span>' : ""].join("");
  const corpo = sp
    ? `<p class="on-magia-meta">${escHtml([sp.school, sp.time, sp.range, sp.components, sp.duration].filter(Boolean).join(" • "))}</p>${formatarTextoDeRegras(sp.desc)}${sp.higherLevels ? `<p><strong>Círculos superiores.</strong> ${escHtml(sp.higherLevels)}</p>` : ""}`
    : `<div class="on-campos">
        <label class="on-campo on-curto"><span>Círculo</span><input type="text" class="form-control" data-on-mag="level" value="${escAttr(r.level)}" placeholder="T, 1..9"></label>
        <label class="on-campo"><span>Nome</span><input type="text" class="form-control" data-on-mag="name" value="${escAttr(r.name)}"></label>
        <label class="on-campo"><span>Tempo</span><input type="text" class="form-control" data-on-mag="time" value="${escAttr(r.time)}"></label>
        <label class="on-campo"><span>Alcance</span><input type="text" class="form-control" data-on-mag="range" value="${escAttr(r.range)}"></label>
      </div>`;
  return `<div class="on-magia-linha" data-uid="${escAttr(r.uid)}">
    <details class="on-magia" data-on-chave="${escAttr(chave)}"${_onAbertos.has(chave) ? " open" : ""}>
      <summary>
        <span class="on-hab-nome">${escHtml(String(r.name || "Magia sem nome").split(" (")[0])}</span>
        ${tags}
        <span class="on-hab-origem">${escHtml([r.time, r.range].filter(Boolean).join(" • "))}</span>
        <span class="on-i" title="O que faz">i</span>
      </summary>
      <div class="on-hab-texto">
        ${corpo}
        <label class="on-campo on-largo"><span>Anotações</span><input type="text" class="form-control" data-on-mag="notes" value="${escAttr(r.notes)}"></label>
        ${r.grantSrc ? `<p class="on-dica">Concedida por ${escHtml(r.grantSrc)}.</p>` : ""}
      </div>
    </details>
    ${sp ? htmlBotaoConjurar(sp, r) : ""}
  </div>`;
}

/* ------------------------------------------------------------ conjurar */

/** Círculos com espaço livre em que a magia pode ser conjurada agora */
function circulosLivres(sp) {
  const totais = getSpellSlotRow();
  const out = [];
  for (let c = Math.max(1, sp.level); c <= 9; c++) {
    if ((totais[c - 1] || 0) - (character.spellSlotsExpended[c] || 0) > 0) out.push(c);
  }
  return out;
}

/** Botão "Conjurar": escolhe o círculo, oferece a conjuração grátis e o ritual */
function htmlBotaoConjurar(sp, r) {
  const gratis = sp.level > 0 && getFreeCastSpells().some(m => m.id === sp.id && !m.gastos);
  const ritual = !!(r && r.r);
  if (sp.level === 0) return `<div class="on-conj"><button type="button" class="on-mini is-conj" data-on-conjurar="${sp.id}" title="Conjurar o truque (anota no histórico)"><i class="fa-solid fa-wand-sparkles"></i> Conjurar</button></div>`;
  const livres = circulosLivres(sp);
  return `<div class="on-conj">
    ${livres.length > 1 ? `<select class="on-circ" data-on-circ="${sp.id}" title="Círculo do espaço">${livres.map(c => `<option value="${c}">${c}º</option>`).join("")}</select>` : ""}
    <button type="button" class="on-mini is-conj" data-on-conjurar="${sp.id}" ${livres.length ? "" : "disabled"}
            title="${livres.length ? `Gasta um espaço de ${livres[0]}º círculo${spellNeedsConcentration(sp) ? " e marca a Concentração" : ""}` : "Sem espaço de magia livre deste círculo ou acima"}">
      <i class="fa-solid fa-wand-sparkles"></i> ${livres.length ? (livres.length === 1 ? `Conjurar ${livres[0]}º` : "Conjurar") : "Sem espaço"}</button>
    ${gratis ? `<button type="button" class="on-mini" data-on-conjurar="${sp.id}" data-gratis="1" title="Conjuração grátis do talento, espécie ou antecedente (volta no Descanso Longo)">Grátis</button>` : ""}
    ${ritual ? `<button type="button" class="on-mini" data-on-conjurar="${sp.id}" data-ritual="1" title="Como Ritual: +10 minutos, sem gastar espaço">Ritual</button>` : ""}
  </div>`;
}

/**
 * Conjura uma magia: gasta o espaço do círculo escolhido (ou a conjuração
 * grátis), troca a Concentração se a magia pedir e anota no histórico.
 */
function conjurarMagia(id, opcoes = {}) {
  const sp = DND5E_DATA.spells.find(x => x.id === id);
  if (!sp) return;
  const nome = sp.name.split(" (")[0];
  let como;
  if (sp.level === 0) como = "truque";
  else if (opcoes.ritual) como = "Ritual";
  else if (opcoes.gratis) {
    character.freeCasts = character.freeCasts || {};
    character.freeCasts[id] = 1;
    como = "grátis";
  } else {
    const livres = circulosLivres(sp);
    const c = livres.includes(opcoes.circulo) ? opcoes.circulo : livres[0];
    if (!c) { showToast(`Sem espaço de magia para ${nome}.`); return; }
    character.spellSlotsExpended[c] = (character.spellSlotsExpended[c] || 0) + 1;
    const total = getSpellSlotRow()[c - 1] || 0;
    como = `${c}º círculo, restam ${total - character.spellSlotsExpended[c]}`;
  }
  let conc = "";
  if (spellNeedsConcentration(sp)) {
    const velha = character.concentracao && character.concentracao !== id ? DND5E_DATA.spells.find(x => x.id === character.concentracao) : null;
    character.concentracao = id;
    conc = velha ? ` • Concentração (encerrou ${velha.name.split(" (")[0]})` : " • Concentração";
  }
  logHpEvent("magia", `Conjurou ${nome} (${como})${conc}`, character.currentHp || 0);
  showToast(`✨ ${nome} (${como})${conc}`);
  renderHpLog();
  recalculateCharacter();
  saveToLocalStorage();
}

/* -------------------------------------------------------- modo combate */

/** Ações que todo personagem tem (Livro do Jogador 2024, cap. 1) */
const ACOES_BASICAS = [
  ["Atacar", "Um ataque com arma ou Ataque Desarmado (mais, com Ataque Extra)."],
  ["Correr", "Ganha deslocamento extra igual ao seu Deslocamento neste turno."],
  ["Desengajar", "Seu movimento não provoca Ataques de Oportunidade neste turno."],
  ["Esquivar", "Ataques contra você têm Desvantagem e você tem Vantagem em salvaguardas de DES até o seu próximo turno."],
  ["Ajudar", "Dá Vantagem ao próximo teste ou ataque de um aliado próximo."],
  ["Esconder", "Teste de DES (Furtividade) CD 15 para ficar Invisível."],
  ["Influenciar", "Teste de CAR ou SAB para convencer uma criatura."],
  ["Estudar", "Teste de INT para lembrar ou analisar algo."],
  ["Procurar", "Teste de SAB para perceber algo."],
  ["Usar Objeto", "Usa um objeto ou poção (beber poção também pode ser Ação Bônus, regra opcional)."],
  ["Preparar", "Escolhe um gatilho e reage com uma ação ou magia quando ele acontece."],
  ["Conjurar Magia", "Conjura uma magia de 1 ação ou usa um item mágico que conjura."]
];

/** Em que momento do turno a habilidade se usa, lendo o resumo (ou o começo do texto) */
function momentosDaHabilidade(h) {
  const ler = (t) => {
    const m = [];
    if (/A[çc][ãa]o B[ôo]nus/i.test(t)) m.push("bonus");
    if (/Rea[çc][ãa]o/i.test(t)) m.push("reacao");
    return m;
  };
  let m = ler(h.resumo || "");
  if (!m.length) m = ler(String(h.texto || "").slice(0, 600));
  return m;
}

function htmlItemDeHabilidade(h, prefixo) {
  const chave = `${prefixo}:${h.grupo}:${h.origem}:${h.nome}`;
  const corpo = h.texto ? formatarTextoDeRegras(h.texto) : `<p>${escHtml(h.resumo || "Sem descrição cadastrada.")}</p>`;
  return `<details class="on-hab is-${h.grupo}" data-on-chave="${escAttr(chave)}"${_onAbertos.has(chave) ? " open" : ""}>
    <summary>
      <span class="on-hab-cabeca">
        <span class="on-hab-nome">${escHtml(h.nome)}</span>
        <span class="on-hab-origem">${escHtml(h.origem)}${h.nivel > 1 ? ` • Nv ${h.nivel}` : ""}</span>
        ${h.uso ? htmlCargas(h.uso) : ""}
        <span class="on-i" title="O que faz">i</span>
      </span>
      ${h.resumo ? `<span class="on-hab-resumo">${escHtml(h.resumo)}</span>` : ""}
    </summary>
    <div class="on-hab-texto">${corpo}</div>
  </details>`;
}

/**
 * A tela de combate: tudo o que se usa no turno, separado por Ação, Ação
 * Bônus e Reação, com o marcador do turno em cima. Ataques rolam, magias
 * conjuram (gastando o espaço) e habilidades gastam carga ali mesmo.
 */
function htmlModoCombate() {
  const t = character.turno || { rodada: 1 };
  const secoes = { acao: [], bonus: [], reacao: [], recursos: [] };

  // Ataques: as linhas da tabela, com a rolagem
  const linhas = (sheetOv().weaponRows || []).filter(r => r.name && (r.atk || r.damage));
  const magiasNosAtaques = new Set();
  linhas.forEach(r => {
    const spellId = String(r.srcId || "").startsWith("spell:") ? String(r.srcId).split(":")[1] : null;
    const sp = spellId ? DND5E_DATA.spells.find(x => x.id === spellId) : null;
    // Bordão Místico se conjura com Ação Bônus, mas o golpe é um ataque da
    // ação Atacar: a linha de ataque fica em Ação e a magia, em Ação Bônus.
    const ehBuff = sp && SPELL_WEAPON_BUFFS[sp.id];
    if (sp && !ehBuff) magiasNosAtaques.add(sp.id);
    const momento = sp && !ehBuff && /^A[çc][ãa]o B[ôo]nus/i.test(sp.time || "") ? "bonus" : "acao";
    secoes[momento].push(`<div class="on-cmb-atk" data-uid="${escAttr(r.uid)}">
      <span class="on-hab-nome">${escHtml(r.name)}</span>
      <span class="on-cmb-num">${escHtml(r.atk)}</span>
      <span class="on-cmb-dano">${escHtml(r.damage)}</span>
      <button type="button" class="on-mini" data-on-atk-rolar title="Rolar ataque e dano"><i class="fa-solid fa-dice-d20"></i> Rolar</button>
      ${sp && sp.level > 0 && !ehBuff ? htmlBotaoConjurar(sp, null) : ""}
    </div>`);
  });

  // Magias pelo tempo de conjuração
  (sheetOv().spellRows || []).filter(r => r.spellId && !magiasNosAtaques.has(r.spellId)).forEach(r => {
    const sp = DND5E_DATA.spells.find(x => x.id === r.spellId);
    if (!sp) return;
    const tempo = sp.time || "";
    const momento = /^A[çc][ãa]o B[ôo]nus/i.test(tempo) ? "bonus" : /^Rea[çc][ãa]o/i.test(tempo) ? "reacao" : /^A[çc][ãa]o/i.test(tempo) ? "acao" : null;
    if (momento) secoes[momento].push(htmlLinhaDeMagia(r, "cmbmag"));
  });

  // Habilidades: Ação Bônus e Reação pelo texto; as com carga sem momento vão para Recursos
  listaDeHabilidades().forEach(h => {
    const m = momentosDaHabilidade(h);
    m.forEach(x => secoes[x].push(htmlItemDeHabilidade(h, "cmb" + x)));
    if (!m.length && h.uso) secoes.recursos.push(htmlItemDeHabilidade(h, "cmbrec"));
  });
  secoes.reacao.push(htmlItemDeHabilidade({ grupo: "recurso", origem: "Todos", nome: "Ataque de Oportunidade",
    resumo: "Quando uma criatura que você vê sai do seu alcance, um ataque corpo a corpo contra ela.", texto: "", nivel: 0 }, "cmbreacao"));

  const marca = (k, rotulo, icone) => `<button type="button" class="on-turno-marca${t[k] ? " is-usada" : ""}" data-on-turno="${k}" title="${t[k] ? "Já usada neste turno" : "Disponível"}">
    <i class="fa-solid ${icone}"></i> ${rotulo}</button>`;
  const AJUDA = {
    acao: "1 por turno: atacar, conjurar uma magia de 1 ação ou outra ação",
    bonus: "1 por turno, só com algo que use Ação Bônus",
    reacao: "1 por rodada, quando o gatilho acontece (até no turno dos outros)",
    recursos: "Usos que se gastam e voltam no descanso"
  };
  const secao = (k, titulo, icone, vazio) => `<section class="on-cmb-secao is-${k}${t[k] ? " is-usada" : ""}">
    <h4><i class="fa-solid ${icone}"></i> ${titulo} <small>${AJUDA[k]}${t[k] ? " — já usada neste turno" : ""}</small></h4>
    ${secoes[k].length ? secoes[k].join("") : `<p class="on-vazio">${vazio}</p>`}
  </section>`;

  return `
    <div class="on-turno">
      <a class="on-turno-pv" href="#hpTracker" title="Ir para Pontos de Vida (dano, cura, condições)"><i class="fa-solid fa-heart-pulse"></i>
        ${character.currentHp || 0}/${(document.getElementById("sheetHpMax") || {}).value || "?"}${character.tempHp ? ` +${character.tempHp}` : ""} PV</a>
      <span class="on-turno-rodada">Rodada <strong>${t.rodada || 1}</strong></span>
      ${marca("acao", "Ação", "fa-circle")}
      ${marca("bonus", "Ação Bônus", "fa-play")}
      ${marca("reacao", "Reação", "fa-rotate-left")}
      ${marca("movimento", "Movimento", "fa-person-running")}
      <button type="button" class="on-mini" data-on-turno-prox title="Começo do seu próximo turno: ação, ação bônus, reação e movimento de volta"><i class="fa-solid fa-forward-step"></i> Próximo turno</button>
      <button type="button" class="on-mini" data-on-turno-fim title="Fim do combate: volta para a rodada 1"><i class="fa-solid fa-flag-checkered"></i> Encerrar</button>
    </div>
    ${secao("acao", "Ação", "fa-circle", "Nenhum ataque ou magia de 1 ação.")}
    <details class="on-acoes-basicas"><summary>Ações que todos têm</summary>
      <div class="on-chips">${ACOES_BASICAS.map(([n, d]) => `<span class="on-chip" title="${escAttr(d)}">${n}</span>`).join("")}</div>
      <ul>${ACOES_BASICAS.map(([n, d]) => `<li><strong>${n}.</strong> ${escHtml(d)}</li>`).join("")}</ul>
    </details>
    ${secao("bonus", "Ação Bônus", "fa-play", "Nada que se use como Ação Bônus.")}
    ${secao("reacao", "Reação", "fa-rotate-left", "")}
    ${secoes.recursos.length ? secao("recursos", "Recursos e cargas", "fa-battery-half", "") : ""}`;
}

/* -------------------------------------------------------- concentração */

/**
 * Em qual magia o personagem está concentrado. O app não tinha onde marcar, e
 * é a pergunta que o Mestre faz a cada dano: "você está concentrado?". Ligar
 * uma segunda magia de Concentração troca a primeira, como manda a regra.
 */
function htmlConcentracaoOnline() {
  const ids = [...new Set([...(character.spellsKnown || []), ...getGrantedSpellEntries().map(g => g.id)])];
  const opcoes = ids.map(id => DND5E_DATA.spells.find(x => x.id === id)).filter(sp => sp && spellNeedsConcentration(sp))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  if (!opcoes.length && !character.concentracao) return "";
  const atual = character.concentracao ? DND5E_DATA.spells.find(x => x.id === character.concentracao) : null;
  return `<div class="on-conc${atual ? " is-on" : ""}">
    <span class="on-conc-rotulo"><i class="fa-solid fa-brain"></i> Concentração</span>
    <select class="form-control" id="onConcSel">
      <option value="">— nenhuma —</option>
      ${opcoes.map(sp => `<option value="${sp.id}"${sp.id === character.concentracao ? " selected" : ""}>${escHtml(sp.name.split(" (")[0])}</option>`).join("")}
    </select>
    ${atual ? `<button type="button" class="on-mini" id="onConcTeste" title="Salvaguarda de Constituição para manter (CD 10 ou metade do dano, o maior)"><i class="fa-solid fa-dice-d20"></i> CON</button>` : ""}
  </div>
  ${atual ? '<p class="on-dica">Ao sofrer dano: salvaguarda de Constituição, CD 10 ou metade do dano (o maior, até 30). Incapacitado ou 0 PV encerra.</p>' : ""}`;
}

/* -------------------------------------------------------------- eventos */

/** Escreve no campo da Ficha Editável e dispara o evento que ela escuta */
function escreverNaFicha(alvo, el, tipoDoEvento) {
  if (el.type === "checkbox") alvo.checked = el.checked;
  else alvo.value = el.value;
  alvo.dispatchEvent(new Event(tipoDoEvento, { bubbles: true }));
}

function setupFichaOnline() {
  const painel = document.getElementById("onlinePanel");
  if (!painel) return;
  const depois = () => { recalculateCharacter(); saveToLocalStorage(); };

  painel.addEventListener("input", (e) => {
    const el = e.target;
    const proxy = el.closest("[data-proxy]");
    if (proxy && proxy.type !== "checkbox") {
      const alvo = document.getElementById(proxy.getAttribute("data-proxy"));
      if (alvo) escreverNaFicha(alvo, proxy, "input");
      return;
    }
    if (el.id === "onHabBusca") {
      _onFiltro.busca = el.value;
      pintarBlocoOnline("onHabilidadesCorpo", htmlHabilidadesOnline());
      return;
    }
    const atk = el.closest("[data-on-atk]");
    if (atk) {
      const row = (sheetOv().weaponRows || []).find(r => r.uid === atk.closest("[data-uid]").getAttribute("data-uid"));
      if (!row) return;
      row[atk.getAttribute("data-on-atk")] = atk.value;
      row.edited = true;
      renderOfWeaponsTable();
      saveToLocalStorage();
      return;
    }
    const mag = el.closest("[data-on-mag]");
    if (mag) {
      const row = (sheetOv().spellRows || []).find(r => r.uid === mag.closest("[data-uid]").getAttribute("data-uid"));
      if (!row) return;
      row[mag.getAttribute("data-on-mag")] = mag.value;
      row.edited = true;
      _ofSpellsSig = null;
      renderOfSpellsTable();
      saveToLocalStorage();
    }
  });

  painel.addEventListener("change", (e) => {
    const el = e.target;
    const proxy = el.closest("[data-proxy]");
    if (proxy) {
      const alvo = document.getElementById(proxy.getAttribute("data-proxy"));
      if (alvo) escreverNaFicha(alvo, proxy, "change");
      depois();
      return;
    }
    const score = el.closest("[data-on-score]");
    if (score) {
      const alvo = document.querySelector(`#sheetContainer [data-ability-score="${score.getAttribute("data-on-score")}"]`);
      if (alvo) { score.blur(); escreverNaFicha(alvo, score, "change"); }
      return;
    }
    if (el.id === "onConcSel") {
      const antes = character.concentracao;
      character.concentracao = el.value || "";
      const sp = DND5E_DATA.spells.find(x => x.id === el.value);
      const velha = DND5E_DATA.spells.find(x => x.id === antes);
      if (sp) logHpEvent("magia", `Concentração: ${sp.name.split(" (")[0]}${velha ? ` (encerrou ${velha.name.split(" (")[0]})` : ""}`, character.currentHp || 0);
      else if (velha) logHpEvent("magia", `Concentração encerrada: ${velha.name.split(" (")[0]}`, character.currentHp || 0);
      el.blur();
      renderHpLog();
      depois();
      return;
    }
    if (el.closest("[data-on-atk], [data-on-mag]")) { el.blur(); depois(); }
  });

  // Abrir e fechar um "i" fica guardado: o redesenho não fecha o que o jogador está lendo
  painel.addEventListener("toggle", (e) => {
    const d = e.target;
    if (!d.matches || !d.matches("details[data-on-chave]")) return;
    const k = d.getAttribute("data-on-chave");
    if (d.open) _onAbertos.add(k); else _onAbertos.delete(k);
  }, true);

  painel.addEventListener("click", (e) => {
    const t = e.target;
    // Botões dentro do <summary> não abrem nem fecham o detalhe
    const noResumo = t.closest("summary") && t.closest("button");
    if (noResumo) e.preventDefault();

    const clicar = t.closest("[data-on-click]");
    if (clicar) {
      const alvo = document.querySelector("#sheetContainer " + clicar.getAttribute("data-on-click"));
      if (alvo) alvo.click();
      return;
    }
    const rolar = t.closest("[data-on-roll]");
    if (rolar) { rollDiceCheck(rolar.getAttribute("data-on-roll"), parseInt(rolar.getAttribute("data-on-mod"), 10) || 0); return; }
    const rolarCampo = t.closest("[data-on-roll-campo]");
    if (rolarCampo) {
      e.preventDefault();
      const campo = document.getElementById(rolarCampo.getAttribute("data-on-roll-campo"));
      rollDiceCheck(rolarCampo.getAttribute("data-on-roll-nome"), parseInt(campo && campo.value, 10) || 0);
      return;
    }
    const grupo = t.closest("[data-on-grupo]");
    if (grupo) {
      _onFiltro.grupo = grupo.getAttribute("data-on-grupo");
      pintarBlocoOnline("onHabGrupos", htmlGruposDeHabilidades());
      pintarBlocoOnline("onHabilidadesCorpo", htmlHabilidadesOnline());
      return;
    }
    const uso = t.closest("[data-on-uso]");
    if (uso) {
      changeFeatureUse(uso.getAttribute("data-on-uso"), Number(uso.getAttribute("data-delta")));
      renderFeatureUses(); renderHpLog(); depois();
      return;
    }
    const slot = t.closest("[data-on-slot]");
    if (slot) {
      changeSpellSlot(Number(slot.getAttribute("data-on-slot")), Number(slot.getAttribute("data-delta")));
      renderHpLog(); depois();
      return;
    }
    const atkRow = t.closest("[data-on-atk-rolar], [data-on-atk-limpar]");
    if (atkRow) {
      const uid = atkRow.closest("[data-uid]").getAttribute("data-uid");
      const tr = document.querySelector(`#sheetWeaponsTableBody tr[data-uid="${uid}"]`);
      if (!tr) return;
      const botoes = tr.querySelectorAll(".of-row-del");
      // Na ficha, o primeiro botão rola e o último limpa
      (atkRow.hasAttribute("data-on-atk-rolar") ? botoes[0] : botoes[botoes.length - 1]).click();
      if (atkRow.hasAttribute("data-on-atk-limpar")) pintarBlocoOnline("onAtaquesCorpo", htmlAtaquesOnline());
      return;
    }
    if (t.closest("#onAddAtaque")) {
      document.getElementById("btnAddSheetWeaponRow").click();
      // Linha nova em branco: aparece aqui com um nome provisório para editar
      const rows = sheetOv().weaponRows;
      const vazia = rows.slice().reverse().find(r => !r.srcId && !r.name);
      if (vazia) vazia.name = "Novo ataque";
      renderOfWeaponsTable();
      pintarBlocoOnline("onAtaquesCorpo", htmlAtaquesOnline());
      const campo = document.querySelector(`#onAtaquesCorpo [data-uid="${vazia ? vazia.uid : ""}"] .on-atk-nome`);
      if (campo) { campo.focus(); campo.select(); }
      saveToLocalStorage();
      return;
    }
    if (t.closest("#onAddMagia")) {
      document.getElementById("btnAddSheetSpellRow").click();
      const rows = sheetOv().spellRows;
      const nova = rows[rows.length - 1];
      if (nova) { nova.name = "Nova magia"; nova.level = "1"; _onAbertos.add(`mag:${nova.uid}`); }
      _ofSpellsSig = null;
      renderOfSpellsTable();
      pintarBlocoOnline("onMagiasCorpo", htmlMagiasOnline());
  const combate = modoCombateLigado();
  painel.classList.toggle("is-combate", combate);
  if (combate) pintarBlocoOnline("onModoCombateCorpo", htmlModoCombate());
      saveToLocalStorage();
      return;
    }
    if (t.closest("#onInspiracao")) { document.getElementById("sheetInspirationBox").click(); return; }
    const conj = t.closest("[data-on-conjurar]");
    if (conj) {
      const id = conj.getAttribute("data-on-conjurar");
      const sel = conj.closest(".on-conj") && conj.closest(".on-conj").querySelector("[data-on-circ]");
      conjurarMagia(id, { circulo: sel ? Number(sel.value) : null, gratis: conj.hasAttribute("data-gratis"), ritual: conj.hasAttribute("data-ritual") });
      return;
    }
    const marcaTurno = t.closest("[data-on-turno]");
    if (marcaTurno) {
      const turno = character.turno = character.turno || { rodada: 1 };
      const k = marcaTurno.getAttribute("data-on-turno");
      turno[k] = !turno[k];
      pintarBlocoOnline("onModoCombateCorpo", htmlModoCombate());
      saveToLocalStorage();
      return;
    }
    if (t.closest("[data-on-turno-prox]") || t.closest("[data-on-turno-fim]")) {
      const fim = !!t.closest("[data-on-turno-fim]");
      const rodada = fim ? 1 : ((character.turno && character.turno.rodada) || 1) + 1;
      character.turno = { rodada };
      if (fim) logHpEvent("combate", "Fim do combate", character.currentHp || 0);
      else showToast(`⚔️ Rodada ${rodada}: ação, ação bônus, reação e movimento de volta.`);
      renderHpLog();
      pintarBlocoOnline("onModoCombateCorpo", htmlModoCombate());
      saveToLocalStorage();
      return;
    }
    if (t.closest("#onConcTeste")) {
      const conSalva = salvaguardasDaFicha().find(s => s.id === "con");
      rollDiceCheck("Concentração (CON)", conSalva ? conSalva.mod : 0);
      return;
    }
    if (t.closest("#onRolarMorte")) { rolarTesteContraAMorte(); return; }
  });
}

/**
 * Teste de Resistência contra a Morte: d20 sem modificador. 10 ou mais é
 * sucesso, 1 conta duas falhas, 20 volta com 1 PV. Marca as bolinhas sozinho.
 */
function rolarTesteContraAMorte() {
  const d = Math.floor(Math.random() * 20) + 1;
  const ds = character.deathSaves = character.deathSaves || {};
  const marcar = (tipo, n) => {
    for (let i = 1; i <= 3 && n > 0; i++) if (!ds[`${tipo}${i}`]) { ds[`${tipo}${i}`] = true; n--; }
  };
  let texto;
  if (d === 20) {
    ["succ", "fail"].forEach(t => [1, 2, 3].forEach(i => { ds[`${t}${i}`] = false; }));
    character.currentHp = 1;
    texto = "20 natural: recupera 1 PV e acorda!";
  } else if (d === 1) { marcar("fail", 2); texto = "1 natural: duas falhas."; }
  else if (d >= 10) { marcar("succ", 1); texto = `${d}: sucesso.`; }
  else { marcar("fail", 1); texto = `${d}: falha.`; }
  const succ = [1, 2, 3].filter(i => ds[`succ${i}`]).length;
  const fail = [1, 2, 3].filter(i => ds[`fail${i}`]).length;
  if (succ >= 3) texto += " Três sucessos: estável.";
  if (fail >= 3) texto += " Três falhas: o personagem morreu.";
  showToast(`💀 Teste contra a Morte — ${texto}`);
  logHpEvent("morte", `Teste contra a Morte: ${texto}`, character.currentHp || 0);
  renderDeathSaves();
  renderHpTracker();
  recalculateCharacter();
  saveToLocalStorage();
}


/* ==========================================================================
   CAMPANHA
   O caderno do jogador: aliados, NPCs, o histórico dos locais por onde o grupo
   passou e as missões. Fica em character.campanha, então salva e exporta com a
   ficha. Cada entrada é um <details>: fechada mostra o resumo, aberta edita.
   ========================================================================== */
const CP_SECOES = [
  { k: "aliados", id: "cpAliados", titulo: "Aliados", icone: "fa-handshake", novo: "Novo aliado",
    vazio: "Companheiros, patronos e quem deve um favor ao grupo.",
    campos: [
      { k: "nome", rot: "Nome" },
      { k: "quem", rot: "Quem é", dica: "anão ferreiro, patrono, mercenário…" },
      { k: "onde", rot: "Onde encontrar", dica: "taverna do Javali, Waterdeep" },
      { k: "notas", rot: "Anotações", area: true, dica: "o que fez pelo grupo, o que pediu em troca…" }
    ] },
  { k: "npcs", id: "cpNpcs", titulo: "NPCs", icone: "fa-users", novo: "Novo NPC",
    vazio: "Gente que o grupo conheceu: amigos, suspeitos e inimigos.",
    atitudes: ["Amigável", "Neutro", "Hostil", "Desconhecida"],
    campos: [
      { k: "nome", rot: "Nome" },
      { k: "papel", rot: "Papel / onde", dica: "guarda do portão, Neverwinter" },
      { k: "atitude", rot: "Atitude", opcoes: ["Desconhecida", "Amigável", "Neutro", "Hostil"] },
      { k: "notas", rot: "Anotações", area: true, dica: "o que sabe, o que quer, segredos…" }
    ] },
  { k: "locais", id: "cpLocais", titulo: "Histórico de locais", icone: "fa-map-location-dot", novo: "Novo local",
    vazio: "Por onde o grupo passou e o que aconteceu lá. O mais novo fica em cima.",
    campos: [
      { k: "nome", rot: "Local" },
      { k: "quando", rot: "Quando", dica: "sessão 4, 15/10" },
      { k: "notas", rot: "O que aconteceu", area: true, dica: "quem estava lá, o que achamos, o que ficou pendente…" }
    ] },
  { k: "missoes", id: "cpMissoes", titulo: "Missões", icone: "fa-scroll", novo: "Nova missão",
    vazio: "Pedidos, contratos e objetivos do grupo.",
    status: ["Ativa", "Concluída", "Falhou"],
    campos: [
      { k: "nome", rot: "Missão" },
      { k: "quem", rot: "Quem pediu", lista: true },
      { k: "recompensa", rot: "Recompensa", dica: "200 PO, um favor do duque…" },
      { k: "status", rot: "Situação", opcoes: ["Ativa", "Concluída", "Falhou"] },
      { k: "notas", rot: "Anotações", area: true, dica: "pistas, prazo, próximos passos…" }
    ] }
];
/** Classe de cor da entrada (atitude do NPC, situação da missão) */
const CP_COR = { "Amigável": "cp-amigavel", "Neutro": "cp-neutro", "Hostil": "cp-hostil",
  "Ativa": "cp-ativa", "Concluída": "cp-concluida", "Falhou": "cp-falhou" };
/** Entradas abertas e o filtro de missões, para sobreviverem ao redesenho */
const _cpAbertos = new Set();
const _cpEstado = { busca: "", missoes: "Ativa" };

function campanhaDaFicha() {
  const base = { nome: "", mestre: "", sessao: "", notas: "", aliados: [], npcs: [], locais: [], missoes: [] };
  const c = character.campanha = { ...base, ...(character.campanha || {}) };
  CP_SECOES.forEach(s => { if (!Array.isArray(c[s.k])) c[s.k] = []; });
  return c;
}

function campanhaVisivel() {
  const w = document.getElementById("mainWorkspace");
  return !!w && w.classList.contains("mode-campanha");
}

/** Resumo da entrada fechada: nome, um detalhe e a etiqueta de atitude/situação */
function cpResumo(secao, it) {
  const sub = { aliados: it.quem, npcs: it.papel, locais: it.quando, missoes: it.quem ? `de ${it.quem}` : "" }[secao.k];
  const chip = secao.k === "npcs" ? (it.atitude && it.atitude !== "Desconhecida" ? it.atitude : "")
    : secao.k === "missoes" ? (it.status || "Ativa") : "";
  return `<span class="cp-item-nome">${escHtml(it.nome || "(sem nome)")}</span>
    ${sub ? `<span class="cp-item-sub">${escHtml(sub)}</span>` : ""}
    ${chip ? `<span class="cp-chip">${escHtml(chip)}</span>` : ""}`;
}

function cpClasse(secao, it) {
  if (secao.k === "aliados") return "cp-aliado";
  if (secao.k === "locais") return "cp-local";
  return CP_COR[secao.k === "npcs" ? it.atitude : (it.status || "Ativa")] || "";
}

function cpCampo(secao, it, f) {
  const ref = `data-cp-item="${secao.k}:${it.id}:${f.k}"`;
  const val = it[f.k] ?? "";
  let ctl;
  if (f.opcoes) {
    ctl = `<select class="form-control" ${ref}>${f.opcoes.map(o => `<option ${o === (val || f.opcoes[0]) ? "selected" : ""}>${o}</option>`).join("")}</select>`;
  } else if (f.area) {
    ctl = `<textarea class="form-control" rows="3" ${ref} placeholder="${escHtml(f.dica || "")}">${escHtml(val)}</textarea>`;
  } else {
    ctl = `<input type="text" class="form-control" ${ref} value="${escHtml(val)}" placeholder="${escHtml(f.dica || "")}" autocomplete="off"${f.lista ? ' list="cpNomes"' : ""}>`;
  }
  return `<label class="on-campo${f.area ? " on-largo" : ""}"><span>${f.rot}</span>${ctl}</label>`;
}

function cpPassaNaBusca(it) {
  const q = _cpEstado.busca;
  if (!q) return true;
  const norm = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return Object.values(it).some(v => typeof v === "string" && norm(v).includes(norm(q)));
}

function renderCampanha() {
  const painel = document.getElementById("campanhaPanel");
  const box = document.getElementById("cpListas");
  if (!painel || !box || !campanhaVisivel()) return;
  if (painel.contains(document.activeElement) && document.activeElement.id !== "cpBusca") return;  // não tira o foco de quem digita
  const c = campanhaDaFicha();

  painel.querySelectorAll("[data-cp-campo]").forEach(el => { el.value = c[el.getAttribute("data-cp-campo")] || ""; });

  box.innerHTML = CP_SECOES.map(secao => {
    let itens = c[secao.k].filter(cpPassaNaBusca);
    const total = c[secao.k].length;
    let filtros = "";
    if (secao.k === "missoes") {
      const conta = st => c.missoes.filter(m => (m.status || "Ativa") === st).length;
      filtros = `<div class="cp-filtros" role="group" aria-label="Filtrar missões">
        ${["Ativa", "Concluída", "Falhou", "Todas"].map(st => `<button type="button" class="cp-filtro ${_cpEstado.missoes === st ? "ativo" : ""}" data-cp-filtro="${st}" aria-pressed="${_cpEstado.missoes === st}">${st === "Todas" ? "Todas" : st === "Ativa" ? "Ativas" : st === "Concluída" ? "Concluídas" : "Falharam"} (${st === "Todas" ? total : conta(st)})</button>`).join("")}
      </div>`;
      if (_cpEstado.missoes !== "Todas" && !_cpEstado.busca) itens = itens.filter(m => (m.status || "Ativa") === _cpEstado.missoes);
    }
    const lista = itens.length ? itens.map(it => `
      <details class="cp-item ${cpClasse(secao, it)}" data-cp-id="${it.id}" ${_cpAbertos.has(it.id) ? "open" : ""}>
        <summary>${cpResumo(secao, it)}</summary>
        <div class="cp-corpo">
          <div class="on-campos">${secao.campos.filter(f => !f.area).map(f => cpCampo(secao, it, f)).join("")}</div>
          ${secao.campos.filter(f => f.area).map(f => cpCampo(secao, it, f)).join("")}
          <button type="button" class="btn btn-secondary btn-sm cp-remover" data-cp-remover="${secao.k}:${it.id}">
            <i class="fa-solid fa-trash"></i> Apagar
          </button>
        </div>
      </details>`).join("")
      : `<p class="on-vazio">${_cpEstado.busca ? "Nada encontrado." : total ? "Nenhuma nesta situação." : secao.vazio}</p>`;
    return `<div class="on-card cp-secao" id="${secao.id}">
      <h3 class="on-titulo"><i class="fa-solid ${secao.icone}"></i> ${secao.titulo} <small>${total}</small>
        <button type="button" class="btn btn-primary btn-sm on-mini" data-cp-novo="${secao.k}"><i class="fa-solid fa-plus"></i> ${secao.novo}</button>
      </h3>
      ${filtros}
      <div class="cp-lista">${lista}</div>
    </div>`;
  }).join("");

  cpAtualizarNomes();
}

/** "Quem pediu" sugere os aliados e NPCs já anotados */
function cpAtualizarNomes() {
  const c = campanhaDaFicha();
  const nomes = [...new Set([...c.aliados, ...c.npcs].map(x => x.nome).filter(Boolean))];
  const dl = document.getElementById("cpNomes");
  if (dl) dl.innerHTML = nomes.map(n => `<option value="${escHtml(n)}">`).join("");
}

/** A campanha inteira em texto, com *negrito* do WhatsApp; campos vazios ficam de fora */
function campanhaEmTexto() {
  const c = campanhaDaFicha();
  const linhas = [];
  const titulo = c.nome || "Campanha";
  linhas.push(`📖 *${titulo}*`);
  const cab = [character.name && `Personagem: ${character.name}`, c.mestre && `Mestre: ${c.mestre}`, c.sessao && `Sessão: ${c.sessao}`].filter(Boolean);
  if (cab.length) linhas.push(cab.join(" · "));
  if (c.notas.trim()) linhas.push("", c.notas.trim());

  const bloco = (icone, nome, itens, linha) => {
    if (!itens.length) return;
    linhas.push("", `${icone} *${nome}* (${itens.length})`);
    itens.forEach(it => {
      const [cabeca, ...resto] = linha(it).filter(Boolean);
      linhas.push(`• ${cabeca}`);
      resto.forEach(r => linhas.push(`   ${r}`));
      if ((it.notas || "").trim()) it.notas.trim().split("\n").forEach(r => linhas.push(`   ${r}`));
    });
  };
  const nome = it => `*${it.nome || "(sem nome)"}*`;
  bloco("🤝", "Aliados", c.aliados, it => [[nome(it), it.quem].filter(Boolean).join(" — "), it.onde && `Onde: ${it.onde}`]);
  bloco("👥", "NPCs", c.npcs, it => [[nome(it), it.papel].filter(Boolean).join(" — ")
    + (it.atitude && it.atitude !== "Desconhecida" ? ` (${it.atitude})` : "")]);
  bloco("🗺️", "Locais", c.locais, it => [[nome(it), it.quando].filter(Boolean).join(" — ")]);
  ["Ativa", "Concluída", "Falhou"].forEach(st => {
    const rot = { "Ativa": "Missões ativas", "Concluída": "Missões concluídas", "Falhou": "Missões que falharam" }[st];
    bloco(st === "Ativa" ? "📜" : st === "Concluída" ? "✅" : "❌", rot, c.missoes.filter(m => (m.status || "Ativa") === st),
      it => [nome(it), it.quem && `Quem pediu: ${it.quem}`, it.recompensa && `Recompensa: ${it.recompensa}`]);
  });
  if (linhas.length <= 2 && !c.notas.trim()) return "";
  return linhas.join("\n");
}

async function copiarCampanha(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    showToast("📋 Campanha copiada: é só colar no WhatsApp ou onde quiser.");
  } catch (err) {
    // Sem permissão de área de transferência (file://, navegador antigo): seleciona para Ctrl+C
    const t = document.createElement("textarea");
    t.value = texto; t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    const ok = document.execCommand && document.execCommand("copy");
    t.remove();
    showToast(ok ? "📋 Campanha copiada." : "Não deu para copiar neste navegador.");
  }
}

function bindCampanha() {
  const painel = document.getElementById("campanhaPanel");
  if (!painel) return;

  document.getElementById("cpCopiar").addEventListener("click", () => {
    const texto = campanhaEmTexto();
    if (!texto) { showToast("A campanha ainda está vazia."); return; }
    copiarCampanha(texto);
  });
  document.getElementById("cpCompartilhar").addEventListener("click", async () => {
    const texto = campanhaEmTexto();
    if (!texto) { showToast("A campanha ainda está vazia."); return; }
    // Celular: abre o menu de compartilhar do aparelho. Computador sem ele: copia.
    if (navigator.share) {
      try { await navigator.share({ title: campanhaDaFicha().nome || "Campanha", text: texto }); return; }
      catch (err) { if (err && err.name === "AbortError") return; }
    }
    copiarCampanha(texto);
  });

  painel.addEventListener("input", ev => {
    const el = ev.target;
    if (el.id === "cpBusca") { _cpEstado.busca = el.value.trim(); renderCampanha(); return; }
    const c = campanhaDaFicha();
    const campo = el.getAttribute("data-cp-campo");
    if (campo) { c[campo] = el.value; saveToLocalStorage(); return; }
    const ref = el.getAttribute("data-cp-item");
    if (!ref) return;
    const [k, id, f] = ref.split(":");
    const it = c[k].find(x => x.id === id);
    if (!it) return;
    it[f] = el.value;
    saveToLocalStorage();
    // O resumo da entrada acompanha o que se digita, sem redesenhar a lista
    const det = el.closest(".cp-item");
    const secao = CP_SECOES.find(s => s.k === k);
    if (det && secao) {
      det.querySelector("summary").innerHTML = cpResumo(secao, it);
      det.className = `cp-item ${cpClasse(secao, it)}`;
    }
  });

  // Mudar a situação da missão tira ela do filtro: redesenha ao sair do campo
  painel.addEventListener("change", ev => {
    if (ev.target.matches("select[data-cp-item]")) { ev.target.blur(); renderCampanha(); }
  });
  painel.addEventListener("focusout", ev => {
    if (ev.target.matches("[data-cp-item^='aliados:'], [data-cp-item^='npcs:']")) cpAtualizarNomes();
  });

  painel.addEventListener("toggle", ev => {
    const det = ev.target;
    if (!det.matches || !det.matches(".cp-item")) return;
    const id = det.getAttribute("data-cp-id");
    if (det.open) _cpAbertos.add(id); else _cpAbertos.delete(id);
  }, true);

  painel.addEventListener("click", ev => {
    const novo = ev.target.closest("[data-cp-novo]");
    if (novo) {
      const k = novo.getAttribute("data-cp-novo");
      const c = campanhaDaFicha();
      const it = { id: "cp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome: "" };
      if (k === "missoes") { it.status = "Ativa"; _cpEstado.missoes = "Ativa"; }
      if (k === "npcs") it.atitude = "Desconhecida";
      if (k === "locais" && c.sessao) it.quando = c.sessao;
      c[k].unshift(it);                 // o mais novo em cima
      _cpAbertos.add(it.id);
      _cpEstado.busca = "";
      const busca = document.getElementById("cpBusca");
      if (busca) busca.value = "";
      saveToLocalStorage();
      if (document.activeElement) document.activeElement.blur();
      renderCampanha();
      const campo = painel.querySelector(`[data-cp-item="${k}:${it.id}:nome"]`);
      if (campo) campo.focus();
      return;
    }
    const rem = ev.target.closest("[data-cp-remover]");
    if (rem) {
      const [k, id] = rem.getAttribute("data-cp-remover").split(":");
      const c = campanhaDaFicha();
      const it = c[k].find(x => x.id === id);
      if (!it || !confirm(`Apagar "${it.nome || "sem nome"}"?`)) return;
      c[k] = c[k].filter(x => x.id !== id);
      _cpAbertos.delete(id);
      saveToLocalStorage();
      rem.blur();
      renderCampanha();
      return;
    }
    const filtro = ev.target.closest("[data-cp-filtro]");
    if (filtro) { _cpEstado.missoes = filtro.getAttribute("data-cp-filtro"); renderCampanha(); }
  });
}

/* ==========================================================================
   GOOGLE DRIVE & VÍNCULO COM AS MESAS DO MESTRE (/dnd ⇄ Google Drive ⇄ /rpg)
   Suporta:
   - Uma mesma ficha pertencer a mais de uma mesa simultaneamente (`mesasVinculadas`)
   - Várias fichas do mesmo jogador (inclusive do próprio Mestre) na mesma mesa
   ========================================================================== */
const DND_MESA_INVITE_KEY = "dnd55_mesa_convite";
const DND_MESAS_LISTA_KEY = "dnd55_mesas_conhecidas";
let _ultimaEdicaoLocal = 0;
// Só o que a pessoa faz conta como edição (ver saveToLocalStorage).
["input", "change", "click"].forEach(tipo => document.addEventListener(tipo, (e) => {
  if (!e.isTrusted) return;
  if (tipo === "click" && !(e.target.closest && e.target.closest("button, label, input, select, [role=button], .of-prof-mark"))) return;
  _interacaoUsuarioEm = Date.now();
  if (tipo !== "click") _digitacaoEm = Date.now();
}, true));

/** Fichas excluídas neste aparelho: { id: quando } — a sincronização não as traz de volta */
const DND_EXCLUIDAS_KEY = "dnd55_fichas_excluidas";
function fichasExcluidas() {
  try { return JSON.parse(localStorage.getItem(DND_EXCLUIDAS_KEY) || "{}") || {}; } catch (e) { return {}; }
}
function marcarFichaExcluida(id, quando = new Date().toISOString()) {
  if (!id) return;
  const mapa = fichasExcluidas();
  mapa[id] = quando;
  try { localStorage.setItem(DND_EXCLUIDAS_KEY, JSON.stringify(mapa)); } catch (e) {}
}
/** A cópia `ficha` foi editada depois da exclusão? (aí é trabalho novo e volta) */
function excluidaAntesDe(ficha, quando) {
  return !!quando && !(String((ficha && ficha.editadoEm) || "") > quando);
}

/**
 * Qual cópia vale: a editada por último pela pessoa (`editadoEm`). Cópia que o
 * Mestre enviou nunca substitui a do jogador inteira (dela só vale a vida).
 * Fichas antigas, sem `editadoEm` nos dois lados, seguem o horário de envio.
 */
function remotaEhMaisNova(remota, local, mtimeRemoto) {
  if (!local) return true;
  if (remota && remota.driveLastUpdatedBy === "mestre") return false;
  const r = String((remota && remota.editadoEm) || "");
  const l = String(local.editadoEm || "");
  if (r || l) return r > l;
  return !!(mtimeRemoto && local.driveModifiedTime && mtimeRemoto > local.driveModifiedTime);
}
let _driveSaveTimer = null;
let _recalculandoParaNuvem = false;
let _salvandoNoDrive = false;
let _sincronizandoDriveJogador = false;

function registrarEdicaoLocalDnd() {
  _ultimaEdicaoLocal = Date.now();
}

/**
 * Retorna a lista única de todas as mesas às quais uma ficha pertence.
 */
function obterMesasDaFicha(ficha) {
  if (!ficha) return [];
  if (window.VDGoogleDrive && typeof window.VDGoogleDrive.extractMesasFromCharacter === "function") {
    return window.VDGoogleDrive.extractMesasFromCharacter(ficha);
  }
  const map = new Map();
  const add = (m) => {
    if (!m || !m.mesaId) return;
    const id = String(m.mesaId).trim();
    if (!id) return;
    map.set(id, {
      mesaId: id,
      mestreEmail: String(m.mestreEmail || "").toLowerCase().trim(),
      nomeMesa: String(m.nomeMesa || "Mesa do Mestre").trim(),
      driveFileId: m.driveFileId || ficha.driveFileId || null,
      vinculadaEm: m.vinculadaEm || new Date().toISOString()
    });
  };
  if (Array.isArray(ficha.mesasVinculadas)) ficha.mesasVinculadas.forEach(add);
  if (ficha.mesaVinculada && ficha.mesaVinculada.mesaId) add(ficha.mesaVinculada);
  return Array.from(map.values());
}

function adicionarMesaNaFicha(ficha, mesaInfo) {
  if (!ficha || !mesaInfo || !mesaInfo.mesaId) return [];
  const lista = obterMesasDaFicha(ficha);
  const idx = lista.findIndex(m => m.mesaId === mesaInfo.mesaId);
  const entrada = {
    mesaId: String(mesaInfo.mesaId).trim(),
    mestreEmail: String(mesaInfo.mestreEmail || (idx >= 0 ? lista[idx].mestreEmail : "") || "").toLowerCase().trim(),
    nomeMesa: String(mesaInfo.nomeMesa || (idx >= 0 ? lista[idx].nomeMesa : "") || "Mesa do Mestre").trim(),
    driveFileId: mesaInfo.driveFileId || ficha.driveFileId || null,
    vinculadaEm: new Date().toISOString()
  };
  if (idx >= 0) lista[idx] = entrada;
  else lista.push(entrada);
  ficha.mesasVinculadas = lista;
  ficha.mesaVinculada = entrada;
  return lista;
}

/**
 * Retorna todas as mesas conhecidas pelo usuário neste navegador (convites abertos,
 * mesas vinculadas nas fichas salvas e mesas criadas pelo próprio Mestre no /rpg).
 */
function obterMesasConhecidasDnd() {
  const map = new Map();
  const add = (m) => {
    if (!m || !(m.mesaId || m.id)) return;
    const id = String(m.mesaId || m.id).trim();
    if (!id) return;
    const prev = map.get(id) || {};
    map.set(id, {
      mesaId: id,
      mestreEmail: String(m.mestreEmail || prev.mestreEmail || "").toLowerCase().trim(),
      nomeMesa: String(m.nomeMesa || m.nome || prev.nomeMesa || "Mesa do Mestre").trim()
    });
  };

  try {
    const salvas = JSON.parse(localStorage.getItem(DND_MESAS_LISTA_KEY) || "[]");
    if (Array.isArray(salvas)) salvas.forEach(add);
  } catch (e) {}

  try {
    const conv = JSON.parse(localStorage.getItem(DND_MESA_INVITE_KEY) || "null");
    if (conv && conv.mesaId) add(conv);
  } catch (e) {}

  // Se o próprio usuário é Mestre no /rpg neste navegador, inclui as mesas do /rpg automaticamente!
  try {
    const user = window.VDGoogleDrive && window.VDGoogleDrive.getUser();
    const emailAtual = (user && user.email) || "";
    const mesaRpg = JSON.parse(localStorage.getItem("rpg_mesa_config") || "null");
    if (mesaRpg && mesaRpg.id) {
      add({ mesaId: mesaRpg.id, nomeMesa: mesaRpg.nome || "Minha Mesa (/rpg)", mestreEmail: emailAtual });
    }
    const listaMesasRpg = JSON.parse(localStorage.getItem("rpg_mesas_lista") || "[]");
    if (Array.isArray(listaMesasRpg)) {
      listaMesasRpg.forEach(m => {
        if (m && m.id) add({ mesaId: m.id, nomeMesa: m.nome || "Minha Mesa (/rpg)", mestreEmail: emailAtual });
      });
    }
  } catch (e) {}

  // Também inclui mesas já presentes na ficha aberta ou nas fichas salvas
  obterMesasDaFicha(character).forEach(add);
  try {
    const chars = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    chars.forEach(c => obterMesasDaFicha(c).forEach(add));
  } catch (e) {}

  return Array.from(map.values());
}

function registrarMesaConhecidaDnd(mesaInfo, tornarAtiva = true) {
  if (!mesaInfo || !mesaInfo.mesaId) return null;
  const limpa = {
    mesaId: String(mesaInfo.mesaId).trim(),
    mestreEmail: String(mesaInfo.mestreEmail || "").toLowerCase().trim(),
    nomeMesa: String(mesaInfo.nomeMesa || "Mesa do Mestre").trim()
  };
  try {
    const todas = obterMesasConhecidasDnd();
    const idx = todas.findIndex(m => m.mesaId === limpa.mesaId);
    if (idx >= 0) todas[idx] = Object.assign({}, todas[idx], limpa);
    else todas.push(limpa);
    localStorage.setItem(DND_MESAS_LISTA_KEY, JSON.stringify(todas));
    if (tornarAtiva) {
      localStorage.setItem(DND_MESA_INVITE_KEY, JSON.stringify(limpa));
    }
  } catch (e) {}
  return limpa;
}

function lerConviteDaMesaNaUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const mesaId = params.get("mesa");
    if (mesaId && /^[\w-]+$/.test(mesaId)) {
      const convite = {
        mesaId: mesaId.trim(),
        mestreEmail: (params.get("mestre") || "").trim().toLowerCase(),
        nomeMesa: (params.get("nome") || "Mesa do Mestre").trim()
      };
      return registrarMesaConhecidaDnd(convite, true);
    }
  } catch (e) {}
  return obterConviteMesaAtivo();
}

function obterConviteMesaAtivo() {
  try {
    const raw = localStorage.getItem(DND_MESA_INVITE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.mesaId) return parsed;
    }
  } catch (e) {}
  const mesasFicha = obterMesasDaFicha(character);
  if (mesasFicha.length > 0) return mesasFicha[mesasFicha.length - 1];
  const conhecidas = obterMesasConhecidasDnd();
  if (conhecidas.length > 0) return conhecidas[0];
  return null;
}

function interpretarEntradaDeMesa(textoBruto) {
  const txt = String(textoBruto || "").trim();
  if (!txt) return null;
  try {
    if (txt.includes("mesa=")) {
      const u = new URL(txt, window.location.origin);
      const mid = u.searchParams.get("mesa");
      if (mid && /^[\w-]+$/.test(mid)) {
        return {
          mesaId: mid.trim(),
          mestreEmail: (u.searchParams.get("mestre") || "").trim().toLowerCase(),
          nomeMesa: (u.searchParams.get("nome") || "Mesa do Mestre").trim()
        };
      }
    }
  } catch (e) {}
  const m = txt.match(/mesa_[a-zA-Z0-9_-]+/);
  if (m) {
    return { mesaId: m[0], mestreEmail: "", nomeMesa: "Mesa (" + m[0].slice(-4) + ")" };
  }
  if (/^[\w-]{4,50}$/.test(txt)) {
    return { mesaId: txt, mestreEmail: "", nomeMesa: "Mesa (" + txt.slice(-4) + ")" };
  }
  return null;
}

function pedirNovaMesaDnd() {
  const entrada = prompt(
    "Cole o Link de Convite enviado pelo Mestre (ex: https://valedrone.com.br/dnd/?mesa=...) ou o código da mesa:"
  );
  if (!entrada) return null;
  const info = interpretarEntradaDeMesa(entrada);
  if (!info) {
    showToast("⚠️ Link ou código de mesa inválido.");
    return null;
  }
  if (info.nomeMesa.startsWith("Mesa (")) {
    const nomeCustom = prompt("Qual o nome desta Mesa/Campanha?", info.nomeMesa);
    if (nomeCustom && nomeCustom.trim()) info.nomeMesa = nomeCustom.trim();
  }
  const registrada = registrarMesaConhecidaDnd(info, true);
  atualizarSeletoresDeMesaDnd();
  atualizarBannerMesaDnd();
  renderSavedCharsList();
  showToast(`🎲 Mesa "${registrada.nomeMesa}" selecionada! Agora você pode vincular suas fichas a ela.`);
  return registrada;
}

function atualizarSeletoresDeMesaDnd() {
  const todas = obterMesasConhecidasDnd();
  const ativa = obterConviteMesaAtivo();
  const selBanner = document.getElementById("mesaAlvoSelectDnd");
  const selModal = document.getElementById("modalMesaSelect");
  const barModal = document.getElementById("modalMesaBar");

  [selBanner, selModal].forEach(sel => {
    if (!sel) return;
    if (todas.length === 0) {
      sel.innerHTML = `<option value="">— nenhuma mesa adicionada —</option>`;
      if (sel === selBanner) sel.hidden = true;
      return;
    }
    if (sel === selBanner) sel.hidden = todas.length <= 1;
    sel.innerHTML = todas.map(m =>
      `<option value="${escAttr(m.mesaId)}"${ativa && ativa.mesaId === m.mesaId ? " selected" : ""}>🎲 ${escHtml(m.nomeMesa || m.mesaId)}</option>`
    ).join("");
  });

  if (barModal) {
    const btnTodas = document.getElementById("btnModalVincularTodas");
    if (btnTodas) btnTodas.disabled = todas.length === 0;
  }
}

function atualizarBotoesGoogleDnd() {
  const btnHeader = document.getElementById("btnGoogleAuthDnd");
  const lblHeader = document.getElementById("lblGoogleAuthDnd");
  const logado = window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn();
  const user = window.VDGoogleDrive && window.VDGoogleDrive.getUser();

  const reconectar = logado && window.VDGoogleDrive.precisaReconectar && window.VDGoogleDrive.precisaReconectar();

  if (btnHeader && lblHeader) {
    if (logado && user && reconectar) {
      btnHeader.classList.remove("is-logged");
      lblHeader.textContent = "⚠️ Reconectar";
      btnHeader.title = `O acesso ao Google Drive de ${user.email} venceu. Clique para reconectar.`;
    } else if (logado && user) {
      btnHeader.classList.add("is-logged");
      const nomeCurto = (user.name || user.email || "Drive").split(" ")[0];
      lblHeader.textContent = `☁️ ${nomeCurto}`;
      btnHeader.title = `Conectado ao Google Drive como ${user.email} (clique para gerenciar fichas no Drive)`;
    } else {
      btnHeader.classList.remove("is-logged");
      lblHeader.textContent = "Entrar com Gmail";
      btnHeader.title = "Conectar conta Gmail para salvar suas fichas online no Google Drive";
    }
  }
  atualizarBarraDriveModal();
  atualizarSeletoresDeMesaDnd();
  atualizarBannerMesaDnd();
}

function atualizarBarraDriveModal() {
  const statusEl = document.getElementById("driveModalStatus");
  const btnLogin = document.getElementById("btnModalGoogleLogin");
  const btnSync = document.getElementById("btnModalSyncDrive");
  const btnLogout = document.getElementById("btnModalGoogleLogout");

  const logado = window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn();
  const user = window.VDGoogleDrive && window.VDGoogleDrive.getUser();

  const reconectar = logado && window.VDGoogleDrive.precisaReconectar && window.VDGoogleDrive.precisaReconectar();

  if (btnLogin) {
    btnLogin.hidden = !!logado && !reconectar;
    btnLogin.innerHTML = reconectar
      ? '<i class="fa-brands fa-google"></i> Reconectar Google'
      : '<i class="fa-brands fa-google"></i> Conectar Gmail';
  }
  if (btnSync) btnSync.hidden = !logado || reconectar;
  if (btnLogout) btnLogout.hidden = !logado;
  if (statusEl) {
    if (logado && user && reconectar) {
      statusEl.innerHTML = `<i class="fa-brands fa-google-drive" style="color:#f59e0b;"></i> <span>O acesso ao Google Drive de <strong>${escHtml(user.email || user.name)}</strong> venceu. Clique em <strong>Reconectar Google</strong> para voltar a salvar no Drive.</span>`;
    } else if (logado && user) {
      statusEl.innerHTML = `<i class="fa-brands fa-google-drive" style="color:#22c55e;"></i> <span>Conectado como <strong>${escHtml(user.email || user.name)}</strong> — suas fichas salvas ficam online na pasta <em>ValeDrone RPG</em> do seu Google Drive.</span>`;
    } else {
      statusEl.innerHTML = `<i class="fa-brands fa-google-drive"></i> <span>Faça login com o Gmail para salvar suas fichas online no seu Google Drive.</span>`;
    }
  }
}

function atualizarBannerMesaDnd() {
  const banner = document.getElementById("mesaInviteBanner");
  if (!banner) return;
  const convite = obterConviteMesaAtivo();
  const mesasDaFicha = obterMesasDaFicha(character);
  const todasConhecidas = obterMesasConhecidasDnd();

  if (!convite && mesasDaFicha.length === 0 && todasConhecidas.length === 0) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  atualizarSeletoresDeMesaDnd();

  const titleEl = document.getElementById("mesaInviteTitle");
  const subEl = document.getElementById("mesaInviteSub");
  const lblBtn = document.getElementById("lblVincularFichaMesa");
  const btnCopyLink = document.getElementById("btnCopiarLinkDriveFicha");
  const chipsRow = document.getElementById("mesaChipsFichaAtual");

  const mesaAlvo = convite || mesasDaFicha[mesasDaFicha.length - 1] || todasConhecidas[0];
  const jaVinculadaNestaMesa = !!(mesaAlvo && mesasDaFicha.some(m => m.mesaId === mesaAlvo.mesaId));

  if (chipsRow) {
    if (mesasDaFicha.length > 0) {
      chipsRow.innerHTML = `<span style="font-size:0.73rem;color:#cbd5e1;align-self:center;">Mesas desta ficha (${mesasDaFicha.length}):</span>` +
        mesasDaFicha.map(m => `
          <span class="mesa-badge-chip" title="Sincronizada com ${escAttr(m.nomeMesa || m.mesaId)}">
            <i class="fa-solid fa-link"></i> ${escHtml(m.nomeMesa || m.mesaId)}
            <button type="button" class="mesa-chip-del" data-banner-unlink="${escAttr(m.mesaId)}" title="Desvincular desta mesa">×</button>
          </span>
        `).join("");
      chipsRow.querySelectorAll("[data-banner-unlink]").forEach(btn => {
        btn.addEventListener("click", () => {
          desvincularFichaDaMesa(character.id, btn.getAttribute("data-banner-unlink"));
        });
      });
    } else {
      chipsRow.innerHTML = "";
    }
  }

  if (jaVinculadaNestaMesa) {
    banner.classList.add("vinculada");
    if (titleEl) {
      titleEl.textContent = `🟢 Ficha "${character.name || "Sem nome"}" vinculada a ${mesasDaFicha.length} mesa(s) — Ativa: ${mesaAlvo.nomeMesa || "Mesa do Mestre"}`;
    }
    if (subEl) {
      subEl.textContent = `Sincronização ao vivo ativa no Google Drive. Você pode vincular esta mesma ficha a outras mesas (+ Outra Mesa) ou vincular outros personagens seus em "Escolher de Salvos".`;
    }
    if (lblBtn) lblBtn.textContent = "Sincronizar Agora";
    if (btnCopyLink) btnCopyLink.hidden = !character.driveFileId;
  } else {
    banner.classList.remove("vinculada");
    if (titleEl) {
      titleEl.textContent = `🎲 Mesa selecionada: ${mesaAlvo ? (mesaAlvo.nomeMesa || "Mesa do Mestre") : "Mesa"}${mesaAlvo && mesaAlvo.mestreEmail ? ` (${mesaAlvo.mestreEmail})` : ""}`;
    }
    if (subEl) {
      subEl.textContent = mesasDaFicha.length > 0
        ? `Esta ficha já participa de ${mesasDaFicha.length} mesa(s). Clique em "Vincular à ${mesaAlvo ? mesaAlvo.nomeMesa : 'Mesa'}" para incluí-la também nesta mesa!`
        : `Clique em "Vincular Ficha Atual" para incluí-la na mesa, ou use "Escolher de Salvos" para colocar vários personagens seus na mesma mesa.`;
    }
    if (lblBtn) lblBtn.textContent = `Vincular a ${mesaAlvo ? (mesaAlvo.nomeMesa || "Mesa").slice(0, 20) : "Mesa"}`;
    if (btnCopyLink) btnCopyLink.hidden = !character.driveFileId;
  }
}

function atualizarMetadadosDriveLocal(charId, driveMeta, mesaInfo) {
  if (character && character.id === charId) {
    character.driveFileId = driveMeta.id;
    character.driveModifiedTime = driveMeta.modifiedTime;
    if (mesaInfo) adicionarMesaNaFicha(character, mesaInfo);
    try { localStorage.setItem("dnd55_active_character", JSON.stringify(character)); } catch (e) {}
  }
  try {
    const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    const idx = savedList.findIndex(c => c.id === charId);
    if (idx >= 0) {
      savedList[idx].driveFileId = driveMeta.id;
      savedList[idx].driveModifiedTime = driveMeta.modifiedTime;
      if (mesaInfo) adicionarMesaNaFicha(savedList[idx], mesaInfo);
      localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));
    }
  } catch (e) {}
}

function agendarSalvarFichaNoDrive(charObj, imediato = false, esperaMs = null) {
  if (!window.VDGoogleDrive || !window.VDGoogleDrive.isLoggedIn()) return;
  if (_fichaDoMestre && !imediato) return;
  if (_recalculandoParaNuvem) return;
  clearTimeout(_driveSaveTimer);
  // Edições em sequência (cliques de PV, perícias...) viram um envio só.
  const delay = esperaMs !== null ? esperaMs : (imediato ? 150 : 5000);
  _driveSaveTimer = setTimeout(async () => {
    if (_salvandoNoDrive) {             // outro envio em andamento: tenta logo depois
      agendarSalvarFichaNoDrive(charObj, imediato, 2000);
      return;
    }
    // Excluída depois da última edição: não reenviar (voltaria para a mesa)
    if (excluidaAntesDe(charObj, fichasExcluidas()[charObj.id])) return;
    _salvandoNoDrive = true;
    try {
      if (character && charObj && character.id === charObj.id) {
        // O recálculo salva no aparelho, e salvar agenda um envio à nuvem: sem
        // esta trava, cada envio agendava o seguinte e a aba parada mandava
        // ~100 envios por minuto. O serviço de nuvem limita por IP e a mesa
        // inteira (mesmo Wi-Fi) ficava sem sincronizar.
        _recalculandoParaNuvem = true;
        try { recalculateCharacter(); } finally { _recalculandoParaNuvem = false; }
      }
      // Ficha de jogador aberta pelo painel do Mestre: o salvamento é do Mestre
      // (não passa por cima da cópia do jogador nem vira ficha da conta dele).
      const res = await window.VDGoogleDrive.saveSheetToDrive(charObj, { updatedBy: _fichaDoMestre ? "mestre" : "jogador" });
      if (res && res.nuvemFalhou) {
        // A nuvem recusou (limite de envios ou sem rede): tenta de novo quando
        // ela liberar, para a mesa não ficar com a versão antiga.
        const est = window.VDGoogleDrive.estadoNuvem ? window.VDGoogleDrive.estadoNuvem() : { esperaMs: 30000 };
        setTimeout(() => agendarSalvarFichaNoDrive(charObj, false, 0), Math.max(15000, est.esperaMs + 2000));
      }
      if (res && res.id) {
        atualizarMetadadosDriveLocal(charObj.id, res);
        if (imediato) {
          if (res.nuvemFalhou) {
            const est = window.VDGoogleDrive.estadoNuvem ? window.VDGoogleDrive.estadoNuvem() : {};
            showToast(`⚠️ Salvo no Drive, mas a nuvem da mesa falhou (${est.ultimoErro || "tentando novamente"}).`);
          } else {
            showToast(`☁️ Ficha "${charObj.name || "sem nome"}" salva no Google Drive!`);
          }
          renderSavedCharsList();
          atualizarBannerMesaDnd();
        }
      }
    } catch (err) {
      console.warn("Aviso ao salvar ficha no Google Drive:", err);
      if (imediato) showToast("⚠️ Não foi possível salvar no Google Drive: " + err.message);
    } finally {
      _salvandoNoDrive = false;
    }
  }, delay);
}

/**
 * Vincula qualquer ficha (a aberta na tela ou uma da lista de Salvos) a uma Mesa específica,
 * preservando todas as outras mesas às quais a ficha já pertence.
 */
async function vincularFichaEspecificaAMesa(fichaAlvo, mesaAlvo, opcoes = {}) {
  if (!fichaAlvo) return false;
  let mesa = mesaAlvo || obterConviteMesaAtivo();
  if (!mesa || !mesa.mesaId) {
    mesa = pedirNovaMesaDnd();
    if (!mesa || !mesa.mesaId) return false;
  }

  try {
    if (!window.VDGoogleDrive.isLoggedIn()) {
      await window.VDGoogleDrive.login();
      atualizarBotoesGoogleDnd();
    }
    const user = window.VDGoogleDrive.getUser();
    if (!fichaAlvo.playerName && user && (user.name || user.email)) {
      fichaAlvo.playerName = user.name || user.email;
      if (character && character.id === fichaAlvo.id) {
        const inPlayer = document.getElementById("inputPlayerName");
        if (inPlayer) inPlayer.value = fichaAlvo.playerName;
      }
    }

    if (character && character.id === fichaAlvo.id) {
      recalculateCharacter();
    }

    registrarMesaConhecidaDnd(mesa, true);
    adicionarMesaNaFicha(fichaAlvo, mesa);

    if (!opcoes.silencioso) {
      showToast(`☁️ Vinculando "${fichaAlvo.name || "sem nome"}" à ${mesa.nomeMesa || "Mesa"}...`);
    }

    const res = await window.VDGoogleDrive.saveSheetToDrive(fichaAlvo, {
      mesaId: mesa.mesaId,
      mestreEmail: mesa.mestreEmail || "",
      nomeMesa: mesa.nomeMesa || "Mesa do Mestre",
      updatedBy: "jogador"
    });

    await window.VDGoogleDrive.shareSheetWithMaster(res.id, mesa.mestreEmail);

    fichaAlvo.driveFileId = res.id;
    fichaAlvo.driveModifiedTime = res.modifiedTime;
    fichaAlvo.driveOwnerEmail = (user && user.email) || fichaAlvo.driveOwnerEmail || "";
    adicionarMesaNaFicha(fichaAlvo, Object.assign({}, mesa, { driveFileId: res.id }));

    // Sincroniza no estado ativo e na lista de salvos
    if (character && character.id === fichaAlvo.id) {
      character.driveFileId = fichaAlvo.driveFileId;
      character.driveModifiedTime = fichaAlvo.driveModifiedTime;
      character.driveOwnerEmail = fichaAlvo.driveOwnerEmail;
      character.mesasVinculadas = fichaAlvo.mesasVinculadas;
      character.mesaVinculada = fichaAlvo.mesaVinculada;
      localStorage.setItem("dnd55_active_character", JSON.stringify(character));
    }

    const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    const idx = savedList.findIndex(c => c.id === fichaAlvo.id);
    if (idx >= 0) savedList[idx] = fichaAlvo;
    else savedList.push(fichaAlvo);
    localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));

    atualizarBannerMesaDnd();
    renderSavedCharsList();
    if (!opcoes.silencioso) {
      if (res && res.nuvemFalhou) {
        const est = window.VDGoogleDrive.estadoNuvem ? window.VDGoogleDrive.estadoNuvem() : {};
        showToast(`⚠️ Ficha salva no Drive, mas o envio à mesa falhou (${est.ultimoErro || "tente novamente em 1 min"}).`);
      } else {
        const totalMesas = obterMesasDaFicha(fichaAlvo).length;
        showToast(`🎲 "${fichaAlvo.name || "Sem nome"}" vinculada à ${mesa.nomeMesa} (Cód: ${String(mesa.mesaId || "").slice(-6)})! (${totalMesas} mesa(s))`);
      }
    }
    return true;
  } catch (err) {
    if (!opcoes.silencioso) {
      showToast("❌ Não foi possível vincular a ficha: " + (err.message || err));
    }
    return false;
  }
}

/**
 * Permite escolher outra mesa conhecida ou colar um novo convite para vincular a mesma ficha a mais de uma mesa.
 */
async function vincularFichaAOutraMesaDialog(fichaAlvo) {
  if (!fichaAlvo) return;
  const jaVinculadas = new Set(obterMesasDaFicha(fichaAlvo).map(m => m.mesaId));
  const outrasConhecidas = obterMesasConhecidasDnd().filter(m => !jaVinculadas.has(m.mesaId));

  if (outrasConhecidas.length > 0) {
    const opcoesTxt = outrasConhecidas.map((m, i) => `${i + 1} - ${m.nomeMesa} (${m.mesaId})`).join("\n");
    const resp = prompt(
      `Vincular "${fichaAlvo.name || "Sem nome"}" também a qual mesa?\n\n` +
      `Digite o número de uma mesa já conhecida abaixo OU cole o Link/Código de uma nova mesa:\n\n` +
      opcoesTxt,
      "1"
    );
    if (!resp) return;
    const num = parseInt(resp.trim(), 10);
    if (num >= 1 && num <= outrasConhecidas.length && String(num) === resp.trim()) {
      await vincularFichaEspecificaAMesa(fichaAlvo, outrasConhecidas[num - 1]);
      return;
    }
    const nova = interpretarEntradaDeMesa(resp);
    if (nova) {
      if (nova.nomeMesa.startsWith("Mesa (")) {
        const nomeCustom = prompt("Qual o nome desta Mesa/Campanha?", nova.nomeMesa);
        if (nomeCustom && nomeCustom.trim()) nova.nomeMesa = nomeCustom.trim();
      }
      registrarMesaConhecidaDnd(nova, true);
      await vincularFichaEspecificaAMesa(fichaAlvo, nova);
      return;
    }
    showToast("⚠️ Opção ou link de mesa inválido.");
  } else {
    const nova = pedirNovaMesaDnd();
    if (nova) {
      await vincularFichaEspecificaAMesa(fichaAlvo, nova);
    }
  }
}

/**
 * Desvincula uma ficha de uma mesa específica (mantendo-a nas demais mesas).
 */
async function desvincularFichaDaMesa(charId, mesaId) {
  if (!charId || !mesaId) return;
  const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
  const idx = savedList.findIndex(c => c.id === charId);
  const alvo = (character && character.id === charId) ? character : (idx >= 0 ? savedList[idx] : null);
  if (!alvo) return;

  const mesaObj = obterMesasDaFicha(alvo).find(m => m.mesaId === mesaId);
  const nomeMesa = (mesaObj && mesaObj.nomeMesa) || mesaId;
  if (!confirm(`Desvincular "${alvo.name || "sem nome"}" da mesa "${nomeMesa}"?`)) return;

  const restantes = obterMesasDaFicha(alvo).filter(m => m.mesaId !== mesaId);
  alvo.mesasVinculadas = restantes;
  alvo.mesaVinculada = restantes.length > 0 ? restantes[restantes.length - 1] : null;

  if (character && character.id === charId) {
    character.mesasVinculadas = restantes;
    character.mesaVinculada = alvo.mesaVinculada;
    localStorage.setItem("dnd55_active_character", JSON.stringify(character));
  }
  if (idx >= 0) {
    savedList[idx].mesasVinculadas = restantes;
    savedList[idx].mesaVinculada = alvo.mesaVinculada;
    localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));
  }

  if (window.VDGoogleDrive && typeof window.VDGoogleDrive.unlinkSheetFromMesa === "function") {
    await window.VDGoogleDrive.unlinkSheetFromMesa(alvo, mesaId);
  }
  atualizarBannerMesaDnd();
  renderSavedCharsList();
  showToast(`🔗 Ficha desvinculada de "${nomeMesa}".`);
}

/**
 * Vincula todas as fichas salvas do jogador/Mestre à mesa selecionada de uma só vez.
 */
async function vincularTodasSalvasAMesa() {
  let mesa = obterConviteMesaAtivo();
  if (!mesa || !mesa.mesaId) {
    mesa = pedirNovaMesaDnd();
    if (!mesa) return;
  }
  const savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
  const temConteudo = (c) => c && !c._fichaDoMestre && (
    (c.name && c.name.trim() !== "") ||
    (c.class1 && c.class1 !== "none") ||
    (c.species && c.species !== "none")
  );
  if (!_fichaDoMestre && temConteudo(character) && !savedList.some(c => c.id === character.id)) {
    savedList.push(character);
  }
  const validas = savedList.filter(temConteudo);
  if (validas.length === 0) {
    showToast("Nenhuma ficha salva encontrada para vincular.");
    return;
  }
  showToast(`☁️ Vinculando ${validas.length} ficha(s) à ${mesa.nomeMesa || "Mesa"}...`);
  let okCount = 0;
  for (const c of validas) {
    const ok = await vincularFichaEspecificaAMesa(c, mesa, { silencioso: true });
    if (ok) okCount++;
  }
  atualizarBannerMesaDnd();
  renderSavedCharsList();
  showToast(`🎲 ${okCount} ficha(s) vinculada(s) à ${mesa.nomeMesa}! Todas já aparecem no /rpg.`);
}

/**
 * Vincula a ficha atualmente aberta à Mesa do Mestre selecionada.
 */
async function vincularFichaAtualAMesa() {
  let convite = obterConviteMesaAtivo();
  if (!convite || !convite.mesaId) {
    convite = pedirNovaMesaDnd();
    if (!convite || !convite.mesaId) return;
  }

  // Se a ficha na tela está em branco e o jogador já tem fichas salvas, oferece abrir Salvos
  const fichaVazia = (!character.name || !character.name.trim()) && (!character.class1 || character.class1 === "none");
  if (fichaVazia) {
    const salvas = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    const sessao = getCachedSession();
    if (salvas.length > 0) {
      renderSavedCharsList();
      document.getElementById("manageCharsModal").classList.add("active");
      showToast("Escolha qual(is) ficha(s) salva(s) deseja vincular à mesa (ou clique em Vincular Todas).");
      return;
    } else if (sessao) {
      applyLoadedCharacter(sessao);
    } else {
      showToast("Preencha pelo menos o nome e a classe do personagem antes de vincular à mesa.");
      return;
    }
  }

  await vincularFichaEspecificaAMesa(character, convite);
}

/**
 * Sincroniza todas as fichas do Google Drive do jogador com a lista local ("Salvos").
 */
/**
 * Exclui uma ficha de verdade: daqui, da conta (Drive + nuvem) e das mesas.
 * Antes ela voltava na sincronização seguinte — a cópia da nuvem, a da mesa
 * ou a própria ficha aberta na tela eram reenviadas. Agora fica registrado
 * que foi excluída, e só uma edição feita depois disso a traz de volta.
 */
async function excluirFichaEmTodaParte(c) {
  if (!c || !c.id) return;
  const quando = new Date().toISOString();
  marcarFichaExcluida(c.id, quando);
  clearTimeout(_driveSaveTimer);   // um envio já agendado republicaria a ficha

  let list = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
  list = list.filter(item => item.id !== c.id);
  localStorage.setItem("dnd55_saved_characters", JSON.stringify(list));

  // Era a ficha aberta: a tela vira uma ficha em branco (senão o salvamento
  // automático a gravaria de novo em seguida).
  if (character && character.id === c.id) {
    character = createBlankCharacter();
    localStorage.removeItem("dnd55_active_character");
    applyLoadedCharacter(character);
  }
  renderSavedCharsList();

  if (window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
    try {
      // Sai das mesas primeiro (o Mestre deixa de recebê-la) e depois da conta
      for (const m of obterMesasDaFicha(c)) {
        try {
          await window.VDGoogleDrive.unlinkSheetFromMesa(Object.assign({}, c, { _excluindo: true }), m.mesaId);
        } catch (e) {}
      }
      await window.VDGoogleDrive.deleteFile(c.driveFileId || `cloud_${c.id}`, c.id);
      showToast(`🗑️ Ficha "${c.name || "sem nome"}" excluída deste aparelho, da sua conta e das mesas.`);
    } catch (e) {
      showToast(`Ficha excluída daqui. Não foi possível avisar a nuvem agora: ${e.message || e}`);
    }
  } else {
    showToast("Ficha excluída deste aparelho.");
  }
}

async function sincronizarFichasJogadorComDrive(silencioso = false) {
  if (!window.VDGoogleDrive || !window.VDGoogleDrive.isLoggedIn()) {
    if (!silencioso) {
      try {
        await window.VDGoogleDrive.login();
        atualizarBotoesGoogleDnd();
      } catch (err) {
        showToast(err.message || "Login cancelado.");
        return;
      }
    } else {
      return;
    }
  }
  if (_sincronizandoDriveJogador) return;
  _sincronizandoDriveJogador = true;

  try {
    let savedList = JSON.parse(localStorage.getItem("dnd55_saved_characters") || "[]");
    const excluidas = fichasExcluidas();

    // Inclui na lista local a ficha aberta na tela (ou da sessão anterior) se ela tiver conteúdo
    const temConteudo = (c) => c && !c._fichaDoMestre && !excluidaAntesDe(c, excluidas[c.id]) && (
      (c.name && c.name.trim() !== "") ||
      (c.class1 && c.class1 !== "none") ||
      (c.species && c.species !== "none")
    );
    if (!_fichaDoMestre && temConteudo(character)) {
      recalculateCharacter();
      const idxAtivo = savedList.findIndex(c => c.id === character.id);
      if (idxAtivo >= 0) savedList[idxAtivo] = character;
      else savedList.push(character);
    }
    const sessaoAnterior = getCachedSession();
    if (temConteudo(sessaoAnterior) && !savedList.some(c => c.id === sessaoAnterior.id)) {
      savedList.push(sessaoAnterior);
    }

    const remotos = await window.VDGoogleDrive.listMySheets();
    let baixadas = 0;
    let enviadas = 0;
    const reenviar = new Set();   // ids cuja cópia local é mais nova que a da nuvem

    // 0. Excluída em outro aparelho: sai da lista daqui também (se não foi
    //    editada aqui depois disso). A ficha aberta na tela continua na tela.
    Object.entries(remotos.excluidas || {}).forEach(([id, quando]) => {
      const antes = savedList.length;
      savedList = savedList.filter(c => c.id !== id || !excluidaAntesDe(c, quando));
      if (savedList.length !== antes) marcarFichaExcluida(id, quando);
    });

    // 1. Baixa fichas do Drive/Nuvem que não existem localmente ou que estão mais novas
    for (const arq of remotos) {
      const charIdProp = arq.appProperties && arq.appProperties.vdCharId;
      const idx = savedList.findIndex(c => c.driveFileId === arq.id || (charIdProp && c.id === charIdProp));
      const local = idx >= 0 ? savedList[idx] : null;
      const apagadaEm = charIdProp && excluidas[charIdProp];

      const mudouNaNuvem = !local || !local.driveModifiedTime || (arq.modifiedTime && arq.modifiedTime > local.driveModifiedTime);
      if (mudouNaNuvem) {
        try {
          const { data } = await window.VDGoogleDrive.getFileJson(arq.id);
          // Excluída aqui e não editada depois: não volta para a lista.
          if (data && apagadaEm && excluidaAntesDe(data, apagadaEm)) continue;
          // Uma cópia mais antiga (ou enviada pelo Mestre) não passa por cima
          // da ficha daqui — foi assim que uma ficha nível 5 voltou para o 4.
          if (data && data.class1 && local && !remotaEhMaisNova(data, local, arq.modifiedTime)) {
            if (String(local.editadoEm || "") > String(data.editadoEm || "")) reenviar.add(local.id);
            continue;
          }
          if (data && data.class1) {
            data.driveFileId = arq.id;
            data.driveModifiedTime = arq.modifiedTime;
            // Usa os vínculos de mesa da versão remota mais nova (não ressuscita vínculos já removidos)
            const mesasRemotas = obterMesasDaFicha(data);
            mesasRemotas.forEach(m => registrarMesaConhecidaDnd(m, false));
            data.mesasVinculadas = mesasRemotas;
            data.mesaVinculada = mesasRemotas.length > 0 ? mesasRemotas[mesasRemotas.length - 1] : null;

            if (idx >= 0) savedList[idx] = data;
            else savedList.push(data);
            baixadas++;
            // É a ficha aberta aqui e ninguém está mexendo nela agora: a tela
            // passa a mostrar a versão nova, em vez de seguir com a antiga.
            if (local && character && character.id === data.id && !_fichaDoMestre
                && Date.now() - _digitacaoEm > 5000) {
              applyLoadedCharacter(data);
              showToast(`☁️ "${data.name || "Ficha"}" foi atualizada com a versão mais nova da sua conta.`);
            }
          }
        } catch (e) {
          console.warn("Erro ao baixar ficha do Drive:", arq.id, e);
        }
      } else if (local && !local.driveFileId) {
        local.driveFileId = arq.id;
        local.driveModifiedTime = arq.modifiedTime;
      }
    }

    // 2. Envia fichas salvas localmente que ainda não estão no Google Drive (ou que só tinham ID temporário),
    //    e as que estão mais novas aqui do que na nuvem (corrige a cópia antiga de lá)
    const temTokenOAuth = window.VDGoogleDrive.hasDriveToken && window.VDGoogleDrive.hasDriveToken();
    for (let i = 0; i < savedList.length; i++) {
      const c = savedList[i];
      const precisaSubir = !c.driveFileId || reenviar.has(c.id) || (temTokenOAuth && String(c.driveFileId).startsWith("cloud_"));
      const mesasDaFicha = obterMesasDaFicha(c);
      if (precisaSubir && temConteudo(c)) {
        try {
          const res = await window.VDGoogleDrive.saveSheetToDrive(c, { updatedBy: "jogador" });
          if (res && res.id) {
            c.driveFileId = res.id;
            c.driveModifiedTime = res.modifiedTime;
            if (character && character.id === c.id) {
              character.driveFileId = res.id;
              character.driveModifiedTime = res.modifiedTime;
            }
            enviadas++;
          }
        } catch (e) {
          console.warn("Erro ao enviar ficha local para o Drive:", e);
        }
      } else if (!silencioso && character && character.id === c.id && mesasDaFicha.length > 0 && temConteudo(c) && window.VDGoogleDrive.republishSheetToMesas) {
        // Quando o jogador clica manualmente em Sincronizar, renova apenas a ficha aberta na mesa
        try {
          await window.VDGoogleDrive.republishSheetToMesas(c, "jogador");
        } catch (e) {}
      }
    }

    // 3. Se esta conta também é Mestre no /rpg, recupera as mesas dela da nuvem/Drive
    //    (permite enxergar todas as mesas do Mestre mesmo em guia anônima ou outro aparelho)
    if (typeof window.VDGoogleDrive.loadMasterSessionFromDrive === "function") {
      try {
        const sessaoMestre = await window.VDGoogleDrive.loadMasterSessionFromDrive();
        const userAtual = window.VDGoogleDrive.getUser && window.VDGoogleDrive.getUser();
        const emailAtual = (userAtual && userAtual.email) || "";
        if (sessaoMestre && Array.isArray(sessaoMestre.mesas)) {
          sessaoMestre.mesas.forEach(m => {
            if (m && m.id) {
              registrarMesaConhecidaDnd({
                mesaId: m.id,
                nomeMesa: m.nome || "Minha Mesa (/rpg)",
                mestreEmail: emailAtual
              }, false);
            }
          });
        }
      } catch (e) {}
    }

    localStorage.setItem("dnd55_saved_characters", JSON.stringify(savedList));
    atualizarSeletoresDeMesaDnd();
    atualizarBannerMesaDnd();
    renderSavedCharsList();

    // Se a tela atual estava em branco e baixamos fichas do Drive neste dispositivo,
    // carrega na hora (se for 1 ficha) ou abre a janela de Salvos para o jogador escolher!
    const telaEmBranco = (!character.name || !character.name.trim()) && (!character.class1 || character.class1 === "none");
    if (telaEmBranco && savedList.length > 0 && !_fichaDoMestre) {
      if (savedList.length === 1) {
        applyLoadedCharacter(savedList[0]);
        atualizarBannerMesaDnd();
        showToast(`☁️ Ficha "${savedList[0].name || "sem nome"}" carregada do seu Google Drive!`);
      } else {
        const modal = document.getElementById("manageCharsModal");
        if (modal) modal.classList.add("active");
        showToast(`☁️ ${savedList.length} fichas encontradas na sua conta! Escolha qual abrir ou vincular.`);
      }
    } else if (!silencioso) {
      if (baixadas || enviadas) {
        showToast(`☁️ Sincronizado (${baixadas} baixada(s), ${enviadas} enviada(s) ao Drive).`);
      } else {
        showToast("☁️ Suas fichas já estão sincronizadas com o Google Drive!");
      }
    }
  } catch (err) {
    if (!silencioso) showToast("Erro ao sincronizar com Google Drive: " + err.message);
  } finally {
    _sincronizandoDriveJogador = false;
  }
}

/**
 * Verifica se o Mestre atualizou os PV/dados da ficha vinculada lá no /rpg
 * e reflete imediatamente na tela do jogador no /dnd.
 */
async function verificarAtualizacaoDoMestreNoDrive() {
  if (!window.VDGoogleDrive || !window.VDGoogleDrive.isLoggedIn()) return;
  if (!character || !character.driveFileId) return;
  if (_salvandoNoDrive || (Date.now() - _ultimaEdicaoLocal < 2500)) return;

  try {
    const meta = await window.VDGoogleDrive.getFileMeta(character.driveFileId);
    if (!meta || meta.trashed || !meta.modifiedTime) return;

    let data;
    if (meta.patch) {
      // Pacote de vida do Mestre. Tem marcador próprio: o horário da ficha
      // (driveModifiedTime) é de quando o JOGADOR salvou, e misturar os dois
      // fazia a sincronização achar que uma cópia antiga era a mais nova.
      // Vale se for mais novo que o último pacote aplicado e que a última
      // edição do próprio jogador (aí a vida que ele mesmo marcou prevalece).
      // Não usa o horário de salvamento: a ficha salva sozinha o tempo todo, e
      // um salvamento logo depois do dano fazia o dano ser ignorado.
      const base = [character.hpDoMestreEm || "", character.editadoEm || ""].sort().pop();
      if (base && meta.modifiedTime <= base) return;
      character.hpDoMestreEm = meta.modifiedTime;
      data = meta.patch;
    } else {
      if (character.driveModifiedTime && meta.modifiedTime <= character.driveModifiedTime) return;
      ({ data } = await window.VDGoogleDrive.getFileJson(character.driveFileId));
      if (!data || !data.class1) return;
      character.driveModifiedTime = meta.modifiedTime;
    }

    const pvAntes = character.currentHp;
    const tmpAntes = character.tempHp || 0;

    if (data.currentHp !== undefined && data.currentHp !== null) character.currentHp = +data.currentHp;
    if (data.tempHp !== undefined && data.tempHp !== null) character.tempHp = +data.tempHp;
    if (data.deathSaves && typeof data.deathSaves === "object") {
      character.deathSaves = Object.assign({}, character.deathSaves, data.deathSaves);
    }

    renderHpTracker();
    renderDeathSaves();
    recalculateCharacter();
    saveToLocalStorage(false, true);

    if (pvAntes !== character.currentHp || tmpAntes !== (character.tempHp || 0)) {
      const pvMax = (character.resumo && character.resumo.pvMax) || character.currentHp;
      showToast(`⚔️ O Mestre atualizou seus PV na mesa: ${character.currentHp}/${pvMax} PV${character.tempHp ? ` (+${character.tempHp} temp.)` : ""}`);
    }
  } catch (e) {
    /* silencioso em background */
  }
}

(function iniciarGoogleDriveEMesaDnd() {
  lerConviteDaMesaNaUrl();
  atualizarBotoesGoogleDnd();

  window.addEventListener("vd-google-token-vencido", () => atualizarBotoesGoogleDnd());

  window.addEventListener("vd-google-auth-changed", () => {
    atualizarBotoesGoogleDnd();
    if (window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
      sincronizarFichasJogadorComDrive(true);
    }
  });

  const onMesaSelectChange = (ev) => {
    const mid = ev.target.value;
    const todas = obterMesasConhecidasDnd();
    const escolhida = todas.find(m => m.mesaId === mid);
    if (escolhida) {
      localStorage.setItem(DND_MESA_INVITE_KEY, JSON.stringify(escolhida));
      atualizarBannerMesaDnd();
      renderSavedCharsList();
    }
  };
  const selBanner = document.getElementById("mesaAlvoSelectDnd");
  if (selBanner) selBanner.addEventListener("change", onMesaSelectChange);
  const selModal = document.getElementById("modalMesaSelect");
  if (selModal) selModal.addEventListener("change", onMesaSelectChange);

  const btnAddMesaBanner = document.getElementById("btnAdicionarMesaDnd");
  if (btnAddMesaBanner) {
    btnAddMesaBanner.addEventListener("click", () => vincularFichaAOutraMesaDialog(character));
  }
  const btnModalAddMesa = document.getElementById("btnModalAddMesa");
  if (btnModalAddMesa) {
    btnModalAddMesa.addEventListener("click", () => pedirNovaMesaDnd());
  }
  const btnModalVincularTodas = document.getElementById("btnModalVincularTodas");
  if (btnModalVincularTodas) {
    btnModalVincularTodas.addEventListener("click", () => vincularTodasSalvasAMesa());
  }

  const btnAuth = document.getElementById("btnGoogleAuthDnd");
  if (btnAuth) {
    btnAuth.addEventListener("click", async () => {
      if (window.VDGoogleDrive && window.VDGoogleDrive.precisaReconectar && window.VDGoogleDrive.precisaReconectar()) {
        try {
          await window.VDGoogleDrive.reconectar();
          atualizarBotoesGoogleDnd();
          await sincronizarFichasJogadorComDrive(false);
        } catch (err) {
          showToast(err.message || "Não foi possível reconectar ao Google.");
        }
      } else if (window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
        renderSavedCharsList();
        document.getElementById("manageCharsModal").classList.add("active");
        sincronizarFichasJogadorComDrive(false);
      } else {
        try {
          await window.VDGoogleDrive.login({ prompt: "select_account" });
          atualizarBotoesGoogleDnd();
          await sincronizarFichasJogadorComDrive(false);
        } catch (err) {
          showToast(err.message || "Não foi possível entrar com o Google.");
        }
      }
    });
  }

  const btnModalLogin = document.getElementById("btnModalGoogleLogin");
  if (btnModalLogin) {
    btnModalLogin.addEventListener("click", async () => {
      try {
        await window.VDGoogleDrive.login({ prompt: "select_account" });
        atualizarBotoesGoogleDnd();
        await sincronizarFichasJogadorComDrive(false);
      } catch (err) {
        showToast(err.message || "Login cancelado.");
      }
    });
  }

  const btnModalSync = document.getElementById("btnModalSyncDrive");
  if (btnModalSync) {
    btnModalSync.addEventListener("click", () => sincronizarFichasJogadorComDrive(false));
  }

  const btnModalLogout = document.getElementById("btnModalGoogleLogout");
  if (btnModalLogout) {
    btnModalLogout.addEventListener("click", () => {
      window.VDGoogleDrive.logout();
      atualizarBotoesGoogleDnd();
      showToast("Conta Google desconectada.");
    });
  }

  const btnModalConfig = document.getElementById("btnModalGoogleConfig");
  if (btnModalConfig) {
    btnModalConfig.addEventListener("click", () => {
      window.VDGoogleDrive.openClientIdModal();
    });
  }

  const btnVincular = document.getElementById("btnVincularFichaMesa");
  if (btnVincular) {
    btnVincular.addEventListener("click", () => vincularFichaAtualAMesa());
  }

  const btnEscolher = document.getElementById("btnEscolherFichaMesa");
  if (btnEscolher) {
    btnEscolher.addEventListener("click", () => {
      renderSavedCharsList();
      document.getElementById("manageCharsModal").classList.add("active");
      if (window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
        sincronizarFichasJogadorComDrive(true);
      }
    });
  }

  const btnCopyLink = document.getElementById("btnCopiarLinkDriveFicha");
  if (btnCopyLink) {
    btnCopyLink.addEventListener("click", async () => {
      if (!character.driveFileId) return;
      const urlMestre = new URL("../rpg/", window.location.href);
      urlMestre.searchParams.set("fichaDrive", character.driveFileId);
      try {
        await navigator.clipboard.writeText(urlMestre.toString());
        showToast("📋 Link direto da ficha copiado! Você também pode enviá-lo ao Mestre.");
      } catch (e) {
        prompt("Copie o link abaixo para enviar ao Mestre:", urlMestre.toString());
      }
    });
  }

  const btnFecharBanner = document.getElementById("btnFecharBannerMesa");
  if (btnFecharBanner) {
    btnFecharBanner.addEventListener("click", () => {
      const b = document.getElementById("mesaInviteBanner");
      if (b) b.hidden = true;
    });
  }

  // O canal de nuvem (ntfy.sh) apaga o que recebeu: em 12 h a mensagem, e em
  // 3 h a ficha que passa de 4 KB (vira anexo). Enquanto o criador estiver
  // aberto, a ficha da mesa é reenviada a cada 2 h para o Mestre não perdê-la
  // no meio da sessão. Reenviar não é editar: `editadoEm` não muda.
  setInterval(() => {
    if (_fichaDoMestre || !character || !character.id) return;
    if (!window.VDGoogleDrive || !window.VDGoogleDrive.isLoggedIn()) return;
    if (!obterMesasDaFicha(character).length && !character.driveFileId) return;
    agendarSalvarFichaNoDrive(character, false);
  }, 2 * 60 * 60 * 1000);

  // Vida mudada pelo Mestre no /rpg: chega pela assinatura da ficha (uma
  // conexão aberta), não mais por consulta a cada 8 s — que, somada à dos
  // outros jogadores no mesmo Wi-Fi, estourava o limite do serviço de nuvem.
  let pararAssinatura = null, fichaAssinada = null;
  const acompanharFichaAberta = async () => {
    const logado = window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn() && window.VDGoogleDrive.assinarFicha;
    const alvo = logado && !_fichaDoMestre && character && character.driveFileId ? character.id : null;
    if (alvo === fichaAssinada) return;
    if (pararAssinatura) pararAssinatura();
    pararAssinatura = null;
    fichaAssinada = alvo;
    if (alvo) {
      const parar = await window.VDGoogleDrive.assinarFicha(alvo, () => setTimeout(verificarAtualizacaoDoMestreNoDrive, 300));
      if (fichaAssinada === alvo) pararAssinatura = parar; else parar();
    }
  };
  setInterval(acompanharFichaAberta, 10000);   // só confere se trocou de ficha (sem rede)
  setTimeout(acompanharFichaAberta, 1500);
  // Reserva: se a assinatura cair, uma consulta a cada 3 min ainda traz a vida
  setInterval(() => {
    if (document.visibilityState === "visible") verificarAtualizacaoDoMestreNoDrive();
  }, 3 * 60 * 1000);

  // Avisa uma vez quando a nuvem pede para esperar (o envio é refeito sozinho)
  let avisouNuvem = false;
  window.addEventListener("vd-nuvem-estado", (e) => {
    const st = e.detail || {};
    if (st.esperaMs > 0 && !avisouNuvem) {
      avisouNuvem = true;
      showToast(`☁️ A nuvem pediu uma pausa (${st.ultimoErro || "sem conexão"}). A ficha será reenviada sozinha em instantes.`);
    }
    if (st.ok) avisouNuvem = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      verificarAtualizacaoDoMestreNoDrive();
    }
  });

  if (window.VDGoogleDrive && window.VDGoogleDrive.isLoggedIn()) {
    setTimeout(() => sincronizarFichasJogadorComDrive(true), 700);
  }
})();
