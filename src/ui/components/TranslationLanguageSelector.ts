import { setIcon } from 'obsidian';
import {
	getTranslationLanguage,
	TRANSLATION_LANGUAGES,
	TranslationLanguage,
} from '../../components/TranslationLanguageSelector';

interface TranslationLanguageSelectorCallbacks {
	onChange: (language: TranslationLanguage) => void | Promise<void>;
}

export class TranslationLanguageSelector {
	private readonly container: HTMLElement;
	private readonly callbacks: TranslationLanguageSelectorCallbacks;

	private selectedLanguage: TranslationLanguage;

	private buttonEl: HTMLButtonElement | null = null;
	private menuEl: HTMLDivElement | null = null;
	private isOpen = false;

	private readonly handleOutsideClick = (event: MouseEvent): void => {
		const target = event.target;

		if (!(target instanceof Node)) {
			return;
		}

		if (!this.container.contains(target)) {
			this.closeMenu();
		}
	};

	private readonly handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key === 'Escape' && this.isOpen) {
			this.closeMenu();
		}
	};

	constructor(
		container: HTMLElement,
		selectedLanguageCode: string,
		callbacks: TranslationLanguageSelectorCallbacks,
	) {
		this.container = container;
		this.callbacks = callbacks;
		this.selectedLanguage = getTranslationLanguage(selectedLanguageCode);
	}

	render(): void {
		this.container.empty();
		this.container.addClass('deutsch-assistant-language-selector');

		this.buttonEl = this.container.createEl('button', {
			cls: 'deutsch-assistant-language-trigger',
			attr: {
				type: 'button',
				'aria-label': 'Select translation language',
				'aria-haspopup': 'listbox',
				'aria-expanded': 'false',
				title: 'Translation language',
			},
		});

		this.updateButton();

		this.buttonEl.addEventListener('click', () => {
			this.toggleMenu();
		});

		this.menuEl = this.container.createDiv({
			cls: 'deutsch-assistant-language-menu',
		});

		this.menuEl.setAttribute('role', 'listbox');
		this.menuEl.hidden = true;

		this.renderOptions();

		document.addEventListener('click', this.handleOutsideClick);
		document.addEventListener('keydown', this.handleKeyDown);
	}

	private updateButton(): void {
		if (!this.buttonEl) {
			return;
		}

		this.buttonEl.empty();

		const label = this.buttonEl.createSpan({
			cls: 'deutsch-assistant-language-label',
		});

		label.setText(
			`${this.selectedLanguage.flag} ${this.selectedLanguage.shortName}`,
		);

		const chevron = this.buttonEl.createSpan({
			cls: 'deutsch-assistant-language-chevron',
		});

		setIcon(chevron, 'chevron-down');
	}

	private renderOptions(): void {
		if (!this.menuEl) {
			return;
		}

		this.menuEl.empty();

		for (const language of TRANSLATION_LANGUAGES) {
			const option = this.menuEl.createEl('button', {
				cls: 'deutsch-assistant-language-option',
				attr: {
					type: 'button',
					role: 'option',
					'aria-selected': String(
						language.code === this.selectedLanguage.code,
					),
				},
			});

			const label = option.createSpan({
				cls: 'deutsch-assistant-language-option-label',
			});

			label.setText(`${language.flag} ${language.name}`);

			if (language.code === this.selectedLanguage.code) {
				const check = option.createSpan({
					cls: 'deutsch-assistant-language-check',
				});

				setIcon(check, 'check');
			}

			option.addEventListener('click', () => {
				void this.selectLanguage(language);
			});
		}
	}

	private toggleMenu(): void {
		if (this.isOpen) {
			this.closeMenu();
			return;
		}

		this.openMenu();
	}

	private openMenu(): void {
		if (!this.menuEl || !this.buttonEl) {
			return;
		}

		this.isOpen = true;
		this.menuEl.hidden = false;

		this.buttonEl.setAttribute('aria-expanded', 'true');
		this.buttonEl.addClass('is-active');
	}

	private closeMenu(): void {
		if (!this.menuEl || !this.buttonEl) {
			return;
		}

		this.isOpen = false;
		this.menuEl.hidden = true;

		this.buttonEl.setAttribute('aria-expanded', 'false');
		this.buttonEl.removeClass('is-active');
	}

	private async selectLanguage(language: TranslationLanguage): Promise<void> {
		this.selectedLanguage = language;

		this.updateButton();
		this.renderOptions();
		this.closeMenu();

		await this.callbacks.onChange(language);
	}

	destroy(): void {
		document.removeEventListener('click', this.handleOutsideClick);
		document.removeEventListener('keydown', this.handleKeyDown);

		this.container.empty();
		this.buttonEl = null;
		this.menuEl = null;
	}
}
