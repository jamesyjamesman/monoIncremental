class Game {
    static squares = 0;
    static squaresPerClick = 1;
    static bonusDiv = null;
    static bonusArea = [null, null];
    static bonusMultiplier = 2;

    static updateMenu() {
        document.getElementById("squareCount").textContent = Game.squares + "";
        Upgrade.checkUnlock();
    }

    static earn(amount) {
        this.squares += amount;
        this.updateMenu();
    }

    static isInBonusArea(x) {
        const containerWidth = Block.container.getBoundingClientRect().width;
        if (Game.bonusArea[0] === null) return false;
        console.log(x)
        console.log(Game.bonusArea[0]/100 * containerWidth)
        return x >= Game.bonusArea[0]/100 * containerWidth &&
            x <= Game.bonusArea[1]/100 * containerWidth;
    }
}

class Block {
    static container = document.getElementById("falling");
    static value = 1;

    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    createDOMObject() {
        const block = document.createElement("div");
        block.classList.add("fallingBlock");
        block.style.left = this.x + "px";
        block.style.top = this.y + "px";
        block.addEventListener("transitionend", () => {
            block.remove();
            // Map relative position from left to right to (110, 880) Hz (A2-A5)
            let frequency = this.x/Block.container.getBoundingClientRect().width*770+110;

            if (Game.isInBonusArea(this.x)) {
                frequency *= 2;
                Game.earn(Block.value * Game.bonusMultiplier);
            } else {
                Game.earn(Block.value);
            }
            // Rounds frequency to a common note frequency
            // TODO: Lock to A major scale?
            // const noteFrequency = Math.round(12 * (Math.log(frequency/440)/Math.log(2)))+69;
            playSound(frequency)
        });
        Block.container.append(block);

        setTimeout(() => {
            block.style.top = `calc(100% - ${block.getBoundingClientRect().height}px)`;
        }, 10)

        return true;
    }
}

class ClickBlock extends Block {
    static clickCooldown = 1000;
    static lastClick = Date.now() - ClickBlock.clickCooldown;
    constructor(x, y) {
        super(x, y);
    }

    createDOMObject() {
        const time = Date.now();
        if (time - ClickBlock.lastClick > ClickBlock.clickCooldown) {
            ClickBlock.lastClick = time;
            return super.createDOMObject();
        } else {
            Block.container.style.backgroundColor = "#c55"
            playSound(100, 0.25)
            return false;
        }
    }
}

function playSound(frequency, duration=0.1) {
    const context = new AudioContext();
    const oscillator = new OscillatorNode(context, {type: "square", frequency: frequency});
    const gain = new GainNode(context, {gain: 0.01})
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}