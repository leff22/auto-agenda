// Configurações do Dashboard de Agendamentos
// IMPORTANTE: Configure suas credenciais aqui

const CONFIG = {
    // ID da sua planilha do Google Sheets
    // Exemplo: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'
    SHEET_ID: '1oQPGD4VXZhNEkDvfrabXhYFLtTNubTqx0WKAcb5oY2g',
    
    // Sua API Key do Google Cloud Console
    // Exemplo: 'AIzaSyBhOdIf7RdlqdcxiDRzbvd6h6h_JpZGYQo'
    API_KEY: 'AIzaSyDg53tF5ONmqD9NUPJ6WsHMpPAuwFW3Rn4',
    
    // Nome da aba na planilha (geralmente 'Agendamentos')
    SHEET_NAME: 'agenda',
    
    // Configurações de atualização
    AUTO_REFRESH_MINUTES: 5,
    
    // Configurações visuais
    THEME: {
        DEFAULT_MODE: 'light', // 'light' ou 'dark'
        ENABLE_ANIMATIONS: true
    },
    
    // Mapeamento das colunas da planilha (ordem das colunas)
    COLUMNS: {
        ID: 0,          // Coluna A - ID único do agendamento
        TITULO: 1,      // Coluna B - Título/Descrição do agendamento
        HORA: 2,        // Coluna C - Data e hora do agendamento
        EMAIL: 3,       // Coluna D - E-mail do cliente
        CONTATO: 4      // Coluna E - Telefone/WhatsApp do cliente
    }
};

// Validação das configurações
function validateConfig() {
    if (!CONFIG.SHEET_ID) {
        console.warn('⚠️ SHEET_ID não configurado. Usando dados de demonstração.');
        return false;
    }
    
    if (!CONFIG.API_KEY) {
        console.warn('⚠️ API_KEY não configurada. Usando dados de demonstração.');
        return false;
    }
    
    console.log('✅ Configurações válidas. Conectando ao Google Sheets...');
    return true;
}