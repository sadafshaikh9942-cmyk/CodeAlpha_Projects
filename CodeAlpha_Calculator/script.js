
const currentDisplay = document.getElementById("current");
const previousDisplay = document.getElementById("previous");

let currentInput = "0";
let previousInput = "";
let operator = null;
let shouldReset = false;

function updateDisplay() {
  currentDisplay.textContent = currentInput;
  previousDisplay.textContent = previousInput;
}

function formatResult(number) {
  if (!Number.isFinite(number)) {
    return "Error";
  }

  return String(Number(number.toPrecision(12)));
}

function appendNumber(number) {
  if (currentInput === "Error" || shouldReset) {
    currentInput = number;
    shouldReset = false;
  } else if (currentInput === "0") {
    currentInput = number;
  } else if (currentInput.replace("-", "").length < 15) {
    currentInput += number;
  }

  updateDisplay();
}

function appendDecimal() {
  if (currentInput === "Error" || shouldReset) {
    currentInput = "0";
    shouldReset = false;
  }

  if (!currentInput.includes(".")) {
    currentInput += ".";
  }

  updateDisplay();
}

function chooseOperator(nextOperator) {
  if (currentInput === "Error") return;

  if (operator && !shouldReset) {
    calculate();
  }

  previousInput = currentInput;
  operator = nextOperator;
  shouldReset = true;

  updateDisplay();
}

function calculate() {
  if (!operator || previousInput === "") return;

  const firstNumber = Number(previousInput);
  const secondNumber = Number(currentInput);

  let result;

  switch (operator) {
    case "+":
      result = firstNumber + secondNumber;
      break;

    case "-":
      result = firstNumber - secondNumber;
      break;

    case "*":
      result = firstNumber * secondNumber;
      break;

    case "/":
      result = secondNumber === 0
        ? NaN
        : firstNumber / secondNumber;
      break;

    default:
      return;
  }

  const operation = `${previousInput} ${operator} ${currentInput} =`;

  currentInput = formatResult(result);
  previousInput = operation;
  operator = null;
  shouldReset = true;

  updateDisplay();
}

function clearCalculator() {
  currentInput = "0";
  previousInput = "";
  operator = null;
  shouldReset = false;

  updateDisplay();
}

function deleteNumber() {
  if (currentInput === "Error" || shouldReset) {
    currentInput = "0";
    shouldReset = false;
  } else {
    currentInput = currentInput.slice(0, -1);

    if (currentInput === "" || currentInput === "-") {
      currentInput = "0";
    }
  }

  updateDisplay();
}

function percentage() {
  if (currentInput === "Error") return;

  currentInput = formatResult(Number(currentInput) / 100);
  shouldReset = true;

  updateDisplay();
}

function toggleSign() {
  if (currentInput === "Error") return;

  if (currentInput !== "0") {
    currentInput = currentInput.startsWith("-")
      ? currentInput.slice(1)
      : "-" + currentInput;
  }

  updateDisplay();
}

// Mouse / touch controls

document.querySelectorAll(".key").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.number !== undefined) {
      appendNumber(button.dataset.number);
    }

    if (button.dataset.operator) {
      chooseOperator(button.dataset.operator);
    }

    const action = button.dataset.action;

    switch (action) {
      case "clear":
        clearCalculator();
        break;

      case "delete":
        deleteNumber();
        break;

      case "percent":
        percentage();
        break;

      case "decimal":
        appendDecimal();
        break;

      case "sign":
        toggleSign();
        break;

      case "calculate":
        calculate();
        break;
    }
  });
});

// Keyboard support

document.addEventListener("keydown", event => {
  const key = event.key;

  if (/^[0-9]$/.test(key)) {
    appendNumber(key);
  } else if (key === ".") {
    appendDecimal();
  } else if (["+", "-", "*", "/"].includes(key)) {
    event.preventDefault();
    chooseOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  } else if (key === "Backspace") {
    deleteNumber();
  } else if (key === "Escape") {
    clearCalculator();
  } else if (key === "%") {
    percentage();
  }
});

updateDisplay();
