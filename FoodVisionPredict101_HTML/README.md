# FoodVision 101-class model

This directory contains model data used by the shared [FoodVisionPredictor](../FoodVisionPredictor/) app.

The app loads `class_names.json` and `model_tfjs_graph/`. To run it, start a
local web server from the parent `FoodVisions` directory:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/FoodVisionPredictor/` and select the 101-class
model. Keep `class_names.json` and the complete `model_tfjs_graph/` directory
together.
