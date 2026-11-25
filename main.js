initialize();

function initialize() {
    const fallingWindow = document.getElementById("falling");
    const fallingRect = fallingWindow.getBoundingClientRect();
    fallingWindow.addEventListener("click", event => {
        const block = document.createElement("div");
        block.classList.add("fallingBlock");
        block.style.top = event.clientY + "px";
        block.style.left = event.clientX + "px";
        block.addEventListener("transitionend", () => {
            // block.remove();
        });
        fallingWindow.append(block);

        setTimeout(() => {
            block.style.top = fallingRect.height - 50 + "px";
            console.log(block.style.bottom);
        }, 10)
    });
}