
import { Notice, Plugin } from 'obsidian';

import { DeutschAssistantModal } from './ui/modals';
import { DeutschAssistantSettingsTab } from './settings/SettingsTab';
import { AnkiService } from './services/AnkiService';

import {
	DEFAULT_TRANSLATION_LANGUAGE,
	getTranslationLanguage,
} from './components/TranslationLanguageSelector';

import type { BookInfo } from './services/BookLibraryService';
import type { FieldMapping } from './ui/components/types';

export interface DeutschAssistantSettings {
	defaultDeck: string;
	defaultModel: string;
	geminiApiKey: string;
	fieldMappings: Record<string, FieldMapping>;
	expressionFieldMappings: Record<string, FieldMapping>;
	selectedBookPath: string | null;
	translationLanguage: string;
}

const DEFAULT_SETTINGS: DeutschAssistantSettings = {
	defaultDeck: '',
	defaultModel: '',
	geminiApiKey: '',
	fieldMappings: {},
	expressionFieldMappings: {},
	selectedBookPath: null,
	translationLanguage: DEFAULT_TRANSLATION_LANGUAGE,
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default class DeutschAssistantPlugin extends Plugin {
	settings: DeutschAssistantSettings = { ...DEFAULT_SETTINGS };

	async onload(): Promise<void> {
		await this.loadSettings();

		this.addRibbonIcon('languages', 'Open assistant', () =>
			this.openAssistant(),
		);

		this.addCommand({
			id: 'open-assistant',
			name: 'Open assistant',
			callback: () => this.openAssistant(),
		});

		this.addCommand({
			id: 'test-anki-connection',
			name: 'Test Anki connection',
			callback: async () => {
				try {
					const decks = await AnkiService.getDeckNames();
					const models = await AnkiService.getModelNames();

					new Notice(
						`Connected to AnkiConnect! Found ${decks.length} decks and ${models.length} note types.`,
					);
				} catch (error) {
					new Notice(
						error instanceof Error
							? error.message
							: 'Anki connection failed.',
					);
				}
			},
		});

		this.addSettingTab(new DeutschAssistantSettingsTab(this.app, this));
	}

	private openAssistant(): void {
		new DeutschAssistantModal(
			this.app,
			this.settings.geminiApiKey,
			this.settings.defaultDeck,
			this.settings.defaultModel,
			this.settings.fieldMappings,
			this.settings.expressionFieldMappings,
			this.settings.selectedBookPath,
			this.settings.translationLanguage,

			async (
				deckName: string,
				modelName: string,
				fieldMappings: Record<string, FieldMapping>,
				expressionFieldMappings: Record<string, FieldMapping>,
			): Promise<void> => {
				this.settings.defaultDeck = deckName;
				this.settings.defaultModel = modelName;
				this.settings.fieldMappings = fieldMappings;
				this.settings.expressionFieldMappings =
					expressionFieldMappings;

				await this.saveSettings();
			},

			async (book: BookInfo): Promise<void> => {
				this.settings.selectedBookPath = book.path;

				await this.saveSettings();
			},

			async (languageCode: string): Promise<void> => {
				this.settings.translationLanguage = languageCode;

				await this.saveSettings();
			},
		).open();
	}

	async loadSettings(): Promise<void> {
		const savedData: unknown = await this.loadData();
		const savedSettings = isRecord(savedData) ? savedData : {};

		const fieldMappings = isRecord(savedSettings.fieldMappings)
			? (savedSettings.fieldMappings as Record<string, FieldMapping>)
			: {};

		const expressionFieldMappings = isRecord(
			savedSettings.expressionFieldMappings,
		)
			? (savedSettings.expressionFieldMappings as Record<
					string,
					FieldMapping
				>)
			: {};

		const selectedBookPath =
			typeof savedSettings.selectedBookPath === 'string'
				? savedSettings.selectedBookPath
				: null;

		const translationLanguage =
			typeof savedSettings.translationLanguage === 'string'
				? savedSettings.translationLanguage
				: undefined;

		this.settings = {
			defaultDeck:
				typeof savedSettings.defaultDeck === 'string'
					? savedSettings.defaultDeck
					: DEFAULT_SETTINGS.defaultDeck,

			defaultModel:
				typeof savedSettings.defaultModel === 'string'
					? savedSettings.defaultModel
					: DEFAULT_SETTINGS.defaultModel,

			geminiApiKey:
				typeof savedSettings.geminiApiKey === 'string'
					? savedSettings.geminiApiKey
					: DEFAULT_SETTINGS.geminiApiKey,

			fieldMappings,
			expressionFieldMappings,
			selectedBookPath,
			translationLanguage:
				getTranslationLanguage(translationLanguage).code,
		};
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
