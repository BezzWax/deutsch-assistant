# Deutsch Assistant

Deutsch Assistant helps you build and maintain your German vocabulary directly in Obsidian. It uses Google Gemini to recognize underlined German words and expressions in textbook photos, provides detailed vocabulary information, and integrates with Anki for convenient flashcard management.

Take a photo of a German textbook page, recognize the vocabulary you want to learn, review and edit the results, and import them into your Anki deck.

## Features

- **AI-powered recognition** — recognize underlined German words and expressions from textbook photos using Google Gemini.
- **Detailed vocabulary information** — get lemmas, parts of speech, grammatical forms, translations, and contextual information.
- **Expression recognition** — recognize and process complete German expressions, not just individual words.
- **Multiple translation languages** — choose your preferred language for translations.
- **Vocabulary editor** — review, edit, and organize recognized words and expressions before importing them.
- **Book library** — organize textbook photos into separate book collections and keep original page images in your Obsidian vault.
- **Anki integration** — import vocabulary and expressions into your Anki decks using AnkiConnect.
- **Customizable Anki fields** — configure separate field mappings for words and expressions to match your Anki note types.
- **Update existing cards** — update recognized vocabulary in an existing deck without creating duplicate cards.

## Getting Started

### 1. Install Deutsch Assistant

1. Open **Settings** in Obsidian.
2. Select **Community plugins**.
3. Make sure Restricted Mode is turned off.
4. Select **Browse**.
5. Search for **Deutsch Assistant**.
6. Select the plugin and click **Install**.
7. Click **Enable**.

### 2. Open the Assistant

There are several ways to launch Deutsch Assistant:

- **Ribbon icon:** Click the Deutsch Assistant icon in the left ribbon of Obsidian.
- **Command Palette:** Press `Ctrl + P` (or `Cmd + P` on macOS), search for `Open Deutsch Assistant`, and run the command.
- **Custom hotkey:** Open **Settings → Hotkeys**, search for `Open Deutsch Assistant`, and assign your preferred keyboard shortcut.

The assistant opens in a dedicated modal window.

### 3. Configure Google Gemini

Deutsch Assistant uses Google Gemini to recognize vocabulary from textbook photos.

1. Get an API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Open **Settings → Deutsch Assistant** in Obsidian.
3. Enter your Gemini API key.
4. Select your preferred translation language and model.

### 4. Configure Anki

To import vocabulary into Anki, you need:

- An installed version of [Anki](https://apps.ankiweb.net/).
- The **AnkiConnect** add-on installed in Anki.
- Anki running while you use the import functionality.

After installing AnkiConnect:

1. Open Anki.
2. Open Deutsch Assistant in Obsidian.
3. Configure your preferred Anki deck and note type.
4. Set up field mappings for **Words** and **Expressions** separately.
5. Match Deutsch Assistant fields with the corresponding fields in your Anki note types.

You can customize the mappings to work with your existing Anki card templates.

## Working with Textbook Photos

### 1. Select a textbook page

Open Deutsch Assistant and upload a photo of a German textbook page.

### 2. Recognize vocabulary

Start recognition with Google Gemini. The assistant focuses on German words and expressions visibly underlined in the image.

### 3. Review and edit

Check the recognition results, correct any mistakes, and edit vocabulary details or translations before importing.

### 4. Import into Anki

Import recognized words and expressions into your selected Anki deck. You can configure their field mappings independently.

You can also update existing vocabulary cards in the selected deck instead of creating duplicates.

## Book Library

Deutsch Assistant includes a book library for organizing textbook photos.

You can create separate collections for different textbooks and save individual pages in your Obsidian vault. This makes it easier to keep your learning materials organized and return to previously processed pages.

## Requirements

- Obsidian 1.5.0 or later.
- Google Gemini API key.
- Anki desktop application.
- AnkiConnect add-on for Anki integration.

## Support and Feedback

Found a bug or have an idea for a new feature? Feel free to open an issue in the [GitHub repository](https://github.com/BezzWax/deutsch-assistant).

## License

MIT
