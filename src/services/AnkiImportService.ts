import { AnkiService } from './AnkiService';
import type { AnkiNote, AnkiNoteInfo } from './AnkiService';
import type { RecognizedWord } from './GeminiService';
import type {
	FieldMapping,
	VocabularyField,
} from '../ui/components/AnkiSettingsSection';

export interface UpdateWordsResult {
	updated: number;
	notFound: number;
	ambiguous: number;
	failed: number;
	updatedNoteIds: number[];
}

export class AnkiImportService {
	static async importWords(
		words: RecognizedWord[],
		deckName: string,
		modelName: string,
		modelFields: string[],
		fieldMapping: FieldMapping,
	): Promise<{
		added: number;
		failed: number;
		noteIds: number[];
	}> {
		if (words.length === 0) {
			throw new Error('There are no words to import.');
		}

		if (!deckName) {
			throw new Error('Please select an Anki deck.');
		}

		if (!modelName) {
			throw new Error('Please select an Anki note type.');
		}

		this.validateMapping(modelFields, fieldMapping);
		this.validateWords(words);

		const notes = this.prepareNotes(
			words,
			deckName,
			modelName,
			modelFields,
			fieldMapping,
		);

		return AnkiService.importNotes(notes);
	}

	/**
	 * Updates existing notes in the selected deck.
	 * Notes are matched by an exact lemma value.
	 */
	static async updateWords(
		words: RecognizedWord[],
		deckName: string,
		modelName: string,
		modelFields: string[],
		fieldMapping: FieldMapping,
	): Promise<UpdateWordsResult> {
		if (words.length === 0) {
			throw new Error('There are no words to update.');
		}

		if (!deckName) {
			throw new Error('Please select an Anki deck.');
		}

		if (!modelName) {
			throw new Error('Please select an Anki note type.');
		}

		this.validateMapping(modelFields, fieldMapping);
		this.validateWords(words);

		const lemmaField = Object.entries(fieldMapping).find(
			([ankiField, source]) =>
				modelFields.includes(ankiField) && source === 'lemma',
		)?.[0];

		if (!lemmaField) {
			throw new Error(
				'Please map an Anki field to Lemma before updating cards.',
			);
		}

		const query = `deck:"${this.escapeSearchValue(deckName)}"`;

		const noteIds = await AnkiService.findNotes(query);
		const allNotes = await AnkiService.getNotesInfo(noteIds);

		const deckNotes = allNotes.filter(
			(note) => note.modelName === modelName,
		);

		const result: UpdateWordsResult = {
			updated: 0,
			notFound: 0,
			ambiguous: 0,
			failed: 0,
			updatedNoteIds: [],
		};

		for (const word of words) {
			const lemma = this.normalizeValue(word.lemma);

			const matches = deckNotes.filter((note) => {
				const existingValue = note.fields[lemmaField]?.value ?? '';

				return this.normalizeValue(existingValue) === lemma;
			});

			if (matches.length === 0) {
				result.notFound++;
				continue;
			}

			if (matches.length > 1) {
				result.ambiguous++;
				continue;
			}

			const note = matches[0];
			if (!note) {
				result.notFound++;
				continue;
			}

			const fields = this.prepareUpdateFields(
				word,
				modelFields,
				fieldMapping,
				note,
			);

			if (Object.keys(fields).length === 0) {
				result.notFound++;
				continue;
			}

			try {
				await AnkiService.updateNoteFields(note.noteId, fields);

				result.updated++;
				result.updatedNoteIds.push(note.noteId);

				// Keep the local copy in sync in case the same note
				// is encountered again in the current operation.
				for (const [field, value] of Object.entries(fields)) {
					if (note.fields[field]) {
						note.fields[field].value = value;
					}
				}
			} catch (error) {
				console.error(
					`Failed to update Anki note ${note.noteId}:`,
					error,
				);

				result.failed++;
			}
		}

		return result;
	}

	private static prepareUpdateFields(
		word: RecognizedWord,
		modelFields: string[],
		fieldMapping: FieldMapping,
		note: AnkiNoteInfo,
	): Record<string, string> {
		const fields: Record<string, string> = {};

		for (const [ankiField, source] of Object.entries(fieldMapping)) {
			if (!modelFields.includes(ankiField) || source === 'none') {
				continue;
			}

			const value = this.getWordValue(word, source);

			// Never overwrite existing Anki data with an empty value.
			if (value === null || !value.trim()) {
				continue;
			}

			const existingValue = note.fields[ankiField]?.value ?? '';

			if (existingValue.trim() === value.trim()) {
				continue;
			}

			fields[ankiField] = value;
		}

		return fields;
	}

	private static escapeSearchValue(value: string): string {
		return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
	}

	private static normalizeValue(value: string): string {
		return value
			.replace(/<[^>]*>/g, '')
			.replace(/&nbsp;/gi, ' ')
			.replace(/&amp;/gi, '&')
			.replace(/&quot;/gi, '"')
			.replace(/&#39;/gi, "'")
			.replace(/&lt;/gi, '<')
			.replace(/&gt;/gi, '>')
			.trim()
			.toLocaleLowerCase();
	}

	private static validateMapping(
		modelFields: string[],
		fieldMapping: FieldMapping,
	): void {
		if (modelFields.length === 0) {
			throw new Error('The selected note type has no available fields.');
		}

		const mappedFields = Object.entries(fieldMapping)
			.filter(
				([field, source]) =>
					modelFields.includes(field) && source !== 'none',
			)
			.map(([, source]) => source);

		if (!mappedFields.includes('lemma')) {
			throw new Error('Please map at least one Anki field to Lemma.');
		}

		if (!mappedFields.includes('translation')) {
			throw new Error(
				'Please map at least one Anki field to Translation.',
			);
		}
	}

	private static validateWords(words: RecognizedWord[]): void {
		const invalidWords = words
			.map((word, index) => ({
				index: index + 1,
				missingLemma: !word.lemma.trim(),
				missingTranslation: !word.translation.trim(),
			}))
			.filter((word) => word.missingLemma || word.missingTranslation);

		if (invalidWords.length === 0) {
			return;
		}

		const details = invalidWords
			.map((word) => {
				const missing = [
					word.missingLemma ? 'Lemma' : '',
					word.missingTranslation ? 'Translation' : '',
				]
					.filter(Boolean)
					.join(' and ');

				return `Word ${word.index}: missing ${missing}`;
			})
			.join('; ');

		throw new Error(
			`Please complete required fields before importing. ${details}`,
		);
	}

	private static prepareNotes(
		words: RecognizedWord[],
		deckName: string,
		modelName: string,
		modelFields: string[],
		fieldMapping: FieldMapping,
	): AnkiNote[] {
		return words.map((word) => {
			const fields: Record<string, string> = {};

			for (const field of modelFields) {
				fields[field] = '';
			}

			for (const [ankiField, source] of Object.entries(fieldMapping)) {
				if (!modelFields.includes(ankiField)) {
					continue;
				}

				const value = this.getWordValue(word, source);

				if (value !== null) {
					fields[ankiField] = value;
				}
			}

			return {
				deckName,
				modelName,
				fields,
				tags: ['deutsch-assistant'],
			};
		});
	}

	private static getWordValue(
		word: RecognizedWord,
		source: VocabularyField,
	): string | null {
		switch (source) {
			case 'lemma':
				return word.lemma.trim();

			case 'original':
				return word.original.trim();

			case 'forms':
				return word.forms.trim();

			case 'partOfSpeech':
				return word.partOfSpeech.trim();

			case 'translation':
				return word.translation.trim();

			case 'context':
				return word.context.trim();

			case 'none':
				return null;
		}
	}
}
