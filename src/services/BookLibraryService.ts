import { TFolder, TFile, normalizePath, type App } from 'obsidian';

export interface BookInfo {
	name: string;
	path: string;
	pageCount: number;
}

export interface SavedBookPage {
	bookName: string;
	pageNumber: number;
	fileName: string;
	path: string;
}

const BOOKS_ROOT = 'Deutsch Assistant/Books';

export class BookLibraryService {
	private static async ensureFolder(
		app: App,
		folderPath: string,
	): Promise<TFolder> {
		const normalizedPath = normalizePath(folderPath);
		const existing = app.vault.getAbstractFileByPath(normalizedPath);

		if (existing instanceof TFolder) {
			return existing;
		}

		if (existing) {
			throw new Error(`A file already exists at "${normalizedPath}".`);
		}

		const parts = normalizedPath.split('/');
		let currentPath = '';

		for (const part of parts) {
			currentPath = currentPath ? `${currentPath}/${part}` : part;

			const current = app.vault.getAbstractFileByPath(currentPath);

			if (current instanceof TFolder) {
				continue;
			}

			if (current) {
				throw new Error(`A file already exists at "${currentPath}".`);
			}

			await app.vault.createFolder(currentPath);
		}

		const folder = app.vault.getAbstractFileByPath(normalizedPath);

		if (!(folder instanceof TFolder)) {
			throw new Error('Could not create the book folder.');
		}

		return folder;
	}

	private static sanitizeBookName(name: string): string {
		const sanitized = name
			.trim()
			.replace(/[\\/:*?"<>|]/g, '-')
			.replace(/\s+/g, ' ');

		if (!sanitized) {
			throw new Error('Please enter a book name.');
		}

		if (sanitized === '.' || sanitized === '..') {
			throw new Error('Invalid book name.');
		}

		return sanitized;
	}

	static async getBooks(app: App): Promise<BookInfo[]> {
		const root = app.vault.getAbstractFileByPath(BOOKS_ROOT);

		if (!(root instanceof TFolder)) {
			return [];
		}

		return root.children
			.filter((child): child is TFolder => child instanceof TFolder)
			.map((folder) => ({
				name: folder.name,
				path: folder.path,
				pageCount: folder.children.filter(
					(child) =>
						child instanceof TFile &&
						/^page-\d+\.(jpg|jpeg|png|webp)$/i.test(child.name),
				).length,
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	static async createBook(app: App, name: string): Promise<BookInfo> {
		const safeName = this.sanitizeBookName(name);

		const root = await this.ensureFolder(app, BOOKS_ROOT);

		const duplicate = root.children.find(
			(child) =>
				child instanceof TFolder &&
				child.name.toLowerCase() === safeName.toLowerCase(),
		);

		if (duplicate) {
			throw new Error(`The book "${safeName}" already exists.`);
		}

		const folder = await this.ensureFolder(
			app,
			`${BOOKS_ROOT}/${safeName}`,
		);

		return {
			name: folder.name,
			path: folder.path,
			pageCount: 0,
		};
	}

	private static getFileExtension(file: File): string {
		const extension = file.name.split('.').pop()?.toLowerCase();

		if (extension && ['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
			return extension;
		}

		switch (file.type) {
			case 'image/jpeg':
				return 'jpg';
			case 'image/png':
				return 'png';
			case 'image/webp':
				return 'webp';
			default:
				throw new Error('Unsupported image format.');
		}
	}

	private static getNextPageNumber(folder: TFolder): number {
		const numbers = folder.children
			.filter((child): child is TFile => child instanceof TFile)
			.map((file) => {
				const match = file.name.match(
					/^page-(\d+)\.(jpg|jpeg|png|webp)$/i,
				);

				return match ? Number(match[1]) : 0;
			})
			.filter((number) => Number.isSafeInteger(number) && number > 0);

		return numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
	}

	static async savePage(
		app: App,
		bookPath: string,
		file: File,
	): Promise<SavedBookPage> {
		const folderPath = normalizePath(bookPath);
		const folder = app.vault.getAbstractFileByPath(folderPath);

		if (!(folder instanceof TFolder)) {
			throw new Error('Selected book folder does not exist.');
		}

		const extension = this.getFileExtension(file);
		const pageNumber = this.getNextPageNumber(folder);

		const fileName = `page-${String(pageNumber).padStart(3, '0')}.${extension}`;

		const path = normalizePath(`${folderPath}/${fileName}`);

		await app.vault.createBinary(path, await file.arrayBuffer());

		return {
			bookName: folder.name,
			pageNumber,
			fileName,
			path,
		};
	}
}
