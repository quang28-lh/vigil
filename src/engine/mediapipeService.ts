import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import type { Point2D } from './cvMetrics';

export interface MediaPipeDetectionResult {
  landmarks: Point2D[] | null;
  confidence: number;
  pitchDeg?: number;
  yawDeg?: number;
  rollDeg?: number;
}

/**
 * Strictly local-only MediaPipe model asset bundled under public/mediapipe/.
 * External CDN fallback is intentionally disallowed so live camera processing
 * makes ZERO external third-party network requests.
 */
function resolveBasePath(relativePath: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`;
}

const LOCAL_MODEL_PATH = resolveBasePath('mediapipe/face_landmarker.task');
const LOCAL_WASM_PATH = resolveBasePath('mediapipe/wasm');

/**
 * Lazily loads @mediapipe/tasks-vision ONLY when the user explicitly consents
 * and enables live camera tracking — keeping initial page load & Demo Mode fast
 * and ensuring 100% on-device inference without external model requests.
 */
class MediaPipeFaceService {
  private landmarker: FaceLandmarker | null = null;
  private initPromise: Promise<FaceLandmarker> | null = null;
  private status: 'IDLE' | 'LOADING' | 'READY' | 'UNAVAILABLE' = 'IDLE';
  private errorMessage: string | null = null;

  getStatus(): { status: 'IDLE' | 'LOADING' | 'READY' | 'UNAVAILABLE'; error: string | null } {
    return { status: this.status, error: this.errorMessage };
  }

  async initialize(): Promise<FaceLandmarker> {
    if (this.landmarker) return this.landmarker;
    if (this.initPromise) return this.initPromise;

    this.status = 'LOADING';
    this.errorMessage = null;

    this.initPromise = (async () => {
      const { FilesetResolver, FaceLandmarker: FaceLandmarkerClass } = await import(
        '@mediapipe/tasks-vision'
      );

      const createLandmarker = async (delegate: 'GPU' | 'CPU') => {
        const vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
        return FaceLandmarkerClass.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: LOCAL_MODEL_PATH,
            delegate,
          },
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      };

      try {
        const landmarker = await createLandmarker('GPU');
        this.landmarker = landmarker;
        this.status = 'READY';
        return landmarker;
      } catch {
        try {
          const landmarker = await createLandmarker('CPU');
          this.landmarker = landmarker;
          this.status = 'READY';
          return landmarker;
        } catch (finalErr) {
          this.status = 'UNAVAILABLE';
          this.errorMessage =
            finalErr instanceof Error
              ? finalErr.message
              : 'Không thể khởi tạo MediaPipe Face Landmarker cục bộ trên thiết bị này.';
          this.initPromise = null;
          throw finalErr;
        }
      }
    })();

    return this.initPromise;
  }

  detect(video: HTMLVideoElement, timestampMs: number): MediaPipeDetectionResult {
    if (!this.landmarker || video.readyState < 2) {
      return { landmarks: null, confidence: 0 };
    }
    try {
      const result = this.landmarker.detectForVideo(video, timestampMs);
      const face = result.faceLandmarks?.[0];
      if (!face || face.length === 0) {
        return { landmarks: null, confidence: 0 };
      }

      const landmarks: Point2D[] = face.map((pt) => ({
        x: pt.x,
        y: pt.y,
        z: pt.z,
      }));

      let pitchDeg: number | undefined;
      let yawDeg: number | undefined;
      let rollDeg: number | undefined;

      const mat = result.facialTransformationMatrixes?.[0]?.data;
      if (mat && mat.length >= 16) {
        const r00 = mat[0];
        const r10 = mat[4];
        const r20 = mat[8];
        const r21 = mat[9];
        const r22 = mat[10];
        const sy = Math.hypot(r00, r10);
        if (sy > 1e-6) {
          pitchDeg = Number(((Math.atan2(r21, r22) * 180) / Math.PI).toFixed(1));
          yawDeg = Number(((Math.atan2(-r20, sy) * 180) / Math.PI).toFixed(1));
          rollDeg = Number(((Math.atan2(r10, r00) * 180) / Math.PI).toFixed(1));
        }
      }

      return {
        landmarks,
        confidence: 0.9,
        pitchDeg,
        yawDeg,
        rollDeg,
      };
    } catch {
      return { landmarks: null, confidence: 0 };
    }
  }

  dispose(): void {
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // ignore double-close
      }
      this.landmarker = null;
    }
    this.initPromise = null;
    this.status = 'IDLE';
    this.errorMessage = null;
  }
}

export const mediaPipeFaceService = new MediaPipeFaceService();
