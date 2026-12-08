# Time i$ Money

App que transforma o que você ganha em **tempo**. Um relógio digital (visor LCD de 7 segmentos) mostra ao vivo o seu tempo produtivo do dia e, ao lado, quanto ele vale em reais.

Feito com **React Native + Expo (SDK 58)**, em TypeScript, pronto para gerar as versões de **Android (Play Store)** e **iPhone (App Store)**.

## O que o app faz

- **Perfil de renda** na primeira abertura: CLT, PJ, freelance, negócio próprio, aposentado ou sem renda (pode marcar mais de um).
- **Hoje**: relógio LCD em anel ou barra, trabalho fixo contado sozinho pelo horário (com almoço e folgas), atividades extras com cronômetro, tempo perdido por categoria, conversor de preço em horas de trabalho.
- **Resumo**: hoje, 7 dias e o mês, com fixo e extras, tempo perdido, gastos e o valor real da hora.
- **Casa**: soma a renda e o tempo de outras pessoas (casal, família).
- **Metas**: meta por hora, dia ou mês, simulador e plano do que fazer para chegar lá.
- **Ajustes**: perfil, 6 estilos de relógio e 4 cores, tipos de atividade extra e seus valores, apagar dados.

Os dados ficam salvos **no próprio aparelho** (AsyncStorage).

## Rodar no seu celular (modo de desenvolvimento)

Você precisa do [Node.js](https://nodejs.org) (versão 20 ou mais nova) no computador.

```bash
cd timeismoney
npm install
npx expo start
```

Vai aparecer um QR code no terminal. Instale o app **Expo Go** no celular (Play Store ou App Store) e leia o QR code com ele. O app abre no seu celular e atualiza sozinho quando o código muda.

Outros comandos úteis:

```bash
npm test            # testa as contas (tempo, dinheiro, jornada, metas)
npm run typecheck   # confere os tipos do TypeScript
npx expo start --web  # abre no navegador do computador
```

## Gerar o app para as lojas

O jeito mais simples é usar o **EAS** (o serviço de build da Expo), que gera os arquivos na nuvem, sem precisar de Android Studio ou Xcode.

1. Crie uma conta gratuita em https://expo.dev
2. No terminal, dentro da pasta do projeto:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest build:configure
   ```
3. **Antes do primeiro build**, troque o identificador do app em `app.json`:
   `"bundleIdentifier"` (iPhone) e `"package"` (Android) estão como `com.seunome.timeismoney`. Use algo seu, como `com.suaempresa.timeismoney`. Depois de publicado, não dá para mudar.
4. Gere as versões:
   ```bash
   npx eas-cli@latest build -p android --profile preview      # APK para instalar e testar no seu Android
   npx eas-cli@latest build -p android --profile production   # arquivo .aab para a Play Store
   npx eas-cli@latest build -p ios --profile production       # arquivo para a App Store
   ```
5. Envie para as lojas:
   ```bash
   npx eas-cli@latest submit -p android
   npx eas-cli@latest submit -p ios
   ```

### O que você vai precisar para publicar

- **Play Store (Android):** conta de desenvolvedor do Google (taxa única de US$ 25).
- **App Store (iPhone):** conta Apple Developer (US$ 99 por ano). Para iPhone, o EAS cuida dos certificados.
- Nas duas lojas: descrição do app, capturas de tela, ícone (já incluído em `assets/icon.png`) e uma **política de privacidade** (uma página simples dizendo que os dados ficam no aparelho já serve para esta versão).

## Estrutura do projeto

```
src/
  app/                 telas (Expo Router: cada arquivo é uma tela)
    welcome.tsx        entrada
    onboarding.tsx     perfil de renda em 3 passos
    (tabs)/            Hoje, Resumo, Casa, Metas, Ajustes
  components/          relógio LCD, anel, folhas, botões e campos
  lib/
    calc.ts            todas as contas (jornada, valor da hora, dia, casa, metas)
    format.ts          formatação de reais, horas e datas
    constants.ts       cores, fontes, textos e perfil padrão
    __tests__/         testes das contas
  store/AppStore.tsx   estado do app e salvamento no aparelho
assets/                ícone, ícone adaptativo do Android, splash
```

## Versão web

A pasta `web/` tem a versão web do app em um único arquivo (`web/index.html`). Ela abre em qualquer navegador; fora do Claude, os dados ficam salvos no próprio navegador.

A pasta `design/` tem o ícone original (SVG) e a versão 1024×1024 para as lojas.

## Próximos passos sugeridos

- **Conta e sincronização na nuvem** (login com e-mail, dados em vários aparelhos): usar um serviço como Supabase ou Firebase.
- **Notificações** (ex.: "você está parado há 20 minutos"): biblioteca `expo-notifications`.
- **Widget** do contador na tela inicial do celular.

---
Os valores do app são estimativas feitas a partir do que a pessoa informa.
