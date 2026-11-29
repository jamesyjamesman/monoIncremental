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
        TutorialTriggers.checkAllTriggers(); // Most triggers are square related somehow
    }

    static isInBonusArea(x) {
        const containerWidth = Block.container.getBoundingClientRect().width;
        if (Game.bonusArea[0] === null) return false;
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
            // Maybe: lock to A major scale?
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

class TutorialTriggers {
    static triggers = TutorialTriggers.initializeTriggers();

    static initializeTriggers() {
        const triggers = new Map();

        triggers.set(() =>
            Game.squares > 0
        , () => {
            const text = "This is your current number of squares (currency). This is what you want to maximize! So, get clicking!";
            openTutorial(text, document.getElementById("squares"));
        });

        triggers.set(() =>
            Game.squares >= Upgrade.upgrades.toSorted((a, b) => a.unlockCost - b.unlockCost)[0].unlockCost
        , () => {
           const text = "Upgrades are unlocked at a certain number of squares. Once you can afford them, indicated by the number of squares on the upgrade, you can purchase the upgrade. Upgrades can be purchased multiple times.";
           openTutorial(text, Upgrade.upgrades.toSorted((a, b) => a.unlockCost - b.unlockCost)[0].DOMObject)
        });
        return triggers;
    }

    static checkAllTriggers() {
        for (const key of TutorialTriggers.triggers.keys()) {
            if (key()) {
                TutorialTriggers.triggers.get(key)();
                TutorialTriggers.triggers.delete(key);
            }
        }
    }
}

TutorialTriggers.initializeTriggers();
