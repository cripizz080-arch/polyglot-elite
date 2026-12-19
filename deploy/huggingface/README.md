---
title: Polyglot Elite
emoji: 📚
colorFrom: indigo
colorTo: green
sdk: docker
app_port: 7860
pinned: false
short_description: Studio di inglese, spagnolo, tedesco e russo dall'A0 al C2
---

# POLYGLOT ELITE su Hugging Face Spaces

Allo Space basta il `Dockerfile` di questa cartella (e, se si vuole, questo README per titolo e
descrizione). Il Dockerfile clona il repository pubblico https://github.com/cripizz080-arch/polyglot-elite
al ramo o commit indicato in `ARG COMMIT` (predefinito `main`) e prende da lì anche `start.sh` e `backup.py`.

Creare lo Space dal sito: huggingface.co → New Space → SDK Docker, modello Blank, visibilità Public →
Files → Add file → Create a new file, nome `Dockerfile`, contenuto copiato da questa cartella → Commit.

Un solo container avvia PostgreSQL 16, LanguageTool, il riconoscimento vocale Whisper e l'app Next.js
sulla porta 7860. Il disco di uno Space si azzera a ogni riavvio, quindi `backup.py` salva il database
in un dataset privato e lo ripristina all'avvio.

Impostazioni dello Space (Settings → Variables and secrets):

| Nome | Tipo | Valore |
|---|---|---|
| `HF_TOKEN` | secret | token Hugging Face con permesso di scrittura, per il backup |
| `BACKUP_REPO` | variable | dataset privato del backup, per esempio `utente/polyglot-elite-data` |
| `BACKUP_EVERY` | variable | secondi tra due backup (predefinito 300) |
| `ANTHROPIC_API_KEY` | secret | facoltativo: attiva il tutor AI e le valutazioni AI |
| `TUTOR_DAILY_LIMIT` | variable | facoltativo: limite giornaliero di messaggi al tutor |

Senza `HF_TOKEN` e `BACKUP_REPO` l'app funziona ma perde account e progressi a ogni riavvio.

Aggiornare lo Space all'ultima versione di `main`: Settings → Factory rebuild. Per fissare una versione,
scrivere un commit in `ARG COMMIT`.
Prova locale dell'immagine: `bash deploy/huggingface/build-local.sh <commit>` (vedi docs/OPERATIONS.md).
