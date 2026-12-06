from io import BytesIO
from typing import Optional

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

try:
    # Works when launched from workspace root (uvicorn ml.api:app).
    from ml.app import PureTrashEnsemble
except ModuleNotFoundError:
    # Works when launched from inside ml folder (uvicorn api:app).
    from app import PureTrashEnsemble


app = FastAPI(title="EcoVision Bharat ML Service", version="1.0.0")
_model = PureTrashEnsemble()


class InferByPathRequest(BaseModel):
    image_path: str = Field(..., description="Absolute or relative image path")
    conf_threshold: float = Field(0.15, ge=0.01, le=0.95)
    nms_iou: float = Field(0.60, ge=0.1, le=0.95)


def _decode_upload_to_image(upload: UploadFile) -> np.ndarray:
    data = upload.file.read()
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Invalid image data")
    return img


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "models_loaded": len(_model.models),
        "service": "ecovision-bharat-ml"
    }


@app.post("/infer")
def infer_image(
    image: UploadFile = File(...),
    conf_threshold: float = Query(0.15, ge=0.01, le=0.95),
    nms_iou: float = Query(0.60, ge=0.1, le=0.95),
) -> dict:
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Upload must be an image")

    img = _decode_upload_to_image(image)
    _, payload = _model.infer_image(img, conf_threshold=conf_threshold, nms_iou=nms_iou)

    return {
        "success": True,
        "filename": image.filename,
        "payload": payload
    }


@app.post("/infer/annotated")
def infer_image_annotated(
    image: UploadFile = File(...),
    conf_threshold: float = Query(0.15, ge=0.01, le=0.95),
    nms_iou: float = Query(0.60, ge=0.1, le=0.95),
) -> StreamingResponse:
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Upload must be an image")

    img = _decode_upload_to_image(image)
    annotated, _ = _model.infer_image(img, conf_threshold=conf_threshold, nms_iou=nms_iou)

    ok, encoded = cv2.imencode(".jpg", annotated)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to encode annotated image")

    return StreamingResponse(BytesIO(encoded.tobytes()), media_type="image/jpeg")


@app.post("/infer/by-path")
def infer_by_path(req: InferByPathRequest) -> dict:
    try:
        _, payload = _model.infer_from_path(
            req.image_path,
            conf_threshold=req.conf_threshold,
            nms_iou=req.nms_iou,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "success": True,
        "filename": req.image_path,
        "payload": payload
    }
