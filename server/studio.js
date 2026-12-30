import {
  redactError,
  hasKey,
  listKeys as listProviderKeys,
  missingKey,
  removeKey as removeProviderKey,
  saveKey as saveProviderKey,
  testKey as testProviderKey,
} from './keys.js';
import { keyProvider } from '../src/data/providerKeys.js';
import { readPictureText } from './pictureText.js';
import { isSystemText, SYSTEM_MIME } from '../src/backend/designSystem.js';
import { editDoc, validDocEdit, INSTRUCTION_MAX } from './docEdit.js';
import {
  altWords,
  rewriteWords,
  spellWords,
  validQuickWords,
} from './quickWords.js';
import { helperCost } from './helperRuns.js';
import { prompterRequest } from './prompter.js';
import { tasteText, validTaste } from '../src/backend/taste.js';
import {
  BRIEF_MAX as DRAFT_BRIEF_MAX,
  DRAFT_PARTS,
  PICTURE_MODEL,
  draftPart,
} from './tasteDraft.js';
import { saveDocFile, DOC_KINDS } from './docFiles.js';
import { TEXT_BYTES, DOC_BYTES } from '../src/backend/docs.js';
import { suggestPost, validPostSuggest } from './postSuggest.js';
import { suggestKind, validKindSuggest } from './kindSuggest.js';
import { PLAN_EDIT_BODY_MAX, editPlan, validPlanEdit } from './planEdit.js';
import { runMake, validMakeFrom } from './fillFrom.js';
import { FILL_CREDITS, FILL_MODEL } from './fillPrice.js';
import { xPost, xProfile } from './postProfile.js';
import {
  DATA_MAX,
  DATA_MIMES,
  dataKind,
  isDataAsset,
  readData,
} from '../src/backend/siteData.js';
import {
  isPlanAsset,
  planKind,
  planProblem,
  PLAN_MAX,
  PLAN_MIMES,
} from '../src/backend/plans.js';
import { isPostAsset, postProblem } from '../src/backend/posts.js';
import { generationFingerprint, makeQuote, checkQuote } from './billing.js';
import { createClient } from '@supabase/supabase-js';
import { fileOn, jobsOf } from '../src/backend/nodeRuns.js';
import { canDeleteCanvas, inTrash } from '../src/backend/canvasTrash.js';
import {
  generationInput,
  limitedMedia,
  outputsOf,
  provider,
  readMediaResponse,
} from './higgsfield.js';
import { museVideoSubmit, museVideoPoll, museVideoContent } from './meta.js';
import {
  modelFor,
  modelTool,
  modelsFor,
  providerOf,
  runsInBackground,
  creditsFor,
  creditRange,
  PROVIDER_NAMES,
  parseChain,
  rigTaskOf,
  meshyRigLive,
  isSvgAsset,
  isProseAsset,
  validPad,
  CONTEXT_FORMATS,
  MAX_FOCUS,
  MAX_HISTORY,
  MAX_HISTORY_ITEM,
  MAX_CONTEXT,
  MAX_MAKING,
  MAX_SITE,
  MAX_ASKED,
  MAX_READS,
  MAX_READS_TEXT,
  validReads,
  settingsFor,
  kling4Usage,
  MUSE_INPUT_SECONDS,
  soundSecondsOf,
  draftKept,
  finalSettings,
  finalReady,
  TASK_ID,
} from './models.js';
import { countLength, measured } from './realLength.js';
import {
  tripo,
  tripoState,
  chainSubmit,
  chainPoll,
  tripoRender,
} from './tripo.js';
import { xai, xaiState } from './xai.js';
import { minimax, minimaxState } from './minimax.js';
import { kling, klingState } from './kling.js';
import {
  byteplus,
  byteplusState,
  byteplusTaskId,
  seedreamRun,
} from './byteplus.js';
import { bflSubmit, bflPoll, bflState } from './bfl.js';
import { falSubmit, falPoll, falState } from './fal.js';
import { heygenSubmit, heygenPoll, heygenState } from './heygen.js';
import { meshySubmit, meshyPoll, meshyRigSubmit } from './meshy.js';
import { ideogram, ideogramSubmit, ideogramState } from './ideogram.js';
import {
  magnific,
  magnificSubmit,
  magnificState,
  magnificTaskPath,
  eurUsd,
  remoteDims,
} from './magnific.js';
import {
  MAX_IDEAS,
  planVariations,
  suggestPrompts,
  VARY,
} from './variations.js';
import { planNodes, planSources, planKinds } from './nodePlan.js';
import { planGear } from './gearSplit.js';
import { sendFiles } from './outgoing.js';
import { providers } from './providers.js';
import {
  handleChat,
  runChat,
  logCanvasPlan,
  CHAT_ACTIONS,
  CHAT_CREDITS,
  CHAT_TOOL_CREDITS,
  chatPrices,
  AGENT_CREDITS,
} from './chat.js';
import { planImagePrompts, MAX_PAGE_IMAGES } from './pageImagePlan.js';
import {
  writeAgentPlan,
  agentDirections,
  lookAtEdit,
  reviewPage,
  MAX_PLAN,
  MIN_DIRECTIONS,
  MAX_DIRECTIONS,
  LOOK_SHOTS_MOST,
  LOOK_SHOT_MAX,
  LOOK_BODY_MAX,
} from './agentPlan.js';
import {
  planAgentMedia,
  MAX_AGENT_PICTURES,
  MAX_AGENT_ATTACHED,
  MAX_AGENT_THREAD,
  MAX_THREAD_ASKED,
  MAX_THREAD_SAID,
  MAX_AGENT_OUTLINE,
  MAX_AGENT_PAGES,
  MAX_PAGE_NAME,
  MAX_AGENT_PARTS,
  MAX_PART_LABEL,
  MAX_AGENT_SITE,
} from './agentMedia.js';
import { webPicture, WEB_SIZES } from './webSize.js';
import { pageImages, replacePageImages } from './pageImages.js';
import { reviewRun, runnable, REVIEW_KINDS, NOTES_MAX } from './review.js';
import { MAX_TAKES, validCheck } from './takes.js';
import {
  FIX_MAX,
  FRAME_MAX,
  MEASURED_MOST,
  SCENE_CHECK_BODY_MAX,
  SCENE_FRAMES_MOST,
  framePath,
  validSceneCheck,
} from './sceneCheck.js';
import { SHEET_BYTES } from '../src/backend/videoSheet.js';
import { pageBoards, withBoards } from './videoSheet.js';
import { fetchLink } from './fetchLink.js';
import { linkTitles } from './linkPreview.js';
import { dayRates } from './rates.js';
import {
  runBackgroundJob,
  openaiPoll,
  openaiCancel,
  openaiState,
  MAX_VIEWS,
} from './code.js';
import {
  editDetails,
  settledUsage,
  take,
  uuid,
  adminClient,
  updateJob,
  moveJob,
  refundJob,
  currentJob,
  holdJobs,
  letGo,
  saveOutputs,
  saveThumb,
  settleCredits,
  costCents,
  stashFor,
  prepareRefs,
  orderedRefs,
  isMaskPath,
  REF_COLUMNS,
  MODEL_MAX,
  STORE_MAX,
  missingColumn,
  splitCodes,
  seenRefs,
  PAGE_MAX,
  insertAsset,
} from './jobs.js';
import sharp from 'sharp';
import { pageOutline } from './pageOutline.js';
import { pastedFrom, PASTED_MAX } from '../src/backend/pastedPage.js';
import { runCover, COVER_RETRY } from './covers.js';
// The most a page or SVG saved from the Design tab may hold.
export const DESIGN_MAX = 2 * 1024 * 1024;
// Large editable Pen boards routinely exceed the document limit. Keep the
// existing cap on ordinary documents, SVGs and other code types.
const ARTBOARD_MAX = 8 * 1024 * 1024;
const pageLimit = (text) =>
  typeof text === 'string' &&
  /<body\b[^>]*>\s*<div\b[^>]*\bdata-pen-frame="/i.test(text)
    ? ARTBOARD_MAX
    : DESIGN_MAX;
// A video edit's caption words as the editor saves them (captions.js).
const CAPTIONS_BODY_MAX = TRACK_MAX + 4096;
// A long video edit's clips as the editor saves them (videoEdits.js).
const EDIT_BODY_MAX = EDIT_MAX + 4096;
// What a Design agent message sends its planner (agentMedia) at its
// longest: the page's outline, the conversation so far, the page's
// pictures and those wired in, each as long as its checks allow, with room
// for JSON escaping. A long page with a few edits behind it passes 12,000
// characters, and the editor then edited the page instead of planning it.
const AGENT_MEDIA_BODY_MAX =
  2 *
  (4000 +
    MAX_FOCUS +
    MAX_HISTORY * MAX_HISTORY_ITEM +
    600 +
    MAX_AGENT_PICTURES * 600 +
    MAX_AGENT_ATTACHED * 400 +
    MAX_AGENT_THREAD * (MAX_THREAD_ASKED + 2 * MAX_THREAD_SAID + 60) +
    MAX_AGENT_OUTLINE +
    (MAX_AGENT_PAGES + 2) * (MAX_PAGE_NAME + 4) +
    MAX_AGENT_PARTS * (MAX_PART_LABEL + 4) +
    MAX_AGENT_SITE +
    2000);
// What a Design agent read for a request (the workspace's skills, pages at
// links), as its plan, directions and edit carry it (validReads).
const READS_BODY_MAX = 2 * (MAX_READS_TEXT + MAX_READS * (2048 + 700));
// …and its plan and directions (agentPlan), with them.
const AGENT_PLAN_BODY_MAX = AGENT_MEDIA_BODY_MAX + READS_BODY_MAX;
// What a run (quote, generate) sends at its longest: its prompt, the
// documents a page reads beside it (MAX_CONTEXT, a long document's whole
// text within it) and what a Design agent edit adds, with room for JSON
// escaping. Within 12,000 characters, two documents wired into a page
// were "Request too large".
const RUN_BODY_MAX =
  2 *
    (4000 +
      MAX_CONTEXT +
      MAX_FOCUS +
      MAX_MAKING +
      MAX_PLAN +
      MAX_SITE +
      MAX_ASKED +
      MAX_HISTORY * MAX_HISTORY_ITEM +
      8000) +
  READS_BODY_MAX;
// A review or a check of takes: its prompt, the documents it reads
// (NOTES_MAX) and a template's skill.
const REVIEW_BODY_MAX = 2 * (4000 + NOTES_MAX + 20000 + 6000);
// A long document's text saved as its file (docSave), and one Claude
// rewrites (docEdit).
const DOC_SAVE_BODY_MAX = 2 * DOC_BYTES + 4096;
const DOC_EDIT_BODY_MAX = 2 * (TEXT_BYTES + INSTRUCTION_MAX + 2000) + 4096;
// A video's storyboard as the studio sends it to be kept, in base64
// (server/videoSheet.js).
const SHEET_BODY_MAX = Math.ceil((SHEET_BYTES * 4) / 3) + 4096;
// The most a design system's file can be: the model reads it whole.
export const SYSTEM_MAX = 400 * 1024;
/** Why `text` can't be saved as site data of `kind` (json, csv, sql), or
    null when it can. */
export function dataProblem(text, kind) {
  try {
    readData(text, kind);
    return null;
  } catch (e) {
    return e?.plain ? e.message : 'That data can’t be read.';
  }
}
import { accessIn, canEdit } from './canvasAccess.js';
import { workspaceFontsRequest } from './workspaceFonts.js';
import {
  skillsRequest,
  agentSkills,
  SKILLS_BODY_MAX,
} from './workspaceSkills.js';
import { listKeys, createKey, revokeKey, setKeyCap } from './agentKeys.js';
import { captionsRequest, TRACK_MAX } from './captions.js';
import { cleanVoiceRequest } from './cleanVoice.js';
import { eyeContactRequest } from './eyeContact.js';
import { matteRequest } from './matte.js';
import {
  model3dRunSign,
  model3dSave,
  model3dAgent,
  model3dIdeas,
  model3dRun,
  MODEL3D_AGENT_BODY_MAX,
  MODEL3D_IDEAS_BODY_MAX,
  CONVERT_MODEL,
  convertedFiles,
} from './model3d.js';
import { toolSubmit } from './tripoTools.js';
import { RUN_GLB_MAX } from '../src/backend/model3d/runs.js';
import { deckIdeas, DECK_IDEAS_BODY_MAX } from './deckChat.js';
import { videoEditRequest } from './videoEdits.js';
import { MAX_BYTES as EDIT_MAX } from '../src/backend/video/edit.js';
import { describe as describeAsk, approve as approveAsk } from './mcpAuth.js';
export { adminClient };
export { providers };

/** What a feature answers without its key: which one it needs. */
const noKey = (id, what) =>
  json(
    { error: missingKey(id, what).message, cause: 'key', provider: id },
    400,
  );
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
// The most a request with a key in it may hold.
const KEYS_BODY_MAX = 8192;
/** Settings › API keys: `list` says which providers have a key; `save`
    keeps one and tries it; `test` tries the one kept; `remove` forgets it.
    A key comes in with `save` and never goes back out. */
async function providerKeys(body) {
  const { op, id } = body;
  if (op === 'list') return json({ keys: listProviderKeys() });
  if (
    !['save', 'test', 'remove'].includes(op) ||
    typeof id !== 'string' ||
    !keyProvider(id)
  )
    return json({ error: 'Invalid key request.' }, 400);
  try {
    if (op === 'save') await saveProviderKey(id, body.key);
    if (op === 'remove') await removeProviderKey(id);
    const test = op === 'remove' ? null : await testProviderKey(id);
    return json({ keys: listProviderKeys(), ...(test ? { test } : {}) });
  } catch (e) {
    if (e.safe)
      return json(
        {
          error: e.message,
          ...(e.code === 'missing_key'
            ? { cause: 'key', provider: e.provider }
            : {}),
        },
        e.status || 400,
      );
    console.error(
      'A provider key could not be changed:',
      id,
      e?.code || e?.name,
    );
    return json({ error: 'The key couldn’t be saved. Try again.' }, 500);
  }
}

// A run in the background ends by itself within this.
const CODE_TIMEOUT = 16 * 60 * 1000;
// A background run is claimed within seconds.
const UNCLAIMED = 3 * 60 * 1000;
// A submission still open after two minutes never finishes: the request
// that made it has ended.
const SUBMITTING = 2 * 60 * 1000;
// An unconfirmed run with no provider request to look up ends an hour after
// its last change: by then nothing that started it can still be running, so
// it never reports.
const UNCONFIRMED = 60 * 60 * 1000;
// No run takes six hours. One still open by then (its provider stopped
// answering, or its output can't be saved) ends.
const GIVE_UP = 6 * 60 * 60 * 1000;
// The statuses a run is synced in (claim_generation_syncs takes the same).
const SYNCED = ['queued', 'in_progress', 'saving', 'unknown'];
// Files that can take longer to fetch than a request may run: their runs are
// saved in the background.
const BIG_SAVES = ['3d', 'video'];
const NOUN = {
  '3d': 'model',
  video: 'video',
  image: 'image',
  audio: 'audio',
  code: 'page',
};
const UNCONFIRMED_ERROR =
  'This run couldn’t be confirmed, so its provider may still bill it. Check your account there before trying again.';
const ago = (at) => Date.now() - new Date(at).getTime();

/** A finished output that couldn't be saved, in words. */
const unsaved = (e, medium) => {
  const noun = NOUN[medium] || 'file';
  if (!e?.tooLarge) return `This ${noun} couldn’t be saved. Try again.`;
  return medium === '3d'
    ? `This model is too large to save (over ${Math.round(MODEL_MAX / 1048576)} MB). Try again, or another model.`
    : `This ${noun} is too large to save (over ${Math.round(STORE_MAX / 1048576)} MB). Try again.`;
};

/** The provider request an unconfirmed run can be looked up by, or null: a
    background run's placeholder, a planned 3D run's, a chain caught between
    steps or a page edit name none to ask about. */
function lookupId(job, kind) {
  const id = job.provider_request_id;
  return !id ||
    /^(plan|save|edit):/.test(id) ||
    id.endsWith(':advancing') ||
    id === `${kind}:${job.id}`
    ? null
    : id;
}

/** Polls the job's provider and stores finished outputs. A finished 3D run
    or video is saved in the background (`startSave` starts it;
    `saveAll` hands it every finished run), where a model of millions of
    triangles or a long clip has the time and memory it needs: its request
    ID reads save:<ID> meanwhile, and the background call passes
    `background`. The run is held while it's synced (holdJobs), so two
    workers, such as the server's own check and a tab's poll, never sync it at
    once; one another worker holds is returned as it is. */
export async function syncJob(admin, job, options = {}) {
  if (!SYNCED.includes(job.status)) return job;
  // The background save holds its run by the save: request ID instead.
  if (options.background) return advance(admin, job, options);
  const worker = crypto.randomUUID();
  const held = await holdJobs(admin, worker, { ids: [job.id] });
  if (!held.length) return (await currentJob(admin, job.id)) || job;
  let after = held[0];
  try {
    return (after = await advance(admin, held[0], options));
  } finally {
    await letGo(admin, worker, job.id, !SYNCED.includes(after?.status));
  }
}

/** One step of a run's sync (see syncJob), on the run as it is now. */
async function advance(admin, job, { startSave, background, saveAll } = {}) {
  if (!SYNCED.includes(job.status)) return job;
  const kind = providerOf(job.model);
  // The run as another worker left it, when it moved on meanwhile.
  const or = async (row) => row || (await currentJob(admin, job.id)) || job;
  if (job.status === 'unknown') {
    const lookup = lookupId(job, kind);
    if (!lookup) {
      if (ago(job.updated_at) < UNCONFIRMED) return job;
      return or(
        await moveJob(admin, job, {
          status: 'failed',
          error:
            'This run couldn’t be confirmed. Its provider may still have billed it.',
        }),
      );
    }
    // Its provider can say how it went: it's polled like any other run.
    const revived = await moveJob(admin, job, {
      status: 'in_progress',
      error: null,
    });
    if (!revived) return or(null);
    job = revived;
  } else if (!background && ago(job.created_at) > GIVE_UP)
    return or(
      await moveJob(admin, job, {
        status: 'failed',
        error:
          'This run didn’t finish within six hours, so Fil stopped waiting for it.',
      }),
    );
  if (job.provider_request_id?.startsWith('save:') && !background) {
    if (ago(job.updated_at) < CODE_TIMEOUT) return job;
    return or(
      await moveJob(admin, job, {
        status: 'failed',
        provider_request_id: job.provider_request_id.slice(5),
        error: `Saving this ${NOUN[job.medium] || 'file'} took too long. Try again.`,
      }),
    );
  }
  // A background run its function never claimed won't start: the trigger
  // has expired. It fails rather than waiting out the whole timeout.
  if (
    runsInBackground(kind, job.medium, job.model) &&
    job.status === 'queued' &&
    !job.provider_request_id &&
    ago(job.updated_at) > UNCLAIMED
  )
    return or(
      await moveJob(admin, job, {
        status: 'failed',
        error: 'This run didn’t start. Try again.',
      }),
    );
  // Background runs report their own result (an OpenAI page hands over its
  // response and a planned 3D run its Tripo chain once started); only an
  // abandoned one needs closing.
  if (
    (runsInBackground(kind, job.medium, job.model) &&
      (!job.provider_request_id ||
        job.provider_request_id === `${kind}:${job.id}`)) ||
    job.provider_request_id?.startsWith('plan:')
  ) {
    if (ago(job.updated_at) < CODE_TIMEOUT) return job;
    return or(
      await moveJob(admin, job, {
        status: 'failed',
        error: 'This took too long to generate. Try again.',
      }),
    );
  }
  if (!job.provider_request_id) return job;
  const id = job.provider_request_id.replace(/^save:/, '');
  let state;
  if (
    id.startsWith('chain:') ||
    (kind === 'meshy' && /^(t3d|mrig):/.test(id))
  ) {
    // A chain of tasks (rigging, or Meshy's draft then texture): poll the
    // current one, start the next exactly once.
    if (id.endsWith(':advancing')) {
      if (ago(job.updated_at) < 120000) return job;
      return or(
        await moveJob(admin, job, {
          status: 'failed',
          error: id.startsWith('t3d:')
            ? 'Texturing didn’t start after the draft. Try again.'
            : 'Rigging stopped between steps. Try again.',
        }),
      );
    }
    const step =
      kind === 'meshy'
        ? await meshyPoll(id)
        : // (The model is made once, as it's saved: in the background, or
          // here when nothing saves it there. A model rigged from the library
          // is rebuilt from that library file.)
          await chainPoll(id, {
            stash: stashFor(admin, job),
            saving: !!background || !startSave,
            source: async (assetId) => {
              const a = take(
                await admin
                  .from('assets')
                  .select('workspace_id,kind,storage_path')
                  .eq('id', assetId)
                  .maybeSingle(),
              );
              if (!a || a.workspace_id !== job.workspace_id || a.kind !== '3d')
                return null;
              return Buffer.from(
                await take(
                  await admin.storage.from('library').download(a.storage_path),
                ).arrayBuffer(),
              );
            },
          });
    if (step.next) {
      const claimed = take(
        await admin
          .from('generation_jobs')
          .update({
            provider_request_id: `${id}:advancing`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', job.id)
          .eq('provider_request_id', id)
          .select('id'),
      );
      if (!claimed.length) return job;
      try {
        return await updateJob(admin, job.id, {
          status: 'in_progress',
          provider_request_id: await step.next(),
          error: null,
        });
      } catch (e) {
        return updateJob(admin, job.id, {
          status: 'failed',
          error:
            e.message ||
            `${kind === 'meshy' ? 'Meshy' : 'Tripo'} couldn’t continue with this model.`,
        });
      }
    }
    state = step.state;
  } else if (kind === 'meshy') state = (await meshyPoll(id)).state;
  else if (kind === 'tripo')
    state = tripoState(
      await tripo(`tasks/${encodeURIComponent(id)}`, 'GET', undefined, 10000),
    );
  else if (kind === 'openai') state = openaiState(await openaiPoll(id));
  else if (kind === 'meta' && job.medium === 'video')
    state = await museVideoPoll(id, job.usage?.museVideo);
  else if (kind === 'ideogram')
    state = ideogramState(
      await ideogram(
        `generations/${encodeURIComponent(id)}`,
        'GET',
        undefined,
        10000,
      ),
    );
  else if (kind === 'magnific')
    state = magnificState(
      await magnific(magnificTaskPath(job.model, id), 'GET', undefined, 10000),
    );
  else if (kind === 'xai')
    state = xaiState(
      await xai(`videos/${encodeURIComponent(id)}`, 'GET', undefined, 10000),
    );
  else if (kind === 'minimax')
    state = minimaxState(
      (
        await minimax(
          `v2/query/video_generation/${encodeURIComponent(id)}`,
          'GET',
          undefined,
          10000,
        )
      ).task,
    );
  else if (kind === 'kling')
    state = klingState(
      (
        await kling(
          `tasks?task_ids=${encodeURIComponent(id)}`,
          'GET',
          undefined,
          10000,
        )
      ).data?.[0],
    );
  else if (kind === 'byteplus')
    state = byteplusState(
      await byteplus(
        `contents/generations/tasks/${encodeURIComponent(id.replace(/^v:/, ''))}`,
        'GET',
        undefined,
        10000,
      ),
      id,
    );
  // A FLUX 3 run stores the polling link its submission returned.
  else if (kind === 'bfl') state = bflState(await bflPoll(id), job.medium);
  // A fal request stores the link its submission returned (server/fal.js).
  // Seedream 5.5's images too, settled at what they held: fal reports no
  // cost.
  else if (kind === 'fal' && job.medium === 'image')
    state = falState(await falPoll(id), job.medium);
  // A HeyGen video stores its video_id (server/heygen.js), and settles on
  // its real length at its model's rate. An Avatar V run stores its photo
  // avatar's look until it asks for its video, with the request it kept as
  // it started and its id as the key.
  else if (kind === 'heygen')
    state = heygenState(
      await heygenPoll(id, { video: job.usage?.heygenVideo, key: job.id }),
      job.model,
      // The size it asked for, which Avatar 6's rate goes by.
      job.usage?.heygenVideo?.resolution,
    );
  else {
    const result = await provider(
      `requests/${encodeURIComponent(id)}/status`,
      'GET',
      undefined,
      10000,
    );
    // Higgsfield reports no cost: a Kling 4.0 run settles on what it was
    // sent with, its reference videos measured then (keptRun).
    const usage = kling4Usage(job.usage);
    state =
      result.status === 'completed'
        ? {
            status: 'completed',
            files: outputsOf(job.medium, result),
            ...(usage ? { usage } : {}),
          }
        : {
            status: result.status,
            error: ['failed', 'nsfw'].includes(result.status)
              ? 'The provider could not complete this request.'
              : null,
          };
  }
  // In the background, a run not finished after all goes back to polling.
  if (background && state.status !== 'completed')
    return updateJob(admin, job.id, { provider_request_id: id });
  if (
    state.status === 'completed' &&
    startSave &&
    (saveAll || BIG_SAVES.includes(job.medium))
  ) {
    const claimed = await moveJob(admin, job, {
      status: 'saving',
      error: null,
      provider_request_id: 'save:' + id,
    });
    if (!claimed) return or(null);
    try {
      await startSave({ save: job.id });
      return claimed;
    } catch {
      // Not started: the next poll hands it over again.
      return or(await moveJob(admin, claimed, { provider_request_id: id }));
    }
  }
  if (state.status === 'canceled') {
    const canceled = await moveJob(admin, job, {
      status: 'canceled',
      error: state.error || null,
      ...(state.usage ? { usage: state.usage } : {}),
    });
    // Usage and terminal status are committed together before reconciliation.
    if (canceled)
      await settleCredits(admin, job.id, costCents(kind, state.usage));
    return or(canceled);
  }
  if (state.status === 'completed') {
    const saving = await moveJob(admin, job, { status: 'saving', error: null });
    if (!saving) return or(null);
    const restored = background ? { provider_request_id: id } : {};
    try {
      // The MP4 needs Meta's key. Download only after the save is claimed,
      // so a foreground poll never fetches the file a second time.
      if (kind === 'meta' && job.medium === 'video') {
        const media = await readMediaResponse(
          await museVideoContent(id),
          'video',
          STORE_MAX,
        );
        state.files = [{ data: media.body, mime: media.mime }];
      }
      if (!state.files?.length)
        throw new Error('Provider completed without a usable output.');
      // An FBX from the 3D editor is kept as the file it is (model3d.js).
      if (job.model === CONVERT_MODEL)
        state.files = await convertedFiles(state, job);
      await saveOutputs(admin, job, state.files, { big: !!background });
      const done = await moveJob(admin, saving, {
        status: 'completed',
        // A note on a finished run, such as a model that couldn't be rigged.
        error: state.note || null,
        usage: settledUsage(saving.usage, state.usage),
        ...restored,
      });
      if (!done) return or(null);
      await settleCredits(admin, job.id, costCents(kind, state.usage));
      return state.usage ? { ...done, usage: state.usage } : done;
    } catch (e) {
      // Retrying won't shrink a file too large to save, and the background
      // save was a model's one long try: either ends the run. Any
      // other file is tried again by the next sync.
      if (e.tooLarge || (background && job.medium === '3d'))
        return or(
          // (Made all the same, so its provider was paid.)
          await moveJob(
            admin,
            saving,
            {
              status: 'failed',
              error: unsaved(e, job.medium),
              ...(state.usage
                ? { usage: settledUsage(saving.usage, state.usage) }
                : {}),
              ...restored,
            },
            { spent: costCents(kind, state.usage) ?? null },
          ),
        );
      await moveJob(admin, saving, {
        status: 'saving',
        error: 'Generated output is waiting to be saved. Retry saving shortly.',
        ...restored,
      });
      throw e;
    }
  }
  if (['queued', 'in_progress', 'failed', 'nsfw'].includes(state.status))
    return or(
      // (A page that ended with nothing to show says what it used.)
      await moveJob(
        admin,
        job,
        {
          status: state.status,
          error: state.error || null,
          ...(state.usage
            ? { usage: settledUsage(job.usage, state.usage) }
            : {}),
        },
        { spent: (state.usage && costCents(kind, state.usage)) || 0 },
      ),
    );
  return job;
}

/** Saves a finished run handed over by syncJob, in the background.
    Should its provider not answer, the run goes back to polling. */
export async function saveJob(admin, jobId) {
  const job = await currentJob(admin, jobId);
  if (job?.status !== 'saving' || !job.provider_request_id?.startsWith('save:'))
    return;
  try {
    await syncJob(admin, job, { background: true });
  } catch (e) {
    console.warn('Could not save', jobId, e?.message);
    await updateJob(admin, jobId, {
      provider_request_id: job.provider_request_id.slice(5),
    });
  }
}

/** Ends runs stuck submitting. One whose provider request was never sent
    (generation claims submitted_at before sending) fails at once, and is
    marked sent so a late request can't send it after all; one interrupted
    while sending is unconfirmed, for advance to resolve. */
async function closeSubmissions(admin) {
  const now = new Date().toISOString(),
    cutoff = new Date(Date.now() - SUBMITTING).toISOString();
  const unsent = take(
    await admin
      .from('generation_jobs')
      .update({
        status: 'failed',
        submitted_at: now,
        updated_at: now,
        error: 'This run didn’t start. Try again.',
      })
      .eq('status', 'submitting')
      .is('submitted_at', null)
      .lt('created_at', cutoff)
      .select('id'),
  );
  for (const { id } of unsent) await refundJob(admin, id);
  take(
    await admin
      .from('generation_jobs')
      .update({ status: 'unknown', updated_at: now, error: UNCONFIRMED_ERROR })
      .eq('status', 'submitting')
      .lt('created_at', cutoff),
  );
}

// How long one pass of the sync takes runs for.
export const SYNC_BUDGET = 8000;
// Runs synced at once.
export const SYNC_WORKERS = 8;

/** The sync that runs by itself (server/local/upkeep.js), so runs keep
    finishing after every tab is closed:
    advances every open run it can within `budget` ms, `workers` at a time,
    taking the run checked longest ago first and none checked since the pass
    began. Each run is held as it's taken, so overlapping passes and tabs'
    polls share the work rather than repeat it. Finished runs are saved by
    the background (`startSave`). `now` is the pass's clock.
    Resolves to how many runs it synced. */
export async function syncPending(
  admin,
  {
    startSave,
    budget = SYNC_BUDGET,
    workers = SYNC_WORKERS,
    now = Date.now,
  } = {},
) {
  const stop = now() + budget;
  const before = new Date().toISOString();
  await closeSubmissions(admin);
  const worker = crypto.randomUUID();
  const options = { startSave, saveAll: true };
  let synced = 0;
  const work = async () => {
    while (now() < stop) {
      const [job] = await holdJobs(admin, worker, { before });
      if (!job) return;
      let after = job;
      try {
        after = await advance(admin, job, options);
        synced++;
      } catch (e) {
        console.error('Could not synchronize generation', job.id, e?.message);
      } finally {
        await letGo(admin, worker, job.id, !SYNCED.includes(after?.status));
      }
    }
  };
  const ends = await Promise.allSettled(Array.from({ length: workers }, work));
  const failed = ends.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
  return synced;
}

const DRAFT_DAYS_TEXT = '14 days';
/** The Seedance draft behind take `assetId` (a final's `finalOf`): its
    task, whether it was billed at the rate with clips (`v:`), and what it
    kept for its final (usage.draft), when the caller can read the take
    (their token: RLS proves access) and it can still be made final; else
    null. */
async function draftOf(admin, scoped, workspaceId, assetId, model) {
  const row = (
    await referenceRows(scoped, workspaceId, [assetId]).catch(() => [])
  )[0];
  const jobId = row?.kind === 'video' ? row.storage_path?.split('/')[1] : null;
  if (!uuid(jobId)) return null;
  const job = take(
    await admin
      .from('generation_jobs')
      .select(
        'id,workspace_id,model,status,provider_request_id,usage,created_at',
      )
      .eq('id', jobId)
      .maybeSingle(),
  );
  if (
    !job ||
    job.workspace_id !== workspaceId ||
    job.model !== model.endpoint ||
    !finalReady(job)
  )
    return null;
  const stored = String(job.provider_request_id || '');
  const task = stored.replace(/^v:/, '');
  return TASK_ID.test(task)
    ? { task, video: stored.startsWith('v:'), kept: job.usage.draft }
    : null;
}

/** Signed links to the caller's own reference files. The read uses the caller's
    token, so RLS proves access; the provider fetches each link at submission. */
async function referenceRows(scoped, workspaceId, ids) {
  if (!ids.length) return [];
  const rows = take(
    await scoped.from('assets').select(REF_COLUMNS).in('id', ids),
  );
  return orderedRefs(rows, ids, workspaceId);
}

/** Outlines of the pages a run revises, in their order, as the review
    reads them (server/pageOutline.js), each { name, outline, pasted } with
    the address a page pasted from the web came from (made again rather
    than revised, server/pastedPages.js, so it can be any size). The read
    uses the caller's token, so RLS proves access; a page too large to
    revise, or one that can't be read, is left out rather than failing the
    review. */
async function pageOutlines(scoped, admin, workspaceId, ids) {
  if (!ids.length) return [];
  const rows = take(
    await scoped.from('assets').select(REF_COLUMNS).in('id', ids),
  );
  const pages = ids
    .map((id) => rows.find((r) => r.id === id))
    .filter(
      (r) =>
        r &&
        r.workspace_id === workspaceId &&
        !r.archived &&
        r.kind === 'code' &&
        r.size_bytes <= PASTED_MAX,
    );
  const read = await Promise.all(
    pages.map(async (r) => {
      const { data, error } = await admin.storage
        .from('library')
        .download(r.storage_path);
      if (error || !data) return null;
      const text = await data.text();
      const pasted = pastedFrom(text);
      if (!pasted && r.size_bytes > PAGE_MAX) return null;
      return {
        name: r.name,
        outline: pageOutline(text, { mime: r.mime_type }),
        ...(pasted ? { pasted } : {}),
      };
    }),
  );
  return read.filter(Boolean);
}

/** The finished Tripo run that made a library file, if one did. */
async function tripoJobOf(admin, row) {
  const jobId = row.storage_path.split('/')[1];
  if (!uuid(jobId)) return null;
  const { data: job } = await admin
    .from('generation_jobs')
    .select('model,status,provider_request_id,workspace_id,refs')
    .eq('id', jobId)
    .maybeSingle();
  return job &&
    job.workspace_id === row.workspace_id &&
    job.status === 'completed' &&
    job.model?.startsWith('tripo/')
    ? job
    : null;
}

/** Whether a library model faces Tripo's front (+X), as the models Tripo
    generates do. A Rig or Animate result faces the way its source did, as
    does what a tool on a canvas node made (Retopology, Upscale textures…,
    the model wired in its reference); any other model is a glTF facing +Z. */
async function facesTripo(admin, row) {
  for (let i = 0; row && i < 8; i++) {
    const job = await tripoJobOf(admin, row);
    if (!job) return false;
    const kept =
      /^tripo\/(split|texture|retopo|upscale)$/.test(job.model) &&
      uuid(job.refs?.[0]);
    if (!kept && !/^tripo\/(rig|animate)$/.test(job.model)) return true;
    const source = kept ? job.refs[0] : parseChain(job.provider_request_id)?.a;
    if (!source) return false;
    ({ data: row } = await admin
      .from('assets')
      .select('id,storage_path,workspace_id')
      .eq('id', source)
      .maybeSingle());
  }
  return false;
}

/** What Rig and Animate need to know about a 3D file: whether it faces
    Tripo's front, and a rig Tripo already made of its lean version, so
    animating reuses it: from the run that made the file, or an earlier Rig
    or Animate run on it. Rigs of full-size models aren't reused; Tripo is
    only given lean ones (see leanModel). */
async function tripoSource(admin, row) {
  if (!row) return {};
  const found = {
    asset: row.id,
    name: row.name,
    front: await facesTripo(admin, row),
  };
  const st = parseChain((await tripoJobOf(admin, row))?.provider_request_id);
  if (st?.l && rigTaskOf(st)) {
    found.rig = rigTaskOf(st);
    found.type = st.k || null;
    found.turned = !!st.f;
    return found;
  }
  const { data } = await admin
    .from('generation_jobs')
    .select('usage')
    .eq('workspace_id', row.workspace_id)
    .eq('status', 'completed')
    .eq('usage->>source', row.id)
    .eq('usage->>lean', 'true')
    .not('usage->>rig', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1);
  const u = data?.[0]?.usage;
  if (u?.rig && /^[\w-]{8,64}$/.test(u.rig)) {
    found.rig = u.rig;
    found.type = u.skeleton || null;
    found.turned = !!u.turned;
  }
  return found;
}

/** What Meshy's Rig and Animate need to know about a 3D file: whether it
    faces Tripo's front (`turn`: Meshy wants glTF's), and a rig Meshy made
    of it that it still keeps, so animating reuses it: the run that made the
    file, or the latest Rig or Animate run on it. */
async function meshySource(admin, row) {
  if (!row) return {};
  const found = {
    asset: row.id,
    name: row.name,
    turn: await facesTripo(admin, row),
  };
  const jobId = row.storage_path.split('/')[1];
  const { data: made } = uuid(jobId)
    ? await admin
        .from('generation_jobs')
        .select('status,usage,workspace_id')
        .eq('id', jobId)
        .maybeSingle()
    : { data: null };
  let usage =
    made?.workspace_id === row.workspace_id && made.status === 'completed'
      ? made.usage
      : null;
  if (!meshyRigLive(usage)) {
    const { data } = await admin
      .from('generation_jobs')
      .select('usage')
      .eq('workspace_id', row.workspace_id)
      .eq('status', 'completed')
      .eq('usage->>source', row.id)
      .not('usage->>meshyRig', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1);
    usage = data?.[0]?.usage;
  }
  if (meshyRigLive(usage) && /^[\w-]{6,80}$/.test(usage.meshyRig)) {
    found.rig = usage.meshyRig;
    found.until = Number(usage.meshyRigUntil);
  }
  return found;
}

/** Submits a reserved job to its provider. Returns the provider's request ID, or
    null when a background run will report back on its own. */
/** A new version of a file, made without a model (a Design tab save, a
    restore, pictures swapped, components updated): a finished run that costs
    nothing, with `file` as its output. It records `from`, the file it was
    made from (version_chain), and `note`. Returns the run and its file. */
export async function saveVersion(
  admin,
  {
    workspaceId,
    user,
    from,
    prefix,
    note,
    model,
    prompt,
    file,
    failure,
    // A 3D model's version (server/model3d.js) is a 3D run.
    medium = 'code',
  },
) {
  const id = crypto.randomUUID();
  take(
    await admin.rpc('reserve_generation_credits', {
      job_id: id,
      w: workspaceId,
      p: from?.project_id ?? null,
      u: user.id,
      medium_name: medium,
      model_name: model,
      prompt_text: String(prompt || 'Untitled').slice(0, 4000),
      cost: 0,
    }),
  );
  const fields = {
    submitted_at: new Date().toISOString(),
    provider_request_id: prefix + ':' + id,
    status: 'saving',
  };
  const lineage = {
    ...(from ? { source_asset: from.id } : {}),
    ...(note ? { note: note.slice(0, 200) } : {}),
  };
  const job = await updateJob(admin, id, { ...fields, ...lineage });
  try {
    await saveOutputs(admin, job, [file]);
  } catch (e) {
    await updateJob(admin, id, { status: 'failed', error: failure });
    throw e;
  }
  const asset = take(
    await admin
      .from('assets')
      .select('*')
      .eq('storage_path', `${workspaceId}/${id}/output-0`)
      .maybeSingle(),
  );
  return {
    job: await updateJob(admin, id, { status: 'completed', error: null }),
    asset,
  };
}

// Runs that make a new version of a file (saveVersion's): not a new file made
// from one ('create'), nor an agent's run, which lands where it was asked for.
const VERSION_RUN = /^(design|sync|restore|edit):/;
const versionsFrom = async (admin, workspaceId, assetId) =>
  (
    take(
      await admin
        .from('generation_jobs')
        .select('id,status,created_at,updated_at,provider_request_id')
        .eq('workspace_id', workspaceId)
        .eq('source_asset', assetId)
        .in('status', ['saving', 'completed'])
        .order('created_at', { ascending: false })
        .limit(40),
    ) || []
  ).filter((j) => VERSION_RUN.test(j.provider_request_id || ''));
const fileOfJob = async (admin, workspaceId, jobId) =>
  take(
    await admin
      .from('assets')
      .select('*')
      .eq('storage_path', `${workspaceId}/${jobId}/output-0`)
      .maybeSingle(),
  );
/** The newest version saved on from file `assetId`, following each newest
    finished version, or null when none has been. `runs`: only those runs. */
export async function newestFrom(admin, workspaceId, assetId, runs = null) {
  let found = null;
  for (let at = assetId, i = 0; i < 60; i++) {
    const next = (await versionsFrom(admin, workspaceId, at)).find(
      (j) => j.status === 'completed' && (!runs || runs.has(j.id)),
    );
    const file = next && (await fileOfJob(admin, workspaceId, next.id));
    if (!file || file.archived) break;
    found = file;
    at = file.id;
  }
  return found;
}
const isBefore = (j, job) =>
  j.id !== job.id &&
  (j.created_at < job.created_at ||
    (j.created_at === job.created_at && j.id < job.id));
const nextLook = () => new Promise((r) => setTimeout(r, 300));
/** A version made from file `assetId` a moment before `job`, as far as it has
    gone since, once it's finished; null when `job` is the first. Of two saved
    at once the later one goes on top of the earlier, so one line goes on. */
async function earlierFrom(admin, workspaceId, assetId, job) {
  for (let tries = 0; tries < 5; tries++) {
    const earlier = (await versionsFrom(admin, workspaceId, assetId)).filter(
      (j) => isBefore(j, job),
    );
    if (!earlier.length) return null;
    const done = earlier.at(-1);
    if (done.status === 'completed') {
      const file = await fileOfJob(admin, workspaceId, done.id);
      return file && !file.archived
        ? (await newestFrom(admin, workspaceId, file.id)) || file
        : null;
    }
    await nextLook();
  }
  return null;
}
/* A copy of a node (pasted, on a copied page or canvas) shows the same file as
   its original, and goes its own way from there, so of the versions of a file
   a save goes on top of only those on its own node. */
// How long a version may take to show on its node: its saver hears it's saved,
// then writes the node.
const NODE_CATCHES_UP = 4000;
const justSaved = (j) =>
  Date.now() - Date.parse(j.updated_at || j.created_at) < NODE_CATCHES_UP;
const MOST_LOOKS = 20;
/** What node `nodeId` holds now, read with the caller's token; null when it
    can't be told (gone, or no such node). */
const nodeNow = async (scoped, nodeId) => {
  const row = take(
    await scoped
      .from('canvas_items')
      .select('content,deleted')
      .eq('id', nodeId)
      .maybeSingle(),
  );
  return row && !row.deleted ? row.content : null;
};
/** The runs of the versions node content `c` shows or has shown since file
    `from`: those it lists (only its last few, for a one-file node), and its
    newest and the ones that was saved on from. */
export async function runsOnNode(admin, c, from) {
  const runs = new Set(jobsOf(c));
  const start = from.storage_path.split('/')[1];
  let at = fileOn(c);
  let job = at ? null : c.jobId || null;
  for (let i = 0; i < 60 && at !== from.id && (at || job); i++) {
    job ||= take(
      await admin
        .from('assets')
        .select('storage_path')
        .eq('id', at)
        .maybeSingle(),
    )?.storage_path?.split('/')[1];
    if (!job || job === start) break;
    runs.add(job);
    at = take(
      await admin
        .from('generation_jobs')
        .select('source_asset')
        .eq('id', job)
        .maybeSingle(),
    )?.source_asset;
    job = null;
  }
  return runs;
}
/** newestFrom, of the versions on node `nodeId` (any, without one or when it
    can't be told). One saved this moment gets the moment it takes to show. */
export async function newestOnNode(admin, scoped, workspaceId, from, nodeId) {
  const any = await newestFrom(admin, workspaceId, from.id);
  if (!any || !nodeId) return any;
  for (let looks = 0; looks < MOST_LOOKS; looks++) {
    const c = await nodeNow(scoped, nodeId);
    if (!c) return any;
    const newer = await newestFrom(
      admin,
      workspaceId,
      from.id,
      await runsOnNode(admin, c, from),
    );
    if (newer) return newer;
    if (!(await versionsFrom(admin, workspaceId, from.id)).some(justSaved))
      return null;
    await nextLook();
  }
  return null;
}
/** earlierFrom, of the versions on node `nodeId` (any, without one or when it
    can't be told). */
async function earlierOnNode(admin, scoped, workspaceId, from, job, nodeId) {
  if (!nodeId) return earlierFrom(admin, workspaceId, from.id, job);
  for (let looks = 0; looks < MOST_LOOKS; looks++) {
    const earlier = (await versionsFrom(admin, workspaceId, from.id)).filter(
      (j) => isBefore(j, job),
    );
    if (!earlier.length) return null;
    const c = await nodeNow(scoped, nodeId);
    if (!c) return earlierFrom(admin, workspaceId, from.id, job);
    const runs = await runsOnNode(admin, c, from);
    const done = earlier.findLast(
      (j) => runs.has(j.id) && j.status === 'completed',
    );
    if (done) {
      const file = await fileOfJob(admin, workspaceId, done.id);
      return file && !file.archived
        ? (await newestFrom(admin, workspaceId, file.id, runs)) || file
        : null;
    }
    if (!earlier.some(justSaved)) return null;
    await nextLook();
  }
  return null;
}
const fileText = async (admin, file) =>
  take(await admin.storage.from('library').download(file.storage_path)).text();

async function submitJob(run, job, body, refIds, startCode, admin) {
  if (runsInBackground(run.provider, job.medium, run.model) || run.plan) {
    const {
      model,
      ar,
      res,
      dur,
      quality,
      n,
      rigging,
      motions,
      voice,
      mask,
      pad,
      fit,
      keepDetail,
      effort,
      format,
      context,
      loop,
      influence,
      focus,
      making,
      brief,
      asked,
      history,
      fresh,
      material,
      background,
      look,
      site,
      base,
      part,
      reads,
      taste,
      fileName,
    } = body;
    await startCode({
      jobId: job.id,
      refs: refIds,
      settings: {
        model,
        ar,
        res,
        dur,
        quality,
        n,
        rigging,
        motions,
        voice,
        effort,
        format,
        loop: typeof loop === 'boolean' ? loop : undefined,
        influence: typeof influence === 'number' ? influence : undefined,
        context: body.medium === 'code' ? context : undefined,
        focus: focus || undefined,
        making: making || undefined,
        brief:
          body.medium === 'code' && typeof brief === 'string' && brief.trim()
            ? brief
            : undefined,
        asked: body.medium === 'code' && asked ? asked : undefined,
        history: history?.length ? history : undefined,
        fresh: fresh === true || undefined,
        material: material === true || undefined,
        look: body.medium === 'code' && Array.isArray(look) ? look : undefined,
        site: body.medium === 'code' && site ? site : undefined,
        base: body.medium === 'code' && uuid(base) ? base : undefined,
        part: body.medium === 'code' && part ? part : undefined,
        reads: body.medium === 'code' && reads?.length ? reads : undefined,
        taste: body.medium === 'code' && validTaste(taste) ? taste : undefined,
        mask,
        pad: validPad(pad) ? pad : undefined,
        fit: typeof fit === 'boolean' ? fit : undefined,
        keepDetail: keepDetail === true || undefined,
        background: background === 'transparent' ? background : undefined,
        fileName:
          typeof fileName === 'string' && fileName.trim()
            ? fileName.trim().slice(0, 120)
            : undefined,
      },
    });
    return null;
  }
  // A tool on a wired model: its file prepared here (server/tripoTools.js).
  if (run.provider === 'tripo' && run.tool)
    return toolSubmit(run, { stash: stashFor(admin, job) });
  if (run.provider === 'tripo')
    return run.chain
      ? chainSubmit(run, { stash: stashFor(admin, job) })
      : (await tripo(run.path, 'POST', run.input)).task_id;
  if (run.provider === 'meshy')
    return run.chain
      ? meshyRigSubmit(run, { stash: stashFor(admin, job) })
      : meshySubmit(run.input);
  if (run.provider === 'xai')
    return (await xai(run.path, 'POST', run.input)).request_id;
  if (run.provider === 'meta' && job.medium === 'video')
    return museVideoSubmit(run.input, job.created_by);
  if (run.provider === 'minimax')
    return (await minimax(run.path, 'POST', run.input)).task_id;
  if (run.provider === 'kling')
    return (await kling(run.path, 'POST', run.input)).data.id;
  if (run.provider === 'byteplus')
    return byteplusTaskId(
      (await byteplus(run.path, 'POST', run.input)).id,
      run.input,
      !!run.videoRate,
    );
  if (run.provider === 'bfl') return bflSubmit(run.path, run.input);
  if (run.provider === 'fal') return falSubmit(run.path, run.input);
  if (run.provider === 'heygen') {
    // Avatar V starts with the photo avatar its video is made from: the
    // video's request is kept on the run, before HeyGen is asked for
    // anything, for the poll that asks for it once that's made. Its sound
    // goes to HeyGen now, so each time it's asked for it's the same request.
    if (run.input.video) {
      await sendFiles('https://api.heygen.com/v3/videos', run.input.video);
      await updateJob(admin, job.id, {
        usage: { heygenVideo: run.input.video },
      });
    }
    return heygenSubmit(run.input, job.id);
  }
  if (run.provider === 'ideogram') return ideogramSubmit(run.path, run.input);
  if (run.provider === 'magnific') return magnificSubmit(run.input, run.model);
  return (await provider(run.model, 'POST', run.input)).request_id;
}

/* Runs that outlive their request go on in this process. */
const startInline = (payload) => {
  runBackgroundJob(adminClient(), payload, { again: startInline }).catch((e) =>
    console.error('Background generation could not run', e?.message),
  );
};
const coverInline = (payload) => {
  runCover(adminClient(), payload).catch((e) =>
    console.error('Canvas cover could not run', e?.message),
  );
};
// A node made from what's connected (server/fillFrom.js).
const makeInline = (payload) => {
  runMake(adminClient(), payload).catch((e) =>
    console.error('Make from connected nodes could not run', e?.message),
  );
};
export const chatInline = (payload) => {
  runChat(adminClient(), payload, { startCode: startInline }).catch((e) =>
    console.error('Chat reply could not run', e?.message),
  );
};

// How many nodes, or files, one Empty Trash call deletes.
const TRASH_STEP = 100;
export async function handleStudio(
  request,
  {
    startCode = startInline,
    startCover = coverInline,
    startChat = chatInline,
    startMake = makeInline,
  } = {},
) {
  if (request.method !== 'POST')
    return json({ error: 'Method not allowed' }, 405);
  const token = request.headers
    .get('authorization')
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json({ error: 'Sign in to continue.' }, 401);
  const admin = adminClient();
  const auth = await admin.auth.getUser(token);
  if (auth.error || !auth.data.user)
    return json({ error: 'Your session expired. Please sign in again.' }, 401);
  const user = auth.data.user;
  let body = null;
  try {
    const raw = await request.text();
    // A design's file is the one request bigger than this (designSave, and
    // codeCreate for a new one), up to its own limit, JSON-escaped.
    const big =
      /^\{"action":"(designSave|codeCreate|captions|videoEdit|planEdit|checkScene|agentMedia|agentPlan|agentLook|docSave|docEdit|review|checkTakes|quote|generate|model3dAgent|model3dIdeas|videoSheet|skills|deckIdeas)"/.exec(
        raw,
      )?.[1];
    const most =
      big === 'skills'
        ? SKILLS_BODY_MAX
        : big === 'docSave'
          ? DOC_SAVE_BODY_MAX
          : big === 'docEdit'
            ? DOC_EDIT_BODY_MAX
            : big === 'review' || big === 'checkTakes'
              ? REVIEW_BODY_MAX
              : big === 'quote' || big === 'generate'
                ? RUN_BODY_MAX
                : big === 'agentMedia'
                  ? AGENT_MEDIA_BODY_MAX
                  : big === 'agentPlan'
                    ? AGENT_PLAN_BODY_MAX
                    : big === 'agentLook'
                      ? LOOK_BODY_MAX
                      : big === 'checkScene'
                        ? SCENE_CHECK_BODY_MAX
                        : big === 'model3dAgent'
                          ? MODEL3D_AGENT_BODY_MAX
                          : big === 'model3dIdeas'
                            ? MODEL3D_IDEAS_BODY_MAX
                            : big === 'deckIdeas'
                              ? DECK_IDEAS_BODY_MAX
                              : big === 'videoSheet'
                                ? SHEET_BODY_MAX
                                : big === 'planEdit'
                                  ? PLAN_EDIT_BODY_MAX
                                  : big === 'captions'
                                    ? CAPTIONS_BODY_MAX
                                    : big === 'videoEdit'
                                      ? EDIT_BODY_MAX
                                      : big
                                        ? (big === 'codeCreate' ||
                                          big === 'designSave'
                                            ? ARTBOARD_MAX
                                            : DESIGN_MAX) *
                                            2 +
                                          4096
                                        : 12000;
    if (raw.length > most) return json({ error: 'Request too large.' }, 413);
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: 'Invalid request.' }, 400);
    }
    // Only a design itself gets a bigger limit, whatever the text began with
    // (a repeated "action" key parses as the last one).
    if (
      raw.length > 12000 &&
      !['designSave', 'codeCreate'].includes(body?.action) &&
      // A video edit's caption words, saved (server/captions.js).
      !(
        body?.action === 'captions' &&
        body.op === 'save' &&
        raw.length <= CAPTIONS_BODY_MAX
      ) &&
      // A long video edit's clips, saved (server/videoEdits.js).
      !(
        body?.action === 'videoEdit' &&
        body.op === 'save' &&
        raw.length <= EDIT_BODY_MAX
      ) &&
      // A calendar, and the documents feeding it, for its agent
      // (server/planEdit.js).
      !(body?.action === 'planEdit' && raw.length <= PLAN_EDIT_BODY_MAX) &&
      // A motion scene's frames, for its check (server/sceneCheck.js).
      !(body?.action === 'checkScene' && raw.length <= SCENE_CHECK_BODY_MAX) &&
      // A 3D agent message: the scene and a picture of it (model3d.js).
      !(
        body?.action === 'model3dAgent' && raw.length <= MODEL3D_AGENT_BODY_MAX
      ) &&
      // …and the model and a picture of it, for ideas of what to ask.
      !(
        body?.action === 'model3dIdeas' && raw.length <= MODEL3D_IDEAS_BODY_MAX
      ) &&
      // A deck's words and its slide, for ideas of what to ask the Slides
      // agent (deckChat.js).
      !(body?.action === 'deckIdeas' && raw.length <= DECK_IDEAS_BODY_MAX) &&
      // A video's storyboard, to be kept (server/videoSheet.js).
      !(
        body?.action === 'videoSheet' &&
        body.op === 'save' &&
        raw.length <= SHEET_BODY_MAX
      ) &&
      // A skill's folder or ZIP, uploaded (server/workspaceSkills.js).
      !(
        body?.action === 'skills' &&
        ['preview', 'install'].includes(body.op) &&
        raw.length <= SKILLS_BODY_MAX
      ) &&
      // A Design agent message, read before it's priced (agentMedia.js).
      !(body?.action === 'agentMedia' && raw.length <= AGENT_MEDIA_BODY_MAX) &&
      // …its plan or directions, and a look at what its edit made
      // (agentPlan.js).
      !(body?.action === 'agentPlan' && raw.length <= AGENT_MEDIA_BODY_MAX) &&
      !(body?.action === 'agentLook' && raw.length <= LOOK_BODY_MAX) &&
      // A long document's text, and one Claude rewrites (longDocs.js).
      !(body?.action === 'docSave' && raw.length <= DOC_SAVE_BODY_MAX) &&
      !(body?.action === 'docEdit' && raw.length <= DOC_EDIT_BODY_MAX) &&
      // A review or check reading the documents wired in, and a run
      // reading them beside its prompt.
      !(
        ['review', 'checkTakes'].includes(body?.action) &&
        raw.length <= REVIEW_BODY_MAX
      ) &&
      !(
        ['quote', 'generate'].includes(body?.action) &&
        raw.length <= RUN_BODY_MAX
      )
    )
      return json({ error: 'Request too large.' }, 413);
    if (body?.action === 'keys') {
      if (raw.length > KEYS_BODY_MAX)
        return json({ error: 'Request too large.' }, 413);
      return await providerKeys(body);
    }
    if (body.action === 'rates') {
      // A calculator's exchange rates (server/rates.js), the ECB's of the
      // day.
      const rates = await dayRates();
      return rates
        ? json(rates)
        : json({ error: 'Exchange rates are unavailable right now.' }, 503);
    }
    if (body.action === 'linkTitles') {
      // What a calculator's links call themselves (server/linkPreview.js):
      // public pages only, read as text, a few at a time.
      return json({ titles: await linkTitles(body.urls) });
    }
    // Reads as the caller: their own rights, not the server's.
    const scoped = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY,
      {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    if (body.action === 'capabilities') {
      // What this Fil can make: the providers whose keys are here.
      const on = providers();
      const [role, rate] = await Promise.all([
        body.workspaceId
          ? accessIn(scoped, admin, user, body.workspaceId).then((a) => a.role)
          : null,
        on.magnific ? eurUsd() : null,
      ]);
      const generation = !body.workspaceId || canEdit(role);
      return json({
        generation,
        providers: generation ? on : {},
        // For Magnific's euro price on the Upscale button.
        eurUsd: rate,
        image:
          on.openai ||
          on.ideogram ||
          on.google ||
          on.openrouter ||
          on.higgsfield ||
          on.meta ||
          on.bfl ||
          on.xai ||
          on.byteplus,
        video:
          on.meta ||
          on.xai ||
          on.minimax ||
          on.kling ||
          on.byteplus ||
          on.higgsfield ||
          on.google ||
          on.bfl ||
          on.heygen,
        threeD: on.tripo || on.meshy,
        code: modelsFor('code').some((m) => on[m.provider]),
        audio: on.elevenlabs || on.openai || on.google || on.xai,
        role,
        // The most a chat reply may cost (server/chat.js), with Fil's tools
        // and without, on each Claude the chat may pick.
        chatCost: CHAT_CREDITS,
        chatToolCost: CHAT_TOOL_CREDITS,
        chatPrices: chatPrices(),
        // …on each model the 3D editor's agent may pick.
        agentCost: AGENT_CREDITS,
      });
    }
    if (
      [
        'agentKeys',
        'createAgentKey',
        'revokeAgentKey',
        'setAgentKeyCap',
        'agentRequest',
        'approveAgent',
      ].includes(body.action)
    ) {
      // Agent keys for the MCP server (server/agentKeys.js), and the browser
      // approval that connects an app without one (server/mcpAuth.js): what
      // it asks for, then its one-time code.
      const origin = new URL(request.url).origin;
      try {
        if (body.action === 'agentRequest') {
          const ask = describeAsk(body.request, origin);
          return ask
            ? json(ask)
            : json(
                { error: 'This request expired. Connect again from the app.' },
                400,
              );
        }
        if (body.action === 'approveAgent')
          return json(
            await approveAsk(
              admin,
              user,
              {
                ask: body.request,
                dailyCredits: body.dailyCredits ?? null,
              },
              origin,
            ),
          );
        if (body.action === 'createAgentKey')
          return json(
            await createKey(admin, user.id, {
              name: body.name,
              dailyCredits: body.dailyCredits ?? null,
            }),
          );
        if (body.action === 'revokeAgentKey')
          await revokeKey(admin, user.id, body.id);
        if (body.action === 'setAgentKeyCap')
          await setKeyCap(admin, user.id, body.id, body.dailyCredits ?? null);
        return json(await listKeys(admin, user.id));
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'photo') {
      // A photo the browser couldn't draw (a HEIC in Chrome), drawn again
      // here as the caller (server/photoKeep.js).
      const { keepPhoto } = await import('./photoKeep.js');
      const kept = await keepPhoto(scoped.storage.from('library'), body.path);
      return kept.error ? json({ error: kept.error }, kept.status) : json(kept);
    }
    if (body.action === 'usage') {
      // What runs cost, in Settings › Usage (server/usage.js).
      const { usageOf } = await import('./usage.js');
      return json({ rows: await usageOf(admin, user.id, body) });
    }
    // Where this copy keeps its work, for Settings › About.
    // The local workbench already authenticated the owner above. Reuse
    // Fil's tool validators and workspace access checks without exporting a key.
    if (body.action === 'filChatTools') {
      const { requiresPaidAPI } = await import('../src/backend/macBilling.js');
      const paid = body.billing === 'api';
      if (body.name && !paid && requiresPaidAPI(body.name, body.arguments))
        return json({
          ok: false,
          text: 'Paid tools are off. No charge was made.',
        });
      const { TOOLS } = await import('./mcpTools.js');
      const { inWorkspace, NOTE_TOOLS } = await import('./chatTools.js');
      const { readsFor, READ_TOOLS, SKILL_TOOLS } =
        await import('./agentReads.js');
      const read = [...READ_TOOLS, ...SKILL_TOOLS]
        .filter((t) => !TOOLS.some((x) => x.name === t.name))
        .map((t) => ({
          name: t.name,
          inputSchema: t.input_schema,
          async run(ctx, args) {
            const reader = readsFor({
              admin,
              allowed: [args.url || ''],
              installs: { user, workspaceId: ctx.workspaceId, yes: true },
            });
            const r = await reader.run({ name: t.name, input: args });
            return {
              isError: !!r.is_error,
              content: [{ type: 'text', text: String(r.content) }],
            };
          },
        }));
      const tools = [...TOOLS, ...NOTE_TOOLS, ...read];
      if (!body.name)
        return json({
          tools: tools
            .filter((t) => paid || !requiresPaidAPI(t.name))
            .map(({ name, title, inputSchema }) => ({
              name,
              title,
              required: inputSchema.required || [],
              fields: Object.keys(inputSchema.properties || {}),
            })),
        });
      const { answer, sessionFor } = await import('./mcpProtocol.js');
      if (
        !body.workspaceId ||
        !canEdit((await accessIn(scoped, admin, user, body.workspaceId)).role)
      )
        return json({ error: 'Workspace edit access required.' }, 403);
      const session = sessionFor({ name: 'Fil Mac' });
      const ctx = {
        admin,
        user,
        key: null,
        client: 'Fil Mac',
        workspaceId: body.workspaceId,
        origin: new URL(request.url).origin,
        startCode,
        holds: [],
      };
      const response = await answer(
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: body.name,
            arguments: await inWorkspace(ctx, body.name, body.arguments || {}),
          },
        },
        { tools, session, context: async () => ctx },
      );
      if (response.error) return json({ error: response.error.message }, 400);
      const result = response.result;
      return json({
        ok: !result.isError,
        text: result.content
          .filter((x) => x.type === 'text')
          .map((x) => x.text)
          .join('\n')
          .slice(0, 8000),
      });
    }
    if (body.action === 'about') return json({ folder: process.env.FIL_DATA });
    if (body.action === 'agentNotes') {
      // The notes Claude keeps, in Settings › Agents (server/agentNotes.js).
      const { handleAgentNotes } = await import('./agentNotes.js');
      return await handleAgentNotes(body, { admin, user });
    }
    if (CHAT_ACTIONS.includes(body.action))
      // Chats on a canvas (server/chat.js), answered by Claude.
      return await handleChat(body, {
        admin,
        scoped,
        user,
        may: providers().anthropic,
        startChat,
        startCode,
      });
    if (body.action === 'dataSource') {
      // A list of a site's data kept in step with a sheet, a CSV or a JSON
      // link (server/dataSync.js): read, Sync now, how often.
      const { handleDataSource } = await import('./dataSync.js');
      return await handleDataSource(body, { admin, scoped, user });
    }
    if (body.action === 'emptyTrash') {
      // The whole Trash deleted forever, a part each call (TRASH_STEP nodes,
      // or once they're gone that many files), so no call outlasts the
      // function however big the Trash is. Answers what this call removed, how much is `left`, and whether there's `more` to call for.
      if (!uuid(body.workspaceId))
        return json({ error: 'Invalid workspace.' }, 400);
      const w = body.workspaceId;
      const { data: member } = await admin
        .from('memberships')
        .select('role')
        .eq('workspace_id', w)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!['owner', 'editor'].includes(member?.role))
        return json({ error: 'Editor access is required' }, 403);
      const all = member.role === 'owner';
      // (For the owner, a filter that's true of every node in the Trash.)
      const mine = all
        ? 'deleted.is.true'
        : `deleted_by.eq.${user.id},created_by.eq.${user.id}`;
      const nodeCount = async () => {
        const { count: n, error } = await admin
          .from('canvas_items')
          .select('id', { count: 'exact', head: true })
          .eq('workspace_id', w)
          .eq('deleted', true)
          .not('deleted_at', 'is', null)
          .or(mine);
        return error ? null : n || 0;
      };
      const files = (columns, options) => {
        const q = admin
          .from('assets')
          .select(columns, options)
          .eq('workspace_id', w)
          .eq('archived', true);
        return all ? q : q.eq('created_by', user.id);
      };
      const count = async (of) => {
        const { count: n, error } = await of('id', {
          count: 'exact',
          head: true,
        });
        return error ? null : n || 0;
      };
      const unlink = async (names) => {
        for (let i = 0; i < names.length; i += 1000) {
          const { error } = await admin.storage
            .from('library')
            .remove(names.slice(i, i + 1000));
          if (error)
            console.warn(
              'Could not remove the Trash’s files',
              w,
              error.message,
            );
        }
      };
      const nodesBefore = await nodeCount();
      const filesBefore = (await count(files)) || 0;
      let names = [];
      const picked = nodesBefore
        ? await admin
            .from('canvas_items')
            .select('id')
            .eq('workspace_id', w)
            .eq('deleted', true)
            .not('deleted_at', 'is', null)
            .or(mine)
            .order('deleted_at', { ascending: false })
            .limit(TRASH_STEP)
        : { data: [] };
      if (picked.error) throw new Error(picked.error.message);
      if (picked.data.length) {
        const out = await admin.rpc('delete_canvas_items', {
          w,
          u: user.id,
          ids: picked.data.map((r) => r.id),
        });
        if (out.error && !/PGRST202|42883/.test(out.error.code))
          throw new Error(out.error.message);
        names = out.data || [];
      } else {
        const page = take(await files('id').order('id').limit(TRASH_STEP));
        if (page.length)
          names = take(
            await admin.rpc('delete_files', {
              w,
              u: user.id,
              ids: page.map((r) => r.id),
            }),
          );
      }
      await unlink(names);
      const nodesLeft = nodesBefore ? (await nodeCount()) || 0 : 0;
      const filesLeft = (await count(files)) || 0;
      const gone = {
        nodes: Math.max(0, (nodesBefore || 0) - nodesLeft),
        deleted: Math.max(0, filesBefore - filesLeft),
      };
      // A call that removed nothing ends it, whatever is left (a node the
      // database wouldn't delete), so the browser can't ask forever.
      return json({
        ...gone,
        files: names.length,
        left: nodesLeft + filesLeft,
        more: nodesLeft + filesLeft > 0 && gone.nodes + gone.deleted > 0,
      });
    }
    if (body.action === 'deleteNodes') {
      // Nodes in the Trash deleted forever (`ids`), with the files that went
      // to the Trash with them. The rows go in one transaction, then the
      // stored files.
      if (!uuid(body.workspaceId))
        return json({ error: 'Invalid workspace.' }, 400);
      const ids = Array.isArray(body.ids)
        ? body.ids.filter(uuid).slice(0, 200)
        : [];
      if (!ids.length) return json({ error: 'Choose nodes to delete.' }, 400);
      const binned = () =>
        admin
          .from('canvas_items')
          .select('id', { count: 'exact', head: true })
          .eq('workspace_id', body.workspaceId)
          .not('deleted_at', 'is', null);
      const before = await binned();
      const out = await admin.rpc('delete_canvas_items', {
        w: body.workspaceId,
        u: user.id,
        ids,
      });
      if (out.error) throw new Error(out.error.message);
      const names = out.data || [];
      for (let i = 0; i < names.length; i += 1000) {
        const { error } = await admin.storage
          .from('library')
          .remove(names.slice(i, i + 1000));
        if (error)
          console.warn(
            'Could not remove deleted nodes’ files',
            body.workspaceId,
            error.message,
          );
      }
      return json({
        nodes: Math.max(0, (before.count || 0) - ((await binned()).count || 0)),
        files: names.length,
      });
    }
    if (body.action === 'deleteFiles') {
      // Files in the Trash deleted forever (`ids`), to free up space. The
      // rows go in one transaction, then the stored files and what's beside
      // them, which SQL can't remove.
      if (!uuid(body.workspaceId))
        return json({ error: 'Invalid workspace.' }, 400);
      const ids = Array.isArray(body.ids)
        ? body.ids.filter(uuid).slice(0, 200)
        : [];
      if (!ids.length) return json({ error: 'Choose files to delete.' }, 400);
      const names = take(
        await admin.rpc('delete_files', {
          w: body.workspaceId,
          u: user.id,
          ids,
        }),
      );
      for (let i = 0; i < names.length; i += 1000) {
        const { error } = await admin.storage
          .from('library')
          .remove(names.slice(i, i + 1000));
        if (error)
          console.warn(
            'Could not remove deleted files',
            body.workspaceId,
            error.message,
          );
      }
      return json({ deleted: ids.length, files: names.length, nodes: 0 });
    }
    if (body.action === 'thumbs') {
      // Thumbnails for Tripo models made before thumbnails were saved: Tripo's
      // preview render, fetched again and stored beside each file. The
      // caller's token reads the assets, so RLS proves access; editors only.
      const ids = Array.isArray(body.ids)
        ? body.ids.filter(uuid).slice(0, 20)
        : [];
      if (!ids.length || !providers().tripo) return json({ saved: [] });
      const rows = take(
        await scoped
          .from('assets')
          .select('id,kind,storage_path,workspace_id')
          .in('id', ids),
      );
      const roles = new Map(
        take(
          await scoped
            .from('memberships')
            .select('workspace_id,role')
            .eq('user_id', user.id),
        ).map((m) => [m.workspace_id, m.role]),
      );
      const saved = [];
      for (const row of rows) {
        const role = roles.get(row.workspace_id);
        if (row.kind !== '3d' || !role || role === 'viewer') continue;
        const { data: job } = await admin
          .from('generation_jobs')
          .select('model,status,provider_request_id,workspace_id')
          .eq('id', row.storage_path.split('/')[1])
          .maybeSingle();
        if (
          job?.status !== 'completed' ||
          job.workspace_id !== row.workspace_id ||
          !job.model?.startsWith('tripo/')
        )
          continue;
        const url = await tripoRender(job.provider_request_id).catch(
          () => null,
        );
        if (url && (await saveThumb(admin, row.storage_path, url)))
          saved.push(row.id);
      }
      return json({ saved });
    }
    if (body.action === 'views') {
      // View versions for large 3D files without one (uploads, and models
      // stored before every large one had one), made by the background
      // function. The caller's token reads the assets, so RLS proves access;
      // editors only.
      const ids = Array.isArray(body.ids)
        ? body.ids.filter(uuid).slice(0, MAX_VIEWS)
        : [];
      if (!ids.length) return json({ started: [] });
      const rows = take(
        await scoped
          .from('assets')
          .select('id,kind,workspace_id,archived')
          .in('id', ids),
      );
      const roles = new Map(
        take(
          await scoped
            .from('memberships')
            .select('workspace_id,role')
            .eq('user_id', user.id),
        ).map((m) => [m.workspace_id, m.role]),
      );
      const started = rows
        .filter(
          (r) =>
            r.kind === '3d' &&
            !r.archived &&
            ['owner', 'editor'].includes(roles.get(r.workspace_id)),
        )
        .map((r) => r.id);
      if (started.length) await startCode({ views: started });
      return json({ started }, started.length ? 202 : 200);
    }
    if (body.action === 'vary') {
      // Directions for a multi-image run, written by Claude Sonnet 5.6.
      if (!hasKey('anthropic')) return noKey('anthropic', 'Variation planning');
      const refIds = body.references ?? [];
      const previous = body.previous ?? [];
      if (
        !uuid(body.workspaceId) ||
        typeof body.prompt !== 'string' ||
        !body.prompt.trim() ||
        body.prompt.length > 4000 ||
        !Number.isInteger(body.count) ||
        body.count < 2 ||
        body.count > 4 ||
        !VARY.includes(body.strength) ||
        (body.direction != null &&
          (typeof body.direction !== 'string' ||
            body.direction.length > 200)) ||
        !Array.isArray(refIds) ||
        refIds.length > 16 ||
        !refIds.every(uuid) ||
        !Array.isArray(previous) ||
        previous.length > 12 ||
        !previous.every((d) => typeof d === 'string' && d.length <= 400)
      )
        return json({ error: 'Invalid variation request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const rows = await referenceRows(scoped, body.workspaceId, refIds);
      const refs = await prepareRefs(admin, rows);
      return json(
        await planVariations({
          prompt: body.prompt.trim(),
          medium: String(body.medium || 'image'),
          count: body.count,
          strength: body.strength,
          direction: body.direction?.trim() || '',
          previous: previous.map((d) => d.trim()).filter(Boolean),
          images: refs.images || [],
          transparent: body.transparent === true,
        }),
      );
    }
    if (body.action === 'imageIdeas') {
      // Prompts for a new picture in a page's image (the Design tab's
      // Regenerate), each another subject for its spot, written by Claude
      // Sonnet 5.6 from what it shows now and the words around it.
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Thinking up prompts');
      const refIds = body.references ?? [];
      const previous = body.previous ?? [];
      const prompt =
        typeof body.prompt === 'string' ? body.prompt.trim() : null;
      if (
        !uuid(body.workspaceId) ||
        prompt == null ||
        prompt.length > 4000 ||
        !Number.isInteger(body.count) ||
        body.count < 1 ||
        body.count > MAX_IDEAS ||
        !Array.isArray(refIds) ||
        refIds.length > 1 ||
        !refIds.every(uuid) ||
        // Something to go by: what it shows, or the picture.
        (!prompt && !refIds.length) ||
        !Array.isArray(previous) ||
        previous.length > 12 ||
        !previous.every((d) => typeof d === 'string' && d.length <= 400) ||
        (body.transparent != null && typeof body.transparent !== 'boolean') ||
        // The words around it on the page.
        (body.context != null &&
          (typeof body.context !== 'string' || body.context.length > 1000))
      )
        return json({ error: 'Invalid ideas request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const rows = await referenceRows(scoped, body.workspaceId, refIds);
      const refs = await prepareRefs(admin, rows);
      return json(
        await suggestPrompts({
          prompt,
          count: body.count,
          previous: previous.map((d) => d.trim()).filter(Boolean),
          images: refs.images || [],
          transparent: body.transparent === true,
          context: body.context?.trim() || '',
        }),
      );
    }
    if (body.action === 'tasteDraft') {
      // Sonnet's quick draft of a new site for its taste picker, a part at a
      // time (tasteDraft.js).
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Drafting with Claude');
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !DRAFT_PARTS.includes(body.part) ||
        typeof body.brief !== 'string' ||
        !body.brief.trim() ||
        body.brief.length > DRAFT_BRIEF_MAX
      )
        return json({ error: 'Invalid draft request.' }, 400);
      if (body.part === 'picture' && !hasKey('byteplus'))
        return noKey('byteplus', 'Drawing a picture');
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      // The hero's photograph, drawn by Seedream 5 Flash (about 2¢) and
      // kept in the workspace's library, so the run can make it the hero: its id, and a link to
      // show it in the picker for a day.
      const drawPicture = async (prompt, alt) => {
        const model = modelFor('image', PICTURE_MODEL.id);
        const { input } = generationInput(
          {
            medium: 'image',
            model: PICTURE_MODEL.id,
            prompt,
            n: 1,
            ar: PICTURE_MODEL.ar,
            res: PICTURE_MODEL.res,
          },
          { images: [] },
        );
        const { files, usage } = await seedreamRun(input);
        helperCost('site-picture', { model: model?.endpoint, usd: usage?.usd });
        const media = files[0].data
          ? { body: files[0].data }
          : await limitedMedia(files[0].url, 'image');
        const jpg = await sharp(media.body)
          .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 84, mozjpeg: true })
          .toBuffer();
        const path = `${body.workspaceId}/${crypto.randomUUID()}/hero.jpg`;
        take(
          await admin.storage
            .from('library')
            .upload(path, jpg, { contentType: 'image/jpeg', upsert: false }),
        );
        const row = take(
          await insertAsset(
            admin,
            {
              workspace_id: body.workspaceId,
              project_id: null,
              created_by: user.id,
              name: (alt || 'Hero picture').slice(0, 120),
              kind: 'image',
              storage_path: path,
              mime_type: 'image/jpeg',
              size_bytes: jpg.length,
              prompt,
              model: model?.endpoint || PICTURE_MODEL.id,
            },
            { select: 'id' },
          ),
        );
        const signed = take(
          await admin.storage.from('library').createSignedUrl(path, 86400),
        );
        return { id: row.id, url: signed.signedUrl };
      };
      try {
        return json(
          await draftPart({
            part: body.part,
            brief: body.brief,
            ...(body.part === 'picture' ? { draw: drawPicture } : {}),
          }),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'quickWords') {
      // Quick words in the Design tab (server/quickWords.js): a text rewritten,
      // or a picture's alt text.
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Writing with Claude');
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !validQuickWords(body) ||
        (body.way === 'alt' && !uuid(body.assetId))
      )
        return json({ error: 'Invalid words request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The caller's token reads the row, so RLS proves access.
      const rows =
        body.way === 'alt'
          ? await referenceRows(scoped, body.workspaceId, [body.assetId])
          : [];
      if (
        body.way === 'alt' &&
        (rows[0].kind !== 'image' || isSvgAsset(rows[0]))
      )
        return json({ error: 'Choose a picture to describe.' }, 400);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      try {
        if (body.way === 'alt') {
          const refs = await prepareRefs(admin, rows);
          return json(
            await altWords({ url: refs.images[0], around: body.around || '' }),
          );
        }
        if (body.way === 'spell')
          return json(await spellWords({ text: body.text }));
        return json(
          await rewriteWords({
            way: body.way,
            html: body.html,
            text: body.text,
            tag: body.tag || '',
            around: body.around || '',
          }),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'splitGear') {
      // A character picture split for 3D into its body and its gear
      // (gearSplit.js): Claude Sonnet 5.6 writes the body's T-pose
      // turnaround and each piece's prompt, and where each is worn, for the
      // canvas to lay out as nodes (gearPlan.js gearGraph). The
      // runs it lays out are priced when they're made.
      if (!hasKey('anthropic')) return noKey('anthropic', 'Splitting gear');
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.assetId) ||
        prompt.length > 2000 ||
        name.length > 120
      )
        return json({ error: 'Invalid split request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The caller's token reads the row, so RLS proves access.
      const [a] = await referenceRows(scoped, body.workspaceId, [body.assetId]);
      if (
        a.kind !== 'image' ||
        isSvgAsset(a) ||
        a.size_bytes > 20 * 1024 * 1024
      )
        return json(
          { error: 'Choose a picture of a character to split.' },
          400,
        );
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const image = Buffer.from(
        await take(
          await admin.storage.from('library').download(a.storage_path),
        ).arrayBuffer(),
      );
      try {
        return json(await planGear({ image, prompt, name }));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'pictureText') {
      // The lines of text in a picture, for the Edit text tool (pictureText.js):
      // read by Claude Sonnet 5.6. The run that changes them is priced when
      // it's made.
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Reading a picture’s words');
      if (!uuid(body.workspaceId) || !uuid(body.assetId))
        return json({ error: 'Invalid picture.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The caller's token reads the row, so RLS proves access.
      const [a] = await referenceRows(scoped, body.workspaceId, [body.assetId]);
      if (
        a.kind !== 'image' ||
        isSvgAsset(a) ||
        a.size_bytes > 20 * 1024 * 1024
      )
        return json({ error: 'Choose a picture to read.' }, 400);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const image = Buffer.from(
        await take(
          await admin.storage.from('library').download(a.storage_path),
        ).arrayBuffer(),
      );
      try {
        return json(await readPictureText({ image }));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'webSize') {
      // A picture the Design tab's agent just made for a page, saved at the
      // size its spot needs (server/webSize.js), before it goes in. Only the
      // person's own run of the last hour: nothing else shows it yet.
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.assetId) ||
        !Object.hasOwn(WEB_SIZES, body.size)
      )
        return json({ error: 'Invalid picture.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      const a = take(
        await admin
          .from('assets')
          .select(
            'id,workspace_id,kind,storage_path,mime_type,size_bytes,archived,created_by,created_at',
          )
          .eq('id', body.assetId)
          .maybeSingle(),
      );
      if (
        !a ||
        a.archived ||
        a.workspace_id !== body.workspaceId ||
        a.kind !== 'image' ||
        isSvgAsset(a) ||
        a.created_by !== user.id ||
        !/\/output-\d+$/.test(a.storage_path) ||
        Date.now() - new Date(a.created_at).getTime() > 3600e3
      )
        return json({ error: 'That picture can’t be resized here.' }, 400);
      const file = Buffer.from(
        await take(
          await admin.storage.from('library').download(a.storage_path),
        ).arrayBuffer(),
      );
      const web = await webPicture(file, WEB_SIZES[body.size]);
      if (!web) return json({ kept: true, size: a.size_bytes });
      take(
        await admin.storage.from('library').upload(a.storage_path, web.body, {
          contentType: web.mime,
          upsert: true,
        }),
      );
      take(
        await admin
          .from('assets')
          .update({ mime_type: web.mime, size_bytes: web.body.length })
          .eq('id', a.id),
      );
      return json({
        kept: false,
        mime: web.mime,
        size: web.body.length,
        width: web.width,
        height: web.height,
      });
    }
    if (body.action === 'agentMedia') {
      // The pictures and videos a Design-tab agent request needs, planned
      // by Claude Sonnet 5.6 before it's priced and asked (agentMedia.js).
      if (!hasKey('anthropic')) return noKey('anthropic', 'Planning');
      const pictures = body.pictures ?? [];
      const attached = body.attached ?? [];
      const thread = body.thread ?? [];
      const history = body.history ?? [];
      const short = (v, n) =>
        v == null || (typeof v === 'string' && v.length <= n);
      if (
        !uuid(body.workspaceId) ||
        typeof body.prompt !== 'string' ||
        !body.prompt.trim() ||
        body.prompt.length > 4000 ||
        !short(body.focus, MAX_FOCUS) ||
        !short(body.title, 200) ||
        !short(body.look, 400) ||
        !Array.isArray(history) ||
        history.length > MAX_HISTORY ||
        !history.every(
          (h) => typeof h === 'string' && h.length <= MAX_HISTORY_ITEM,
        ) ||
        !Array.isArray(pictures) ||
        pictures.length > MAX_AGENT_PICTURES ||
        !pictures.every(
          (p) =>
            p &&
            typeof p === 'object' &&
            ['img', 'video'].includes(p.tag) &&
            short(p.alt, 300) &&
            short(p.heading, 160) &&
            short(p.ar, 8) &&
            ['empty', 'asset', 'external', 'data'].includes(p.kind) &&
            ['clear', 'free', 'hidden', 'selected'].every(
              (k) => p[k] == null || typeof p[k] === 'boolean',
            ),
        ) ||
        !Array.isArray(attached) ||
        attached.length > MAX_AGENT_ATTACHED ||
        !attached.every(
          (a) =>
            a &&
            typeof a === 'object' &&
            short(a.name, 80) &&
            short(a.about, 300),
        ) ||
        // The conversation so far and the page's outline, to answer a
        // question from; `answer` false plans it as a change.
        !Array.isArray(thread) ||
        thread.length > MAX_AGENT_THREAD ||
        !thread.every(
          (t) =>
            t &&
            typeof t === 'object' &&
            typeof t.asked === 'string' &&
            short(t.asked, MAX_THREAD_ASKED) &&
            short(t.did, MAX_THREAD_SAID) &&
            short(t.said, MAX_THREAD_SAID) &&
            (t.kind == null || ['edit', 'answer'].includes(t.kind)),
        ) ||
        !short(body.outline, MAX_AGENT_OUTLINE) ||
        !(body.answer == null || typeof body.answer === 'boolean') ||
        // Whether a new page of the site can be made from the file, and
        // the names of the pages it has.
        !(body.newPage == null || typeof body.newPage === 'boolean') ||
        !(
          body.pages == null ||
          (Array.isArray(body.pages) &&
            body.pages.length <= MAX_AGENT_PAGES &&
            body.pages.every(
              (n) => typeof n === 'string' && n.length <= MAX_PAGE_NAME,
            ))
        ) ||
        // Which of them is the home page, and which is this one.
        !short(body.home, MAX_PAGE_NAME) ||
        !short(body.here, MAX_PAGE_NAME) ||
        // A page too long to send whole: its parts, for the plan to say
        // which one a change is about.
        !(
          body.parts == null ||
          (Array.isArray(body.parts) &&
            body.parts.length <= MAX_AGENT_PARTS &&
            body.parts.every(
              (n) => typeof n === 'string' && n.length <= MAX_PART_LABEL,
            ))
        ) ||
        // The site's state, when its settings can be changed from the file
        // (design/siteAgent.js siteBrief).
        !short(body.site, MAX_AGENT_SITE) ||
        // Whether the editor can send it to Claude working with Fil's
        // tools (server/designChat.js).
        !(body.work == null || typeof body.work === 'boolean')
      )
        return json({ error: 'Invalid plan request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      // The workspace's skills turned on, which it reads when a request
      // needs one (server/workspaceSkills.js).
      const skills = (
        await agentSkills(admin, body.workspaceId).catch(() => [])
      ).filter((s) => s.enabled);
      return json(
        await planAgentMedia({
          skills,
          admin,
          installs: { user, workspaceId: body.workspaceId },
          prompt: body.prompt.trim(),
          focus: body.focus?.trim() || '',
          history: history.map((h) => h.trim()).filter(Boolean),
          title: body.title?.trim() || '',
          look: body.look?.trim() || '',
          pictures,
          attached,
          thread: thread
            .map((t) => ({
              asked: t.asked.trim(),
              ...(t.did?.trim() ? { did: t.did.trim() } : {}),
              ...(t.said?.trim() ? { said: t.said.trim() } : {}),
              ...(t.kind ? { kind: t.kind } : {}),
            }))
            .filter((t) => t.asked),
          outline: body.outline?.trim() || '',
          answer: body.answer !== false,
          newPage: body.newPage === true,
          pages: (body.pages || [])
            .map((n) => n.replace(/\s+/g, ' ').trim())
            .filter(Boolean),
          home: body.home?.replace(/\s+/g, ' ').trim() || '',
          here: body.here?.replace(/\s+/g, ' ').trim() || '',
          ...(body.parts?.length
            ? { parts: body.parts.map((n) => n.replace(/\s+/g, ' ').trim()) }
            : {}),
          ...(body.site?.trim() ? { site: body.site.trim() } : {}),
          work: body.work === true,
        }),
      );
    }
    if (body.action === 'agentPlan' || body.action === 'agentLook') {
      // A Design agent's plan of a change (plan mode), the directions it
      // compares (variations), and a look at what an edit made, each read
      // by Claude Sonnet 5.6 (agentPlan.js).
      if (!hasKey('anthropic')) return noKey('anthropic', 'Checking a result');
      const short = (v, n) =>
        v == null || (typeof v === 'string' && v.length <= n);
      const thread = body.thread ?? [];
      const look = body.action === 'agentLook';
      const shots = body.shots ?? [];
      if (
        !uuid(body.workspaceId) ||
        typeof body.prompt !== 'string' ||
        !body.prompt.trim() ||
        body.prompt.length > 4000 ||
        !short(body.focus, MAX_FOCUS) ||
        (look
          ? !short(body.brief, MAX_PLAN) ||
            !short(body.did, 1500) ||
            !Array.isArray(shots) ||
            !shots.length ||
            shots.length > LOOK_SHOTS_MOST ||
            !shots.every(
              (x) =>
                x &&
                typeof x === 'object' &&
                short(x.label, 60) &&
                typeof x.data === 'string' &&
                x.data.length <= LOOK_SHOT_MAX &&
                /^\/9j\//.test(x.data),
            )
          : !['plan', 'directions'].includes(body.op) ||
            (body.op === 'directions' &&
              !(
                Number.isInteger(body.n) &&
                body.n >= MIN_DIRECTIONS &&
                body.n <= MAX_DIRECTIONS
              )) ||
            !short(body.title, 200) ||
            !short(body.look, 400) ||
            !short(body.outline, MAX_AGENT_OUTLINE) ||
            !short(body.making, MAX_MAKING) ||
            // What it read for the request (agentMedia's reads).
            !(body.reads == null || validReads(body.reads)) ||
            !Array.isArray(thread) ||
            thread.length > MAX_AGENT_THREAD ||
            !thread.every(
              (t) =>
                t &&
                typeof t === 'object' &&
                typeof t.asked === 'string' &&
                short(t.asked, MAX_THREAD_ASKED) &&
                short(t.did, MAX_THREAD_SAID) &&
                short(t.said, MAX_THREAD_SAID) &&
                (t.kind == null || ['edit', 'answer'].includes(t.kind)),
            ))
      )
        return json(
          { error: look ? 'Invalid check request.' : 'Invalid plan request.' },
          400,
        );
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: look ? 'agentLook' : 'agentPlan',
        }),
      );
      const prompt = body.prompt.trim();
      const focus = body.focus?.trim() || '';
      // A whole page reviewed (Design's Review this page): changes nothing.
      if (look && body.op === 'review') {
        const title = String(body.title || '').slice(0, 200);
        const outline = String(body.outline || '').slice(0, 8000);
        const names = Array.isArray(body.names)
          ? body.names
              .filter((n) => typeof n === 'string')
              .slice(0, 120)
              .map((n) => n.slice(0, 80))
          : [];
        const seen = shots.map((x) => ({
          label: x.label?.trim() || 'The page',
          data: x.data,
        }));
        return json(await reviewPage({ title, outline, names, shots: seen }));
      }
      if (look)
        return json(
          await lookAtEdit({
            prompt,
            focus,
            plan: body.brief?.trim() || '',
            did: body.did?.trim() || '',
            shots: shots.map((x) => ({
              label: x.label?.trim() || 'The page',
              data: x.data,
            })),
          }),
        );
      const page = {
        prompt,
        focus,
        title: body.title?.trim() || '',
        look: body.look?.trim() || '',
        outline: body.outline?.trim() || '',
        making: body.making?.trim() || '',
        thread: thread
          .map((t) => ({
            asked: t.asked.trim(),
            ...(t.did?.trim() ? { did: t.did.trim() } : {}),
            ...(t.said?.trim() ? { said: t.said.trim() } : {}),
          }))
          .filter((t) => t.asked),
        reads: body.reads || [],
      };
      return json(
        body.op === 'directions'
          ? { directions: await agentDirections({ ...page, n: body.n }) }
          : await writeAgentPlan(page),
      );
    }
    if (body.action === 'plan') {
      // Auto: the generation nodes a prompt becomes, planned by Claude
      // Sonnet 5.6 and confirmed on the canvas before anything runs.
      const on = providers();
      if (!on.anthropic)
        return json({ error: 'Planning is not available.' }, 403);
      if (
        !uuid(body.workspaceId) ||
        typeof body.prompt !== 'string' ||
        !body.prompt.trim() ||
        body.prompt.length > 4000 ||
        // What is attached to the prompt, as counts, and the videos and
        // code files among it that the prompt may ask to change.
        !(
          body.references == null ||
          (typeof body.references === 'object' &&
            !Array.isArray(body.references) &&
            ['images', 'videos', 'docs'].every(
              (k) =>
                body.references[k] == null ||
                (Number.isInteger(body.references[k]) &&
                  body.references[k] >= 0 &&
                  body.references[k] <= 16),
            ) &&
            planSources(body.references.sources))
        ) ||
        // The Prompt node it's for, to keep the plan in the canvas's chat.
        !(body.nodeId == null || uuid(body.nodeId)) ||
        // The pages attached, which the plan reads an outline of.
        !(
          body.pages == null ||
          (Array.isArray(body.pages) &&
            body.pages.length <= 4 &&
            body.pages.every(uuid))
        )
      )
        return json({ error: 'Invalid plan request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      // Only kinds this server can generate, and the sounds its audio
      // models make.
      const { kinds, sounds } = planKinds(on);
      const plan = await planNodes({
        prompt: body.prompt.trim(),
        kinds,
        sounds,
        pages: body.pages?.length
          ? await pageOutlines(scoped, admin, body.workspaceId, body.pages)
          : [],
        references: body.references
          ? {
              ...body.references,
              sources: planSources(body.references.sources),
            }
          : undefined,
      });
      // The plan joins the canvas's history chat, made or not; a plan that
      // can't be kept there is still the plan.
      let chatMessage = null;
      if (body.nodeId && uuid(body.canvasId))
        chatMessage = await logCanvasPlan(admin, {
          workspaceId: body.workspaceId,
          canvasId: body.canvasId,
          promptId: body.nodeId,
          user,
          text: body.prompt.trim(),
          plan,
        }).catch((e) => {
          console.warn('Plan not kept in the chat', e?.message);
          return null;
        });
      return json({ ...plan, chatMessage });
    }
    if (body.action === 'docEdit') {
      // Ask Claude on a Markdown document (server/docEdit.js): rewritten or
      // added to as asked.
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Editing with Claude');
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !(body.nodeId == null || uuid(body.nodeId)) ||
        !validDocEdit(body)
      )
        return json({ error: 'Invalid document request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: 'docEdit',
        }),
      );
      try {
        return json(
          await editDoc({
            name: body.name || '',
            text: body.text,
            mode: body.mode,
            instruction: body.instruction || '',
            feeds: body.feeds || [],
          }),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (['postProfile', 'postQuote'].includes(body.action)) {
      // Who a social post is posted as, from an X profile, or a post on X it
      // quotes, from its link (server/postProfile.js).
      const profile = body.action === 'postProfile';
      const given = profile ? body.handle : body.link;
      if (
        !uuid(body.workspaceId) ||
        typeof given !== 'string' ||
        given.length > 500
      )
        return json(
          {
            error: profile
              ? 'Invalid profile request.'
              : 'Invalid quote request.',
          },
          400,
        );
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      try {
        return json(await (profile ? xProfile : xPost)(given));
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'postSuggest') {
      // Claude's hashtags or rewrites for one item of a social post
      // (server/postSuggest.js), offered in its full view to accept or
      // dismiss.
      if (!hasKey('anthropic')) return noKey('anthropic', 'Suggesting changes');
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !(body.nodeId == null || uuid(body.nodeId)) ||
        !validPostSuggest(body)
      )
        return json({ error: 'Invalid post request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: 'postSuggest',
        }),
      );
      try {
        return json(
          await suggestPost({
            mode: body.mode,
            platform: body.platform,
            index: body.index ?? 0,
            text: body.text,
            title: body.title || '',
            thread: body.thread || [],
            instruction: body.instruction || '',
          }),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'suggestKind') {
      // As a node's prompt is written, which kind of node makes what it asks
      // for (server/kindSuggest.js), offered on the node to switch to.
      const on = providers();
      if (!on.anthropic)
        return json(
          { error: 'Suggestions from Claude are not available.' },
          403,
        );
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !validKindSuggest(body)
      )
        return json({ error: 'Invalid suggestion request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: 'suggestKind',
        }),
      );
      try {
        return json(
          await suggestKind(
            {
              text: body.text,
              kind: body.kind,
              format: body.format || null,
              references: body.references || {},
            },
            planKinds(on).kinds,
          ),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'fillFrom') {
      // A table, calculator or document filled from the nodes wired into it
      // (server/fillFrom.js), as its Generate asks: a run of its own, as a
      // page is, priced at up to FILL_CREDITS and settled at what Claude
      // used. Claude writes it in the background.
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Making it with Claude');
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.canvasId) ||
        !validMakeFrom(body)
      )
        return json({ error: 'Invalid request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The service role reads the canvas's files for Claude, so only on one
      // of the workspace's canvases.
      const board = take(
        await admin
          .from('canvases')
          .select('workspace_id,deleted_at')
          .eq('id', body.canvasId)
          .maybeSingle(),
      );
      if (!board || board.deleted_at || board.workspace_id !== body.workspaceId)
        return json({ error: 'Invalid request.' }, 400);
      const job = crypto.randomUUID();
      const reserved = await admin.rpc('reserve_paid_generation', {
        job_id: job,
        w: body.workspaceId,
        p: null,
        u: user.id,
        medium_name: 'code',
        model_name: FILL_MODEL,
        prompt_text:
          String(body.ask || '').trim() ||
          `A ${{ table: 'table', calc: 'calculator', md: 'document', txt: 'document' }[body.kind]} from what’s connected`,
        cost: FILL_CREDITS,
        source: 'personal',
        fingerprint: `fill:${job}`,
      });
      take(reserved);
      await updateJob(admin, job, {
        status: 'in_progress',
        provider_request_id: `anthropic:${job}`,
        submitted_at: new Date().toISOString(),
      });
      await admin
        .from('generation_jobs')
        .update({ canvas_id: body.canvasId })
        .eq('id', job)
        .then(() => {});
      try {
        await startMake({
          user: user.id,
          workspace: body.workspaceId,
          canvas: body.canvasId,
          node: body.nodeId,
          kind: body.kind,
          from: body.from,
          job,
          ask: body.ask || '',
        });
      } catch (e) {
        await updateJob(admin, job, {
          status: 'failed',
          error: 'Making it did not start.',
        }).catch(() => {});
        throw e;
      }
      return json({ started: true, job });
    }
    if (body.action === 'planEdit') {
      // A calendar's, task list's or board's agent (server/planEdit.js): what
      // someone asks added or fixed, as changes its full view makes.
      if (!hasKey('anthropic')) return noKey('anthropic', 'The agent');
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !(body.nodeId == null || uuid(body.nodeId)) ||
        !validPlanEdit(body)
      )
        return json(
          {
            error:
              body?.kind === 'tasks'
                ? 'Invalid task list request.'
                : body?.kind === 'kanban'
                  ? 'Invalid board request.'
                  : 'Invalid calendar request.',
          },
          400,
        );
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: 'planEdit',
        }),
      );
      try {
        return json(
          await editPlan({
            kind: body.kind,
            text: body.text,
            instruction: body.instruction,
            today: body.today,
            zone: body.zone || null,
            docs: (body.docs || []).map((d) => ({
              id: d.id,
              name: d.name || '',
              text: d.text || '',
            })),
          }),
        );
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'fetchLink') {
      // A link pasted on the canvas whose site doesn't let the browser
      // fetch it (server/fetchLink.js). Editors only, so the server is no
      // open proxy.
      if (
        !uuid(body.workspaceId) ||
        typeof body.url !== 'string' ||
        body.url.length > 2048
      )
        return json({ error: 'Invalid link.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      try {
        const got = await fetchLink(body.url);
        return json({
          name: got.name,
          type: got.type,
          url: got.url,
          attachment: got.attachment,
          frameable: got.frameable,
          data: got.body.toString('base64'),
        });
      } catch (e) {
        if (e.safe) return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'pageImagePrompts') {
      // Prompts for the pictures a page shows, written by Claude Sonnet 5.6
      // (server/pageImagePlan.js).
      if (!hasKey('anthropic'))
        return noKey('anthropic', 'Writing image prompts');
      const list = body.images;
      const text = (v, max) => typeof v === 'string' && v.length <= max;
      if (
        !uuid(body.workspaceId) ||
        !text(body.title ?? '', 200) ||
        !Array.isArray(body.colours ?? []) ||
        (body.colours ?? []).length > 8 ||
        !(body.colours ?? []).every((c) => /^#[0-9a-f]{6}$/i.test(c)) ||
        !Array.isArray(list) ||
        !list.length ||
        list.length > MAX_PAGE_IMAGES ||
        !list.every(
          (x) =>
            Number.isInteger(x?.index) &&
            x.index >= 0 &&
            x.index < 200 &&
            text(x.alt ?? '', 300) &&
            text(x.heading ?? '', 120) &&
            text(x.next ?? '', 200) &&
            ['empty', 'asset', 'external', 'data'].includes(x.kind),
        )
      )
        return json({ error: 'Invalid image request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      return json(
        await planImagePrompts({
          title: body.title || '',
          colours: body.colours || [],
          images: list.map((x) => ({
            index: x.index,
            alt: x.alt || '',
            heading: x.heading || '',
            next: x.next || '',
            kind: x.kind,
          })),
        }),
      );
    }
    if (body.action === 'pageEdit') {
      // A new version of a page with some of its pictures replaced: library
      // images by address. No model runs, so it costs nothing; it is saved as a finished page job so it joins
      // the node's versions (see editPage in src/backend/Workspace.jsx).
      const reps = body.replacements;
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.pageId) ||
        !Array.isArray(reps) ||
        !reps.length ||
        reps.length > MAX_PAGE_IMAGES ||
        !reps.every(
          (r) =>
            Number.isInteger(r?.index) &&
            r.index >= 0 &&
            r.index < 200 &&
            typeof r.src === 'string' &&
            /^facet:asset\/[0-9a-f-]{36}$/.test(r.src),
        )
      )
        return json({ error: 'Invalid page edit.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The caller's token reads the page and the pictures, so RLS proves
      // access; all of them in this workspace.
      const page = take(
        await scoped
          .from('assets')
          .select(
            'id,kind,name,prompt,storage_path,workspace_id,archived,size_bytes',
          )
          .eq('id', body.pageId)
          .maybeSingle(),
      );
      if (
        !page ||
        page.kind !== 'code' ||
        page.archived ||
        page.workspace_id !== body.workspaceId ||
        page.size_bytes > 400 * 1024
      )
        return json({ error: 'That page can’t be edited.' }, 400);
      const ids = [
        ...new Set(
          reps
            .map((r) => r.src.match(/^facet:asset\/(.+)$/)?.[1])
            .filter(Boolean),
        ),
      ];
      if (ids.length) {
        const rows = take(
          await scoped
            .from('assets')
            .select('id,kind,workspace_id,archived')
            .in('id', ids),
        );
        if (
          rows.length !== ids.length ||
          rows.some(
            (r) =>
              r.kind !== 'image' ||
              r.archived ||
              r.workspace_id !== body.workspaceId,
          )
        )
          return json(
            { error: 'Pictures must be images in this workspace.' },
            400,
          );
      }
      const html = await take(
        await admin.storage.from('library').download(page.storage_path),
      ).text();
      const count = pageImages(html).length;
      if (reps.some((r) => r.index >= count))
        return json({ error: 'That picture isn’t in the page any more.' }, 400);
      // The run that made the page, for its model and prompt.
      const made = take(
        await admin
          .from('generation_jobs')
          .select('model,prompt,workspace_id')
          .eq('id', page.storage_path.split('/')[1] || '')
          .maybeSingle(),
      );
      const own = made?.workspace_id === body.workspaceId;
      const { job } = await saveVersion(admin, {
        workspaceId: body.workspaceId,
        user,
        from: page,
        prefix: 'edit',
        model: own ? made.model : 'edit/page',
        prompt: (own && made.prompt) || page.prompt || page.name,
        file: { text: replacePageImages(html, reps) },
        failure: 'The page couldn’t be saved. Try again.',
      });
      return json({ job });
    }
    if (body.action === 'docSave') {
      // A long document's text (src/backend/longDocs.js) saved as its file:
      // a free version of the file it had (`from`), or its first. The
      // canvas then keeps the opening of it and the file's id on the node.
      if (
        !uuid(body.workspaceId) ||
        !(body.canvasId == null || uuid(body.canvasId)) ||
        !(body.from == null || uuid(body.from)) ||
        !DOC_KINDS.includes(body.kind) ||
        typeof body.name !== 'string' ||
        !body.name.trim() ||
        body.name.length > 120 ||
        typeof body.text !== 'string' ||
        !body.text.trim()
      )
        return json({ error: 'Invalid document.' }, 400);
      if (Buffer.byteLength(body.text, 'utf8') > DOC_BYTES)
        return json(
          { error: 'Fil edits documents up to 2 MB. Shorten it to save.' },
          400,
        );
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      try {
        const asset = await saveDocFile(admin, scoped, {
          workspaceId: body.workspaceId,
          user,
          from: body.from ?? null,
          name: body.name,
          kind: body.kind,
          text: body.text,
        });
        return json({ asset });
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'codeCreate') {
      // A new page or design system made in the studio, not by a model: a
      // blank page from a system, a page duplicated, a system imported or
      // read from a page, or an empty Kanban board. Saved as a finished run;
      // the studio puts its node on the canvas. `from` is the file it was
      // made from, when there is one (its history).
      const kind = body.kind,
        text = body.text;
      // Site data comes as JSON, CSV or SQL (src/backend/siteData.js); a
      // calendar, task list or board as its own JSON (plans.js).
      const dataMime =
        kind === 'data'
          ? DATA_MIMES[body.format]
          : kind === 'plan'
            ? PLAN_MIMES[body.format]
            : null;
      if (
        !uuid(body.workspaceId) ||
        !['page', 'system', 'data', 'plan'].includes(kind) ||
        ((kind === 'data' || kind === 'plan') && !dataMime) ||
        !['new', 'import', 'duplicate', 'extract'].includes(body.reason) ||
        typeof body.name !== 'string' ||
        !body.name.trim() ||
        body.name.length > 120 ||
        (body.note != null &&
          (typeof body.note !== 'string' ||
            !body.note.trim() ||
            body.note.length > 120)) ||
        (body.from != null && !uuid(body.from)) ||
        typeof text !== 'string'
      )
        return json({ error: 'Invalid file.' }, 400);
      if (
        Buffer.byteLength(text, 'utf8') >
        (kind === 'system'
          ? SYSTEM_MAX
          : kind === 'data'
            ? DATA_MAX
            : kind === 'plan'
              ? PLAN_MAX
              : pageLimit(text))
      )
        return json(
          {
            error:
              kind === 'system'
                ? 'A design system can be up to 400 KB.'
                : kind === 'data'
                  ? 'Site data can be up to 2 MB.'
                  : kind === 'plan'
                    ? planProblem(text, body.format)
                    : pageLimit(text) === ARTBOARD_MAX
                      ? 'A Pen artboard can be up to 8 MB.'
                      : 'A page can be up to 2 MB.',
          },
          400,
        );
      if (kind === 'data' || kind === 'plan') {
        const why =
          kind === 'plan'
            ? planProblem(text, body.format)
            : dataProblem(text, body.format);
        if (why) return json({ error: why }, 400);
      } else {
        if (!/^\s*(<!--[\s\S]*?-->\s*)*(<!doctype html|<html[\s>])/i.test(text))
          return json({ error: 'That isn’t an HTML document.' }, 400);
        if ((kind === 'system') !== isSystemText(text))
          return json(
            {
              error:
                kind === 'system'
                  ? 'That isn’t a design system file.'
                  : 'That’s a design system, not a page.',
            },
            400,
          );
      }
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      const from =
        body.from &&
        take(
          await scoped
            .from('assets')
            .select('id,kind,workspace_id,archived')
            .eq('id', body.from)
            .maybeSingle(),
        );
      if (
        body.from &&
        (!from ||
          from.archived ||
          from.workspace_id !== body.workspaceId ||
          from.kind !== 'code')
      )
        return json({ error: 'That file can’t be used here.' }, 400);
      const name = body.name.trim();
      return json(
        await saveVersion(admin, {
          workspaceId: body.workspaceId,
          user,
          from: from || null,
          prefix: 'create',
          note: body.note?.trim() || null,
          model: 'edit/create',
          prompt: name,
          file: {
            text,
            name,
            mime: kind === 'system' ? SYSTEM_MIME : dataMime || 'text/html',
          },
          failure: 'The file couldn’t be saved. Try again.',
        }),
      );
    }
    if (body.action === 'designSave') {
      // A new version of a page, design system or SVG, changed in the Design
      // tab (src/backend/design) as the studio wrote it, of Markdown or
      // plain text edited in the full view, or of a calendar or task list
      // ticked or synced on its node; or an earlier version restored. No model runs, so it costs nothing; it is saved as
      // a finished run, as pageEdit's are, so it joins the versions of the
      // node it came from, and records the file it was made from (its
      // history, version_chain). The file is the studio's own text, stored
      // as plain text and shown in a sandboxed frame like any uploaded page.
      // A restore is an earlier version copied (`restore`), or, for a site
      // going back in time as a whole, the studio's text of how a file was
      // then, brought in step with the rest (reason 'restore' with `text`).
      const restoring = body.restore != null;
      const reason = body.reason ?? (restoring ? 'restore' : 'design');
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.assetId) ||
        !['design', 'sync', 'restore'].includes(reason) ||
        (restoring && reason !== 'restore') ||
        (body.nodeId != null && !uuid(body.nodeId)) ||
        (body.note != null &&
          (typeof body.note !== 'string' ||
            !body.note.trim() ||
            body.note.length > 120)) ||
        (restoring
          ? !uuid(body.restore) || body.text != null
          : typeof body.text !== 'string' ||
            !body.text.trim() ||
            Buffer.byteLength(body.text, 'utf8') > pageLimit(body.text))
      )
        return json({ error: 'Invalid design.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The caller's token reads the files, so RLS proves access.
      const fields =
        'id,kind,name,prompt,model,mime_type,storage_path,workspace_id,archived,size_bytes,project_id';
      const from = take(
        await scoped
          .from('assets')
          .select(fields)
          .eq('id', body.assetId)
          .maybeSingle(),
      );
      const svg = isSvgAsset(from);
      // A page, an SVG, or Markdown and plain text a Code node wrote (edited
      // as text in the full view).
      if (
        !from ||
        from.archived ||
        from.workspace_id !== body.workspaceId ||
        !(svg || from.kind === 'code')
      )
        return json({ error: 'That file can’t be designed.' }, 400);
      let text = body.text;
      if (restoring) {
        // An earlier version, of the same kind of file in this workspace.
        const old = take(
          await scoped
            .from('assets')
            .select(fields)
            .eq('id', body.restore)
            .maybeSingle(),
        );
        if (
          !old ||
          old.workspace_id !== body.workspaceId ||
          isSvgAsset(old) !== svg ||
          old.kind !== from.kind ||
          isProseAsset(old) !== isProseAsset(from) ||
          old.mime_type !== from.mime_type ||
          old.size_bytes >
            (from.mime_type === 'text/html' ? ARTBOARD_MAX : DESIGN_MAX)
        )
          return json({ error: 'That version can’t be restored here.' }, 400);
        text = await take(
          await admin.storage.from('library').download(old.storage_path),
        ).text();
      }
      if (
        svg &&
        !/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(text)
      )
        return json({ error: 'An SVG must start with <svg>.' }, 400);
      if (
        Buffer.byteLength(text, 'utf8') >
        (from.mime_type === 'text/html' ? pageLimit(text) : DESIGN_MAX)
      )
        return json({ error: 'Invalid design size.' }, 400);
      // Site data stays readable as what it is.
      if (isDataAsset(from)) {
        const why = dataProblem(text, dataKind(from.mime_type));
        if (why) return json({ error: why }, 400);
      }
      // So does a calendar or a task list (a box ticked on its node), and
      // a post (shown on another platform, or in light or dark).
      if (isPlanAsset(from)) {
        const why = planProblem(text, planKind(from.mime_type));
        if (why) return json({ error: why }, 400);
      }
      if (isPostAsset(from)) {
        const why = postProblem(text);
        if (why) return json({ error: why }, 400);
      }
      // A design system stays one, small enough for a model to read.
      if (from.mime_type === SYSTEM_MIME) {
        if (!isSystemText(text))
          return json(
            {
              error:
                'A design system must keep its <meta name="fil-system"> tag.',
            },
            400,
          );
        if (Buffer.byteLength(text, 'utf8') > SYSTEM_MAX)
          return json({ error: 'A design system can be up to 400 KB.' }, 400);
      }
      // The run that made the file, for its model and prompt.
      const made = take(
        await admin
          .from('generation_jobs')
          .select('model,prompt,workspace_id')
          .eq('id', from.storage_path.split('/')[1] || '')
          .maybeSingle(),
      );
      const own = made?.workspace_id === body.workspaceId;
      // `guard`: only on top of the newest version. A newer one saved from
      // this file, on the node it's saved on (`nodeId`), comes back instead of
      // a save, with its text, to bring in first (design/mergeDoc.js). A
      // failure here never stands in a save's way.
      const guarded = body.guard === true && !restoring;
      if (guarded) {
        const newer = await newestOnNode(
          admin,
          scoped,
          body.workspaceId,
          from,
          body.nodeId,
        ).catch(() => null);
        const theirs = newer
          ? await fileText(admin, newer).catch(() => null)
          : null;
        if (theirs != null) return json({ moved: newer, text: theirs });
      }
      const saved = await saveVersion(admin, {
        workspaceId: body.workspaceId,
        user,
        from,
        prefix: reason,
        note: body.note?.trim(),
        model: own ? made.model : from.model || 'edit/design',
        prompt: (own && made.prompt) || from.prompt || from.name,
        file: svg
          ? { svg: text, name: from.name }
          : { text, name: from.name, mime: from.mime_type },
        failure: 'The design couldn’t be saved. Try again.',
      });
      // Saved at the same moment as someone else's, from the same version:
      // the later of the two is told, and goes on top of the earlier.
      if (guarded) {
        const behind = await earlierOnNode(
          admin,
          scoped,
          body.workspaceId,
          from,
          saved.job,
          body.nodeId,
        ).catch(() => null);
        const theirs = behind
          ? await fileText(admin, behind).catch(() => null)
          : null;
        if (theirs != null) return json({ ...saved, behind, text: theirs });
      }
      return json(saved);
    }
    if (body.action === 'review') {
      // Claude Sonnet 5.6 judges an image, video or 3D run before it starts
      // and proposes changes, which the node shows (server/review.js).
      const on = providers();
      if (!on.anthropic)
        return json({ error: 'Review is not available.' }, 403);
      const refIds = body.references ?? [];
      const feeds = body.feeds ?? [];
      const set = body.settings ?? {};
      const short = (v, max = 24) =>
        v == null || (typeof v === 'string' && v.length <= max);
      if (
        !uuid(body.workspaceId) ||
        !REVIEW_KINDS.includes(body.kind) ||
        typeof body.model !== 'string' ||
        typeof body.prompt !== 'string' ||
        body.prompt.length > 4000 ||
        !short(body.notes, NOTES_MAX) ||
        !short(body.direction, 500) ||
        !short(body.asked, 200) ||
        // The model the canvas's new image nodes start on, which images
        // the review proposes to make first start on too.
        !short(body.imageModel, 80) ||
        typeof set !== 'object' ||
        Array.isArray(set) ||
        !['ar', 'res', 'quality', 'rigging', 'format'].every((k) =>
          short(set[k]),
        ) ||
        !short(set.voice, 40) ||
        !(set.n == null || (Number.isInteger(set.n) && set.n <= 600)) ||
        // A sound effect's length runs in tenths of a second.
        !(
          set.dur == null ||
          (typeof set.dur === 'number' && set.dur > 0 && set.dur <= 600)
        ) ||
        !(set.loop == null || typeof set.loop === 'boolean') ||
        !Array.isArray(refIds) ||
        refIds.length > 16 ||
        !refIds.every(uuid) ||
        !Array.isArray(feeds) ||
        feeds.length > 12 ||
        !feeds.every((k) => REVIEW_KINDS.includes(k)) ||
        // What each reference is, in their order: its node's name, and
        // whether a node feeding the run made it.
        !(
          body.about == null ||
          (Array.isArray(body.about) &&
            body.about.length <= refIds.length &&
            body.about.every(
              (a) =>
                a == null ||
                (typeof a === 'object' &&
                  short(a.name, 80) &&
                  (a.made == null || typeof a.made === 'boolean')),
            ))
        ) ||
        // The pages a page run revises (an older tab counts them).
        !(
          body.pages == null ||
          (Number.isInteger(body.pages) &&
            body.pages >= 0 &&
            body.pages <= 4) ||
          (Array.isArray(body.pages) &&
            body.pages.length <= 4 &&
            body.pages.every(uuid))
        ) ||
        // A template: its name and its skill (as edited on the canvas).
        !(
          body.template == null ||
          (typeof body.template === 'object' &&
            typeof body.template.name === 'string' &&
            body.template.name.trim() &&
            body.template.name.length <= 60 &&
            typeof body.template.skill === 'string' &&
            body.template.skill.length <= 20000)
        )
      )
        return json({ error: 'Invalid review request.' }, 400);
      const { models, prepModels } = runnable(body.kind, on, body.imageModel);
      const model = models.find((m) => m.id === body.model);
      if (!model) return json({ error: 'This model can’t be reviewed.' }, 400);
      if (!body.prompt.trim() && !(body.kind === '3d' && refIds.length))
        return json({ error: 'Invalid review request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const rows = await referenceRows(scoped, body.workspaceId, refIds);
      const [refs, pages] = await Promise.all([
        prepareRefs(admin, rows),
        !Array.isArray(body.pages)
          ? body.pages || 0
          : body.kind === 'code'
            ? pageOutlines(scoped, admin, body.workspaceId, body.pages)
            : [],
      ]);
      const about = new Map(refIds.map((id, i) => [id, body.about?.[i]]));
      return json(
        await reviewRun({
          kind: body.kind,
          model,
          prompt: body.prompt,
          notes: body.notes || '',
          settings: {
            ar: set.ar,
            res: set.res,
            quality: set.quality,
            rigging: set.rigging,
            n: set.n,
            dur: set.dur,
            loop: set.loop,
            voice: set.voice,
            format: set.format,
          },
          images: refs.images || [],
          // In the images' order (prepareRefs keeps the rows').
          about: rows
            .filter((r) => r.kind === 'image')
            .map((r) => ({
              name: (about.get(r.id)?.name || r.name || '').slice(0, 80),
              made: !!about.get(r.id)?.made,
            })),
          videos: refs.videos?.length || 0,
          pages,
          feeds,
          models,
          prepModels,
          // The user's own answer to an earlier review's question.
          direction: body.direction || '',
          asked: body.asked || '',
          template: body.template
            ? {
                name: body.template.name.trim(),
                skill: body.template.skill.trim(),
              }
            : null,
        }),
      );
    }
    if (body.action === 'checkTakes') {
      // A workflow step's takes, checked against what they were made from
      // before the steps after it use one (server/takes.js). The look takes
      // too long to wait for here, so it runs in the background,
      // which writes its answer onto the step's node.
      const on = providers();
      if (!on.anthropic)
        return json({ error: 'Checking is not available.' }, 403);
      const refIds = body.references ?? [];
      const takeIds = body.takes ?? [];
      const short = (v, max) =>
        v == null || (typeof v === 'string' && v.length <= max);
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.canvasId) ||
        !uuid(body.itemId) ||
        !uuid(body.job) ||
        typeof body.prompt !== 'string' ||
        body.prompt.length > 4000 ||
        !short(body.notes, NOTES_MAX) ||
        !short(body.fixed, 600) ||
        !short(body.redone, 600) ||
        (body.fixed && body.redone) ||
        !Array.isArray(refIds) ||
        refIds.length > 8 ||
        !refIds.every(uuid) ||
        !Array.isArray(takeIds) ||
        !takeIds.length ||
        takeIds.length > MAX_TAKES ||
        !takeIds.every(uuid) ||
        !(
          body.about == null ||
          (Array.isArray(body.about) &&
            body.about.length <= refIds.length &&
            body.about.every((a) => short(a, 80)))
        )
      )
        return json({ error: 'Invalid check request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The step is on this canvas, and those are its own run's takes.
      const item = take(
        await scoped
          .from('canvas_items')
          .select('id,content')
          .eq('id', body.itemId)
          .eq('canvas_id', body.canvasId)
          .maybeSingle(),
      );
      if (!item || item.content?.checkJobs?.at(-1) !== body.job)
        return json({ error: 'That step isn’t waiting for a check.' }, 409);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const [refRows, takeRows] = await Promise.all([
        referenceRows(scoped, body.workspaceId, refIds),
        referenceRows(scoped, body.workspaceId, takeIds),
      ]);
      if (
        takeRows.length !== takeIds.length ||
        takeRows.some((r) => r.kind !== 'image')
      )
        return json({ error: 'Only pictures can be checked.' }, 400);
      const check = {
        workspaceId: body.workspaceId,
        itemId: body.itemId,
        job: body.job,
        refs: refRows.map((r, i) => ({
          id: r.id,
          name: (body.about?.[i] || r.name || '').slice(0, 80),
        })),
        takes: takeIds,
        prompt: body.prompt,
        notes: body.notes || '',
        ...(body.fixed ? { fixed: body.fixed } : {}),
        ...(body.redone ? { redone: body.redone } : {}),
      };
      if (!validCheck(check, NOTES_MAX))
        return json({ error: 'Invalid check request.' }, 400);
      await startCode({ check });
      return json({ started: true });
    }
    if (body.action === 'checkScene') {
      // A workflow's motion scene, checked before the next scene is built
      // from it (server/sceneCheck.js): a few of its frames, drawn and
      // measured in the studio, which are kept in the workspace's storage
      // for the look, too big to hand to the background run, which
      // runs it and writes its answer onto the step's node.
      const on = providers();
      if (!on.anthropic)
        return json({ error: 'Checking is not available.' }, 403);
      const short = (v, max) =>
        v == null || (typeof v === 'string' && v.length <= max);
      const jpeg = (v) =>
        typeof v === 'string' && v.length <= FRAME_MAX && /^\/9j\//.test(v);
      const frames = body.frames;
      const lines = (v, most, max) =>
        Array.isArray(v) &&
        v.length <= most &&
        v.every((l) => typeof l === 'string' && l.length <= max);
      if (
        !uuid(body.workspaceId) ||
        !uuid(body.canvasId) ||
        !uuid(body.itemId) ||
        !uuid(body.job) ||
        !uuid(body.page) ||
        !Array.isArray(frames) ||
        frames.length < 2 ||
        frames.length > SCENE_FRAMES_MOST ||
        !frames.every(jpeg) ||
        !(body.before == null || jpeg(body.before)) ||
        !Array.isArray(body.times) ||
        body.times.length !== frames.length ||
        typeof body.prompt !== 'string' ||
        body.prompt.length > 4000 ||
        !lines(body.measured, MEASURED_MOST, 600) ||
        !short(body.notes, NOTES_MAX) ||
        !short(body.fixed, FIX_MAX) ||
        !(body.found == null || lines(body.found, 5, 200)) ||
        !(body.more == null || typeof body.more === 'boolean')
      )
        return json({ error: 'Invalid check request.' }, 400);
      const access = await accessIn(scoped, admin, user, body.workspaceId);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      // The step is on this canvas, and that's the page its own run made.
      const item = take(
        await scoped
          .from('canvas_items')
          .select('id,content')
          .eq('id', body.itemId)
          .eq('canvas_id', body.canvasId)
          .maybeSingle(),
      );
      if (!item || item.content?.checkJobs?.at(-1) !== body.job)
        return json({ error: 'That step isn’t waiting for a check.' }, 409);
      const [page] = await referenceRows(scoped, body.workspaceId, [body.page]);
      if (
        !page ||
        page.kind !== 'code' ||
        page.storage_path.split('/')[1] !== body.job
      )
        return json(
          { error: 'Only a scene the step just made can be checked.' },
          400,
        );
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: body.workspaceId,
          action_name: body.action,
        }),
      );
      const check = {
        workspaceId: body.workspaceId,
        itemId: body.itemId,
        job: body.job,
        page: body.page,
        frames: frames.length,
        times: body.times.map(Number),
        before: !!body.before,
        measured: body.measured,
        prompt: body.prompt,
        notes: body.notes || '',
        ...(body.fixed
          ? {
              fixed: body.fixed,
              found: body.found || [],
              ...(body.more ? { more: true } : {}),
            }
          : {}),
      };
      if (!validSceneCheck(check, NOTES_MAX))
        return json({ error: 'Invalid check request.' }, 400);
      const store = admin.storage.from('library');
      const put = (name, data) =>
        store.upload(
          framePath(body.workspaceId, body.itemId, body.job, name),
          Buffer.from(data, 'base64'),
          { contentType: 'image/jpeg', upsert: true },
        );
      const saved = await Promise.all([
        ...frames.map((f, i) => put(`f${i}`, f)),
        ...(body.before ? [put('before', body.before)] : []),
      ]);
      if (saved.some((r) => r.error))
        return json(
          { error: 'The scene’s frames couldn’t be kept for its check.' },
          502,
        );
      await startCode({ sceneCheck: check });
      return json({ started: true });
    }
    if (body.action === 'renameCanvas') {
      // A canvas's name, from its breadcrumb, which only the server writes.
      const name =
        typeof body.name === 'string'
          ? body.name.replace(/\s+/g, ' ').trim()
          : '';
      if (!uuid(body.canvasId) || !name || name.length > 100)
        return json({ error: 'Name the canvas in 1 to 100 characters.' }, 400);
      const canvas = take(
        await scoped
          .from('canvases')
          .select('*')
          .eq('id', body.canvasId)
          .maybeSingle(),
      );
      if (inTrash(canvas))
        return json({ error: 'Restore this canvas to rename it.' }, 409);
      const access =
        canvas && (await accessIn(scoped, admin, user, canvas.workspace_id));
      if (!canEdit(access?.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(await admin.from('canvases').update({ name }).eq('id', canvas.id));
      return json({ name });
    }
    if (['deleteCanvas', 'restoreCanvas'].includes(body.action)) {
      // A canvas to the Trash and back, or (`forever`) out of the Trash for
      // good (src/backend/canvasTrash.js). trash_canvas and delete_canvas
      // check the rule again under a row lock. What was made on it stays in
      // the Library, and runs still going on it finish there.
      if (!uuid(body.canvasId)) return json({ error: 'Invalid canvas.' }, 400);
      const canvas = take(
        await scoped
          .from('canvases')
          .select('*')
          .eq('id', body.canvasId)
          .maybeSingle(),
      );
      const member =
        canvas &&
        take(
          await scoped
            .from('memberships')
            .select('role')
            .eq('workspace_id', canvas.workspace_id)
            .eq('user_id', user.id)
            .maybeSingle(),
        );
      if (!member) return json({ error: 'Canvas unavailable.' }, 404);
      if (!canDeleteCanvas(member.role, canvas, user.id))
        return json(
          {
            error: 'You can’t delete this canvas.',
          },
          403,
        );
      if (body.action === 'deleteCanvas' && body.forever === true) {
        // The rows go first, in one transaction; then the canvas's card
        // snapshots, which SQL can't remove. Should that fail, what's left
        // is pictures of a canvas no one can open.
        const files = take(
          await admin.rpc('delete_canvas', { board: canvas.id, u: user.id }),
        );
        if (files.length) {
          const { error } = await admin.storage.from('library').remove(files);
          if (error)
            console.warn(
              'Could not remove a deleted canvas’s snapshots',
              canvas.id,
              error.message,
            );
        }
        return json({ deleted: true });
      }
      const row = take(
        await admin.rpc('trash_canvas', {
          board: canvas.id,
          u: user.id,
          trash: body.action === 'deleteCanvas',
        }),
      );
      return json({
        canvas: {
          id: canvas.id,
          deleted_at: row?.deleted_at ?? null,
          deleted_by: row?.deleted_by ?? null,
        },
      });
    }
    if (body.action === 'cover') {
      // A canvas's first generation names it and gives it a cover
      // (server/covers.js). The caller's token reads both rows, so RLS proves
      // access; editors only. Each canvas runs it once, claimed here.
      if (!uuid(body.canvasId) || !uuid(body.assetId))
        return json({ error: 'Invalid canvas.' }, 400);
      const canvas = take(
        await scoped
          .from('canvases')
          .select('*')
          .eq('id', body.canvasId)
          .maybeSingle(),
      );
      const asset = take(
        await scoped
          .from('assets')
          .select('id,workspace_id,prompt,archived')
          .eq('id', body.assetId)
          .maybeSingle(),
      );
      if (
        !canvas ||
        !asset?.prompt ||
        asset.archived ||
        asset.workspace_id !== canvas.workspace_id
      )
        return json({ error: 'Invalid canvas.' }, 400);
      // A canvas in the Trash keeps the cover it has.
      if (canvas.cover || inTrash(canvas)) return json({ started: false });
      const access = await accessIn(scoped, admin, user, canvas.workspace_id);
      if (!canEdit(access.role))
        return json({ error: 'Editor access is required.' }, 403);
      take(
        await admin.rpc('claim_generation_helper', {
          u: user.id,
          w: canvas.workspace_id,
          action_name: 'cover',
        }),
      );
      const claimed = take(
        await admin
          .from('canvases')
          .update({ cover_at: new Date().toISOString() })
          .eq('id', canvas.id)
          .is('cover', null)
          .or(
            `cover_at.is.null,cover_at.lt.${new Date(Date.now() - COVER_RETRY).toISOString()}`,
          )
          .select('id'),
      );
      if (!claimed.length) return json({ started: false });
      await startCover({
        cover: canvas.id,
        asset: asset.id,
        ask: body.ask !== false,
      });
      return json({ started: true }, 202);
    }
    if (body.action === 'captions') {
      // A video edit's captions: priced, made, read and saved
      // (server/captions.js).
      try {
        return json(
          await captionsRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/rejected the request|paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'prompter') {
      // The teleprompter following your voice (server/prompter.js).
      try {
        return json(await prompterRequest(body));
      } catch (e) {
        if (e.status)
          return json(
            {
              error: e.message,
              ...(e.provider ? { cause: 'key', provider: e.provider } : {}),
            },
            e.status,
          );
        throw e;
      }
    }
    if (body.action === 'model3dRunSign') {
      try {
        return json(model3dRunSign(user, body));
      } catch (e) {
        return json({ error: e.message }, e.status || 500);
      }
    }
    if (
      ['model3dSave', 'model3dAgent', 'model3dIdeas', 'model3dRun'].includes(
        body.action,
      )
    ) {
      // The 3D editor (server/model3d.js): a version saved, the agent's
      // turn, ideas of what to ask it, and its paid runs on Tripo.
      try {
        if (body.action === 'model3dSave')
          return json(
            await model3dSave(admin, scoped, user, body, {
              saveVersion,
              newestOnNode,
              earlierOnNode,
            }),
          );
        if (body.action === 'model3dAgent')
          return json(await model3dAgent(admin, scoped, user, body));
        if (body.action === 'model3dIdeas')
          return json(await model3dIdeas(admin, scoped, user, body));
        return json(
          await model3dRun(admin, scoped, user, body, {
            facesTripo,
            startCode,
          }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/rejected the request|paused|allowance/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'deckIdeas') {
      // The Slides editor's ideas of what to ask its agent (server/deckChat.js).
      try {
        return json(await deckIdeas(admin, scoped, user, body));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        if (/allowance/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'cleanVoice') {
      // A voice recording cleaned up by Cleanvoice: priced and made
      // (server/cleanVoice.js).
      try {
        return json(
          await cleanVoiceRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/rejected the request|paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'matte') {
      // Finer edges on a person cut out of a video, by VEED on fal: priced,
      // made and linked (server/matte.js).
      try {
        return json(
          await matteRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/rejected the request|paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'eyeContact') {
      // A video's eye contact by NVIDIA Maxine: priced and made (server/eyeContact.js).
      try {
        return json(
          await eyeContactRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/rejected the request|paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'videoRead') {
      // A video read: priced, started, its reading handed back
      // (server/videoRead.js).
      try {
        const { videoReadRequest } = await import('./videoRead.js');
        return json(
          await videoReadRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'videoSheet') {
      // A video's storyboard, made in the studio and kept for the chat to
      // show Claude (server/videoSheet.js).
      try {
        const { videoSheetRequest } = await import('./videoSheet.js');
        return json(await videoSheetRequest(admin, scoped, user, body));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'videoClips') {
      // Clips found in a read video: priced, started into a Clips node,
      // handed back (server/videoClips.js).
      try {
        const { videoClipsRequest } = await import('./videoClips.js');
        return json(
          await videoClipsRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'videoTranslate') {
      // A read video's words in another language, as a video edit's
      // captions: priced, started, followed (server/videoTranslate.js).
      try {
        const { videoTranslateRequest } = await import('./videoTranslate.js');
        return json(
          await videoTranslateRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (/paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'videoImport') {
      // A video brought in from a link: looked at, started and stopped
      // (server/videoImport.js).
      try {
        const { videoImportRequest } = await import('./videoImport.js');
        return json(
          await videoImportRequest(admin, scoped, user, body, { startCode }),
        );
      } catch (e) {
        if (e.status)
          return json({ error: e.message, ...(e.extra || {}) }, e.status);
        if (e.safe || /paused/i.test(e.message || ''))
          return json({ error: e.message }, 400);
        throw e;
      }
    }
    if (body.action === 'workspaceFonts') {
      // A workspace's own fonts (server/workspaceFonts.js).
      try {
        return json(
          await workspaceFontsRequest(admin, scoped, user, body, {
            origin: new URL(request.url).origin,
          }),
        );
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'skills') {
      // A workspace's skills, for its agents (server/workspaceSkills.js).
      try {
        return json(await skillsRequest(admin, scoped, user, body));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (body.action === 'videoEdit') {
      // A long video edit's clips, read and saved (server/videoEdits.js).
      try {
        return json(await videoEditRequest(admin, scoped, user, body));
      } catch (e) {
        if (e.status) return json({ error: e.message }, e.status);
        throw e;
      }
    }
    if (['quote', 'generate'].includes(body.action))
      return await generation(admin, scoped, user, body, { startCode });
    if (['status', 'cancel'].includes(body.action))
      return await jobAction(admin, scoped, user, body, { startCode });
    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    const safe =
      e.safe ||
      /quote|request conflict|allowance|costs? more|Editor access|prompt|medium|rejected the request|Output host|output|media|download|Generated file|reference|takes up to|can't use|not available|GLB|HTML|upscale|4K|variation|ideas|planned|review|Trash|made this canvas|edit this canvas|storage|one at a time|needs a key|API key/i.test(
        e.message || '',
      )
        ? redactError(e.message)
        : '';
    // Said in the terminal, where whoever runs Fil can read why (keys.js
    // guardLog keeps keys out of it).
    if (!safe)
      console.error(
        `Fil: “${String(body?.action || '').slice(0, 40)}” failed:`,
        e,
      );
    return json(
      {
        error: safe || 'The request could not be completed. Please try again.',
        ...(e.code === 'missing_key'
          ? { cause: 'key', provider: e.provider }
          : {}),
      },
      400,
    );
  }
}

/** Quotes or starts a paid run (the quote and generate actions). `db` reads
    as the caller: their own RLS client in the studio, or the service role
    for an agent key (server/mcp.js), where the membership check below and
    orderedRefs keep every read to the caller’s own workspace. */
export async function generation(
  admin,
  db,
  user,
  body,
  { startCode = startInline } = {},
) {
  if (
    !uuid(body.id) ||
    !uuid(body.workspaceId) ||
    (body.projectId && !uuid(body.projectId))
  )
    return json({ error: 'Invalid workspace or job.' }, 400);
  const refIds = body.references ?? [];
  if (
    !Array.isArray(refIds) ||
    refIds.length >
      (body.medium === 'video' && body.model === 'muse-video-2.0' ? 30 : 16) ||
    !refIds.every(uuid) ||
    new Set(refIds).size !== refIds.length ||
    // A Design agent edit's images it looks at: some of its references,
    // the rest named by address alone.
    (body.look != null &&
      (body.medium !== 'code' ||
        !Array.isArray(body.look) ||
        body.look.length > 16 ||
        !body.look.every((id) => refIds.includes(id))))
  )
    return json({ error: 'Invalid references.' }, 400);
  // A final from a Seedance draft names the draft's take, and nothing else.
  if (body.finalOf != null && (!uuid(body.finalOf) || refIds.length))
    return json({ error: 'That draft can’t be made final.' }, 400);
  // Validate the prompt and model before any lookup; references come later.
  generationInput(body, { draft: true });
  const chosen = modelFor(body.medium, body.model);
  // An edit's marked area: a PNG the image editor uploaded to this
  // workspace, for a model that edits its first reference image.
  if (
    body.mask != null &&
    (!chosen.masks ||
      !isMaskPath(body.workspaceId, body.mask) ||
      !refIds.length)
  )
    return json({ error: 'The marked area isn’t valid. Mark it again.' }, 400);
  // An outpaint's new space around its first image, filled by a model that
  // edits marked areas (and no marked area of its own).
  if (
    body.pad != null &&
    (!chosen.masks ||
      !validPad(body.pad) ||
      !refIds.length ||
      body.mask != null)
  )
    return json({ error: 'The space to fill isn’t valid. Set it again.' }, 400);
  const via = chosen.provider || 'higgsfield';
  if (!providers()[via])
    return json(
      {
        error: missingKey(via, chosen.name).message,
        cause: 'key',
        provider: via,
      },
      403,
    );
  const access = await accessIn(db, admin, user, body.workspaceId);
  if (!canEdit(access.role))
    return json({ error: 'Editor access is required.' }, 403);
  const accepted =
    body.action === 'generate'
      ? take(
          await admin
            .from('run_costs')
            .select('actor_id,workspace_id,fingerprint,maximum')
            .eq('job_id', body.id)
            .maybeSingle(),
        )
      : null;
  if (
    accepted &&
    (accepted.actor_id !== user.id ||
      accepted.workspace_id !== body.workspaceId ||
      accepted.fingerprint !== generationFingerprint(body, user.id))
  )
    return json(
      { error: 'Generation payment or input request conflict.' },
      409,
    );
  const rows = await referenceRows(db, body.workspaceId, refIds);
  if ((body.mask != null || body.pad != null) && rows[0]?.kind !== 'image')
    return json(
      { error: 'An edit needs the image it marks as its first reference.' },
      400,
    );
  // A Design-tab agent edit names the page it revises: one of its files,
  // a page, which the new version records as the file it was made from.
  const source =
    body.source == null
      ? null
      : rows.find((r) => r.id === body.source && r.kind === 'code');
  if (body.source != null && (!uuid(body.source) || !source))
    return json({ error: 'That page isn’t one of this run’s files.' }, 400);
  // The page a Design agent edit's conversation began from (an earlier
  // version of its page, server/code.js pageBase): a page the caller can
  // read, else the run reads its page whole.
  const base =
    body.medium === 'code' && uuid(body.base) && source
      ? refIds.includes(body.base)
        ? body.base
        : (
              await referenceRows(db, body.workspaceId, [body.base]).catch(
                () => [],
              )
            )[0]?.kind === 'code'
          ? body.base
          : undefined
      : undefined;
  // A page pasted from the web is made again from what it shows, with
  // pictures of it in the room the model has left for images
  // (server/pastedPages.js), as the run will (code.js).
  // A Design agent edit of a page too long to send whole reads the part of
  // it the request is about (server/pageExcerpt.js), as the run will.
  // A page model sees an attached video as its storyboard, one of its
  // images (server/videoSheet.js), as the run will.
  const { rows: seen, boards } =
    body.medium === 'code'
      ? await pageBoards(admin, body.workspaceId, seenRefs(rows, body.look))
      : { rows: seenRefs(rows, body.look), boards: [] };
  const refs = withBoards(
    splitCodes(
      await prepareRefs(admin, seen, {
        rebuild: body.medium === 'code' && !Array.isArray(body.look),
        room:
          (chosen.images || 0) -
          seen.filter((r) => r.kind === 'image').length -
          boards.length,
        excerpt:
          body.medium === 'code' && Array.isArray(body.look) && source
            ? { id: source.id, part: body.part ?? null }
            : null,
      }),
      body.format,
    ),
    boards,
  );
  if (modelTool(chosen)) {
    // One of Tripo's tools: the file on the wired node is its input, its
    // name what the run is called, and how it faces what an upscale's views
    // are drawn from (server/tripoTools.js).
    const file = rows.find((r) => r.kind === '3d');
    if (file?.size_bytes > RUN_GLB_MAX)
      return json({ error: 'This model is too large for Tripo.' }, 400);
    refs.source = file
      ? {
          asset: file.id,
          name: file.name,
          front: chosen.post === 'upscale' && (await facesTripo(admin, file)),
        }
      : {};
  } else if (chosen.post)
    refs.source = await (
      chosen.provider === 'meshy' ? meshySource : tripoSource
    )(
      admin,
      rows.find((r) => r.kind === '3d'),
    );
  // A final is made from its draft's task, priced as the draft was made
  // (its shape, length and references) at the final's resolution.
  if (body.finalOf != null) {
    refs.final = await draftOf(
      admin,
      db,
      body.workspaceId,
      body.finalOf,
      chosen,
    );
    if (!refs.final)
      return json(
        {
          error: `That draft can’t be made final: a draft keeps ${DRAFT_DAYS_TEXT}, and only a finished Seedance 2.5 draft can.`,
        },
        400,
      );
  }
  const run = generationInput(body, refs);
  // An upscale is priced by the size of the image it doubles, read here
  // rather than taken from the request.
  const size =
    chosen.upscale && refs.images?.[0]
      ? await remoteDims(refs.images[0])
      : null;
  // A talking photo saying a wired sound holds for the sound's length, read
  // here from the file itself (realLength.js) rather than taken from the
  // request or its library row.
  const sound =
    chosen.avatar && refs.audios?.length
      ? seen.find((r) => r.kind === 'audio')
      : null;
  if (sound && !accepted) {
    const why = await countLength(admin, sound).then(
      () => null,
      (e) => e,
    );
    if (why) return json({ error: why.message }, why.status || 502);
  }
  const reserve = {
    job_id: body.id,
    w: body.workspaceId,
    p: body.projectId || null,
    u: user.id,
    medium_name: body.medium,
    model_name: run.model,
    prompt_text: run.prompt,
  };
  const fingerprint = generationFingerprint(body, user.id);
  const priced = accepted
    ? null
    : {
        ...body,
        chars:
          run.prompt.length +
          // The documents a page reads beside its prompt; a skill, calendar
          // or task list holds for the most it can read (pageCredits).
          (body.medium === 'code' && !CONTEXT_FORMATS.includes(body.format)
            ? body.context?.length || 0
            : 0) +
          (body.focus?.length || 0) +
          (body.making?.length || 0) +
          (body.brief?.length || 0) +
          (body.asked?.length || 0) +
          (body.site?.length || 0) +
          (body.history || []).join('').length +
          (Array.isArray(body.reads)
            ? body.reads.reduce((n, r) => n + String(r?.text || '').length, 0)
            : 0) +
          // …and a new site's look (taste.js).
          (body.medium === 'code' && validTaste(body.taste)
            ? tasteText(body.taste).length
            : 0),
        rigged: !!refs.source?.rig,
        planned: !!run.plan,
        refs: refs.images?.length || 0,
        refVideos: refs.videos?.length || 0,
        // (A page sent in parts, what's sent of it.)
        pageBytes:
          (refs.codes || []).reduce(
            (n, c) => n + Buffer.byteLength(c.excerpt ?? c.text),
            0,
          ) +
          (refs.system ? Buffer.byteLength(refs.system) : 0) +
          (refs.data ? Buffer.byteLength(refs.data) : 0),
        // A page pasted from the web is written whole, not edited.
        ...((refs.codes || []).some((c) => c.rebuild) ? { fresh: true } : {}),
        size,
        soundSeconds: sound ? soundSecondsOf(sound) : undefined,
        eurUsd: chosen.provider === 'magnific' ? await eurUsd() : undefined,
        ...(refs.final
          ? {
              ...finalSettings(refs.final.kept),
              refs: refs.final.kept.refs || 0,
              refVideos: refs.final.kept.refVideos || 0,
            }
          : {}),
      };
  const cost = accepted?.maximum ?? creditsFor(chosen, priced);
  // A page run's price is a range: the quote says the least it's likely to
  // cost too (creditRange), shown before it holds the most.
  if (body.action === 'quote')
    return json({
      ...makeQuote(fingerprint, cost),
      minimum: creditRange(chosen, priced).min,
      // Whose key pays for it.
      provider: via,
    });
  if (!accepted && !checkQuote(body.quote, fingerprint, cost))
    return json(
      {
        error:
          'The generation quote changed or expired. Check the new price and try again.',
      },
      409,
    );
  // Paid input is measured before the run starts: an unreadable file
  // shouldn't cost the full 30-second allowance.
  const muse =
    chosen.id === 'muse-video-2.0'
      ? await keptRun(admin, chosen, body, seen)
      : null;
  if (muse) {
    const lengths = muse.museVideo.refs;
    if (
      lengths.some((s) => s == null || s < 4) ||
      lengths.reduce((sum, s) => sum + s, 0) > MUSE_INPUT_SECONDS
    )
      return json(
        {
          error:
            'Muse Video 2 needs readable MP4 or MOV clips of at least 4 seconds each, up to 30 seconds in total. Use 720p at 24 fps.',
        },
        400,
      );
  }
  const reserved = await admin.rpc('reserve_paid_generation', {
    ...reserve,
    cost,
    source: 'personal',
    fingerprint,
  });
  const job = take(reserved);
  const kept = muse || (await keptRun(admin, chosen, body, seen));
  const edit = editDetails(body);
  // A Seedance draft keeps what its final is priced from; a final, the
  // take it was made from.
  const set = settingsFor(chosen, body);
  const drafted = refs.final
    ? { final: body.finalOf }
    : chosen.draft && set.draft === 'on'
      ? {
          draft: draftKept(
            set,
            refs.images?.length || 0,
            refs.videos?.length || 0,
          ),
        }
      : null;
  // The file it revises and the canvas it's made on: best effort, each on
  // its own, so a run never fails over them, and one missing (a canvas
  // since deleted) doesn't lose the other. The files attached to it too,
  // and what it settles on.
  const links = [
    source && { source_asset: source.id },
    uuid(body.canvasId) && !job.canvas_id && { canvas_id: body.canvasId },
    refIds.length > 0 && { refs: refIds },
    (kept || edit || drafted) && { usage: { ...kept, ...edit, ...drafted } },
  ].filter(Boolean);
  const sent = await sendRun(
    admin,
    job,
    run,
    { ...body, base },
    refIds,
    startCode,
    {
      afterClaim: links.length
        ? async () => {
            for (const link of links) {
              const { error } = await admin
                .from('generation_jobs')
                .update(link)
                .eq('id', job.id)
                .eq('workspace_id', body.workspaceId);
              if (
                error &&
                !missingColumn(error) &&
                !/foreign key/i.test(error.message)
              )
                console.warn('Run link not saved for', job.id, error.message);
            }
          }
        : null,
    },
  );
  return json({ job: sent }, 202);
}

// How long a run waits to measure its reference videos before it's sent.
const KEEP_WAIT = 4000;
/** What a Kling 4.0 or Muse Video 2 run settles on, kept as it's sent:
    its settings and each reference video's
    length read from the file, not the length given when it was added. One
    that can't be read in time counts the 30 s it held on Kling, and
    stops a Muse run before it starts. Null for any other model. */
export async function keptRun(admin, model, body, rows) {
  if (!['kling-4.0', 'muse-video-2.0'].includes(model?.id)) return null;
  const { res, dur } = settingsFor(model, body);
  const videos = rows.filter((r) => r.kind === 'video');
  const lengths = Promise.all(
    videos.map(async (r) => {
      try {
        const m = await measured(admin, r.storage_path);
        if (
          model.id === 'muse-video-2.0' &&
          !['mp4', 'mov'].includes(m?.format)
        )
          return null;
        return m?.seconds > 0 && !m.more
          ? Math.round(m.seconds * 1000) / 1000
          : null;
      } catch {
        return null;
      }
    }),
  );
  let timer;
  const refs = await Promise.race([
    lengths,
    new Promise((done) => {
      timer = setTimeout(() => done(videos.map(() => null)), KEEP_WAIT);
    }),
  ]);
  clearTimeout(timer);
  if (model.id === 'muse-video-2.0') return { museVideo: { dur, refs } };
  return { kling4: { res, dur, refs } };
}

/** Sends a reserved run to its provider, once: the first caller claims its
    submission (a repeated request never sends a second paid one) and
    `afterClaim` runs then. A rejection fails the run (refunding it); an
    ambiguous error leaves it unconfirmed for the sync to resolve. Returns
    the run as it is afterwards. */
export async function sendRun(
  admin,
  job,
  run,
  body,
  refIds,
  startCode,
  { afterClaim = null } = {},
) {
  // Atomically claim submission. Never retry an ambiguous paid POST.
  const claim = take(
    await admin
      .from('generation_jobs')
      .update({ submitted_at: new Date().toISOString() })
      .eq('id', job.id)
      .is('submitted_at', null)
      .select()
      .maybeSingle(),
  );
  if (!claim) return job;
  if (afterClaim) await afterClaim();
  const background =
    runsInBackground(run.provider, body.medium, run.model) || !!run.plan;
  if (background)
    // Queued first, so the background run can claim it.
    await updateJob(admin, job.id, { status: 'queued' });
  let requestId;
  try {
    requestId = await submitJob(run, job, body, refIds, startCode, admin);
  } catch (e) {
    // A timeout is ambiguous: the run may have started, so it's looked for
    // until it's found or given up on (see advance).
    const rejected = e.status && e.status < 500;
    return updateJob(admin, job.id, {
      status: rejected ? 'failed' : 'unknown',
      error: rejected
        ? e.message
        : `${PROVIDER_NAMES[run.provider]} didn’t confirm this run, so it may still bill it. Check your account there before trying again.`,
    });
  }
  if (background)
    return take(
      await admin.from('generation_jobs').select('*').eq('id', job.id).single(),
    );
  if (!requestId)
    return updateJob(admin, job.id, {
      status: 'unknown',
      error: `${PROVIDER_NAMES[run.provider]} didn’t confirm this run, so it may still bill it. Check your account there before trying again.`,
    });
  return updateJob(admin, job.id, {
    provider_request_id: requestId,
    status: 'queued',
  });
}

/** A run’s state, synced with its provider, or its cancellation (the status
    and cancel actions). `db` as for generation. */
export async function jobAction(
  admin,
  db,
  user,
  body,
  { startCode = startInline } = {},
) {
  if (!uuid(body.id)) return json({ error: 'Invalid job.' }, 400);
  const job = take(
    await db
      .from('generation_jobs')
      .select('*')
      .eq('id', body.id)
      .maybeSingle(),
  );
  if (!job) return json({ error: 'Job not found.' }, 404);
  if (body.action === 'cancel') {
    const access = await accessIn(db, admin, user, job.workspace_id);
    if (!canEdit(access.role))
      return json({ error: 'Editor access is required.' }, 403);
    if (['queued', 'in_progress'].includes(job.status)) {
      const kind = providerOf(job.model);
      if (kind === 'higgsfield' && job.provider_request_id)
        await provider(
          `requests/${encodeURIComponent(job.provider_request_id)}/cancel`,
          'POST',
        );
      else if (
        kind === 'openai' &&
        job.medium === 'code' &&
        job.provider_request_id &&
        job.provider_request_id !== `openai:${job.id}`
      )
        await openaiCancel(job.provider_request_id);
      else
        // Tripo, xAI, Ideogram, Magnific and background runs can't be
        // stopped; stop waiting.
        return json(
          {
            error:
              'This provider cannot cancel a submitted run. It will finish and settle normally.',
          },
          409,
        );
    }
  }
  return json({ job: await syncJob(admin, job, { startSave: startCode }) });
}
