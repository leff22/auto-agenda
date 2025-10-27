// Configuração da API do Google Sheets
const SHEET_ID = CONFIG?.SHEET_ID || ''; // Configurado em config.js
const API_KEY = CONFIG?.API_KEY || ''; // Configurado em config.js
const SHEET_NAME = CONFIG?.SHEET_NAME || 'Agendamentos'; // Configurado em config.js

// Estado da aplicação
let agendamentos = [];
let currentView = 'calendar';
let isDarkMode = false;
let currentDate = new Date();
let displayMonth = new Date();
let currentServiceFilter = 'all'; // Novo filtro por tipo de serviço

// Cores por tipo de serviço
const serviceColors = {
    auditorio1: '#3B82F6', // Azul
    auditorio2: '#10B981', // Verde
    certificado: '#8B5CF6', // Roxo
    diretoria: '#F59E0B', // Laranja
    default: '#6B7280' // Cinza
};

// Cores por status
const statusColors = {
    'Confirmado': 'bg-green-100 text-green-800',
    'Pendente': 'bg-yellow-100 text-yellow-800',
    'Cancelado': 'bg-red-100 text-red-800',
    'default': 'bg-gray-100 text-gray-800'
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadAgendamentos();
    
    // Inicializar ícones Lucide
    lucide.createIcons();
});

function initializeApp() {
    // Configurar tema
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        toggleTheme();
    }
    
    // Configurar data para outubro de 2025 (onde estão os agendamentos)
    displayMonth = new Date(2025, 9, 1); // Outubro de 2025 (mês 9 = outubro)
    currentDate = new Date(2025, 9, 1);
    
    console.log('📅 Mês configurado para:', displayMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
}

function setupEventListeners() {
    // Navegação do calendário
    document.getElementById('prevMonth').addEventListener('click', () => changeMonth(-1));
    document.getElementById('nextMonth').addEventListener('click', () => changeMonth(1));
    
    // Alternância de visualização
    document.getElementById('calendarView').addEventListener('click', () => switchView('calendar'));
    document.getElementById('listView').addEventListener('click', () => switchView('list'));
    
    // Alternância de tema
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Filtros de tipo de serviço
    document.querySelectorAll('.service-filter').forEach(button => {
        button.addEventListener('click', (e) => {
            const serviceType = e.target.id.replace('service-', '');
            setServiceFilter(serviceType);
        });
    });
    
    // Outros botões
    document.getElementById('refreshBtn').addEventListener('click', loadAgendamentos);
    
    // Event listeners para o modal
    document.getElementById('closeModal').addEventListener('click', closeAgendamentoModal);
    document.getElementById('closeModalBtn').addEventListener('click', closeAgendamentoModal);
    
    // Fechar modal ao clicar fora dele
    document.getElementById('agendamentoModal').addEventListener('click', (e) => {
        if (e.target.id === 'agendamentoModal') {
            closeAgendamentoModal();
        }
    });
    
    // Fechar modal com tecla ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAgendamentoModal();
        }
    });
    
    // Auto-refresh a cada 5 minutos
    setInterval(loadAgendamentos, 5 * 60 * 1000);
}

async function loadAgendamentos() {
    showLoading(true);
    
    try {
        console.log('=== INICIANDO CARREGAMENTO DE DADOS ===');
        console.log('SHEET_ID:', SHEET_ID);
        console.log('API_KEY:', API_KEY ? 'Configurada' : 'Não configurada');
        console.log('SHEET_NAME:', SHEET_NAME);
        
        // Verificar se as credenciais estão configuradas
        if (!SHEET_ID || !API_KEY) {
            console.warn('⚠️ Credenciais não configuradas. Usando dados de demonstração.');
            agendamentos = await getMockData();
        } else {
            console.log('✅ Credenciais configuradas. Tentando carregar dados reais...');
            // Carregar dados reais do Google Sheets
            agendamentos = await fetchFromGoogleSheets();
        }
        
        console.log('Total de agendamentos carregados:', agendamentos.length);
        console.log('Agendamentos:', agendamentos);
        
        updateStats();
        renderAgendamentos();
        showLoading(false);
    } catch (error) {
        console.error('❌ Erro ao carregar agendamentos:', error);
        console.warn('🔄 Fallback para dados de demonstração devido ao erro.');
        agendamentos = await getMockData();
        updateStats();
        renderAgendamentos();
        showLoading(false);
    }
}

// Função para converter datas do Google Sheets para formato ISO
function convertToISODate(dateString) {
    if (!dateString) return '';
    
    console.log('🔍 Convertendo data:', dateString, 'Tipo:', typeof dateString);
    
    // Se já está no formato ISO, retorna como está
    if (typeof dateString === 'string' && dateString.includes('T')) {
        return dateString;
    }
    
    // Se é um objeto Date, converte diretamente
    if (dateString instanceof Date) {
        return dateString.toISOString().slice(0, 19);
    }
    
    // Se não é string, tenta converter
    if (typeof dateString !== 'string') {
        console.warn('⚠️ Data não é string:', dateString);
        return '';
    }
    
    // Verificar se contém apenas letras (provavelmente um nome, não uma data)
    if (/^[a-zA-ZÀ-ÿ\s\/]+$/.test(dateString.trim())) {
        console.warn('⚠️ Formato de data não reconhecido (parece ser texto):', dateString);
        return '';
    }
    
    // Formato esperado: "2025-10-27T20:30:00-03:00" ou similar
    try {
        // Remove timezone se existir e converte para formato simples
        let cleanDate = dateString.replace(/-03:00$/, '').replace(/\+00:00$/, '');
        
        // Se tem formato "YYYY-MM-DDTHH:mm:ss", adiciona timezone local
        if (cleanDate.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)) {
            return cleanDate;
        }
        
        // Se tem formato "YYYY-MM-DD HH:mm:ss", converte para ISO
        if (cleanDate.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
            return cleanDate.replace(' ', 'T');
        }
        
        // Se tem formato "DD/MM/YYYY HH:mm", converte
        const ddmmyyyyMatch = cleanDate.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/);
        if (ddmmyyyyMatch) {
            const [, day, month, year, hour, minute] = ddmmyyyyMatch;
            return `${year}-${month}-${day}T${hour}:${minute}:00`;
        }
        
        // Se tem formato "DD/MM/YYYY", converte (sem horário)
        const ddmmyyyyOnlyMatch = cleanDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (ddmmyyyyOnlyMatch) {
            const [, day, month, year] = ddmmyyyyOnlyMatch;
            return `${year}-${month}-${day}T00:00:00`;
        }
        
        // Verificar se tem pelo menos alguns números (indicativo de data)
        if (!/\d/.test(dateString)) {
            console.warn('⚠️ String não contém números, não é uma data:', dateString);
            return '';
        }
        
        // Tenta criar uma data e converter (apenas se contém números)
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
            return date.toISOString().slice(0, 19); // Remove timezone
        }
        
        console.warn('⚠️ Formato de data não reconhecido:', dateString);
        return '';
    } catch (error) {
        console.error('❌ Erro ao converter data:', dateString, error);
        return '';
    }
}

async function fetchFromGoogleSheets() {
    console.log('Tentando buscar dados da planilha usando método alternativo (CSV):');
    
    // URL alternativa que contorna problemas de CORS
    const csvUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${SHEET_NAME}`;
    console.log('URL CSV:', csvUrl);
    
    try {
        const response = await fetch(csvUrl, {
            method: 'GET',
            mode: 'cors'
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Erro da API:', errorText);
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const csvText = await response.text();
        console.log('Dados CSV recebidos:', csvText.substring(0, 200) + '...');
        
        if (!csvText || csvText.trim() === '') {
            console.warn('Planilha vazia ou sem dados');
            return [];
        }
        
        // Converter CSV para array de objetos
        const lines = csvText.split('\n').filter(line => line.trim() !== '');
        console.log('Número de linhas CSV:', lines.length);
        
        if (lines.length === 0) {
            console.warn('Nenhuma linha encontrada no CSV');
            return [];
        }
        
        // Primeira linha são os cabeçalhos (ignorar)
        const dataLines = lines.slice(1);
        console.log('Linhas de dados:', dataLines.length);
        
        const agendamentos = dataLines.map((line, index) => {
            // Parse CSV simples (assumindo que não há vírgulas nos dados)
            const columns = line.split(',').map(col => col.replace(/"/g, '').trim());
            
            const agendamento = {
                id: columns[0] || `auto-${index + 1}`,
                titulo: columns[1] || '',
                inicio: convertToISODate(columns[2]) || '',
                fim: '', // Não temos mais coluna de fim, será calculado automaticamente
                email: columns[3] || '',
                contato: columns[4] || '',
                status: 'Confirmado' // Status padrão para agendamentos do N8N
            };
            
            console.log(`Agendamento ${index + 1}:`, agendamento);
            return agendamento;
        }).filter(agendamento => agendamento.titulo && agendamento.inicio); // Filtrar linhas vazias
        
        console.log('Total de agendamentos válidos:', agendamentos.length);
        return agendamentos;
        
    } catch (error) {
        console.error('Erro ao carregar dados via CSV:', error);
        
        // Tentar método original como fallback
        console.log('Tentando método original da API...');
        return await fetchFromGoogleSheetsOriginal();
    }
}

async function fetchFromGoogleSheetsOriginal() {
    console.log('Tentando buscar dados da planilha (método original):');
    
    // Primeiro, vamos verificar se a planilha existe e quais abas estão disponíveis
    const metadataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}?key=${API_KEY}`;
    console.log('Verificando metadados da planilha:', metadataUrl);
    
    try {
        const metadataResponse = await fetch(metadataUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
            mode: 'cors'
        });
        
        if (metadataResponse.ok) {
            const metadata = await metadataResponse.json();
            console.log('Abas disponíveis na planilha:', metadata.sheets?.map(sheet => sheet.properties.title));
            
            const sheetExists = metadata.sheets?.some(sheet => sheet.properties.title === SHEET_NAME);
            if (!sheetExists) {
                console.error(`❌ A aba "${SHEET_NAME}" não foi encontrada na planilha.`);
                console.log('Abas disponíveis:', metadata.sheets?.map(sheet => sheet.properties.title));
            }
        }
    } catch (metadataError) {
        console.warn('Não foi possível verificar metadados:', metadataError.message);
    }
    
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;
    console.log('URL da requisição:', url);

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
            mode: 'cors'
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Erro da API:', errorText);
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const data = await response.json();
        console.log('Dados recebidos com sucesso:', data);
        console.log('Número de linhas:', data.values ? data.values.length : 0);
        
        if (!data.values || data.values.length === 0) {
            console.warn('Planilha vazia ou sem dados');
            return [];
        }
        
        const [headers, ...rows] = data.values;
        console.log('Cabeçalhos:', headers);
        console.log('Linhas de dados:', rows.length);
        
        const agendamentos = rows.map((row, index) => {
            // Converter as datas para o formato correto
            const agendamento = {
                id: row[0] || `auto-${index + 1}`,
                titulo: row[1] || '',
                inicio: convertToISODate(row[2]) || '',
                fim: '', // Não temos mais coluna de fim, será calculado automaticamente
                email: row[3] || '',
                contato: row[4] || '',
                status: 'Confirmado' // Status padrão para agendamentos do N8N
            };
            console.log(`Agendamento ${index + 1}:`, agendamento);
            return agendamento;
        });
        
        return agendamentos;
    } catch (error) {
        console.error('Erro detalhado ao carregar dados:', error);
        
        // Verificar se é erro de CORS
        if (error.message.includes('CORS') || error.message.includes('fetch')) {
            console.error('❌ Erro de CORS detectado. Certifique-se de estar usando um servidor local.');
        }
        
        // Verificar se é erro de API Key
        if (error.message.includes('403') || error.message.includes('API_KEY')) {
            console.error('❌ Erro de API Key. Verifique se a API Key está correta e ativa.');
        }
        
        // Verificar se é erro de planilha
        if (error.message.includes('404') || error.message.includes('SHEET_ID')) {
            console.error('❌ Planilha não encontrada. Verifique se o SHEET_ID está correto e a planilha é pública.');
        }
        
        throw error;
    }
}

async function getMockData() {
    // Dados de demonstração com os tipos de serviço
    return [
        {
            id: '1',
            titulo: 'Auditório 1 - Reunião de Planejamento',
            inicio: '2025-10-27T09:00:00',
            fim: '2025-10-27T10:00:00',
            email: 'cliente1@email.com',
            contato: '(11) 99999-1111',
            status: 'Confirmado'
        },
        {
            id: '2',
            titulo: 'Auditório 2 - Apresentação de Projeto',
            inicio: '2025-10-27T14:30:00',
            fim: '2025-10-27T15:30:00',
            email: 'cliente2@email.com',
            contato: '(11) 99999-2222',
            status: 'Confirmado'
        },
        {
            id: '3',
            titulo: 'Certificado Digital - Consultoria Técnica',
            inicio: '2025-10-28T10:00:00',
            fim: '2025-10-28T11:00:00',
            email: 'cliente3@email.com',
            contato: '(11) 99999-3333',
            status: 'Confirmado'
        },
        {
            id: '4',
            titulo: 'Sala da Diretoria - Workshop de Inovação',
            inicio: '2025-10-30T16:00:00',
            fim: '2025-10-30T18:00:00',
            email: 'cliente4@email.com',
            contato: '(11) 99999-4444',
            status: 'Confirmado'
        },
        {
            id: '5',
            titulo: 'Auditório 1 - Treinamento de Equipe',
            inicio: '2025-10-31T09:00:00',
            fim: '2025-10-31T12:00:00',
            email: 'cliente5@email.com',
            contato: '(11) 99999-5555',
            status: 'Pendente'
        }
    ];
}

function updateStats() {
    console.log('📊 Atualizando estatísticas...');
    console.log('📋 Total de agendamentos:', agendamentos.length);
    
    const today = new Date().toISOString().split('T')[0];
    const thisWeekStart = getWeekStart(new Date());
    const thisWeekEnd = getWeekEnd(new Date());
    
    console.log('📅 Data de hoje:', today);
    console.log('📅 Início da semana:', thisWeekStart.toISOString().split('T')[0]);
    console.log('📅 Fim da semana:', thisWeekEnd.toISOString().split('T')[0]);
    
    // Filtrar eventos de hoje usando a conversão correta de datas
    const todayEvents = agendamentos.filter(a => {
        if (!a.inicio) return false;
        const convertedDate = convertToISODate(a.inicio);
        if (!convertedDate) return false;
        const eventDate = convertedDate.split('T')[0];
        return eventDate === today;
    });
    
    const confirmedEvents = agendamentos.filter(a => a.status === 'Confirmado');
    const pendingEvents = agendamentos.filter(a => a.status === 'Pendente');
    
    // Filtrar eventos desta semana usando a conversão correta de datas
    const thisWeekEvents = agendamentos.filter(a => {
        if (!a.inicio) return false;
        const convertedDate = convertToISODate(a.inicio);
        if (!convertedDate) return false;
        const eventDate = new Date(convertedDate);
        return eventDate >= thisWeekStart && eventDate <= thisWeekEnd;
    });
    
    console.log('📊 Eventos hoje:', todayEvents.length);
    console.log('📊 Eventos confirmados:', confirmedEvents.length);
    console.log('📊 Eventos pendentes:', pendingEvents.length);
    console.log('📊 Eventos desta semana:', thisWeekEvents.length);
    
    // Atualizar os elementos do DOM
    const totalTodayEl = document.getElementById('totalToday');
    const confirmedEl = document.getElementById('confirmed');
    const pendingEl = document.getElementById('pending');
    const thisWeekEl = document.getElementById('thisWeek');
    
    if (totalTodayEl) totalTodayEl.textContent = todayEvents.length;
    if (confirmedEl) confirmedEl.textContent = confirmedEvents.length;
    if (pendingEl) pendingEl.textContent = pendingEvents.length;
    if (thisWeekEl) thisWeekEl.textContent = thisWeekEvents.length;
    
    console.log('✅ Estatísticas atualizadas!');
}

function renderAgendamentos() {
    const filteredAgendamentos = getFilteredAgendamentos();
    
    // Atualizar display do mês atual
    updateMonthDisplay();
    
    if (filteredAgendamentos.length === 0) {
        showEmptyState();
        return;
    }
    
    hideEmptyState();
    
    if (currentView === 'calendar') {
        renderCalendarView(filteredAgendamentos);
    } else {
        renderListView(filteredAgendamentos);
    }
}

function renderCalendarView(agendamentos) {
    const calendar = document.getElementById('calendarGrid');
    const list = document.getElementById('agendamentosList');
    
    calendar.classList.remove('hidden');
    list.classList.add('hidden');
    
    renderCalendarDays(agendamentos);
}

function renderCalendarDays(agendamentos) {
    const calendarBody = document.getElementById('calendarBody');
    const year = displayMonth.getFullYear();
    const month = displayMonth.getMonth();
    
    // Primeiro dia do mês e último dia do mês
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Primeiro dia da semana (domingo = 0)
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    // Último dia da semana
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - lastDay.getDay()));
    
    let html = '';
    let currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
        const dayNumber = currentDate.getDate();
        const isCurrentMonth = currentDate.getMonth() === month;
        const isToday = isDateToday(currentDate);
        const dayAgendamentos = getDayAgendamentos(currentDate, agendamentos);
        
        const dayClass = `
            min-h-[120px] p-2 border-r border-b border-gray-200 
            ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'} 
            ${isToday ? 'bg-blue-50 border-blue-200' : ''}
        `;
        
        html += `
            <div class="${dayClass}">
                <div class="flex justify-between items-start mb-2">
                    <span class="text-sm font-medium ${isCurrentMonth ? 'text-gray-900' : 'text-gray-400'} ${isToday ? 'text-blue-600 font-bold' : ''}">
                        ${dayNumber}
                    </span>
                </div>
                <div class="space-y-1">
                    ${dayAgendamentos.map(agendamento => createCalendarEvent(agendamento)).join('')}
                </div>
            </div>
        `;
        
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    calendarBody.innerHTML = html;
    
    // Adicionar event listeners para os eventos do calendário
    calendarBody.addEventListener('click', (e) => {
        const eventElement = e.target.closest('[onclick]');
        if (eventElement) {
            e.preventDefault();
            const onclickAttr = eventElement.getAttribute('onclick');
            if (onclickAttr && onclickAttr.startsWith('openAgendamentoModal')) {
                try {
                    const agendamentoData = onclickAttr.match(/openAgendamentoModal\((.+)\)/)[1];
                    const agendamento = JSON.parse(agendamentoData.replace(/&quot;/g, '"'));
                    openAgendamentoModal(agendamento);
                } catch (error) {
                    console.error('Erro ao abrir modal:', error);
                }
            }
        }
    });
}

function createCalendarEvent(agendamento) {
    // Determinar cor baseada no tipo de serviço no título
    let serviceColor = serviceColors.default;
    if (agendamento.titulo) {
        if (agendamento.titulo.includes('Auditório 1')) {
            serviceColor = serviceColors.auditorio1;
        } else if (agendamento.titulo.includes('Auditório 2')) {
            serviceColor = serviceColors.auditorio2;
        } else if (agendamento.titulo.includes('Certificado Digital')) {
            serviceColor = serviceColors.certificado;
        } else if (agendamento.titulo.includes('Sala da Diretoria')) {
            serviceColor = serviceColors.diretoria;
        }
    }
    
    const startTime = formatTime(agendamento.inicio);
    
    // Extrair apenas a parte relevante do título (remover ACIEI e nome da pessoa)
    let displayTitle = agendamento.titulo;
    
    // Tentar extrair o tipo de serviço e horário do título
    const titleParts = agendamento.titulo.split(' - ');
    if (titleParts.length >= 3) {
        // Formato: "ACIEI - nome - tipo de serviço horário"
        const serviceAndTime = titleParts.slice(2).join(' - ');
        displayTitle = serviceAndTime;
    }
    
    return `
        <div class="text-xs p-1 rounded text-white cursor-pointer hover:opacity-80 transition-opacity" 
             style="background-color: ${serviceColor};"
             title="${agendamento.titulo} - ${startTime}&#10;E-mail: ${agendamento.email}&#10;Contato: ${agendamento.contato}"
             onclick="openAgendamentoModal(${JSON.stringify(agendamento).replace(/"/g, '&quot;')})">
            <div class="font-medium truncate">${startTime}</div>
            <div class="truncate">${displayTitle}</div>
        </div>
    `;
}

function getDayAgendamentos(date, agendamentos) {
    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
    console.log('🔍 Procurando agendamentos para:', dateStr);
    console.log('📋 Total de agendamentos disponíveis:', agendamentos.length);
    
    const dayAgendamentos = agendamentos.filter(agendamento => {
        if (!agendamento.inicio) {
            console.log('⚠️ Agendamento sem data de início:', agendamento);
            return false;
        }
        
        // Converte a data do agendamento para o formato correto
        const convertedDate = convertToISODate(agendamento.inicio);
        if (!convertedDate) {
            console.log('❌ Falha ao converter data:', agendamento.inicio);
            return false;
        }
        
        const agendamentoDate = convertedDate.split('T')[0]; // YYYY-MM-DD
        console.log('🔄 Comparando:', agendamentoDate, 'com', dateStr, '- Match:', agendamentoDate === dateStr);
        return agendamentoDate === dateStr;
    });
    
    console.log('✅ Agendamentos encontrados para', dateStr, ':', dayAgendamentos.length);
    if (dayAgendamentos.length > 0) {
        console.log('📅 Detalhes dos agendamentos:', dayAgendamentos);
    }
    
    return dayAgendamentos.sort((a, b) => {
        const timeA = convertToISODate(a.inicio);
        const timeB = convertToISODate(b.inicio);
        return timeA.localeCompare(timeB);
    });
}

function isDateToday(date) {
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

function updateMonthDisplay() {
    const monthNames = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    
    const monthYear = `${monthNames[displayMonth.getMonth()]} de ${displayMonth.getFullYear()}`;
    document.getElementById('currentMonth').textContent = monthYear;
}

function changeMonth(direction) {
    displayMonth.setMonth(displayMonth.getMonth() + direction);
    renderAgendamentos();
}

function renderListView(agendamentos) {
    const grid = document.getElementById('calendarGrid');
    const list = document.getElementById('agendamentosList');
    const tbody = document.getElementById('agendamentosTableBody');
    const todayDateElement = document.getElementById('todayDate');
    
    // Esconder calendário e mostrar lista
    grid.classList.add('hidden');
    list.classList.remove('hidden');
    
    // Filtrar agendamentos do dia atual
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    
    // Atualizar data no cabeçalho
    if (todayDateElement) {
        todayDateElement.textContent = today.toLocaleDateString('pt-BR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    const todayAgendamentos = agendamentos.filter(agendamento => {
        if (!agendamento.inicio) return false;
        const agendamentoDate = new Date(agendamento.inicio).toISOString().split('T')[0];
        return agendamentoDate === todayString;
    });
    
    console.log('Agendamentos de hoje:', todayAgendamentos.length);
    
    if (todayAgendamentos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-12 text-center">
                    <div class="text-gray-500">
                        <i data-lucide="calendar-x" class="w-12 h-12 mx-auto mb-4 text-gray-300"></i>
                        <h3 class="text-lg font-medium text-gray-900 mb-2">Nenhum agendamento para hoje</h3>
                        <p class="text-gray-500">Não há agendamentos programados para ${today.toLocaleDateString('pt-BR')}.</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        // Ordenar por horário
        todayAgendamentos.sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
        tbody.innerHTML = todayAgendamentos.map(agendamento => createAgendamentoRow(agendamento)).join('');
    }
    
    // Atualizar ícones do Lucide
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function createAgendamentoCard(agendamento) {
    const statusColor = statusColors[agendamento.status] || statusColors.default;
    const startTime = formatTime(agendamento.inicio);
    const endTime = agendamento.fim ? formatTime(agendamento.fim) : '';
    const timeDisplay = endTime ? `${startTime} - ${endTime}` : startTime;
    const date = formatDate(agendamento.inicio);
    
    // Extrair apenas a parte relevante do título (remover ACIEI e nome da pessoa)
    let displayTitle = agendamento.titulo;
    
    // Tentar extrair o tipo de serviço e horário do título
    const titleParts = agendamento.titulo.split(' - ');
    if (titleParts.length >= 3) {
        // Formato: "ACIEI - nome - tipo de serviço horário"
        const serviceAndTime = titleParts.slice(2).join(' - ');
        displayTitle = serviceAndTime;
    }
    
    return `
        <div class="glass rounded-xl p-6 card-hover">
            <div class="flex items-start justify-between mb-4">
                <span class="px-2 py-1 text-xs font-medium rounded-full ${statusColor}">
                    ${agendamento.status}
                </span>
            </div>
            
            <h3 class="text-lg font-semibold text-gray-900 mb-2">${displayTitle}</h3>
            
            <div class="space-y-2 text-sm text-gray-600">
                <div class="flex items-center space-x-2">
                    <i data-lucide="mail" class="w-4 h-4"></i>
                    <span>${agendamento.email}</span>
                </div>
                <div class="flex items-center space-x-2">
                    <i data-lucide="phone" class="w-4 h-4"></i>
                    <span>${agendamento.contato}</span>
                </div>
                <div class="flex items-center space-x-2">
                    <i data-lucide="calendar" class="w-4 h-4"></i>
                    <span>${date}</span>
                </div>
                <div class="flex items-center space-x-2">
                    <i data-lucide="clock" class="w-4 h-4"></i>
                    <span>${timeDisplay}</span>
                </div>
            </div>
        </div>
    `;
}

function createAgendamentoRow(agendamento) {
    // Determinar a cor baseada no tipo de serviço no título
    let serviceColor = serviceColors.default;
    const titulo = agendamento.titulo.toLowerCase();
    
    if (titulo.includes('auditório 1')) {
        serviceColor = '#3B82F6'; // Azul
    } else if (titulo.includes('auditório 2')) {
        serviceColor = '#10B981'; // Verde
    } else if (titulo.includes('certificado digital')) {
        serviceColor = '#8B5CF6'; // Roxo
    } else if (titulo.includes('sala da diretoria')) {
        serviceColor = '#F59E0B'; // Laranja
    }
    
    const statusColor = statusColors[agendamento.status] || statusColors.default;
    const startTime = formatTime(agendamento.inicio);
    const endTime = agendamento.fim ? formatTime(agendamento.fim) : '';
    const timeDisplay = endTime ? `${startTime} - ${endTime}` : startTime;
    const date = formatDate(agendamento.inicio);
    
    // Extrair apenas a parte relevante do título (remover ACIEI e nome da pessoa)
    let displayTitle = agendamento.titulo;
    
    // Tentar extrair o tipo de serviço e horário do título
    const titleParts = agendamento.titulo.split(' - ');
    if (titleParts.length >= 3) {
        // Formato: "ACIEI - nome - tipo de serviço horário"
        const serviceAndTime = titleParts.slice(2).join(' - ');
        displayTitle = serviceAndTime;
    }
    
    return `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                    <div class="w-3 h-3 rounded-full mr-3" style="background-color: ${serviceColor};"></div>
                    <div class="text-sm font-medium text-gray-900">${displayTitle}</div>
                </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">${agendamento.email}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">${agendamento.contato}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">${date}</div>
                <div class="text-sm text-gray-500">${timeDisplay}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 py-1 text-xs font-medium rounded-full ${statusColor}">
                    ${agendamento.status}
                </span>
            </td>
        </tr>
    `;
}

function getFilteredAgendamentos() {
    if (currentServiceFilter === 'all') {
        return agendamentos;
    }
    
    return agendamentos.filter(agendamento => {
        // Verificar se o título contém o tipo de serviço
        const titulo = agendamento.titulo.toLowerCase();
        
        // Mapear os filtros para os padrões encontrados nos títulos
        switch (currentServiceFilter) {
            case 'auditorio1':
                return titulo.includes('auditório 1');
            case 'auditorio2':
                return titulo.includes('auditório 2');
            case 'certificado':
                return titulo.includes('certificado digital');
            case 'diretoria':
                return titulo.includes('sala da diretoria');
            default:
                return false;
        }
    });
}

function setServiceFilter(serviceType) {
    currentServiceFilter = serviceType;
    
    // Atualizar botões ativos
    document.querySelectorAll('.service-filter').forEach(btn => {
        btn.classList.remove('bg-blue-600', 'text-white');
        btn.classList.add('bg-gray-200', 'text-gray-700');
    });
    
    const activeButton = document.getElementById(`service-${serviceType}`);
    if (activeButton) {
        activeButton.classList.remove('bg-gray-200', 'text-gray-700');
        activeButton.classList.add('bg-blue-600', 'text-white');
    }
    
    renderAgendamentos();
}

function switchView(view) {
    currentView = view;
    
    const calendarBtn = document.getElementById('calendarView');
    const listBtn = document.getElementById('listView');
    
    if (view === 'calendar') {
        calendarBtn.classList.remove('bg-gray-200', 'text-gray-700');
        calendarBtn.classList.add('bg-blue-500', 'text-white');
        listBtn.classList.remove('bg-blue-500', 'text-white');
        listBtn.classList.add('bg-gray-200', 'text-gray-700');
    } else {
        listBtn.classList.remove('bg-gray-200', 'text-gray-700');
        listBtn.classList.add('bg-blue-500', 'text-white');
        calendarBtn.classList.remove('bg-blue-500', 'text-white');
        calendarBtn.classList.add('bg-gray-200', 'text-gray-700');
    }
    
    renderAgendamentos();
}

function toggleTheme() {
    isDarkMode = !isDarkMode;
    const body = document.body;
    const themeIcon = document.querySelector('#themeToggle i');
    
    if (isDarkMode) {
        body.classList.remove('bg-gradient-to-br', 'from-blue-50', 'to-indigo-100');
        body.classList.add('bg-gradient-to-br', 'from-gray-900', 'to-gray-800');
        themeIcon.setAttribute('data-lucide', 'moon');
        localStorage.setItem('theme', 'dark');
    } else {
        body.classList.remove('bg-gradient-to-br', 'from-gray-900', 'to-gray-800');
        body.classList.add('bg-gradient-to-br', 'from-blue-50', 'to-indigo-100');
        themeIcon.setAttribute('data-lucide', 'sun');
        localStorage.setItem('theme', 'light');
    }
    
    lucide.createIcons();
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    const calendar = document.getElementById('calendarGrid');
    const list = document.getElementById('agendamentosList');
    
    if (show) {
        loading.classList.remove('hidden');
        calendar.classList.add('hidden');
        list.classList.add('hidden');
    } else {
        loading.classList.add('hidden');
    }
}

function showEmptyState() {
    document.getElementById('emptyState').classList.remove('hidden');
    document.getElementById('calendarGrid').classList.add('hidden');
    document.getElementById('agendamentosList').classList.add('hidden');
}

function hideEmptyState() {
    document.getElementById('emptyState').classList.add('hidden');
}

function showError(message) {
    // Implementar notificação de erro
    alert(message);
}

// Funções utilitárias
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
}

function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
}

function getWeekEnd(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + 6;
    return new Date(d.setDate(diff));
}

// Funções do Modal de Agendamento
function openAgendamentoModal(agendamento) {
    const modal = document.getElementById('agendamentoModal');
    const modalHeader = document.getElementById('modalHeader');
    const modalServiceIcon = document.getElementById('modalServiceIcon');
    const modalServiceType = document.getElementById('modalServiceType');
    const modalNome = document.getElementById('modalNome');
    const modalEmail = document.getElementById('modalEmail');
    const modalContato = document.getElementById('modalContato');
    const modalDataHora = document.getElementById('modalDataHora');
    const modalStatus = document.getElementById('modalStatus');
    
    // Determinar tipo de serviço e cor
    let serviceType = 'Serviço';
    let serviceColor = '#6B7280'; // Cinza padrão
    const titulo = agendamento.titulo.toLowerCase();
    
    if (titulo.includes('auditório 1')) {
        serviceType = 'Auditório 1';
        serviceColor = '#3B82F6'; // Azul
    } else if (titulo.includes('auditório 2')) {
        serviceType = 'Auditório 2';
        serviceColor = '#10B981'; // Verde
    } else if (titulo.includes('certificado digital')) {
        serviceType = 'Certificado Digital';
        serviceColor = '#8B5CF6'; // Roxo
    } else if (titulo.includes('sala da diretoria')) {
        serviceType = 'Sala da Diretoria';
        serviceColor = '#F59E0B'; // Laranja
    }
    
    // Extrair nome do título (segunda parte após split por ' - ')
    let nome = 'Cliente';
    const titleParts = agendamento.titulo.split(' - ');
    if (titleParts.length >= 2) {
        nome = titleParts[1]; // Nome está na segunda posição
    }
    
    // Configurar header com cor do serviço
    modalHeader.style.backgroundColor = serviceColor;
    modalServiceIcon.style.backgroundColor = serviceColor;
    modalServiceType.textContent = serviceType;
    
    // Preencher dados
    modalNome.textContent = nome;
    modalEmail.textContent = agendamento.email || 'Não informado';
    modalContato.textContent = agendamento.contato || 'Não informado';
    
    // Formatar data e hora
    const dataFormatada = formatarData(agendamento.inicio);
    const horaFormatada = formatarHora(agendamento.inicio);
    modalDataHora.textContent = `${dataFormatada} às ${horaFormatada}`;
    
    // Configurar status
    const statusColor = statusColors[agendamento.status] || statusColors.default;
    modalStatus.textContent = agendamento.status || 'Confirmado';
    modalStatus.className = `inline-block px-3 py-1 rounded-full text-sm font-medium ${statusColor}`;
    
    // Mostrar modal
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Prevenir scroll do body
    
    // Atualizar ícones do Lucide
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function closeAgendamentoModal() {
    const modal = document.getElementById('agendamentoModal');
    modal.classList.add('hidden');
    document.body.style.overflow = ''; // Restaurar scroll do body
}

// Funções auxiliares para formatação
function formatarData(dateString) {
    if (!dateString) return 'Data não informada';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatarHora(dateString) {
    if (!dateString) return 'Hora não informada';
    const date = new Date(dateString);
    return date.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });
}