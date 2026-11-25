initialize();

function initialize() {
    const fallingWindow = document.getElementById("falling");
    fallingWindow.addEventListener("transitionend", () => {
        fallingWindow.style.backgroundColor = "";
    })
    fallingWindow.addEventListener("click", event => {
        const success = new ClickBlock(event.offsetX, event.offsetY).createDOMObject();
        if (success) {
            for (let i = 1; i < Game.squaresPerClick; i++) {
                setTimeout(() => new Block(event.offsetX, event.offsetY).createDOMObject(), i * 100);
            }
        }
    });
}