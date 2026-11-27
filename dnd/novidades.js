/**
 * Novidades do Criador de Fichas — o botão "Novidades" do topo e a janela.
 *
 * Para publicar uma atualização nova, acrescente uma entrada NO TOPO de
 * NOVIDADES (a mais recente primeiro) com um `id` novo. Quem ainda não abriu
 * aquela versão vê o selo "novo" no botão; o que cada pessoa já viu fica só
 * no navegador dela (localStorage).
 */
(function () {
  "use strict";

  const NOVIDADES = [
    {
      id: "2026-11-27",
      data: "27/11/2026",
      titulo: "Novas classes, espécies e antecedentes",
      intro: "Conteúdo oficial lançado depois do Livro do Jogador, sempre pelas regras de 2024 (D&D 5.5), com o livro de origem de cada opção.",
      secoes: [
        { icone: "fa-screwdriver-wrench", titulo: "Artífice (Artificer)", fonte: "Eberron: Forja do Artífice", itens: [
          "Classe completa do nível 1 ao 20, com conjuração por Inteligência e usos contados na ficha (Magia de Funileiro, Lampejo de Genialidade, Drenar e Transmutar).",
          "6 subclasses: Alquimista, Armeiro, Artilheiro, Ferreiro de Batalha e Cartógrafo (Eberron) e Reanimador (Ravenloft).",
          "Escolha dos planos de Replicar Item Mágico no assistente, com o nível mínimo de cada plano.",
          "88 magias na lista do Artífice, 9 delas novas (Servo Homúnculo, Casco de Tartaruga, Lanterna Espiritual…).",
          "Funciona em multiclasse: conta metade dos níveis, arredondando para cima."
        ] },
        { icone: "fa-brain", titulo: "Psiônico (Psion)", fonte: "Arcanos Revelados (UA9), out/2025", aviso: "Material de playtest da Wizards, não um livro publicado. Fica no fim da lista, marcado como playtest, para o Mestre decidir se libera.", itens: [
          "Dados de Energia Psiônica, Telecinese Sutil, Conexão Telepática e 11 Disciplinas Psiônicas para escolher.",
          "3 subclasses: Metamorfo, Psicocinético e Telepata.",
          "3 magias novas: Arremesso Telecinético, Esmagamento Telecinético e Chicote Mental de Tasha.",
          "O UA não traz a lista completa de magias do Psiônico. As que faltarem podem ser adicionadas à mão na ficha."
        ] },
        { icone: "fa-dna", titulo: "28 espécies novas e 6 linhagens élficas", itens: [
          "Eberron: Changeling, Kalashtar, Khoravar, Shifter e Forjado Bélico.",
          "Lorwyn: Boggart, Fada, Flamekin, Changeling de Lorwyn e Rimekin.",
          "Ravenloft: Dhampir, Sangue-Bruxo, Lupin e Renascido.",
          "D&D Beyond Drops: Duskling e Bariaur.",
          "World of Warcraft: Dracthyr, Draenei, Earthen, Renegado, Goblin, Haranir, Gnomecânico, Pandaren, Tauren, Troll, Vulpera e Worgen.",
          "Elfos: Elfo de Lorwyn, Elfo de Shadowmoor, Elfo Sangrento, Elfo Noturno, Filho da Noite e Elfo Caótico."
        ] },
        { icone: "fa-scroll", titulo: "60 antecedentes novos", itens: [
          "Eberron (17): os herdeiros das 12 Casas Dracônicas, Herdeiro Aberrante, Arqueólogo, Agente de Casa e Inquiridor.",
          "Heróis de Faerûn (18): Harpista, Cultista do Dragão, Mercenário do Punho Flamejante, Mercenário Zhentarim e outros.",
          "Arcanos Libertos (10): Agente da Nona Pena, Treinador de Familiares, Aprendiz de Vidente e outros.",
          "Ravenloft (4) e Projeto Lamordia (4): escolha entre o talento sugerido e qualquer Dom Sombrio.",
          "O Livro das Fomes de Astarion (3), Lorwyn (2) e o Buscador de Pactos (D&D Beyond Drops)."
        ] },
        { icone: "fa-award", titulo: "59 talentos novos", itens: [
          "Marcas do Dragão de Eberron, com as magias extras de cada Marca.",
          "Dons Sombrios de Ravenloft.",
          "Pactos Planares (Feérico, Infernal, Sombrio e dos Planos Superiores) e os talentos gerais que vêm depois deles.",
          "Talentos de origem de Heróis de Faerûn, Arcanos Libertos, Lorwyn, Ravenloft e Astarion."
        ] },
        { icone: "fa-book", titulo: "De qual livro vem cada coisa", itens: [
          "As listas de classe, subclasse, espécie, antecedente e talento de origem vêm separadas por livro: primeiro o Livro do Jogador, depois os lançamentos seguintes por data e, por último, o playtest.",
          "Toda explicação aberta no \"i\" termina com a fonte.",
          "No RPG Master, o bestiário mostra o Manual dos Monstros e o tesouro mostra o Livro do Mestre."
        ] },
        { icone: "fa-wrench", titulo: "Ajustes", itens: [
          "Antecedentes com escolha de talento já começam no talento sugerido pelo livro.",
          "Características que chegam mais tarde (como o Lampejo de Genialidade, no 7º nível) só aparecem nos usos a partir do nível certo."
        ] }
      ],
      nota: "Os textos das opções novas são resumos em português; a regra completa está no livro indicado na fonte. Ainda não há número de página nas fontes."
    }
  ];

  const CHAVE = "vd_novidades_vista";
  const ultima = NOVIDADES[0];

  const lerVista = () => { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } };
  const gravarVista = () => { try { localStorage.setItem(CHAVE, ultima.id); } catch (e) { /* navegador sem storage */ } };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function htmlDaVersao(v) {
    const secoes = v.secoes.map(s => `
      <section class="nov-secao">
        <h4><i class="fa-solid ${s.icone}"></i> ${esc(s.titulo)}${s.fonte ? ` <span class="nov-fonte">${esc(s.fonte)}</span>` : ""}</h4>
        ${s.aviso ? `<p class="nov-aviso"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(s.aviso)}</p>` : ""}
        <ul>${s.itens.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
      </section>`).join("");
    return `
      <article class="nov-versao">
        <p class="nov-data">${esc(v.data)}</p>
        <h3 class="nov-titulo">${esc(v.titulo)}</h3>
        ${v.intro ? `<p class="nov-intro">${esc(v.intro)}</p>` : ""}
        ${secoes}
        ${v.nota ? `<p class="nov-nota"><i class="fa-solid fa-circle-info"></i> ${esc(v.nota)}</p>` : ""}
      </article>`;
  }

  function montar() {
    const botao = document.getElementById("btnNovidades");
    if (!botao) return;

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = "novidadesModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "novidadesTitulo");
    modal.innerHTML = `
      <div class="modal-window">
        <div class="modal-header">
          <h3 class="modal-title" id="novidadesTitulo"><i class="fa-solid fa-gift"></i> Novidades</h3>
          <button type="button" class="modal-close-btn" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="nov-corpo">${NOVIDADES.map(htmlDaVersao).join('<hr class="nov-sep">')}</div>
      </div>`;
    document.body.appendChild(modal);

    const selo = botao.querySelector(".nov-selo");
    const atualizarSelo = () => { if (selo) selo.hidden = lerVista() === ultima.id; };
    atualizarSelo();

    const fechar = () => { modal.classList.remove("active"); botao.focus(); };
    botao.addEventListener("click", () => {
      modal.classList.add("active");
      gravarVista();
      atualizarSelo();
      modal.querySelector(".modal-close-btn").focus();
    });
    modal.querySelector(".modal-close-btn").addEventListener("click", fechar);
    modal.addEventListener("click", e => { if (e.target === modal) fechar(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.classList.contains("active")) fechar(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
