const entregas = [
  { id: 301, transportadora: 'RotaMax', regiao: 'Sudeste', prazo: 3, diasReais: 7 },
  { id: 302, transportadora: 'ViaCargo', regiao: 'Sul', prazo: 5, diasReais: 5 },
  { id: 303, transportadora: 'FlashLog', regiao: 'Nordeste', prazo: 4, diasReais: 9 },
  { id: 304, transportadora: 'RotaMax', regiao: 'Norte', prazo: 6, diasReais: 4 },
  { id: 305, transportadora: 'ViaCargo', regiao: 'Centro-Oeste', prazo: 2, diasReais: 6 },
  { id: 306, transportadora: 'FlashLog', regiao: 'Sul', prazo: 5, diasReais: 12 },
  { id: 307, transportadora: 'RotaMax', regiao: 'Sul', prazo: 6, diasReais: 9 },
  { id: 308, transportadora: 'ViaCargo', regiao: 'Sudeste', prazo: 3, diasReais: 4 },
  { id: 309, transportadora: 'FlashLog', regiao: 'Norte', prazo: 5, diasReais: 5 },
  { id: 310, transportadora: 'ViaCargo', regiao: 'Nordeste', prazo: 4, diasReais: 8 }
].map(entrega => ({
  ...entrega,
  atraso: Math.max(entrega.diasReais - entrega.prazo, 0),
  status: entrega.diasReais > entrega.prazo ? 'atrasada' : 'no prazo'
}));

const transportadoraFilter = document.getElementById('transportadoraFilter');
const regiaoFilter = document.getElementById('regiaoFilter');
const statusFilter = document.getElementById('statusFilter');
const searchInput = document.getElementById('searchInput');
const resetFilters = document.getElementById('resetFilters');
const tableHeaders = document.querySelectorAll('th[data-sort]');

let sortState = { campo: 'atraso', direcao: 'desc' };
let transportadoraChart;
let regiaoChart;

function preencherFiltros() {
  const transportadoras = [...new Set(entregas.map(item => item.transportadora))].sort();
  const regioes = [...new Set(entregas.map(item => item.regiao))].sort();

  transportadoras.forEach(nome => {
    const option = document.createElement('option');
    option.value = nome;
    option.textContent = nome;
    transportadoraFilter.appendChild(option);
  });

  regioes.forEach(nome => {
    const option = document.createElement('option');
    option.value = nome;
    option.textContent = nome;
    regiaoFilter.appendChild(option);
  });
}


function pesoPrioridade(atraso) {
  if (atraso >= 5) return 3;
  if (atraso >= 3) return 2;
  if (atraso > 0) return 1;
  return 0;
}

function ordenarDados(dados) {
  const { campo, direcao } = sortState;
  const fator = direcao === 'asc' ? 1 : -1;

  return [...dados].sort((a, b) => {
    let valorA = campo === 'prioridade' ? pesoPrioridade(a.atraso) : a[campo];
    let valorB = campo === 'prioridade' ? pesoPrioridade(b.atraso) : b[campo];

    if (typeof valorA === 'string') valorA = valorA.toLowerCase();
    if (typeof valorB === 'string') valorB = valorB.toLowerCase();

    if (valorA < valorB) return -1 * fator;
    if (valorA > valorB) return 1 * fator;
    return a.id - b.id;
  });
}

function atualizarIndicadoresOrdenacao() {
  tableHeaders.forEach(th => {
    const indicador = th.querySelector('.sort-indicator');
    if (!indicador) return;
    indicador.textContent = th.dataset.sort === sortState.campo
      ? (sortState.direcao === 'asc' ? '▲' : '▼')
      : '';
  });
}

function filtrarDados() {
  const transportadora = transportadoraFilter.value;
  const regiao = regiaoFilter.value;
  const status = statusFilter.value;
  const busca = searchInput.value.trim().toLowerCase();

  const dadosFiltrados = entregas.filter(entrega => {
    const combinaTransportadora = transportadora === 'todas' || entrega.transportadora === transportadora;
    const combinaRegiao = regiao === 'todas' || entrega.regiao === regiao;
    const combinaStatus = status === 'todos' || entrega.status === status;
    const combinaBusca = !busca ||
      String(entrega.id).includes(busca) ||
      entrega.transportadora.toLowerCase().includes(busca) ||
      entrega.regiao.toLowerCase().includes(busca);

    return combinaTransportadora && combinaRegiao && combinaStatus && combinaBusca;
  });

  return ordenarDados(dadosFiltrados);
}

function atualizarKpis(dados) {
  const atrasadas = dados.filter(item => item.status === 'atrasada');
  const totalAtraso = atrasadas.reduce((acc, item) => acc + item.atraso, 0);
  const maior = atrasadas.length ? atrasadas.reduce((max, item) => item.atraso > max.atraso ? item : max, atrasadas[0]) : null;
  const percentual = dados.length ? (atrasadas.length / dados.length) * 100 : 0;

  document.getElementById('totalEntregas').textContent = dados.length;
  document.getElementById('totalAtrasadas').textContent = atrasadas.length;
  document.getElementById('percentAtraso').textContent = `${percentual.toFixed(1).replace('.', ',')}% do total`;
  document.getElementById('mediaAtraso').textContent = atrasadas.length ? `${(totalAtraso / atrasadas.length).toFixed(1).replace('.', ',')} dias` : '0 dias';
  document.getElementById('maiorAtraso').textContent = maior ? `${maior.atraso} dias` : '0 dias';
  document.getElementById('entregaCritica').textContent = maior ? `Entrega ${maior.id} - ${maior.transportadora}` : 'Sem ocorrência';
}

function agruparAtrasos(dados, chave) {
  return dados.reduce((acc, item) => {
    if (!acc[item[chave]]) acc[item[chave]] = { atrasadas: 0, totalAtraso: 0 };
    if (item.status === 'atrasada') acc[item[chave]].atrasadas += 1;
    acc[item[chave]].totalAtraso += item.atraso;
    return acc;
  }, {});
}

function atualizarGraficos(dados) {
  const porTransportadora = agruparAtrasos(dados, 'transportadora');
  const porRegiao = agruparAtrasos(dados, 'regiao');
  const regiaoCanvas = document.getElementById('regiaoChart');
  const regiaoEmptyState = document.getElementById('regiaoEmptyState');

  const transportadoraLabels = Object.keys(porTransportadora);
  const transportadoraData = transportadoraLabels.map(label => porTransportadora[label].atrasadas);

  const regioesComAtraso = Object.entries(porRegiao).filter(([, valores]) => valores.totalAtraso > 0);
  const regiaoLabels = regioesComAtraso.map(([regiao, valores]) => `${regiao} (${valores.totalAtraso} dias)`);
  const regiaoData = regioesComAtraso.map(([, valores]) => valores.totalAtraso);
  const totalAtrasoRegioes = regiaoData.reduce((acc, valor) => acc + valor, 0);

  if (transportadoraChart) transportadoraChart.destroy();
  if (regiaoChart) regiaoChart.destroy();

  transportadoraChart = new Chart(document.getElementById('transportadoraChart'), {
    type: 'bar',
    data: {
      labels: transportadoraLabels,
      datasets: [{
        label: 'Entregas atrasadas',
        data: transportadoraData,
        backgroundColor: '#7b2cbf',
        borderRadius: 12
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });

  if (!totalAtrasoRegioes) {
    regiaoCanvas.classList.add('hidden');
    regiaoEmptyState.classList.remove('hidden');
    return;
  }

  regiaoCanvas.classList.remove('hidden');
  regiaoEmptyState.classList.add('hidden');

  regiaoChart = new Chart(regiaoCanvas, {
    type: 'doughnut',
    data: {
      labels: regiaoLabels,
      datasets: [{
        label: 'Dias de atraso acumulados',
        data: regiaoData,
        backgroundColor: ['#6a00a8', '#9d4edd', '#c77dff', '#e0aaff', '#f72585'],
        borderWidth: 3,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: context => {
              const valor = context.raw || 0;
              const percentual = totalAtrasoRegioes ? ((valor / totalAtrasoRegioes) * 100).toFixed(1).replace('.', ',') : '0,0';
              return `${valor} dias de atraso acumulado (${percentual}%)`;
            }
          }
        }
      }
    }
  });
}

function prioridade(atraso) {
  if (atraso >= 5) return { texto: 'Alta', classe: 'high' };
  if (atraso >= 3) return { texto: 'Média', classe: 'medium' };
  if (atraso > 0) return { texto: 'Baixa', classe: 'low' };
  return { texto: 'Normal', classe: 'low' };
}

function atualizarRanking(dados) {
  const rankingList = document.getElementById('rankingList');
  const atrasadas = dados
    .filter(item => item.status === 'atrasada')
    .sort((a, b) => b.atraso - a.atraso)
    .slice(0, 5);

  if (!atrasadas.length) {
    rankingList.innerHTML = '<div class="rank-item"><span class="rank-number">✓</span><div><strong>Nenhuma entrega atrasada</strong><small>Os filtros atuais não apresentam atrasos.</small></div></div>';
    return;
  }

  rankingList.innerHTML = atrasadas.map((item, index) => `
    <div class="rank-item ${index === 0 && item.atraso >= 5 ? 'top-critical' : ''}">
      <span class="rank-number">${index + 1}</span>
      <div>
        <strong>Entrega ${item.id} - ${item.transportadora}</strong>
        <small>${item.regiao} | prazo: ${item.prazo} dias | realizado: ${item.diasReais} dias</small>
      </div>
      <span class="delay-pill">+${item.atraso} dias</span>
    </div>
  `).join('');
}

function atualizarAlertas(dados) {
  const alertsBox = document.getElementById('alertsBox');
  const atrasadas = dados.filter(item => item.status === 'atrasada');

  if (!dados.length) {
    alertsBox.innerHTML = '<div class="alert-item"><strong>Nenhum dado encontrado</strong><br><small>Altere ou limpe os filtros para visualizar entregas.</small></div>';
    return;
  }

  const piorTransportadora = Object.entries(agruparAtrasos(dados, 'transportadora'))
    .sort((a, b) => b[1].atrasadas - a[1].atrasadas || b[1].totalAtraso - a[1].totalAtraso)[0];

  const piorRegiao = Object.entries(agruparAtrasos(dados, 'regiao'))
    .sort((a, b) => b[1].totalAtraso - a[1].totalAtraso)[0];

  const maior = atrasadas.length ? atrasadas.reduce((max, item) => item.atraso > max.atraso ? item : max, atrasadas[0]) : null;

  const mensagens = [];
  if (piorTransportadora) mensagens.push({
    texto: `<strong>${piorTransportadora[0]}</strong> possui o maior número de atrasos no filtro atual: ${piorTransportadora[1].atrasadas}.`,
    acao: 'Ação recomendada: avaliar SLA contratual, capacidade de rota e necessidade de redistribuição de entregas.'
  });
  if (piorRegiao) mensagens.push({
    texto: `<strong>${piorRegiao[0]}</strong> é a região com maior atraso acumulado: ${piorRegiao[1].totalAtraso} dias.`,
    acao: 'Ação recomendada: revisar gargalos regionais, prazos prometidos e disponibilidade de apoio operacional.'
  });
  if (maior) mensagens.push({
    texto: `A entrega mais crítica é a <strong>${maior.id}</strong>, com ${maior.atraso} dias de atraso.`,
    acao: 'Ação recomendada: priorizar contato com a transportadora e atualizar o cliente sobre a previsão real.'
  });
  if (!maior) mensagens.push({
    texto: 'Nenhuma entrega atrasada nos dados filtrados.',
    acao: 'Ação recomendada: manter monitoramento preventivo e acompanhar novos registros.'
  });

  alertsBox.innerHTML = mensagens.map(msg => `
    <div class="alert-item">
      ${msg.texto}
      <span class="alert-action">${msg.acao}</span>
      <small>Análise automática baseada nos filtros selecionados.</small>
    </div>
  `).join('');
}

function atualizarTabela(dados) {
  const tbody = document.getElementById('deliveryTable');

  if (!dados.length) {
    tbody.innerHTML = '<tr><td colspan="8">Nenhuma entrega encontrada com os filtros atuais.</td></tr>';
    return;
  }

  tbody.innerHTML = dados.map(item => {
    const prio = prioridade(item.atraso);
    const statusClass = item.status === 'atrasada' ? 'late' : 'ok';
    const statusText = item.status === 'atrasada' ? 'Atrasada' : 'No prazo';
    return `
      <tr class="${item.atraso >= 5 ? 'critical-row' : ''}">
        <td>${item.id}</td>
        <td>${item.transportadora}</td>
        <td>${item.regiao}</td>
        <td>${item.prazo} dias</td>
        <td>${item.diasReais} dias</td>
        <td>${item.atraso > 0 ? `+${item.atraso} dias` : '0 dias'}</td>
        <td><span class="status-pill ${statusClass}">${statusText}</span></td>
        <td><span class="priority-pill ${prio.classe}">${prio.texto}</span></td>
      </tr>
    `;
  }).join('');
}

function atualizarDashboard() {
  const dados = filtrarDados();
  atualizarKpis(dados);
  atualizarGraficos(dados);
  atualizarRanking(dados);
  atualizarAlertas(dados);
  atualizarTabela(dados);
  atualizarIndicadoresOrdenacao();
}

tableHeaders.forEach(th => {
  th.addEventListener('click', () => {
    const campo = th.dataset.sort;
    if (sortState.campo === campo) {
      sortState.direcao = sortState.direcao === 'asc' ? 'desc' : 'asc';
    } else {
      sortState.campo = campo;
      sortState.direcao = ['transportadora', 'regiao', 'status'].includes(campo) ? 'asc' : 'desc';
    }
    atualizarDashboard();
  });
});

[transportadoraFilter, regiaoFilter, statusFilter, searchInput].forEach(elemento => {
  elemento.addEventListener('input', atualizarDashboard);
});

resetFilters.addEventListener('click', () => {
  transportadoraFilter.value = 'todas';
  regiaoFilter.value = 'todas';
  statusFilter.value = 'todos';
  searchInput.value = '';
  atualizarDashboard();
});

preencherFiltros();
atualizarDashboard();
