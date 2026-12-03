import { VocabularyField } from "./types";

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

export const DEFAULT_FIELD_MAPPING: Record<string, VocabularyField> = {
    Front: 'lemma',
    Original: 'original',
    Forms: 'forms',
    PartOfSpeech: 'partOfSpeech',
    Back: 'translation',
    Context: 'context',
};