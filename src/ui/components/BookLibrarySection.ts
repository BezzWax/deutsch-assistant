import { App } from 'obsidian';

import {
	BookLibraryService,
	type BookInfo,
} from '../../services/BookLibraryService';

type StatusType = 'success' | 'error';

interface BookLibraryCallbacks {
	getSelectedFile: () => File | null;
	onStatus: (message: string, type: StatusType) => void;
	onPageSaved?: () => void;
}

export class BookLibrarySection {
	private readonly app: App;
	private readonly container: HTMLElement;
	private readonly callbacks: BookLibraryCallbacks;

	private books: BookInfo[] = [];
	private selectedBookPath: string | null = null;

	private bookSelect: HTMLSelectElement | null = null;
	private bookNameInput: HTMLInputElement | null = null;
	private pageCountEl: HTMLSpanElement | null = null;
	private saveButton: HTMLButtonElement | null = null;

	constructor(
		app: App,
		container: HTMLElement,
		callbacks: BookLibraryCallbacks,
	) {
		this.app = app;
		this.container = container;
		this.callbacks = callbacks;
	}

	async render(): Promise<void> {
		this.container.empty();

		const section = this.container.createDiv({
			cls: 'deutsch-assistant-book-library',
		});

		section.createEl('h3', {
			text: 'Book library',
		});

		section.createEl('p', {
			text: 'Choose a book or create a new one to save this page.',
			cls: 'deutsch-assistant-muted',
		});

		const selectorGroup = section.createDiv({
			cls: 'deutsch-assistant-book-selector',
		});

		selectorGroup.createEl('label', {
			text: 'Select book',
		});

		this.bookSelect = selectorGroup.createEl('select');

		this.bookSelect.addEventListener('change', () => {
			this.selectedBookPath = this.bookSelect?.value || null;
			this.updateBookInfo();
			this.updateSaveButton();
		});

		const createGroup = section.createDiv({
			cls: 'deutsch-assistant-create-book',
		});

		this.bookNameInput = createGroup.createEl('input', {
			attr: {
				type: 'text',
				placeholder: 'Enter book name',
			},
		});

		const createButton = createGroup.createEl('button', {
			text: 'Create book',
		});

		createButton.addEventListener('click', () => {
			void this.createBook();
		});

		const info = section.createDiv({
			cls: 'deutsch-assistant-book-info',
		});

		info.createEl('span', {
			text: 'Saved pages: ',
		});

		this.pageCountEl = info.createEl('strong', {
			text: '0',
		});

		this.saveButton = section.createEl('button', {
			text: 'Save page',
			cls: 'mod-cta',
		});

		this.saveButton.addEventListener('click', () => {
			void this.savePage();
		});

		await this.refresh();
	}

	async refresh(): Promise<void> {
		try {
			this.books = await BookLibraryService.getBooks(this.app);
			this.renderBookOptions();
			this.updateBookInfo();
			this.updateSaveButton();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'Could not load the book library.';

			this.callbacks.onStatus(message, 'error');
		}
	}

	private renderBookOptions(): void {
		if (!this.bookSelect) {
			return;
		}

		this.bookSelect.empty();

		const placeholder = this.bookSelect.createEl('option', {
			text: 'Select a book...',
		});

		placeholder.value = '';

		for (const book of this.books) {
			const option = this.bookSelect.createEl('option', {
				text: book.name,
			});

			option.value = book.path;
		}

		const selectedExists = this.books.some(
			(book) => book.path === this.selectedBookPath,
		);

		if (!selectedExists) {
			this.selectedBookPath = null;
		}

		this.bookSelect.value = this.selectedBookPath ?? '';
	}

	private async createBook(): Promise<void> {
		const name = this.bookNameInput?.value.trim();

		if (!name) {
			this.callbacks.onStatus('Enter a book name first.', 'error');
			return;
		}

		try {
			const book = await BookLibraryService.createBook(this.app, name);

			this.selectedBookPath = book.path;

			if (this.bookNameInput) {
				this.bookNameInput.value = '';
			}

			await this.refresh();

			this.callbacks.onStatus(
				`Book "${book.name}" created successfully.`,
				'success',
			);
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'Could not create the book.';

			this.callbacks.onStatus(message, 'error');
		}
	}

	private updateBookInfo(): void {
		const selectedBook = this.books.find(
			(book) => book.path === this.selectedBookPath,
		);

		if (this.pageCountEl) {
			this.pageCountEl.setText(String(selectedBook?.pageCount ?? 0));
		}
	}

	private updateSaveButton(): void {
		if (!this.saveButton) {
			return;
		}

		const hasFile = this.callbacks.getSelectedFile() !== null;
		const hasBook = this.selectedBookPath !== null;

		this.saveButton.disabled = !hasFile || !hasBook;
	}

	updateImageAvailability(): void {
		this.updateSaveButton();
	}

	private async savePage(): Promise<void> {
		const file = this.callbacks.getSelectedFile();

		if (!file) {
			this.callbacks.onStatus('Upload an image first.', 'error');
			return;
		}

		if (!this.selectedBookPath) {
			this.callbacks.onStatus('Select a book first.', 'error');
			return;
		}

		if (this.saveButton) {
			this.saveButton.disabled = true;
			this.saveButton.setText('Saving...');
		}

		try {
			const savedPage = await BookLibraryService.savePage(
				this.app,
				this.selectedBookPath,
				file,
			);

			await this.refresh();

			this.callbacks.onStatus(
				`Page ${savedPage.pageNumber} saved to "${savedPage.bookName}".`,
				'success',
			);

			this.callbacks.onPageSaved?.();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'Could not save the page.';

			this.callbacks.onStatus(message, 'error');
		} finally {
			this.updateSaveButton();

			if (this.saveButton) {
				this.saveButton.setText('Save page');
			}
		}
	}
}
