# Deutsch Assistant

**Deutsch Assistant** is an Obsidian plugin that helps you build and maintain your German vocabulary using AI-powered word recognition and Anki integration.

Take a photo of a German textbook page, recognize underlined words with Google Gemini, review and edit the results, and import them into your Anki deck.

## Features

- **AI-powered word recognition** — recognize underlined German words and expressions from textbook photos using Google Gemini.
- **Vocabulary details** — get lemmas, parts of speech, grammatical forms, translations, and contextual information.
- **Multiple translation languages** — choose your preferred translation language.
- **Vocabulary editor** — review, edit, and organize recognized words before importing them.
- **Book library** — organize textbook photos into separate book collections and keep the original page images in your Obsidian vault.
- **Anki integration** — import vocabulary into your Anki decks using AnkiConnect.
- **Update existing cards** — update recognized vocabulary in an existing deck without creating duplicate cards.

## Requirements

- Obsidian Desktop.
- A Google Gemini API key.
- Anki Desktop.
- [AnkiConnect](https://ankiweb.net/shared/info/2055492159) installed in Anki.

## Installation

### Manual installation

1. Download the latest release from the [GitHub Releases](https://github.com/BezzWax/deutsch-assistant/releases) page.
2. Create the following folder in your vault:

   `.obsidian/plugins/deutsch-assistant/`

3. Copy `main.js`, `manifest.json`, and `styles.css` (if included) into that folder.
4. Open Obsidian.
5. Go to **Settings → Community plugins**.
6. Enable **Deutsch Assistant**.

## Configuration

### Google Gemini

1. Open **Settings → Deutsch Assistant**.
2. Enter your Google Gemini API key.
3. Save your settings.

The plugin uses the Gemini API to analyze textbook images and extract German vocabulary.

You can obtain an API key through [Google AI Studio](https://aistudio.google.com/apikey).

### Anki

1. Install Anki Desktop.
2. Install and enable [AnkiConnect](https://ankiweb.net/shared/info/2055492159).
3. Make sure Anki is running.
4. Open the Deutsch Assistant settings in Obsidian.
5. Configure your Anki connection, deck, note type, and field mapping.

AnkiConnect communicates with the local Anki application through `http://127.0.0.1:8765`.

## How to use

1. Open Deutsch Assistant in Obsidian.
2. Select or create a book collection.
3. Upload a photo of a textbook page.
4. Start image analysis.
5. Review and edit the recognized vocabulary.
6. Import new words into Anki or update existing cards in the selected deck.

## Privacy

Deutsch Assistant processes textbook images using the Google Gemini API. Images and prompts are sent to Google for analysis.

Anki integration communicates with the local Anki application through AnkiConnect.

Book images are stored locally in your Obsidian vault.

Do not upload sensitive or personal information through the image recognition feature.

## License

The license for this project has not yet been finalized.

## Support

If you encounter a bug or have a feature request, please open an issue on the [GitHub repository](https://github.com/BezzWax/deutsch-assistant).