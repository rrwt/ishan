export function setupDialogs(canOpen, initial = location.hash.slice(1)) {
    for (const dialog of document.querySelectorAll('dialog')) {
        const triggers = document.querySelectorAll(`[aria-haspopup="dialog"][aria-controls="${dialog.id}"]`);
        let opener;
        function open(button) {
            if (button.hidden || !canOpen() || dialog.open) return;
            opener = button;
            dialog.showModal();
            dialog.dispatchEvent(new Event('dialog-open'));
        }
        for (const button of triggers) button.onclick = () => open(button);
        if (dialog.id === initial) {
            const visible = [...triggers].find(button => !button.hidden);
            if (visible) open(visible);
        }
        dialog.querySelector('.close-dialog').onclick = () => dialog.close();
        dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));

        // Older browsers send backdrop clicks to the dialog itself, just like padding.
        if ('closedBy' in dialog) continue;
        function outsideFrame(event) {
            if (event.target !== dialog) return false;
            const {left, right, top, bottom} = dialog.getBoundingClientRect();
            return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
        }
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', event => { pressedOutside = outsideFrame(event); });
        dialog.addEventListener('click', event => {
            if (pressedOutside && outsideFrame(event)) dialog.close();
            pressedOutside = false;
        });
    }
}
