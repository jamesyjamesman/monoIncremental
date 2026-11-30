/**
 * An upgrade.
 * @class
 */
class Upgrade {
    /**
     * A static collection of all upgrades.
     * @type {Upgrade[]}
     */
    static upgrades = [];

    /**
     * @constructor
     * @param {string} name
     * @param {number} cost
     * @param {number} unlockCost
     * @param {number} maxLevel
     */
    constructor(name, cost, unlockCost, maxLevel) {
        Upgrade.upgrades.push(this);
        this.level = 1;
        this.maxLevel = maxLevel;
        this.name = name;
        this.cost = cost;
        this.unlockCost = unlockCost;
        this.locked = true;
    }

    /**
     * Create the upgrade's DOM Object. Appends it if one doesn't already exist, otherwise replaces the existing one.
     * @return {void}
     */
    createDOMObject() {
        const container = document.createElement("div");
        container.classList.add("upgrade");
        if (this.locked) {
            container.classList.add("locked");
        }

        const title = document.createElement("span");
        title.textContent = this.name;
        title.classList.add("upgradeTitle");

        const costContainer = document.createElement("div");
        const costAmount = document.createElement("span");
        if (this.cost === Infinity)
            costAmount.textContent = "∞";
        else
            costAmount.textContent = this.cost + "";

        const squareIcon = document.createElement("square");
        squareIcon.classList.add("squareIcon");

        costContainer.append(squareIcon);
        costContainer.append(costAmount);

        container.append(title);
        container.append(costContainer);

        container.addEventListener("click", () => this.purchase())

        if (this.DOMObject)
            this.DOMObject.replaceWith(container);
        else
            document.getElementById("shop").append(container);
        this.DOMObject = container;
    }

    /**
     * Purchases the upgrade. Subtracts the cost from the Game's squares.
     * @returns {boolean} `true` if the upgrade was successfully purchased, otherwise `false`.
     */
    purchase() {
        if (Game.squares >= this.cost && this.level <= this.maxLevel) {
            this.level++;
            Game.earn(-this.cost);
            this.increaseCost();
            this.locked = Game.squares < this.cost;
            this.createDOMObject();
            return true;
        } else {
            return false;
        }
    }

    /**
     * Increases the cost of the upgrade.
     * @return {void}
     */
    increaseCost() {
        if (this.level === this.maxLevel) this.cost = Infinity;
    }

    /**
     * Takes a serialized object, and returns a deserialized version. Starts any intervals if needed.
     * @param {Object} serializedUpgrade
     * @returns {Upgrade}
     */
    static upgradeFactory(serializedUpgrade) {
        // Find the relevant upgrade and make a new one
        // Why make a new one? I don't think there's a reason, but it's cool!
        const upgrade = new (Upgrade.upgrades.find(up => up.name === serializedUpgrade.name).constructor)();
        // Insert the keys and values from the serialized object.
        for (const [key, value] of Object.entries(serializedUpgrade)) {
            upgrade[key] = value;
        }
        if (upgrade.level === upgrade.maxLevel) upgrade.cost = Infinity // Infinity serializes as null
        upgrade.DOMObject = undefined; // HTML elements do not serialize well

        if (upgrade.level > 1 || Game.squares > upgrade.unlockCost)
            upgrade.createDOMObject();

        // Start intervals if the upgrade has been purchased
        if (upgrade.level > 1) {
            if (upgrade instanceof AutoUpgrade) {
                upgrade.interval = setInterval(() => upgrade.createAutoBlock(), upgrade.delay);
                // Note: Due to browser limitations, sounds won't play until the user clicks something.
            } else if (upgrade instanceof AreaUpgrade) {
                upgrade.interval = null;
                upgrade.startBonusTimer();
            }
        }
        return upgrade;
    }

    /**
     * Lock/unlock upgrades and regenerate their HTML elements if needed.
     * @return {void}
     */
    static checkUnlock() {
        for (const upgrade of Upgrade.upgrades) {
            // This logic is a bit of a nightmare, but here's the idea:
            // Regenerate the object if:
            // 1. The user has just reached enough squares to unlock the upgrade for the *first* time,
            // 2. The user can now afford the upgrade's actual cost, or
            // 3. The user can no longer afford the upgrade's actual cost
            // The lock property must be set accordingly.
            if (!upgrade.DOMObject && Game.squares >= upgrade.unlockCost && Game.squares >= upgrade.cost ||
            upgrade.locked && Game.squares >= upgrade.cost) {
                upgrade.locked = false;
                upgrade.createDOMObject();
            } else if (!upgrade.DOMObject && Game.squares >= upgrade.unlockCost && Game.squares < upgrade.cost ||
            !upgrade.locked && Game.squares < upgrade.cost) {
                upgrade.locked = true;
                upgrade.createDOMObject();
            }
        }
    }
}

/**
 * An upgrade that decreases the click cooldown.
 * @class
 */
class SpeedUpgrade extends Upgrade {
    /**
     * Calls the super constructor with default values.
     * @constructor
     */
    constructor() {
        super("Decrease Click Cooldown", 10, 5, 5);
    }

    /**
     * Purchase the upgrade and reduce the click cooldown by a factor of 2.
     * @returns {boolean} `true` if the purchase succeeded, otherwise `false`
     */
    purchase() {
        if (super.purchase()) {
            if (this.level < this.maxLevel)
                ClickBlock.clickCooldown /= 2;
            else
                ClickBlock.clickCooldown = 0;
            save()
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost = levelSwitch(this.level);
        super.increaseCost();

        function levelSwitch(level) {
            switch (level) {
                case 2: return 100;
                case 3: return 2000;
                case 4: return 10000;
                case 5: return Infinity;
                default: throw new Error("Invalid level");
            }
        }
    }
}

/**
 * An upgrade that increases the block value.
 * @class
 */
class ValueUpgrade extends Upgrade {
    /**
     * Calls the super constructor with default values.
     * @constructor
     */
    constructor() {
        super("Increase Square Value", 25, 15, 10);
    }

    /**
     * Purchase the upgrade increase the block's value by a factor of 1.3.
     * @returns {boolean} `true` if the purchase succeeded, otherwise `false`
     */
    purchase() {
        if (super.purchase()) {
            Block.value = Math.ceil(Block.value * 1.3);
            save()
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost *= 2;
        super.increaseCost();
    }
}

/**
 * An upgrade that increases the squares per click.
 * @class
 */
class CountUpgrade extends Upgrade {
    /**
     * Calls the super constructor with default values.
     * @constructor
     */
    constructor() {
        super("More Squares on Click", 100, 50, 5);
    }

    /**
     * Purchase the upgrade and increase the squares generated per click by 1.
     * @returns {boolean} `true` if the purchase succeeded, otherwise `false`
     */
    purchase() {
        if (super.purchase()) {
            Game.squaresPerClick += 1;
            save()
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost = levelSwitch(this.level);
        super.increaseCost();

        function levelSwitch(level) {
            switch (level) {
                case 2: return 500;
                case 3: return 2500;
                case 4: return 15000;
                case 5: return Number.MAX_VALUE;
                default: throw new Error("Invalid level");
            }
        }
    }
}

/**
 * An upgrade that decreases the square auto-spawn cooldown.
 * @class
 */
class AutoUpgrade extends Upgrade {
    /**
     * Calls the super constructor with default values. Sets the base delay.
     * @constructor
     */
    constructor() {
        super("Automatic Square Generator", 200, 115, 8);
        this.interval = null;
        this.delay = 5000;
    }

    /**
     * Purchase the upgrade and reduce the spawn delay by a factor of 1.8. Starts the interval for spawning blocks.
     * @returns {boolean} `true` if the purchase succeeded, otherwise `false`
     */
    purchase() {
        if (super.purchase()) {
            this.delay /= 1.8;
            if (this.interval)
                clearInterval(this.interval);
            this.interval = setInterval(() => this.createAutoBlock(), this.delay);
            save()
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost = Math.ceil(this.cost * 1.8);
        super.increaseCost();
    }

    /**
     * Creates a block at a random position.
     * @return {void}
     */
    createAutoBlock() {
        const rect = Block.container.getBoundingClientRect();
        const x = rect.width * Math.random();
        const y = rect.height * Math.random();
        new Block(x, y).createDOMObject();
    }
}

/**
 * An upgrade that increases the bonus area's size and multiplier.
 * @class
 */
class AreaUpgrade extends Upgrade {
    /**
     * Calls the super constructor with default values. Sets the base width.
     * @constructor
     */
    constructor() {
        super("Bonus Value Area", 1000, 700, 4);
        this.widthPercent = 0.10;
        this.interval = null;
    }

    /**
     * Purchase the upgrade and increase the width of the upgrade by a factor of 2. If it's maxed, increase the multiplier from 2 to 3.
     * @returns {boolean} `true` if the purchase succeeded, otherwise `false`
     */
    purchase() {
        if (super.purchase()) {
            if (this.level === 2) this.startBonusTimer();
            this.widthPercent *= 2;
            if (this.level === this.maxLevel) Game.bonusMultiplier = 3;
            this.startBonusTimer();
            save()
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost *= 2;
        super.increaseCost();
    }

    /**
     * Starts/resets the interval for the bonus area.
     * @return {void}
     */
    startBonusTimer() {
        if (this.interval) clearInterval(this.interval);
        setBonus(this);
        this.interval = setInterval(() =>
            setBonus(this), 10000);

        /**
         * Create the element for the bonus area.
         * @param {AreaUpgrade} context
         * @return {void}
         */
        function setBonus(context) {
            const containerWidth = Block.container.getBoundingClientRect().width;
            const absoluteWidth = containerWidth * context.widthPercent;
            const percentWidth = absoluteWidth/containerWidth * 100;
            const bonusDiv = document.createElement("div");
            const oldBonus = document.querySelector(".bonus");
            if (oldBonus) {
                bonusDiv.classList = oldBonus.classList; // Maintain interesting class for tutorial
            } else {
                bonusDiv.classList.add("bonus");
            }
            // Use percent based positioning for window resizing
            bonusDiv.style.width = percentWidth + "%";
            const percentLeft = Math.random()*(containerWidth - absoluteWidth) / containerWidth * 100;
            bonusDiv.style.left = percentLeft + "%";
            bonusDiv.style.top = `calc(${Block.container.getBoundingClientRect().height}px - 1rem)`;
            if (Game.bonusDiv) Game.bonusDiv.remove();
            Game.bonusDiv = bonusDiv;
            Game.bonusArea = [percentLeft, percentLeft+percentWidth];
            Block.container.append(bonusDiv);
        }
    }
}

// Initialize upgrades
new SpeedUpgrade();
new ValueUpgrade();
new CountUpgrade();
new AutoUpgrade();
new AreaUpgrade();
// Maybe: Upgrade to click and drag blocks?