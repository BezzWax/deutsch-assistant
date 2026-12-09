
import { TranslationLanguage } from '../components/TranslationLanguageSelector';

export interface RecognizedWord {
	original: string;
	lemma: string;
	partOfSpeech: string;
	forms: string;
	translation: string;
	context: string;
	confidence: number;
}

export interface RecognizedExpression {
	original: string;
	type: string;
	translation: string;
	meaning: string;
	grammaticalInfo: string;
	example: string;
	context: string;
	confidence: number;
}

export interface GeminiAnalysisResult {
	words: RecognizedWord[];
	expressions: RecognizedExpression[];
}

interface GeminiResponse {
	candidates?: Array<{
		content?: {
			parts?: Array<{
				text?: string;
			}>;
		};
	}>;
	error?: {
		message?: string;
	};
}

export class GeminiService {
	private static readonly MODEL = 'gemini-3.8-flash';

	private static readonly API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${this.MODEL}:generateContent`;

	static async analyzeImage(
		file: File,
		apiKey: string,
		translationLanguage: TranslationLanguage,
	): Promise<GeminiAnalysisResult> {
		if (!apiKey.trim()) {
			throw new Error('Gemini API key is missing.');
		}

		const base64 = await this.fileToBase64(file);

		let response: Response | null = null;
		let data: GeminiResponse = {};

		const maxAttempts = 3;

		for (let attempt = 0; attempt < maxAttempts; attempt++) {
			response = await fetch(this.API_URL, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'x-goog-api-key': apiKey,
				},
				body: JSON.stringify({
					contents: [
						{
							parts: [
								{
									text: this.getPrompt(translationLanguage),
								},
								{
									inlineData: {
										mimeType: file.type,
										data: base64,
									},
								},
							],
						},
					],
					generationConfig: {
						responseMimeType: 'application/json',
						temperature: 0.2,
					},
				}),
			});

			data = (await response.json()) as GeminiResponse;

			if (response.ok) {
				break;
			}

			const isTemporaryError = [500, 502, 503, 504].includes(
				response.status,
			);

			if (!isTemporaryError || attempt === maxAttempts - 1) {
				throw new Error(
					`Gemini API error (${response.status}): ${
						data.error?.message ?? 'Unknown API error.'
					}`,
				);
			}

			const delay = 1500 * 2 ** attempt;

			await new Promise((resolve) => setTimeout(resolve, delay));
		}

		if (!response?.ok) {
			throw new Error('Gemini request failed after multiple attempts.');
		}

		const generatedText = data.candidates?.[0]?.content?.parts
			?.map((part) => part.text ?? '')
			.join('')
			.trim();

		if (!generatedText) {
			throw new Error('Gemini returned an empty response.');
		}

		return this.parseResponse(generatedText);
	}

	private static getPrompt(
		translationLanguage: TranslationLanguage,
	): string {
		return `
You are an expert German language teacher and vocabulary analyst.

Analyze the provided photograph of a German textbook page.

Your task is to identify ONLY German words and expressions that are visibly underlined.

IMPORTANT:
- Do not include words or expressions that are not underlined.
- Carefully distinguish between individual underlined words and complete underlined expressions.
- Read the surrounding sentence to understand the intended meaning.
- Do not invent text that cannot be reliably read.
- If the underline is ambiguous, lower the confidence score.
- Do not return the same vocabulary item as both a word and an expression.
- If several words are underlined together as one complete expression, return that item as an expression, not as separate words.
- If individual words are independently underlined, return them as separate words.

PART 1: WORD ANALYSIS

For every individually underlined word, provide:

1. original: The exact word as it appears in the textbook.
2. lemma: The dictionary form.
3. partOfSpeech: The part of speech.
4. forms: Relevant grammatical forms.
5. translation: Contextual translation into ${translationLanguage.promptName}.
6. context: The original sentence or a short surrounding context.
7. confidence: Recognition confidence from 0 to 1.

Word-specific rules:

- For nouns, include the correct German article in the lemma.
- For nouns, include the plural form in forms.
- For verbs, use the infinitive as the lemma.
- For separable verbs, preserve the separable prefix.
- For verbs, forms should contain:
  3rd person singular present, simple past, and past participle.
- For adjectives, include comparative and superlative when applicable.
- If a grammatical form cannot be determined reliably, leave it empty.
- Preserve the original spelling and capitalization.

PART 2: EXPRESSION ANALYSIS

For every complete underlined expression, provide:

1. original: The complete expression exactly as it appears in the textbook.
2. type: The expression category.
3. translation: A natural contextual translation into ${translationLanguage.promptName}.
4. meaning: A short explanation of what the expression means.
5. grammaticalInfo: Important grammatical information, including verb patterns, required prepositions, cases, reflexive pronouns, or other relevant structures.
6. example: A natural German example sentence demonstrating the expression.
7. context: The original sentence or a short surrounding context.
8. confidence: Recognition confidence from 0 to 1.

Expression categories may include:

- Redewendung (idiom)
- Kollokation (collocation)
- Verb mit Präposition (verb with preposition)
- Funktionsverbgefüge (functional verb construction)
- Feste Wendung (fixed expression)
- Andere (other expression)

Expression-specific rules:

- Preserve the complete expression, including reflexive pronouns and required prepositions.
- Do not translate each word separately. Translate the expression as a meaningful unit.
- Include important grammatical patterns whenever applicable.
- Do not classify ordinary combinations of words as fixed expressions without sufficient reason.
- If the expression is incomplete or partially underlined, use the surrounding context only when its full form can be determined reliably.
- Do not invent grammatical information or examples.
- If an example cannot be produced reliably, leave it empty.

TRANSLATION REQUIREMENTS

- All translations must be written in ${translationLanguage.promptName}.
- Do not provide translations in Russian or any other language unless it is the selected language.
- Preserve the natural meaning in the specific context.
- Prefer concise and natural translations.

GENERAL RULES

- Return only clearly identifiable underlined vocabulary.
- Never invent an underlined word or expression.
- Do not duplicate an expression as separate words.
- Keep the original German context.
- Confidence must be a number between 0 and 1.
- If no underlined words or expressions are found, return empty arrays.

OUTPUT FORMAT

Return ONLY valid JSON in the following exact structure:

{
  "words": [
    {
      "original": "vorbereitet",
      "lemma": "vorbereiten",
      "partOfSpeech": "verb",
      "forms": "bereitet vor · bereitete vor · hat vorbereitet",
      "translation": "Translation in ${translationLanguage.promptName}",
      "context": "Ich habe alles für die Prüfung vorbereitet.",
      "confidence": 0.95
    }
  ],
  "expressions": [
    {
      "original": "sich Mühe geben",
      "type": "Kollokation",
      "translation": "Translation in ${translationLanguage.promptName}",
      "meaning": "Short explanation in ${translationLanguage.promptName}.",
      "grammaticalInfo": "sich Mühe geben + Akkusativ",
      "example": "Ich gebe mir Mühe, Deutsch zu lernen.",
      "context": "Ich gebe mir große Mühe.",
      "confidence": 0.94
    }
  ]
}

If no underlined words or expressions are found, return:

{
  "words": [],
  "expressions": []
}
`;
	}

	private static parseResponse(response: string): GeminiAnalysisResult {
		const parsed: unknown = JSON.parse(response);

		if (
			typeof parsed !== 'object' ||
			parsed === null ||
			!('words' in parsed) ||
			!('expressions' in parsed) ||
			!Array.isArray(parsed.words) ||
			!Array.isArray(parsed.expressions)
		) {
			throw new Error('Gemini returned an invalid JSON structure.');
		}

		return {
			words: parsed.words.map((item: unknown) =>
				this.parseWord(item),
			),
			expressions: parsed.expressions.map((item: unknown) =>
				this.parseExpression(item),
			),
		};
	}

	private static parseWord(item: unknown): RecognizedWord {
		if (typeof item !== 'object' || item === null) {
			throw new Error('Gemini returned an invalid word.');
		}

		const word = item as Record<string, unknown>;

		const requiredFields = [
			'original',
			'lemma',
			'partOfSpeech',
			'forms',
			'translation',
			'context',
		];

		for (const field of requiredFields) {
			if (typeof word[field] !== 'string') {
				throw new Error(`Invalid or missing word field: ${field}`);
			}
		}

		return {
			original: word.original as string,
			lemma: word.lemma as string,
			partOfSpeech: word.partOfSpeech as string,
			forms: word.forms as string,
			translation: word.translation as string,
			context: word.context as string,
			confidence: this.parseConfidence(word.confidence),
		};
	}

	private static parseExpression(
		item: unknown,
	): RecognizedExpression {
		if (typeof item !== 'object' || item === null) {
			throw new Error('Gemini returned an invalid expression.');
		}

		const expression = item as Record<string, unknown>;

		const requiredFields = [
			'original',
			'type',
			'translation',
			'meaning',
			'grammaticalInfo',
			'example',
			'context',
		];

		for (const field of requiredFields) {
			if (typeof expression[field] !== 'string') {
				throw new Error(
					`Invalid or missing expression field: ${field}`,
				);
			}
		}

		return {
			original: expression.original as string,
			type: expression.type as string,
			translation: expression.translation as string,
			meaning: expression.meaning as string,
			grammaticalInfo: expression.grammaticalInfo as string,
			example: expression.example as string,
			context: expression.context as string,
			confidence: this.parseConfidence(expression.confidence),
		};
	}

	private static parseConfidence(value: unknown): number {
		if (typeof value !== 'number' || !Number.isFinite(value)) {
			return 0;
		}

		return Math.max(0, Math.min(1, value));
	}

	private static async fileToBase64(file: File): Promise<string> {
		const buffer = await file.arrayBuffer();
		const bytes = new Uint8Array(buffer);

		let binary = '';

		const chunkSize = 0x8000;

		for (let i = 0; i < bytes.length; i += chunkSize) {
			const chunk = bytes.subarray(i, i + chunkSize);
			binary += String.fromCharCode(...chunk);
		}

		return btoa(binary);
	}
}
