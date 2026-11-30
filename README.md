# 🛡️ Acervo de Garantia

Aplicativo mobile desenvolvido em **React Native + Expo + TypeScript** para gerenciamento pessoal de garantias, prazos de troca/devolução e comprovantes fiscais de compras.

---

## 📋 Visão Geral e Funcionalidades

O **Acervo de Garantia** centraliza produtos adquiridos pelo usuário, calcula automaticamente os dias restantes até o fim da cobertura e classifica cada item visualmente:

- 🟢 **Ativa:** Mais de 30 dias restantes de garantia.
- 🟡 **Vencendo em breve:** 30 dias ou menos até a data limite.
- 🔴 **Expirada:** Prazo de garantia encerrado.

### Principais Recursos
- **Autenticação e Persistência de Sessão:** Login, cadastro de novos usuários, usuário de demonstração pré-cadastrado automaticamente e manutenção da sessão ativa via `@react-native-async-storage/async-storage`.
- **Proteção de Rotas:** Redirecionamento automático entre o fluxo não autenticado (`Stack`) e o fluxo principal (`Bottom Tabs`).
- **CRUD Completo:** Criação, listagem com filtros por status (*Todas*, *Ativas*, *Vencendo*, *Expiradas*), visualização detalhada, edição completa e exclusão com confirmação.
- **Recurso Nativo (`expo-image-picker`):** Captura de foto pela câmera do dispositivo ou seleção na galeria para anexar a nota fiscal ou imagem do produto.

---

## 🛠️ Tecnologias Utilizadas

- **React Native** & **Expo SDK** (compatível com **Expo Go** em dispositivo físico)
- **TypeScript** (tipagem estrita em serviços, contextos, utilitários e componentes)
- **Expo Router** (navegação baseada em arquivos combinando `Stack` + `Bottom Tabs`)
- **@react-native-async-storage/async-storage** (persistência local offline de usuários, sessão e garantias)
- **expo-image-picker** (integração nativa com câmera e galeria de imagens)
- **react-native-safe-area-context** & **@expo/vector-icons**

---

## 📂 Arquitetura de Pastas

```text
acervo-de-garantia/
├── app/
│   ├── (auth)/
│   │   ├── _layout.tsx        # Stack de autenticação
│   │   ├── login.tsx          # Tela de Login com validação
│   │   └── register.tsx       # Tela de Cadastro de usuário
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Navegação por abas (Bottom Tabs)
│   │   ├── index.tsx          # Listagem com FlatList e filtros por status
│   │   ├── add.tsx            # Cadastro de nova garantia + foto
│   │   └── profile.tsx        # Perfil do usuário, métricas e Logout
│   ├── warranty/
│   │   └── [id].tsx           # Rota dinâmica de detalhes, edição e exclusão
│   └── _layout.tsx            # Root Layout com AuthProvider e guarda de rotas
└── src/
    ├── components/            # StatusBadge, CustomInput, ImageAttachmentPicker, WarrantyCard
    ├── constants/             # Tokens visuais (cores, espaçamentos, bordas)
    ├── contexts/              # AuthContext (estado global da sessão)
    ├── services/              # storageService (camada isolada de CRUD no AsyncStorage)
    ├── types/                 # Interfaces TypeScript (User, Warranty, Status)
    └── utils/                 # Cálculo de datas, fuso horário e status de vencimento
```

---

## 📸 Capturas de Tela (Dispositivo Físico)

| Login & Persistência | Listagem & Filtros | Cadastro + Câmera/Galeria | Detalhes & Edição |
| :---: | :---: | :---: | :---: |
| ![Tela de Login](./docs/screenshots/01-login.png) | ![Tela Inicial](./docs/screenshots/02-home-filtros.png) | ![Cadastro de Garantia](./docs/screenshots/03-cadastro-foto.png) | ![Detalhes da Garantia](./docs/screenshots/04-detalhes-edicao.png) |

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- **Node.js** (LTS recomendado)
- Aplicativo **Expo Go** instalado no smartphone (Android ou iOS) na mesma rede Wi-Fi do computador

### Passo a Passo

1. **Clone o repositório e acesse a pasta:**
   ```bash
   git clone <URL_DO_SEU_REPOSITORIO>
   cd acervo-de-garantia
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Inicie o servidor de desenvolvimento do Expo:**
   ```bash
   npx expo start
   ```

4. **Abra no celular:**
   - Escaneie o **QR Code** exibido no terminal utilizando o aplicativo **Expo Go** (Android) ou a câmera nativa (iOS).

---

## 🔑 Credenciais de Teste

Na primeira inicialização, o aplicativo cria automaticamente uma conta de demonstração com três itens pré-cadastrados (nos status *Ativa*, *Vencendo em breve* e *Expirada*):

- **E-mail:** `admin@acervo.com`
- **Senha:** `123456`

*(Também é possível criar novas contas livremente pela tela **Criar conta**.)*
