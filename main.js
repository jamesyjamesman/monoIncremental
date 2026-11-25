initialize();

function initialize() {
    const fallingWindow = document.getElementById("falling");
    fallingWindow.addEventListener("click", event => {
        new Block(event.offsetX, event.offsetY);
    });
}