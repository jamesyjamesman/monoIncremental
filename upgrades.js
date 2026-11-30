class Upgrade {
    static upgrades = [];
    constructor(name, cost, unlockCost, maxLevel) {
        Upgrade.upgrades.push(this);
        this.level = 1;
        this.maxLevel = maxLevel;
        this.name = name;
        this.cost = cost;
        this.unlockCost = unlockCost;
        this.locked = true;
    }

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

    increaseCost() {
        if (this.level === this.maxLevel) this.cost = Infinity;
    }

    static upgradeFactory(serializedUpgrade) {
        const upgrade = new (Upgrade.upgrades.find(up => up.name === serializedUpgrade.name).constructor)();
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

    static checkUnlock() {
        for (const upgrade of Upgrade.upgrades) {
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

class SpeedUpgrade extends Upgrade {
    constructor() {
        super("Decrease Click Cooldown", 10, 5, 5);
    }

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

class ValueUpgrade extends Upgrade {
    constructor() {
        super("Increase Square Value", 25, 15, 10);
    }

    purchase() {
        if (super.purchase()) {
            Block.value = Math.ceil(Block.value * 1.2);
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

class CountUpgrade extends Upgrade {
    constructor() {
        super("More Squares on Click", 100, 50, 5);
    }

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

class AutoUpgrade extends Upgrade {
    constructor() {
        super("Automatic Square Generator", 200, 115, 8);
        this.interval = null;
        this.delay = 5000;
    }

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

    createAutoBlock() {
        const rect = Block.container.getBoundingClientRect();
        const x = rect.width * Math.random();
        const y = rect.width * Math.random();
        new Block(x, y).createDOMObject();
    }
}

class AreaUpgrade extends Upgrade {
    constructor() {
        super("Bonus Value Area", 1000, 700, 4);
        this.widthPercent = 0.10;
        this.interval = null;
    }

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

    startBonusTimer() {
        if (this.interval) clearInterval(this.interval);
        setBonus(this);
        this.interval = setInterval(() =>
            setBonus(this), 10000);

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

new SpeedUpgrade();
new ValueUpgrade();
new CountUpgrade();
new AutoUpgrade();
new AreaUpgrade();

// and click and drag to spawn