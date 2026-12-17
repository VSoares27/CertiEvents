# CertiEvents — Sistema de Gestão de Eventos e Certificados

## Instituto Federal de Pernambuco (IFPE) — Campus Igarassu

Curso Superior em **Tecnologia em Sistemas para Internet (TSI)**

---

## Sobre o Projeto

O **CertiEvents** é uma plataforma fullstack (Mobile + API REST) para criação, divulgação e gerenciamento de eventos acadêmicos e corporativos, com **validação de presença por geolocalização**, **suporte a inscrições offline via SQLite** e **emissão automatizada de certificados digitais em PDF**.

---

## Estrutura do Repositório

```text
CertiEvents/
├── certievent-mobile-backend/   # API REST em NestJS + TypeScript + MongoDB
├── certievents-mobile/          # App Mobile/Web em React Native + Expo SDK 58
└── docs/                        # Diagramas e documentação visual
```

---

## Funcionalidades Principais

### 1. Autenticação, Perfis e Privacidade
- Cadastro com seleção de tipo de conta: **Participante** (`user`) ou **Organizador** (`admin`).
- Aceite obrigatório dos **Termos de Privacidade e Uso de Localização** no cadastro.
- Solicitação de permissão de localização (`expo-location`) na primeira entrada autenticada no aplicativo.
- Autenticação via **JWT** com armazenamento seguro de sessão no dispositivo (`expo-secure-store`).

### 2. Criação e Gestão de Eventos (Organizador)
- **Fluxo de criação em 4 etapas** (*Básico*, *Detalhes*, *Divulgação*, *Confirmação*) + tela de sucesso.
- Suporte a eventos **Presenciais** e **Online**:
  - **Presenciais**: limite de vagas (`maxParticipants`), raio de alcance em metros (`validationRange`) e tempo mínimo de presença em minutos (`requiredPresenceMinutes`).
  - **Online**: inscrição aprovada automaticamente, sem necessidade de aprovação manual.
- **Edição e exclusão de eventos**, gestão de banners em destaque e painel de **Solicitações** para aprovação de participantes e emissão de certificados.

### 3. Personalização e Emissão de Certificados
- Tela dedicada de personalização pós-registro do evento (`Moderno`, `Clássico`, `Minimalista` e `Personalizado` com cores, carga horária, instituição, assinaturas e texto customizado).
- Pré-visualização instantânea e geração de certificado em **PDF** (Handlebars + Puppeteer) com download e compartilhamento.
- Regra de liberação: certificados só podem ser solicitados **após o término do evento** e, em eventos presenciais com tempo mínimo configurado, após atingir o tempo necessário próximo ao organizador.

### 4. Validação de Presença por Localização
- Durante eventos presenciais em andamento, o dispositivo do organizador transmite sua localização como referência (`POST /events/:id/organizer-location`).
- O aplicativo do participante envia pings periódicos (`POST /events/:id/presence-ping`) e o backend calcula a distância via **fórmula de Haversine**, acumulando minutos apenas enquanto o participante permanece dentro do raio configurado.

### 5. Suporte Offline com SQLite e Sincronização Automática
- Cache local de eventos (`cached_events`) e fila de inscrições offline (`pending_participations`) usando **`expo-sqlite`** no Android/iOS (com fallback em `localStorage` na Web).
- Se o participante estiver sem internet, pode se inscrever normalmente no evento; ao detectar retorno de conexão (`@react-native-community/netinfo`), o app sincroniza automaticamente as inscrições pendentes com o backend.

### 6. Experiência do Participante
- **Início**: card de destaque em gradiente, lista compacta de próximos eventos, notificações e ranking.
- **Agenda**: listagem completa com busca por nome/local/organizador e filtros.
- **Certificados**: visualização de pontuação e acesso rápido aos certificados emitidos.
- Favoritos e avaliação por estrelas após eventos encerrados.

---

## Tecnologias Utilizadas

### Backend (`certievent-mobile-backend`)
- **NestJS 12** + **TypeScript**
- **MongoDB** + **Mongoose**
- **JWT** (`@nestjs/jwt`) + **bcryptjs** + **class-validator**
- **Handlebars** + **Puppeteer** (renderização e PDF de certificados)
- **Multer** (upload de imagens de capa e avatares)
- **Vitest** (testes unitários e e2e)

### Mobile (`certievents-mobile`)
- **React Native 0.88** + **Expo SDK 58** + **Expo Router**
- **expo-sqlite** + **@react-native-community/netinfo** (persistência offline e sincronização)
- **expo-location** (geolocalização para presença)
- **expo-secure-store**, **expo-image-picker**, **expo-audio**, **expo-linear-gradient**, **expo-sharing**

---

## Como Executar o Projeto

### Pré-requisitos
- **Node.js** (v20+ recomendado)
- **MongoDB** em execução (local ou MongoDB Atlas)
- **Expo Go** (SDK 58) no celular, emulador Android/iOS ou navegador Web

### 1. Backend (`certievent-mobile-backend`)

```bash
cd certievent-mobile-backend
npm install
```

Configure o arquivo `.env` na pasta `certievent-mobile-backend/` com pelo menos a URI do MongoDB e o segredo JWT (ex.: `MONGODB_URI`, `JWT_SECRET`, `PORT=3000`).

Inicie o servidor em modo de desenvolvimento:

```bash
npm run start:dev
```

Comandos úteis do backend:
```bash
npm run build   # Compila o projeto NestJS para dist/
npm test        # Executa os testes unitários com Vitest
```

### 2. Aplicativo Mobile (`certievents-mobile`)

```bash
cd certievents-mobile
npm install
```

Configure o arquivo `certievents-mobile/.env` apontando para a URL do backend:
```env
EXPO_PUBLIC_API_BASE_URL=http://SEU_IP_OU_URL:3000
```

Inicie o Expo limpando o cache:
```bash
npx expo start --clear
```

---

## Desenvolvedores

- [Brenno Victor](https://github.com/BrennoVictor22)
- [Diego Nunes](https://github.com/Diego-jpeg-27)
- [Victor Soares](https://github.com/VSoares27)
- [Victor Gustavo](https://github.com/victorgustavodev)