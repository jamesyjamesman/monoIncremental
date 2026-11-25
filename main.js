initialize();

function initialize() {
    const fallingWindow = document.getElementById("falling");
    fallingWindow.addEventListener("transitionend", () => {
        fallingWindow.style.backgroundColor = "";
    })
    fallingWindow.addEventListener("click", event => {
        new ClickBlock(event.offsetX, event.offsetY);
    });
}