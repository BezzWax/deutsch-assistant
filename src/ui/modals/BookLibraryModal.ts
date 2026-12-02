
import { App, Modal } from 'obsidian';
import { type BookInfo, BookLibraryService } from '../../services/BookLibraryService';

export class BookLibraryModal extends Modal {
	private readonly selectedBookPath: string | null;
	private readonly onBookSelected: (
		book: BookInfo,
	) => void | Promise<void>;

	private books: BookInfo[] = [];

	private listContainer: HTMLDivElement | null = null;
	private nameInput: HTMLInputElement | null = null;
	private statusEl: HTMLDivElement | null = null;

	constructor(
		app: App,
		selectedBookPath: string | null,
		onBookSelected: (book: BookInfo) => void | Promise<void>,
	) {
		super(app);

		this.selectedBookPath = selectedBookPath;
		this.onBookSelected = onBookSelected;
	}

	onOpen(): void {
		const { contentEl } = this;

        this.modalEl.addClass('books-modal');
		contentEl.empty();

		contentEl.addClass('deutsch-assistant-book-modal');

		const header = contentEl.createDiv({
			cls: 'deutsch-assistant-book-modal-header',
		});

		header.createEl('h2', {
			text: 'Book library',
		});

		this.listContainer = contentEl.createDiv({
			cls: 'deutsch-assistant-book-list',
		});

		const createSection = contentEl.createDiv({
			cls: 'deutsch-assistant-book-create',
		});

		createSection.createEl('h3', {
			text: 'Create new book',
		});

		const createForm = createSection.createDiv({
			cls: 'deutsch-assistant-book-create-form',
		});

		this.nameInput = createForm.createEl('input', {
			attr: {
				type: 'text',
				placeholder: 'Enter book name...',
			},
		});

		this.nameInput.addEventListener('keydown', (event) => {
			if (event.key === 'Enter') {
				event.preventDefault();
				void this.createBook();
			}
		});

		const createButton = createForm.createEl('button', {
			text: 'Create book',
			cls: 'mod-cta',
		});

		createButton.addEventListener('click', () => {
			void this.createBook();
		});

		this.statusEl = contentEl.createDiv({
			cls: 'deutsch-assistant-book-modal-status',
		});

		void this.refresh();
	}

	private async refresh(): Promise<void> {
		if (!this.listContainer) {
			return;
		}

		this.listContainer.empty();

		try {
			this.books = await BookLibraryService.getBooks(this.app);

			if (this.books.length === 0) {
				this.listContainer.createDiv({
					cls: 'deutsch-assistant-book-empty',
					text: 'No books yet. Create your first book below.',
				});

				return;
			}

			for (const book of this.books) {
				this.renderBook(book);
			}
		} catch (error) {
			this.showStatus(
				error instanceof Error
					? error.message
					: 'Could not load the book library.',
				'error',
			);
		}
	}

	private renderBook(book: BookInfo): void {
		if (!this.listContainer) {
			return;
		}

		const isSelected = book.path === this.selectedBookPath;

		const item = this.listContainer.createDiv({
			cls: 'deutsch-assistant-book-item',
		});

		if (isSelected) {
			item.addClass('is-selected');
		}

		const details = item.createDiv({
			cls: 'deutsch-assistant-book-details',
		});

		const nameRow = details.createDiv({
			cls: 'deutsch-assistant-book-name-row',
		});

		nameRow.createEl('strong', {
			text: book.name,
		});

		if (isSelected) {
			nameRow.createSpan({
				text: 'Selected',
				cls: 'deutsch-assistant-book-selected-label',
			});
		}

		details.createEl('span', {
			text: `${book.pageCount} ${book.pageCount === 1 ? 'page' : 'pages'}`,
			cls: 'deutsch-assistant-book-page-count',
		});

		const selectButton = item.createEl('button', {
			cls: isSelected
				? 'deutsch-assistant-book-select is-selected'
				: 'deutsch-assistant-book-select',
			text: isSelected ? 'Selected' : 'Select',
		});

		selectButton.disabled = isSelected;

		selectButton.addEventListener('click', () => {
			void this.selectBook(book);
		});
	}

	private async selectBook(book: BookInfo): Promise<void> {
		try {
			await this.onBookSelected(book);
			this.close();
		} catch (error) {
			this.showStatus(
				error instanceof Error
					? error.message
					: 'Could not select this book.',
				'error',
			);
		}
	}

	private async createBook(): Promise<void> {
		const name = this.nameInput?.value.trim();

		if (!name) {
			this.showStatus('Enter a book name first.', 'error');
			return;
		}

		try {
			const book = await BookLibraryService.createBook(
				this.app,
				name,
			);

			this.books = await BookLibraryService.getBooks(this.app);

			if (this.nameInput) {
				this.nameInput.value = '';
			}

			await this.selectBook(book);
		} catch (error) {
			this.showStatus(
				error instanceof Error
					? error.message
					: 'Could not create the book.',
				'error',
			);
		}
	}

	private showStatus(
		message: string,
		type: 'success' | 'error',
	): void {
		if (!this.statusEl) {
			return;
		}

		this.statusEl.empty();
		this.statusEl.setText(message);
		this.statusEl.removeClass(
			'is-success',
			'is-error',
		);
		this.statusEl.addClass(
			type === 'success' ? 'is-success' : 'is-error',
		);
	}
}
