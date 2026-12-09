
import type {
	RecognizedExpression,
	RecognizedWord,
} from '../../services/GeminiService';

type EditableWordField = Exclude<keyof RecognizedWord, 'confidence'>;

type EditableExpressionField = Exclude<
	keyof RecognizedExpression,
	'confidence'
>;

interface VocabularyEditorCallbacks {
	onChange: (
		words: RecognizedWord[],
		expressions: RecognizedExpression[],
	) => void;
	onImport: () => void;
	onImportExpressions: () => void;
	onUpdate: () => void;
}

export class VocabularyEditor {
	private readonly container: HTMLElement;
	private readonly callbacks: VocabularyEditorCallbacks;

	private words: RecognizedWord[] = [];
	private expressions: RecognizedExpression[] = [];

	private isImporting = false;
	private isUpdating = false;

	constructor(container: HTMLElement, callbacks: VocabularyEditorCallbacks) {
		this.container = container;
		this.callbacks = callbacks;
	}

	setResults(
		words: RecognizedWord[],
		expressions: RecognizedExpression[],
	): void {
		this.words = [...words];
		this.expressions = [...expressions];

		this.render();
	}

	getWords(): RecognizedWord[] {
		return this.words;
	}

	getExpressions(): RecognizedExpression[] {
		return this.expressions;
	}

	setImporting(isImporting: boolean): void {
		this.isImporting = isImporting;
		this.render();
	}

	setUpdating(isUpdating: boolean): void {
		this.isUpdating = isUpdating;
		this.render();
	}

	private render(): void {
		this.container.empty();
		this.container.addClass('deutsch-assistant-results');

		const header = this.container.createDiv({
			cls: 'deutsch-assistant-results-header',
		});

		header.createEl('h3', {
			text: 'Analysis results',
		});

		header.createEl('p', {
			text: `${this.words.length} words · ${this.expressions.length} expressions`,
			cls: 'deutsch-assistant-results-count',
		});

		const actions = this.container.createDiv({
			cls: 'deutsch-assistant-editor-actions',
		});

		const isBusy = this.isImporting || this.isUpdating;
		const hasWords = this.words.length > 0;
		const hasExpressions = this.expressions.length > 0;

		const addWordButton = actions.createEl('button', {
			text: '+ Add word',
			cls: 'deutsch-assistant-add-button',
		});

		addWordButton.disabled = isBusy;

		addWordButton.addEventListener('click', () => {
			this.addWord();
		});

		const addExpressionButton = actions.createEl('button', {
			text: '+ Add expression',
			cls: 'deutsch-assistant-add-button',
		});

		addExpressionButton.disabled = isBusy;

		addExpressionButton.addEventListener('click', () => {
			this.addExpression();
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

		const importExpressionsButton = actions.createEl('button', {
			text: this.isImporting
				? 'Importing...'
				: 'Import expressions to Anki',
			cls: 'deutsch-assistant-expression-import-button',
		});

		importExpressionsButton.disabled = !hasExpressions || isBusy;

		importExpressionsButton.addEventListener('click', () => {
			if (!isBusy && hasExpressions) {
				this.callbacks.onImportExpressions();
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

		if (!hasWords && !hasExpressions) {
			this.container.createEl('p', {
				text: 'No results recognized. You can add words or expressions manually.',
				cls: 'deutsch-assistant-empty-results',
			});

			return;
		}

		if (hasWords) {
			this.renderWordsSection();
		}

		if (hasExpressions) {
			this.renderExpressionsSection();
		}
	}

	private renderWordsSection(): void {
		const section = this.container.createDiv({
			cls: 'deutsch-assistant-results-section',
		});

		section.createEl('h4', {
			text: `Words (${this.words.length})`,
		});

		this.words.forEach((word, index) => {
			this.renderWord(word, index, section);
		});
	}

	private renderExpressionsSection(): void {
		const section = this.container.createDiv({
			cls: 'deutsch-assistant-results-section',
		});

		section.createEl('h4', {
			text: `Expressions (${this.expressions.length})`,
		});

		this.expressions.forEach((expression, index) => {
			this.renderExpression(expression, index, section);
		});
	}

	private renderWord(
		word: RecognizedWord,
		index: number,
		container: HTMLElement,
	): void {
		const card = container.createDiv({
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

		removeButton.disabled = this.isImporting || this.isUpdating;

		removeButton.addEventListener('click', () => {
			this.removeWord(index);
		});

		this.createWordField(card, index, 'original', 'Original word');
		this.createWordField(card, index, 'lemma', 'Lemma');
		this.createWordField(card, index, 'partOfSpeech', 'Part of speech');
		this.createWordField(card, index, 'forms', 'Grammatical forms');
		this.createWordField(card, index, 'translation', 'Translation');
		this.createWordField(card, index, 'context', 'Context', true);

		const confidence = Math.round(word.confidence * 100);

		card.createEl('div', {
			text:
				word.confidence === 0
					? 'Manual entry'
					: `AI confidence: ${confidence}%`,
			cls: 'deutsch-assistant-word-confidence',
		});
	}

	private renderExpression(
		expression: RecognizedExpression,
		index: number,
		container: HTMLElement,
	): void {
		const card = container.createDiv({
			cls: 'deutsch-assistant-word-card deutsch-assistant-expression-card',
		});

		const heading = card.createDiv({
			cls: 'deutsch-assistant-word-heading',
		});

		heading.createEl('strong', {
			text: `Expression ${index + 1}`,
		});

		const removeButton = heading.createEl('button', {
			text: 'Remove',
			cls: 'deutsch-assistant-remove-word',
		});

		removeButton.disabled = this.isImporting || this.isUpdating;

		removeButton.addEventListener('click', () => {
			this.removeExpression(index);
		});

		this.createExpressionField(card, index, 'original', 'Expression');
		this.createExpressionField(card, index, 'type', 'Expression type');
		this.createExpressionField(card, index, 'translation', 'Translation');
		this.createExpressionField(card, index, 'meaning', 'Meaning', true);

		this.createExpressionField(
			card,
			index,
			'grammaticalInfo',
			'Grammatical information',
			true,
		);

		this.createExpressionField(card, index, 'example', 'Example', true);
		this.createExpressionField(card, index, 'context', 'Context', true);

		const confidence = Math.round(expression.confidence * 100);

		card.createEl('div', {
			text:
				expression.confidence === 0
					? 'Manual entry'
					: `AI confidence: ${confidence}%`,
			cls: 'deutsch-assistant-word-confidence',
		});
	}

	private createWordField(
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

		input.disabled = this.isImporting || this.isUpdating;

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

	private createExpressionField(
		container: HTMLElement,
		expressionIndex: number,
		field: EditableExpressionField,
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

		input.value = this.expressions[expressionIndex]?.[field] ?? '';

		if (input instanceof HTMLTextAreaElement) {
			input.rows = 3;
		}

		input.disabled = this.isImporting || this.isUpdating;

		input.addEventListener('input', () => {
			const currentExpression = this.expressions[expressionIndex];

			if (!currentExpression) {
				return;
			}

			currentExpression[field] = input.value;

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

	private addExpression(): void {
		this.expressions.push({
			original: '',
			type: '',
			translation: '',
			meaning: '',
			grammaticalInfo: '',
			example: '',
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

	private removeExpression(index: number): void {
		this.expressions.splice(index, 1);

		this.notifyChange();
		this.render();
	}

	private notifyChange(): void {
		this.callbacks.onChange(this.words, this.expressions);
	}
}
