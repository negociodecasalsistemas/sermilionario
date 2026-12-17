# Milionários — publicação no GitHub, Firebase e Vercel

## 1. Subir para o GitHub

Crie um repositório vazio no GitHub e, dentro desta pasta, execute:

```bash
git init
git add .
git commit -m "primeira versão do sistema milionários"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

Não envie `node_modules`, `dist`, `.env` ou arquivos de logs. O `.gitignore` do projeto já cobre esses itens.

## 2. Configurar o Firebase

No Firebase Console do projeto `sermilionario`:

1. Em **Authentication → Sign-in method**, habilite **Email/Password**.
2. Habilite **Google** se quiser o botão de login com Google.
3. Em **Firestore Database**, crie o banco.
4. Publique as regras incluídas neste pacote:

```bash
npm install -g firebase-tools
firebase login
firebase use sermilionario
firebase deploy --only firestore:rules,firestore:indexes
```

Se o comando `firebase use sermilionario` pedir configuração, escolha o projeto `sermilionario` na lista.

As regras garantem que um usuário só leia e altere documentos dentro de `users/{uid}`. As tarefas ficam em `users/{uid}/tasks` e os registros de módulos, incluindo PDFs em Base64, ficam em `users/{uid}/records`.

### PDFs em Base64 fragmentado

O sistema não usa Firebase Storage. PDFs são convertidos para Base64 e divididos automaticamente em documentos menores dentro de `users/{uid}/records/{bookId}/chunks`. Na biblioteca, as partes são recompostas e exibidas como um único livro. O limite prático configurado é de 50 MB por PDF, porque arquivos muito grandes consomem rapidamente a cota gratuita de leituras e gravações do Firestore.

## 3. Publicar na Vercel

1. Acesse a Vercel e importe o repositório do GitHub.
2. A Vercel detectará o `vercel.json`.
3. Não altere o diretório de saída: ele é `dist/public`.
4. Em **Settings → Environment Variables**, cadastre:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

Os valores estão no arquivo `.env.example`. A configuração web do Firebase não é uma senha de servidor; ainda assim, as regras do Firestore são obrigatórias para proteger os dados.

5. Clique em **Deploy**.

## 4. Domínio autorizado no Firebase

Depois que a Vercel gerar o domínio, vá em **Firebase Console → Authentication → Settings → Authorized domains** e adicione:

```text
seu-projeto.vercel.app
```

Se configurar domínio próprio, adicione também esse domínio.

## 5. Rodar localmente

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Abra `http://localhost:3000`.

## Estrutura do pacote

- `client/src/pages/Home.tsx`: interface do sistema.
- `client/src/lib/firebase.ts`: login, cadastro, logout e tarefas no Firestore.
- `firestore.rules`: isolamento dos dados por usuário.
- `firestore.indexes.json`: índices do banco.
- `firebase.json`: configuração do Firebase CLI.
- `vercel.json`: build e fallback SPA da Vercel.
- `.env.example`: variáveis usadas na publicação.

## Observação importante

Finanças, leitura de PDF, caderno, estudos e desempenho estão com a estrutura visual inicial, mas ainda precisam receber seus formulários e coleções específicas. O login e o módulo de tarefas já usam dados reais e separados por conta; nenhum projeto, valor ou tarefa é criado automaticamente.
