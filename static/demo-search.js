const search = document.querySelector('.library-search');
const query = search.querySelector('input[type="search"]');
const count = document.querySelector('.library-toolbar p');

function filterDocuments() {
    const needle = query.value.trim().toLowerCase();
    let matches = 0;
    for (const row of document.querySelectorAll('.library-table tbody tr')) {
        const filename = row.querySelector('.library-filename').textContent.toLowerCase();
        row.hidden = !filename.includes(needle);
        if (!row.hidden) matches += 1;
    }
    const label = needle ? 'match' : 'document';
    const ending = matches === 1 ? '' : needle ? 'es' : 's';
    count.textContent = `${matches} ${label}${ending}`;
}

count.setAttribute('role', 'status');
query.addEventListener('input', filterDocuments);
document.addEventListener('shelflife:browser-documents', filterDocuments);
search.addEventListener('submit', event => {
    event.preventDefault();
    filterDocuments();
});
