// Banco de dados fornecidos pela API no MockAPI
const API_VEIC_URL = "https://6b103166c997849d0c518acb.mockapi.io/frota-logistica/veiculo";
const API_ENTR_URL = "https://6b103166c997849d0c518acb.mockapi.io/frota-logistica/entregas";
let veiculos = []

let entregas = [];

const STATUS_OPCOES = {
    disponivel: "Disponível",
    em_transito: "Em Trânsito",
    manutencao: "Manutenção"
};

// DOM

const formVeiculo = document.getElementById('form-veiculo');
const formEntrega = document.getElementById('form-entrega');
const listaVeiculos = document.getElementById('lista-veiculos');
const listaEntregas = document.getElementById('lista-entregas');
const selectVeiculoEntrega = document.getElementById("veiculoId");
const inputBusca = document.getElementById("busca-veiculo");


formVeiculo.addEventListener("submit", cadastrarVeiculo);
formEntrega.addEventListener("submit", cadastrarEntrega);
inputBusca.addEventListener("input", renderizarVeiculos);

function tratarErro(mensagem, error) {
    console.error(mensagem, error);
    alert(mensagem);
}

// converter o id de mockapi (string) para number
// marca status quando o card é iniciado automáticamente
function normalizarVeiculo(veiculo) {
    const statusValido = Object.keys(STATUS_OPCOES).includes(veiculo.status);
    return {...veiculo, id: Number(veiculo.id), status: statusValido ? veiculo.status : "disponivel"};
}

function normalizarEntrega(entrega) {
    return {...entrega, id: Number(entrega.id), veiculoId: Number(entrega.veiculoId)};
}

function rotuloStatus(status) {
    return STATUS_OPCOES[status] ?? status;
}

// Funções envolvendo veículos

async function carregarVeiculos() {
    try {
        const response = await fetch(API_VEIC_URL);
        if (!response.ok) throw new Error(`HTTP ${response.statusText}`);
        const data = await response.json();
        veiculos = data.map(normalizarVeiculo);
        atualizarTela();
    } catch (error) {
        tratarErro("Erro ao carregar veículos", error);
    }
}

async function cadastrarVeiculo(event) {
    event.preventDefault();

    const novoVeiculo = {
        placa: document.getElementById("placa").value.trim().toUpperCase(),
        modelo: document.getElementById("modelo").value.trim(),
        motorista: document.getElementById("motorista").value.trim(),
        status: document.getElementById("status").value
    };

    try {
        const response = await fetch(API_VEIC_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(novoVeiculo)
        });
        if (!response.ok) throw new Error(`HTTP ${response.statusText}`);

        const criado = normalizarVeiculo(await response.json());
        veiculos.push(criado);
        formVeiculo.reset();
        atualizarTela();
    } catch (error) {
        tratarErro("Erro ao cadastrar veículo", error);
    }
    
}

async function alterarStatusVeiculo(id) {
    const ordemStatus = Object.keys(STATUS_OPCOES);
    const veiculo = veiculos.find(v => v.id === id);

    if (!veiculo) return;

    const proximoIndice = (ordemStatus.indexOf(veiculo.status) + 1) % ordemStatus.length;
    const novoStatus = ordemStatus[proximoIndice];

    try {
        const response = await fetch(`${API_VEIC_URL}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({...veiculo, status: novoStatus})
        });
        if (!response.ok) throw new Error(`HTTP ${response.statusText}`);

        const atualizado = normalizarVeiculo(await response.json());
        veiculos = veiculos.map(v => v.id === id ? atualizado : v);
        atualizarTela();
    } catch (error) {
        tratarErro("Erro ao alterar status do veículo", error);
    }
}

async function excluirVeiculo(id) {
    try {
        const response = await fetch(`${API_VEIC_URL}/${id}`, { method: "DELETE" });
        if (!response.ok) throw new Error(`HTTP ${response.statusText}`);
        
        veiculos = veiculos.filter(v => v.id !== id);
        atualizarTela();
    } catch (error) {
        tratarErro("Erro ao excluir veículo", error);
    }
}

function renderizarVeiculos() {
    listaVeiculos.innerHTML = '';
    const termo = inputBusca.value.toLowerCase();

    const filtrados = veiculos.filter(v =>
        (v.placa || "").toLowerCase().includes(termo) ||
        (v.modelo || "").toLowerCase().includes(termo) ||
        (v.motorista || "").toLowerCase().includes(termo)
    );

    filtrados.forEach(veiculo => {
        const card = document.createElement('article');
        card.classList.add('card');


    // Se o status for "Manutenção", o card ganha a classe .erro
    if (veiculo.status === 'manutencao') {
        card.classList.add('erro');
    } else if (veiculo.status === 'em_transito') {
        card.classList.add('em-transito');
    }

    card.innerHTML = `
        <div>
            <span class="badge-status">${rotuloStatus(veiculo.status)}</span>
            <h3>${veiculo.placa} — ${veiculo.modelo}</h3>
            <p><strong>Motorista:</strong> ${veiculo.motorista}</p>
        </div>
        <div class="card-acoes">
            <button class="btn-mini btn-status" onclick="alterarStatusVeiculo(${veiculo.id})">Mudar Status</button>
            <button class="btn-mini btn-excluir" onclick="excluirVeiculo(${veiculo.id})">Excluir</button>
        </div>
        `;

    listaVeiculos.appendChild(card);
    });
}

// funções envolvendo entregas
function atualizarSelectVeiculos() {
    selectVeiculoEntrega.innerHTML = '<option value="">Selecione um veículo...</option>';

    veiculos.forEach(veiculo => {
        const option = document.createElement('option');
        option.value = veiculo.id;
        option.textContent = `${veiculo.placa} - ${veiculo.modelo} (${rotuloStatus(veiculo.status)})`;
        selectVeiculoEntrega.appendChild(option);
    });
}

function cadastrarEntrega(event) {
    event.preventDefault();

    const novaEntrega = {
        id: Date.now(),
        veiculoId: Number(document.getElementById('veiculoId').value),
        destino: document.getElementById('destino').value.trim(),
        valor_carga: Number(document.getElementById('valor_carga').value),
        prazo: document.getElementById('prazo').value
    };

    entregas.push(novaEntrega);
    formEntrega.reset();
    atualizarTela();
}

function excluirEntrega(id) {
    entregas = entregas.filter(e => e.id !== id);
    atualizarTela();
}

function formatarData(dataISO) {
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}/${ano}`;
}

function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function renderizarEntregas() {
    listaEntregas.innerHTML = '';

    entregas.forEach(entrega => {
        const veiculo = veiculos.find(v => v.id === entrega.veiculoId);
        const infoVeiculo = veiculo ? `${veiculo.placa} (${veiculo.motorista})` : 'Veículo não encontrado';

        const card = document.createElement('article');
        card.classList.add('card', 'card-entrega');


    // Rodapé usando Flexbox (.card-rodape) para alinhar destino e prazo
        card.innerHTML = `
        <div>
            <h3>Entrega #${entrega.id}</h3>
            <p><strong>Veículo (veiculoId):</strong> ${infoVeiculo}</p>
            <p><strong>Valor da Carga:</strong> ${formatarMoeda(entrega.valor_carga)}</p>
            <button class="btn-mini btn-excluir" style="margin-top: 8px;" onclick="excluirEntrega(${entrega.id})">Remover Entrega</button>
        </div>
        <div class="card-rodape">
            <span>Destino: ${entrega.destino}</span>
            <span>Prazo: ${formatarData(entrega.prazo)}</span>
        </div>
        `;

        listaEntregas.appendChild(card);
    });
}

// KPIs
function atualizarKPIs() {
    document.getElementById("kpi-total-veiculos").textContent = veiculos.length;
    document.getElementById("kpi-manutencao").textContent = veiculos.filter(v => v.status === "manutencao").length;
    document.getElementById("kpi-total-entregas").textContent = entregas.length;
}

function atualizarTela() {
    renderizarVeiculos();
    renderizarEntregas();
    atualizarSelectVeiculos();
    atualizarKPIs();
}

carregarVeiculos();

// Monitoramento em Tempo Real (opcional opr conta do uso da versão gratuita do MockAPI)
// setInterval(carregarVeiculos, 30000); // Atualiza a cada 30 segundos