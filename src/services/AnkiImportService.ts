
import { AnkiService } from './AnkiService';
import type { AnkiNote } from './AnkiService';
import type { RecognizedWord } from './GeminiService';

export class AnkiImportService {
	static async importWords(
		words: RecognizedWord[],
		deckName: string,
		modelName: string,
		modelFields: string[],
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

		if (
			!modelFields.includes('Front') ||
			!modelFields.includes('Back')
		) {
			throw new Error(
				'Selected note type must contain "Front" and "Back" fields.',
			);
		}

		this.validateWords(words);

		const notes = this.prepareNotes(
			words,
			deckName,
			modelName,
			modelFields,
		);

		return AnkiService.importNotes(notes);
	}

	private static validateWords(words: RecognizedWord[]): void {
		const invalidWords = words
			.map((word, index) => ({
				index: index + 1,
				missingLemma: !word.lemma.trim(),
				missingTranslation: !word.translation.trim(),
			}))
			.filter(
				(word) => word.missingLemma || word.missingTranslation,
			);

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
	): AnkiNote[] {
		return words.map((word) => {
			const fields: Record<string, string> = {};

			// Initialize all fields available in the selected note type.
			for (const field of modelFields) {
				fields[field] = '';
			}

			// Map vocabulary data to matching Anki fields.
			const fieldValues: Record<string, string> = {
				Front: word.lemma.trim(),
				Original: word.original.trim(),
				PartOfSpeech: word.partOfSpeech.trim(),
				Forms: word.forms.trim(),
				Back: word.translation.trim(),
				Context: word.context.trim(),
			};

			for (const [field, value] of Object.entries(fieldValues)) {
				if (modelFields.includes(field)) {
					fields[field] = value;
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
}
