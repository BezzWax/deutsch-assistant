import { App, Modal } from 'obsidian';
import { GeminiService } from '../services/GeminiService';
import type { RecognizedWord } from '../services/GeminiService';
import { AnkiImportService } from '../services/AnkiImportService';
import { AnkiSettingsSection, ImageUploadSection, VocabularyEditor } from '../ui/components/index';
export class DeutschAssistantModal extends Modal {
	private readonly apiKey: string;
	private recognizedWords: RecognizedWord[] = [];

	private selectedFile: File | null = null;
	private previewUrl: string | null = null;
	private isAnalyzing = false;
	private isImporting = false;

	private readonly defaultDeck: string;
	private ankiSettings: AnkiSettingsSection | null = null;
	private imageUpload: ImageUploadSection | null = null;
	private readonly defaultModel: string;

	private readonly onSelectionChange?: (
		deckName: string,
		modelName: string,
	) => Promise<void>;

	private previewContainer: HTMLDivElement | null = null;
	private resultsContainer: HTMLDivElement | null = null;
	private statusContainer: HTMLDivElement | null = null;
	private analyzeButton: HTMLButtonElement | null = null;
	private vocabularyEditor: VocabularyEditor | null = null;

	constructor(
		app: App,
		apiKey: string,
		defaultDeck: string,
		defaultModel: string,
		onSelectionChange?: (
			deckName: string,
			modelName: string,
		) => Promise<void>,
	) {
		super(app);

		this.apiKey = apiKey;
		this.defaultDeck = defaultDeck;
		this.defaultModel = defaultModel;
		this.onSelectionChange = onSelectionChange;
	}

	onOpen(): void {
		const { contentEl } = this;

		contentEl.empty();
		contentEl.addClass('deutsch-assistant-modal');

		contentEl.createEl('h2', {
			text: 'Deutsch Assistant',
		});

		contentEl.createEl('p', {
			text: 'Import German vocabulary from book pages.',
			cls: 'deutsch-assistant-description',
		});

		this.createAnkiSection(contentEl);

		this.createImageUploadSection(contentEl);

		this.statusContainer = contentEl.createDiv({
			cls: 'deutsch-assistant-status',
		});

		this.resultsContainer = contentEl.createDiv({
			cls: 'deutsch-assistant-results',
		});

		this.vocabularyEditor = new VocabularyEditor(this.resultsContainer, {
			onChange: (words) => {
				this.recognizedWords = words;
			},

			onImport: () => {
				void this.importToAnki();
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
	}

	private createImageUploadSection(container: HTMLElement): void {
		this.imageUpload = new ImageUploadSection(container, {
			onFileSelected: (file) => {
				this.selectedFile = file;

				this.recognizedWords = [];
				this.vocabularyEditor?.setWords([]);

				if (this.analyzeButton) {
					this.analyzeButton.disabled = !file;
				}
			},

			onStatus: (message, type) => {
				this.showStatus(message, type);
			},
		});

		this.imageUpload.render();
	}

	private createAnkiSection(container: HTMLElement): void {
		this.ankiSettings = new AnkiSettingsSection(
			container,
			this.defaultDeck,
			this.defaultModel,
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
			const words = await GeminiService.analyzeImage(
				this.selectedFile,
				this.apiKey,
			);

			this.recognizedWords = words;
			this.vocabularyEditor?.setWords(words);

			this.showStatus(
				`Analysis complete. Found ${words.length} word(s).`,
				'success',
			);
		} catch (error) {
			console.error('Deutsch Assistant: Gemini analysis failed', error);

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
			);

			this.showStatus(
				`Anki import complete: ${result.added} added, ${result.failed} skipped.`,
				result.added > 0 ? 'success' : 'error',
			);

			console.log('Deutsch Assistant: Anki import result', result);
		} catch (error) {
			console.error('Deutsch Assistant: Anki import failed', error);

			const message =
				error instanceof Error ? error.message : 'Unknown Anki error.';

			this.showStatus(`Anki import failed: ${message}`, 'error');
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

		this.imageUpload = null;
		this.vocabularyEditor = null;
		this.ankiSettings = null;

		this.contentEl.empty();
	}
}
