//Written by Ryan Andersen A02288683 for CS5410
import { GameManager } from "./gameManager.js";
import { InputManager } from "./InputManager.js";
import { ParticleSystem } from "./particleSystem.js";
import { Renderer } from "./renderer.js";
import { UIManager } from "./UIManager.js";

function main() {
    let prevTime = performance.now();
    let elapsedTime;
    let timeRan = 0;

    let gameManager = GameManager.getInstance();
    let inputManager = InputManager.getInstance();
    let renderer = Renderer.getInstance();
    const flight = document.getElementById('touch-flight');
    for (const button of flight.querySelectorAll('button')) {
        let pressed = null;
        function release(){if(pressed!==null){window.dispatchEvent(new KeyboardEvent('keyup',{key:pressed}));pressed=null;}}
        button.addEventListener('pointerdown',event=>{
            event.preventDefault();button.setPointerCapture(event.pointerId);
            pressed=InputManager.controls[button.dataset.flight];
            window.dispatchEvent(new KeyboardEvent('keydown',{key:pressed}));
        });
        ['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,release));
        window.addEventListener('blur',release);
    }
    
    /** @type {FrameRequestCallback} */
    function gameLoop(timeStamp){
        elapsedTime = timeStamp - prevTime;
        prevTime = timeStamp;
        update(elapsedTime);
        render();
        requestAnimationFrame(gameLoop);
    }

    function render(){
        renderer.drawGame(elapsedTime);
    }

    function update(elapsedTime){
        inputManager.processInputs(elapsedTime);
        gameManager.tick(elapsedTime);
        ParticleSystem.tick(elapsedTime);
        UIManager.getInstance().tick(elapsedTime);
        flight.hidden = UIManager.getInstance().inAMenu;
        timeRan += elapsedTime;
    }
    
    requestAnimationFrame(gameLoop);
}

// Adjust canvas display size to be a whole integer multiple when upscaling.
// In combination with the CSS on the canvas, this ensures that we get nice sharp pixels
// when we upscale. For downscaling, we will probably want to compare the different
// downsampling methods on final assets. Downsampling cases should be easiest using CSS
// media queries if we need to only permit downscaling by powers of two since we don't
// want to downsample to smaller than 16x16 tile size.
function scaleCanvas() {
    const gameCanvas = document.getElementById('canvas');
    const gameHeight = Number.parseInt(gameCanvas.getAttribute('height'));
    
    if (window.innerHeight > gameHeight) {
        const gameWidth = Number.parseInt(gameCanvas.getAttribute('width'));
        const sizeScaleFactor = Math.floor(window.innerHeight / gameHeight);
        gameCanvas.style.width = `${gameWidth * sizeScaleFactor}px`;
        gameCanvas.style.height = `${gameHeight * sizeScaleFactor}px`;
    } else {
        gameCanvas.style.height = '';
        gameCanvas.style.width = '';
    }
}
document.addEventListener("DOMContentLoaded", scaleCanvas);
window.addEventListener("resize", scaleCanvas);
document.addEventListener("DOMContentLoaded", main);
