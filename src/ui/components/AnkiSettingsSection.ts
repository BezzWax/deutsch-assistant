
import { AnkiService } from '../../services/AnkiService';

import {
	DEFAULT_EXPRESSION_FIELD_MAPPING,
	DEFAULT_FIELD_MAPPING,
	EXPRESSION_FIELD_OPTIONS,
	FIELD_OPTIONS,
} from './contstants';

import type {
	AnkiSelection,
	FieldMapping,
	SelectionChangeCallback,
	StatusCallback,
	VocabularyField,
} from './types';

type MappingTab = 'words' | 'expressions';

export class AnkiSettingsSection {
	private readonly container: HTMLElement;
	private readonly defaultDeck: string;
	private readonly defaultModel: string;
	private readonly showStatus: StatusCallback;
	private readonly onSelectionChange?: SelectionChangeCallback;

	private readonly savedFieldMappings: Record<string, FieldMapping>;
	private readonly savedExpressionFieldMappings: Record<string, FieldMapping>;

	private deckSelect: HTMLSelectElement | null = null;
	private modelSelect: HTMLSelectElement | null = null;
	private modelFieldsContainer: HTMLDivElement | null = null;

	private mappingStatusContainer: HTMLParagraphElement | null = null;
	private expressionMappingStatusContainer: HTMLParagraphElement | null =
		null;

	private selectedDeckName = '';
	private selectedModelName = '';
	private selectedModelFields: string[] = [];

	private fieldMapping: FieldMapping = {};
	private expressionFieldMapping: FieldMapping = {};

	private activeMappingTab: MappingTab = 'words';

	constructor(
		container: HTMLElement,
		defaultDeck: string,
		defaultModel: string,
		savedFieldMappings: Record<string, FieldMapping>,
		savedExpressionFieldMappings: Record<string, FieldMapping>,
		showStatus: StatusCallback,
		onSelectionChange?: SelectionChangeCallback,
	) {
		this.container = container;
		this.defaultDeck = defaultDeck;
		this.defaultModel = defaultModel;
		this.savedFieldMappings = { ...savedFieldMappings };
		this.savedExpressionFieldMappings = {
			...savedExpressionFieldMappings,
		};
		this.showStatus = showStatus;
		this.onSelectionChange = onSelectionChange;
	}

	render(): void {
		const details = this.container.createEl('details', {
			cls: 'deutsch-assistant-anki-details',
		});

		details.open = false;

		const summary = details.createEl('summary', {
			cls: 'deutsch-assistant-anki-summary',
		});

		const summaryContent = summary.createDiv({
			cls: 'deutsch-assistant-anki-summary-content',
		});

		summaryContent.createSpan({
			text: 'Anki settings',
			cls: 'deutsch-assistant-anki-summary-title',
		});

		summaryContent.createSpan({
			text: 'Configure deck, note type and field mapping',
			cls: 'deutsch-assistant-anki-summary-description',
		});

		const section = details.createDiv({
			cls: 'deutsch-assistant-anki-section',
		});

		section.createEl('h3', {
			text: 'Anki destination',
		});

		this.createDeckSelector(section);
		this.createModelSelector(section);

		this.modelFieldsContainer = section.createDiv({
			cls: 'deutsch-assistant-model-fields',
		});
	}

	private createDeckSelector(container: HTMLElement): void {
		container.createEl('label', {
			text: 'Anki Deck',
		});

		this.deckSelect = container.createEl('select', {
			cls: 'deutsch-assistant-select',
		});

		this.deckSelect.addEventListener('change', () => {
			this.selectedDeckName = this.deckSelect?.value ?? '';
			this.notifySelectionChange();
		});
	}

	private createModelSelector(container: HTMLElement): void {
		container.createEl('label', {
			text: 'Note Type',
		});

		this.modelSelect = container.createEl('select', {
			cls: 'deutsch-assistant-select',
		});

		this.modelSelect.addEventListener('change', () => {
			this.selectedModelName = this.modelSelect?.value ?? '';
			this.notifySelectionChange();

			void this.loadModelFields();
		});
	}

	async load(): Promise<void> {
		try {
			this.showStatus('Connecting to Anki...', 'success');

			const [decks, models] = await Promise.all([
				AnkiService.getDeckNames(),
				AnkiService.getModelNames(),
			]);

			if (!this.deckSelect || !this.modelSelect) {
				return;
			}

			this.populateDecks(decks);
			this.populateModels(models);

			if (models.includes(this.defaultModel)) {
				this.selectedModelName = this.defaultModel;
				this.modelSelect.value = this.defaultModel;

				await this.loadModelFields();
			}

			this.showStatus(
				`Connected to Anki. Found ${decks.length} decks and ${models.length} note types.`,
				'success',
			);

			this.notifySelectionChange();
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'Unknown Anki error.';

			this.showStatus(`Could not load Anki options: ${message}`, 'error');
		}
	}

	private populateDecks(decks: string[]): void {
		if (!this.deckSelect) {
			return;
		}

		this.deckSelect.empty();

		const placeholder = this.deckSelect.createEl('option', {
			text: 'Select a deck...',
		});

		placeholder.value = '';

		for (const deck of decks) {
			const option = this.deckSelect.createEl('option', {
				text: deck,
			});

			option.value = deck;
		}

		if (decks.includes(this.defaultDeck)) {
			this.selectedDeckName = this.defaultDeck;
			this.deckSelect.value = this.defaultDeck;
		} else {
			this.selectedDeckName = '';
			this.deckSelect.value = '';
		}
	}

	private populateModels(models: string[]): void {
		if (!this.modelSelect) {
			return;
		}

		this.modelSelect.empty();

		const placeholder = this.modelSelect.createEl('option', {
			text: 'Select a note type...',
		});

		placeholder.value = '';

		for (const model of models) {
			const option = this.modelSelect.createEl('option', {
				text: model,
			});

			option.value = model;
		}

		this.selectedModelName = '';
		this.selectedModelFields = [];
		this.fieldMapping = {};
		this.expressionFieldMapping = {};

		this.modelSelect.value = '';

		this.modelFieldsContainer?.empty();
	}

	private async loadModelFields(): Promise<void> {
		const modelName = this.selectedModelName;

		if (!modelName || !this.modelFieldsContainer) {
			this.selectedModelFields = [];
			this.fieldMapping = {};
			this.expressionFieldMapping = {};

			this.mappingStatusContainer = null;
			this.expressionMappingStatusContainer = null;

			this.modelFieldsContainer?.empty();

			return;
		}

		try {
			this.modelFieldsContainer.empty();
			this.modelFieldsContainer.setText('Loading note type fields...');

			const fields = await AnkiService.getModelFieldNames(modelName);

			if (this.selectedModelName !== modelName) {
				return;
			}

			this.selectedModelFields = fields;

			this.initializeFieldMapping();
			this.renderModelFields();
			this.notifySelectionChange();
		} catch {
			if (this.selectedModelName !== modelName) {
				return;
			}

			this.selectedModelFields = [];
			this.fieldMapping = {};
			this.expressionFieldMapping = {};

			this.mappingStatusContainer = null;
			this.expressionMappingStatusContainer = null;

			this.modelFieldsContainer.empty();

			this.modelFieldsContainer.setText(
				'Could not load fields for this note type.',
			);
		}
	}

	private initializeFieldMapping(): void {
		const savedMapping =
			this.savedFieldMappings[this.selectedModelName] ?? {};

		const mapping: FieldMapping = {};

		for (const field of this.selectedModelFields) {
			const savedValue = savedMapping[field];

			const validSavedValue = FIELD_OPTIONS.find(
				(option) => option.value === savedValue,
			)?.value;

			mapping[field] =
				validSavedValue ?? DEFAULT_FIELD_MAPPING[field] ?? 'none';
		}

		this.fieldMapping = mapping;

		const savedExpressionMapping =
			this.savedExpressionFieldMappings[this.selectedModelName] ?? {};

		const expressionMapping: FieldMapping = {};

		for (const field of this.selectedModelFields) {
			const savedValue = savedExpressionMapping[field];

			const validSavedValue = EXPRESSION_FIELD_OPTIONS.find(
				(option) => option.value === savedValue,
			)?.value;

			expressionMapping[field] =
				validSavedValue ??
				DEFAULT_EXPRESSION_FIELD_MAPPING[field] ??
				'none';
		}

		this.expressionFieldMapping = expressionMapping;
	}

	private renderModelFields(): void {
		if (!this.modelFieldsContainer) {
			return;
		}

		const container = this.modelFieldsContainer;
		container.empty();

		this.mappingStatusContainer = null;
		this.expressionMappingStatusContainer = null;

		// Tabs
		const tabsContainer = container.createDiv({
			cls: 'deutsch-assistant-mapping-tabs',
		});

		const wordsButton = tabsContainer.createEl('button', {
			text: 'Words',
			cls: 'deutsch-assistant-mapping-tab',
		});

		wordsButton.type = 'button';

		const expressionsButton = tabsContainer.createEl('button', {
			text: 'Expressions',
			cls: 'deutsch-assistant-mapping-tab',
		});

		expressionsButton.type = 'button';

		const updateTabs = (): void => {
			const wordsActive = this.activeMappingTab === 'words';

			wordsButton.classList.toggle('is-active', wordsActive);
			expressionsButton.classList.toggle('is-active', !wordsActive);

			wordsButton.setAttribute(
				'aria-pressed',
				String(wordsActive),
			);

			expressionsButton.setAttribute(
				'aria-pressed',
				String(!wordsActive),
			);
		};

		wordsButton.addEventListener('click', () => {
			this.activeMappingTab = 'words';
			updateTabs();
			this.renderActiveMapping();
		});

		expressionsButton.addEventListener('click', () => {
			this.activeMappingTab = 'expressions';
			updateTabs();
			this.renderActiveMapping();
		});

		updateTabs();

		// Mapping content
		this.renderActiveMapping();
	}

	private renderActiveMapping(): void {
		if (!this.modelFieldsContainer) {
			return;
		}

		const existingContent = this.modelFieldsContainer.querySelector(
			'.deutsch-assistant-mapping-content',
		);

		existingContent?.remove();

		this.mappingStatusContainer = null;
		this.expressionMappingStatusContainer = null;

		const content = this.modelFieldsContainer.createDiv({
			cls: 'deutsch-assistant-mapping-content',
		});

		if (this.activeMappingTab === 'words') {
			this.renderWordMapping(content);
		} else {
			this.renderExpressionMapping(content);
		}
	}

	private renderWordMapping(container: HTMLElement): void {
		container.createEl('h4', {
			text: 'Vocabulary Field Mapping',
		});

		container.createEl('p', {
			text: 'Choose which vocabulary data should be saved to each Anki field.',
			cls: 'deutsch-assistant-field-mapping-description',
		});

		const mappingContainer = container.createDiv({
			cls: 'deutsch-assistant-field-mapping',
		});

		for (const field of this.selectedModelFields) {
			const row = mappingContainer.createDiv({
				cls: 'deutsch-assistant-field-mapping-row',
			});

			row.createEl('label', {
				text: field,
				cls: 'deutsch-assistant-field-mapping-label',
			});

			const select = row.createEl('select', {
				cls: 'deutsch-assistant-select deutsch-assistant-field-mapping-select',
			});

			for (const optionData of FIELD_OPTIONS) {
				const option = select.createEl('option', {
					text: optionData.label,
				});

				option.value = optionData.value;
			}

			select.value = this.fieldMapping[field] ?? 'none';

			select.addEventListener('change', () => {
				this.fieldMapping[field] = select.value as VocabularyField;

				this.saveCurrentMapping();
				this.updateMappingStatus();
			});
		}

		this.mappingStatusContainer = container.createEl('p');
		this.updateMappingStatus();

		container.createEl('p', {
			text: 'You can leave fields unused or assign the same vocabulary data to multiple fields.',
			cls: 'deutsch-assistant-field-mapping-hint',
		});
	}

	private renderExpressionMapping(container: HTMLElement): void {
		container.createEl('h4', {
			text: 'Expression Field Mapping',
		});

		container.createEl('p', {
			text: 'Choose which expression data should be saved to each Anki field.',
			cls: 'deutsch-assistant-field-mapping-description',
		});

		const mappingContainer = container.createDiv({
			cls: 'deutsch-assistant-field-mapping',
		});

		for (const field of this.selectedModelFields) {
			const row = mappingContainer.createDiv({
				cls: 'deutsch-assistant-field-mapping-row',
			});

			row.createEl('label', {
				text: field,
				cls: 'deutsch-assistant-field-mapping-label',
			});

			const select = row.createEl('select', {
				cls: 'deutsch-assistant-select deutsch-assistant-field-mapping-select',
			});

			for (const optionData of EXPRESSION_FIELD_OPTIONS) {
				const option = select.createEl('option', {
					text: optionData.label,
				});

				option.value = optionData.value;
			}

			select.value = this.expressionFieldMapping[field] ?? 'none';

			select.addEventListener('change', () => {
				this.expressionFieldMapping[field] =
					select.value as VocabularyField;

				this.saveCurrentExpressionMapping();
				this.updateExpressionMappingStatus();
			});
		}

		this.expressionMappingStatusContainer = container.createEl('p');
		this.updateExpressionMappingStatus();

		container.createEl('p', {
			text: 'You can leave fields unused or assign the same expression data to multiple fields.',
			cls: 'deutsch-assistant-field-mapping-hint',
		});
	}

	private updateMappingStatus(): void {
		if (!this.mappingStatusContainer) {
			return;
		}

		const values = Object.values(this.fieldMapping);
		const missing: string[] = [];

		if (!values.includes('lemma')) {
			missing.push('Lemma');
		}

		if (!values.includes('translation')) {
			missing.push('Translation');
		}

		this.mappingStatusContainer.empty();

		if (missing.length === 0) {
			this.mappingStatusContainer.setText(
				'Vocabulary field mapping is ready.',
			);

			this.mappingStatusContainer.className =
				'deutsch-assistant-status-success';

			return;
		}

		this.mappingStatusContainer.setText(
			`For word import, map at least one field to ${missing.join(' and ')}.`,
		);

		this.mappingStatusContainer.className =
			'deutsch-assistant-status-error';
	}

	private updateExpressionMappingStatus(): void {
		if (!this.expressionMappingStatusContainer) {
			return;
		}

		const values = Object.values(this.expressionFieldMapping);
		const missing: string[] = [];

		if (!values.includes('expression')) {
			missing.push('Expression');
		}

		if (!values.includes('translation')) {
			missing.push('Translation');
		}

		this.expressionMappingStatusContainer.empty();

		if (missing.length === 0) {
			this.expressionMappingStatusContainer.setText(
				'Expression field mapping is ready.',
			);

			this.expressionMappingStatusContainer.className =
				'deutsch-assistant-status-success';

			return;
		}

		this.expressionMappingStatusContainer.setText(
			`For expression import, map at least one field to ${missing.join(' and ')}.`,
		);

		this.expressionMappingStatusContainer.className =
			'deutsch-assistant-status-error';
	}

	private saveCurrentMapping(): void {
		if (!this.selectedModelName) {
			return;
		}

		this.savedFieldMappings[this.selectedModelName] = {
			...this.fieldMapping,
		};

		this.notifySelectionChange();
	}

	private saveCurrentExpressionMapping(): void {
		if (!this.selectedModelName) {
			return;
		}

		this.savedExpressionFieldMappings[this.selectedModelName] = {
			...this.expressionFieldMapping,
		};

		this.notifySelectionChange();
	}

	private notifySelectionChange(): void {
		if (!this.onSelectionChange) {
			return;
		}

		void this.onSelectionChange(
			this.selectedDeckName,
			this.selectedModelName,
			{ ...this.savedFieldMappings },
			{ ...this.savedExpressionFieldMappings },
		).catch(() => {});
	}

	getSelection(): AnkiSelection {
		return {
			deckName: this.selectedDeckName,
			modelName: this.selectedModelName,
			modelFields: [...this.selectedModelFields],
			fieldMapping: { ...this.fieldMapping },
			expressionFieldMapping: { ...this.expressionFieldMapping },
		};
	}
}
