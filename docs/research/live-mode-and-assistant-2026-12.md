# Live mode, farmer assistant and checklist pictures (2026-12)

Status as of 2026-12-13: built and tested locally, not yet deployed. The assistant uses only free and open-source pieces. This note covers:
- why each piece is built the way it is,
- what was tested,
- what is still needed before the 2027 season.

## 1. Live mode

### What it does
Every morning during the monsoon, `packages/pipeline/src/live.ts`:
1. fetches this season's rain for all 64 districts;
2. reruns the same onset method the farmer portal replays for 2025 (k = 10 analogs, Han et al. 2024 rule, the same 7 issue weeks of 1 June – 13 July, and the same plant / get-ready / wait cut-offs);
3. writes `data/processed/live.json`.

The site and the installed app show it with a **Live / 2025** switch. Before 25 May the file says `preseason`, and the page shows the replay with a "Live advice from 25 May" note. After the last tested week it says `postseason`, and the final weeks stay visible.

### Data chain (why these sources)
| Days | Source | Latency | Why |
|---|---|---|---|
| 1 April → CHIRPS's latest day | CHIRPS v2.0 daily, district polygon mean, via SERVIR ClimateSERV (datatype 0) | preliminary data 2 days after each pentad ends, so 2–7 days | Same source and same polygons as the 1981–2025 record the analogs come from. Mixing sources would bias the analog choice. |
| After that, to yesterday | IMERG V07 Early, same polygons, ClimateSERV datatype 227 | ≈4 h | Fills the CHIRPS gap. These days are flagged `provisionalFrom` and the page says "last few days are early satellite estimates". |
| Next 7 days (display only) | Open-Meteo forecast API, district centroids, one batched request | live | Shown as a rain total plus a dry-spell warning when 5 or more of the next 7 days have under 2 mm and the advice is plant or get ready. It is **not** part of the tested probability. |

- Short gaps of 3 days or fewer are interpolated, as in the record.
- A district whose data stop more than about a week early is marked `stale`, and the page warns that its advice may be out of date.
- Rain is fetched with the stored request polygons in `data/processed/district-shapes.json`, from geoBoundaries 2020 with the same simplification as `fetch-districts.ts`. Regenerate it with `npm run shapes -w @monsoonsense/pipeline`.

### Honesty checks done
- **Replay equals portal.** `live.ts --replay --asof 2025-06-24` rebuilt every past week for all 64 districts from the archive. It matched `portal.json` on **all 192 issued district-weeks (0 mismatches)**. The current week differs on purpose, because it also uses the days after its issue date (`perfectLead`).
- **Real network run.** `live.ts --asof 2026-06-24 --only barisal` fetched real 2026 CHIRPS (84 days, to 23 June) and gave Barishal 3, 6, 8, 8 out of 10 for the four weeks issued by then.
- Past weeks are computed only with the rain known on their issue day, so the page's history matches what a farmer would have been told that week.

### Schedule and delivery
- `.github/workflows/live.yml` runs at 06:30 Dhaka time every day from 20 May to 31 July, and can also be started by hand with an optional `asof` date.
- If `live.json` changed, the workflow commits it to `main`. That redeploys the site through the Vercel Git integration.
- The service worker (`public/sw.js`, `ms-v5`) fetches `/data/live.json` **network-first**, with the saved copy used only offline. So the installed app shows the newest advice whenever it has signal and the last advice when it doesn't.
- Off-season, from September until 20 May, `live.json` says `preseason` for the coming year. The page then shows the replay with a "Live advice from 25 May" note, and the file always exists, so no request ever 404s.
- On the landing page, a small "Live" link appears in the hero only while `mode` is `live`.

### Must do before the 2027 season
1. **Move to CHIRPS v3.** CHIRPS v2.0 production ends with December 2026 data ([CHC CHIRPS-GEFS page](https://www.chc.ucsb.edu/data/chirps-gefs); see also [CHIRPS v3 at CHC](https://www.chc.ucsb.edu/data/chirps3)). The record and live data must move together:
   - refetch 1981–2026 for the 64 districts on CHIRPS v3;
   - rerun the backtest, the hindcast and the portal;
   - point `live.ts` at v3.
   
   v3 preliminary daily data come from IMERG disaggregation ([dynamical.org preliminary catalog](https://dynamical.org/catalog/ucsb-chc-chirps-analysis-preliminary/)). They are also published as cloud Zarr updated daily ([AWS registry: dynamical.org CHIRPS](https://registry.opendata.aws/dynamical-ucsb-chc-chirps/)). Unverified: whether ClimateSERV serves v3 yet; one third-party guide says it serves only v2 ([rOpenSci chirps AGENTS.md](https://github.com/ropensci/chirps/blob/master/AGENTS.md)). Check this first.
2. **Add the 2026 season to the archive**, so that 2027's analog library includes it.
3. **Do a dry run in late May 2027** with the workflow's manual trigger, and watch ClimateSERV job times. A full run is 64 districts × 2 jobs on 4 workers, about 10–20 minutes.
4. **Validate IMERG-filled days.** IMERG Early is not gauge-corrected. Measure how much the current-week probability changes when CHIRPS later replaces those days, using the 2026 data.

## 2. Farmer assistant (free and open-source)

### Design
- **Two engines, both free.**
  - **Offline helper** (`apps/web/src/app/farmer/localHelper.ts`): no model, no server, no internet. It understands the common requests in Bangla and English:
    - "should I plant?";
    - any district name;
    - this, next or previous week;
    - lowland/upland and a seedbed date ("১ জুন", "1 June", "2026-06-01");
    - a reminder, or a call.
    
    It turns away pest, disease and fertiliser questions and points to 16123. It answers from the page's own data.
  - **Open-source model** (`apps/assistant/api/chat.ts`), used when the site is built with `NEXT_PUBLIC_ASSISTANT_URL` and the phone is online. It handles free-form questions. If the model fails or is busy, the offline helper answers instead, so the farmer always gets a reply.
- **Model-neutral by design.** The proxy speaks the OpenAI-compatible chat-completions format that free and open-source servers share: Ollama, llama.cpp server, vLLM, LM Studio, or a hosted free tier such as Groq or OpenRouter. Changing model is an environment change (`LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`), not a code change.
- **Default model: Qwen3 8B on Ollama** (`qwen3:8b`, Apache-2.0).
  - It has open weights, supports tool calling, and Bengali is among its trained languages.
  - It runs on one machine with about 8 GB of GPU memory, or more slowly on CPU.
  - A 2026 hosting-provider guide lists Qwen3 models among its top open models for Bengali, but it publishes no scores ([SiliconFlow guide](https://www.siliconflow.com/articles/best-open-source-llm-for-bengali)). An earlier study found open models weak in Bengali in general ([arXiv 2407.00416](https://arxiv.org/pdf/2407.00416)).
  - **So test Bangla answers before farmers use it** (see below).
  - Reasoning tags (`<think>…</think>`) are stripped before anything reaches the page.
- **Free hosted tiers exist but change often.** Groq's free-tier limits are per organisation and per model. The model list and daily caps have changed several times, and third-party guides disagree ([Groq community: rate limits](https://community.groq.com/t/what-are-the-rate-limits-for-the-groq-api-for-the-free-and-dev-tier-plans/42); [example third-party guide](https://www.activepieces.com/blog/groq-free-tier-daily-request-limits-2026-guide)). Check the provider's console before relying on one. Self-hosting has no quota.
- **Where the work happens.** The conversation and the tools live in the farmer's browser (`Assistant.tsx`), so "show me Rangpur" really changes the page. The proxy is stateless. It adds the system prompt and the tool list, and keeps any provider key off the phone.
- **Tools.**
  - `read_advice`: returns everything the page shows.
  - `set_district`: English or Bangla names.
  - `set_week`, `set_field`, `set_reminder`, `call_helpline`.
  - Malformed tool arguments, which open models sometimes produce, are sent back to the model as errors instead of crashing the page.
- **Voice.** Speech input uses the browser's speech recognition (bn-BD or en-IN), and answers are read aloud with the phone's voice.
  - Chrome's recognition needs internet, and Android support is partial ([MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API), [caniuse](https://caniuse.com/web-speech)).
  - Bangla recognition on Android is **untested**.
  - Typing and the suggestion chips always work, offline too, through the helper.
- **Abuse limits.**
  - Only the allowed origins may call the proxy.
  - A request body is at most 120 KB and at most 60 messages.
  - Each instance allows about 30 requests per IP per 10 minutes, best-effort.

### Tested
- **Model loop.** With `MOCK=1` (scripted model, no model needed), the full loop was checked in the browser:
  1. A question went to the proxy.
  2. The model's `read_advice` call ran on the page.
  3. The reply used the page's real advice.
  4. "Show me Rangpur" ran `set_district`, and the page switched.
- **Offline helper**, in the browser with no model and no server:
  - "আমি রংপুরে থাকি, আমার জমি উঁচু, ১ জুন বীজতলা করেছি" switched the page to Rangpur and saved upland with a 1 June seedbed. It answered in Bangla with Rangpur's advice and the seedlings' age.
  - "next week?" moved the page to the next week.
  - "ধানে পোকা লেগেছে, কী ওষুধ দেব?" was turned away, with 16123 offered.
  - Bangla keywords match whole words, so "অনুসারে" no longer looks like "সার" (fertiliser).
- **Proxy.** Tested against a stand-in OpenAI-format server:
  - the system prompt and the 6 tools are sent;
  - `<think>` text is removed;
  - other websites get a 403.
- **Not yet tested against a real Qwen3 or other open model.** Run Ollama locally (below) and try the Bangla questions.

### Run and deploy
```
ollama pull qwen3:8b                                   # free, runs locally
ALLOWED_ORIGINS=http://localhost:4173 npm run dev -w @monsoonsense/assistant
NEXT_PUBLIC_ASSISTANT_URL=http://localhost:8787/api/chat npm run build -w web
```
To deploy the proxy:
1. Put it anywhere Node runs: a second Vercel project with root `apps/assistant`, or the same machine as Ollama.
2. Set `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY` (if needed) and `ALLOWED_ORIGINS` on the proxy.
3. Set `NEXT_PUBLIC_ASSISTANT_URL` on the site.

The model server itself needs a machine. Options:
- a university or lab GPU box running Ollama, which is free to run;
- a small cloud GPU;
- a hosted free tier.

Without any of these, the offline helper alone still works for everyone.

### Before farmers use it
1. **Build an evaluation set.** About 100 real farmer questions in Bangla and English, including off-topic ones, pest and dose questions that must be refused, and district spelling variants. Run them through the offline helper and the chosen model. Grade:
   - accuracy against the page;
   - refusals;
   - language;
   - length.
   
   Field deployments such as Farmer.Chat relied on large expert review ([AIEP technical learnings](https://arxiv.org/pdf/2601.11537); [Farmer.Chat paper](https://arxiv.org/pdf/2409.08916)).
2. **If Qwen3 8B's Bangla is poor, compare larger or other open models** through the same proxy. Changing model only means changing `LLM_MODEL`.
3. **Have an agronomist from DAE or BRRI review** the system prompt, the helper's replies and the checklist wording.
4. **Test Bangla speech input** on two or three common Android phones.

## 3. Pictures for each checklist line

- Each checklist line now has a small drawn scene (`apps/web/src/app/farmer/Pictos.tsx`), with the text kept beside it:
  - **Plant:** seedlings going into water, repairing bunds, spare seedlings.
  - **Get ready:** a healthy seedbed, ploughing, checking again in 3–4 days.
  - **Wait:** one shower with a cross, saving seed and water, next week.
  - **Extras:** cracked upland soil, asking the agriculture officer, the 25/7 deadline.
- **Why scenes, not icons.** Studies of non-literate users found concrete, hand-drawn-style sketches easier to understand than abstract icons or photos ([PeerJ CS review of 45 systems](https://peerj.com/articles/cs-3150)). Picture-based lessons helped low-literacy women farmers in Nepal ([MDPI Sustainability 2020](https://mdpi.com/2071-1050/12/22/9699)). But pictures are also often misread, and comprehension rises when the target users help design them ([pharmaceutical pictograms, PMC10623492](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10623492/); [user-generated icons in rural India](https://core.ac.uk/download/301365308.pdf)).
- **Next step: test with farmers.** Show each picture without its text to 15–20 farmers, ask what it means, and redraw any that fewer than about 2 in 3 understand. Ploughing and "check again" are the likeliest to need changes.

## 4. Other channels considered (not built)
- The government BAMIS app (relaunched July 2025 by DAE and RIMES) already reaches farmers with BMD weather. Its advisories also go out by SMS and IVR ([RIMES BAMIS launch](https://www.rimes.int/Bangladesh-launches-BAMIS-app); [agromet advisory overview](https://www.researchgate.net/publication/395160741_Agrometeorological_advisory_services_in_Bangladesh_for_sustainable_agriculture_development_An_overview)).
- The likely path to scale is to **offer `live.json` to BAMIS and DAE as an onset layer**, rather than competing for farmers' attention with another app.
- A voice line (IVR) or SMS service needs a Bangladeshi gateway and a server. `live.json` already has everything an SMS template needs.
