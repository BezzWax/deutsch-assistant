
import type { TranslationLanguage } from '../../components/TranslationLanguageSelector';

export type VocabularyField =
	| 'lemma'
	| 'original'
	| 'forms'
	| 'partOfSpeech'
	| 'translation'
	| 'context'
	| 'expression'
	| 'type'
	| 'meaning'
	| 'grammaticalInfo'
	| 'example'
	| 'none';

export type FieldMapping = Record<string, VocabularyField>;

export interface AnkiSelection {
	deckName: string;
	modelName: string;
	modelFields: string[];
	fieldMapping: FieldMapping;
	expressionFieldMapping: FieldMapping;
}

export type StatusType = 'success' | 'error';

export type StatusCallback = (message: string, type: StatusType) => void;

export type SelectionChangeCallback = (
	deckName: string,
	modelName: string,
	fieldMappings: Record<string, FieldMapping>,
	expressionFieldMappings: Record<string, FieldMapping>,
) => Promise<void>;

export interface BookLibraryCallbacks {
	getSelectedFile: () => File | null;
	onStatus: (message: string, type: StatusType) => void;
	onPageSaved?: () => void;
}

export interface ImageUploadCallbacks {
	onFileSelected: (file: File | null) => void;
	onStatus: (message: string, type: StatusType) => void;
}

export interface TranslationLanguageSelectorCallbacks {
	onChange: (language: TranslationLanguage) => void | Promise<void>;
}
