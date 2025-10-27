# 📊 Dashboard de Agendamentos

Um painel moderno e responsivo para visualizar agendamentos do Google Calendar integrado com Google Sheets.

## 🚀 Funcionalidades

- ✅ **Design Moderno** - Interface limpa com Tailwind CSS
- ✅ **Responsivo** - Funciona em desktop, tablet e mobile
- ✅ **Tempo Real** - Atualização automática dos dados
- ✅ **Filtros Avançados** - Por local, status e data
- ✅ **Duas Visualizações** - Cards e tabela
- ✅ **Tema Claro/Escuro** - Alternância de temas
- ✅ **Estatísticas** - Resumo dos agendamentos

## 🔧 Configuração

### Passo 1: Configurar Google Sheets API

1. **Acesse o Google Cloud Console**
   - Vá para [console.cloud.google.com](https://console.cloud.google.com/)
   - Crie um novo projeto ou selecione um existente

2. **Ativar a Google Sheets API**
   - Navegue para "APIs & Services" > "Library"
   - Procure por "Google Sheets API"
   - Clique em "Enable"

3. **Criar API Key**
   - Vá para "APIs & Services" > "Credentials"
   - Clique "Create Credentials" > "API Key"
   - Copie a API Key gerada

### Passo 2: Configurar a Planilha

1. **Tornar a planilha pública**
   - Abra sua planilha "Agendamentos"
   - Clique em "Compartilhar"
   - Altere para "Qualquer pessoa com o link pode visualizar"

2. **Obter o ID da planilha**
   - Copie o ID da URL da planilha:
   ```
   https://docs.google.com/spreadsheets/d/[ESTE_É_O_ID]/edit
   ```

### Passo 3: Configurar o Dashboard

1. **Edite o arquivo `config.js`**
   ```javascript
   const CONFIG = {
       SHEET_ID: 'SEU_SHEET_ID_AQUI',
       API_KEY: 'SUA_API_KEY_AQUI',
       SHEET_NAME: 'Agendamentos'
   };
   ```

2. **Estrutura da planilha esperada**
   | Coluna A | Coluna B | Coluna C | Coluna D | Coluna E | Coluna F |
   |----------|----------|----------|----------|----------|----------|
   | titulo   | inicio   | fim      | cliente  | local    | status   |

## 🎨 Personalização

### Cores por Local
Edite as cores no arquivo `script.js`:
```javascript
const localColors = {
    'Auditório 1': 'bg-blue-500',
    'Auditório 2': 'bg-green-500',
    'Seu Local': 'bg-purple-500'
};
```

### Adicionar Novos Locais
1. Adicione no `localColors` em `script.js`
2. Adicione no filtro em `index.html`

## 🌐 Hospedagem

### GitHub Pages (Gratuito)
1. Crie um repositório no GitHub
2. Faça upload dos arquivos
3. Ative GitHub Pages nas configurações
4. Acesse via: `https://seuusuario.github.io/nome-do-repo`

### Netlify (Gratuito)
1. Arraste a pasta para [netlify.com](https://netlify.com)
2. Site estará disponível instantaneamente

## 📱 Uso

- **Filtros**: Use os filtros no topo para encontrar agendamentos específicos
- **Visualizações**: Alterne entre cards e tabela
- **Tema**: Clique no ícone do sol/lua para alternar temas
- **Atualização**: Clique em "Atualizar" ou aguarde a atualização automática

## 🔄 Integração com n8n

O dashboard funciona perfeitamente com o workflow n8n já configurado: