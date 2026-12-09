import { App, Modal, setIcon } from 'obsidian';

import {
	GeminiService,
	type RecognizedExpression,
	type RecognizedWord,
} from '../../services/GeminiService';
import { AnkiImportService } from '../../services/AnkiImportService';
import { BookLibraryService } from '../../services/BookLibraryService';

import type { BookInfo } from '../../services/BookLibraryService';

import {
	AnkiSettingsSection,
	ImageUploadSection,
	VocabularyEditor,
} from '../components/index';

import { BookLibraryModal } from './BookLibraryModal';
import { TranslationLanguageSelector } from '../components/TranslationLanguageSelector';

import {
	getTranslationLanguage,
	type TranslationLanguage,
} from '../../components/TranslationLanguageSelector';
import { FieldMapping } from '../components/types';

export class DeutschAssistantModal extends Modal {
	private readonly apiKey: string;
	private recognizedWords: RecognizedWord[] = [];
	private recognizedExpressions: RecognizedExpression[] = [];

	private selectedFile: File | null = null;
	private selectedBookPath: string | null;
	private selectedBook: BookInfo | null = null;

	private isAnalyzing = false;
	private isImporting = false;
	private isSavingPage = false;

	private readonly defaultDeck: string;
	private readonly defaultModel: string;
	private readonly savedFieldMappings: Record<string, FieldMapping>;
	private readonly savedExpressionFieldMappings: Record<string, FieldMapping>;

	private readonly onSelectionChange: (
		deckName: string,
		modelName: string,
		fieldMappings: Record<string, FieldMapping>,
		expressionFieldMappings: Record<string, FieldMapping>,
	) => Promise<void>;

	private readonly onBookSelected: (book: BookInfo) => Promise<void>;

	private ankiSettings: AnkiSettingsSection | null = null;
	private imageUpload: ImageUploadSection | null = null;

	private resultsContainer: HTMLDivElement | null = null;
	private statusContainer: HTMLDivElement | null = null;
	private analyzeButton: HTMLButtonElement | null = null;
	private vocabularyEditor: VocabularyEditor | null = null;

	private bookSummaryEl: HTMLSpanElement | null = null;
	private savePageButton: HTMLButtonElement | null = null;

	private translationLanguage: string;
	private translationSelector: TranslationLanguageSelector | null = null;

	private readonly onLanguageChange: (languageCode: string) => Promise<void>;
	private isUpdating = false;

	constructor(
		app: App,
		apiKey: string,
		defaultDeck: string,
		defaultModel: string,
		savedFieldMappings: Record<string, FieldMapping>,
		savedExpressionFieldMappings: Record<string, FieldMapping>,
		selectedBookPath: string | null,
		translationLanguage: string,
		onSelectionChange: (
			deckName: string,
			modelName: string,
			fieldMappings: Record<string, FieldMapping>,
			expressionFieldMappings: Record<string, FieldMapping>,
		) => Promise<void>,
		onBookSelected: (book: BookInfo) => Promise<void>,
		onLanguageChange: (languageCode: string) => Promise<void>,
	) {
		super(app);

		this.apiKey = apiKey;
		this.defaultDeck = defaultDeck;
		this.defaultModel = defaultModel;
		this.savedFieldMappings = savedFieldMappings;
		this.savedExpressionFieldMappings = savedExpressionFieldMappings;
		this.selectedBookPath = selectedBookPath;
		this.translationLanguage = translationLanguage;

		this.onSelectionChange = onSelectionChange;
		this.onBookSelected = onBookSelected;
		this.onLanguageChange = onLanguageChange;
	}

	onOpen(): void {
		const { contentEl } = this;

		contentEl.empty();

		this.modalEl.addClass('deutsch-assistant-modal');
		contentEl.addClass('deutsch-assistant-modal-content');

		const header = contentEl.createDiv({
			cls: 'deutsch-assistant-header',
		});

		header.createEl('h2', {
			text: 'Deutsch Assistant',
		});

		const languageContainer = header.createDiv();

		this.translationSelector = new TranslationLanguageSelector(
			languageContainer,
			this.translationLanguage,
			{
				onChange: (language: TranslationLanguage) => {
					return this.changeTranslationLanguage(language);
				},
			},
		);

		this.translationSelector.render();

		contentEl.createEl('p', {
			text: 'Import German vocabulary from book pages.',
			cls: 'deutsch-assistant-description',
		});

		this.createAnkiSection(contentEl);
		this.createImageUploadSection(contentEl);
		this.createBookControls(contentEl);

		this.statusContainer = contentEl.createDiv({
			cls: 'deutsch-assistant-status',
		});

		this.resultsContainer = contentEl.createDiv({
			cls: 'deutsch-assistant-results',
		});

		this.vocabularyEditor = new VocabularyEditor(this.resultsContainer, {
			onChange: (words, expressions) => {
				this.recognizedWords = words;
				this.recognizedExpressions = expressions;
			},

			onImport: () => {
				void this.importToAnki();
			},

			onUpdate: () => {
				void this.updateExistingInAnki();
			},

			onImportExpressions: () => {
				void this.importExpressionsToAnki();
			},
		});

		const footer = contentEl.createDiv({
			cls: 'deutsch-assistant-footer',
		});

		this.analyzeButton = footer.createEl('button', {
			text: 'Analyze image',
			cls: 'mod-cta',
		});

		this.analyzeButton.disabled = true;

		this.analyzeButton.addEventListener('click', () => {
			void this.analyzeImage();
		});

		const closeButton = footer.createEl('button', {
			text: 'Close',
		});

		closeButton.addEventListener('click', () => {
			this.close();
		});

		void this.loadSelectedBook();
	}

	private async changeTranslationLanguage(
		language: TranslationLanguage,
	): Promise<void> {
		this.translationLanguage = language.code;

		try {
			await this.onLanguageChange(language.code);

			this.showStatus(
				`Translation language changed to ${language.name}.`,
				'success',
			);
		} catch {
			this.showStatus('Could not save translation language.', 'error');
		}
	}

	private async updateExistingInAnki(): Promise<void> {
		if (this.isUpdating || this.isImporting) {
			return;
		}

		this.isUpdating = true;
		this.vocabularyEditor?.setUpdating(true);

		this.showStatus(
			'Searching for existing cards in the selected deck...',
			'success',
		);

		try {
			const selection = this.ankiSettings?.getSelection();

			if (!selection) {
				throw new Error('Anki settings are not initialized.');
			}

			const result = await AnkiImportService.updateWords(
				this.recognizedWords,
				selection.deckName,
				selection.modelName,
				selection.modelFields,
				selection.fieldMapping,
			);

			const summary = [
				`${result.updated} updated`,
				`${result.notFound} not found`,
				`${result.ambiguous} ambiguous`,
				`${result.failed} failed`,
			].join(', ');

			this.showStatus(
				`Anki update complete: ${summary}.`,
				result.updated > 0 ? 'success' : 'error',
			);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'Unknown Anki error.';

			this.showStatus(`Anki update failed: ${message}`, 'error');
		} finally {
			this.isUpdating = false;
			this.vocabularyEditor?.setUpdating(false);
		}
	}

	private createImageUploadSection(container: HTMLElement): void {
		this.imageUpload = new ImageUploadSection(container, {
			onFileSelected: (file) => {
				this.selectedFile = file;

				this.recognizedWords = [];
				this.recognizedExpressions = [];

				this.vocabularyEditor?.setResults([], []);

				if (this.analyzeButton) {
					this.analyzeButton.disabled = !file;
				}

				this.updateSaveButton();
			},

			onStatus: (message, type) => {
				this.showStatus(message, type);
			},
		});

		this.imageUpload.render();
	}

	private createBookControls(container: HTMLElement): void {
		const controls = container.createDiv({
			cls: 'deutsch-assistant-book-controls',
		});

		const bookInfo = controls.createDiv({
			cls: 'deutsch-assistant-book-current',
		});

		const bookIcon = bookInfo.createSpan({
			cls: 'deutsch-assistant-book-current-icon',
		});

		setIcon(bookIcon, 'book-open');

		this.bookSummaryEl = bookInfo.createSpan({
			text: 'No book selected',
			cls: 'deutsch-assistant-book-current-label',
		});

		const actions = controls.createDiv({
			cls: 'deutsch-assistant-book-actions',
		});

		const settingsButton = actions.createEl('button', {
			cls: 'deutsch-assistant-icon-button',
			attr: {
				'aria-label': 'Manage books',
				title: 'Manage books',
			},
		});

		setIcon(settingsButton, 'settings');

		settingsButton.addEventListener('click', () => {
			this.openBookLibrary();
		});

		this.savePageButton = actions.createEl('button', {
			cls: 'deutsch-assistant-icon-button',
			attr: {
				'aria-label': 'Save page',
				title: 'Save page',
			},
		});

		setIcon(this.savePageButton, 'save');

		this.savePageButton.addEventListener('click', () => {
			void this.savePage();
		});

		this.updateBookSummary();
		this.updateSaveButton();
	}

	private async loadSelectedBook(): Promise<void> {
		if (!this.selectedBookPath) {
			this.updateBookSummary();
			return;
		}

		try {
			const books = await BookLibraryService.getBooks(this.app);

			this.selectedBook =
				books.find((book) => book.path === this.selectedBookPath) ??
				null;

			this.updateBookSummary();
			this.updateSaveButton();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'Unknown error occurred.';

			this.showStatus(
				`Could not load the selected book: ${message}`,
				'error',
			);
		}
	}

	private updateBookSummary(): void {
		if (!this.bookSummaryEl) {
			return;
		}

		if (!this.selectedBook) {
			this.bookSummaryEl.setText('No book selected');
			return;
		}

		const pagesLabel = this.selectedBook.pageCount === 1 ? 'page' : 'pages';

		this.bookSummaryEl.setText(
			`${this.selectedBook.name} · ${this.selectedBook.pageCount} ${pagesLabel}`,
		);
	}

	private updateSaveButton(): void {
		if (!this.savePageButton) {
			return;
		}

		this.savePageButton.disabled = !this.selectedFile || this.isSavingPage;

		this.savePageButton.toggleClass(
			'is-disabled',
			this.savePageButton.disabled,
		);
	}

	private openBookLibrary(): void {
		new BookLibraryModal(this.app, this.selectedBookPath, async (book) => {
			this.selectedBook = book;
			this.selectedBookPath = book.path;

			await this.onBookSelected(book);

			this.updateBookSummary();
			this.updateSaveButton();

			this.showStatus(`Selected book: ${book.name}.`, 'success');
		}).open();
	}

	private async savePage(): Promise<void> {
		if (!this.selectedFile || this.isSavingPage) {
			return;
		}

		if (!this.selectedBook) {
			this.showStatus('Select a book before saving the page.', 'error');

			this.openBookLibrary();
			return;
		}

		this.isSavingPage = true;
		this.updateSaveButton();

		try {
			const savedPage = await BookLibraryService.savePage(
				this.app,
				this.selectedBook.path,
				this.selectedFile,
			);

			const books = await BookLibraryService.getBooks(this.app);

			this.selectedBook =
				books.find((book) => book.path === this.selectedBookPath) ??
				this.selectedBook;

			this.updateBookSummary();

			this.showStatus(
				`Page ${savedPage.pageNumber} saved to "${savedPage.bookName}".`,
				'success',
			);
		} catch (error) {
			this.showStatus(
				error instanceof Error
					? error.message
					: 'Could not save the page.',
				'error',
			);
		} finally {
			this.isSavingPage = false;
			this.updateSaveButton();
		}
	}

	private createAnkiSection(container: HTMLElement): void {
		this.ankiSettings = new AnkiSettingsSection(
			container,
			this.defaultDeck,
			this.defaultModel,
			this.savedFieldMappings,
			this.savedExpressionFieldMappings,
			(message, type) => this.showStatus(message, type),
			this.onSelectionChange,
		);

		this.ankiSettings.render();

		void this.ankiSettings.load();
	}

	private async analyzeImage(): Promise<void> {
		if (!this.selectedFile || this.isAnalyzing) {
			return;
		}

		if (!this.apiKey.trim()) {
			this.showStatus(
				'Gemini API key is missing. Add it in Settings → Deutsch Assistant.',
				'error',
			);
			return;
		}

		this.isAnalyzing = true;
		this.setAnalyzeButtonState(true, 'Analyzing...');

		this.resultsContainer?.empty();

		this.showStatus(
			'Gemini is analyzing the image. Please wait...',
			'success',
		);

		try {
			const language = getTranslationLanguage(this.translationLanguage);

			const result = await GeminiService.analyzeImage(
				this.selectedFile,
				this.apiKey,
				language,
			);

			this.recognizedWords = result.words;
			this.recognizedExpressions = result.expressions;

			this.vocabularyEditor?.setResults(result.words, result.expressions);

			this.showStatus(
				`Analysis complete. Found ${result.words.length} word(s) and ${result.expressions.length} expression(s).`,
				'success',
			);
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'An unknown error occurred.';

			this.showStatus(`Analysis failed: ${message}`, 'error');
		} finally {
			this.isAnalyzing = false;
			this.setAnalyzeButtonState(false, 'Analyze image');
		}
	}

	private async importToAnki(): Promise<void> {
		if (this.isImporting) {
			return;
		}

		this.isImporting = true;
		this.vocabularyEditor?.setImporting(true);

		this.showStatus('Preparing notes for Anki...', 'success');

		const importButton =
			this.resultsContainer?.querySelector<HTMLButtonElement>(
				'.deutsch-assistant-results-header button.mod-cta',
			);

		if (importButton) {
			importButton.disabled = true;
			importButton.setText('Importing...');
		}

		try {
			const selection = this.ankiSettings?.getSelection();

			if (!selection) {
				throw new Error('Anki settings are not initialized.');
			}

			const result = await AnkiImportService.importWords(
				this.recognizedWords,
				selection.deckName,
				selection.modelName,
				selection.modelFields,
				selection.fieldMapping,
			);

			this.showStatus(
				`Anki import complete: ${result.added} added, ${result.failed} skipped.`,
				result.added > 0 ? 'success' : 'error',
			);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'Unknown Anki error.';

			this.showStatus(`Anki import failed: ${message}`, 'error');
		} finally {
			this.isImporting = false;
			this.vocabularyEditor?.setImporting(false);
		}
	}

	private async importExpressionsToAnki(): Promise<void> {
		if (this.isImporting || this.isUpdating) {
			return;
		}

		this.isImporting = true;
		this.vocabularyEditor?.setImporting(true);

		this.showStatus('Preparing expressions for Anki...', 'success');

		try {
			const selection = this.ankiSettings?.getSelection();

			if (!selection) {
				throw new Error('Anki settings are not initialized.');
			}

			const result = await AnkiImportService.importExpressions(
				this.recognizedExpressions,
				selection.deckName,
				selection.modelName,
				selection.modelFields,
				selection.expressionFieldMapping,
			);

			this.showStatus(
				`Expression import complete: ${result.added} added, ${result.skipped} skipped, ${result.failed} failed.`,
				result.added > 0 ? 'success' : 'error',
			);
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'Unknown Anki error.';

			this.showStatus(`Expression import failed: ${message}`, 'error');
		} finally {
			this.isImporting = false;
			this.vocabularyEditor?.setImporting(false);
		}
	}

	private setAnalyzeButtonState(disabled: boolean, text: string): void {
		if (!this.analyzeButton) {
			return;
		}

		this.analyzeButton.disabled = disabled;
		this.analyzeButton.setText(text);
	}

	private showStatus(message: string, type: 'success' | 'error'): void {
		if (!this.statusContainer) {
			return;
		}

		this.statusContainer.empty();
		this.statusContainer.setText(message);

		this.statusContainer.removeClass(
			'deutsch-assistant-status-success',
			'deutsch-assistant-status-error',
		);

		this.statusContainer.addClass(`deutsch-assistant-status-${type}`);
	}

	onClose(): void {
		this.imageUpload?.destroy();

		this.selectedFile = null;
		this.recognizedWords = [];
		this.recognizedExpressions = [];
		this.selectedBook = null;

		this.imageUpload = null;
		this.vocabularyEditor = null;
		this.ankiSettings = null;

		this.bookSummaryEl = null;
		this.savePageButton = null;

		this.contentEl.empty();

		this.translationSelector?.destroy();
		this.translationSelector = null;
	}
}
