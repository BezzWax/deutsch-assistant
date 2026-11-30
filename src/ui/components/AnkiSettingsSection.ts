import { AnkiService } from '../../services/AnkiService';

export interface AnkiSelection {
	deckName: string;
	modelName: string;
	modelFields: string[];
}

type StatusType = 'success' | 'error';

type StatusCallback = (message: string, type: StatusType) => void;

type SelectionChangeCallback = (
	deckName: string,
	modelName: string,
) => Promise<void>;

export class AnkiSettingsSection {
	private readonly container: HTMLElement;
	private readonly defaultDeck: string;
	private readonly defaultModel: string;
	private readonly onSelectionChange?: SelectionChangeCallback;
	private readonly showStatus: StatusCallback;

	private deckSelect: HTMLSelectElement | null = null;
	private modelSelect: HTMLSelectElement | null = null;
	private modelFieldsContainer: HTMLDivElement | null = null;

	private selectedDeckName = '';
	private selectedModelName = '';
	private selectedModelFields: string[] = [];

	constructor(
		container: HTMLElement,
		defaultDeck: string,
		defaultModel: string,
		showStatus: StatusCallback,
		onSelectionChange?: SelectionChangeCallback,
	) {
		this.container = container;
		this.defaultDeck = defaultDeck;
		this.defaultModel = defaultModel;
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

		summaryContent.createEl('span', {
			text: 'Anki settings',
			cls: 'deutsch-assistant-anki-summary-title',
		});

		summaryContent.createEl('span', {
			text: 'Configure deck, note type and field compatibility',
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

			// Restore the previously selected note type.
			if (models.includes(this.defaultModel)) {
				this.selectedModelName = this.defaultModel;
				this.modelSelect.value = this.defaultModel;
				await this.loadModelFields();
			}

			this.showStatus(
				`Connected to Anki. Found ${decks.length} decks and ${models.length} note types.`,
				'success',
			);
		} catch (error) {
			console.error(
				'Deutsch Assistant: failed to load Anki options',
				error,
			);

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
		this.modelSelect.value = '';

		this.modelFieldsContainer?.empty();
	}

	private async loadModelFields(): Promise<void> {
		const modelName = this.selectedModelName;

		if (!modelName || !this.modelFieldsContainer) {
			this.selectedModelFields = [];
			this.modelFieldsContainer?.empty();
			return;
		}

		try {
			this.modelFieldsContainer.empty();
			this.modelFieldsContainer.setText('Loading note type fields...');

			const fields = await AnkiService.getModelFieldNames(modelName);

			// Ignore outdated responses if another model was selected.
			if (this.selectedModelName !== modelName) {
				return;
			}

			this.selectedModelFields = fields;
			this.renderModelFields();
		} catch (error) {
			console.error(
				'Deutsch Assistant: failed to load model fields',
				error,
			);

			if (this.selectedModelName !== modelName) {
				return;
			}

			this.selectedModelFields = [];
			this.modelFieldsContainer.empty();

			this.modelFieldsContainer.setText(
				'Could not load fields for this note type.',
			);
		}
	}

	private renderModelFields(): void {
		if (!this.modelFieldsContainer) {
			return;
		}

		const container = this.modelFieldsContainer;
		container.empty();

		container.createEl('strong', {
			text: 'Available fields:',
		});

		const list = container.createEl('ul');

		for (const field of this.selectedModelFields) {
			list.createEl('li', {
				text: field,
			});
		}

		const hasFront = this.selectedModelFields.includes('Front');
		const hasBack = this.selectedModelFields.includes('Back');

		const compatible = hasFront && hasBack;

		container.createEl('p', {
			text: compatible
				? 'Basic compatibility: supported. Field mapping will be configured next.'
				: 'Partial compatibility: this note type does not contain both "Front" and "Back".',
			cls: compatible
				? 'deutsch-assistant-status-success'
				: 'deutsch-assistant-status-error',
		});
	}

	private notifySelectionChange(): void {
		if (!this.onSelectionChange) {
			return;
		}

		void this.onSelectionChange(
			this.selectedDeckName,
			this.selectedModelName,
		);
	}

	getSelection(): AnkiSelection {
		return {
			deckName: this.selectedDeckName,
			modelName: this.selectedModelName,
			modelFields: [...this.selectedModelFields],
		};
	}
}
