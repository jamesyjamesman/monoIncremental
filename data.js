class Game {
    static squares = 0;

    static updateMenu() {
        document.getElementById("squareCount").textContent = Game.squares + "";
    }
}

class Block {
    static container = document.getElementById("falling");

    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.createDOMObject()
    }

    createDOMObject() {
        const block = document.createElement("div");
        block.classList.add("fallingBlock");
        block.style.left = this.x + "px";
        block.style.top = this.y + "px";
        block.addEventListener("transitionend", () => {
            block.remove();
            Game.squares++;
            Game.updateMenu();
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
            return false;
        }
    }
}