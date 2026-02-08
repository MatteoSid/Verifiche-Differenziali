# Bubometro

Applicazione per la generazione di verbali di verifica degli interruttori differenziali, conforme alla norma italiana CEI 64-8/7, V2, Art. 710.62f, per ULSS 6 Euganea.

## Funzionalita

- Compilazione dati struttura, operatore e strumento di misura
- Tabella misurazioni con tre sezioni: Normale, Privilegiata, Assoluta
- Calcolo automatico esito (OK/KO) in base al tempo di intervento e alla classe del differenziale (G: <=300ms, S: <=500ms)
- Verifica automatica conformita globale
- Layout A4 ottimizzato per la stampa

## Requisiti

- [Node.js](https://nodejs.org/) >= 18

## Installazione

```bash
npm install
```

## Sviluppo

Avvia il server di sviluppo Vite:

```bash
npm run dev
```

L'app sara disponibile su `http://localhost:5173`.

## Build web

Genera i file statici nella cartella `dist/`:

```bash
npm run build
```

Per un'anteprima locale della build:

```bash
npm run preview
```

## Build .exe portatile (Windows)

L'app puo essere impacchettata come singolo file `.exe` eseguibile su qualsiasi PC Windows (64-bit) senza installazione, grazie a Electron.

### Test locale in finestra Electron

```bash
npm run electron:dev
```

### Generazione del .exe

```bash
npm run electron:build
```

Il file `release/Bubometro.exe` sara il risultato. Puo essere copiato e avviato su qualsiasi PC Windows senza installare nulla.

> **Nota:** Al primo avvio Windows potrebbe mostrare un avviso SmartScreen (exe non firmato). Cliccare "Ulteriori informazioni" e poi "Esegui comunque".

## Stack tecnologico

- [React](https://react.dev/) 19
- [Vite](https://vite.dev/) 6
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Electron](https://www.electronjs.org/) 33 (per il packaging .exe)
- [electron-builder](https://www.electron.build/) 25 (target: portable)

## Struttura progetto

```
bubometro/
├── electron/
│   └── main.cjs            # Processo principale Electron
├── src/
│   ├── components/
│   │   └── DashboardDifferenziali.jsx  # Componente principale (UI + logica)
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── package.json             # Dipendenze, script e configurazione electron-builder
├── vite.config.js
└── index.html
```
