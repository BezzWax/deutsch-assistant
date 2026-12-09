
import type { VocabularyField } from './types';

export const FIELD_OPTIONS: {
	value: VocabularyField;
	label: string;
}[] = [
	{ value: 'none', label: 'Do not use' },
	{ value: 'lemma', label: 'Lemma' },
	{ value: 'original', label: 'Original word' },
	{ value: 'forms', label: 'Forms' },
	{ value: 'partOfSpeech', label: 'Part of speech' },
	{ value: 'translation', label: 'Translation' },
	{ value: 'context', label: 'Context' },
];

export const EXPRESSION_FIELD_OPTIONS: {
	value: VocabularyField;
	label: string;
}[] = [
	{ value: 'none', label: 'Do not use' },
	{ value: 'expression', label: 'Expression' },
	{ value: 'type', label: 'Expression type' },
	{ value: 'translation', label: 'Translation' },
	{ value: 'meaning', label: 'Meaning' },
	{ value: 'grammaticalInfo', label: 'Grammatical information' },
	{ value: 'example', label: 'Example' },
	{ value: 'context', label: 'Context' },
];

export const DEFAULT_FIELD_MAPPING: Record<string, VocabularyField> = {
	Front: 'lemma',
	Original: 'original',
	Forms: 'forms',
	PartOfSpeech: 'partOfSpeech',
	Back: 'translation',
	Context: 'context',
};

export const DEFAULT_EXPRESSION_FIELD_MAPPING: Record<
	string,
	VocabularyField
> = {
	Front: 'expression',
	Type: 'type',
	Back: 'translation',
	Meaning: 'meaning',
	Grammar: 'grammaticalInfo',
	Example: 'example',
	Context: 'context',
};
