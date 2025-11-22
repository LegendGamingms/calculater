class Calculator {
    constructor(previousOperandTextElement, currentOperandTextElement) {
        this.previousOperandTextElement = previousOperandTextElement;
        this.currentOperandTextElement = currentOperandTextElement;
        this.clear();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
    }

    delete() {
        if (this.currentOperand === '0') return;
        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') {
            this.currentOperand = '0';
        }
    }

    appendNumber(number) {
        if (number === '.' && this.currentOperand.includes('.')) return;
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currentOperand === '') return;
        if (this.previousOperand !== '') {
            this.compute();
        }
        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '0';
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);
        if (isNaN(prev) || isNaN(current)) return;

        let symbol = '';
        switch (this.operation) {
            case '+':
            case 'add':
                computation = prev + current;
                symbol = '+';
                break;
            case '-':
            case 'subtract':
                computation = prev - current;
                symbol = '-';
                break;
            case '×':
            case 'multiply':
                computation = prev * current;
                symbol = '×';
                break;
            case '÷':
            case 'divide':
                if (current === 0) {
                    alert("Cannot divide by zero");
                    return;
                }
                computation = prev / current;
                symbol = '÷';
                break;
            case 'power':
                computation = Math.pow(prev, current);
                symbol = '^';
                break;
            default:
                return;
        }

        this.currentOperand = computation;
        this.operation = undefined;
        this.previousOperand = '';
        this.updateDisplay();

        // Save to history
        const expression = `${prev} ${symbol} ${current}`;
        saveHistory(expression, computation);
    }

    scientificOperation(action) {
        const current = parseFloat(this.currentOperand);
        if (isNaN(current)) return;

        let result;
        let expression;

        switch (action) {
            case 'sin':
                result = Math.sin(current * Math.PI / 180); // Degrees
                expression = `sin(${current})`;
                break;
            case 'cos':
                result = Math.cos(current * Math.PI / 180);
                expression = `cos(${current})`;
                break;
            case 'tan':
                result = Math.tan(current * Math.PI / 180);
                expression = `tan(${current})`;
                break;
            case 'log':
                result = Math.log10(current);
                expression = `log(${current})`;
                break;
            case 'ln':
                result = Math.log(current);
                expression = `ln(${current})`;
                break;
            case 'sqrt':
                if (current < 0) {
                    alert("Invalid input");
                    return;
                }
                result = Math.sqrt(current);
                expression = `√(${current})`;
                break;
            case 'pi':
                this.currentOperand = Math.PI;
                this.updateDisplay();
                return;
            default:
                return;
        }

        this.currentOperand = result;
        this.updateDisplay();
        saveHistory(expression, result);
    }

    getDisplayNumber(number) {
        const stringNumber = number.toString();
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }
        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        this.currentOperandTextElement.innerText = this.getDisplayNumber(this.currentOperand);
        if (this.operation != null) {
            const operationSymbols = {
                'add': '+',
                'subtract': '-',
                'multiply': '×',
                'divide': '÷',
                'power': '^'
            };
            const symbol = operationSymbols[this.operation] || this.operation;
            this.previousOperandTextElement.innerText =
                `${this.getDisplayNumber(this.previousOperand)} ${symbol}`;
        } else {
            this.previousOperandTextElement.innerText = '';
        }
    }
}

// History API Functions
async function saveHistory(expression, result) {
    try {
        const response = await fetch('/api/history', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ expression, result })
        });
        if (response.ok) {
            loadHistory();
        }
    } catch (error) {
        console.error('Error saving history:', error);
    }
}

async function loadHistory() {
    try {
        const response = await fetch('/api/history');
        const history = await response.json();
        renderHistory(history);
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

function renderHistory(history) {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="history-expression">${item.expression}</div>
            <div class="history-result">= ${item.result}</div>
        `;
        div.addEventListener('click', () => {
            if (document.getElementById('calculator-view').classList.contains('hidden')) {
                // Switch back to calculator if in converter mode
                document.getElementById('mode-select').value = 'standard'; // or scientific
                switchMode('standard');
            }
            calculator.currentOperand = item.result.toString();
            calculator.updateDisplay();
            toggleHistory(); // Close panel
        });
        historyList.appendChild(div);
    });
}

// Converter Logic
const units = {
    temperature: ['Celsius', 'Fahrenheit', 'Kelvin'],
    area: ['Square Meter', 'Square Feet', 'Acres']
};

function populateUnits(type) {
    const unit1 = document.getElementById('conv-unit-1');
    const unit2 = document.getElementById('conv-unit-2');
    unit1.innerHTML = '';
    unit2.innerHTML = '';

    units[type].forEach(unit => {
        unit1.add(new Option(unit, unit));
        unit2.add(new Option(unit, unit));
    });

    // Set defaults
    if (type === 'temperature') {
        unit2.value = 'Fahrenheit';
    } else {
        unit2.value = 'Square Feet';
    }
}

function convert() {
    const type = document.querySelector('.conv-btn.active').dataset.type;
    const val = parseFloat(document.getElementById('conv-input-1').value);
    const u1 = document.getElementById('conv-unit-1').value;
    const u2 = document.getElementById('conv-unit-2').value;
    const resField = document.getElementById('conv-input-2');

    if (isNaN(val)) {
        resField.value = '';
        return;
    }

    let result;

    if (type === 'temperature') {
        let celsius;
        // Convert to Celsius first
        if (u1 === 'Celsius') celsius = val;
        else if (u1 === 'Fahrenheit') celsius = (val - 32) * 5 / 9;
        else if (u1 === 'Kelvin') celsius = val - 273.15;

        // Convert from Celsius to target
        if (u2 === 'Celsius') result = celsius;
        else if (u2 === 'Fahrenheit') result = (celsius * 9 / 5) + 32;
        else if (u2 === 'Kelvin') result = celsius + 273.15;
    } else if (type === 'area') {
        let sqMeters;
        // Convert to Sq Meters first
        if (u1 === 'Square Meter') sqMeters = val;
        else if (u1 === 'Square Feet') sqMeters = val / 10.764;
        else if (u1 === 'Acres') sqMeters = val * 4046.86;

        // Convert from Sq Meters to target
        if (u2 === 'Square Meter') result = sqMeters;
        else if (u2 === 'Square Feet') result = sqMeters * 10.764;
        else if (u2 === 'Acres') result = sqMeters / 4046.86;
    }

    resField.value = parseFloat(result.toFixed(4));
}

// UI Logic & Event Listeners
const numberButtons = document.querySelectorAll('[data-number]');
const operationButtons = document.querySelectorAll('[data-action]');
const previousOperandTextElement = document.getElementById('history');
const currentOperandTextElement = document.getElementById('current-input');
const historyPanel = document.getElementById('history-panel');
const historyToggle = document.getElementById('history-toggle');
const closeHistoryBtn = document.getElementById('close-history');
const menuBtn = document.getElementById('menu-btn');
const menuOverlay = document.getElementById('menu-overlay');
const menuItems = document.querySelectorAll('.menu-item');
const scientificKeys = document.getElementById('scientific-keys');
const calculatorView = document.getElementById('calculator-view');
const converterView = document.getElementById('converter-view');
const convBtns = document.querySelectorAll('.conv-btn');
const convInputs = document.querySelectorAll('.converter-inputs input, .converter-inputs select');

const calculator = new Calculator(previousOperandTextElement, currentOperandTextElement);

function toggleHistory() {
    historyPanel.classList.toggle('open');
}

function toggleMenu() {
    menuOverlay.classList.toggle('open');
}

function switchMode(mode) {
    if (mode === 'converter') {
        calculatorView.classList.add('hidden');
        converterView.classList.remove('hidden');
        populateUnits('temperature'); // Default
    } else {
        calculatorView.classList.remove('hidden');
        converterView.classList.add('hidden');
        if (mode === 'scientific') {
            scientificKeys.classList.remove('hidden');
        } else {
            scientificKeys.classList.add('hidden');
        }
    }
    toggleMenu(); // Close menu after selection
}

historyToggle.addEventListener('click', toggleHistory);
closeHistoryBtn.addEventListener('click', toggleHistory);
menuBtn.addEventListener('click', toggleMenu);
menuOverlay.addEventListener('click', (e) => {
    if (e.target === menuOverlay) toggleMenu();
});

menuItems.forEach(item => {
    item.addEventListener('click', () => {
        switchMode(item.dataset.mode);
    });
});

numberButtons.forEach(button => {
    button.addEventListener('click', () => {
        calculator.appendNumber(button.getAttribute('data-number'));
        calculator.updateDisplay();
    });
});

operationButtons.forEach(button => {
    button.addEventListener('click', () => {
        const action = button.getAttribute('data-action');

        if (action === 'clear') {
            calculator.clear();
            calculator.updateDisplay();
        } else if (action === 'delete') {
            calculator.delete();
            calculator.updateDisplay();
        } else if (action === 'calculate') {
            calculator.compute();
            calculator.updateDisplay();
        } else if (action === 'percent') {
            calculator.currentOperand = parseFloat(calculator.currentOperand) / 100;
            calculator.updateDisplay();
        } else if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'pi'].includes(action)) {
            calculator.scientificOperation(action);
        } else {
            calculator.chooseOperation(action);
            calculator.updateDisplay();
        }
    });
});

// Converter Events
convBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        convBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        populateUnits(btn.dataset.type);
        convert();
    });
});

convInputs.forEach(input => {
    input.addEventListener('input', convert);
    input.addEventListener('change', convert);
});

// Keyboard support
document.addEventListener('keydown', (e) => {
    if (document.getElementById('converter-view').classList.contains('hidden') === false) return; // Disable calc keys in converter

    if ((e.key >= 0 && e.key <= 9) || e.key === '.') {
        calculator.appendNumber(e.key);
        calculator.updateDisplay();
    }
    if (e.key === 'Enter' || e.key === '=') {
        calculator.compute();
        calculator.updateDisplay();
    }
    if (e.key === 'Backspace') {
        calculator.delete();
        calculator.updateDisplay();
    }
    if (e.key === 'Escape') {
        calculator.clear();
        calculator.updateDisplay();
    }
    if (e.key === '+' || e.key === '-') {
        const map = { '+': 'add', '-': 'subtract' };
        calculator.chooseOperation(map[e.key]);
        calculator.updateDisplay();
    }
    if (e.key === '*' || e.key === '/') {
        const map = { '*': 'multiply', '/': 'divide' };
        calculator.chooseOperation(map[e.key]);
        calculator.updateDisplay();
    }
});

// Initial load
loadHistory();
