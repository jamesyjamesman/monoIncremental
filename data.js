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
        save();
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
        Block.container.append(block);
        const bounds = block.getBoundingClientRect();
        const containerBounds = Block.container.getBoundingClientRect();

        const minX = bounds.width/2;
        const maxX = containerBounds.width - bounds.width/2;
        const minY = bounds.height/2;
        const maxY = containerBounds.height - bounds.height/2 - 32; // Small gap to fall

        this.x = Math.max(minX, this.x);
        this.x = Math.min(maxX, this.x);
        this.y = Math.max(minY, this.y);
        this.y = Math.min(maxY, this.y);


        block.style.left = this.x - bounds.width/2 + "px";
        block.style.top = this.y - bounds.height/2 + "px";
        block.addEventListener("transitionend", () => {
            block.remove();
            // Map relative position from left to right to (110, 880) Hz (A2-A5)
            let frequency = this.x/Block.container.getBoundingClientRect().width*770+110;

            if (Game.isInBonusArea(this.x - bounds.width/2) || Game.isInBonusArea(this.x + bounds.width/2)) {
                frequency *= 2;
                Game.earn(Block.value * Game.bonusMultiplier);
            } else {
                Game.earn(Block.value);
            }
            // Maybe: lock to A major scale?
            playSound(frequency)
        });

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
            playSound(100, 0.25, "square")
            return false;
        }
    }
}

class TutorialInProgressError extends Error {
    constructor() {
        super("Only one tutorial may be activated at once!");
    }
}

class TutorialTriggers {
    static triggers = TutorialTriggers.initializeTriggers();

    static initializeTriggers() {
        const triggers = new Map();

        // One square obtained
        triggers.set(() =>
            Game.squares > 0
        , () => {
            const text = "This is your current number of squares (currency). This is what you want to maximize! So, get clicking! Though, keep in mind there is a cooldown between clicks. Maybe there's a way to reduce that...?";
            openTutorial(text, document.getElementById("squares"));
        });

        // Cheapest upgrade unlocked
        triggers.set(() =>
            Game.squares >= Upgrade.upgrades.toSorted((a, b) => a.unlockCost - b.unlockCost)[0].unlockCost
        , () => {
           const text = "Upgrades are unlocked at a certain number of squares. Once you can afford them, indicated by the number of squares on the upgrade, you can purchase the upgrade. Upgrades can be purchased multiple times.";
           openTutorial(text, Upgrade.upgrades.toSorted((a, b) => a.unlockCost - b.unlockCost)[0].DOMObject)
        });

        // Bonus Area upgrade unlocked
        triggers.set(() =>
            Upgrade.upgrades.find(upgrade => upgrade.name === "Bonus Value Area").level > 1
        , () => {
           const text = "The bonus area is a small area at the bottom of the screen that grants a multiplier when squares fall into it. The multiplier is x2 or x3, depending on the level of the upgrade.";
           setTimeout(() => openTutorial(text, document.querySelector(".bonus")), 10); // .bonus doesn't exist when called, so wait a bit. This is hacky but it works (for now)
        });

        // Every upgrade unlocked
        triggers.set(() =>
            Upgrade.upgrades.reduce((a, b) => a && b.level > 1, true)
        , () => {
           const text = "You've unlocked every upgrade! But can you max them all out?";
           openTutorial(text, document.getElementById("shop"));
        });

        // Every upgrade maxed
        triggers.set(() =>
            Upgrade.upgrades.reduce((a, b) => a && b.level === b.maxLevel, true)
        , () => {
            const text = "You have maxed out every upgrade! That's all there is to the game. But, your number of squares can grow ever larger...";
            openTutorial(text, document.getElementById("shop"));
        });

        // 100,000 squares reached
        triggers.set(() =>
            Game.squares > 1e5
        , () => {
            const text = `You have ${Game.squares} squares... Isn't it about time to quit?`;
            openTutorial(text, document.getElementById("squares"));
        });

        // 1,000,000 squares reached
        triggers.set(() =>
            Game.squares > 1e6
        , () => {
            const text = `You have ${Game.squares} squares. Please stop.`;
            openTutorial(text, document.getElementById("squares"));
        });

        // Infinity squares reached (cheating)
        triggers.set(() =>
            Game.squares === Infinity
        , () => {
            const text = "Cheater.";
            openTutorial(text, document.getElementById("squares"));
            setTimeout(() => window.location.reload(), 5000);
        });

        return triggers;
    }

    static checkAllTriggers() {
        for (const key of TutorialTriggers.triggers.keys()) {
            if (key()) {
                try {
                    TutorialTriggers.triggers.get(key)();
                    TutorialTriggers.triggers.delete(key);
                } catch (e) {
                    if (e instanceof TutorialInProgressError) {}
                    else throw e;
                } // Multiple triggers can happen at once,
                // but the tutorial can only be activated once at a time.
                // Simply discard the attempt and try again later.
            }
        }
    }

    static filterCompletedTriggers() {
        for (const key of TutorialTriggers.triggers.keys()) {
            if (key())
                TutorialTriggers.triggers.delete(key);
        }
    }
}

TutorialTriggers.initializeTriggers();


function save() {
    // Convert static Game entries to an object
    const game = {}
    Object.entries(Game).forEach(entry => game[entry[0]] = entry[1]);
    const saveData = {
        game: game,
        upgrades: Upgrade.upgrades,
        blockValue: Block.value,
        clickCooldown: ClickBlock.clickCooldown
    }
    localStorage.setItem("save", JSON.stringify(saveData));
}

function load() {
    let saveData = localStorage.getItem("save");
    if (!saveData) return false;

    saveData = JSON.parse(saveData);
    Game.squares = saveData.game.squares;
    Game.bonusMultiplier = saveData.game.bonusMultiplier;
    Game.squaresPerClick = saveData.game.squaresPerClick;
    Block.value = saveData.blockValue;
    ClickBlock.clickCooldown = saveData.clickCooldown;

    const newUpgrades = [];
    saveData.upgrades.forEach(upgrade => newUpgrades.push(Upgrade.upgradeFactory(upgrade)));
    Upgrade.upgrades = newUpgrades;
    TutorialTriggers.filterCompletedTriggers();
    Game.updateMenu();
    return true;
}
