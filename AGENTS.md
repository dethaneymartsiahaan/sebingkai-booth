<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Booth frame cell count/order per group size lives in src/lib/boothLayout.ts and the final image is drawn by src/lib/canvas/templateRenderer.ts; why: preview cards and the downloaded result must always share one layout source.
- Theme is html[data-theme="malam"] toggled by the navbar icon; text on always-dark/accent surfaces is fixed via overrides in src/styles.css; why: tokens flip in malam but darkroom/accent panels do not.
- User-made (Karya Pengguna) templates live only in sessionStorage via src/lib/sessionTemplates.ts and vanish when the tab closes; templatesQuery merges them with the built-ins; why: owner wants them temporary so the gallery does not pile up. The old community_templates Cloud table is no longer read or written.
- TemplateCanvasPreview uses the final canvas renderer with illustrated sample photos and the shared booth planner so Studio and Gallery show actual motifs and group layouts.
- Studio saves designs to the per-tab session list (see above), not Cloud.
- Arena games share src/routes/arena.tsx via a tab switch; runner rules (physics, collision, score) live in src/lib/game/faceRunner.ts; why: keeps rules testable apart from canvas drawing.
- Template preview sample photos are AI photobooth images in src/assets/booth-samples, mapped by person/pose in src/lib/boothSamples.ts; why: previews look like real booth strips, not cartoons.
- Booth step 03 lives in src/components/booths/BoothSession.tsx; each person's feed is one canvas/video with the camera on the left half and a black/white cut-out mask on the right half (src/features/photobooth/useBoothPipeline.ts, src/lib/booth/stage.ts); why: a plain video call can then carry transparency for shared scene backgrounds.
- Duo/Squad rooms use a Realtime channel named by the booth code for presence, snap/retake signals and WebRTC offers (src/features/photobooth/useBoothRoom.ts); room rules stay pure in src/lib/booth/roomLogic.ts; why: guests have no accounts, and rules stay testable.
- Old addresses /solo and /duo-demo are redirect-only stubs that send visitors to /booths; the standalone demo pages, mock transport, clock-sync and simulated-partner modules were deleted; why: Booths is the only booth flow.
- Booth scene backgrounds are real files in src/assets/booth-backgrounds, not CDN pointers; why: cross-origin images would taint the canvas and break capture.
- Browser checks of Duo/Squad video need Chromium flags --allow-loopback-in-peer-connection and --disable-features=WebRtcHideLocalIpsWithMdns; why: the sandbox has only loopback, so WebRTC gathers no candidates without them (not an app bug).

- Sound effects are synthesized with Web Audio in src/lib/sfx.ts (no audio files); why: tiny, no loading, works offline.
