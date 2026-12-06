# SnapDrop 2.0 — software requirements and delivery plan

**Status** · The development checkout includes private Drive captures with optional link access, history search, and a Markdown report editor with a local Gemini gateway for typed notes. The milestones below describe the full desktop Chrome release scope.

## Product goal

A tester can reproduce a checkout failure, type a description, mark the failing button, and send an engineer a private clip, one annotated frame and an editable report. A designer can pair two captures for a visual review. Someone sharing a single screenshot can still finish from the existing popup or keyboard shortcut.

Success in release testing means all three journeys work from a fresh profile and from an upgraded profile. Use synthetic captures and a dedicated Drive test account. Track task completion, time to first capture and recovery after interruption in moderated tests.

## Functional requirements and acceptance criteria

| ID | User capability | Release acceptance |
|---|---|---|
| C1 | Capture the viewport, a selected region, or the full scrollable page. Offer a hide-fixed-elements option during stitching. | Region boundaries match at 100% and 150% zoom. Esc cancels. Full-page capture restores scroll position and page styles after success, cancellation or failure. Detect changing/infinite pages and offer a partial capture with its extent labeled. |
| E1 | Crop, draw arrows, highlight, type, add numbered callouts and undo/redo in a full-size editor. | A reopened local draft retains editable objects and order. Export matches the preview at original resolution for the chosen crop. Shortcuts work while focus is outside a text field. |
| E2 | Permanently cover sensitive pixels in the output. | A decoded export contains opaque replacement pixels throughout the marked bounds, including after cropping and scaling. Generate thumbnails, clipboard images and AI inputs from that flattened output. Explain that an editable local original remains until discarded. |
| S1 | Choose local download, private Drive, named recipients, or anyone with the link. Default new uploads to private. | Show destination and audience before sharing. Check inherited folder permissions and reject or offer a private destination when the requested audience cannot be achieved. Report partial permission failures and retry on the existing file. |
| S2 | Apply a named capture recipe containing folder, audience, filename template, format and clipboard output. | A QA recipe produces a Markdown link with optional page context. Preview audience changes, strip query strings by default and disambiguate duplicate filenames. |
| H1 | Search history by title, folder and date. Recover interrupted uploads. | Legacy history remains accessible. After disconnecting during upload and restarting Chrome, retry creates one Drive file and updates its existing history entry. Deleting local history identifies which Drive files will remain. |
| G1 | Collect ordered captures across tabs into a named set with notes and a shared index. | Reordering is reflected in the index. A recipient at the selected access level can open every included item. Reveal partial publication and resume missing items. |
| G2 | Compare before and after captures side by side. | User can select history items, assign labels, align different dimensions without stretching, and export one labeled raster image. |
| V1 | Record a tab, then support a user-selected window or screen. Offer tab/system audio where available and an independent microphone switch. | Show source, timer and recording indicator. Pause/resume/stop work with popup closed. Browser stop-sharing ends capture and releases tracks. Permission denial returns to source selection. |
| V2 | Preview, trim, save WebM locally or upload to Drive. Extract a selected frame into the image editor. | Downloaded media starts and ends at the selected trim points, keeps audio synchronized and excludes discarded video. An extracted frame carries its recording ID and time offset. |
| A1 | Draft a bug report from typed notes, redacted screenshots or user-selected frames. | Preview the inputs, generate editable Markdown with observed behavior and evidence, flag inferred steps and leave unknown expected behavior for the author. Preserve the original notes. |
| A2 | Generate a written summary of a capture set or walkthrough from approved notes and selected frames. | Each summary step links to its selected evidence. A cancelled or failed AI request leaves the local draft usable. |
| W1 | Help visitors understand, install and evaluate SnapDrop. | Mobile and desktop visitors can reach install, OAuth help and privacy information. Label proposed features as planned. Replace unpacked-install CTA with the verified store listing once published. |

## Interface and interaction design

Use a compact popup for capture, destination, recent history and settings. Give recording and editing persistent extension pages so the user can dismiss the popup mid-task. Put Screenshot and Record at the same hierarchy once recording ships. Keep one primary action per view. In the editor, place tools beside the canvas and export controls beside the audience selector. Provide editable note fields beside annotations. Show a timer and source name wherever recording can be stopped.

The visual direction pairs warm paper, ink outlines, lavender panels, acid-lime actions and short offset shadows. Use heavy, tightly spaced display type on the site and readable system fallbacks in the popup. Reserve playful copy for onboarding and completion. Write permission, error and sharing messages literally. Examples include “Microphone paused” and “Uploaded. Recipient access still needs attention.” Build empty, loading, offline, denied, partial-success and quota-exceeded states alongside the happy paths.

Target WCAG 2.2 AA contrast, keyboard focus order, visible focus rings, reduced motion and named icon controls. Provide keyboard alternatives to drag-only crop and trim handles. Verify the 380px popup, editor at 200% zoom and site at 320px without horizontal scrolling.

## Architecture and data lifecycle

- **Popup and shortcuts** send typed commands to the MV3 service worker. Refactor the existing capture path so both entry points use the same destination, sharing policy and retry logic. Replace the unconditional public-permission step in the current upload flow.
- **Content script** manages selection and full-page positioning. Capture bounded tiles, wait for rendering and stitch in document coordinates using the measured screenshot-to-viewport ratio. Cap total pixels based on memory and offer a smaller capture on overflow.
- **Editor** stores original media and reversible operations separately. Render one flattened artifact for export. Derive previews from that artifact after applying redactions. Persist draft changes before closing the editor.
- **Recording** starts after a user gesture. Prototype tab capture with Chrome 116+ stream IDs consumed by an offscreen document. Use a visible extension page for the desktop picker and microphone consent. Probe MIME/codec support at runtime. Mix enabled audio sources, write MediaRecorder chunks incrementally and release all streams on stop. Validate a packaged local trimming encoder before committing to clip limits.
- **Storage** keeps small preferences and recipes in chrome.storage.sync. Use versioned IndexedDB stores for media blobs, operations, typed notes and durable jobs. Store capture ID, kind, creation time, title, dimensions/duration, source reference and artifact version. Jobs reference an immutable artifact version, target account/folder, requested audience, upload session, Drive file ID and last successful step.
- **Drive pipeline** progresses from queued to uploading, uploaded, permissions applied and link available. Persist each transition. Use resumable uploads for video and a stable generated file ID where supported. Reconcile uncertain server success before retrying. Back off on throttling, resume with the same account after auth expiry and surface policy denial separately from network failure.
- **Gemini text generation** uses a pinned, currently supported Gemini Pro model selected for report quality after testing. Keep the model ID configurable on the service so upgrades do not require an extension release. Send reviewed, redacted inputs through an authenticated backend that holds the API key and applies per-user limits, timeouts and spending caps. Show the selected payload before submission, disclose provider processing and keep the editable draft when generation fails. Treat captured page text as untrusted input. A top-quality model can incur charges, so verify current pricing and free-tier eligibility before launch.
- **Migration and deletion** import existing history lazily using a schema version and stable IDs. Preserve saved folder/format and existing Drive ACLs. Explain the new private default on first share. Provide separate controls for clearing local originals, deleting exported Drive files and revoking external access.

## Delivery sequence

| Milestone | Implementation work and dependencies | Exit gate |
|---|---|---|
| 1. Capture and sharing foundation | Inventory popup/background/offscreen messages. Extract capture, artifact and sharing modules. Add private delivery, durable jobs, upgrade migration and search (S1, H1). | Shortcut and popup pass the same tests for private upload, inherited permissions, expired auth and retry after worker termination. |
| 2. Screenshot studio | Add region selection, editor canvas and reversible operations. Implement redaction before thumbnails or export. Then prototype bounded full-page stitching (C1, E1–2). | Pixel fixtures and manual captures pass at multiple zoom levels. Cancel restores the source tab. |
| 3. Repeatable workflows | Add recipe editor and preview, set ordering/index publication and paired-image export (S2, G1–2). | Build a QA set from two tabs and open its index as a recipient. Export a mixed-dimension comparison. |
| 4. Video | Build tab recording first, then desktop picker, optional audio, bounded chunk storage, recovery, preview, trim and frame extraction (V1–2). | Test a ten-minute clip, popup dismissal, pause, source closure, disk pressure, A/V sync and trimmed export playback. |
| 5. AI text generation | Benchmark the best available Gemini Pro model for report quality, pin the selected version, and add the backend with authentication and usage caps. Prototype report generation and written summaries from typed notes and approved images (A1–2). | Evaluate synthetic reports for invented steps and summaries against their source evidence. Confirm only reviewed artifacts leave the device. Verify pricing, quota behavior and the monthly spending cap. |
| 6. Distribution | Ship static site (W1), update store screenshots/privacy disclosures for each released capability and stage the extension rollout. | Verify production OAuth with a non-developer account, clean install and in-place upgrade. Exercise install links and privacy page before switching the primary CTA. |

Parallel work: site and visual design can proceed immediately. Recording feasibility can run alongside the editor. Gate Gemini on working redaction, explicit consent and a documented deletion policy.

## Verification and rollout

Maintain unit fixtures for coordinate transforms, filename templates, ACL decisions and migration. Integration tests should inject Drive throttling, expired resumable sessions, duplicate completion callbacks and denied permissions. Use real desktop Chrome for tab audio, OS source picker, identity and clipboard checks. Run tests with a personal Drive and a managed account whose administrator disables public sharing.

Proposed performance targets on a documented reference laptop are a usable popup within 500 ms and a 1080p editor preview within two seconds of capture. Measure local rendering separately from Drive and AI latency. Stress-test recording storage before setting a supported duration. Show free-space warnings early and preserve completed chunks on interruption.

Release each milestone behind independent capability flags. Start with internal profiles, then opt-in beta users, then the store rollout. On regression disable the affected capability while retaining readable draft formats and existing export paths. Product decisions required before remote AI launch include supported languages, provider retention, billing limits and regional availability.

## Website publishing runbook

The Next.js site lives in `web/`. Install with `npm ci` and preview with `npm run dev` from that directory. Deploy the Next.js build to a host with Next.js runtime support. Set `NEXT_PUBLIC_SITE_URL` to the verified production origin before building. Keep the project README as the installation source until a Chrome Web Store URL is verified. Package the store extension separately using an allowlist of runtime files, excluding the signing key, development dependencies and site. Verify that the site, listing and privacy policy describe the same released capabilities.
