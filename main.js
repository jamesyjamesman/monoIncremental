let inTutorial = false;
initialize();

/**
 * Initializes game state on load.
 * @return {void}
 */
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

        // offsetX/Y are relevant to the target, not the element listening
        // So, do some math to ensure the block is placed in the correct spot
        if (event.target !== fallingWindow) {
            const rect = event.target.getBoundingClientRect();
            const windowRect = fallingWindow.getBoundingClientRect();
            x += rect.left - windowRect.left;
            y += rect.top - windowRect.top;
        }
        const success = new ClickBlock(x, y).createDOMObject();
        if (success) { // Only change state if it was successful
            if (ClickBlock.clickCooldown > 0) { // Stops cursor flash
                fallingWindow.style.cursor = "not-allowed";
                setTimeout(() => fallingWindow.style.cursor = "", ClickBlock.clickCooldown);
            }
            // Create extra squares on a cooldown, for dramatic effect
            for (let i = 1; i < Game.squaresPerClick; i++) {
                setTimeout(() => new Block(x, y).createDOMObject(), i * 100);
            }
        }
    });

    // Only do the intro tutorial if the game is not being loaded
    if (newGame) {
        const startText = "Welcome to the game! Your goal is to collect squares. Click the button below to close the tutorial, then click the empty area to start making squares!";
        openTutorial(startText, document.getElementById("falling"));
    }
}

/**
 * Plays a simple wave, using the Web Audio API
 * @param {number} frequency
 * @param {number} duration
 * @param {OscillatorType} type
 * @return {void}
 */
function playSound(frequency, duration=0.1, type="triangle") {
    const gainAmount = type === "square" ? 0.01 : 0.1; // Triangle waves are much quieter for some reason
    const context = new AudioContext();
    const oscillator = new OscillatorNode(context, {type: type, frequency: frequency});
    const gain = new GainNode(context)
    const now = context.currentTime;
    gain.gain.setValueAtTime(gainAmount, now);
    // Ramp stops clicking when audio stops playing
    gain.gain.linearRampToValueAtTime(0, now + duration - 0.02)
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(now + duration);
}

/**
 *
 * @type {[string, HTMLElement][]}
 */
const tutorialStack = []

/**
 * Sets text and displays the tutorial. Queues events if needed.
 * @param {string} text
 * @param {HTMLElement} elementOfInterest
 * @return {void}
 */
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

/**
 * Hides the tutorial. Calls openTutorial if the queue is not empty.
 * @return {void}
 */
function closeTutorial() {
    inTutorial = false;
    const tutorial = document.getElementById("tutorial");
    document.querySelector(".interesting").classList.remove("interesting");
    tutorial.style.display = "none";
    if (tutorialStack.length > 0) {
        openTutorial(...tutorialStack.pop())
    }
}