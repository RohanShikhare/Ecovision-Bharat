import json
from ml.app import PureTrashEnsemble

model = PureTrashEnsemble()
_, payload = model.infer_from_path("indian2_street.jpg")
with open("ml_smoke_result.json", "w", encoding="utf-8") as f:
    json.dump(payload, f, indent=2)
