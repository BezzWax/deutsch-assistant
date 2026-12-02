
import type { RecognizedWord } from '../../services/GeminiService';

type EditableWordField = Exclude<keyof RecognizedWord, 'confidence'>;

interface VocabularyEditorCallbacks {
	onChange: (words: RecognizedWord[]) => void;
	onImport: () => void;
	onUpdate: () => void;
}

export class VocabularyEditor {
	private readonly container: HTMLElement;
	private readonly callbacks: VocabularyEditorCallbacks;

	private words: RecognizedWord[] = [];
	private isImporting = false;
	private isUpdating = false;

	constructor(container: HTMLElement, callbacks: VocabularyEditorCallbacks) {
		this.container = container;
		this.callbacks = callbacks;
	}

	/**
	 * Replaces the current vocabulary list.
	 */
	setWords(words: RecognizedWord[]): void {
		this.words = [...words];
		this.render();
	}

	/**
	 * Returns the current vocabulary list.
	 */
	getWords(): RecognizedWord[] {
		return this.words;
	}

	/**
	 * Updates the import button state.
	 */
	setImporting(isImporting: boolean): void {
		this.isImporting = isImporting;
		this.render();
	}

	/**
	 * Updates the existing cards button state.
	 */
	setUpdating(isUpdating: boolean): void {
		this.isUpdating = isUpdating;
		this.render();
	}

	private render(): void {
		this.container.empty();

		const header = this.container.createDiv({
			cls: 'deutsch-assistant-results-header',
		});

		header.createEl('h3', {
			text: `Vocabulary editor (${this.words.length})`,
		});

		const actions = header.createDiv({
			cls: 'deutsch-assistant-editor-actions',
		});

		const isBusy = this.isImporting || this.isUpdating;
		const hasWords = this.words.length > 0;

		const addButton = actions.createEl('button', {
			text: '+ Add word',
		});

		addButton.disabled = isBusy;

		addButton.addEventListener('click', () => {
			this.addWord();
		});

		const importButton = actions.createEl('button', {
			text: this.isImporting ? 'Importing...' : 'Import to Anki',
			cls: 'mod-cta',
		});

		importButton.disabled = !hasWords || isBusy;

		importButton.addEventListener('click', () => {
			if (!isBusy && hasWords) {
				this.callbacks.onImport();
			}
		});

		const updateButton = actions.createEl('button', {
			text: this.isUpdating ? 'Updating...' : 'Update existing',
			cls: 'deutsch-assistant-update-button',
		});

		updateButton.disabled = !hasWords || isBusy;

		updateButton.addEventListener('click', () => {
			if (!isBusy && hasWords) {
				this.callbacks.onUpdate();
			}
		});

		if (this.words.length === 0) {
			this.container.createEl('p', {
				text: 'No words recognized. You can add a word manually.',
				cls: 'deutsch-assistant-muted',
			});

			return;
		}

		this.words.forEach((word, index) => {
			this.renderWord(word, index);
		});
	}

	private renderWord(word: RecognizedWord, index: number): void {
		const card = this.container.createDiv({
			cls: 'deutsch-assistant-word-card',
		});

		const heading = card.createDiv({
			cls: 'deutsch-assistant-word-heading',
		});

		heading.createEl('strong', {
			text: `Word ${index + 1}`,
		});

		const removeButton = heading.createEl('button', {
			text: 'Remove',
			cls: 'deutsch-assistant-remove-word',
		});

		removeButton.addEventListener('click', () => {
			this.removeWord(index);
		});

		this.createEditableField(card, index, 'original', 'Original word');

		this.createEditableField(card, index, 'lemma', 'Lemma');

		this.createEditableField(card, index, 'partOfSpeech', 'Part of speech');

		this.createEditableField(card, index, 'forms', 'Grammatical forms');

		this.createEditableField(card, index, 'translation', 'Translation');

		this.createEditableField(card, index, 'context', 'Context', true);

		const confidence = Math.round(word.confidence * 100);

		card.createEl('div', {
			text:
				word.confidence === 0
					? 'Manual entry'
					: `AI confidence: ${confidence}%`,
			cls: 'deutsch-assistant-word-confidence',
		});
	}

	private createEditableField(
		container: HTMLElement,
		wordIndex: number,
		field: EditableWordField,
		label: string,
		multiline = false,
	): void {
		const wrapper = container.createDiv({
			cls: 'deutsch-assistant-editor-field',
		});

		wrapper.createEl('label', {
			text: label,
		});

		const input = multiline
			? document.createElement('textarea')
			: document.createElement('input');

		input.className = 'deutsch-assistant-editor-input';

		input.value = this.words[wordIndex]?.[field] ?? '';

		if (input instanceof HTMLTextAreaElement) {
			input.rows = 3;
		}

		input.addEventListener('input', () => {
			const currentWord = this.words[wordIndex];

			if (!currentWord) {
				return;
			}

			currentWord[field] = input.value;

			this.notifyChange();
		});

		wrapper.appendChild(input);
	}

	private addWord(): void {
		this.words.push({
			original: '',
			lemma: '',
			partOfSpeech: '',
			forms: '',
			translation: '',
			context: '',
			confidence: 0,
		});

		this.notifyChange();
		this.render();
	}

	private removeWord(index: number): void {
		this.words.splice(index, 1);

		this.notifyChange();
		this.render();
	}

	private notifyChange(): void {
		this.callbacks.onChange(this.words);
	}
}
