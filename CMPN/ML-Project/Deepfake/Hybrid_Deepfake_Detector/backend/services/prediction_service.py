from __future__ import annotations

import logging
from dataclasses import dataclass
from threading import Lock

from PIL import Image

from utils.calibration_utils import load_optional_calibrator
from utils.config import AppConfig
from utils.inference_utils import load_image_from_bytes, predict_pil_image
from utils.model_utils import load_cnn_model, load_optional_joblib, load_optional_json, load_xgb_model

LOGGER = logging.getLogger(__name__)


class PredictionServiceError(Exception):
    def __init__(self, message: str, error_code: str = 'prediction_error', details: str | None = None):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.details = details


@dataclass
class ModelAvailability:
    cnn: bool
    hybrid: bool
    smart: bool


def _production_is_cnn_direct(config: AppConfig) -> bool:
    payload = load_optional_json(config.production_inference_path) or {}
    backend = str(payload.get('backend', 'hybrid')).lower().strip()
    return backend in {'cnn', 'cnn_direct'}


class PredictionService:
    def __init__(self, config: AppConfig) -> None:
        self.config = config
        self._lock = Lock()
        self._cnn_model = None
        self._xgb_model = None
        self._xgb_scaler = None
        self._cnn_calibrator = None
        self._hybrid_calibrator = None

    def get_model_availability(self) -> ModelAvailability:
        cnn_available = self.config.cnn_model_path.exists()
        xgb_available = self.config.xgb_model_path.exists()
        use_cnn_only = _production_is_cnn_direct(self.config)
        hybrid_available = cnn_available and (use_cnn_only or xgb_available)
        smart_payload = load_optional_json(self.config.smart_router_path) if self.config.smart_router_path.exists() else None
        smart_available = hybrid_available and bool((smart_payload or {}).get('enabled', False))
        return ModelAvailability(cnn=cnn_available, hybrid=hybrid_available, smart=smart_available)

    def log_artifact_status(self) -> None:
        """Log which artifact files exist (paths resolved from config)."""
        cfg = self.config
        rows = [
            ('cnn_model', cfg.cnn_model_path),
            ('xgb_model', cfg.xgb_model_path),
            ('xgb_scaler', cfg.xgb_scaler_path),
            ('cnn_calibrator', cfg.cnn_calibrator_path),
            ('hybrid_calibrator', cfg.hybrid_calibrator_path),
            ('cnn_metadata', cfg.cnn_metadata_path),
            ('hybrid_metadata', cfg.hybrid_metadata_path),
            ('production_inference', cfg.production_inference_path),
        ]
        for name, path in rows:
            status = 'present' if path.exists() else 'MISSING'
            LOGGER.info('Artifact %-22s %s | %s', name, status, path)
        avail = self.get_model_availability()
        LOGGER.info(
            'Model availability: cnn=%s hybrid=%s smart=%s (production_backend=%s)',
            avail.cnn,
            avail.hybrid,
            avail.smart,
            'cnn_direct' if _production_is_cnn_direct(cfg) else 'hybrid',
        )

    def _get_cnn_model(self):
        if self._cnn_model is None:
            if not self.config.cnn_model_path.exists():
                raise PredictionServiceError(
                    message='CNN model is not available. Train the CNN first.',
                    error_code='missing_cnn_model',
                    details=f'Missing file: {self.config.cnn_model_path}',
                )
            try:
                LOGGER.info('Loading CNN model from %s', self.config.cnn_model_path)
                self._cnn_model = load_cnn_model(self.config.cnn_model_path)
                LOGGER.info('CNN model loaded successfully.')
            except Exception as exc:  # pylint: disable=broad-except
                LOGGER.exception('Failed to load CNN model from %s', self.config.cnn_model_path)
                raise PredictionServiceError(
                    message='Failed to load the CNN model from disk. Check that the file is a valid Keras model.',
                    error_code='cnn_load_failed',
                    details=str(exc),
                ) from exc
            self._cnn_calibrator = load_optional_calibrator(self.config.cnn_calibrator_path)
        return self._cnn_model

    def _get_xgb_model(self):
        if self._xgb_model is None:
            if not self.config.xgb_model_path.exists():
                raise PredictionServiceError(
                    message='Hybrid model is not available. Train XGBoost first.',
                    error_code='missing_hybrid_model',
                    details=f'Missing file: {self.config.xgb_model_path}',
                )
            try:
                LOGGER.info('Loading XGBoost hybrid model from %s', self.config.xgb_model_path)
                self._xgb_model = load_xgb_model(self.config.xgb_model_path)
                LOGGER.info('XGBoost model loaded successfully.')
            except Exception as exc:  # pylint: disable=broad-except
                LOGGER.exception('Failed to load XGBoost model from %s', self.config.xgb_model_path)
                raise PredictionServiceError(
                    message='Failed to load the hybrid (XGBoost) model from disk.',
                    error_code='hybrid_load_failed',
                    details=str(exc),
                ) from exc
            self._xgb_scaler = load_optional_joblib(self.config.xgb_scaler_path)
            self._hybrid_calibrator = load_optional_calibrator(self.config.hybrid_calibrator_path)
        return self._xgb_model

    def predict(self, image_bytes: bytes, model_choice: str) -> dict:
        model_choice = model_choice.lower().strip()
        if model_choice in {'cnn', 'smart'}:
            model_choice = 'hybrid'
        if model_choice != 'hybrid':
            raise PredictionServiceError(
                message="Invalid model selection. Only 'hybrid' is supported.",
                error_code='invalid_model_choice',
            )

        try:
            image = load_image_from_bytes(image_bytes)
            assert isinstance(image, Image.Image)
            LOGGER.info('Image decoded successfully (%sx%s RGB).', image.width, image.height)
        except ValueError as exc:
            raise PredictionServiceError(
                message='Uploaded file is not a valid image.',
                error_code='invalid_image',
                details=str(exc),
            ) from exc

        with self._lock:
            try:
                cnn_model = self._get_cnn_model()
                xgb_model = None
                if not _production_is_cnn_direct(self.config):
                    xgb_model = self._get_xgb_model()
                result = predict_pil_image(
                    image=image,
                    model_choice=model_choice,
                    config=self.config,
                    cnn_model=cnn_model,
                    xgb_model=xgb_model,
                    feature_scaler=self._xgb_scaler,
                    cnn_calibrator=self._cnn_calibrator,
                    hybrid_calibrator=self._hybrid_calibrator,
                )
                LOGGER.info(
                    'Prediction OK: class=%s confidence=%.4f backend=%s',
                    result.get('predicted_class'),
                    float(result.get('confidence', 0.0)),
                    result.get('inference_backend'),
                )
                return result
            except PredictionServiceError:
                raise
            except FileNotFoundError as exc:
                LOGGER.exception('Missing file during prediction')
                raise PredictionServiceError(
                    message='A required model file is missing.',
                    error_code='missing_model_file',
                    details=str(exc),
                ) from exc
            except Exception as exc:  # pylint: disable=broad-except
                LOGGER.exception('Prediction pipeline failed')
                raise PredictionServiceError(
                    message='Prediction failed due to an internal processing error.',
                    error_code='prediction_runtime_error',
                    details=str(exc),
                ) from exc
