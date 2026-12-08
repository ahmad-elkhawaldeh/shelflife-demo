const form = document.querySelector('[data-upload-form]');

if (form) {
    const input = form.querySelector('input[type="file"]');
    const zone = form.querySelector('[data-drop-zone]');
    const preview = form.querySelector('[data-file-preview]');
    const feedback = form.querySelector('#file-feedback');
    const submit = form.querySelector('button[type="submit"]');
    const allowedExtensions = input.accept.split(',');
    const sizeLimit = Number(input.dataset.maxBytes);
    const submitLabel = submit.textContent;
    // Moving over a child element can fire dragleave before the file leaves the drop zone.
    let dragDepth = 0;

    function syncSelection() {
        // Give quick feedback here. Django checks the file again when it is uploaded.
        const file = input.files[0];
        const extension = file?.name.match(/\.[^.]+$/)?.[0].toLowerCase();
        let error = '';
        if (file && !allowedExtensions.includes(extension)) {
            error = 'Choose a PDF or Word (.docx) document.';
        } else if (file && file.size > sizeLimit) {
            error = 'Choose a file that is 10 MB or smaller.';
        } else if (file && file.size === 0) {
            error = 'This file is empty. Choose a different document.';
        }

        const ready = Boolean(file && !error);
        preview.hidden = !ready;
        submit.disabled = !ready;
        submit.textContent = submitLabel;
        feedback.textContent = error;
        if (ready) {
            preview.querySelector('[data-file-type]').textContent = extension.slice(1).toUpperCase();
            preview.querySelector('[data-file-name]').textContent = file.name;
            preview.querySelector('[data-file-size]').textContent = file.size < 1024
                ? `${file.size} bytes`
                : file.size < 1024 ** 2
                    ? `${(file.size / 1024).toFixed(1)} KB`
                    : `${(file.size / 1024 ** 2).toFixed(1)} MB`;
        }
    }

    form.classList.add('upload-enhanced');
    input.addEventListener('change', syncSelection);
    window.addEventListener('pageshow', syncSelection);
    preview.querySelector('[data-remove-file]').addEventListener('click', () => {
        input.value = '';
        syncSelection();
        input.focus();
    });
    form.addEventListener('submit', () => {
        submit.disabled = true;
        submit.textContent = 'Uploading…';
    });

    zone.addEventListener('dragenter', (event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth += 1;
        zone.classList.add('is-dragging');
    });
    zone.addEventListener('dragover', (event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
    });
    zone.addEventListener('dragleave', () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) zone.classList.remove('is-dragging');
    });
    zone.addEventListener('drop', (event) => {
        event.preventDefault();
        dragDepth = 0;
        zone.classList.remove('is-dragging');
        const files = event.dataTransfer.files;
        if (files.length === 0) return;
        input.value = '';
        if (files.length === 1) {
            input.files = files;
            syncSelection();
        } else {
            syncSelection();
            feedback.textContent = 'Choose one document at a time.';
        }
    });
    syncSelection();
}
