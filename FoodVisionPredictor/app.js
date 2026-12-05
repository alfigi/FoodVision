const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const predictButton = document.getElementById("predictButton");
const clearButton = document.getElementById("clearButton");
const predictionResult = document.getElementById("predictionResult");
const modelStatus = document.getElementById("modelStatus");
const statusDot = document.getElementById("statusDot");
const loadingIndicator = document.getElementById("loadingIndicator");
const modelSelect = document.getElementById("modelSelect");
const classListContainer = document.getElementById("classList");
const toggleClassListButton = document.getElementById("toggleClassList");

let model;
let classNames;
let modelConfigs = [];
let imageObjectURL = null;
let isPredicting = false;

function updateModelStatus(message, status) {
    modelStatus.textContent = message;
    statusDot.className = "status-dot";
    if (status === "ready") statusDot.classList.add("ready");
    if (status === "error") statusDot.classList.add("error");
}

function renderClassList(names) {
    const list = document.createElement("ol");
    names.forEach((name, index) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const displayName = name.replaceAll("_", " ");
        const number = document.createElement("span");
        number.className = "class-number";
        number.textContent = `${index + 1}.`;
        link.appendChild(number);
        link.appendChild(document.createTextNode(displayName));
        link.href =
            `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(displayName)}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.appendChild(link);
        list.appendChild(item);
    });

    classListContainer.replaceChildren(list);
}

async function loadModel(config) {
    if (!config) return;

    if (model) {
        model.dispose();
        model = null;
    }
    classNames = null;
    predictButton.disabled = true;
    predictionResult.innerHTML = "<p>Select an image to begin.</p>";
    classListContainer.innerHTML = "<p>Loading class names...</p>";
    classListContainer.classList.remove("expanded");
    toggleClassListButton.disabled = true;
    toggleClassListButton.textContent = "Expand list";
    toggleClassListButton.setAttribute("aria-expanded", "false");

    try {
        updateModelStatus(`Loading ${config.label}...`, "loading");
        await tf.ready();

        model = await tf.loadGraphModel(
            `${config.directory}/model_tfjs_graph/model.json`
        );

        const response = await fetch(`${config.directory}/class_names.json`);
        if (!response.ok) {
            throw new Error(`Could not load ${config.directory}/class_names.json`);
        }

        classNames = await response.json();
        if (!Array.isArray(classNames) || classNames.length === 0) {
            throw new Error("class_names.json must contain a non-empty array");
        }
        renderClassList(classNames);
        toggleClassListButton.disabled = false;

        updateModelStatus(`${config.label} ready (${classNames.length} classes)`, "ready");
        console.log("Model loaded:", config.label);
        console.log("Input shape:", model.inputs[0].shape);
        console.log("Class count:", classNames.length);

        predictButton.disabled = isPredicting || !imageInput.files[0];
    } catch (error) {
        updateModelStatus(`Error loading ${config.label}`, "error");
        classListContainer.innerHTML = "<p>Could not load class names.</p>";
        predictionResult.textContent =
            "The model could not be loaded. Please check the Console.";
        console.error("Model loading failed:", error);
    }
}

async function loadModelList() {
    try {
        const response = await fetch("./models.json");
        if (!response.ok) throw new Error("Could not load models.json");

        modelConfigs = await response.json();
        if (!Array.isArray(modelConfigs) || modelConfigs.length === 0) {
            throw new Error("models.json must contain at least one model");
        }

        modelSelect.innerHTML = "";
        modelConfigs.forEach((config, index) => {
            if (!config.id || !config.label || !config.directory) {
                throw new Error(`Invalid model entry at index ${index}`);
            }
            const option = document.createElement("option");
            option.value = String(index);
            option.textContent = config.label;
            modelSelect.appendChild(option);
        });

        modelSelect.disabled = false;
        await loadModel(modelConfigs[0]);
    } catch (error) {
        updateModelStatus("Error loading model list", "error");
        predictionResult.textContent =
            "Could not load models.json. Please check the Console.";
        console.error("Model list loading failed:", error);
    }
}

toggleClassListButton.addEventListener("click", () => {
    const expanded = classListContainer.classList.toggle("expanded");
    toggleClassListButton.setAttribute("aria-expanded", String(expanded));
    toggleClassListButton.textContent = expanded ? "Collapse list" : "Expand list";
});

modelSelect.addEventListener("change", () => {
    loadModel(modelConfigs[Number(modelSelect.value)]);
});

imageInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (imageObjectURL) URL.revokeObjectURL(imageObjectURL);
    imageObjectURL = URL.createObjectURL(file);
    imagePreview.src = imageObjectURL;
    imagePreview.style.display = "block";
    predictionResult.innerHTML = "";
    clearButton.disabled = false;
    predictButton.disabled = !model || isPredicting;
});

function clearImage() {
    if (isPredicting) return;
    imageInput.value = "";
    imagePreview.src = "";
    imagePreview.style.display = "none";
    if (imageObjectURL) {
        URL.revokeObjectURL(imageObjectURL);
        imageObjectURL = null;
    }
    predictionResult.innerHTML = "<p>Select an image to begin.</p>";
    predictButton.disabled = true;
    clearButton.disabled = true;
    loadingIndicator.style.display = "none";
}

clearButton.addEventListener("click", clearImage);

function displayPredictions(probabilities) {
    const results = Array.from(probabilities)
        .map((score, index) => ({
            food: classNames[index] ?? `Class ${index}`,
            probability: score
        }))
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 5);

    predictionResult.innerHTML = "";
    const heading = document.createElement("h2");
    heading.className = "section-title";
    heading.textContent = "Top 5 Predictions";
    predictionResult.appendChild(heading);

    results.forEach((result, index) => {
        const item = document.createElement("div");
        item.className = "prediction-item";

        const label = document.createElement("div");
        label.className = "prediction-label";

        const foodName = document.createElement("strong");
        foodName.textContent = `${index + 1}. ${result.food.replaceAll("_", " ")}`;

        const percentage = document.createElement("span");
        percentage.textContent = `${(result.probability * 100).toFixed(2)}%`;
        label.appendChild(foodName);
        label.appendChild(percentage);

        const bar = document.createElement("div");
        bar.className = "prediction-bar";
        const fill = document.createElement("div");
        fill.className = "prediction-fill";
        fill.style.width =
            `${Math.max(0, Math.min(100, result.probability * 100))}%`;
        bar.appendChild(fill);

        item.appendChild(label);
        item.appendChild(bar);
        predictionResult.appendChild(item);
    });
}

async function predictImage() {
    if (!model || !classNames) {
        predictionResult.textContent = "Model is not ready.";
        return;
    }
    if (!imageInput.files[0]) {
        predictionResult.textContent = "Please select an image.";
        return;
    }

    let imageTensor;
    let prediction;
    isPredicting = true;
    predictButton.disabled = true;
    clearButton.disabled = true;
    loadingIndicator.style.display = "block";
    predictionResult.innerHTML = "";

    try {
        await imagePreview.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 224;
        canvas.height = 224;
        const context = canvas.getContext("2d");
        context.drawImage(imagePreview, 0, 0, 224, 224);

        imageTensor = tf.browser.fromPixels(canvas)
            .toFloat()
            .expandDims(0);

        prediction = model.execute(imageTensor);
        const probabilities = await prediction.data();
        if (probabilities.length !== classNames.length) {
            console.warn(
                `Model returned ${probabilities.length} scores for ${classNames.length} class names.`
            );
        }
        displayPredictions(probabilities);
    } catch (error) {
        predictionResult.textContent =
            "Prediction failed. Please check the Console.";
        console.error("Prediction error:", error);
    } finally {
        if (imageTensor) imageTensor.dispose();
        if (prediction) prediction.dispose();
        loadingIndicator.style.display = "none";
        isPredicting = false;
        predictButton.disabled = !model || !imageInput.files[0];
        clearButton.disabled = !imageInput.files[0];
    }
}

predictButton.addEventListener("click", predictImage);
loadModelList();
