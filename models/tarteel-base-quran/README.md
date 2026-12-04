# tarteel-base-quran (ONNX, compact)
Copy of `tarteel-ai/whisper-base-ar-quran` (Apache-2.0), ONNX conversion from `eventhorizon0/tarteel-ai-onnx-whisper-base-ar-quran`.
Files: `encoder_model_q4.onnx` (q4 encoder) and `decoder_model_merged_q4.onnx` (= the int8 non-merged `decoder_model_quantized.onnx`, renamed so Transformers.js loads it).
Used only to score the expected word against its harakat variants (no free transcription).
