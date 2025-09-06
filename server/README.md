# 🔍 Óculos OSINT API Server

## 🚀 Instalação e Configuração

### 1. Instalar Dependências

```bash
cd server
pip install -r requirements.txt
```

### 2. Configurar Variáveis de Ambiente

Renomeie o arquivo de template e configure suas chaves de API:

```bash
mv .env.example .env
```

Edite o arquivo `.env` com suas chaves e configurações:

```env
# APIs
SERPAPI_API_KEY="sua_chave_serpapi_aqui"
OPENAI_API_KEY="sua_chave_openai_aqui"
UNIPILE_DSN=""
UNIPILE_API_KEY=""
UNIPILE_ACCOUNT_ID=""

# Configurações do Servidor
PORT=8000
HOST="0.0.0.0"
```

**⚙️ Configurações Disponíveis:**
- `PORT` - Porta do servidor (padrão: 8000)
- `HOST` - Host do servidor (padrão: 0.0.0.0 para aceitar conexões externas)
- Use `HOST="127.0.0.1"` para aceitar apenas conexões locais

### 3. Iniciar o Servidor

**Opção 1: Script de inicialização (recomendado)**
```bash
python start.py
```

**Opção 2: Diretamente com uvicorn**
```bash
python main.py
```

**Opção 3: Com uvicorn manual**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## 🌐 Endpoints da API

### `GET /`
Endpoint de status da API.

**Resposta:**
```json
{
  "message": "🔍 Óculos OSINT API",
  "version": "1.0.0",
  "status": "online"
}
```

### `GET /health`
Verifica se as APIs estão funcionando.

**Resposta:**
```json
{
  "serpapi": true,
  "openai": true,
  "api_keys_configured": true
}
```

### `GET /osint?image_url={url}`
Endpoint principal que executa busca OSINT completa.

**Parâmetros:**
- `image_url` (string, obrigatório): URL da imagem para busca reversa

**Exemplo de uso:**
```
GET /osint?image_url=https://i.imgur.com/MYJBrau.jpeg
```

**Resposta:**
```json
{
  "nome": "Evandro César Vilas Boas",
  "urls": [
    "https://scholar.google.com/citations?user=RwDYrlUAAAAJ&hl=en",
    "https://www.researchgate.net/profile/Evandro-Vilas-Boas",
    "..."
  ],
  "entendimento_por_url": {
    "https://scholar.google.com/citations?user=RwDYrlUAAAAJ&hl=en": "Professor e pesquisador em...",
    "https://www.researchgate.net/profile/Evandro-Vilas-Boas": "Perfil acadêmico com publicações em..."
  },
  "resumo_final": "Evandro César Vilas Boas é professor e pesquisador especializado em antenas e eletromagnetismo..."
}
```

## 📚 Documentação Automática

Quando o servidor estiver rodando, acesse:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## 🔧 Desenvolvimento

### Estrutura do Projeto

```
server/
├── main.py           # Servidor FastAPI principal
├── requirements.txt  # Dependências Python
├── .env             # Variáveis de ambiente 
└── README.md        # Este arquivo
```

### Logs

O servidor exibe logs detalhados no console:

```
🔍 Iniciando busca OSINT para imagem: https://...
📝 7 títulos encontrados
👤 4 nomes candidatos encontrados: ["Evandro César Vilas Boas", ...]
✅ Nome validado: Evandro César Vilas Boas
🔗 10 URLs encontradas
📄 8 páginas HTML válidas processadas
✅ Busca OSINT concluída com sucesso
```

### Configuração de Rede

O servidor inicia por padrão em:
- **Host**: `0.0.0.0` (acessível na rede local)
- **Porta**: `8000`

Quando iniciado, o servidor mostra:
```
🌐 Servidor na rede: http://192.168.1.100:8000
📱 CONFIGURE NO APP: http://192.168.1.100:8000
```

## 🐛 Solução de Problemas

### Erro de dependências
```bash
pip install -r requirements.txt
```

### Erro de chaves de API
Verifique se o arquivo `.env` existe e contém as chaves corretas.

### Erro de rede
Certifique-se de que a porta 8000 não está sendo usada por outro processo:
```bash
lsof -i :8000
```

## 🔒 Segurança

⚠️ **IMPORTANTE**: Este servidor está configurado para desenvolvimento. Para produção:
1. Configure CORS adequadamente
2. Use HTTPS
3. Valide e sanitize entradas
4. Configure rate limiting
5. Use autenticação apropriada
