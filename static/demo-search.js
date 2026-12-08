const search = document.querySelector('.library-search');
const query = search.querySelector('input[type="search"]');
const fileRows = Array.from(document.querySelectorAll('.library-table tbody tr'));
const count = document.querySelector('.library-toolbar p');

function filterDocuments() {
    const needle = query.value.trim().toLowerCase();
    let matches = 0;
    for (const row of fileRows) {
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
search.addEventListener('submit', event => {
    event.preventDefault();
    filterDocuments();
});
