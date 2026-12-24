// ================================
// LOGÍSTICA DA TRAÇÃO
// app.js
// ================================

if (!localStorage.getItem("usuario")) {
    window.location.href = "login.html";
}
// Login
const usuario = JSON.parse(localStorage.getItem("usuario"));
let relatorioIniciado = false;
let numeroOcorrencia = 0;

if (!usuario) {
    window.location.href = "login.html";
}



// ================================
// Inicialização
// ================================

window.onload = function () {

    relatorioIniciado = false;

    // A identificação e a barra superior exibem somente o nome completo.
    atualizarNomeAutor();

    // Identificação
    document.getElementById("txtData").value =
        new Date().toISOString().split("T")[0];

    // Pesquisa no cadastro de operadores, independente do cadastro de login.
    inicializarBuscaApoios();
    carregarCadastroOperadores();

    // Bloqueia os menus
 [
    "menuChecklist",
    "menuFatos"
].forEach(id => {

    const menu = document.getElementById(id);

    if (menu) {
        menu.classList.add("bloqueado");
    }

});

    // Eventos da gestão operacional (Check List)
    CAMPOS_GESTAO.forEach(id => {
        const campo = document.getElementById(id);
        campo.addEventListener("input", calcularTotalGestao);
        campo.addEventListener("change", () => {
            campo.value = String(lerQuantidade(id));
            calcularTotalGestao();
        });
    });

    calcularTotalGestao();

    // Exibe a tela inicial
    mostrarTela("identificacao");

};
    // Modal Frota
   const modal = document.getElementById("modalFrota");

if (modal) {

    modal.addEventListener("shown.bs.modal", () => {

        const tbody = document.getElementById("tbodyTrens");

        if (tbody && tbody.rows.length === 0) {

            carregarTabelaTrens();

        }

    });

};   // <<< ESTA LINHA ESTÁ FALTANDO

const CAMPOS_GESTAO = [
    "ofertaTrens", "viras", "controleApresentacao", "postoEscala", "fiscalTrivia", "treinandosTrivia", "outros", "ausencias", "maquinistasCptm", "escalanteCptm", "fiscalCptm", "reservaCptm", "ausenciasCptm", "vagasCptm", "prioridadeCptm", "prioridadeTrivia", "extrasCptm", "extrasTrivia"
];

function lerQuantidade(id) {
    const valor = Number(document.getElementById(id)?.value);
    return Number.isFinite(valor) ? Math.max(0, Math.trunc(valor)) : 0;
}

function atualizarReferenciaGestao() {
    const data = document.getElementById("txtData").value;
    document.getElementById("dataReferenciaGestao").textContent =
        data ? data.split("-").reverse().join("/") : "—";
    const turno = document.getElementById("cmbTurno").value || "Noite";
    document.querySelectorAll("#checklist .checklistTurno").forEach(el => {
        el.textContent = turno;
    });
}

function coletarGestao() {
    const g = Object.fromEntries(CAMPOS_GESTAO.map(id => [id, lerQuantidade(id)]));

    g.totalNecessario = g.ofertaTrens + g.viras;
    g.gestaoTrivia = g.controleApresentacao - g.postoEscala - g.fiscalTrivia
        - g.treinandosTrivia - g.outros - g.ausencias;

    // As vagas consomem a reserva; desconta-se a reserva remanescente
    // para não descontar duas vezes as vagas cobertas por ela.
    g.reservaConsiderada = Math.max(0, g.reservaCptm - g.vagasCptm);
    g.gestaoCptm = g.maquinistasCptm - g.escalanteCptm - g.fiscalCptm
        - g.reservaConsiderada - g.ausenciasCptm - g.vagasCptm;

    g.totalGestao = g.gestaoTrivia + g.gestaoCptm - g.totalNecessario;
    g.totalRendicao = g.totalGestao - g.prioridadeCptm - g.prioridadeTrivia;
    g.totalExtras = g.extrasTrivia + g.extrasCptm;

    g.detalheDut = document.getElementById("detalheDut").value.trim();
    g.detalheViras = document.getElementById("detalheViras").value.trim();
    return g;
}

function calcularTotalGestao() {
    const g = coletarGestao();
    ["totalNecessario", "gestaoTrivia", "gestaoCptm", "totalGestao", "totalRendicao", "totalExtras"].forEach(id => {
        const campo = document.getElementById(id);
        campo.textContent = g[id];
        campo.classList.toggle("go-negative", g[id] < 0);
    });
    document.getElementById("reservaCptmInfo").textContent =
        "Reserva operacional considerada: " + g.reservaConsiderada + " (após desconto das vagas).";
    atualizarReferenciaGestao();
    return g;
}

function mostrarTela(tela) {

    if (!["identificacao", "checklist", "fatos"].includes(tela)) return;

    if (!relatorioIniciado && tela !== "identificacao") {
        mostrarModalRelatorio();
        return;
    }

    if (tela === "checklist") {
        calcularTotalGestao();
    }

    const telas = [
        "identificacao",
        "checklist",
        "fatos"
    ];

    telas.forEach(id => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.style.display = (id === tela)
                ? "block"
                : "none";
        }

    });

    document.querySelectorAll(".list-group-item").forEach(item => {
        item.classList.remove("active");
    });

    const botoes = {
        identificacao: "menuIdentificacao",
        checklist: "menuChecklist",
        fatos: "menuFatos"
    };

    const botao = document.getElementById(botoes[tela]);

    if (botao) {
        botao.classList.add("active");
    }

    localStorage.setItem("ultimaTela", tela);

}


// ===================================
// Deslogar
// ===================================

function deslogar() {

    if (!confirm("Deseja realmente sair do sistema?")) {
        return;
    }

    localStorage.removeItem("usuario");

    window.location.href = "login.html";

}

// ===================================
// Identificação: autor e até três colaboradores da equipe
// ===================================
const LIMITE_APOIOS = 3;
const FUNCOES_EQUIPE = ["Principal", "Apoio", "Treinando"];
let cadastroOperadores = [];
let apoiosSelecionados = [];
let cadastroOperadoresDisponivel = false;
let resultadosBuscaApoios = [];
let indiceResultadoApoio = -1;

function normalizarNomeGuerra(texto) {
    return String(texto || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toUpperCase().trim().replace(/\s+/g, " ");
}

function obterOperadorAutor() {
    // Compatibilidade com sessões antigas que só armazenavam o nome de guerra.
    const nomeGuerra = normalizarNomeGuerra(usuario?.nomeGuerra || usuario?.nome);
    const linha = usuario?.linha || (nomeGuerra === "FELIPE AUGUSTO" ? "12/13" : "");
    const encontrados = cadastroOperadores.filter(registro =>
        (normalizarNomeGuerra(registro.nomeGuerra) === nomeGuerra
            || normalizarNomeGuerra(registro.nomeCompleto) === nomeGuerra)
        && (!linha || registro.linha === linha)
    );
    return encontrados.length === 1 ? encontrados[0] : null;
}

function obterNomeAutor() {
    if (usuario?.nomeCompleto) return String(usuario.nomeCompleto).trim().toUpperCase();
    const registro = obterOperadorAutor();
    if (registro) return registro.nomeCompleto;
    const identificacaoTeste = normalizarNomeGuerra(usuario?.nome);
    return identificacaoTeste.startsWith("TESTE") ? identificacaoTeste : "";
}

function atualizarNomeAutor() {
    const nome = obterNomeAutor();
    document.getElementById("lblNome").textContent = nome || "Autor do relatório";
    document.getElementById("txtNome").value = nome;
}

function inicializarBuscaApoios() {
    const campo = document.getElementById("buscaApoios");
    campo.addEventListener("input", renderizarResultadosApoios);
    campo.addEventListener("focus", renderizarResultadosApoios);
    campo.addEventListener("blur", fecharResultadosApoios);
    campo.addEventListener("keydown", navegarResultadosApoios);
    renderizarApoiosSelecionados();
}

async function carregarCadastroOperadores() {
    const status = document.getElementById("statusApoios");
    const tentarNovamente = document.getElementById("btnRecarregarOperadores");

    cadastroOperadoresDisponivel = false;
    tentarNovamente.hidden = true;
    status.classList.remove("text-danger");
    status.textContent = "Carregando cadastro...";
    document.getElementById("buscaApoios").disabled = true;

    try {
        const resposta = await fetch("./operadores.json");
        if (!resposta.ok) throw new Error("Falha ao consultar o cadastro.");
        const registros = await resposta.json();
        if (!Array.isArray(registros)) throw new Error("Cadastro inválido.");

        const unicos = new Map();
        registros.forEach(item => {
            const nomeGuerra = String(item?.nomeGuerra || "").trim();
            const nomeCompleto = String(item?.nomeCompleto || "").trim().toUpperCase();
            const linha = String(item?.linha || "").trim();
            if (!nomeGuerra || !nomeCompleto) return;
            const id = normalizarNomeGuerra(nomeCompleto) + "|" + linha.toUpperCase();
            unicos.set(id, { id, nomeGuerra, nomeCompleto, linha });
        });

        cadastroOperadores = [...unicos.values()].sort(
            (a, b) => a.nomeGuerra.localeCompare(b.nomeGuerra, "pt-BR")
                || a.linha.localeCompare(b.linha, "pt-BR")
        );
        if (!cadastroOperadores.length) throw new Error("Cadastro vazio.");

        cadastroOperadoresDisponivel = true;
        atualizarNomeAutor();
        // Se o navegador mantinha uma sessão da versão anterior, retire a matrícula
        // dela também, mantendo o nome completo para a identificação.
        if (usuario && obterNomeAutor()) {
            const principal = obterOperadorAutor();
            usuario.nomeCompleto = obterNomeAutor();
            if (principal) {
                usuario.nomeGuerra = principal.nomeGuerra;
                usuario.linha = principal.linha;
            }
            delete usuario.matricula;
            localStorage.setItem("usuario", JSON.stringify(usuario));
        }
        renderizarApoiosSelecionados();
    } catch (erro) {
        cadastroOperadores = [];
        status.classList.add("text-danger");
        status.textContent = "Não foi possível carregar o cadastro de operadores.";
        tentarNovamente.hidden = false;
    }
}

function pesquisarOperadoresApoio(texto) {
    const termo = normalizarNomeGuerra(texto);
    if (!termo || apoiosSelecionados.length >= LIMITE_APOIOS) return [];
    const termos = termo.split(" ");

    return cadastroOperadores.filter(registro => {
        const nome = normalizarNomeGuerra(registro.nomeGuerra);
        const jaSelecionado = apoiosSelecionados.some(apoio => apoio.id === registro.id);
        // O autor pode também ser selecionado para exercer uma função na equipe.
        return !jaSelecionado && termos.every(parte => nome.includes(parte));
    });
}

function fecharResultadosApoios() {
    const lista = document.getElementById("resultadosApoios");
    const campo = document.getElementById("buscaApoios");
    lista.hidden = true;
    lista.replaceChildren();
    campo.setAttribute("aria-expanded", "false");
    campo.removeAttribute("aria-activedescendant");
    resultadosBuscaApoios = [];
    indiceResultadoApoio = -1;
}

function renderizarResultadosApoios() {
    const campo = document.getElementById("buscaApoios");
    const lista = document.getElementById("resultadosApoios");
    const status = document.getElementById("statusApoios");
    fecharResultadosApoios();

    if (!cadastroOperadoresDisponivel || campo.disabled) return;
    status.classList.remove("text-danger");
    if (!campo.value.trim()) {
        status.textContent = "Selecione até três colaboradores.";
        return;
    }

    const encontrados = pesquisarOperadoresApoio(campo.value);
    resultadosBuscaApoios = encontrados.slice(0, 10);
    if (!encontrados.length) {
        status.textContent = "Nenhum nome de guerra disponível encontrado.";
        return;
    }

    resultadosBuscaApoios.forEach((registro, indice) => {
        const opcao = document.createElement("button");
        opcao.type = "button";
        opcao.id = "opcaoApoio_" + indice;
        opcao.className = "list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2";
        opcao.setAttribute("role", "option");
        opcao.setAttribute("aria-selected", "false");
        opcao.tabIndex = -1;
        const detalhes = document.createElement("div");
        detalhes.className = "d-flex flex-column text-start";
        const nome = document.createElement("strong");
        nome.textContent = registro.nomeCompleto;
        const referencia = document.createElement("small");
        referencia.className = "opacity-75";
        referencia.textContent = registro.nomeGuerra + (registro.linha ? " • Linha " + registro.linha : "");
        detalhes.append(nome, referencia);
        opcao.append(detalhes);
        opcao.addEventListener("mousedown", evento => evento.preventDefault());
        opcao.addEventListener("click", () => adicionarApoio(registro));
        lista.appendChild(opcao);
    });

    lista.hidden = false;
    campo.setAttribute("aria-expanded", "true");
    status.textContent = encontrados.length > 10
        ? "Refine a pesquisa para encontrar o nome."
        : "Selecione o colaborador na lista.";
}

function navegarResultadosApoios(evento) {
    const lista = document.getElementById("resultadosApoios");
    const campo = document.getElementById("buscaApoios");

    if (evento.key === "Escape") {
        fecharResultadosApoios();
        return;
    }

    if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
        if (lista.hidden) renderizarResultadosApoios();
        if (!resultadosBuscaApoios.length) return;
        evento.preventDefault();

        if (evento.key === "ArrowDown") {
            indiceResultadoApoio = (indiceResultadoApoio + 1) % resultadosBuscaApoios.length;
        } else {
            indiceResultadoApoio = indiceResultadoApoio <= 0
                ? resultadosBuscaApoios.length - 1 : indiceResultadoApoio - 1;
        }

        Array.from(lista.children).forEach((opcao, indice) => {
            const ativo = indice === indiceResultadoApoio;
            opcao.classList.toggle("active", ativo);
            opcao.setAttribute("aria-selected", String(ativo));
        });
        const ativo = lista.children[indiceResultadoApoio];
        campo.setAttribute("aria-activedescendant", ativo.id);
        ativo.scrollIntoView({ block: "nearest" });
    }

    if (evento.key === "Enter") {
        evento.preventDefault();
        if (indiceResultadoApoio >= 0) {
            adicionarApoio(resultadosBuscaApoios[indiceResultadoApoio]);
        } else if (resultadosBuscaApoios.length === 1) {
            adicionarApoio(resultadosBuscaApoios[0]);
        }
    }
}

function adicionarApoio(registro) {
    if (!registro || apoiosSelecionados.length >= LIMITE_APOIOS
        || apoiosSelecionados.some(apoio => apoio.id === registro.id)) return;

    const tipo = FUNCOES_EQUIPE.find(funcao => !apoiosSelecionados.some(apoio => apoio.tipo === funcao)) || "Apoio";
    apoiosSelecionados.push({ ...registro, tipo });
    document.getElementById("buscaApoios").value = "";
    fecharResultadosApoios();
    renderizarApoiosSelecionados();
    atualizarApoiosRelatorio();
    const campo = document.getElementById("buscaApoios");
    if (!campo.disabled) campo.focus();
}

function renderizarApoiosSelecionados() {
    const lista = document.getElementById("listaApoiosSelecionados");
    const campo = document.getElementById("buscaApoios");
    const status = document.getElementById("statusApoios");
    lista.replaceChildren();
    lista.hidden = apoiosSelecionados.length === 0;

    apoiosSelecionados.forEach((apoio, indice) => {
        const linha = document.createElement("div");
        linha.className = "d-flex align-items-center flex-wrap gap-2 border rounded px-3 py-2 mb-2 bg-light";
        const identificacao = document.createElement("div");
        identificacao.className = "flex-grow-1";
        const nome = document.createElement("strong");
        nome.textContent = apoio.nomeCompleto;
        identificacao.append(nome);

        const tipo = document.createElement("select");
        tipo.className = "form-select form-select-sm";
        tipo.style.width = "auto";
        tipo.setAttribute("aria-label", "Função de " + apoio.nomeCompleto);
        FUNCOES_EQUIPE.forEach(funcao => tipo.add(new Option("Escalante " + funcao, funcao)));
        tipo.value = apoio.tipo;
        tipo.addEventListener("change", () => {
            apoiosSelecionados[indice].tipo = tipo.value;
            atualizarApoiosRelatorio();
        });

        const remover = document.createElement("button");
        remover.type = "button";
        remover.className = "btn btn-sm btn-outline-danger";
        remover.textContent = "Remover";
        remover.setAttribute("aria-label", "Remover " + apoio.nomeCompleto);
        remover.addEventListener("click", () => {
            apoiosSelecionados.splice(indice, 1);
            renderizarApoiosSelecionados();
            atualizarApoiosRelatorio();
        });

        linha.append(identificacao, tipo, remover);
        lista.appendChild(linha);
    });

    document.getElementById("contagemApoios").textContent = apoiosSelecionados.length + " de " + LIMITE_APOIOS;
    campo.disabled = !cadastroOperadoresDisponivel || apoiosSelecionados.length >= LIMITE_APOIOS;
    campo.placeholder = apoiosSelecionados.length >= LIMITE_APOIOS
        ? "Limite de três colaboradores atingido" : "Digite o nome de guerra";
    if (cadastroOperadoresDisponivel) {
        status.classList.remove("text-danger");
        status.textContent = apoiosSelecionados.length >= LIMITE_APOIOS
            ? "Três colaboradores selecionados." : "Selecione até três colaboradores.";
    }
}

function lerApoios() {
    return apoiosSelecionados.map(({ nomeGuerra, nomeCompleto, linha, tipo }) => ({
        nomeGuerra, nomeCompleto, linha, tipo
    }));
}

function atualizarApoiosRelatorio() {
    if (!relatorioIniciado) return;
    const relatorio = JSON.parse(localStorage.getItem("relatorio"));
    if (relatorio?.identificacao) {
        relatorio.identificacao.equipe = lerApoios();
        localStorage.setItem("relatorio", JSON.stringify(relatorio));
    }
}

function validarBuscaApoios() {
    const campo = document.getElementById("buscaApoios");
    if (!campo.disabled && campo.value.trim()) {
        mostrarTela("identificacao");
        campo.focus();
        const status = document.getElementById("statusApoios");
        status.classList.add("text-danger");
        status.textContent = "Selecione um nome na lista ou limpe a pesquisa.";
        return false;
    }
    return true;
}

// ===================================
// Iniciar Relatório
// ===================================

function iniciarRelatorio() {

    if (!obterNomeAutor()) {
        alert("Não foi possível identificar o nome completo do autor do relatório. Entre novamente no sistema.");
        return;
    }
    if (!validarBuscaApoios()) return;

    const posto = document.getElementById("cmbPosto").value;
    const turno = document.getElementById("cmbTurno").value;
    const data = document.getElementById("txtData").value;

    if (!posto) {
        alert("Selecione o Posto.");
        return;
    }

    if (!turno) {
        alert("Selecione o Turno.");
        return;
    }

    if (!data) {
        alert("Informe a Data.");
        return;
    }

    const relatorio = {
    identificacao: {
        elaboradoPor: obterNomeAutor(),
        equipe: lerApoios(),
        local: posto,
        turno: turno,
        data: data
    },
    checklist: {},
    frota: [],
    virasFrota: [],
    ocorrencias: []
};
    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    relatorioIniciado = true;

    mostrarTela("checklist");

}
// ===================================
// Frota Equipada
// ===================================


const SECOES_FROTA = [
    { id: "tbodyTrens", quantidade: 35, rotulo: "Trem" },
    { id: "tbodyViras", quantidade: 10, rotulo: "Vira" }
];

function carregarTabelaTrens() {
    SECOES_FROTA.forEach(({ id, quantidade, rotulo }) => {
        const tbody = document.getElementById(id);
        if (!tbody) return;
        tbody.innerHTML = "";

        for (let i = 1; i <= quantidade; i++) {
            const tr = document.createElement("tr");

            if (id === "tbodyViras") {
                tr.innerHTML = `
                    <td>
                        <input type="text" class="form-control form-control-sm nomeVira"
                               aria-label="Vira ${i} – Nome">
                    </td>
                    <td>
                        <input type="text" class="form-control form-control-sm local"
                               aria-label="Vira ${i} – Local">
                    </td>
                `;
                tbody.appendChild(tr);
                continue;
            }

            tr.innerHTML = `
                <td class="text-center fw-bold">${i}</td>
                <td>
                    <input type="text" class="form-control form-control-sm tue"
                           aria-label="${rotulo} ${i} – TUE">
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm operador"
                           aria-label="${rotulo} ${i} – Operador / Maquinista">
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm local"
                           aria-label="${rotulo} ${i} – Local">
                </td>
            `;

            tbody.appendChild(tr);
        }
    });

    habilitarColarExcel();
}

function habilitarColarExcel() {
    // O bloco colado preenche somente a seção de origem (trens ou viras).
    SECOES_FROTA.forEach(({ id }) => {
        const tbody = document.getElementById(id);
        if (!tbody) return;

        tbody.querySelectorAll("input").forEach(input => {
            input.onpaste = function (e) {
                const texto = (e.clipboardData || window.clipboardData).getData("text");
                if (!texto.includes("\t") && !texto.includes("\n")) return;

                e.preventDefault();
                const linhas = texto.trim().split(/\r?\n/);
                const tdInicial = this.parentElement;
                const trInicial = tdInicial.parentElement;
                const linhaInicial = Array.from(tbody.rows).indexOf(trInicial);
                const colunaInicial = tdInicial.cellIndex;

                linhas.forEach((linha, i) => {
                    linha.split("\t").forEach((valor, j) => {
                        const tr = tbody.rows[linhaInicial + i];
                        const td = tr?.cells[colunaInicial + j];
                        const inputDestino = td?.querySelector("input");
                        if (inputDestino) inputDestino.value = valor.trim();
                    });
                });
            };
        });
    });
}

function limparFrota() {
    if (!confirm("Deseja realmente limpar toda a tabela, incluindo os viras?")) return;

    SECOES_FROTA.forEach(({ id }) => {
        document.querySelectorAll("#" + id + " input").forEach(input => {
            input.value = "";
        });
    });
    document.querySelector("#tbodyTrens input")?.focus();
}

function mostrarModalRelatorio() {

    const modal = new bootstrap.Modal(
        document.getElementById("modalRelatorio")
    );

    modal.show();

}

function coletarLinhasFrota(id) {
    return Array.from(document.querySelectorAll("#" + id + " tr")).map(tr => ({
        qtde: tr.cells[0].textContent.trim(),
        trem: tr.querySelector(".tue").value.trim(),
        local: tr.querySelector(".local").value.trim(),
        operador: tr.querySelector(".operador").value.trim()
    })).filter(item => item.trem || item.local || item.operador);
}

function salvarFrota() {
    const relatorio = JSON.parse(localStorage.getItem("relatorio"));
    if (!relatorio) return;

    relatorio.frota = coletarLinhasFrota("tbodyTrens");
    relatorio.virasFrota = Array.from(document.querySelectorAll("#tbodyViras tr")).map(tr => ({
        nome: tr.querySelector(".nomeVira").value.trim(),
        local: tr.querySelector(".local").value.trim()
    })).filter(item => item.nome || item.local);

    localStorage.setItem("relatorio", JSON.stringify(relatorio));
}

function salvarChecklist() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));
    if (!relatorio) return;

    relatorio.checklist = calcularTotalGestao();
    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    mostrarTela("fatos");

}

// ===================================
// Fatos relevantes: títulos e imagens
// ===================================
const anexosPorOcorrencia = new WeakMap();
const imagensOcorrenciasMemoria = new Map();
const anexosOcorrenciasPendentes = new Set();
let bancoImagensOcorrencias = null;

function abrirBancoImagensOcorrencias() {
    if (!bancoImagensOcorrencias) {
        bancoImagensOcorrencias = new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error("Armazenamento de imagens indisponível."));
                return;
            }
            const pedido = window.indexedDB.open("logistica_tracao_ocorrencias", 1);
            pedido.onupgradeneeded = () => {
                const banco = pedido.result;
                if (!banco.objectStoreNames.contains("imagens")) {
                    banco.createObjectStore("imagens", { keyPath: "id" });
                }
            };
            pedido.onsuccess = () => resolve(pedido.result);
            pedido.onerror = () => reject(pedido.error || new Error("Falha no armazenamento das imagens."));
            pedido.onblocked = () => reject(new Error("Banco de imagens bloqueado."));
        });
    }
    return bancoImagensOcorrencias;
}

async function persistirImagemOcorrencia(id, blob) {
    // O localStorage fica somente com as referências; os arquivos ficam no IndexedDB.
    imagensOcorrenciasMemoria.set(id, blob);
    try {
        const banco = await abrirBancoImagensOcorrencias();
        await new Promise((resolve, reject) => {
            const transacao = banco.transaction("imagens", "readwrite");
            transacao.objectStore("imagens").put({ id, blob });
            transacao.oncomplete = resolve;
            transacao.onerror = () => reject(transacao.error);
            transacao.onabort = () => reject(transacao.error);
        });
        return true;
    } catch (erro) {
        // A imagem continua utilizável nesta sessão se o navegador não permitir IndexedDB.
        return false;
    }
}

async function obterImagemOcorrencia(id) {
    if (imagensOcorrenciasMemoria.has(id)) {
        return imagensOcorrenciasMemoria.get(id);
    }
    const banco = await abrirBancoImagensOcorrencias();
    return new Promise((resolve, reject) => {
        const pedido = banco.transaction("imagens", "readonly")
            .objectStore("imagens").get(id);
        pedido.onsuccess = () => resolve(pedido.result?.blob || null);
        pedido.onerror = () => reject(pedido.error);
    });
}

async function excluirImagemOcorrencia(id) {
    imagensOcorrenciasMemoria.delete(id);
    try {
        const banco = await abrirBancoImagensOcorrencias();
        const transacao = banco.transaction("imagens", "readwrite");
        transacao.objectStore("imagens").delete(id);
    } catch (erro) {
        // A referência já foi removida da ocorrência.
    }
}

async function prepararImagemOcorrencia(arquivo) {
    if (!arquivo?.type?.startsWith("image/")) {
        throw new Error("O arquivo não é uma imagem.");
    }
    const url = URL.createObjectURL(arquivo);
    try {
        const imagem = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("Não foi possível abrir a imagem."));
            img.src = url;
        });

        const larguraOriginal = imagem.naturalWidth;
        const alturaOriginal = imagem.naturalHeight;
        if (!larguraOriginal || !alturaOriginal) throw new Error("Imagem inválida.");

        // Mantém a qualidade original de PNGs e JPEGs comuns. Imagens muito
        // grandes ou de outros formatos são normalizadas para o PDF.
        const escala = Math.min(1, 4096 / Math.max(larguraOriginal, alturaOriginal));
        const largura = Math.max(1, Math.round(larguraOriginal * escala));
        const altura = Math.max(1, Math.round(alturaOriginal * escala));
        const manterOriginal = escala === 1 && ["image/png", "image/jpeg"].includes(arquivo.type);
        let blob = arquivo;
        let formato = arquivo.type === "image/jpeg" ? "JPEG" : "PNG";
        if (!manterOriginal) {
            const canvas = document.createElement("canvas");
            canvas.width = largura;
            canvas.height = altura;
            const contexto = canvas.getContext("2d");
            if (!contexto) throw new Error("Não foi possível preparar a imagem.");
            contexto.drawImage(imagem, 0, 0, largura, altura);
            blob = await new Promise((resolve, reject) => {
                canvas.toBlob(resultado => resultado
                    ? resolve(resultado)
                    : reject(new Error("Não foi possível converter a imagem.")), "image/png");
            });
            formato = "PNG";
        }
        return { blob, largura, altura, formato };
    } finally {
        URL.revokeObjectURL(url);
    }
}

function atualizarPreviaImagensOcorrencia(card) {
    const estado = anexosPorOcorrencia.get(card);
    const lista = card.querySelector(".previewsImagensOcorrencia");
    lista.replaceChildren();

    estado.imagens.forEach((imagem, indice) => {
        const item = document.createElement("div");
        item.className = "border rounded p-2 bg-white";
        item.style.width = "min(100%, 235px)";

        const previa = document.createElement("img");
        previa.src = imagem.urlPrevia;
        previa.alt = "Imagem " + (indice + 1) + " da ocorrência";
        previa.className = "d-block w-100 rounded border bg-light";
        previa.style.height = "128px";
        previa.style.objectFit = "contain";

        const rodape = document.createElement("div");
        rodape.className = "d-flex justify-content-between align-items-center gap-2 mt-2";

        const nome = document.createElement("small");
        nome.textContent = "Imagem " + (indice + 1);
        nome.className = "text-muted";
        nome.title = imagem.nome;

        const remover = document.createElement("button");
        remover.type = "button";
        remover.className = "btn btn-sm btn-outline-danger";
        remover.textContent = "Remover";
        remover.setAttribute("aria-label", "Remover imagem " + (indice + 1));
        remover.addEventListener("click", () => {
            document.getElementById("statusFatos").textContent = "";
            estado.imagens = estado.imagens.filter(item => item.id !== imagem.id);
            URL.revokeObjectURL(imagem.urlPrevia);
            excluirImagemOcorrencia(imagem.id);
            atualizarPreviaImagensOcorrencia(card);
            const status = card.querySelector(".statusImagensOcorrencia");
            const temporaria = estado.imagens.some(item => !item.persistida);
            status.classList.toggle("text-danger", temporaria);
            status.textContent = estado.imagens.length
                ? estado.imagens.length + " imagem(ns) anexada(s)." + (temporaria
                    ? " Mantenha a página aberta até finalizar o PDF." : "")
                : "";
        });

        rodape.append(nome, remover);
        item.append(previa, rodape);
        lista.appendChild(item);
    });
    lista.hidden = estado.imagens.length === 0;
}

function enfileirarImagensOcorrencia(card, arquivos) {
    const estado = anexosPorOcorrencia.get(card);
    const imagens = Array.from(arquivos || []);
    if (!imagens.length) return Promise.resolve();

    document.getElementById("statusFatos").textContent = "";
    const status = card.querySelector(".statusImagensOcorrencia");
    const tarefa = estado.fila.then(async () => {
        status.classList.remove("text-danger");
        status.textContent = "Preparando imagens...";
        const falhas = [];
        let somenteSessao = false;

        for (const arquivo of imagens) {
            try {
                const preparada = await prepararImagemOcorrencia(arquivo);
                const id = window.crypto?.randomUUID?.()
                    || "img-" + Date.now() + "-" + Math.random().toString(36).slice(2);
                const persistida = await persistirImagemOcorrencia(id, preparada.blob);
                somenteSessao ||= !persistida;
                estado.imagens.push({
                    id,
                    nome: arquivo.name || "Printscreen",
                    largura: preparada.largura,
                    altura: preparada.altura,
                    formato: preparada.formato,
                    persistida,
                    urlPrevia: URL.createObjectURL(preparada.blob)
                });
            } catch (erro) {
                falhas.push(arquivo.name || "Imagem colada");
            }
        }

        atualizarPreviaImagensOcorrencia(card);
        const advertencias = [];
        if (falhas.length) advertencias.push("Não foi possível anexar: " + falhas.join(", ") + ".");
        if (somenteSessao || estado.imagens.some(item => !item.persistida)) advertencias.push("Armazenamento indisponível: mantenha esta página aberta até finalizar o PDF.");
        if (advertencias.length) {
            status.classList.add("text-danger");
            status.textContent = advertencias.join(" ");
        } else {
            status.textContent = estado.imagens.length
                ? estado.imagens.length + " imagem(ns) anexada(s)." : "";
        }
    });

    estado.fila = tarefa.catch(() => {});
    anexosOcorrenciasPendentes.add(tarefa);
    tarefa.then(
        () => anexosOcorrenciasPendentes.delete(tarefa),
        () => anexosOcorrenciasPendentes.delete(tarefa)
    );
    return tarefa;
}

async function aguardarImagensOcorrencias() {
    while (anexosOcorrenciasPendentes.size) {
        await Promise.allSettled([...anexosOcorrenciasPendentes]);
    }
}

function adicionarOcorrencia() {
    document.getElementById("statusFatos").textContent = "";
    numeroOcorrencia++;
    const container = document.getElementById("listaOcorrencias");
    const numero = numeroOcorrencia;
    const card = document.createElement("div");
    card.className = "card mt-3 ocorrencia-card";
    card.innerHTML = `
        <div class="card-header bg-light">
            <strong>${numero}ª Ocorrência</strong>
        </div>
        <div class="card-body">
            <div class="mb-3">
                <label class="form-label" for="tituloOcorrencia_${numero}">Título</label>
                <input type="text" id="tituloOcorrencia_${numero}" class="form-control tituloOcorrencia"
                       maxlength="200" placeholder="Informe o título da ocorrência">
            </div>
            <div class="mb-3">
                <label class="form-label" for="descricaoOcorrencia_${numero}">Descrição</label>
                <textarea id="descricaoOcorrencia_${numero}" class="form-control descricaoOcorrencia"
                          rows="6" placeholder="Descreva a ocorrência..."></textarea>
            </div>
            <div>
                <label class="form-label" for="imagensOcorrencia_${numero}">Imagens / printscreen</label>
                <div class="border rounded bg-light p-3 areaImagensOcorrencia"
                     tabindex="0" aria-label="Área para colar ou arrastar as imagens da ocorrência">
                    <input type="file" id="imagensOcorrencia_${numero}" class="form-control inputImagensOcorrencia"
                           accept="image/*" multiple>
                    <small class="text-muted d-block mt-2">Cole um print com Ctrl+V ou arraste as imagens para esta área.</small>
                </div>
                <small class="statusImagensOcorrencia form-text d-block" role="status"></small>
                <div class="previewsImagensOcorrencia d-flex flex-wrap gap-2 mt-3" hidden></div>
            </div>
        </div>
    `;

    anexosPorOcorrencia.set(card, { imagens: [], fila: Promise.resolve() });
    container.appendChild(card);
    card.addEventListener("input", () => {
        document.getElementById("statusFatos").textContent = "";
    });
    const input = card.querySelector(".inputImagensOcorrencia");
    const area = card.querySelector(".areaImagensOcorrencia");

    input.addEventListener("change", () => {
        enfileirarImagensOcorrencia(card, input.files);
        input.value = "";
    });
    // Ctrl+V funciona também diretamente na descrição, preservando colagens de texto.
    card.addEventListener("paste", evento => {
        const clipboard = evento.clipboardData;
        const arquivos = Array.from(clipboard?.items || [])
            .filter(item => item.kind === "file" && item.type.startsWith("image/"))
            .map(item => item.getAsFile()).filter(Boolean);
        if (!arquivos.length) {
            arquivos.push(...Array.from(clipboard?.files || []).filter(item => item.type.startsWith("image/")));
        }
        if (arquivos.length) {
            evento.preventDefault();
            enfileirarImagensOcorrencia(card, arquivos);
        }
    });
    area.addEventListener("dragover", evento => {
        evento.preventDefault();
        area.classList.add("border-primary");
    });
    area.addEventListener("dragleave", () => area.classList.remove("border-primary"));
    area.addEventListener("drop", evento => {
        evento.preventDefault();
        area.classList.remove("border-primary");
        enfileirarImagensOcorrencia(card, evento.dataTransfer?.files);
    });
}

function coletarOcorrencias() {
    return Array.from(document.querySelectorAll("#listaOcorrencias .ocorrencia-card")).map(card => {
        const estado = anexosPorOcorrencia.get(card);
        return {
            titulo: card.querySelector(".tituloOcorrencia").value.trim(),
            descricao: card.querySelector(".descricaoOcorrencia").value.trim(),
            imagens: (estado?.imagens || []).map(({ id, nome, largura, altura, formato }) =>
                ({ id, nome, largura, altura, formato }))
        };
    }).filter(ocorrencia => ocorrencia.titulo || ocorrencia.descricao || ocorrencia.imagens.length);
}

async function salvarFatos() {
    await aguardarImagensOcorrencias();
    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) {
        alert("Nenhum relatório foi iniciado.");
        return;
    }

    relatorio.ocorrencias = coletarOcorrencias();
    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    document.getElementById("statusFatos").textContent = "Ocorrências salvas.";
}

async function gerarSecaoFatosRelevantes(doc, ocorrencias) {
    const margem = 14;
    const largura = doc.internal.pageSize.getWidth() - margem * 2;
    const limite = doc.internal.pageSize.getHeight() - 18;
    const alturaLinha = 4.8;
    let y = 20;

    function iniciarPagina(continuacao = false) {
        doc.addPage();
        y = 20;
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text(continuacao ? "FATOS RELEVANTES (continuação)" : "FATOS RELEVANTES", margem, y);
        y += 8;
    }

    function alturaCabecalho(texto) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        return doc.splitTextToSize(texto, largura - 8).length * 5 + 6;
    }

    function cabecalhoOcorrencia(texto) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        const linhas = doc.splitTextToSize(texto, largura - 8);
        const altura = linhas.length * 5 + 6;
        doc.setFillColor(232, 241, 253);
        doc.setDrawColor(190, 209, 232);
        doc.roundedRect(margem, y, largura, altura, 1.5, 1.5, "FD");
        doc.setTextColor(22, 59, 99);
        for (let i = 0; i < linhas.length; i++) {
            doc.text(linhas[i], margem + 4, y + 5 + i * 5);
        }
        doc.setTextColor(0, 0, 0);
        y += altura + 5;
    }

    async function prepararAnexoPDF(imagem, indice, i, textoContinuacao) {
        const blob = await obterImagemOcorrencia(imagem.id);
        if (!blob) throw new Error("Imagem " + (i + 1) + " da ocorrência " + (indice + 1) + " não encontrada.");
        const dados = new Uint8Array(await blob.arrayBuffer());
        const props = doc.getImageProperties(dados);
        if (!props.width || !props.height) throw new Error("Imagem inválida na ocorrência " + (indice + 1) + ".");
        const alturaMaxima = limite - (28 + alturaCabecalho(textoContinuacao) + 5) - 12;
        const escala = Math.min(largura / props.width, alturaMaxima / props.height);
        return {
            dados,
            formato: imagem.formato || props.fileType,
            w: props.width * escala,
            h: props.height * escala
        };
    }

    iniciarPagina();
    if (!ocorrencias?.length) {
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Nenhuma ocorrência registrada.", margem, y);
        return y + 10;
    }

    for (let indice = 0; indice < ocorrencias.length; indice++) {
        const ocorrencia = ocorrencias[indice];
        const titulo = String(ocorrencia.titulo || "").trim();
        const textoCabecalho = "Ocorrência " + (indice + 1) + (titulo ? " – " + titulo : "");
        const textoContinuacao = textoCabecalho + " (continuação)";
        const descricao = String(ocorrencia.descricao || "").trim();
        const imagens = Array.isArray(ocorrencia.imagens) ? ocorrencia.imagens : [];
        // Quando há somente imagem, mantém o título junto ao primeiro anexo.
        const primeiroAnexo = !descricao && imagens.length
            ? await prepararAnexoPDF(imagens[0], indice, 0, textoContinuacao) : null;
        const reservaInicial = primeiroAnexo ? primeiroAnexo.h + 17 : 14;
        if (y + alturaCabecalho(textoCabecalho) + reservaInicial > limite) iniciarPagina(true);
        cabecalhoOcorrencia(textoCabecalho);

        // Quebra descrições longas no limite da página, repetindo a identificação.
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const linhas = descricao ? doc.splitTextToSize(descricao, largura - 4) : [];

        for (const linha of linhas) {
            if (y + alturaLinha > limite) {
                iniciarPagina(true);
                cabecalhoOcorrencia(textoContinuacao);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10);
            }
            doc.text(linha, margem + 2, y + 3);
            y += alturaLinha;
        }
        if (linhas.length) y += 4;

        // Imagens em ordem de anexo, ajustadas proporcionalmente e sem recorte.
        for (let i = 0; i < imagens.length; i++) {
            const anexo = i === 0 && primeiroAnexo
                ? primeiroAnexo : await prepararAnexoPDF(imagens[i], indice, i, textoContinuacao);
            const { dados, formato, w, h } = anexo;
            if (y + h + 11 > limite) {
                iniciarPagina(true);
                cabecalhoOcorrencia(textoContinuacao);
            }

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.setTextColor(75, 85, 99);
            doc.text("Imagem " + (i + 1) + " de " + imagens.length, margem, y + 3);
            doc.setTextColor(0, 0, 0);
            y += 6;
            doc.addImage(dados, formato, margem + (largura - w) / 2, y, w, h, undefined, "SLOW");
            y += h + 5;
        }

        if (!linhas.length && !imagens.length) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.text("Sem descrição.", margem + 2, y + 3);
            y += 8;
        }
        y += 5;
    }
    return y;
}

async function gerarPDF() {

    if (relatorioIniciado && !validarBuscaApoios()) return;

    await aguardarImagensOcorrencias();

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
        putOnlyUsedFonts: true
    });

    const relatorio =
        JSON.parse(localStorage.getItem("relatorio")) || {};

    if (relatorioIniciado && relatorio.identificacao) {
        relatorio.checklist = calcularTotalGestao();
        // Inclui os fatos preenchidos mesmo ao finalizar diretamente nesta aba.
        relatorio.ocorrencias = coletarOcorrencias();
        localStorage.setItem("relatorio", JSON.stringify(relatorio));
    }

    const largura = doc.internal.pageSize.getWidth();

    const data = new Date();

    const dataAtual = data.toLocaleDateString("pt-BR");
    const horaAtual = data.toLocaleTimeString("pt-BR");

    //==========================
    // CABEÇALHO
    //==========================

    doc.setFillColor(13,110,253);
    doc.rect(0,0,210,22,"F");

    doc.setTextColor(255,255,255);
    doc.setFont("helvetica","bold");
    doc.setFontSize(18);

    doc.text(
        "RELATÓRIO ESCALA - TRIVIA",
        largura/2,
        14,
        {align:"center"}
    );

    doc.setTextColor(0,0,0);

    let y = 32;

    doc.setFontSize(10);

    doc.text(
        `Emitido em: ${dataAtual} às ${horaAtual}`,
        14,
        y
    );

//==========================
// IDENTIFICAÇÃO
//==========================

y += 10;

const identificacao = relatorio.identificacao || {};

doc.setFontSize(14);
doc.setFont("helvetica","bold");
doc.text("IDENTIFICAÇÃO",14,y);

y += 5;

doc.autoTable({

    startY: y,

    theme: "grid",

    head: [["Campo","Informação"]],

    body: [

        ["Relatório Elaborado por:", identificacao.elaboradoPor || identificacao.escalante || ""],

        ...(Array.isArray(identificacao.equipe) ? identificacao.equipe :
            (Array.isArray(identificacao.apoios) ? identificacao.apoios : [])).slice(0, LIMITE_APOIOS).map(colaborador => [
            "Escalante " + (FUNCOES_EQUIPE.includes(colaborador.tipo) ? colaborador.tipo : "Apoio"),
            colaborador.nomeCompleto || cadastroOperadores.find(registro =>
                registro.nomeGuerra === colaborador.nomeGuerra && registro.linha === colaborador.linha
            )?.nomeCompleto || "Nome completo não identificado"
        ]),

        ["Local", identificacao.local || ""],

        ["Turno", identificacao.turno || ""],

        ["Data", identificacao.data.split("-").reverse().join("-")]

    ],

    styles:{
        fontSize:10
    },

    headStyles:{
        fillColor:[13,110,253]
    }

});

y = doc.lastAutoTable.finalY + 10;

//==========================
// GESTÃO OPERACIONAL (CHECK LIST)
//==========================
doc.addPage();
y = 20;
doc.setFont("helvetica", "bold");
doc.setFontSize(14);
doc.text("GESTÃO OPERACIONAL", 14, y);
y += 6;

const checklist = relatorio.checklist || {};
const turnoGestao = identificacao.turno || "Noite";
const referenciaGestao = identificacao.data
    ? identificacao.data.split("-").reverse().join("/")
    : "—";

doc.setFontSize(10);
doc.setFont("helvetica", "normal");
doc.text("Data de referência: " + referenciaGestao, 14, y);
y += 3;

const linhasGestao = [
    ["", "Oferta de trens", "section"],
    [checklist.ofertaTrens ?? 0, `Programação de oferta de trens${checklist.detalheDut ? " (" + checklist.detalheDut + ")" : ""}`, "entry"],
    [checklist.viras ?? 0, `Viras${checklist.detalheViras ? " (" + checklist.detalheViras + ")" : ""}`, "entry"],
    [checklist.totalNecessario ?? 0, "Quantidade necessária para equipagem e início de operação", "total"],
    ["", "Gestão Trivia", "section"],
    [checklist.controleApresentacao ?? 0, `(+) Operadores Trivia – turno ${turnoGestao} (geral, incluindo treinandos e escalantes)`, "base"],
    [checklist.postoEscala ?? 0, "(-) Escalante", "deduction"],
    [checklist.fiscalTrivia ?? 0, "(-) Fiscal Oficina Luz", "deduction"],
    [checklist.treinandosTrivia ?? 0, "(-) Operadores treinandos", "deduction"],
    [checklist.outros ?? 0, "(-) Outros motivos operacionais", "deduction"],
    [checklist.ausencias ?? 0, "(-) Ausência Trivia", "risk"],
    [checklist.gestaoTrivia ?? 0, "(=) Gestão Trivia", "total"],
    ["", "Gestão CPTM", "section"],
    [checklist.maquinistasCptm ?? 0, `(+) Maquinistas CPTM – turno ${turnoGestao} (geral, incluindo reserva técnica operacional)`, "base"],
    [checklist.escalanteCptm ?? 0, "(-) Escalante – CPTM", "deduction"],
    [checklist.fiscalCptm ?? 0, "(-) Fiscal Oficina Luz – CPTM", "deduction"],
    [checklist.reservaCptm ?? 0, "(-) Reserva operacional CPTM (uso somente na ausência CPTM)", "deduction"],
    [checklist.ausenciasCptm ?? 0, "(-) Ausência CPTM", "risk"],
    [checklist.vagasCptm ?? 0, "(-) Vagas da escala CPTM (diminuem a reserva operacional CPTM)", "risk"],
    [checklist.reservaConsiderada ?? 0, "Reserva operacional considerada (após desconto das vagas)", "info"],
    [checklist.gestaoCptm ?? 0, "(=) Gestão CPTM", "total"],
    ["", "Gestão operacional para rendição", "section"],
    [checklist.totalGestao ?? 0, "(=) Gestão operadores/maquinistas (Trivia + CPTM - POT)", "total"],
    [checklist.prioridadeCptm ?? 0, "(-) Maquinistas CPTM com prioridade de rendição, faixa 21h a 21h20 / saída 05h a 05h20", "risk"],
    [checklist.prioridadeTrivia ?? 0, "(-) Operadores Trivia, faixa 21h a 21h20 / saída 05h a 05h20", "risk"],
    [checklist.totalRendicao ?? 0, "(=) Gestão operacional para rendição desta faixa horária", "total"],
    ["", "Horas extras realizadas", "section"],
    [checklist.extrasCptm ?? 0, "Extras realizadas – CPTM", "risk"],
    [checklist.extrasTrivia ?? 0, "Extras realizadas – Trivia", "risk"],
    [checklist.totalExtras ?? ((Number(checklist.extrasTrivia) || 0) + (Number(checklist.extrasCptm) || 0)), "Extras realizadas", "total"],
];

const coresGestao = {
    section: [237, 243, 250],
    entry: [245, 250, 255],
    deduction: [245, 250, 255],
    base: [255, 243, 203],
    risk: [255, 240, 240],
    total: [224, 243, 229],
    info: [248, 250, 252]
};

doc.autoTable({
    startY: y,
    theme: "grid",
    head: [["Quantidade", "Gestão operacional"]],
    body: linhasGestao.map(linha => linha.slice(0, 2)),
    margin: { top: 14, bottom: 14 },
    styles: { fontSize: 8.5, cellPadding: 1.5, overflow: "linebreak", textColor: [35, 47, 62] },
    headStyles: { fillColor: [22, 59, 99], textColor: [255, 255, 255] },
    columnStyles: { 0: { cellWidth: 25, halign: "center" } },
    didParseCell: function (dados) {
        if (dados.section !== "body") return;
        const linha = linhasGestao[dados.row.index];
        if (!linha) return;
        const tipo = linha[2];
        if (dados.column.index === 1 || tipo === "section" || tipo === "total") {
            dados.cell.styles.fillColor = coresGestao[tipo];
        }
        if (tipo === "section" || tipo === "base" || tipo === "total") {
            dados.cell.styles.fontStyle = "bold";
        }
        if (tipo === "risk" && dados.column.index === 1) {
            dados.cell.styles.textColor = [159, 37, 45];
        }
        if (tipo === "total") {
            dados.cell.styles.textColor = dados.column.index === 0 && Number(linha[0]) < 0
                ? [180, 35, 53] : [23, 99, 54];
        }
    }
});

y = doc.lastAutoTable.finalY + 5;

//==========================
// FROTA EQUIPADA
//==========================
doc.addPage();
y = 20;
doc.setFont("helvetica","bold");
doc.setFontSize(14);
doc.text("FROTA EQUIPADA",14,y);

y += 5;

if(relatorio.frota && relatorio.frota.length){

    doc.autoTable({

        startY:y,

        theme:"striped",

        head:[[
            "Qtde",
            "TUE",
            "Operador(a) / Maquinista",
            "Local"
        ]],

        body: relatorio.frota.map(item=>[
            item.qtde,
            item.trem,
            item.operador,
            item.local
        ]),

        headStyles:{
            fillColor:[13,110,253]
        },

        styles:{
            fontSize:10
        }

    });

    y = doc.lastAutoTable.finalY + 5;


}else{

    doc.setFontSize(10);
    doc.text("Nenhuma frota cadastrada.",14,y);

    y += 10;

}

//==========================
// VIRAS
//==========================
if (y > doc.internal.pageSize.getHeight() - 38) {
    doc.addPage();
    y = 20;
}

doc.setTextColor(0, 0, 0);
doc.setFont("helvetica", "bold");
doc.setFontSize(13);
doc.text("VIRAS", 14, y + 3);
y += 8;

const virasFrota = Array.isArray(relatorio.virasFrota) ? relatorio.virasFrota : [];
if (virasFrota.length) {
    doc.autoTable({
        startY: y,
        theme: "striped",
        head: [["Nome", "Local"]],
        body: virasFrota.map(item => [item.nome ?? item.operador ?? "", item.local || ""]),
        columnStyles: { 0: { cellWidth: 118 }, 1: { cellWidth: 64 } },
        headStyles: { fillColor: [13, 110, 253] },
        styles: { fontSize: 10 },
        margin: { top: 14, bottom: 17, left: 14, right: 14 },
        rowPageBreak: "avoid"
    });
    y = doc.lastAutoTable.finalY + 5;
} else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Nenhum vira cadastrado.", 14, y + 3);
    y += 10;
}

//==========================
// FATOS RELEVANTES
//==========================
try {
    y = await gerarSecaoFatosRelevantes(doc, relatorio.ocorrencias || []);
} catch (erro) {
    alert("Não foi possível concluir o PDF dos fatos relevantes. Confira os anexos e tente novamente. " + erro.message);
    return;
}

//==========================
// RODAPÉ
//==========================

const paginas = doc.getNumberOfPages();

for(let i=1;i<=paginas;i++){

    doc.setPage(i);

    doc.setDrawColor(180);
    doc.line(10,290,200,290);

    doc.setFontSize(9);

    doc.text(
        "Relatório de Escala - Trivia",
        14,
        295
    );

    doc.text(
        `Página ${i} de ${paginas}`,
        105,
        295,
        {align:"center"}
    );

    doc.text(
        dataAtual + " " + horaAtual,
        196,
        295,
        {align:"right"}
    );

}

// Data do relatório
const dataRelatorio =
    identificacao.data ||
    dataAtual;

// Formata a data para AAAA-MM-DD
const dataFormatada = dataRelatorio.split("-").reverse().join("-");

// Turno informado
const turno =
    (identificacao.turno || "Sem_Turno")
    .replace(/\s+/g, "_");

// Nome do arquivo
const nomeArquivo =
    `Relatorio Escala - ${dataFormatada} - ${turno}.pdf`;
        visualizarPDF(doc);
        doc.save(nomeArquivo);

}

//----------------------
// visualização do PDF
//----------------------
function visualizarPDF(doc) {

    window.open(doc.output("bloburl"), "_blank");

}