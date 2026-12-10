# Project Architecture Rules

- Keep VideoFast Pro under `/video-downloader/*` so it coexists with the existing ImageSizePro homepage; the root route already serves ImageSizePro.
- Centralize all VideoFast Pro API requests and response handling in `src/lib/video-fast-api.ts` so endpoint policy stays consistent.