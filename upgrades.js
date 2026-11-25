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

        const title = document.createElement("span");
        title.textContent = this.name;
        title.classList.add("upgradeTitle");

        const costContainer = document.createElement("div");
        const costAmount = document.createElement("span");
        if (this.level < this.maxLevel) {
            costAmount.textContent = this.cost + "";
        } else {
            costAmount.textContent = "∞";
        }

        const squareIcon = document.createElement("square");
        squareIcon.classList.add("squareIcon");

        costContainer.append(squareIcon);
        costContainer.append(costAmount);

        container.append(title);
        container.append(costContainer);

        container.addEventListener("click", () => this.purchase())

        if (this.DOMObject)
            this.DOMObject.replaceWith(container)
        else
            document.getElementById("shop").append(container);
        this.DOMObject = container;

    }

    purchase() {
        if (Game.squares >= this.cost && this.level <= this.maxLevel) {
            Game.earn(-this.cost);
            this.level++;
            this.increaseCost();
            this.createDOMObject();
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {}

    static checkUnlock() {
        for (const upgrade of Upgrade.upgrades) {
            if (upgrade.locked && Game.squares >= upgrade.unlockCost) {
                upgrade.createDOMObject();
                upgrade.locked = false;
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
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost = levelSwitch(this.level);

        function levelSwitch(level) {
            switch (level) {
                case 2: return 100;
                case 3: return 2000;
                case 4: return 10000;
                case 5: return Number.MAX_VALUE;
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
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost *= 2;
    }
}

class CountUpgrade extends Upgrade {
    constructor() {
        super("More Squares on Click", 100, 50, 5);
    }

    purchase() {
        if (super.purchase()) {
            Game.squaresPerClick += 1;
            return true;
        } else {
            return false;
        }
    }

    increaseCost() {
        this.cost = levelSwitch(this.level);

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

new SpeedUpgrade();
new ValueUpgrade();
new CountUpgrade();

//todo auto clicker, and range where you get double or something that moves around on the bottom