# Machine Learning sample code 

# FoodVision Model Selector

This directory provides one HTML page and one JavaScript file for selecting and
using multiple TensorFlow.js FoodVision models.

## Run

From the `FoodVisions` directory, start a local web server:

```bash
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000/FoodVisionPredictor/
```

The expandable class list shows every class in the selected model, numbered
from 1 in model order. Select a class to open its Google Images results. To try
a prediction, take a clear screenshot or photo of a dish, save it as an image,
and use **Choose File** to upload it.

## Add a model

Place a new model directory beside the existing model directories. It should
contain:

```text
FoodVisionPredict104_HTML/
├── class_names.json
└── model_tfjs_graph/
    ├── model.json
    └── weight shards
```

Then add an entry to `models.json`:

```json
{
    "id": "food104",
    "label": "FoodVision 104 classes",
    "directory": "../model_104"
}
```

The entry is discovered automatically from `models.json`; no JavaScript changes
are required for models using 224 x 224 RGB input.
