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

    relatorioIniciado = !!localStorage.getItem("relatorio");

    // Barra superior
    document.getElementById("lblNome").textContent = usuario.nome;
    document.getElementById("lblMatricula").textContent = usuario.matricula;

    // Identificação
    document.getElementById("txtNome").value = usuario.nome;
    document.getElementById("txtMatricula").value = usuario.matricula;
    document.getElementById("txtData").value =
        new Date().toISOString().split("T")[0];

    // Bloqueia os menus
 [
    "menuChecklist",
    "menuFatos",
    "menuLocomotivas",
    "menuHistorico",
    "menuQuilometragem"
].forEach(id => {

    const menu = document.getElementById(id);

    if (menu) {
        menu.classList.add("bloqueado");
    }

});

    // Eventos Gestão de Operadores
    [
        "controleApresentacao",
        "frotaEquipada",
        "ausencias",
        "viras",
        "postoEscala",
        "outros"
    ].forEach(id => {

        const campo = document.getElementById(id);

        if (campo) {
            campo.addEventListener("input", calcularTotalGestao);
            campo.addEventListener("change", calcularTotalGestao);
        }

    });

    calcularTotalGestao();

    // Exibe a tela inicial ou a última tela salva
    const ultimaTela = relatorioIniciado
        ? (localStorage.getItem("ultimaTela") || "checklist")
        : "identificacao";

    mostrarTela(ultimaTela);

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

function calcularTotalGestao() {
    //alert("calcularTotalGestao executou");
    const controle = parseInt(document.getElementById("controleApresentacao")?.value, 10) || 0;
    const frota = parseInt(document.getElementById("frotaEquipada")?.value, 10) || 0;
    const ausencias = parseInt(document.getElementById("ausencias")?.value, 10) || 0;
    const viras = parseInt(document.getElementById("viras")?.value, 10) || 0;
    const postoEscala = parseInt(document.getElementById("postoEscala")?.value, 10) || 0;
    const outros = parseInt(document.getElementById("outros")?.value, 10) || 0;

    const total =
        controle
        - frota
        - ausencias
        - viras
        - postoEscala
        - outros;

    const lblTotal = document.getElementById("totalGestao");

    if (lblTotal) {
        lblTotal.textContent = total;
    }

}

function mostrarTela(tela) {

    if (!relatorioIniciado && tela !== "identificacao") {
        mostrarModalRelatorio();
        return;
    }

    if (tela === "quilometragem") {
        carregarQuilometragem();
    }

    if (tela === "historico") {
        carregarHistorico();
    }

    const telas = [
        "identificacao",
        "checklist",
        "fatos",
        "locomotivas",
        "quilometragem",
        "historico",
        "monitoria"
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
        fatos: "menuFatos",
        locomotivas: "menuLocomotivas",
        quilometragem: "menuQuilometragem",
        historico: "menuHistorico",
        monitoria: "menuMonitoria"
    };

    const botao = document.getElementById(botoes[tela]);

    if (botao) {
        botao.classList.add("active");
    }

    localStorage.setItem("ultimaTela", tela);

}



function carregarHistorico() {
    const relatorio = JSON.parse(localStorage.getItem("relatorio") || "null");
    const div = document.getElementById("resumoHistorico");
    if (!div) return;
    if (!relatorio) {
        div.innerHTML = '<div class="alert alert-warning mb-0">Nenhum relatório iniciado.</div>';
        return;
    }
    const id = relatorio.identificacao || {};
    const checklist = relatorio.checklist || {};
    div.innerHTML = `
        <div class="row g-3">
            <div class="col-md-3"><strong>Escalante</strong><br>${id.escalante || ""}</div>
            <div class="col-md-2"><strong>Matrícula</strong><br>${id.matricula || ""}</div>
            <div class="col-md-2"><strong>Posto</strong><br>${id.local || ""}</div>
            <div class="col-md-2"><strong>Turno</strong><br>${id.turno || ""}</div>
            <div class="col-md-3"><strong>Data</strong><br>${id.data || ""}</div>
        </div>
        <hr>
        <div class="row text-center g-2">
            <div class="col"><strong>Gestão</strong><br>${checklist.totalGestao || 0}</div>
            <div class="col"><strong>Frota</strong><br>${(relatorio.frota || []).length}</div>
            <div class="col"><strong>Fatos</strong><br>${(relatorio.ocorrencias || []).length}</div>
            <div class="col"><strong>Locomotivas</strong><br>${(relatorio.locomotivas || []).length}</div>
            <div class="col"><strong>Quilometragem</strong><br>${(relatorio.quilometragem || []).length}</div>
        </div>`;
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
// Iniciar Relatório
// ===================================

function iniciarRelatorio() {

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
        escalante: usuario.nome,
        matricula: usuario.matricula,
        local: posto,
        turno: turno,
        data: data
    },
    checklist: {},
    frota: [],
    ocorrencias: [],
    locomotivas: []
};
    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    relatorioIniciado = true;

    mostrarTela("checklist");

}
// ===================================
// Frota Equipada
// ===================================


function carregarTabelaTrens() {

    const tbody = document.getElementById("tbodyTrens");

    if (!tbody) return;

    tbody.innerHTML = "";
    for (let i = 1; i <= 35; i++) {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td class="text-center fw-bold">${i}</td>

            <td>
                <input type="text"
                       class="form-control form-control-sm tue">
            </td>

            <td>
                <input type="text"
                       class="form-control form-control-sm local">
            </td>

            <td>
                <input type="text"
                       class="form-control form-control-sm operador">
            </td>
        `;

        tbody.appendChild(tr);

    }

    habilitarColarExcel();

}
function habilitarColarExcel() {

    const tbody = document.getElementById("tbodyTrens");

    if (!tbody) return;

    tbody.querySelectorAll("input").forEach(input => {

        input.onpaste = function (e) {

            const texto =
                (e.clipboardData || window.clipboardData).getData("text");

            // Apenas uma célula → cola normalmente
            if (!texto.includes("\t") && !texto.includes("\n")) {
                return;
            }

            e.preventDefault();

            const linhas = texto.trim().split(/\r?\n/);

            const tdInicial = this.parentElement;
            const trInicial = tdInicial.parentElement;

            const linhaInicial =
                Array.from(tbody.rows).indexOf(trInicial);

            const colunaInicial =
                tdInicial.cellIndex;

            linhas.forEach((linha, i) => {

                const valores = linha.split("\t");

                valores.forEach((valor, j) => {

                    const tr = tbody.rows[linhaInicial + i];

                    if (!tr) return;

                    const td = tr.cells[colunaInicial + j];

                    if (!td) return;

                    const inputDestino = td.querySelector("input");

                    if (inputDestino) {
                        inputDestino.value = valor.trim();
                    }

                });

            });

        };

    });

}
function limparFrota() {

    if (!confirm("Deseja realmente limpar toda a tabela?")) return;

    document.querySelectorAll("#tbodyTrens input").forEach(input => {

        input.value = "";

    });

    document.querySelector("#tbodyTrens input")?.focus();

}

function mostrarModalRelatorio() {

    const modal = new bootstrap.Modal(
        document.getElementById("modalRelatorio")
    );

    modal.show();

}

function salvarFrota() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) return;

    relatorio.frota = [];

    document.querySelectorAll("#tbodyTrens tr").forEach(tr => {

        const inputs = tr.querySelectorAll("input");

        const qtde = tr.cells[0].textContent.trim();
        const trem = inputs[0].value.trim();
        const local = inputs[1].value.trim();
        const operador = inputs[2].value.trim();

        if (trem || local || operador) {

            relatorio.frota.push({
                qtde,
                trem,
                local,
                operador
            });

        }

    });

    localStorage.setItem("relatorio", JSON.stringify(relatorio));


}

function salvarChecklist() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    relatorio.checklist = {

        controleApresentacao: parseInt(document.getElementById("controleApresentacao").value) || 0,

        frotaEquipada: parseInt(document.getElementById("frotaEquipada").value) || 0,

        ausencias: parseInt(document.getElementById("ausencias").value) || 0,

        viras: parseInt(document.getElementById("viras").value) || 0,

        postoEscala: parseInt(document.getElementById("postoEscala").value) || 0,

        outros: parseInt(document.getElementById("outros").value) || 0,

        totalGestao: parseInt(document.getElementById("totalGestao").textContent, 10) || 0,

        observacoes: document.getElementById("observacoesGestao").value

    };

    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    mostrarTela("fatos");

}

function adicionarOcorrencia() {

    numeroOcorrencia++;

    const posto = document.getElementById("cmbPosto").value;

    const container = document.getElementById("listaOcorrencias");

    container.insertAdjacentHTML("beforeend", `

        <div class="card mt-3">

            <div class="card-header bg-light">

                <strong>${numeroOcorrencia}ª Ocorrência</strong>

            </div>

            <div class="card-body">

                <div class="row">

                    <div class="col-md-3">

                        <label class="form-label">Local</label>

                        <input
                            type="text"
                            class="form-control localOcorrencia"
                            value="${posto}"
                            readonly>

                    </div>

                </div>

                <div class="mt-3">

                    <label class="form-label">Descrição</label>

                    <textarea
                        class="form-control descricaoOcorrencia"
                        rows="6"
                        placeholder="Descreva a ocorrência..."></textarea>

                </div>

            </div>

        </div>

    `);

}

function salvarFatos() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) {
        alert("Nenhum relatório foi iniciado.");
        return;
    }

    relatorio.ocorrencias = [];

    const locais = document.querySelectorAll(".localOcorrencia");
    const descricoes = document.querySelectorAll(".descricaoOcorrencia");

    for (let i = 0; i < locais.length; i++) {

        const local = locais[i].value.trim();
        const descricao = descricoes[i].value.trim();

        // Salva apenas ocorrências preenchidas
        if (local !== "" || descricao !== "") {

            relatorio.ocorrencias.push({
                local: local,
                descricao: descricao
            });

        }

    }

    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    mostrarTela("locomotivas");

    if (numeroLocomotiva === 0) {
        adicionarLocomotiva();
    }

}
let numeroLocomotiva = 0;

function salvarLocomotivas() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    relatorio.locomotivas = [];

    document.querySelectorAll("#listaLocomotivas .card").forEach(card => {

        relatorio.locomotivas.push({

            trem: card.querySelector(".trem").value,
            operador1: card.querySelector(".operador1").value,
            operador2: card.querySelector(".operador2").value,

            atendeSA: card.querySelector(".atendeSA").value,
            numeroSA: card.querySelector(".numeroSA").value,

            local: card.querySelector(".local").value,
            km: card.querySelector(".km").value,
            diesel: card.querySelector(".diesel").value,
            horimetro: card.querySelector(".horimetro").value,
            calcos: card.querySelector(".calcos").value,

            talha: card.querySelector(".talha").value,
            kitSOS: card.querySelector(".kitSOS").value,
            mangotes: card.querySelector(".mangotes").value,
            chaves: card.querySelector(".chaves").value,
            ferramentas: card.querySelector(".ferramentas").value,
            adaptador: card.querySelector(".adaptador").value,
            niveis: card.querySelector(".niveis").value,

            observacoesGerais: card.querySelector(".observacoesGerais").value

        });

    });

    localStorage.setItem(
        "relatorio",
        JSON.stringify(relatorio)
    );

    mostrarTela("historico");

}

function toggleSA(select){

    const card = select.closest(".card");
    const campo = card.querySelector(".campoSA");

    campo.style.display =
        select.value === "Sim"
            ? "block"
            : "none";

}

function adicionarLocomotiva() {

    numeroLocomotiva++;

    const container = document.getElementById("listaLocomotivas");

    container.insertAdjacentHTML("beforeend", `

<div class="card shadow-sm mt-3">

    <div class="card-header bg-primary text-white">
        <strong>Locomotiva ${numeroLocomotiva}</strong>
    </div>

    <div class="card-body">

        <div class="row g-3">

            <div class="col-md-2">
                <label class="form-label">Trem</label>
                <input type="text" class="form-control trem">
            </div>

            <div class="col-md-5">
                <label class="form-label">Operador 1</label>
                <input type="text" class="form-control operador1">
            </div>

            <div class="col-md-5">
                <label class="form-label">Operador 2</label>
                <input type="text" class="form-control operador2">
            </div>

        </div>

        <hr>

        <div class="row g-3 align-items-end">

            <div class="col-md-3">
                <label class="form-label">Atendendo SA</label>
                <select class="form-select atendeSA" onchange="toggleSA(this)">
                    <option value="Não">Não</option>
                    <option value="Sim">Sim</option>
                </select>
            </div>

            <div class="col-md-4 campoSA" style="display:none;">
                <label class="form-label">Número da SA</label>
                <input
                    type="text"
                    class="form-control numeroSA"
                    placeholder="Informe o número da SA">
            </div>

        </div>

        <hr>

        <div class="row g-3">

            <div class="col-md-3">
                <label class="form-label">Local</label>
                <input type="text" class="form-control local">
            </div>

            <div class="col-md-3">
                <label class="form-label">KM</label>
                <input type="number" class="form-control km">
            </div>

            <div class="col-md-3">
                <label class="form-label">Diesel</label>
                <input type="number" class="form-control diesel">
            </div>

            <div class="col-md-3">
                <label class="form-label">Horímetro</label>
                <input type="number" class="form-control horimetro">
            </div>

        </div>

        <hr>

        <div class="row g-3">

            <div class="col-md-3">
                <label class="form-label">Calços</label>
                <select class="form-select calcos">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Talha</label>
                <select class="form-select talha">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Kit SOS</label>
                <select class="form-select kitSOS">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Mangueiras / Mangotes</label>
                <select class="form-select mangotes">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

        </div>

        <div class="row g-3 mt-1">

            <div class="col-md-3">
                <label class="form-label">Chaves de Mangueira</label>
                <select class="form-select chaves">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Ferramentas</label>
                <select class="form-select ferramentas">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Adaptador de Engate</label>
                <select class="form-select adaptador">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            <div class="col-md-3">
                <label class="form-label">Níveis</label>
                <select class="form-select niveis">
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

        </div>

        <hr>

        <label class="form-label">
            <strong>Observações Gerais</strong>
        </label>

        <textarea
            class="form-control observacoesGerais"
            rows="4"
            placeholder="Digite as observações..."></textarea>

    </div>

</div>

`);

}

async function gerarPDF() {

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const relatorio =
        JSON.parse(localStorage.getItem("relatorio")) || {};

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

        ["Escalante", identificacao.escalante || ""],

        ["Matrícula", identificacao.matricula || ""],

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
// GESTÃO DE OPERADORES
//==========================
//doc.addPage();
//y = 20;
doc.setFont("helvetica","bold");
doc.setFontSize(14);
doc.text("GESTÃO DE OPERADORES", 14, y);

y += 5;

const checklist = relatorio.checklist || {};

doc.autoTable({

    startY: y,

    theme: "grid",

    head: [["Item", "Quantidade"]],

    body: [

        ["Controle de Apresentação", checklist.controleApresentacao || 0],

        ["Frota Equipada", checklist.frotaEquipada || 0],

        ["Ausências", checklist.ausencias || 0],

        ["Viras", checklist.viras || 0],

        ["Posto Escala", checklist.postoEscala || 0],

        ["Outros", checklist.outros || 0],

        ["Total Gestão", checklist.totalGestao || 0]

    ],

    styles:{
        fontSize:10
    },

    headStyles:{
        fillColor:[13,110,253]
    }

});

y = doc.lastAutoTable.finalY + 5;

//obsercações após frota equipada
doc.addPage();
y = 20;
doc.setFont("helvetica","bold");
doc.setFontSize(11);
doc.text("Observações:", 14, y);

y += 5;

doc.setFont("helvetica","normal");

const obsFrota = doc.splitTextToSize(
    relatorio.checklist?.observacoes || "Sem observações.",
    180
);

doc.text(obsFrota, 14, y);

y += (obsFrota.length * 5) + 8;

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
            "Local",
            "Operador(a)"
        ]],

        body: relatorio.frota.map(item=>[
            item.qtde,
            item.trem,
            item.local,
            item.operador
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
// FATOS RELEVANTES
//==========================
doc.addPage();
y = 20;
doc.setFont("helvetica","bold");
doc.setFontSize(14);
doc.text("FATOS RELEVANTES",14,y);

y += 8;

if (relatorio.ocorrencias && relatorio.ocorrencias.length) {

    relatorio.ocorrencias.forEach((ocorrencia, index) => {

        const texto = doc.splitTextToSize(
            ocorrencia.descricao || "Sem descrição.",
            170
        );

        const alturaCaixa = Math.max(
            28,
            (texto.length * 5) + 20
        );

        if (y + alturaCaixa > 270) {
            doc.addPage();
            y = 20;
        }

        doc.setDrawColor(180);

        doc.roundedRect(
            12,
            y - 4,
            186,
            alturaCaixa,
            2,
            2
        );

        doc.setFontSize(11);
        doc.setFont("helvetica","bold");
        doc.text("Ocorrência " + (index + 1), 16, y + 2);

        doc.setFont("helvetica","normal");
        doc.text("Local: " + (ocorrencia.local || "-"), 16, y + 9);

        doc.text(texto, 16, y + 16);

        y += alturaCaixa + 8;

    });

} else {

    doc.setFontSize(10);
    doc.text("Nenhuma ocorrência registrada.",14,y);

    y += 10;

}
//==========================
// LOCOMOTIVAS
//==========================

// Verifica se há espaço para iniciar a seção
if (y > 250) {
    doc.addPage();
    y = 20;
}
doc.addPage();
y = 20;
doc.setFont("helvetica","bold");
doc.setFontSize(14);
doc.text("LOCOMOTIVAS", 14, y);

y += 8;

if (relatorio.locomotivas && relatorio.locomotivas.length) {

    relatorio.locomotivas.forEach((loc, index) => {

// Altura aproximada de uma ficha completa
const alturaFicha = 95;

if (y + alturaFicha > 270) {
    doc.addPage();
    y = 20;
}

        // Moldura
        doc.setDrawColor(120);
        doc.roundedRect(12, y - 4, 186, 78, 2, 2);

        doc.setFillColor(13,110,253);
        doc.rect(12, y - 4, 186, 8, "F");

        doc.setTextColor(255,255,255);
        doc.setFont("helvetica","bold");
        doc.setFontSize(12);

        doc.text(`LOCOMOTIVA ${index + 1}`, 16, y + 1);

        doc.setTextColor(0,0,0);
        doc.setFont("helvetica","normal");
        doc.setFontSize(10);

        let yy = y + 10;

        doc.text(`Trem: ${loc.trem || ""}`,16,yy);
        doc.text(`Local: ${loc.local || ""}`,110,yy);

        yy += 6;

        doc.text(`Operador 1: ${loc.operador1 || ""}`,16,yy);

        yy += 6;

        doc.text(`Operador 2: ${loc.operador2 || ""}`,16,yy);

        yy += 6;

        doc.text(`Atendendo SA: ${loc.atendeSA || ""}`,16,yy);

        if(loc.atendeSA==="Sim"){
            doc.text(`Nº SA: ${loc.numeroSA || ""}`,110,yy);
        }

        yy += 6;

        doc.text(`KM: ${loc.km || ""}`,16,yy);
        doc.text(`Diesel: ${loc.diesel || ""}`,70,yy);
        doc.text(`Horímetro: ${loc.horimetro || ""}`,130,yy);

        yy += 8;

        doc.autoTable({

            startY: yy,

            theme: "grid",

            margin:{left:16,right:16},

            head:[[
                "Calços",
                "Talha",
                "Kit SOS",
                "Mangueiras",
                "Chaves",
                "Ferramentas",
                "Adaptador",
                "Níveis"
            ]],

            body:[[
                loc.calcos || "",
                loc.talha || "",
                loc.kitSOS || "",
                loc.mangotes || "",
                loc.chaves || "",
                loc.ferramentas || "",
                loc.adaptador || "",
                loc.niveis || ""
            ]],

            styles:{
                halign:"center",
                fontSize:8
            },

            headStyles:{
                fillColor:[13,110,253]
            }

        });

        yy = doc.lastAutoTable.finalY + 6;

        doc.setFont("helvetica","bold");
        doc.text("Observações Gerais",16,yy);

        yy += 5;

        doc.setFont("helvetica","normal");

        const obs = doc.splitTextToSize(
            loc.observacoesGerais || "Sem observações.",
            170
        );

        doc.text(obs,16,yy);

        y = yy + (obs.length * 5) + 15;

    });

}else{

    doc.setFontSize(10);
    doc.text("Nenhuma locomotiva cadastrada.",14,y);

    y += 10;

}

//==========================
// QUILOMETRAGEM DA FROTA
//==========================

doc.addPage();

y = 20;

doc.setFont("helvetica","bold");
doc.setFontSize(14);
doc.text("QUILOMETRAGEM DA FROTA",14,y);

y += 6;

const quilometragem = relatorio.quilometragem || [];

const dadosKm = quilometragem.filter(item =>
    item.km1 ||
    item.km2 ||
    item.observacao
);

if(dadosKm.length){

    doc.autoTable({

        startY:y,

        theme:"striped",

        head:[[
            "ID",
            "Trem",
            "Cab.1",
            "KM",
            "Cab.2",
            "KM",
            "Observações"
        ]],

        body:dadosKm.map(item=>[

            item.id,

            item.trem,

            item.cabine1,

            item.km1 || ""
                      ? Number(item.km1).toLocaleString("pt-BR")
                    : "",

            item.cabine2,

            item.km2 || ""
                     ? Number(item.km2).toLocaleString("pt-BR")
                    : "",

            item.observacao || ""

        ]),

        styles:{
            fontSize:8,
            cellPadding:2
        },

        headStyles:{
            fillColor:[13,110,253]
        },

        columnStyles:{

            0:{cellWidth:18},
            1:{cellWidth:30},
            2:{cellWidth:18},
            3:{cellWidth:18},
            4:{cellWidth:18},
            5:{cellWidth:18},
            6:{cellWidth:60}

        }

    });

}else{

    doc.setFontSize(10);

    doc.text(
        "Nenhuma quilometragem registrada.",
        14,
        y
    );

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

function carregarQuilometragem() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) return;

    const posto = relatorio.identificacao.local;

    const div = document.getElementById("conteudoQuilometragem");

    if (!div) return;

    div.innerHTML = "";
    habilitarColarQuilometragem();

    // Seleciona automaticamente a frota
    const frota = (posto === "SUZ") ? linha11 : linha12_13;

    let html = `

    <div class="row mb-3 align-items-center">

    <div class="col-md-6">

        <input
            type="text"
            id="pesquisaTrem"
            class="form-control"
            placeholder="Pesquisar por ID, Trem ou Cabine..."
            onkeyup="filtrarQuilometragem()">

    </div>

    <div class="col-md-6 text-end">

        <button
            class="btn btn-success me-2"
            onclick="salvarQuilometragem()">

            <i class="bi bi-save"></i>
            Salvar

        </button>

        <button
            class="btn btn-danger"
            onclick="limparQuilometragem()">

            <i class="bi bi-trash"></i>
            Limpar

        </button>

    </div>

    <div class="table-responsive">

        <table class="table table-bordered table-hover align-middle">

            <thead class="table-primary">

                <tr class="text-center">

                    <th>ID</th>
                    <th>Trem</th>
                    <th>Cabine 1</th>
                    <th style="width:120px">KM Cab. 1</th>
                    <th>Cabine 2</th>
                    <th style="width:120px">KM Cab. 2</th>
                    <th style="min-width:300px">Observações</th>

                </tr>

            </thead>

            <tbody>

    `;

    frota.forEach((trem, index) => {

        html += `

            <tr
                id="linhaKm_${index}"
                data-id="${trem.id}"
                data-trem="${trem.tue}"
                data-cab1="${trem.cabine1}"
                data-cab2="${trem.cabine2}">

                <td class="text-center fw-bold">

                    ${trem.id}

                </td>

                <td class="text-center">

                    ${trem.tue}

                </td>

                <td class="text-center">

                    ${trem.cabine1}

                </td>

                <td>

                    <input
                         type="text"
                        class="form-control"
                        id="km1_${index}"
                        inputmode="numeric"
                        oninput="formatarKM(this)">
                </td>

                <td class="text-center">

                    ${trem.cabine2}

                </td>

                <td>

                <input
                     type="text"
                    class="form-control"
                    id="km2_${index}"
                    inputmode="numeric"
                    oninput="formatarKM(this)">

                </td>

                <td>

                    <input
                        type="text"
                        class="form-control"
                        id="obs_${index}"
                        placeholder="Observações">

                </td>

            </tr>

        `;

    });

    html += `

            </tbody>

        </table>

    </div>

    `;
 
    div.innerHTML = html;

    habilitarColarQuilometragem();

    const dados = relatorio.quilometragem || [];

    frota.forEach((trem, index) => {

        if (dados[index]) {

            document.getElementById(`km1_${index}`).value =
                dados[index].km1 || "";

            document.getElementById(`km2_${index}`).value =
                dados[index].km2 || "";

            document.getElementById(`obs_${index}`).value =
                dados[index].observacao || "";

        }

    });

}

function filtrarQuilometragem() {

    const pesquisa = document
        .getElementById("pesquisaTrem")
        .value
        .toUpperCase()
        .trim();

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) return;

    const frota =
        relatorio.identificacao.local === "SUZ"
            ? linha11
            : linha12_13;

    frota.forEach((trem, index) => {

        const linha = document.getElementById(`linhaKm_${index}`);

        if (!linha) return;

        const texto = (
            trem.id + " " +
            trem.tue + " " +
            trem.cabine1 + " " +
            trem.cabine2
        ).toUpperCase();

        linha.style.display = texto.includes(pesquisa) ? "" : "none";

    });

}

function salvarQuilometragem() {

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) return;

    const frota =
        relatorio.identificacao.local === "SUZ"
            ? linha11
            : linha12_13;

    relatorio.quilometragem = [];

    frota.forEach((trem, index) => {

        relatorio.quilometragem.push({

            id: trem.id,
            trem: trem.tue,

            cabine1: trem.cabine1,
            km1: document.getElementById(`km1_${index}`).value.replace(/\./g, ""),

            cabine2: trem.cabine2,
            km2: document.getElementById(`km2_${index}`).value.replace(/\./g, ""),

            observacao: document.getElementById(`obs_${index}`)?.value || ""

        });

    });

    localStorage.setItem(
        "relatorio",
        JSON.stringify(relatorio)
    );

    alert("Quilometragem salva com sucesso.");

}

function habilitarColarQuilometragem() {

    const tabela = document.querySelector("#conteudoQuilometragem tbody");

    if (!tabela) return;

    const primeiroCampo = document.getElementById("km1_0");

    if (!primeiroCampo) return;

    primeiroCampo.onpaste = function (e) {

        e.preventDefault();

        const texto = (e.clipboardData || window.clipboardData).getData("text");

        const linhas = texto
            .replace(/\r/g, "")
            .split("\n")
            .filter(l => l.trim() !== "");

        linhas.forEach((linha, indice) => {

            const colunas = linha.split("\t");

const km1 = document.getElementById(`km1_${indice}`);
const km2 = document.getElementById(`km2_${indice}`);

if (km1)
    km1.value = colunas[0] ? colunas[0].trim() : "";

if (km2)
    km2.value = colunas[2] ? colunas[2].trim() : "";

        });

    };

}

function limparQuilometragem() {

    if (!confirm("Deseja limpar toda a quilometragem da frota?"))
        return;

    const relatorio = JSON.parse(localStorage.getItem("relatorio"));

    if (!relatorio) return;

    relatorio.quilometragem = [];

    localStorage.setItem("relatorio", JSON.stringify(relatorio));

    document.querySelectorAll("[id^='km1_']").forEach(campo => campo.value = "");
    document.querySelectorAll("[id^='km2_']").forEach(campo => campo.value = "");
    document.querySelectorAll("[id^='obs_']").forEach(campo => campo.value = "");

    alert("Quilometragem limpa com sucesso.");

}

function formatarKM(input) {

    let valor = input.value.replace(/\D/g, "");

    if (valor === "") {
        input.value = "";
        return;
    }

    input.value = Number(valor).toLocaleString("pt-BR");

}

//----------------------
// visualização do PDF
//----------------------
function visualizarPDF(doc) {

    window.open(doc.output("bloburl"), "_blank");

    setTimeout(() => {
        doc.save(nomeArquivo);
    }, 500);

}

/* ==================================================
   MÓDULO INTEGRADO — MONITORIA CPTM x TRIVIA
   ================================================== */
/*==================================================
    GERADOR CPTM x TRIVIA
==================================================*/

pdfjsLib.GlobalWorkerOptions.workerSrc =
"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";

/*==================================================
    ELEMENTOS
==================================================*/

const pdfInput = document.getElementById("pdf");
const excelInput = document.getElementById("excel");

const btnPDF = document.getElementById("btnPDF");
const btnExcel = document.getElementById("btnExcel");
const btnCruzar = document.getElementById("btnCruzar");

const btnCopiar = document.getElementById("copiar");
const btnLimpar = document.getElementById("limpar");

const resultado = document.getElementById("resultado");

const bancoInput = document.getElementById("banco");
const btnBanco = document.getElementById("btnBanco");

const btnPostos = document.getElementById("btnPostos");
const btnRendicoes = document.getElementById("btnRendicoes");

const btnMonitoria = document.getElementById("btnMonitoria");
const btnExcelMonitoria = document.getElementById("btnExcelMonitoria");

if (btnMonitoria) btnMonitoria.addEventListener("click", gerarMonitoria);

if (btnExcelMonitoria) btnExcelMonitoria.onclick = exportarExcel;


/*==================================================
    BASES
==================================================*/

let textoPDF = "";

let maquinistas = [];

let operadores = [];

let resultadoFinal = [];

let bancoCPTM = [];

let bancoTrivia = [];

let operadoresPostos = [];

let turnoAtual = "";

let operadoresMonitoria = [];

let operadoresApoio = [];

let operadoresIgnorados = [];

let operadoresSemMonitoria = [];

let maquinistasSemOperador = [];

let dadosExcel = [];

let vagasCPTM = [];

let ocorrenciasPDF = [];

let turnoCA = "";
/*==================================================
    EVENTOS
==================================================*/

//======================
// BANCO
//======================

btnBanco.addEventListener("click",()=>{

    bancoInput.click();

});

bancoInput.addEventListener("change",()=>{

    if(bancoInput.files.length){

        importarBanco();

        document.getElementById("statusBanco").textContent =
        "Carregado";

        document.getElementById("statusBanco").className =
        "fw-bold text-success";

    }

});

//======================
// PDF
//======================

btnPDF.addEventListener("click",()=>{

    pdfInput.click();

});

pdfInput.addEventListener("change",()=>{

    if(pdfInput.files.length){

        gerarListaPDF();

    }

});

//======================
// GESTÃO
//======================

btnExcel.addEventListener("click",()=>{

    excelInput.click();

});

excelInput.addEventListener("change",()=>{

    if(excelInput.files.length){

        carregarGestao();

        document.getElementById("statusGestao").textContent =
        "Carregada";

        document.getElementById("statusGestao").className =
        "fw-bold text-success";

    }

});

//======================
// PROCESSAMENTO
//======================

btnCruzar.addEventListener("click",cruzarDados);

btnPostos.addEventListener("click",gerarPostos);

btnRendicoes.addEventListener("click",gerarRendicoes);

if (btnMonitoria) btnMonitoria.addEventListener("click",gerarMonitoria);

//======================
// RESULTADO
//======================

btnCopiar.addEventListener("click",copiarResultado);

btnLimpar.addEventListener("click",limparTudo);

//======================
// BANCO LOCAL
//======================

bancoCPTM =
JSON.parse(localStorage.getItem("bancoCPTM")) || [];

bancoTrivia =
JSON.parse(localStorage.getItem("bancoTrivia")) || [];


/*==================================================
    IMPORTAR BANCO DE NOMES DE GUERRA
==================================================*/

async function importarBanco(){

    if(!bancoInput || !bancoInput.files.length) return;

    const bytes = await bancoInput.files[0].arrayBuffer();
    const workbook = XLSX.read(bytes,{type:"array"});

    const novosCPTM = [];
    const novosTrivia = [];

    workbook.SheetNames.forEach(nomeAba=>{

        const dados = XLSX.utils.sheet_to_json(workbook.Sheets[nomeAba],{header:1,defval:""});
        if(!dados.length) return;

        let cabecalho = -1;
        for(let i=0;i<Math.min(dados.length,20);i++){
            const linha = dados[i].map(v=>String(v||"").trim().toUpperCase());
            if(linha.some(v=>v.includes("NOME")) && linha.some(v=>v.includes("GUERRA"))){
                cabecalho=i;
                break;
            }
        }
        if(cabecalho<0) return;

        const cab = dados[cabecalho].map(v=>String(v||"").trim().toUpperCase());
        const idxNome = cab.findIndex(v=>v.includes("NOME") && !v.includes("GUERRA"));
        const idxGuerra = cab.findIndex(v=>v.includes("GUERRA"));
        const idxTipo = cab.findIndex(v=>["TIPO","EMPRESA","ORIGEM","SISTEMA"].includes(v));
        if(idxNome<0 || idxGuerra<0) return;

        const destinoAba = String(nomeAba).toUpperCase();
        for(let i=cabecalho+1;i<dados.length;i++){
            const linha=dados[i];
            const nome=String(linha[idxNome]||"").trim();
            const guerra=String(linha[idxGuerra]||"").trim();
            if(!nome || !guerra) continue;
            const tipo = idxTipo>=0 ? String(linha[idxTipo]||"").toUpperCase() : destinoAba;
            const registro={nome,guerra};
            if(tipo.includes("CPTM")) novosCPTM.push(registro);
            else if(tipo.includes("TRIVIA")) novosTrivia.push(registro);
            else {
                // Se não houver identificação, mantém a primeira aba como CPTM e as demais como TRIVIA.
                if(workbook.SheetNames.indexOf(nomeAba)===0) novosCPTM.push(registro);
                else novosTrivia.push(registro);
            }
        }
    });

    if(novosCPTM.length) bancoCPTM = novosCPTM;
    if(novosTrivia.length) bancoTrivia = novosTrivia;

    localStorage.setItem("bancoCPTM",JSON.stringify(bancoCPTM));
    localStorage.setItem("bancoTrivia",JSON.stringify(bancoTrivia));

    if(document.getElementById("statusBanco")){
        document.getElementById("statusBanco").textContent =
            `${bancoCPTM.length} CPTM / ${bancoTrivia.length} TRIVIA`;
        document.getElementById("statusBanco").className = "fw-bold text-success";
    }
}

/*==================================================
    GERAR LISTA PDF
==================================================*/

async function gerarListaPDF(){

    if(!pdfInput.files.length){
        alert("Selecione o PDF.");
        return;
    }

    resultado.value = "Lendo PDF...\n";

    textoPDF = "";
    maquinistas = [];

    await lerPDF(pdfInput.files[0]);

    mostrarListaPDF();

    document.getElementById("statusPDF").textContent =
`${maquinistas.length} registros`;

document.getElementById("statusPDF").className =
"fw-bold text-success";

    setTimeout(() => {

        window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "smooth"
        });

    }, 100);

}
/*==================================================
    CARREGAR GESTÃO
==================================================*/

async function carregarGestao(){

    if(!excelInput.files.length){

        alert("Selecione a Gestão de Escala.");

        return;

    }

    operadores = [];

    operadoresPostos = [];

    operadoresMonitoria = [];

    operadoresApoio = [];

    operadoresIgnorados = [];

    await lerExcel(excelInput.files[0]);

    console.table(
        operadores.map(op=>({
            nome: op.nome,
            local: op.local,
            maquinista: op.maquinista,
            hora: op.horaMaquinista
        }))
    );

    document.getElementById("statusGestao").textContent =
        `${operadoresPostos.length} operadores`;

    document.getElementById("statusGestao").className =
        "fw-bold text-success";

    document.getElementById("statusTurno").textContent =
        turnoAtual;

}
/*==================================================
    CRUZAR DADOS
==================================================*/

function cruzarDados(){

    if(!operadores.length){

        alert("Carregue a Gestão de Escala.");

        return;

    }

    resultado.value = "";

    resultadoFinal = [];

    operadores.forEach(operador=>{

        resultadoFinal.push({

            cptm: buscarNomeGuerraCPTM(operador.maquinista),

            hora: operador.horaMaquinista || operador.entrada,

            trivia: buscarNomeGuerraTrivia(operador.nome),

            local: operador.local,

            situacao: operador.situacao,

            observacoes: operador.observacoes

        });

    });

    resultadoFinal.sort((a,b)=>{

        if(a.hora !== b.hora){
            return a.hora.localeCompare(b.hora);
        }

        return a.cptm.localeCompare(b.cptm);

    });

    resultadoFinal.forEach(item=>{

        resultado.value +=
`${item.cptm} ${item.hora} / ${item.trivia}\n`;

    });

}
/*==================================================
    LEITURA PDF
==================================================*/

async function lerPDF(file){

    const bytes = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: bytes
    }).promise;

    maquinistas = [];
    vagasCPTM = [];

    for(let pagina=1; pagina<=pdf.numPages; pagina++){

        const page = await pdf.getPage(pagina);

        const content = await page.getTextContent();
      //======================================
// IDENTIFICA O TURNO PELO HORÁRIO
//======================================

const horarios = content.items
    .map(item => item.str.trim())
    .filter(txt => /^\d{2}:\d{2}$/.test(txt));

const primeiraEntrada = horarios[0] || "";

if(primeiraEntrada){

    const hora = Number(primeiraEntrada.replace(":",""));

    if(hora >= 400 && hora < 1200){

        turnoCA = "MANHÃ";

    }
    else if(hora >= 1200 && hora < 1800){

        turnoCA = "TARDE";

    }
    else{

        turnoCA = "NOITE";

    }

}

console.log("Primeira entrada:", primeiraEntrada);
console.log("Turno identificado:", turnoCA);
        const linhas = {};

        content.items.forEach(item=>{

            const y = Math.round(item.transform[5]);

            if(!linhas[y]){

                linhas[y] = [];

            }

            linhas[y].push(item);

        });

const listaLinhas = Object.keys(linhas)
    .sort((a,b)=>b-a)
    .map(y=>{

        return linhas[y]
            .sort((a,b)=>a.transform[4]-b.transform[4])
            .map(i=>i.str)
            .join(" ")
            .replace(/\s+/g," ")
            .trim();

    });

for(let i=0;i<listaLinhas.length;i++){

    let linha = listaLinhas[i];

    if(!linha) continue;

    // Junta linhas quebradas
    while(

        i+1 < listaLinhas.length &&

        /-\s*$/.test(linha)

    ){

        linha = linha.replace(/-\s*$/,"");

        linha += " " + listaLinhas[++i];

    }

    processarLinhaPDF(linha);

}

    }

    console.table(maquinistas);

    console.table(vagasCPTM);
    console.table(ocorrenciasPDF);

    console.log(
        `Maquinistas: ${maquinistas.length}`
    );

    console.log(
        `Vagas: ${vagasCPTM.length}`
    );
console.log("Turno do CA:", turnoCA);

document.getElementById("statusTurno").textContent = turnoCA || "--";
}

function processarLinhaPDF(linha){

    linha = linha
        .replace(/\s+/g," ")
        .trim();

    if(!linha) return;

    const match = linha.match(
        /^(.+?)\s+([A-Z]{2}\d{3})\s+(.+?)\s+(\d{2}:\d{2})(.*)$/
    );

    if(!match) return;

    const posto = match[1].trim();

    const escala = match[2].trim();

    const nome = match[3].trim().toUpperCase();

    const entrada = match[4].replace(":","");

    const restante = match[5]
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .toUpperCase();

    //=========================================
    // LINHAS ADMINISTRATIVAS
    //=========================================

    if(

        nome.startsWith("TREIN.") ||

        nome.startsWith("TREINAMENTO")

    ){

        return;

    }

    //=========================================
    // VAGA CPTM
    //=========================================

    if(

        /^(\d{2}:\d{2}|\d{4})$/.test(nome)

    ){

        vagasCPTM.push({

            posto,

            escala,

            hora:entrada

        });

        return;

    }

    //=========================================
    // OCORRÊNCIAS
    //=========================================

    const palavras = [

        "AUSENCIA",

        "FISCAL",

        "CCM",

        "FOLGA",

        "APOIO"

    ];

    const encontrou = palavras.some(p=>

        restante.includes(p)

    );

    if(encontrou){

        ocorrenciasPDF.push({

            posto,

            escala,

            nome,

            entrada,

            observacao:restante

        });

        return;

    }

    //=========================================
    // MAQUINISTA
    //=========================================

    maquinistas.push({

        posto,

        escala,

        nome,

        entrada

    });

}
/*==================================================
    LEITURA EXCEL (UNIVERSAL)
==================================================*/

async function lerExcel(file){

    const bytes = await file.arrayBuffer();

    const workbook = XLSX.read(bytes,{type:"array"});

  //======================================
// LOCALIZA AS ABAS DE TURNO
//======================================

const abasTurno = workbook.SheetNames.filter(nome=>{

    const nomeAba = nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .toUpperCase()
        .trim();

    return ["MANHA","MANHÃ","TARDE","NOITE"].includes(nomeAba);

});

if(!abasTurno.length){

    alert("Nenhuma aba de turno foi encontrada na Gestão de Escala.");

    return;

}

let aba;

// Apenas uma aba
if(abasTurno.length===1){

    aba = abasTurno[0];

}
// Mais de uma aba
else{

    const opcoes = abasTurno.join("\n");

    const resposta = prompt(
`Selecione o turno da Gestão:

${opcoes}`
    );

    if(!resposta) return;

    const turnoSelecionado = resposta
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .toUpperCase()
        .trim();

    aba = abasTurno.find(nome=>

        nome
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g,"")
            .toUpperCase()
            .trim()===turnoSelecionado

    );

    if(!aba){

        alert("Turno inválido.");

        return;

    }

}

turnoAtual = aba;

const sheet = workbook.Sheets[aba];
    const dados = XLSX.utils.sheet_to_json(sheet,{
        header:1,
        defval:""
    });

    let linhaCabecalho = -1;

    for(let i=0;i<dados.length;i++){

        const linha = dados[i].map(v=>String(v||"").trim().toUpperCase());

        if(
            linha.includes("NOME COMPLETO") &&
            linha.includes("LOCAL")
        ){
            linhaCabecalho=i;
            break;
        }

    }

    if(linhaCabecalho==-1){

        alert("Cabeçalho da Gestão não encontrado.");

        return;

    }

    const cab=dados[linhaCabecalho]
        .map(v=>String(v||"").trim().toUpperCase());

    const localizarColuna=(...nomes)=>
        cab.findIndex(col=>nomes.includes(col));

    const idxNome=localizarColuna("NOME COMPLETO");
    const idxLocal=localizarColuna("LOCAL");
    const idxEntradaHora=localizarColuna("ENTRADA HORA","HORA ENTRADA");
    const idxEntrada=localizarColuna("ENTRADA");
    const idxMaquinista=localizarColuna("MAQUINISTA CPTM","MAQUINISTA");
    const idxObs=localizarColuna("OBSERVAÇÕES","OBSERVACOES");

    operadores=[];
    operadoresPostos=[];
    operadoresMonitoria=[];
    operadoresApoio=[];
    operadoresIgnorados=[];

    for(let i=linhaCabecalho+1;i<dados.length;i++){

        const linha=dados[i];

        if(!linha.length) continue;

        const nomeCompleto=String(linha[idxNome]||"").trim();

        if(!nomeCompleto) continue;

        const local=idxLocal>=0
            ? String(linha[idxLocal]||"").trim()
            : "";

        const entrada=idxEntradaHora>=0
            ? formatarHora(linha[idxEntradaHora])
            : "";

        const situacao=idxEntrada>=0
            ? String(linha[idxEntrada]||"").trim()
            : "";

        const observacoes=idxObs>=0
            ? String(linha[idxObs]||"").trim()
            : "";

        const texto=idxMaquinista>=0
            ? String(linha[idxMaquinista]||"").trim()
            : "";

        const localMaiusculo=local.toUpperCase();

        let grupo="";

        if(localMaiusculo==="SUZ") grupo="SUZ";
        else if(localMaiusculo==="BAS") grupo="BAS";
        else if(localMaiusculo==="EGO") grupo="EGO";

        const operador={

    nome: nomeCompleto,

    local,

    grupo,

    posto: local,

    hora: entrada,

    entrada,

    situacao,

    observacoes

};

        if(

            localMaiusculo.includes("CCM") ||

            localMaiusculo.includes("AUS") ||

            localMaiusculo.includes("RETORNO") ||

            localMaiusculo.includes("PSO") ||

            localMaiusculo.includes("FISCAL")

        ){

            operadoresIgnorados.push(operador);

        }
        else if(localMaiusculo.includes("APOIO")){

            operadoresApoio.push(operador);

            operadoresPostos.push(operador);

        }
        else{

            operadoresMonitoria.push(operador);

            operadoresPostos.push(operador);

        }

        if(!texto) continue;

        if(

            /^LOCOMOTIVA/i.test(texto) ||

            /^EQUIPE LOCOMOTIVA/i.test(texto) ||

            /^MQT/i.test(texto)

        ){

            continue;

        }

        const regexNovo=/^(.*?)(?:\s+(\d{2}:\d{2}|\d{4}))?$/;

        const regexAntigo=/([A-ZÀ-Ú'. ]+?)\s+(\d{4})/gi;

        if(texto.includes("/")){

            let item;

            while((item=regexAntigo.exec(texto))!==null){

                operadores.push({

                    nome:nomeCompleto,

                    nomeCompleto,

                    local,

                    grupo,

                    entrada,

                    situacao,

                    maquinista:item[1].trim(),

                    horaMaquinista:item[2],

                    observacoes

                });

            }

        }else{

            let maquinista=texto;

            let hora="";

            const partes=texto.match(regexNovo);

            if(partes){

                maquinista=partes[1].trim();

                if(partes[2]){

                    hora=partes[2].replace(":","");

                }

            }

            operadores.push({

                nome:nomeCompleto,

                nomeCompleto,

                local,

                grupo,

                entrada,

                situacao,

                maquinista,

                horaMaquinista:hora,

                observacoes

            });

        }

    }

 if(maquinistas.length){

    resultado.value =
`MONITORIA CPTM x TRIVIA

CONTROLE DE APRESENTAÇÃO

Turno..................... ${turnoCA}

Maquinistas CPTM.......... ${maquinistas.length}

Vagas CPTM................ ${vagasCPTM.length}

Ocorrências............... ${ocorrenciasPDF.length}

Controle de apresentação carregado com sucesso.`;

}else{

    resultado.value =
`GESTÃO DE ESCALA

Turno..................... ${turnoAtual}

Operadores................. ${operadoresPostos.length}

Gestão de Escala carregada com sucesso.`;

}

    console.table(operadoresPostos);
    console.table(operadores);

document.getElementById("statusGestao").textContent =
    `${operadoresPostos.length} operadores`;

document.getElementById("statusTurno").textContent =
    aba;

console.log("Turno CA:", turnoCA);
console.log("Aba carregada:", aba);
}
/*==================================================
    COPIAR
==================================================*/

function copiarResultado(){

    if(!resultado.value.trim()){

        alert("Nenhum resultado.");

        return;

    }

    navigator.clipboard.writeText(resultado.value);

    alert("Resultado copiado.");

}

/*==================================================
    LIMPAR
==================================================*/

function limparTudo(){

    pdfInput.value = "";

    excelInput.value = "";

    resultado.value = "";

    textoPDF = "";

    maquinistas = [];

    operadores = [];

    resultadoFinal = [];
    vagasCPTM = [];
    ocorrenciasPDF = [];
    dadosExcel = [];
    operadoresSemMonitoria = [];
    maquinistasSemOperador = [];

}

/*==================================================
    EXTRAIR MAQUINISTAS DO PDF
==================================================*/

function extrairMaquinistas(texto){

    maquinistas = [];
    vagasCPTM = [];
    ocorrenciasPDF = [];

    texto = texto
        .replace(/\r/g," ")
        .replace(/\n/g," ")
        .replace(/\s+/g," ");

    const regex = /([0-9]{2}-[A-Z0-9 ]+(?:-[A-Z0-9 ]+)*)\s+([A-Z]{2}\d{3})\s+(.+?)\s+(\d{2}:\d{2})(.*?)(?=(?:[0-9]{2}-[A-Z0-9 ]+(?:-[A-Z0-9 ]+)*)\s+[A-Z]{2}\d{3}|$)/gis;

    let item;

    while((item = regex.exec(texto)) !== null){

        const posto = item[1].trim();

        const escala = item[2].trim();

        const nome = item[3].trim().toUpperCase();

        const entrada = item[4].replace(":","");

        const observacao = item[5]
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g,"")
            .toUpperCase()
            .trim();

        //=========================
        // TREINAMENTO
        //=========================

        if(nome.startsWith("TREIN.")){

            continue;

        }

        //=========================
        // VAGA CPTM
        //=========================

        if(/^(\d{2}:\d{2}|\d{4})$/.test(nome)){

            vagasCPTM.push({

                posto,

                escala,

                hora:entrada

            });

            continue;

        }

        //=========================
        // OCORRÊNCIAS
        //=========================

        if(

            observacao.includes("AUSENCIA") ||

            observacao.includes("FISCAL") ||

            observacao.includes("CCM") ||

            observacao.includes("FOLGA") ||

            observacao.includes("APOIO")

        ){

            ocorrenciasPDF.push({

                posto,

                escala,

                nome,

                entrada,

                observacao

            });

            continue;

        }

        //=========================
        // MAQUINISTA
        //=========================

        maquinistas.push({

            posto,

            escala,

            nome,

            entrada

        });

    }

    console.table(maquinistas);
    console.table(vagasCPTM);
    console.table(ocorrenciasPDF);

    console.log("Maquinistas:", maquinistas.length);
    console.log("Vagas:", vagasCPTM.length);
    console.log("Ocorrências:", ocorrenciasPDF.length);

    // ================================================
    // CONTROLE DE APRESENTAÇÃO
    // ================================================
    // O Controle de Apresentação corresponde somente
    // aos maquinistas efetivamente apresentados no PDF.
    // Vagas e ocorrências não entram nesse total.
    const campoCA = document.getElementById("controleApresentacao");

    if (campoCA) {
        campoCA.value = maquinistas.length;
        calcularTotalGestao();
    }

    const relatorioAtual = JSON.parse(localStorage.getItem("relatorio") || "null");

    if (relatorioAtual) {
        relatorioAtual.checklist = relatorioAtual.checklist || {};
        relatorioAtual.checklist.controleApresentacao = maquinistas.length;
        relatorioAtual.checklist.totalGestao =
            maquinistas.length
            - (parseInt(document.getElementById("ausencias")?.value, 10) || 0)
            - (parseInt(document.getElementById("viras")?.value, 10) || 0)
            - (parseInt(document.getElementById("postoEscala")?.value, 10) || 0)
            - (parseInt(document.getElementById("outros")?.value, 10) || 0);
        localStorage.setItem("relatorio", JSON.stringify(relatorioAtual));
    }

}
/*==================================================
    MOSTRAR LISTA DO PDF
==================================================*/
function mostrarListaPDF(){

    resultado.value =
`MONITORIA CPTM x TRIVIA

CONTROLE DE APRESENTAÇÃO

Turno..................... ${turnoCA}

Maquinistas CPTM.......... ${maquinistas.length}

Vagas CPTM................ ${vagasCPTM.length}

Ocorrências............... ${ocorrenciasPDF.length}

========================================
MAQUINISTAS CPTM
========================================

`;

    //========================================
    // MAQUINISTAS
    //========================================

    maquinistas.forEach(m=>{

        resultado.value +=
`${m.posto}  ${m.escala}  ${m.nome}  ${m.entrada}
`;

    });

    //========================================
    // VAGAS
    //========================================

    resultado.value +=
`
========================================
VAGAS CPTM
========================================

`;

    vagasCPTM.forEach(v=>{

        resultado.value +=
`${v.posto}  ${v.escala}  ${v.hora}
`;

    });

    //========================================
    // OCORRÊNCIAS
    //========================================

    resultado.value +=
`
========================================
OCORRÊNCIAS PDF
========================================

`;

    if(ocorrenciasPDF.length){

        ocorrenciasPDF.forEach(o=>{

            resultado.value +=
`${o.posto}  ${o.escala}  ${o.nome}  ${o.entrada}  ${o.observacao}
`;

        });

    }else{

        resultado.value +=
"Nenhuma ocorrência encontrada.\n";

    }

}/*==================================================
    NORMALIZAR NOME
==================================================*/

function normalizarNome(nome){

    return String(nome)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase();

}

/*==================================================
    BUSCAR NOME DE GUERRA CPTM
==================================================*/
function buscarNomeGuerraCPTM(nome){

    const procurado = normalizarNome(nome);

    for(const operador of bancoCPTM){

        if(normalizarNome(operador.nome) === procurado){

            return operador.guerra;

        }

    }

    // Se não encontrou, retorna o nome original do PDF
    return nome;

}
/*==================================================
    BUSCAR NOME DE GUERRA TRIVIA
==================================================*/

function buscarNomeGuerraTrivia(nome){

    const procurado = normalizarNome(nome);

    for(const operador of bancoTrivia){

        if(normalizarNome(operador.nome) === procurado){

            return operador.guerra;

        }

    }

    // Se não encontrar, retorna o nome da Gestão
    return nome;

}

/*==================================================
    GERAR POSTOS
==================================================*/

function gerarPostos(){

    if(!operadoresPostos.length){
        alert("Carregue a Gestão de Escala.");
        return;
    }

    const grupos = {};

    operadoresPostos.forEach(op=>{

        if(!grupos[op.local]){
            grupos[op.local] = [];
        }

        grupos[op.local].push(op);

    });

    resultado.value = "";

    Object.keys(grupos)
        .sort()
        .forEach(local=>{

            resultado.value += local + "\n";

            grupos[local]
                .sort((a,b)=>a.hora.localeCompare(b.hora))
                .forEach(op=>{

                    resultado.value +=
`${buscarNomeGuerraTrivia(op.nome)} ${op.hora}\n`;

                });

            resultado.value += "\n";

        });

}


function formatarHora(valor){

    if(valor == null || valor === "")
        return "";

    // Hora vinda do Excel (0.25, 0.5...)
    if(typeof valor === "number"){

        const total = Math.round(valor * 86400);

        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);

        return String(h).padStart(2,"0") +
               String(m).padStart(2,"0");
    }

    // Date do JavaScript
    if(valor instanceof Date){

        return String(valor.getHours()).padStart(2,"0") +
               String(valor.getMinutes()).padStart(2,"0");
    }

    // Objeto Time lido pelo SheetJS
    if(typeof valor === "object"){

        if("h" in valor && "m" in valor){

            return String(valor.h).padStart(2,"0") +
                   String(valor.m).padStart(2,"0");
        }

    }

    const texto = String(valor).trim();

    const hhmm = texto.match(/^(\d{1,2}):(\d{2})/);

    if(hhmm){

        return hhmm[1].padStart(2,"0") + hhmm[2];
    }

    return texto.replace(":","");
}

/*==================================================
    GERAR RENDIÇÕES
==================================================*/


function gerarRendicoes(){

    if(!operadoresPostos.length){

        alert("Carregue a Gestão de Escala.");

        return;

    }

    // Agrupa operadores por LOCAL
    const postos = {};

    operadoresPostos.forEach(op=>{

        const local = String(op.local)
            .trim()
            .toUpperCase();

        if(!local) return;

        if(!postos[local]){

            postos[local] = [];

        }

        postos[local].push(op);

    });

    resultado.value = "";

    // Processa cada posto
    Object.keys(postos)
        .sort()
        .forEach(local=>{

            const lista = postos[local]
                .sort((a,b)=>a.hora.localeCompare(b.hora));

            // Agrupa por horário
            const horarios = {};

            lista.forEach(op=>{

                if(!horarios[op.hora]){

                    horarios[op.hora] = [];

                }

                horarios[op.hora].push(op);

            });

            const listaHorarios = Object.keys(horarios).sort();

            let totalEquipes;

switch(local){

    case "SUZ":
        totalEquipes = 5;
        break;

    case "BAS":
        totalEquipes = 3;
        break;

    default:
        totalEquipes = Math.max(1, Math.ceil(lista.length / 10));

}

//=====================================
// DISTRIBUIÇÃO POR HORÁRIO
//=====================================

const equipes = Array.from(
    { length: totalEquipes },
    () => []
);

let equipeAtual = 0;

for(const hora of listaHorarios){

    const operadoresHora = [...horarios[hora]];

    while(operadoresHora.length){

        equipes[equipeAtual].push(
            operadoresHora.shift()
        );

        equipeAtual++;

        if(equipeAtual >= totalEquipes){

            equipeAtual = 0;

        }

    }

}
            // Escreve no Resultado

            equipes.forEach((equipe,index)=>{

                resultado.value +=
`${local}-${String(index+1).padStart(2,"0")}
`;

                equipe.forEach(op=>{

                    resultado.value +=
`${buscarNomeGuerraTrivia(op.nome)} ${op.hora}
`;

                });

                resultado.value += "\n";

            });

        });



}
function exportarRendicoesExcel(postos){

    const wb = XLSX.utils.book_new();

    Object.keys(postos)
        .sort()
        .forEach(local=>{

            const lista = postos[local]
                .sort((a,b)=>a.hora.localeCompare(b.hora));

            // Agrupa por horário
            const horarios = {};

            lista.forEach(op=>{

                if(!horarios[op.hora])
                    horarios[op.hora]=[];

                horarios[op.hora].push(op);

            });

            const listaHorarios = Object.keys(horarios).sort();

            const totalEquipes = Math.ceil(lista.length/10);

            const equipes=[];

            for(let i=0;i<totalEquipes;i++)
                equipes.push([]);

            let equipeAtual=0;

            while(true){

                let adicionou=false;

                for(const hora of listaHorarios){

                    if(horarios[hora].length){

                        equipes[equipeAtual].push(
                            horarios[hora].shift()
                        );

                        equipeAtual++;

                        if(equipeAtual>=equipes.length)
                            equipeAtual=0;

                        adicionou=true;

                    }

                }

                if(!adicionou)
                    break;

            }

            const dados=[];

            equipes.forEach((equipe,index)=>{

                dados.push([`${local}-${String(index+1).padStart(2,"0")}`]);

                equipe.forEach(op=>{

                    dados.push([
                        buscarNomeGuerraTrivia(op.nome),
                        op.hora
                    ]);

                });

                dados.push([]);

            });

            const ws = XLSX.utils.aoa_to_sheet(dados);

            ws["!cols"]=[
                {wch:35},
                {wch:10}
            ];

            XLSX.utils.book_append_sheet(
                wb,
                ws,
                local.substring(0,31)
            );

        });

//========================
// Nome do arquivo
//========================

let nomeArquivo = "Rendição";

switch(turnoAtual){

    case "MANHÃ":
    case "MANHA":
        nomeArquivo = "Rendição Manhã";
        break;

    case "TARDE":
        nomeArquivo = "Rendição Tarde";
        break;

    case "NOITE":
        nomeArquivo = "Rendição Noite";
        break;

    default:
        nomeArquivo = "Rendição";

}

XLSX.writeFile(
    wb,
    `${nomeArquivo}.xlsx`
);

}


/*==================================================
    GERAR MONITORIA
==================================================*/

function gerarMonitoria(){

    if(!maquinistas.length){

        alert("Carregue o PDF.");

        return;

    }

    if(operadoresPostos.length===0){

        alert("Carregue a Gestão de Escala.");

        return;

    }

    const listaOperadores = gerarListaOperadores();

    if(listaOperadores.length===0){

        alert("Nenhum operador disponível.");

        return;

    }

    operadoresSemMonitoria = [];

    maquinistasSemOperador = [];

    resultado.value = "";

    dadosExcel = [];

    let listaSimples = "";

    let relatorioPostos = "";

    let monitorados = 0;

    let postoAtual = "";

    maquinistas.sort((a,b)=>{

        if(a.posto!==b.posto){

            return a.posto.localeCompare(b.posto);

        }

        if(a.escala!==b.escala){

            return a.escala.localeCompare(b.escala);

        }

        return converterHora(a.entrada)-converterHora(b.entrada);

    });

    maquinistas.forEach(m=>{

        if(m.posto!==postoAtual){

            postoAtual = m.posto;

            relatorioPostos +=
`
==================================================
POSTO ${postoAtual}
==================================================

`;

        }

        const operador = localizarOperador(

            m,

            listaOperadores

        );
if(operador){

    monitorados++;

    dadosExcel.push({

        tipo:"MONITORIA",

        posto:m.posto,

        escala:m.escala,

        maquinista:m.nome,

        hora:m.entrada,

        operador:operador.nomeCompleto,

        nomeCompletoOperador:operador.nomeCompleto,

        entradaOperador:operador.hora,

        local:operador.local,

        status:"MONITORADO",

        observacao:"",

        monitoria:`${m.nome} ${m.entrada} / ${operador.operador}`

    });

    listaSimples +=
`${m.nome} ${m.entrada} / ${operador.operador}
`;

            relatorioPostos +=
`Escala.....: ${m.escala}
Maquinista.: ${m.nome} ${m.entrada}
Operador...: ${operador.operador}
Grupo......: ${operador.grupo}
Local......: ${operador.local}
Monitoria..: ${m.nome} ${m.entrada} / ${operador.operador}

--------------------------------------------------

`;

        }else{

            maquinistasSemOperador.push({

                posto:m.posto,

                escala:m.escala,

                nome:m.nome,

                hora:m.entrada

            });

            dadosExcel.push({

                posto:m.posto,

                escala:m.escala,

                maquinista:m.nome,

                hora:m.entrada,

                operador:"",

                local:"",

                status:"SEM OPERADOR",

                monitoria:"",
                observacao: ""

            });

            relatorioPostos +=
`Escala.....: ${m.escala}
Maquinista.: ${m.nome} ${m.entrada}
Operador...: SEM OPERADOR TRIVIA

--------------------------------------------------

`;

        }

    });

    operadoresSemMonitoria =
        listaOperadores.filter(op=>!op.utilizado);

    document.getElementById("totalTrivia").textContent =
        listaOperadores.length;

    document.getElementById("totalCPTM").textContent =
        maquinistas.length;

    document.getElementById("totalMonitorias").textContent =
        monitorados;

    document.getElementById("semMonitoria").textContent =
        operadoresSemMonitoria.length;

    document.getElementById("semOperador").textContent =
        maquinistasSemOperador.length;
            //==================================================
    // RESUMO
    //==================================================

    resultado.value =
`
==================================================
RESUMO
==================================================

Operadores TRIVIA................. ${listaOperadores.length}

Maquinistas CPTM.................. ${maquinistas.length}

Monitorias CPTM x TRIVIA.......... ${monitorados}

Operadores TRIVIA sem Monitoria... ${operadoresSemMonitoria.length}

Maquinistas CPTM sem Operador..... ${maquinistasSemOperador.length}
`;

    //==================================================
    // OPERADORES SEM MONITORIA
    //==================================================

    if(operadoresSemMonitoria.length){

        resultado.value +=
`
==================================================
OPERADORES TRIVIA SEM MONITORIA CPTM
==================================================

`;

        operadoresSemMonitoria
            .sort((a,b)=>converterHora(a.hora)-converterHora(b.hora))
            .forEach(op=>{

                resultado.value +=
`${op.operador} ${op.hora} ${op.local}
`;

            });

    }

    //==================================================
    // MAQUINISTAS SEM OPERADOR
    //==================================================

    if(maquinistasSemOperador.length){

        resultado.value +=
`

==================================================
MAQUINISTAS CPTM SEM OPERADOR
==================================================

`;

        maquinistasSemOperador.forEach(m=>{

            resultado.value +=
`${m.posto} ${m.escala} ${m.nome} ${m.hora}
`;

        });

    }
//==============================================
// OCORRÊNCIAS DO PDF
//==============================================

if(ocorrenciasPDF.length){

    resultado.value +=
`
==================================================
OCORRÊNCIAS DO PDF
==================================================

`;

    ocorrenciasPDF.forEach(o=>{

        resultado.value +=
`${o.posto}
Escala......: ${o.escala}
Nome........: ${o.nome}
Entrada.....: ${o.entrada}
Ocorrência..: ${o.observacao}

--------------------------------------------------

`;

        dadosExcel.push({

            posto: o.posto,

            escala: o.escala,

            maquinista: o.nome,

            hora: o.entrada,

            operador: "",

            local: "",

            status: "OCORRÊNCIA PDF",

            monitoria: "",

            observacao: o.observacao

        });

    });

}
    //==================================================
    // VAGAS CPTM
    //==================================================

    if(vagasCPTM.length){

        resultado.value +=
`
==================================================
VAGAS CPTM
==================================================

`;

        vagasCPTM
            .sort((a,b)=>converterHora(a.hora)-converterHora(b.hora))
            .forEach(v=>{

                resultado.value +=
`${v.posto} ${v.escala} ${v.hora}
`;

                dadosExcel.push({

                    posto:v.posto,

                    escala:v.escala,

                    maquinista:"",

                    hora:v.hora,

                    operador:"",

                    local:"",

                    status:"VAGA CPTM",

                    monitoria:"",
                    observacao: ""

                });

            });

    }

    //==================================================
    // LISTA SIMPLES
    //==================================================

    resultado.value +=
`
==================================================
LISTA SIMPLES PARA ESCALA
MONITORIA CPTM x TRIVIA
==================================================

`;

    resultado.value += listaSimples;

        //==================================================
    // RELATÓRIO DETALHADO POR POSTO
    //==================================================

    resultado.value +=
`
==================================================
RELATÓRIO DETALHADO POR POSTO
==================================================

`;

    resultado.value += relatorioPostos;

    console.table(listaOperadores);

}


/*==================================================
    GERAR LISTA OPERADORES
==================================================*/

function gerarListaOperadores(){

    const lista = [];

    const origem = [

        ...operadoresMonitoria,

        ...operadoresApoio

    ];

    origem.forEach(op=>{

        if(!op.hora) return;

        const local = op.local.toUpperCase();

        // Ignorar operadores que nunca entram na monitoria
        if(

            local.includes("CCM") ||

            local.includes("AUS") ||

            local.includes("RETORNO") ||

            local.includes("PSO") ||

            local.includes("FISCAL")

        ){

            return;

        }

lista.push({

    operador: buscarNomeGuerraTrivia(op.nome),

    nomeCompleto: op.nome,

    local: op.local,

    posto: op.posto,

    grupo: op.grupo,

    hora: String(op.hora)
        .replace(":","")
        .padStart(4,"0"),

    utilizado: false

});

    });

    lista.sort((a,b)=>a.hora.localeCompare(b.hora));
console.table(

    lista.map(op=>({

        operador:op.operador,

        grupo:op.grupo,

        local:op.local,

        posto:op.posto

    }))

);
    return lista;

}

const CORRELACAO_POSTOS = {

    "BRÁS":[

        "06-BAS-02",
        "07-BAS-04",
        "09-BAS-12",
        "10-BAS-06 APOIO",

        // EGO passa a ser atendido por BRÁS
        "20-LINHA 13 EGO-03",
        "16-LINHA 12 EGO-02",
        "17-LINHA 12 EGO-04"

    ],

    "SUZANO":[

        "SUZ-01",
        "SUZ-02",
        "SUZ-03",
        "SUZ-04",
        "SUZ-05",
        "SUZ-06 APOIO",
        "SUZ-11"

    ]

};
function localizarOperador(maquinista, lista){

    const posto = maquinista.posto.toUpperCase().trim();

    //====================================
    // POSTOS SEM MONITORIA
    //====================================

    if(

        posto.includes("10-BAS-06") ||

        posto.includes("SUZ-06")

    ){

        return null;

    }

    //====================================
    // MAQUINISTAS DA 00:10
    //====================================

    if(converterHora(maquinista.entrada) === converterHora("0010")){

        return null;

    }

    const grupo = obterGrupoCPTM(posto);

    if(!grupo){

        return null;

    }

    const horaBase = converterHora(maquinista.entrada);

    const candidatos = lista.filter(op=>{

        if(op.utilizado) return false;

        if(op.grupo !== grupo) return false;

        //====================================
        // EGO SOMENTE PARA 20-LINHA 13
        //====================================

        if(

            op.grupo === "EGO" &&

            !posto.includes("20-LINHA 13")

        ){

            return false;

        }

        const horaOperador = converterHora(op.hora);

        //====================================
        // OPERADOR NÃO PODE ENTRAR
        // DEPOIS DO MAQUINISTA
        //====================================

        return horaOperador <= horaBase;

    });

    if(!candidatos.length){

        return null;

    }

    candidatos.sort((a,b)=>{

        const horaA = converterHora(a.hora);

        const horaB = converterHora(b.hora);

        //====================================
        // QUANTO MAIS PRÓXIMO DO HORÁRIO
        // DO MAQUINISTA, MELHOR
        //====================================

        const diffA = horaBase - horaA;

        const diffB = horaBase - horaB;

        if(diffA !== diffB){

            return diffA - diffB;

        }

        //====================================
        // DESEMPATE
        //====================================

        return horaA - horaB;

    });

    const operador = candidatos[0];

    operador.utilizado = true;

    return operador;

}

function converterHora(hora){

    hora = String(hora)
        .replace(":","")
        .trim();

    if(hora.length===3){

        hora="0"+hora;

    }

    const h = parseInt(hora.substring(0,2));

    const m = parseInt(hora.substring(2,4));

    return h*60+m;

}
function obterGrupoCPTM(posto){

    posto = posto
        .toUpperCase()
        .replace(/\s+/g," ")
        .replace(/￾/g,"-")
        .trim();

    console.log("POSTO PDF:", posto);

    //==========================
    // SUZ
    //==========================

    if(posto.includes("SUZ")){

        return "SUZ";

    }

    //==========================
    // BAS
    //==========================

    if(posto.includes("BAS")){

        return "BAS";

    }

    //==========================
    // EGO
    //==========================

    if(

        posto.includes("EGO-02") ||

        posto.includes("EGO-03") ||

        posto.includes("EGO-04") ||

        posto.includes("ENGENHEIRO GOULART") ||

        posto.includes("LINHA 12") ||

        posto.includes("LINHA 13")

    ){

        return "EGO";

    }

    return null;

}

function exportarExcel(){

    if(!dadosExcel.length){

        alert("Gere a monitoria primeiro.");

        return;

    }

    const monitorados =
        dadosExcel.filter(x=>x.status==="MONITORADO");

    const semOperador =
        dadosExcel.filter(x=>x.status==="SEM OPERADOR");

    const vagas =
        dadosExcel.filter(x=>x.status==="VAGA CPTM");

    const linhas = [];

    linhas.push([

        "MONITORIA / PENDÊNCIAS CPTM","","","","","","","","","",

        "",

        "OPERADORES SEM MAQUINISTA","","",""

    ]);

    linhas.push([

        "Tipo",
        "Posto",
        "Escala",
        "Maquinista",
        "Hora",
        "Operador",
        "Entrada",
        "Local",
        "Status",
        "Observação",

        "",

        "Operador",
        "Entrada",
        "Local",
        "Status"

    ]);

    const blocoEsquerdo = [];

    //==================================================
    // MONITORADOS
    //==================================================

    monitorados.forEach(item=>{

        blocoEsquerdo.push({

            tipo:"MONITORIA",

            posto:item.posto,

            escala:item.escala,

            maquinista:item.maquinista,

            hora:item.hora,

            operador:item.nomeCompletoOperador || item.operador,

            entradaOperador:item.entradaOperador || "",

            local:item.local,

            status:item.status,

            observacao:""

        });

    });

    //==================================================
    // OCORRÊNCIAS PDF
    //==================================================

    ocorrenciasPDF.forEach(item=>{

        blocoEsquerdo.push({

            tipo:"OCORRÊNCIA PDF",

            posto:item.posto,

            escala:item.escala,

            maquinista:item.nome,

            hora:item.entrada,

            operador:"",

            entradaOperador:"",

            local:"",

            status:"OCORRÊNCIA",

            observacao:item.observacao

        });

    });

    //==================================================
    // SEM OPERADOR
    //==================================================

    semOperador.forEach(item=>{

        blocoEsquerdo.push({

            tipo:"SEM OPERADOR",

            posto:item.posto,

            escala:item.escala,

            maquinista:item.maquinista,

            hora:item.hora,

            operador:"",

            entradaOperador:"",

            local:"",

            status:item.status,

            observacao:""

        });

    });

    

    //==================================================
    // VAGAS CPTM
    //==================================================

    vagas.forEach(item=>{

        blocoEsquerdo.push({

            tipo:"VAGA CPTM",

            posto:item.posto,

            escala:item.escala,

            maquinista:"",

            hora:item.hora,

            operador:"",

            entradaOperador:"",

            local:"",

            status:item.status,

            observacao:""

        });

    });

    const total = Math.max(

        blocoEsquerdo.length,

        operadoresSemMonitoria.length

    );

    for(let i=0;i<total;i++){

        const e = blocoEsquerdo[i] || {};

        const o = operadoresSemMonitoria[i] || {};

        linhas.push([

            e.tipo || "",
            e.posto || "",
            e.escala || "",
            e.maquinista || "",
            e.hora || "",
            e.operador || "",
            e.entradaOperador || "",
            e.local || "",
            e.status || "",
            e.observacao || "",

            "",

            o.operador || "",
            o.hora || "",
            o.local || "",
            o.operador ? "SEM MAQUINISTA" : ""

        ]);

    }

    const ws = XLSX.utils.aoa_to_sheet(linhas);

    ws["!cols"]=[

        {wch:18}, // Tipo
        {wch:18}, // Posto
        {wch:10}, // Escala
        {wch:35}, // Maquinista
        {wch:8},  // Hora
        {wch:35}, // Operador
        {wch:10}, // Entrada
        {wch:12}, // Local
        {wch:18}, // Status
        {wch:40}, // Observação

        {wch:3},

        {wch:25}, // Operador
        {wch:10}, // Entrada
        {wch:12}, // Local
        {wch:18}  // Status

    ];

    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(

        wb,

        ws,

        "Monitoria"

    );
//==================================================
// ABA LISTA SIMPLES
//==================================================

const listaSimples = [];

listaSimples.push([

    "MAQUINISTA",

    "OPERADOR",

    "MONITORIA CPTM x TRIVIA",

    "",

    "MAQUINISTA CPTM SEM MONITORIA"

]);

listaSimples.push([

    "Nome Completo + Hora",

    "Nome Completo",

    "Lista Simples",

    "",

    "Nome Completo + Hora"

]);

const monitoradosLista = [...monitorados].sort((a,b)=>{

    if((a.entradaOperador || "") !== (b.entradaOperador || "")){
        return (a.entradaOperador || "").localeCompare(b.entradaOperador || "");
    }

    return (a.nomeCompletoOperador || "")
        .localeCompare(b.nomeCompletoOperador || "");

});

const totalLista = Math.max(
    monitoradosLista.length,
    maquinistasSemOperador.length
);

for(let i=0;i<totalLista;i++){

    const item = monitoradosLista[i] || {};

    const sem = maquinistasSemOperador[i] || {};

    let nomeGuerraMaquinista = "";

    let nomeGuerraOperador = "";

    if(item.maquinista){

        nomeGuerraMaquinista =
            buscarNomeGuerraCPTM(item.maquinista);

        nomeGuerraOperador =
            buscarNomeGuerraTrivia(
                item.nomeCompletoOperador || item.operador
            );

    }

listaSimples.push([

    item.maquinista
        ? `${item.maquinista} ${item.hora}`
        : "",

    item.nomeCompletoOperador || item.operador || "",

    item.maquinista
        ? `${nomeGuerraMaquinista} ${item.hora} / ${nomeGuerraOperador}`
        : "",

    "",

    sem.nome
        ? `${sem.nome} ${sem.hora}`
        : ""

]);
}

const wsLista = XLSX.utils.aoa_to_sheet(listaSimples);

wsLista["!cols"] = [

    {wch:40},

    {wch:35},

    {wch:45},

    {wch:3},

    {wch:40}

];

XLSX.utils.book_append_sheet(

    wb,

    wsLista,

    "LISTA SIMPLES"

);

    XLSX.writeFile(

        wb,

        `Monitoria_${turnoAtual}.xlsx`

    );

}

