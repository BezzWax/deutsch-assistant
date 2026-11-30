import { ImageService } from '../../services/ImageService';

type StatusType = 'success' | 'error';

interface ImageUploadCallbacks {
	onFileSelected: (file: File | null) => void;
	onStatus: (message: string, type: StatusType) => void;
}

export class ImageUploadSection {
	private readonly container: HTMLElement;
	private readonly callbacks: ImageUploadCallbacks;

	private uploadArea: HTMLDivElement | null = null;
	private previewContainer: HTMLDivElement | null = null;
	private selectedFile: File | null = null;
	private previewUrl: string | null = null;

	constructor(container: HTMLElement, callbacks: ImageUploadCallbacks) {
		this.container = container;
		this.callbacks = callbacks;
	}

	render(): void {
		this.uploadArea = this.container.createDiv({
			cls: 'deutsch-assistant-dropzone',
		});

		const icon = this.uploadArea.createDiv({
			cls: 'deutsch-assistant-upload-icon',
		});

		icon.setText('↑');

		this.uploadArea.createEl('h3', {
			text: 'Upload book page',
		});

		this.uploadArea.createEl('p', {
			text: 'Drag and drop an image here',
		});

		this.uploadArea.createEl('span', {
			text: 'or',
			cls: 'deutsch-assistant-muted',
		});

		this.createFileInput();
		this.setupDragAndDrop();

		this.previewContainer = this.container.createDiv({
			cls: 'deutsch-assistant-preview',
		});
	}

	private createFileInput(): void {
		if (!this.uploadArea) {
			return;
		}

		const fileInput = document.createElement('input');

		fileInput.type = 'file';
		fileInput.accept = 'image/jpeg,image/png,image/webp';
		fileInput.hidden = true;

		const chooseButton = this.uploadArea.createEl('button', {
			text: 'Choose image',
			cls: 'mod-cta',
		});

		chooseButton.addEventListener('click', (event) => {
			event.stopPropagation();
			fileInput.click();
		});

		this.uploadArea.appendChild(fileInput);

		fileInput.addEventListener('change', () => {
			const file = fileInput.files?.[0];

			if (file) {
				this.handleFile(file);
			}

			fileInput.value = '';
		});

		this.uploadArea.addEventListener('click', () => {
			fileInput.click();
		});
	}

	private setupDragAndDrop(): void {
		if (!this.uploadArea) {
			return;
		}

		this.uploadArea.addEventListener('dragover', (event) => {
			event.preventDefault();
			this.uploadArea?.addClass('is-dragging');
		});

		this.uploadArea.addEventListener('dragleave', (event) => {
			event.preventDefault();
			this.uploadArea?.removeClass('is-dragging');
		});

		this.uploadArea.addEventListener('drop', (event) => {
			event.preventDefault();
			this.uploadArea?.removeClass('is-dragging');

			const file = event.dataTransfer?.files[0];

			if (file) {
				this.handleFile(file);
			}
		});
	}

	private handleFile(file: File): void {
		const validationError = ImageService.validate(file);

		if (validationError) {
			this.callbacks.onStatus(validationError, 'error');
			return;
		}

		this.releasePreviewUrl();

		this.selectedFile = file;
		this.previewUrl = URL.createObjectURL(file);

		if (this.uploadArea) {
			this.uploadArea.hidden = true;
		}

		this.renderPreview();
		this.callbacks.onFileSelected(file);
		this.callbacks.onStatus('Image successfully loaded.', 'success');
	}

	private renderPreview(): void {
		if (!this.previewContainer || !this.selectedFile || !this.previewUrl) {
			return;
		}

		const container = this.previewContainer;

		container.empty();

		container.createEl('h3', {
			text: 'Image preview',
		});

		const imageWrapper = container.createDiv({
			cls: 'deutsch-assistant-image-wrapper',
		});

		const image = imageWrapper.createEl('img', {
			attr: {
				src: this.previewUrl,
				alt: 'Uploaded book page',
			},
			cls: 'deutsch-assistant-image',
		});

		image.addEventListener('error', () => {
			this.callbacks.onStatus('Could not preview this image.', 'error');
		});

		const fileInfo = container.createDiv({
			cls: 'deutsch-assistant-file-info',
		});

		fileInfo.createEl('strong', {
			text: this.selectedFile.name,
		});

		fileInfo.createEl('span', {
			text: ImageService.formatSize(this.selectedFile.size),
		});

		const actions = container.createDiv({
			cls: 'deutsch-assistant-image-actions',
		});

		const removeButton = actions.createEl('button', {
			text: 'Remove image',
		});

		removeButton.addEventListener('click', () => {
			this.clear();
			this.callbacks.onStatus('Image removed.', 'success');
		});
	}

	getFile(): File | null {
		return this.selectedFile;
	}

	clear(): void {
		this.releasePreviewUrl();

		this.selectedFile = null;
		this.previewContainer?.empty();

		if (this.uploadArea) {
			this.uploadArea.hidden = false;
		}

		this.callbacks.onFileSelected(null);
	}

	private releasePreviewUrl(): void {
		if (this.previewUrl) {
			URL.revokeObjectURL(this.previewUrl);
			this.previewUrl = null;
		}
	}

	destroy(): void {
		this.clear();
	}
}
