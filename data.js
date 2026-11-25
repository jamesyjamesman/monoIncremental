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
            playSound(this.x/Block.container.getBoundingClientRect().width*600+200)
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