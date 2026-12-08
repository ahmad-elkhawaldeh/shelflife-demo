// This workspace lives in IndexedDB on the visitor's device. The site sends no files to a server.
const storeName = 'documents';
const dateFormat = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });
const [select, id] = [selector => document.querySelector(selector), new URLSearchParams(location.search).get('file')];
const reviewMonths = { coursework: 12, employment: 24 };
const calendarDay = value => new Date(`${value}T12:00:00`);
const fileLink = (page, file) => `${page}?${new URLSearchParams({ file: file.id })}`;

function database() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('shelflife-browser-workspace', 1);
        request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function withFiles(mode, operation) {
    const db = await database();
    try {
        return await new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            const request = operation(transaction.objectStore(storeName));
            transaction.oncomplete = () => resolve(request?.result);
            transaction.onabort = () => reject(transaction.error);
        });
    } finally {
        db.close();
    }
}

function element(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function link(label, href, className) {
    const anchor = element('a', label, className);
    anchor.href = href;
    return anchor;
}

function note(message, parent = select('main')) {
    const status = element('p', message, 'intro-copy');
    status.setAttribute('role', 'status');
    parent.prepend(status);
}

function sizeOf(file) {
    const bytes = file.blob.size;
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function dayString(date) {
    const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
    return parts.map(part => String(part).padStart(2, '0')).join('-');
}

function categoryDate(uploadedAt, category) {
    const months = reviewMonths[category];
    if (!months) return '';
    const uploaded = new Date(uploadedAt);
    const start = new Date(uploaded.getFullYear(), uploaded.getMonth() + months, 1);
    const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    start.setDate(Math.min(uploaded.getDate(), lastDay));
    return dayString(start);
}

function tableRow(file, reviewOnly) {
    const row = element('tr');
    const name = element('th');
    name.scope = 'row';
    name.append(element('span', file.name, 'library-filename'));
    if (file.reviewDate) {
        const status = file.reviewDate < dayString(new Date()) ? 'Overdue' : 'Due today';
        const detail = reviewOnly ? status : `Review ${dateFormat.format(calendarDay(file.reviewDate))}`;
        name.append(element('span', `${file.category} · ${detail}`, 'library-classification'));
    }
    const date = reviewOnly ? calendarDay(file.reviewDate) : new Date(file.uploadedAt);
    name.append(element('span', dateFormat.format(date), 'library-file-meta'));
    row.append(name, element('td', dateFormat.format(date), 'library-column-date'));
    if (!reviewOnly) row.append(element('td', sizeOf(file), 'library-column-size'));

    const actions = element('td', '', 'library-action-cell');
    const links = element('div', '', 'library-row-actions');
    links.append(link(file.reviewDate ? 'Review' : 'Classify', fileLink('classification-1.html', file), 'work-button secondary-button library-review'));
    if (!reviewOnly) {
        const download = link('Download', URL.createObjectURL(new Blob([file.blob], { type: 'application/octet-stream' })), 'work-link');
        download.download = file.name;
        links.append(download, link('Delete', fileLink('delete-1.html', file), 'delete-link'));
    }
    actions.append(links);
    row.append(actions);
    return row;
}

function overview(files) {
    const recent = select('.recent-documents-panel .queue-list');
    const currentDay = dayString(new Date());
    const today = calendarDay(currentDay);
    const counts = [0, 0, 0, files.length];
    const bucketCounts = [0, 0, 0, 0];
    const queue = select('#review-queue .queue-list');
    const activity = select('#activity .activity-list');
    for (const file of [...files].reverse()) {
        const offset = file.reviewDate ? Math.round((calendarDay(file.reviewDate) - today) / 86400000) : null;
        if (offset === null) counts[2] += 1;
        else {
            if (offset <= 0) counts[0] += 1;
            else if (offset <= 30) counts[1] += 1;
            const bucket = offset <= 0 ? 0 : offset <= 30 ? 1 : offset <= 90 ? 2 : 3;
            bucketCounts[bucket] += 1;
        }
        const row = element('li', '', 'queue-row recent-document-row');
        const filename = element('div', '', 'queue-file');
        filename.append(element('strong', file.name), element('span', `Uploaded ${dateFormat.format(new Date(file.uploadedAt))}`));
        const status = element('div', '', 'recent-document-status');
        if (file.reviewDate) status.append(element('span', file.category), element('span', `Review ${dateFormat.format(calendarDay(file.reviewDate))}`));
        else status.append(element('span', 'Needs classification', 'status-label'));
        row.append(element('span', '', 'queue-file-icon'), filename, status, link(file.reviewDate ? 'Review' : 'Classify', fileLink('classification-1.html', file), 'button button-outline recent-document-action'));
        recent.prepend(row);

        if (offset !== null && offset <= 0) {
            const due = element('li', '', 'queue-row');
            const entry = element('div', '', 'queue-file');
            entry.append(element('strong', file.name), element('span', file.category));
            const date = element('div', '', 'queue-date');
            date.append(element('time', dateFormat.format(calendarDay(file.reviewDate))),
                element('span', offset < 0 ? 'Overdue' : 'Due today', 'status-label'));
            due.append(element('span', '', 'queue-file-icon'), entry, date, link('Review', fileLink('classification-1.html', file), 'button button-outline queue-action'));
            queue.prepend(due);
        }

        const event = element('li', '', 'activity-row');
        event.append(element('strong', file.name, 'activity-file'), element('span', 'Uploaded', 'activity-action'),
            element('time', dateFormat.format(new Date(file.uploadedAt))));
        activity.prepend(event);
    }
    [...recent.children].slice(5).forEach(row => row.remove());
    [...activity.children].slice(5).forEach(row => row.remove());
    document.querySelectorAll('.metric-value').forEach((metric, index) => {
        metric.textContent = Number(metric.textContent) + counts[index];
    });
    const outlook = [...document.querySelectorAll('.outlook-list li')];
    const totals = outlook.map((row, index) => Number(row.querySelector('strong').textContent) + bucketCounts[index]);
    const maximum = Math.max(1, ...totals);
    outlook.forEach((row, index) => {
        row.querySelector('strong').textContent = totals[index];
        row.querySelector('.outlook-bar').style.width = `${totals[index] * 100 / maximum}%`;
    });
    const pending = Number(document.querySelectorAll('.metric-value')[2].textContent);
    select('.outlook-note').textContent = `${pending} ${pending === 1 ? 'document still needs' : 'documents still need'} a review date.`;
    select('.mode-label').textContent = 'Sample and browser files';
}

const uploadForm = select('[data-upload-form]');
if (uploadForm) {
    uploadForm.addEventListener('submit', async event => {
        event.preventDefault();
        const file = uploadForm.querySelector('input[type="file"]').files[0];
        const button = uploadForm.querySelector('button[type="submit"]');
        const feedback = select('#file-feedback');
        button.disabled = true;
        try {
            if (!file || !/\.(pdf|docx)$/i.test(file.name) || file.size === 0 || file.size > 10485760) {
                throw new Error('Choose a nonempty PDF or Word document up to 10 MB.');
            }
            const record = { id: crypto.randomUUID(), name: file.name, uploadedAt: new Date().toISOString(), blob: file };
            await withFiles('readwrite', store => store.add(record));
            location.assign(fileLink('upload-complete.html', record));
        } catch (error) {
            feedback.textContent = error.name === 'QuotaExceededError' ? 'This browser has run out of storage.' : error.message || 'This browser could not save the file.';
            button.textContent = 'Upload document';
            button.disabled = false;
        }
    });
} else if (id) {
    try {
        const file = await withFiles('readonly', store => store.get(id));
        if (!file) throw new Error('This file is available in the browser where it was added.');
        select('.receipt-filename').textContent = file.name;
        select('.receipt-type').textContent = file.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';
        const classification = select('#id_category');
        const deletePanel = select('.delete-panel');
        if (classification) {
            select('.receipt-context').textContent = sizeOf(file);
            const date = select('#id_review_date');
            classification.value = file.categoryKey || '';
            date.value = file.reviewDate || '';
            const status = select('#rule-preview');
            const preview = () => {
                const result = categoryDate(file.uploadedAt, classification.value);
                status.textContent = date.value ? 'Your custom review date will be used.' : result
                    ? `Review on ${dateFormat.format(calendarDay(result))}.` : 'Choose a category and enter a review date.';
            };
            classification.addEventListener('change', preview);
            date.addEventListener('input', preview);
            preview();
            const save = element('button', 'Save classification', 'work-button');
            select('.classification-form .library-actions p').replaceWith(save);
            save.addEventListener('click', async () => {
                const reviewDate = date.value || categoryDate(file.uploadedAt, classification.value);
                if (!classification.value || !reviewDate) {
                    status.textContent = 'Choose a category and enter a review date.';
                    return;
                }
                save.disabled = true;
                try {
                    await withFiles('readwrite', store => {
                        const request = store.get(id);
                        request.onsuccess = () => {
                            if (request.result) store.put({ ...request.result, reviewDate, categoryKey: classification.value,
                                category: classification.selectedOptions[0].textContent });
                        };
                        return request;
                    });
                    location.assign('documents.html');
                } catch {
                    status.textContent = 'This browser could not save the classification.';
                    save.disabled = false;
                }
            });
        } else if (deletePanel) {
            select('.receipt-context').textContent = `${sizeOf(file)} · Uploaded ${dateFormat.format(new Date(file.uploadedAt))}`;
            select('.delete-explanation').textContent = 'This removes the file from this browser’s ShelfLife library.';
            const remove = element('button', 'Delete permanently', 'work-button danger-button');
            select('.delete-actions').append(remove);
            remove.addEventListener('click', async () => {
                remove.disabled = true;
                try {
                    await withFiles('readwrite', store => store.delete(id));
                    location.assign('documents.html');
                } catch {
                    note('This browser could not remove the file.', deletePanel);
                    remove.disabled = false;
                }
            });
        } else {
            select('.receipt-context').textContent = 'This file was saved in this browser’s library.';
            const details = document.querySelectorAll('.document-summary dd');
            details[0].textContent = sizeOf(file);
            details[1].textContent = dateFormat.format(new Date(file.uploadedAt));
            select('.receipt-next a').href = fileLink('classification-1.html', file);
            select('.receipt-footer .delete-link').href = fileLink('delete-1.html', file);
        }
    } catch (error) {
        select('.receipt-panel').replaceChildren(element('h1', 'File unavailable'), element('p', error.message, 'intro-copy'),
            link('Back to Documents', 'documents.html', 'work-link'));
    }
} else if (select('.library-table') || select('.metric-grid')) {
    try {
        const files = await withFiles('readonly', store => store.getAll());
        files.sort((left, right) => right.uploadedAt.localeCompare(left.uploadedAt));
        if (files.length && select('.metric-grid')) overview(files);
        else if (files.length) {
            const reviewOnly = Boolean(select('#due-title'));
            const today = dayString(new Date());
            const visible = reviewOnly ? files.filter(file => file.reviewDate && file.reviewDate <= today) : files;
            select('.library-table tbody').prepend(...visible.map(file => tableRow(file, reviewOnly)));
            if (reviewOnly) {
                const count = select('.library-toolbar p');
                count.textContent = `${Number.parseInt(count.textContent, 10) + visible.length} due`;
            } else document.dispatchEvent(new Event('shelflife:browser-documents'));
        }
    } catch {
        note('This browser’s file library is unavailable. Sample records are still visible.');
    }
}
