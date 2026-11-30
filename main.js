let inTutorial = false;
initialize();

function initialize() {
    const newGame = !load();
    const fallingWindow = document.getElementById("falling");
    fallingWindow.addEventListener("transitionend", () => {
        fallingWindow.style.backgroundColor = "";
    })
    fallingWindow.addEventListener("click", event => {
        if (inTutorial) return;
        let x = event.offsetX;
        let y = event.offsetY;
        if (event.target !== fallingWindow) {
            const rect = event.target.getBoundingClientRect();
            const windowRect = fallingWindow.getBoundingClientRect();
            x += rect.left - windowRect.left;
            y += rect.top - windowRect.top;
        }
        const success = new ClickBlock(x, y).createDOMObject();
        if (success) {
            if (ClickBlock.clickCooldown > 0) { // Stops cursor flash
                fallingWindow.style.cursor = "not-allowed";
                setTimeout(() => fallingWindow.style.cursor = "", ClickBlock.clickCooldown);
            }
            for (let i = 1; i < Game.squaresPerClick; i++) {
                setTimeout(() => new Block(x, y).createDOMObject(), i * 100);
            }
        }
    });

    if (newGame) {
        const startText = "Welcome to the game! Your goal is to collect squares. Click the button below to close the tutorial, then click the empty area to start making squares!";
        openTutorial(startText, document.getElementById("falling"));
    }
}

function playSound(frequency, duration=0.1, type="triangle") {
    const gainAmount = type === "square" ? 0.01 : 0.1;
    const context = new AudioContext();
    const oscillator = new OscillatorNode(context, {type: type, frequency: frequency});
    const gain = new GainNode(context)
    const now = context.currentTime;
    gain.gain.setValueAtTime(gainAmount, now);
    gain.gain.linearRampToValueAtTime(0, now + duration - 0.02)
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(now + duration);
}

const tutorialStack = []

function openTutorial(text, elementOfInterest) {
    if (inTutorial) {
        tutorialStack.push([text, elementOfInterest]);
        return;
    }
    inTutorial = true;
    const tutorial = document.getElementById("tutorial");
    tutorial.querySelector("#tutorialText").textContent = text;

    tutorial.style.display = "";
    document.getElementById("closeTutorial").focus();
    elementOfInterest.classList.add("interesting");
}

function closeTutorial() {
    inTutorial = false;
    const tutorial = document.getElementById("tutorial");
    document.querySelector(".interesting").classList.remove("interesting");
    tutorial.style.display = "none";
    if (tutorialStack.length > 0) {
        openTutorial(...tutorialStack.pop())
    }
}