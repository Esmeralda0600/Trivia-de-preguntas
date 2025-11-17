//api
const API_KEY = "AIzaSyBysGS4NIAyd6Wvk2E42QRgcsDEgge71iw";
const MODEL = "gemini-2.0-flash";

// temas
const temas = [
    "Cultura general mundial",
    "Historia Universal",
    "Ciencia General",
    "Astronomía y universo",
    "Geografía del mundo",
    "Datos curiosos reales",
    "Biología y animales",
    "Arte y Cultura",
    "Inventos y tecnología"
];

let totalPreguntas = 10;  
let preguntasHechas = 0;

let historialPreguntas = JSON.parse(localStorage.getItem("historialPreguntas")) || [];


let scoreCorrect = parseInt(localStorage.getItem("scoreCorrect")) || 0;
let scoreIncorrect = parseInt(localStorage.getItem("scoreIncorrect")) || 0;



const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;


// genero la pregunta y le doy el prom
async function preguntas() {
    const temaAleatorio = temas[Math.floor(Math.random() * temas.length)];

    const prompt = `
    Genera una pregunta de opción múltiple sobre el siguiente tema: ${temaAleatorio}.
    Proporciona cuatro opciones de respuesta y señala cuál es la correcta.

        Estas son las preguntas que YA GENERASTE ANTES, NO las repitas ni hagas versiones parecidas:
    ${historialPreguntas.join("\n")}


    IMPORTANTE:
    ➤ La respuesta debe ser SOLO un objeto JSON.
    ➤ NO agregues texto adicional antes o después.
    ➤ NO repitas ninguna pregunta que hayas generado antes.
    ➤ NO preguntes lo mismo con palabras diferentes.



    Ejemplo:
    {
        "question": "...",
        "options": [
            "a) ...",
            "b) ...",
            "c) ...",
            "d) ..."
        ],
        "correct_answer": "...",
        "explanation": "..."
    }
    `;

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.85,
                    responseMimeType: "application/json"
                },
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Error HTTP ${response.status}: ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        console.log("Respuesta cruda de Gemini:", data);

        const textResult = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!textResult) {
            console.error("No se pudo leer respuesta del modelo.");
            return null;
        }

        const trimmed = textResult.trim();
        const first = trimmed.indexOf("{");
        const last = trimmed.lastIndexOf("}");
        const jsonString = trimmed.substring(first, last + 1);

        const questionData = JSON.parse(jsonString);
        // prevenir preguntas repetidas
        const textoPregunta = questionData.question.trim().toLowerCase();

        if (historialPreguntas.includes(textoPregunta)) {
            console.warn("Pregunta repetida detectada, generando otra...");
            return await preguntas();
        }

        // guardar en historial
        historialPreguntas.push(textoPregunta);
        localStorage.setItem("historialPreguntas", JSON.stringify(historialPreguntas));


        return questionData;

    } catch (error) {
        console.error("Error en petición:", error);
        document.getElementById('question').textContent =
            'Error al cargar pregunta. Revisa la consola.';
        return null;
    }
}


//muestrra la pregunta y las respuestas
function desplegar(jsonObj) {
    console.log("Mostrando pregunta:", jsonObj);

    document.getElementById("question-text").innerHTML = jsonObj.question;

    const options = document.getElementById("options-container");
    options.innerHTML = ""; 

    jsonObj.options.forEach(element => {

        const div = document.createElement("div");
        div.innerHTML = element;
        div.classList.add("option-button");

        let yaRespondio = false;

        div.addEventListener('click', () => {

            if (yaRespondio) return;
            yaRespondio = true;

            const correcta = jsonObj.correct_answer;

            if (element === correcta) {
                div.classList.add('correct');
                scoreCorrect++;
            } else {
                div.classList.add('incorrect');
                scoreIncorrect++;
            }

            actualizarScore();

            document.getElementById("explanation-text").innerHTML =
                " " + jsonObj.explanation;
        });

        options.appendChild(div);
    });
}

async function cargarPregunta() {

    // solo 10 preguntas
    if (preguntasHechas >= totalPreguntas) {
        document.getElementById("question-text").innerHTML =
            "🎉 Has terminado la trivia!";
        document.getElementById("options-container").innerHTML = "";
        document.getElementById("explanation-text").innerHTML = "";
        return;
    }

    document.getElementById("question-text").innerHTML =
        "Cargando pregunta de Gemini...";
    document.getElementById("options-container").innerHTML = "";
    document.getElementById("explanation-text").innerHTML = "";
    document.getElementById("contador").textContent =
    `Pregunta ${preguntasHechas + 1} de ${totalPreguntas}`;


    const datos = await preguntas();

    if (datos) {
        preguntasHechas++;   
        desplegar(datos);
    }
}


function actualizarScore() {
    document.getElementById("correct-count").textContent = scoreCorrect;
    document.getElementById("incorrect-count").textContent = scoreIncorrect;

    localStorage.setItem("scoreCorrect", scoreCorrect);
    localStorage.setItem("scoreIncorrect", scoreIncorrect);
}

function reiniciarTrivia() {
    preguntasHechas = 0;
    scoreCorrect = 0;
    scoreIncorrect = 0;

    localStorage.setItem("scoreCorrect", 0);
    localStorage.setItem("scoreIncorrect", 0);

    actualizarScore();
    cargarPregunta();
}



// inicio
window.onload = () => {
    cargarPregunta();

    document.getElementById("btn-reiniciar").addEventListener("click", reiniciarTrivia);
};

actualizarScore();

