// Create hearts effect
function createHearts() {
    const hearts = document.querySelector('.hearts');
    const heart = document.createElement('div');
    heart.classList.add('heart');
    heart.innerHTML = '❤';
    heart.style.left = Math.random() * 100 + 'vw';
    heart.style.animationDuration = Math.random() * 3 + 2 + 's';
    hearts.appendChild(heart);
    setTimeout(() => heart.remove(), 5000);
}

setInterval(createHearts, 300);

// Move "No" button function
function moveButton(button) {
    const x = Math.random() * (window.innerWidth - button.offsetWidth);
    const y = Math.random() * (window.innerHeight - button.offsetHeight);
    
    button.style.position = 'absolute';
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
}

// Prevent click/tap from propagating to underlying elements when moving the button
function handleNoClick(e, button) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    // Move the button and raise it above other elements to avoid triggering underlying buttons
    moveButton(button);
    try {
        button.style.zIndex = '1000';
        // globally suppress Yes actions briefly to avoid accidental activation
        window.suppressYes = true;
        window.lastNoTime = Date.now();
        setTimeout(() => { window.suppressYes = false; }, 1000);
        // Temporarily disable pointer events on the sibling "Yes" button as well
        const parent = button.parentElement;
        if (parent) {
            const yes = parent.querySelector('.btn-yes');
            if (yes) {
                yes.style.pointerEvents = 'none';
                setTimeout(() => { yes.style.pointerEvents = ''; }, 600);
            }
        }
    } catch (err) {
        console.error('handleNoClick error', err);
    }
    return false;
}

// Capture-phase click guard to block synthetic clicks immediately after a "No" interaction
document.addEventListener('click', function(e){
    try {
        if (window.lastNoTime && (Date.now() - window.lastNoTime) < 1000) {
            const yesBtn = e.target.closest && e.target.closest('.btn-yes');
            if (yesBtn) {
                e.stopImmediatePropagation();
                e.preventDefault();
                // optionally provide small visual feedback
                yesBtn.classList.add('shake');
                setTimeout(() => yesBtn.classList.remove('shake'), 400);
            }
        }
    } catch (err) {
        // ignore
    }
}, true);

// Attach pointerdown to all "No" buttons to ensure we capture touch interactions early
function attachNoPointerHandlers() {
    try {
        const noButtons = document.querySelectorAll('.btn-no');
        noButtons.forEach(btn => {
            // avoid double-binding if inline onclick remains
            btn.addEventListener('pointerdown', function(ev){
                // call handler and prevent default/tap
                try { handleNoClick(ev, btn); } catch(e){}
            }, { passive: false });
        });
    } catch (err) {
        // ignore
    }
}

// Attach immediately (script is loaded at end of body)
attachNoPointerHandlers();

// Navigation functions
function goToStep2() {
    if (window.suppressYes) return;
    document.getElementById('step1').classList.remove('active');
    document.getElementById('step2').classList.add('active');
    triggerConfetti();
}

function goToStep3() {
    if (window.suppressYes) return;
    document.getElementById('step2').classList.remove('active');
    document.getElementById('step3').classList.add('active');
    triggerConfetti();
}

function finalStep() {
    document.getElementById('step3').classList.remove('active');
    document.querySelector('.final-message').style.display = 'block';
    document.querySelector('.facebook-btn').style.display = 'inline-block';
    triggerConfetti();
    
    // Additional confetti for the final celebration
    setTimeout(() => triggerConfetti(), 500);
    setTimeout(() => triggerConfetti(), 1000);
    setTimeout(() => triggerConfetti(), 1500);
}

function triggerConfetti() {
    // If confetti library was blocked (Tracking Prevention) guard against calling it
    if (typeof confetti !== 'function') {
        console.warn('Confetti library not available. Skipping confetti.');
        return;
    }

    const colors = ['#ff4d6d', '#ffb3c6', '#ffe066', '#c1f0c1', '#b3d4ff', '#d7b3ff'];
    const width = window.innerWidth || 800;
    // Base particle count scales with viewport width, clamped for performance on small devices
    const baseCount = Math.round(Math.min(120, Math.max(30, width / 8)));
    const deviceFactor = window.devicePixelRatio && window.devicePixelRatio > 1 ? window.devicePixelRatio : 1;
    const particleCount = Math.round(baseCount * deviceFactor);
    const bursts = 3;

    for (let i = 0; i < bursts; i++) {
        confetti({
            particleCount: Math.round(particleCount / bursts),
            startVelocity: 20 + Math.random() * 30,
            spread: 50 + Math.random() * 40,
            ticks: 200,
            origin: { x: Math.random(), y: 0.1 + Math.random() * 0.6 },
            colors: colors,
            gravity: 0.6
        });
    }
}

// --- Mini-juego: arrastrar letras para formar TEAMO ---
function goToMiniGame() {
    document.getElementById('step3').classList.remove('active');
    document.getElementById('step4').classList.add('active');
    initMiniGame();
}

function initMiniGame() {
    const tiles = document.querySelectorAll('.tile');
    const slots = document.querySelectorAll('.slot');

    tiles.forEach(tile => {
        tile.addEventListener('dragstart', dragStart);
        tile.addEventListener('dragend', dragEnd);
        // Pointer/touch support
        tile.addEventListener('pointerdown', pointerDown);
    });

    slots.forEach(slot => {
        slot.addEventListener('dragover', dragOver);
        slot.addEventListener('drop', drop);
    });

    // Allow dropping back into tiles container
    const tilesContainer = document.getElementById('tiles');
    tilesContainer.addEventListener('dragover', dragOver);
    tilesContainer.addEventListener('drop', dropToTiles);

    shuffleTiles();
}

// Pointer-based drag/drop fallback for touch devices
let draggedOriginal = null;
let ghost = null;
let pointerDragging = false;

function pointerDown(e) {
    // Only left-click or touch/pointer
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const tile = e.currentTarget;
    draggedOriginal = tile;
    pointerDragging = true;
    // hide original while dragging
    tile.style.visibility = 'hidden';

    // create ghost element to follow the pointer
    ghost = tile.cloneNode(true);
    ghost.classList.add('ghost');
    document.body.appendChild(ghost);
    moveGhost(e.clientX, e.clientY);

    document.addEventListener('pointermove', pointerMove);
    document.addEventListener('pointerup', pointerUp, { once: true });
    document.addEventListener('pointercancel', pointerUp, { once: true });
    // prevent scrolling/zooming while dragging
    e.preventDefault();
    // try to capture the pointer so moves stay with this element
    try { tile.setPointerCapture && tile.setPointerCapture(e.pointerId); } catch (err) {}
}

function pointerMove(e) {
    if (!ghost) return;
    // prevent default to stop page scrolling during drag
    if (typeof e.preventDefault === 'function') e.preventDefault();
    moveGhost(e.clientX, e.clientY);
}

function pointerUp(e) {
    document.removeEventListener('pointermove', pointerMove);
    // determine drop target
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const slot = el && el.closest ? el.closest('.slot') : null;

    try {
        const tilesContainer = document.getElementById('tiles');
        if (slot) {
            const existing = slot.firstElementChild || slot.firstChild;
            if (existing && (existing.nodeType === Node.ELEMENT_NODE || existing.nodeType === Node.TEXT_NODE)) {
                tilesContainer.appendChild(existing);
            }
            if (draggedOriginal && draggedOriginal.nodeType === Node.ELEMENT_NODE) {
                slot.appendChild(draggedOriginal);
            } else if (draggedOriginal) {
                tilesContainer.appendChild(draggedOriginal);
            }
        } else {
            if (draggedOriginal && draggedOriginal.nodeType === Node.ELEMENT_NODE) {
                tilesContainer.appendChild(draggedOriginal);
            }
        }
    } catch (err) {
        console.error('pointerUp error', err);
        try { document.getElementById('tiles').appendChild(draggedOriginal); } catch (e) {}
    }

    // release pointer capture if possible
    try { if (draggedOriginal && draggedOriginal.releasePointerCapture) draggedOriginal.releasePointerCapture(e.pointerId); } catch (err) {}
    // cleanup
    pointerDragging = false;
    if (draggedOriginal) draggedOriginal.style.visibility = '';
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    ghost = null;
    draggedOriginal = null;
}

function moveGhost(x, y) {
    if (!ghost) return;
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
}

let dragged = null;

function dragStart(e) {
    // If a pointer-based drag is active, ignore native dragstart to prevent conflicts
    if (pointerDragging) {
        e.preventDefault();
        return;
    }
    dragged = e.target;
    e.dataTransfer.setData('text/plain', e.target.dataset.letter);
    setTimeout(() => e.target.classList.add('dragging'), 0);
}

function dragEnd(e) {
    e.target.classList.remove('dragging');
    dragged = null;
}

function dragOver(e) {
    e.preventDefault();
}

function drop(e) {
    e.preventDefault();
    const slot = e.currentTarget;
    if (dragged) {
        try {
            const tilesContainer = document.getElementById('tiles');
            // move existing element (prefer element children)
            const existing = slot.firstElementChild || slot.firstChild;
            if (existing && (existing.nodeType === Node.ELEMENT_NODE || existing.nodeType === Node.TEXT_NODE)) {
                // only append Nodes
                tilesContainer.appendChild(existing);
            }
            if (dragged.nodeType === Node.ELEMENT_NODE) slot.appendChild(dragged);
        } catch (err) {
            console.error('Error in drop handler', err);
        }
    }
}

function dropToTiles(e) {
    e.preventDefault();
    if (dragged) {
        try {
            const tiles = document.getElementById('tiles');
            if (dragged.nodeType === Node.ELEMENT_NODE) tiles.appendChild(dragged);
        } catch (err) {
            console.error('Error in dropToTiles', err);
        }
    }
}

function shuffleTiles() {
    const container = document.getElementById('tiles');
    const items = Array.from(container.children);
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        container.appendChild(items[j]);
        items.splice(j, 1);
    }
}

function checkMiniGame() {
    const groups = document.querySelectorAll('.slot-group');
    const groupResults = [];
    groups.forEach(group => {
        let part = '';
        const slots = group.querySelectorAll('.slot');
        slots.forEach(s => {
            if (s.firstChild) part += s.firstChild.dataset.letter;
            else part += '_';
        });
        groupResults.push(part);
    });

    // Build string with spaces between words, e.g. "TE AMO CARIÑO"
    const result = groupResults.join(' ');

    if (result === 'TE AMO CARIÑO') {
        // Success
        showFinal();
    } else {
        // small feedback: shake all slot elements (defensive, avoid ReferenceError)
        try {
            const allSlots = document.querySelectorAll('.slot');
            allSlots.forEach(s => s.classList.add('shake'));
            setTimeout(() => allSlots.forEach(s => s.classList.remove('shake')), 500);
        } catch (err) {
            console.error('Error applying shake feedback', err);
        }
    }
}

function showFinal() {
    document.getElementById('step4').classList.remove('active');
    document.querySelector('.final-message').style.display = 'block';
    document.querySelector('.facebook-btn').style.display = 'inline-block';
    triggerConfetti();
    setTimeout(() => triggerConfetti(), 500);
    setTimeout(() => triggerConfetti(), 1000);
}