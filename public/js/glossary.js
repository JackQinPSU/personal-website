// Highlighted terms (<a class="term" href="/guide/glossary/#id">) show their glossary
// definition in a tooltip on hover and keyboard focus. The definitions are read from the
// glossary page, so each one is written only once. Without JavaScript, a term is still a
// link to its glossary entry.

// Function reads the glossary page and returns its definitions by id
async function loadGlossary() {
    const response = await fetch('/guide/glossary/');
    if (!response.ok) throw new Error(`status ${response.status}`);

    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const definitions = {};
    doc.querySelectorAll('.glossary dt[id]').forEach(dt => {
        const dd = dt.nextElementSibling;
        if (dd && dd.tagName === 'DD') {
            definitions[dt.id] = { name: dt.textContent.trim(), text: dd.textContent.trim() };
        }
    });
    return definitions;
}

// Function wires every term on the page to one shared tooltip
async function addTermTips() {
    const terms = document.querySelectorAll('a.term');
    if (terms.length === 0) return;

    const definitions = await loadGlossary();

    const tip = document.createElement('div');
    tip.id = 'term-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    const name = document.createElement('strong');
    const text = document.createElement('span');
    tip.append(name, text);
    document.body.appendChild(tip);

    let current = null;

    function show(term) {
        const definition = definitions[term.hash.slice(1)];
        if (!definition) return;

        name.textContent = definition.name;
        text.textContent = definition.text;
        tip.hidden = false;
        if (current && current !== term) current.removeAttribute('aria-describedby');
        term.setAttribute('aria-describedby', 'term-tip');
        current = term;

        // Below the term, kept inside the window; above it if there's no room below
        const box = term.getBoundingClientRect();
        const gap = 8;
        const left = Math.min(Math.max(gap, box.left), window.innerWidth - tip.offsetWidth - gap);
        let top = box.bottom + gap;
        if (top + tip.offsetHeight > window.innerHeight - gap) top = box.top - tip.offsetHeight - gap;
        tip.style.left = `${left}px`;
        tip.style.top = `${top}px`;
    }

    function hide() {
        if (!current) return;
        current.removeAttribute('aria-describedby');
        current = null;
        tip.hidden = true;
    }

    terms.forEach(term => {
        term.addEventListener('mouseenter', () => show(term));
        term.addEventListener('mouseleave', () => { if (document.activeElement !== term) hide(); });
        term.addEventListener('focus', () => show(term));
        term.addEventListener('blur', hide);
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
    window.addEventListener('scroll', hide, { passive: true });
}

addTermTips().catch(error => console.error('Could not load glossary:', error));
