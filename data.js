/**
 * Static collection of relevant game information and methods.
 * @class
 */
class Game {
    static squares = 0;
    static squaresPerClick = 1;
    static bonusDiv = null;
    static bonusArea = [null, null];
    static bonusMultiplier = 2;

    /**
     * Updates the square count and upgrade elements.
     * @return {void}
     */
    static updateMenu() {
        document.getElementById("squareCount").textContent = Game.squares + "";
        Upgrade.checkUnlock();
    }

    /**
     * Add an amount to the squares. Does additional checking and saving as relevant.
     * @param {number} amount
     */
    static earn(amount) {
        this.squares += amount;
        this.updateMenu(); // Show squares
        TutorialTriggers.checkAllTriggers(); // Most triggers are square related in some way
        save(); // Save the squares
    }

    /**
     * Checks if an x-coordinate is within the bounds of the bonus area.
     * @param {number} x
     * @returns {boolean} `true` if the coordinate is in the bounds, otherwise `false`
     */
    static isInBonusArea(x) {
        const containerWidth = Block.container.getBoundingClientRect().width;
        if (Game.bonusArea[0] === null) return false;
        return x >= Game.bonusArea[0]/100 * containerWidth &&
            x <= Game.bonusArea[1]/100 * containerWidth;
    }
}

/**
 * Contains information for a falling Block (square).
 * @class
 */
class Block {
    static container = document.getElementById("falling");
    static value = 1;

    /**
     * Creates a new Block.
     * @constructor
     * @param {number} x
     * @param {number} y
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    /**
     * Creates the falling block on the page, and handles when it hits the bottom.
     * @returns {boolean}
     */
    createDOMObject() {
        const block = document.createElement("div");
        block.classList.add("fallingBlock");
        Block.container.append(block);
        const bounds = block.getBoundingClientRect();
        const containerBounds = Block.container.getBoundingClientRect();

        // Lock the block within the bounds of the area.
        const minX = bounds.width/2;
        const maxX = containerBounds.width - bounds.width/2;
        const minY = bounds.height/2;
        const maxY = containerBounds.height - bounds.height/2 - 32; // Small gap to fall

        this.x = Math.max(minX, this.x);
        this.x = Math.min(maxX, this.x);
        this.y = Math.max(minY, this.y);
        this.y = Math.min(maxY, this.y);


        // Center the block on the mouse, rather than the top left corner.
        block.style.left = this.x - bounds.width/2 + "px";
        block.style.top = this.y - bounds.height/2 + "px";

        // Clean up the block when it hits the bottom
        block.addEventListener("transitionend", () => {
            block.remove();
            // Map relative position from left to right to (110, 880) Hz (A2-A5)
            let frequency = this.x/Block.container.getBoundingClientRect().width*770+110;

            // Check if left or right side of the block is in the bonus area
            if (Game.isInBonusArea(this.x - bounds.width/2) || Game.isInBonusArea(this.x + bounds.width/2)) {
                frequency *= 2; // Communicate with a higher pitch
                Game.earn(Block.value * Game.bonusMultiplier);
            } else {
                Game.earn(Block.value);
            }
            // Maybe: Display particles?
            // Maybe: lock to A major scale?
            playSound(frequency);
        });

        // Set a timeout to the bottom of the page, so it transitions instead of immediately jumping
        setTimeout(() => {
            block.style.top = `calc(100% - ${block.getBoundingClientRect().height}px)`;
        }, 10)

        return true;
    }
}

/**
 * A block that's created when the user clicks.
 * @class
 */
class ClickBlock extends Block {
    static clickCooldown = 1000;
    static lastClick = Date.now() - ClickBlock.clickCooldown;

    /** Create a new ClickBlock
     * @constructor
     * @param {number} x
     * @param {number} y
     */
    constructor(x, y) {
        super(x, y);
    }

    /**
     * Creates a block, only if the cooldown has expired
     * @returns {boolean} `true` if the object was successfully created, otherwise `false`
     */
    createDOMObject() {
        const time = Date.now();
        if (time - ClickBlock.lastClick > ClickBlock.clickCooldown) {
            ClickBlock.lastClick = time;
            return super.createDOMObject();
        } else {
            // Flash red and make an error sound
            Block.container.style.backgroundColor = "#c55"
            playSound(100, 0.25, "square")
            return false;
        }
    }
}

/** A static collection of triggers that run if a condition is true.
 * @class
 */
class TutorialTriggers {
    static triggers = TutorialTriggers.initializeTriggers();

    /**
     * Create the triggers.
     * @returns {Map<Function, Function>} A `Map<Function, Function>` of triggers (keys) and what to do (values)
     */
    static initializeTriggers() {
        /**
         * A map that contains a key that returns a boolean if the value function should be run.
         * @type {Map<Function, Function>}
         */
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
           setTimeout(() => openTutorial(text, document.querySelector(".bonus")), 10);
           // .bonus doesn't exist when called, so wait a bit. This is hacky but it works (for now)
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

    /**
     * Iterate through all triggers. Run the value and delete the entry if the key evaluates as true.
     * @return {void}
     */
    static checkAllTriggers() {
        for (const key of TutorialTriggers.triggers.keys()) {
            if (key()) {
                TutorialTriggers.triggers.get(key)();
                TutorialTriggers.triggers.delete(key);
            }
        }
    }

    /**
     * Iterate through all triggers. If the key evaluates as true, delete the entry. Used for loading state.
     * @return {void}
     */
    static filterCompletedTriggers() {
        for (const key of TutorialTriggers.triggers.keys()) {
            if (key())
                TutorialTriggers.triggers.delete(key);
        }
    }
}

TutorialTriggers.initializeTriggers();

/**
 * Save the game to localStorage.
 * @return {void}
 */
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

/**
 * Load the game state from localStorage.
 * @return {boolean} `false` if no save exists, otherwise `true`.
 */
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
