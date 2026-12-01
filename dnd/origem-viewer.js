/*
 * Classe, Espécie e Antecedente mais fáceis de ver.
 *
 * 1. Cartão "o que vai para a ficha": logo abaixo de cada seletor do Passo 1,
 *    um resumo visual do que a escolha dá (dado de vida, salvaguardas,
 *    perícias, traços, talento...). Atualiza a cada recalculateCharacter().
 * 2. Janela "Ver completa": mostra o item inteiro, com o texto do livro já
 *    aberto, e uma lista ao lado para comparar com os outros e escolher.
 *
 * Usa os helpers globais do app.js (resolveClassObj, resolveSpeciesObj,
 * formatarTextoDeRegras, fonteHtml, ordemDaFonte, nomeDaFonte, showToast).
 */
(function () {
  const TIPOS = {
    classe: {
      select: "selectClass1",
      rotulo: "Classe",
      artigo: "a classe",
      icone: "fa-shield-halved",
      itens: () => DND5E_DATA.classes.filter(c => !c.isCustom && c.id !== "none"),
      atual: () => character.class1
    },
    especie: {
      select: "selectSpecies",
      rotulo: "Espécie",
      artigo: "a espécie",
      icone: "fa-dna",
      itens: () => DND5E_DATA.species.filter(s => !s.isCustom && s.id !== "none"),
      atual: () => character.species
    },
    antecedente: {
      select: "selectBackground",
      rotulo: "Antecedente",
      artigo: "o antecedente",
      icone: "fa-scroll",
      itens: () => DND5E_DATA.backgrounds.filter(b => !b.isCustom && b.id !== "none"),
      atual: () => character.background
    }
  };

  const esc = (t) => String(t == null ? "" : t)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const curto = (nome) => String(nome || "").split(" (")[0];
  const abbr = (id) => (DND5E_DATA.abilities.find(a => a.id === id) || {}).abbr || String(id).toUpperCase();
  const nomeAtributo = (id) => (DND5E_DATA.abilities.find(a => a.id === id) || {}).name || id;
  const pericia = (id) => (DND5E_DATA.skills.find(s => s.id === id) || {}).name || id;
  const lista = (arr) => (arr || []).filter(Boolean).join(", ");
  const metros = (m) => `${String(m).replace(".", ",")} m`;
  const TIPO_CONJ = { full: "Conjurador completo", half: "Meio-conjurador", third: "Um terço de conjurador", pact: "Magia de Pacto" };

  function nivelDaClasse(id) {
    if (character.class1 === id) return character.level1 || 1;
    if (character.class2 === id) return character.level2 || 1;
    return 0;
  }

  function tile(rotulo, valor, dica) {
    return `<div class="oc-tile"${dica ? ` title="${esc(dica)}"` : ""}>
      <span class="oc-tile-rotulo">${rotulo}</span>
      <span class="oc-tile-valor">${valor}</span>
    </div>`;
  }

  function linha(rotulo, valor) {
    if (!valor) return "";
    return `<div class="oc-linha"><dt>${rotulo}</dt><dd>${valor}</dd></div>`;
  }

  function chips(itens) {
    return `<div class="oc-chips">${itens.map(i =>
      `<span class="oc-chip"${i.dica ? ` title="${esc(i.dica)}"` : ""}>${i.nivel ? `<b>${i.nivel}</b> ` : ""}${esc(i.texto)}</span>`).join("")}</div>`;
  }

  /* ------------------------------------------------------------ RESUMOS */

  function tilesClasse(c) {
    const prim = (c.primaryAbility || []).map(abbr).join(" ou ");
    return [
      tile("Dado de Vida", `d${c.hitDie}`),
      tile("PV no 1º nível", `${c.hitDie} + CON`),
      prim ? tile("Atributo principal", prim) : "",
      tile("Salvaguardas", (c.savingThrows || []).map(abbr).join(" · ") || "—"),
      tile("Magia", c.spellcasting ? `${TIPO_CONJ[c.spellcasting.type] || "Conjurador"} · ${abbr(c.spellcasting.ability)}` : "Não conjura")
    ].join("");
  }

  function linhasClasse(c) {
    const sk = c.skillChoices;
    const subs = (c.subclasses || []).length;
    return linha("Armaduras", lista(c.armorProficiencies) || "Nenhuma")
      + linha("Armas", lista(c.weaponProficiencies))
      + linha("Ferramentas", lista(c.toolProficiencies))
      + (sk ? linha(`Perícias (escolha ${sk.count})`, sk.list.map(pericia).join(", ")) : "")
      + (subs ? linha("Subclasse", `no nível ${c.subclassLevel || 3} · ${subs} opções`) : "");
  }

  function caracteristicasAte(c, nivel) {
    const out = [];
    for (let l = 1; l <= nivel; l++) {
      (c.featuresByLevel?.[l] || []).forEach(nome => {
        if (/^Característica de Subclasse/.test(nome)) return;
        out.push({ nivel: `Nv ${l}`, texto: curto(nome), dica: (DND5E_DATA.featureSummaries || {})[nome] || "" });
      });
    }
    return out;
  }

  function tilesEspecie(s) {
    return [
      tile("Tamanho", esc(s.size || "Médio")),
      tile("Deslocamento", metros(s.speed || 9)),
      tile("Visão no Escuro", s.darkvision ? metros(s.darkvision) : "Não"),
      (s.lineages || []).length ? tile(esc(s.lineageLabel || "Linhagem"), `${s.lineages.length} opções`) : ""
    ].join("");
  }

  function featDoAntecedente(b) {
    return b.feat ? DND5E_DATA.feats.find(f => f.id === b.feat) : null;
  }

  function tilesAntecedente(b) {
    const feat = featDoAntecedente(b);
    return [
      tile("Atributos", (b.abilityOptions || []).map(abbr).join(" · ") || "—", "+2 em um e +1 em outro, ou +1 em três"),
      tile("Talento de Origem", esc(feat ? curto(feat.name) : (b.featChoice ? "À escolha" : curto(b.featName)))),
      tile("Perícias", esc((b.skills || []).length ? b.skills.map(pericia).join(" · ")
        : b.skillChoices ? `Escolha ${b.skillChoices.count}` : "—")),
      tile("Ferramenta", esc(lista(b.tools) || "—"))
    ].join("");
  }

  function linhasAntecedente(b) {
    return (b.skillChoices ? linha(`Perícias (escolha ${b.skillChoices.count})`, b.skillChoices.list.map(pericia).join(", ")) : "")
      + linha("Equipamento", esc(b.equipmentDesc || "") + (b.startingGold ? ` <span class="oc-ou">ou ${b.startingGold} PO</span>` : ""));
  }

  /* ------------------------------------------------------------ CARTÕES */

  function cardHtml(tipo) {
    const cfg = TIPOS[tipo];
    const id = cfg.atual();
    if (!id || id === "none") {
      return `<div class="oc-vazio"><i class="fa-solid ${cfg.icone}"></i>
        Escolha ${cfg.artigo} para ver aqui o que vai para a ficha.
        <button type="button" class="btn btn-secondary btn-sm" data-ov-abrir="${tipo}"><i class="fa-solid fa-table-cells-large"></i> Comparar opções</button>
      </div>`;
    }

    let titulo = "", corpo = "", custom = false;
    if (tipo === "classe") {
      const c = resolveClassObj(id, 1);
      if (!c) return "";
      custom = !!c.isCustom;
      const nivel = character.level1 || 1;
      const feats = caracteristicasAte(c, nivel);
      titulo = c.name;
      corpo = `<div class="oc-tiles">${tilesClasse(c)}</div>
        <dl class="oc-dl">${linhasClasse(c)}</dl>
        ${feats.length ? `<div class="oc-sub">No nível ${nivel} você tem</div>${chips(feats)}` : ""}`;
    } else if (tipo === "especie") {
      const s = resolveSpeciesObj(id);
      if (!s) return "";
      custom = !!s.isCustom;
      const lin = character.lineage && character.lineage !== "none" ? (s.lineages || []).find(l => l.id === character.lineage) : null;
      titulo = s.name + (lin ? ` · ${lin.name}` : "");
      corpo = `<div class="oc-tiles">${tilesEspecie(s)}</div>
        ${(s.traits || []).length ? `<div class="oc-sub">Traços</div>${chips(s.traits.map(t => ({ texto: curto(t.name), dica: t.desc })))}` : ""}`;
    } else {
      const b = DND5E_DATA.backgrounds.find(x => x.id === id);
      if (!b) return "";
      custom = !!b.isCustom;
      titulo = getBackgroundLabel(b);
      corpo = custom
        ? `<p class="oc-nota">Monte o antecedente nos campos logo abaixo: perícias, ferramenta, talento e atributos.</p>`
        : `<div class="oc-tiles">${tilesAntecedente(b)}</div><dl class="oc-dl">${linhasAntecedente(b)}</dl>`;
    }

    return `<div class="oc-head">
        <div>
          <span class="oc-kicker"><i class="fa-solid ${cfg.icone}"></i> ${cfg.rotulo} · vai para a ficha</span>
          <strong class="oc-nome">${esc(curto(titulo))}</strong>
        </div>
        ${custom ? "" : `<button type="button" class="btn btn-primary btn-sm" data-ov-abrir="${tipo}">
          <i class="fa-solid fa-book-open"></i> Ver ${tipo === "antecedente" ? "completo" : "completa"}</button>`}
      </div>
      ${corpo}`;
  }

  function garantirCards() {
    Object.entries(TIPOS).forEach(([tipo, cfg]) => {
      if (document.getElementById(`oc-${tipo}`)) return;
      const sel = document.getElementById(cfg.select);
      const grade = sel && sel.closest(".form-grid-2, .form-grid-3");
      if (!grade) return;
      const card = document.createElement("div");
      card.className = "origem-card";
      card.id = `oc-${tipo}`;
      card.setAttribute("aria-live", "polite");
      grade.after(card);
    });
  }

  function renderOrigemCards() {
    garantirCards();
    Object.keys(TIPOS).forEach(tipo => {
      const el = document.getElementById(`oc-${tipo}`);
      if (el) el.innerHTML = cardHtml(tipo);
    });
  }
  window.renderOrigemCards = renderOrigemCards;

  /* ------------------------------------------------------------ JANELA COMPLETA */

  let _tipo = null, _vendo = null, _foco = null;

  function garantirModal() {
    let m = document.getElementById("origemViewerModal");
    if (m) return m;
    m = document.createElement("div");
    m.className = "modal-overlay";
    m.id = "origemViewerModal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-labelledby", "ovTitulo");
    m.innerHTML = `
      <div class="modal-window ov-window">
        <div class="modal-header">
          <h3 class="modal-title" id="ovTitulo"></h3>
          <button type="button" class="modal-close-btn" data-ov-fechar aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="ov-corpo">
          <aside class="ov-lista">
            <input type="search" class="form-control ov-busca" placeholder="Buscar..." aria-label="Buscar">
            <div class="ov-itens" role="listbox"></div>
          </aside>
          <article class="ov-detalhe" tabindex="-1"></article>
        </div>
        <div class="ov-rodape">
          <span class="ov-atual"></span>
          <div class="ov-acoes">
            <button type="button" class="btn btn-secondary btn-sm" data-ov-expandir><i class="fa-solid fa-up-right-and-down-left-from-center"></i> Abrir todos os textos</button>
            <button type="button" class="btn btn-primary" data-ov-escolher></button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);

    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-ov-fechar]")) { fechar(); return; }
      const item = e.target.closest("[data-ov-item]");
      if (item) { mostrar(item.getAttribute("data-ov-item")); return; }
      if (e.target.closest("[data-ov-escolher]")) { escolher(); return; }
      const exp = e.target.closest("[data-ov-expandir]");
      if (exp) {
        const det = [...m.querySelectorAll(".ov-detalhe details")];
        const abrir = det.some(d => !d.open);
        det.forEach(d => { d.open = abrir; });
        exp.innerHTML = abrir
          ? '<i class="fa-solid fa-down-left-and-up-right-to-center"></i> Recolher textos'
          : '<i class="fa-solid fa-up-right-and-down-left-from-center"></i> Abrir todos os textos';
      }
    });
    m.querySelector(".ov-busca").addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      m.querySelectorAll("[data-ov-item]").forEach(b => {
        b.hidden = q && !b.textContent.toLowerCase().includes(q);
      });
      m.querySelectorAll(".ov-grupo").forEach(g => {
        g.hidden = ![...g.querySelectorAll("[data-ov-item]")].some(b => !b.hidden);
      });
    });
    m.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
    });
    return m;
  }

  function abrir(tipo, id) {
    const cfg = TIPOS[tipo];
    const m = garantirModal();
    _tipo = tipo;
    _foco = document.activeElement;
    const itens = cfg.itens();
    const atual = cfg.atual();
    const inicial = id || (itens.some(i => i.id === atual) ? atual : (itens[0] || {}).id);

    m.querySelector("#ovTitulo").innerHTML = `<i class="fa-solid ${cfg.icone}"></i> ${cfg.rotulo}s`;
    m.querySelector(".ov-busca").value = "";

    // Agrupa por livro, na mesma ordem dos menus
    const grupos = new Map();
    itens.slice().sort((a, b) => ordemDaFonte(a.source) - ordemDaFonte(b.source)).forEach(i => {
      const k = i.source || "phb24";
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(i);
    });
    m.querySelector(".ov-itens").innerHTML = [...grupos.entries()].map(([fonte, arr]) => `
      <div class="ov-grupo">
        <div class="ov-grupo-titulo">${esc(nomeDaFonte(fonte))}</div>
        ${arr.map(i => `<button type="button" class="ov-item" role="option" data-ov-item="${esc(i.id)}">
          <span>${esc(curto(i.name))}</span>${i.id === atual ? '<i class="fa-solid fa-check" title="Escolha atual"></i>' : ""}
        </button>`).join("")}
      </div>`).join("");

    m.classList.add("active");
    mostrar(inicial);
    setTimeout(() => m.querySelector(".modal-close-btn").focus(), 50);
  }

  function fechar() {
    const m = document.getElementById("origemViewerModal");
    if (m) m.classList.remove("active");
    if (_foco && document.contains(_foco)) _foco.focus();
    _foco = null;
  }

  function mostrar(id) {
    const m = garantirModal();
    const cfg = TIPOS[_tipo];
    _vendo = id;
    m.querySelectorAll("[data-ov-item]").forEach(b => {
      const on = b.getAttribute("data-ov-item") === id;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      if (on) b.scrollIntoView({ block: "nearest" });
    });

    const det = m.querySelector(".ov-detalhe");
    det.innerHTML = _tipo === "classe" ? detalheClasse(id)
      : _tipo === "especie" ? detalheEspecie(id) : detalheAntecedente(id);
    det.scrollTop = 0;

    const atual = cfg.atual();
    const nomeAtual = (cfg.itens().find(i => i.id === atual) || {}).name;
    m.querySelector(".ov-atual").innerHTML = nomeAtual
      ? `Escolha atual: <strong>${esc(curto(nomeAtual))}</strong>` : "Nada escolhido ainda";
    const btn = m.querySelector("[data-ov-escolher]");
    const jaE = atual === id;
    btn.disabled = jaE;
    btn.innerHTML = jaE
      ? '<i class="fa-solid fa-check"></i> Já escolhida'
      : `<i class="fa-solid fa-hand-pointer"></i> Escolher ${esc(curto((cfg.itens().find(i => i.id === id) || {}).name))}`;
    const exp = m.querySelector("[data-ov-expandir]");
    exp.innerHTML = '<i class="fa-solid fa-up-right-and-down-left-from-center"></i> Abrir todos os textos';
    exp.hidden = !det.querySelector("details");
  }

  function escolher() {
    const cfg = TIPOS[_tipo];
    const sel = document.getElementById(cfg.select);
    if (!sel || !_vendo) return;
    sel.value = _vendo;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    const nome = curto((cfg.itens().find(i => i.id === _vendo) || {}).name);
    fechar();
    if (typeof showToast === "function") showToast(`✅ ${cfg.rotulo}: ${nome}`);
  }

  function cabecalho(obj, sub) {
    return `<header class="ov-cab">
      <h2>${esc(curto(obj.name))}</h2>
      ${sub ? `<p class="ov-cab-sub">${sub}</p>` : ""}
      ${fonteHtml(obj)}
    </header>`;
  }

  function secao(titulo, corpo, icone) {
    return `<section class="ov-secao"><h4>${icone ? `<i class="fa-solid ${icone}"></i> ` : ""}${titulo}</h4>${corpo}</section>`;
  }

  function detalheClasse(id) {
    const c = DND5E_DATA.classes.find(x => x.id === id);
    if (!c) return "";
    const nivel = nivelDaClasse(id);
    const linhas = [];
    for (let l = 1; l <= 20; l++) {
      const nomes = c.featuresByLevel?.[l] || [];
      const pb = Math.floor((l - 1) / 4) + 2;
      const itens = nomes.map(nome => {
        const sub = /^Característica de Subclasse/.test(nome);
        const texto = (DND5E_DATA.featureTexts || {})[`${c.id}|${nome}`];
        const resumo = (DND5E_DATA.featureSummaries || {})[nome] || "";
        if (sub || !texto) {
          return `<div class="ov-feat-simples"><strong>${esc(curto(nome))}</strong>${resumo ? ` <span>${esc(resumo)}</span>` : ""}</div>`;
        }
        // Fechado: o resumo de uma linha basta para comparar; o texto do livro
        // abre no clique ou em "Abrir todos os textos".
        return `<details class="sub-feat">
          <summary><strong>${esc(curto(nome))}</strong> <span class="sub-feat-resumo">${esc(resumo)}</span></summary>
          ${formatarTextoDeRegras(texto)}
        </details>`;
      }).join("");
      linhas.push(`<div class="ov-nivel${nivel && l <= nivel ? " is-tem" : ""}${l === nivel ? " is-atual" : ""}">
        <div class="ov-nivel-num"><span>Nv ${l}</span><small>+${pb}</small>${l === nivel ? '<em>você</em>' : ""}</div>
        <div class="ov-nivel-feats">${itens || '<span class="ov-vazio">—</span>'}</div>
      </div>`);
    }

    const subs = (c.subclasses || []).map(s => `
      <details class="ov-subclasse">
        <summary><strong>${esc(curto(s.name))}</strong> <span>${esc(s.desc || "")}</span></summary>
        ${s.about ? formatarTextoDeRegras(s.about) : ""}
        ${(s.features || []).map(f => `<div class="ov-sub-feat">
          <h5><span class="sub-feat-nivel">Nv ${f.level}</span> ${esc(f.name)}</h5>
          ${formatarTextoDeRegras(f.desc || f.resumo)}
        </div>`).join("")}
        ${fonteHtml(s)}
      </details>`).join("");

    return cabecalho(c, nivel ? `Você está no nível ${nivel}. O que já tem fica destacado.` : "")
      + `<div class="oc-tiles">${tilesClasse(c)}</div>`
      + secao("Proficiências", `<dl class="oc-dl">${linhasClasse(c)}</dl>`, "fa-list-check")
      + secao("Características por nível", `<p class="ov-dica">O número pequeno é o Bônus de Proficiência daquele nível.</p><div class="ov-niveis">${linhas.join("")}</div>`, "fa-stairs")
      + (subs ? secao(`Subclasses (a partir do nível ${c.subclassLevel || 3})`, `<div class="ov-subclasses">${subs}</div>`, "fa-khanda") : "");
  }

  function detalheEspecie(id) {
    const s = DND5E_DATA.species.find(x => x.id === id);
    if (!s) return "";
    const tracos = (s.traits || []).map(t => `<div class="ov-traco">
        <h5>${esc(curto(t.name))}${t.level > 1 ? ` <span class="sub-feat-nivel">a partir do Nv ${t.level}</span>` : ""}</h5>
        ${formatarTextoDeRegras(t.full || t.desc)}
      </div>`).join("");
    const linAtual = character.species === id ? character.lineage : null;
    const lins = (s.lineages || []).map(l => `<div class="ov-traco${l.id === linAtual ? " is-on" : ""}">
        <h5>${esc(l.name)}${l.id === linAtual ? ' <span class="ov-tag">sua escolha</span>' : ""}</h5>
        ${formatarTextoDeRegras(l.full || l.desc)}
        ${l.source && l.source !== s.source ? fonteHtml(l) : ""}
      </div>`).join("");
    return cabecalho(s)
      + `<div class="oc-tiles">${tilesEspecie(s)}</div>`
      + secao("Traços", tracos || '<p class="ov-vazio">Sem traços listados.</p>', "fa-dna")
      + (lins ? secao(esc(s.lineageLabel || "Linhagens"), `<p class="ov-dica">Escolha uma no campo "Linhagem / Sub-raça".</p>${lins}`, "fa-code-branch") : "");
  }

  function detalheAntecedente(id) {
    const b = DND5E_DATA.backgrounds.find(x => x.id === id);
    if (!b) return "";
    const feat = featDoAntecedente(b);
    let talento = "";
    if (feat) {
      talento = `<div class="ov-traco"><h5>${esc(feat.name)}</h5>${formatarTextoDeRegras(feat.full || feat.desc)}${fonteHtml(feat)}</div>`;
    }
    if (b.featChoice) {
      const ops = (b.featOptions || []).map(fid => DND5E_DATA.feats.find(f => f.id === fid)).filter(Boolean);
      const lista = ops.length ? ops : DND5E_DATA.feats.filter(f => f.type === "origin");
      talento = `<p class="ov-dica">Você escolhe um destes:</p>` + lista.map(f => `
        <details class="sub-feat"><summary><strong>${esc(f.name)}</strong> <span class="sub-feat-resumo">${esc(f.desc || "")}</span></summary>
          ${formatarTextoDeRegras(f.full || f.desc)}</details>`).join("");
    }
    const atrib = `<p>Aumente um destes em <strong>+2</strong> e outro em <strong>+1</strong>, ou os três em <strong>+1</strong> (máximo 20):</p>
      ${chips((b.abilityOptions || []).map(a => ({ texto: nomeAtributo(a) })))}`;
    return cabecalho(b)
      + `<div class="oc-tiles">${tilesAntecedente(b)}</div>`
      + secao("Valores de Atributo", atrib, "fa-angles-up")
      + secao("Talento de Origem", talento || '<p class="ov-vazio">—</p>', "fa-star")
      + secao("Proficiências e Equipamento", `<dl class="oc-dl">
          ${linha("Perícias", esc((b.skills || []).map(pericia).join(", ")))}
          ${linhasAntecedente(b)}
          ${linha("Ferramenta", esc(lista(b.tools)))}
        </dl>`, "fa-toolbox");
  }

  /* ------------------------------------------------------------ LIGAÇÃO */

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-ov-abrir]");
    if (btn) abrir(btn.getAttribute("data-ov-abrir"));
  });

  document.addEventListener("DOMContentLoaded", renderOrigemCards);
})();
