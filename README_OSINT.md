# 🔍 Óculos - OSINT Intelligence Platform

Um aplicativo React Native desenvolvido com Expo para análise OSINT através de engenharia reversa de imagens.

## 📱 Funcionalidades

- **Lista de Pessoas**: Interface responsiva com lista de pessoas para análise
- **Busca OSINT**: Análise automatizada através de técnicas de OSINT
- **Engenharia Reversa**: Busca reversa de imagens usando SerpAPI
- **Análise com IA**: Processamento inteligente de dados usando OpenAI
- **Resultados Detalhados**: Relatórios completos com informações públicas encontradas
- **Design Responsivo**: Interface adaptada para Android e iOS
- **Modo Escuro**: Suporte completo a temas claro e escuro

## 🛠️ Tecnologias Utilizadas

- **React Native** com Expo
- **NativeWind** (Tailwind CSS para React Native)
- **TypeScript** para tipagem
- **SerpAPI** para busca reversa de imagens
- **OpenAI API** para análise inteligente
- **Expo Router** para navegação

## 🚀 Configuração e Instalação

### 1. Pré-requisitos

- Node.js (versão 18+)
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)
- Conta SerpAPI (https://serpapi.com/)
- Conta OpenAI (https://openai.com/)

### 2. Instalação

```bash
# Clone o repositório
git clone <seu-repositorio>
cd oculos-app

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp env.example .env
```

### 3. Configuração das APIs

Edite o arquivo `.env` com suas chaves de API:

```env
# SerpAPI Configuration (OBRIGATÓRIO)
EXPO_PUBLIC_SERPAPI_API_KEY=sua_chave_serpapi_aqui

# OpenAI Configuration (OBRIGATÓRIO)
EXPO_PUBLIC_OPENAI_API_KEY=sua_chave_openai_aqui

# Unipile Configuration (OPCIONAL - para LinkedIn avançado)
EXPO_PUBLIC_UNIPILE_DSN=seu_unipile_dsn_aqui
EXPO_PUBLIC_UNIPILE_API_KEY=sua_chave_unipile_aqui
EXPO_PUBLIC_UNIPILE_ACCOUNT_ID=seu_account_id_aqui
```

**📋 Como Obter as Chaves:**

1. **SerpAPI**: 
   - Registre-se em https://serpapi.com/
   - Obtenha sua API key gratuita (100 pesquisas/mês)
   - Para uso intenso, considere planos pagos

2. **OpenAI**:
   - Crie conta em https://platform.openai.com/
   - Gere uma API key na seção "API Keys"
   - **Importante**: Configure limites de uso para evitar custos inesperados

3. **Unipile** (Opcional):
   - Apenas necessário para integração avançada com LinkedIn
   - Pode funcionar sem essas configurações

### 4. Testar as APIs

Antes de executar o aplicativo, teste se suas chaves estão funcionando:

```bash
# Testar conexão com SerpAPI e OpenAI
npm run test-osint
```

Se os testes passarem, você verá:
```
🎉 Todos os serviços estão funcionando!
🚀 Você pode usar o aplicativo Óculos OSINT.
```

### 5. Executar o Aplicativo

```bash
# Iniciar o servidor de desenvolvimento
npm start

# Para executar em específico:
npm run android  # Android
npm run ios      # iOS
npm run web      # Web
```

## 📁 Estrutura do Projeto

```
oculos-app/
├── app/                     # Telas do aplicativo
│   ├── (tabs)/             # Telas com navegação por tabs
│   │   ├── index.tsx       # Lista de pessoas
│   │   └── explore.tsx     # Sobre/Informações
│   ├── loading.tsx         # Tela de loading OSINT
│   ├── person-details.tsx  # Detalhes da análise
│   └── _layout.tsx         # Layout principal
├── components/             # Componentes reutilizáveis
├── data/                   # Dados estáticos
│   └── people.json        # Lista de pessoas para teste
├── services/              # Serviços e APIs
│   └── osintAPIService.ts    # Serviço API OSINT
├── assets/               # Imagens e recursos
├── global.css           # Estilos globais NativeWind
├── tailwind.config.js   # Configuração Tailwind
└── metro.config.js      # Configuração Metro
```

## 🔧 Como Funciona

### 1. Fluxo de Análise OSINT

1. **Seleção**: Usuário seleciona uma pessoa da lista
2. **Loading**: Tela de loading com animações durante análise
3. **Busca Reversa**: SerpAPI realiza busca reversa da imagem
4. **Extração**: Sistema extrai nomes e informações dos resultados
5. **Validação IA**: OpenAI valida e organiza os dados encontrados
6. **Resultado**: Apresentação das informações em tela detalhada

### 2. Estrutura do Serviço OSINT

O arquivo `services/osintService.ts` replica exatamente a funcionalidade do script Python fornecido:

**🔍 Fluxo Completo de Análise OSINT:**

1. **`buscarImagemSerpapi()`** - Busca reversa de imagem usando SerpAPI
2. **`extrairTitulos()`** - Extrai títulos dos resultados da busca
3. **`extrairNomes()`** - Extrai nomes usando regex (padrão: 2+ palavras maiúsculas)
4. **`validarNomeIA()`** - Valida o nome mais provável usando OpenAI
5. **`buscarInformacoesDetalhadas()`** - Busca informações completas sobre a pessoa
6. **`searchUrls()`** - Encontra URLs relacionadas ao nome validado
7. **`downloadHtmls()`** - Faz download paralelo do HTML das páginas
8. **`processarPaginaIndividual()`** - Analisa cada página com OpenAI
9. **`gerarResumoFinal()`** - Combina todas as informações em um resumo

**🛠️ Funcionalidades Avançadas:**

- **Headers Específicos**: Diferentes user-agents e headers para sites como Escavador
- **Processamento Inteligente**: Extração de contexto ao redor do nome em HTMLs longos
- **Busca Direcionada**: Busca específica em LinkedIn e outros sites importantes
- **Análise Paralela**: Download simultâneo de múltiplas páginas
- **Normalização**: Remove acentuação para melhor matching de nomes
- **Tratamento de Erros**: Fallbacks e logs detalhados para debug

### 3. Personalização dos Dados

Edite `data/people.json` para adicionar suas próprias pessoas:

```json
[
  {
    "id": "1",
    "name": "Nome da Pessoa",
    "imageUrl": "https://link-da-imagem.com/foto.jpg"
  }
]
```

## 🎨 Personalização Visual

O aplicativo usa **NativeWind** (Tailwind CSS) para estilização:

- Classes Tailwind diretamente nos componentes
- Suporte completo a modo escuro
- Responsivo para diferentes tamanhos de tela
- Configuração personalizada em `tailwind.config.js`

### Cores Personalizadas

```javascript
// tailwind.config.js
theme: {
  extend: {
    colors: {
      primary: {
        500: '#3b82f6',  // Azul principal
        600: '#2563eb',
        // ...
      }
    }
  }
}
```

## 📱 Telas do Aplicativo

### 1. Lista de Pessoas (`app/(tabs)/index.tsx`)
- Lista responsiva com fotos e nomes
- Indicador visual de status
- Navegação para análise OSINT

### 2. Loading OSINT (`app/loading.tsx`)
- Animações durante busca
- Indicadores de progresso
- Etapas da análise em tempo real

### 3. Detalhes da Pessoa (`app/person-details.tsx`)
- Header com foto e nome identificado
- Resumo das informações encontradas
- Lista de fontes/URLs
- Análise detalhada por fonte
- Opções de compartilhamento

### 4. Sobre (`app/(tabs)/explore.tsx`)
- Informações sobre OSINT
- Tecnologias utilizadas
- Links úteis
- Avisos de privacidade


Este projeto é desenvolvido para fins educacionais e de demonstração de técnicas OSINT.

---

**Desenvolvido com ♥️ usando React Native e Expo**
