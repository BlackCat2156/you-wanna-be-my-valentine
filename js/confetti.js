(function(){
// Minimal confetti fallback so the app works without an external CDN.
// Usage: confetti({ particleCount, colors, origin: {x,y}, spread, gravity })
function confetti(opts) {
    opts = opts || {};
    const colors = opts.colors || ['#ff4d6d','#ffb3c6','#ffe066','#c1f0c1','#b3d4ff','#d7b3ff'];
    const particleCount = opts.particleCount || 80;
    const origin = opts.origin || { x: 0.5, y: 0 };
    const spread = opts.spread || 60;
    const gravity = (typeof opts.gravity === 'number') ? opts.gravity : 0.6;

    const container = document.createDocumentFragment();
    const startX = Math.round(origin.x * window.innerWidth);
    const startY = Math.round(origin.y * window.innerHeight);

    for (let i = 0; i < particleCount; i++) {
        const p = document.createElement('div');
        p.className = 'cf-particle';
        const size = Math.floor(Math.random() * 10) + 6;
        p.style.position = 'fixed';
        p.style.left = startX + 'px';
        p.style.top = startY + 'px';
        p.style.width = size + 'px';
        p.style.height = (size * (Math.random() * 0.6 + 0.6)) + 'px';
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.borderRadius = (Math.random() > 0.5 ? '50%' : '2px');
        p.style.pointerEvents = 'none';
        p.style.zIndex = 9999;
        p.style.opacity = '1';
        p.style.transform = 'translate3d(0,0,0) rotate(0deg)';
        p.style.transition = 'transform ' + (1.2 + Math.random() * 1.6) + 's cubic-bezier(.2,.8,.2,1), opacity 0.8s linear';

        // compute random target
        const angle = (Math.random() - 0.5) * (spread * Math.PI / 180);
        const distance = (Math.random() * 0.6 + 0.6) * window.innerHeight * (0.6 + Math.random() * 0.6);
        const dx = Math.sin(angle) * distance;
        const dy = Math.cos(angle) * distance + (gravity * 200 * (Math.random() * 0.8 + 0.6));
        const rotate = (Math.random() * 720 - 360);

        // slight delay so transitions run
        (function(el, tx, ty, rot){
            setTimeout(() => {
                el.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) rotate(' + rot + 'deg)';
                el.style.opacity = '0';
            }, Math.random() * 80);
            // remove after transition
            setTimeout(() => { try { el.remove(); } catch(e){} }, 2200 + Math.random() * 800);
        })(p, dx, dy, rotate);

        container.appendChild(p);
    }

    document.body.appendChild(container);
}

// expose globally if not already present
if (typeof window.confetti !== 'function') window.confetti = confetti;

})();
