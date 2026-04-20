const quote = document.getElementById("quote");
const input = document.getElementById("input");
const timeDisplay = document.getElementById("time");
const wpmDisplay = document.getElementById("wpm");
const accuracyDisplay = document.getElementById("accuracy");
const resetBtn = document.getElementById("reset");

let timeLeft = 60;
let timerStarted = false;
let timer;

// Start timer when user starts typing
input.addEventListener("input", () => {
    if (!timerStarted) {
        startTimer();
        timerStarted = true;
    }

    checkTyping();
});

function startTimer() {
    timer = setInterval(() => {
        timeLeft--;
        timeDisplay.innerText = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timer);
            input.disabled = true;
        }
    }, 1000);
}

function checkTyping() {
    let originalText = quote.innerText;
    let typedText = input.value;

    // Calculate accuracy
    let correctChars = 0;

    for (let i = 0; i < typedText.length; i++) {
        if (typedText[i] === originalText[i]) {
            correctChars++;
        }
    }

    let accuracy = Math.round((correctChars / typedText.length) * 100) || 0;
    accuracyDisplay.innerText = accuracy;

    // Calculate WPM
    let wordsTyped = typedText.trim().split(" ").length;
    let timeUsed = (60 - timeLeft) / 60;

    let wpm = Math.round(wordsTyped / timeUsed) || 0;
    wpmDisplay.innerText = wpm;
}

// Reset button
resetBtn.addEventListener("click", () => {
    clearInterval(timer);
    timeLeft = 60;
    timerStarted = false;

    input.disabled = false;
    input.value = "";

    timeDisplay.innerText = 60;
    wpmDisplay.innerText = 0;
    accuracyDisplay.innerText = 0;
});