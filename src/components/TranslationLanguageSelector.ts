export interface TranslationLanguage {
	code: string;
	name: string;
	shortName: string;
	flag: string;
	promptName: string;
}

export const TRANSLATION_LANGUAGES: TranslationLanguage[] = [
	{
		code: 'ru',
		name: 'Русский',
		shortName: 'RU',
		flag: '🇷🇺',
		promptName: 'Russian',
	},
	{
		code: 'uk',
		name: 'Українська',
		shortName: 'UK',
		flag: '🇺🇦',
		promptName: 'Ukrainian',
	},
	{
		code: 'en',
		name: 'English',
		shortName: 'EN',
		flag: '🇬🇧',
		promptName: 'English',
	},
	{
		code: 'de',
		name: 'Deutsch',
		shortName: 'DE',
		flag: '🇩🇪',
		promptName: 'German',
	},
];

export const DEFAULT_TRANSLATION_LANGUAGE = 'ru';

export function getTranslationLanguage(
	code: string | null | undefined,
): TranslationLanguage {
	return (
		TRANSLATION_LANGUAGES.find((language) => language.code === code) ??
		TRANSLATION_LANGUAGES[0]!
	);
}
