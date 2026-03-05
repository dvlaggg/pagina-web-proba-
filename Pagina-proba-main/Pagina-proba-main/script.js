// --- Variables Globales y Referencias ---
let datosActuales = [];
let charts = {};

// --- Funciones de Utilidad ---
const round = (n) => Math.round(n * 100) / 100;

// --- 1. Gestión de Datos ---
function procesarDatosManual() {
    const input = document.getElementById('dataInput').value;
    const rawData = input.split(/[,\s]+/).filter(x => x.trim() !== "").map(Number);
    
    // Validación: No numéricos
    if (rawData.some(isNaN)) {
        alert("Error: Por favor ingrese solo números.");
        return;
    }

    // Validación: Mínimo 4 valores (datos)
    if (rawData.length < 4) {
        alert("Ingrese al menos 4 valores (datos) para comenzar.");
        return;
    }

    datosActuales = rawData.sort((a, b) => a - b);
    actualizarTodo();
}

function generarAleatorios() {
    const randoms = [];
    for (let i = 0; i < 20; i++) {
        // Generar números variados (1 a 100)
        randoms.push(Math.floor(1 + Math.random() * 100));
    }
    document.getElementById('dataInput').value = randoms.join(", ");
    procesarDatosManual();
}

function limpiarDatos() {
    datosActuales = [];
    document.getElementById('dataInput').value = "";
    document.getElementById('dataDisplay').innerText = "Esperando datos...";
    actualizarTodo();
}

// --- 2. Cálculos Estadísticos ---
function calcularEstadisticas() {
    if (datosActuales.length === 0) return;

    const n = datosActuales.length;
    const suma = datosActuales.reduce((a, b) => a + b, 0);
    const media = suma / n;

    // Mediana
    let mediana;
    const mid = Math.floor(n / 2);
    if (n % 2 === 0) {
        mediana = (datosActuales[mid - 1] + datosActuales[mid]) / 2;
    } else {
        mediana = datosActuales[mid];
    }

    // Moda
    const freqs = {};
    datosActuales.forEach(v => freqs[v] = (freqs[v] || 0) + 1);
    let maxFreq = 0;
    let modas = [];
    for (const val in freqs) {
        if (freqs[val] > maxFreq) {
            maxFreq = freqs[val];
            modas = [val];
        } else if (freqs[val] === maxFreq) {
            modas.push(val);
        }
    }
    const modaText = maxFreq > 1 ? modas.join(", ") : "Sin moda";

    const min = datosActuales[0];
    const max = datosActuales[n - 1];
    const rango = max - min;

    // Mostrar en pantalla
    document.getElementById('res-media').innerText = round(media);
    document.getElementById('res-mediana').innerText = round(mediana);
    document.getElementById('res-moda').innerText = modaText;
    document.getElementById('res-min').innerText = min;
    document.getElementById('res-max').innerText = max; // Mostrar valor máximo explícitamente
    document.getElementById('res-rango').innerText = rango;

    document.getElementById('dataDisplay').innerText = `Datos (${n}): ` + datosActuales.join(", ");
}

// --- 3. Tabla de Frecuencias ---
function generarTablaFrecuencias() {
    const tbody = document.querySelector("#tablaFrecuencias tbody");
    tbody.innerHTML = "";
    if (datosActuales.length === 0) return;

    const freqs = {};
    datosActuales.forEach(v => freqs[v] = (freqs[v] || 0) + 1);

    const uniqueValues = Object.keys(freqs).map(Number).sort((a, b) => a - b);
    const n = datosActuales.length;
    let Fi = 0;

    uniqueValues.forEach(val => {
        const fi = freqs[val];
        const fr = fi / n;
        Fi += fi;
        const Fr = Fi / n;

        const row = `<tr>
            <td>${val}</td>
            <td>${fi}</td>
            <td>${round(fr)}</td>
            <td>${Fi}</td>
            <td>${round(Fr)}</td>
        </tr>`;
        tbody.innerHTML += row;
    });

    return { uniqueValues, counts: uniqueValues.map(v => freqs[v]), accum: uniqueValues.map((v, i) => uniqueValues.slice(0, i+1).reduce((a, b) => a + freqs[b], 0)) };
}

// --- 4. Gráficas (Chart.js) ---
function actualizarGraficas(stats) {
    if (!stats) return;

    // Destruir gráficas previas si existen
    Object.values(charts).forEach(c => c.destroy());

    const ctx1 = document.getElementById('hist-poly').getContext('2d');
    charts.hist = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: stats.uniqueValues,
            datasets: [{
                label: 'fi (Frecuencia Absoluta)',
                data: stats.counts,
                backgroundColor: 'rgba(157, 80, 187, 0.5)',
                borderColor: '#9d50bb',
                borderWidth: 1
            }, {
                label: 'Polígono',
                data: stats.counts,
                type: 'line',
                borderColor: '#fff',
                tension: 0.3
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    const ctx2 = document.getElementById('ojiva').getContext('2d');
    charts.ojiva = new Chart(ctx2, {
        type: 'line',
        data: {
            labels: stats.uniqueValues,
            datasets: [{
                label: 'Ojiva (Fi)',
                data: stats.accum,
                borderColor: '#2575fc',
                backgroundColor: 'rgba(37, 117, 252, 0.2)',
                fill: true
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    // Pareto
    const sortedData = [...stats.uniqueValues].sort((a,b) => freqsForPareto(b) - freqsForPareto(a));
    function freqsForPareto(v) { 
        return datosActuales.filter(d => d == v).length; 
    }
    
    const ctx3 = document.getElementById('pareto').getContext('2d');
    charts.pareto = new Chart(ctx3, {
        type: 'bar',
        data: {
            labels: sortedData,
            datasets: [{
                label: 'Frecuencia',
                data: sortedData.map(v => freqsForPareto(v)),
                backgroundColor: '#e74c3c'
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// --- 5. Conjuntos ---
function calcularConjuntos() {
    const parseSet = (id) => new Set(document.getElementById(id).value.split(',').map(s => s.trim()).filter(s => s !== ""));
    const A = parseSet('setA');
    const B = parseSet('setB');

    const union = new Set([...A, ...B]);
    const intersection = new Set([...A].filter(x => B.has(x)));
    const diffAB = new Set([...A].filter(x => !B.has(x)));
    const diffSim = new Set([...[...A].filter(x => !B.has(x)), ...[...B].filter(x => !A.has(x))]);

    document.getElementById('res-conjuntos').innerText = 
        `Unión (A ∪ B): {${Array.from(union).join(', ')}}\n` +
        `Intersección (A ∩ B): {${Array.from(intersection).join(', ')}}\n` +
        `Diferencia (A - B): {${Array.from(diffAB).join(', ')}}\n` +
        `Dif. Simétrica (A Δ B): {${Array.from(diffSim).join(', ')}}`;
}

// --- 6. Probabilidad y Combinatoria ---
function initProbHandlers() {
    const inputs = ['favorables', 'totales', 'nVal', 'rVal'];
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            if(id.includes('Val')) calcularCombinatoria();
            else calcularProbBasica();
        });
    });
}

function calcularProbBasica() {
    const fav = parseFloat(document.getElementById('favorables').value);
    const tot = parseFloat(document.getElementById('totales').value);
    if (isNaN(fav) || isNaN(tot) || tot === 0) return;

    const prob = fav / tot;
    document.getElementById('res-prob-basica').innerText = 
        `Procedimiento: ${fav} / ${tot}\nResultado: ${round(prob)} (${round(prob*100)}%)`;
}

function factorial(n) {
    if (n < 0) return 0;
    if (n === 0) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
}

function calcularCombinatoria() {
    const n = parseInt(document.getElementById('nVal').value);
    const r = parseInt(document.getElementById('rVal').value);
    if (isNaN(n) || isNaN(r) || n < r) return;

    const nPr = factorial(n) / factorial(n - r);
    const nCr = nPr / factorial(r);

    document.getElementById('res-combinatoria').innerText = 
        `Permutaciones (nPr): n! / (n-r)! = ${nPr}\n` +
        `Combinaciones (nCr): n! / (r!(n-r)!) = ${nCr}`;
}

// --- 7. Diagrama de Árbol (Visual) ---
function dibujarArbol() {
    const container = document.getElementById('tree-container');
    // Generamos un diagrama de árbol simple para un experimento de dos pasos (ej. Moneda-Moneda)
    container.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 400 200">
            <style> .node { fill: #fff; font-size: 12px; } .link { stroke: #9d50bb; stroke-width: 2; fill: none; } </style>
            <!-- Raíz -->
            <circle cx="20" cy="100" r="5" fill="#9d50bb" />
            
            <!-- Nivel 1 -->
            <line x1="20" y1="100" x2="150" y2="50" class="link" />
            <line x1="20" y1="100" x2="150" y2="150" class="link" />
            <text x="160" y="55" class="node">Evento A (P=0.5)</text>
            <text x="160" y="155" class="node">Evento B (P=0.5)</text>

            <!-- Nivel 2 -->
            <line x1="250" y1="50" x2="350" y2="30" class="link" />
            <line x1="250" y1="50" x2="350" y2="70" class="link" />
            <text x="360" y="35" class="node">A1 (0.25)</text>
            <text x="360" y="75" class="node">A2 (0.25)</text>
        </svg>
    `;
}

// --- Orquestador ---
function actualizarTodo() {
    calcularEstadisticas();
    const stats = generarTablaFrecuencias();
    actualizarGraficas(stats);
    dibujarArbol();
}

// Inicialización
window.onload = () => {
    initProbHandlers();
    dibujarArbol();
};
