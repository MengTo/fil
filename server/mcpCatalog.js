import {
  CODE_FORMATS,
  ALPHA_FORMATS,
  RETIRED_FORMATS,
  EFFORTS,
  RIGGING,
} from './models.js';
import { SECTION_ICONS } from '../src/data/sectionIcons.js';
import { LAYOUTS } from '../src/backend/canvasArrange.js';
import { FILE_MAX, bytes } from '../src/data/fileSizes.js';
import {
  OPS as VIDEO_OPS,
  STYLES,
  SHAPES,
  SCENE_FITS,
  SET_FIELDS,
  CAP_PRESET_KEYS,
  INSERT_IDS,
  INSERT_HELP,
  KEYFRAME_NAMES,
  EASE_HELP,
  FINDING_KINDS,
} from '../src/backend/video/ops.js';
import { RAMPS } from '../src/backend/video/speedMap.js';
import { SHAPES as SHAPE_KINDS } from '../src/backend/video/shapes.js';
import {
  CAP_FIELDS,
  CAP_ANIMS,
  CAP_BOXES,
} from '../src/backend/video/captions.js';
import { FONTS, FPS_LIST, MARKER_COLORS } from '../src/backend/video/edit.js';
import { FREEZE_MAX } from '../src/backend/video/freeze.js';
import {
  ANIMS,
  MOTIONS,
  TRANSITIONS,
  TEXT_POS,
} from '../src/backend/video/keys.js';
import { ANIMS_MAX, LOOPS, ORDERS } from '../src/backend/video/anims.js';
import {
  EFFECTS,
  FX_MAX,
  effectsFor,
  effectHelp,
} from '../src/backend/effects.js';
import { COMPOSE_BLENDS, COMPOSE_LAYERS } from './composeLimits.js';
import { FRAMES_MAX } from '../src/backend/video/frames.js';
import {
  COLORS,
  SIZES,
  FILLS,
  DASHES,
  FONTS as DRAW_FONTS,
  ALIGNS,
  GEOS,
  HEADS,
  STAMPS,
  BOARD_W,
  BOARD_H,
  BOARD_MIN_W,
  BOARD_MIN_H,
  BOARD_MAX,
  BOARD_INSET,
  MAX_POINTS,
} from '../src/backend/draw/marks.js';

/* What Fil's MCP server offers (server/mcp.js), without the code that
   runs it (server/mcpTools.js): each tool's name, description, inputs and
   hints, and the instructions clients give the model. Shared with the
   browser, where Agents lists the same tools. */

// The largest file the library takes, in words.
const BIGGEST = bytes(FILE_MAX);
const OPS = VIDEO_OPS;

export const INSTRUCTIONS = `Fil is a canvas, running on the user's own computer, for generating images, video, 3D models, code (websites, components, slides, articles, brand guides, SVG, Three.js, skills, calendars, task lists, Kanban boards, social posts) and audio with the user's own API keys. What you do here happens on the user's canvas, live, as nodes they can see and keep working with: prompts, documents and skills, generation nodes with every run they made, and the links between them. Each canvas you touch also keeps a log of what you did.

How to work:
1. Find a canvas with list_canvases or make one with create_canvas, and give the user its link.
2. Build the flow: add_prompt, add_document, add_skill, add_file and add_node, wired with connect (or the inputs/into fields). Prompts and files feed generation nodes; a result feeds the next node (an image into a video, a model into a rig, or through tripo-retopology, tripo-upscale, tripo-split, tripo-retexture and tripo-fbx, wired one into the next). Images, audio, video, GLB models, PDFs and Lottie and Rive animations on the user's computer go in with upload_file first (any other file goes in a Drive, below); a PDF goes on the canvas as a document showing its pages, its text read so it feeds prompts; a Lottie (a Lottie JSON or a .lottie) or Rive (.riv) animation plays on a node of its own, and read_file and write_file read and change a Lottie JSON's animation; a sound file plays on the canvas and can sit wired into the audio node that makes its new versions, and one wired into a HeyGen talking photo (heygen-avatar-iv, heygen-avatar-v on HeyGen's Avatar V, or heygen-avatar-6 and heygen-avatar-6-turbo on its newest, Avatar 6) is what the person says instead of the prompt. Any node can carry a short note (where a file comes from, what it's for). For a large board, add_nodes adds up to 60 nodes and their links in one call. A canvas can have pages, as in Figma (get_canvas lists them, each its own board): add_canvas_page makes one (empty, a copy of another, or with the nodes you name moved onto it), update_canvas_page renames, reorders or deletes one, page on the tools that add nodes puts them on one, and update_node with page moves a node or a section to another.
3. generate, edit_image and outpaint_image cost money: the provider of the model bills the user's own account, with the API key they added in Fil (Settings › API keys; get_account lists the providers with a key). Each takes max_cents, the most it may cost in US cents, and nothing runs above it. Call with max_cents 0 to get the price without running, tell the user, and run once they agree, unless they've given you a budget. Light and colour (warmer, brighter, more contrast, black and white), grain, blur and a vignette need no model: apply_effects puts them on a picture for free, as a new picture beside it.
4. Runs take seconds to minutes. check_node with wait returns the results when they're ready, with previews of images, and what each run cost, in US dollars. A 3D model is changed with edit_model: Fil's 3D agent, working in the user's open Fil tab (say so plainly when there's none, as the answer does), priced first as generate is; check_node with wait follows it. After you build or change a page, a site, a video edit, a 3D model, slides or a drawing, look at it: look shows it as people see it in Fil, so fix what's off, and only then say it's done.
5. A website is a site: a Code node with format "site" (the default) makes its first page, and when it's done the canvas keeps it as linked parts, the pages, the design system they share (variables and components) and the data they show (a CMS), each its own node with its own versions; the canvas draws a site's pages together in one Website node, a tile each, with its design system and data, and every page and part keeps its own node_id for these tools. get_site shows a site; read_file reads any of its files; set_data changes its content, set_variables its colours, fonts and text styles, set_component its components, and write_file any file. Each change is a new version, free, and every page using what changed follows at once. add_page adds a page, linked into the site's navigation. set_site changes a page's own settings (its title, description, social image and whether search engines may list it), its address and which page is the home page, free. Fil doesn't host sites: Download on the site in Fil gives its files, to put on any host. Format "website" is one simple page instead. Format "react" is the site as a React app: one node holding its modules (src/App.jsx, src/components/…), its data and design system kept in step the same way; set_module changes a module, and it downloads as a Vite project.
6. A video edit (a Video edit node, Fil's video editor) cuts canvas videos, pictures, sounds, HTML scenes and words into one video: make_video from nodes (videos, pictures and Code nodes' pages, a format "motion" node above all, become scenes in the order given, each page drawn frame by frame as long as its <meta name="fil:duration"> says, a library video in it by <video src="facet:asset/<id>">, and see-through over the lanes under it with <meta name="fil:alpha" content="1"> and no background on its html and body; sounds play under them, prompts' words go over them), get_video to read its clips, edit_video to change it (add, reorder, trim, split, remove, transitions, titles, animations, keyframes, volume, captions, chapters, and Fil’s inserts: graphics like a Subscribe button, shapes and arrows, boxes that blur a password), and export_video to make the MP4 (on the node), a WebM or a GIF (each a file node beside it), rendered in the user's open Fil studio. export_video also makes a Lottie or Rive node, or a page, into a video beside it: a page recorded as it scrolls, stopping at each section, in a browser, laptop, phone or tablet frame (or a desktop and a phone together) on a background, with a pointer that hovers and clicks. All free, but captions: edit_video's {"op":"captions","generate":true} makes them from what's said (a Fil voiceover is aligned to its own script, anything else transcribed) for a few cents by the length of sound, within max_cents; get_video with captions "list" shows each one, "srt" or "vtt" gives the file for YouTube. fix_cameras gives its recorded camera takes Studio Sound (with a Cleanvoice key) and eye contact (with an NVIDIA key) in the background, priced within max_cents; get_video says how each stands, with clean_sounds the link to each Studio Sound file, and {"op":"fillers"} goes through what has words, saying which files it skipped.
7. A calendar or a task list on a canvas is a Code node with format "calendar" or "tasks": a JSON file Fil shows as a month and an agenda, or as a checklist and a board grouped by due date or partner, colour-coded by partner, with today and anything overdue marked. A calendar is {"title", "events": [{"id", "date" (YYYY-MM-DD, or YYYY-MM for a month), "end", "time" (HH:MM), "title", "partner", "type" (deadline, launch, publish, invoice, payment, meeting or other), "notes", "source", "done"}]}; a task list is {"title", "tasks": [{"id", "title", "partner", "due" (YYYY-MM-DD), "status" (todo, waiting for waiting on them, or done), "group" (for an undated task, such as Money to confirm), "notes", "source"}]}. "source" is the id of the node an item came from, which opens from it. Wire documents into one and generate to have a model keep it from them (it reads them whole), or write it yourself with write_file (free; the first write makes its file). A Kanban board is a Code node with format "kanban": {"title", "columns": [{"id", "name", "done" (true on the one column finished work goes to)}], "cards": [{"id", "title", "column" (its column's id), "partner", "due", "notes", "source"}]}, columns left to right and each column's cards in the order listed; people drag cards between columns and up and down on the canvas. People tick tasks and move cards on the canvas, each a new version: read_file before changing one, and keep each item's id. Slides are a Code node with format "deck": {"title", "theme" (thread, paper, ruled, showcase, kinetic, explainer, volt, studio, editorial, aurora, swiss, pop, sunset, film, blueprint, keycap, dusk, gilded, toybox, sketch, vellum or blackout), "slides": [...]}, where a slide can be written as an outline its theme lays out, {"layout" (title, cover, section, agenda, bullets, statement, two, stat, metrics, cards, timeline, table, chart, team, quote, gallery, image, split or closing), its words ("label", "title", "subtitle", "body", "number", "stat", "caption", "quote", "by", "left"/"leftText"/"right"/"rightText", "items": [{"title", "text", "value"}], a table's "columns" and "rows", a chart's "chart": {"type" (bar, line or donut), "labels", "series": [{"name", "values"}], "prefix", "suffix"}), "image" (facet:asset/…), "notes", "transition"}; people then edit each slide's text boxes, shapes, pictures, tables (cell by cell, {"type": "table", "cells": rows of words}), charts ({"type": "chart", "kind", "labels", "series"}) and browsers (a web page live on the slide, used when presenting: {"type": "browser", "url": "https://…", "frame" (browser, phone, tablet, laptop, desktop or none)}) ("els") in its full view. Generate one from a prompt and documents, or write_file it (free).
8. Sections are named frames that group nodes on a board, as in Figma. add_section frames the nodes you name (or an empty area to fill); get_canvas lists each with what it holds. Each shows an icon before its title: a preset, or a picture such as a logo. update_node renames, re-icons, resizes or moves one, and what it holds moves with it; remove_node removes the frame and leaves its nodes. Use them to keep a large board in order. A canvas can also have pages, as in Figma, each its own board: get_canvas lists them and the page each node is on, and add_canvas_page makes one, to keep a big canvas's parts apart (a page per shot, step or version); what you add goes on the page you give, else the page of the nodes you wire it to, else the home page. To organize a canvas, or tidy part of it, use arrange, not update_node a node at a time: one call groups the nodes you name into titled sections, lays each out (wired nodes left to right as they flow) and places them side by side, none overlapping. It's free.
9. A social post is a Code node with format "post": a JSON file Fil shows exactly as X, Threads, LinkedIn, Instagram, TikTok or YouTube show it (light or dark), with its links, mentions, hashtags, pictures, videos, link cards, polls and thread. Fil doesn't post it: the user copies it out. It is {"title", "platform" (x, threads, linkedin, instagram, tiktok, youtube for a video, youtube-short or youtube-post), "theme" (light or dark; none follows the studio), "author" ({"verified", "handle", "headline"}: a post shows the user's own name and photo from their profile, and their handle from its links, else this one; "as": {"name", "handle", "avatar", "verified"} posts it as someone else instead, set only when the person asks), "paidPartnership" (true only for a sponsored post: X labels it Paid partnership), "posts": [{"id", "title" (a YouTube video's or Short's title, up to 100 characters), "text" (plain text with line breaks, links written out in full; a video's description or a caption), "media" ([{"src" (an image's address, facet:asset/<id>, or an https link), "type" (image or video), "alt"}]), "tags" (people on X the person names to tag, [{"handle"}] without the @, up to 10: X tags them in the item's pictures and @mentions them in its words when it has none), "credit" ({"url", "handle", "name"}: on X, someone's own post whose video this item uses in place of its media, so X shows their name on it; "url" is that post's link, https://x.com/<handle>/status/<id>, only one the person gives), "link" ({"url", "title", "description", "image", "domain"}, a preview card), "poll" ({"options", "votes"}), "quote" ({"name", "handle", "text", "url"}: "url" is the quoted post's own link, https://x.com/<handle>/status/<id>, with which posting to X quotes it), "stats" ({"replies", "reposts", "likes", "views"}), "time", "suggestions" ([{"text", "note", "by": {"name"}}]: changes offered to the item's words, which the person accepts or dismisses in Fil's full view)}]}. To offer a change without making it, add it to that item's "suggestions" with what it corrects as its note, and keep the ones there. More than one item is a thread on X and Threads, and the author's own comments everywhere else. A YouTube video has its full description with chapters ("0:00 Title" lines from 0:00) and tags, then one pinned comment; an Instagram or TikTok caption opens with a comment keyword ("Comment WORD and I'll send you the full workflow…"), then the whole caption and tags, then one pinned comment. X counts 280 characters a post (a link is 23), Threads 500, LinkedIn 3,000, Instagram 2,200, TikTok 4,000, a YouTube description 5,000. Generate one from a prompt naming the platform, or write it yourself with write_file (free; the first write makes its file).
10. A Drive is a node that holds files of any kind: any file or folder (a ZIP, a PDF, an HTML page, fonts), each with a download link of its own, good for a day on this computer while Fil is running (get_canvas gives new ones). upload_file with drive (a Drive node's id, or a name to make a new one) gives an address that takes any file, keeps folders by the path sent, and answers each file with its url. get_canvas lists a Drive's files with their links and sizes.
11. A Drawing node is a board to sketch on, as in FigJam: shapes with words in them, sticky notes, text, arrows that hold on to shapes, pen strokes and stamps. add_drawing makes one with its marks, get_drawing reads them with their ids and a picture, and draw adds, changes and removes them, all free. Use one for a diagram, a flow or a plan at a glance.
Call get_canvas first on an existing canvas: people may have changed it since you last looked.`;

/* ---------- schemas ---------- */

const SECTION_ICON_FIELD = {
  type: 'string',
  maxLength: 40,
  description: `A section’s icon, shown before its title: one of ${SECTION_ICONS.map(([k]) => k).join(', ')}; a picture from the library by its file id (a logo: upload_file or search_library first); or none.`,
};

export const ID = { type: 'string', pattern: '^[0-9a-fA-F-]{36}$' };
export const CANVAS = {
  ...ID,
  description: 'The canvas, from list_canvases or create_canvas.',
};
export const NODE = {
  ...ID,
  description: 'A node on the canvas, from get_canvas.',
};
export const NODES = (description, maxItems = 16) => ({
  type: 'array',
  items: ID,
  maxItems,
  description,
});
export const KIND = {
  type: 'string',
  enum: ['image', 'video', '3d', 'code', 'audio'],
  description: 'What the node makes.',
};
export const SETTINGS = {
  model: {
    type: 'string',
    maxLength: 60,
    description:
      'A model id from list_models. Leave out for the default (for an image whose prompt asks for a transparent background, GPT Image 2.6 Flare: only GPT Image makes transparent PNGs; for code in format three or svg, Claude Opus 5.6 at xhigh effort, which makes them best).',
  },
  aspect_ratio: {
    type: 'string',
    maxLength: 8,
    description: 'Images and video, e.g. 16:9, 1:1, 9:16, 4:3.',
  },
  resolution: {
    type: 'string',
    maxLength: 12,
    description:
      'e.g. 1k, 2k, 4k for images; 480p, 720p, 1080p for video; standard, detailed or ultra for 3D (ultra: Tripo’s finest geometry, for faces and hair up close).',
  },
  quality: { type: 'string', enum: ['low', 'medium', 'high'] },
  count: {
    type: 'integer',
    minimum: 1,
    maximum: 4,
    description: 'Images in one run.',
  },
  duration: {
    type: 'number',
    minimum: 0.5,
    maximum: 300,
    description:
      'Seconds, for video, sound and music: one of the model’s lengths (list_models), or for ElevenLabs Sound Effects any length from 0.5 to 30 in tenths (a click 0.3 → 0.5, a hit 1.2, an ambience bed 20).',
  },
  format: {
    type: 'string',
    // (Formats in alpha are the studio's own for now; retired ones are
    // made no more.)
    enum: CODE_FORMATS.filter(
      (f) => !ALPHA_FORMATS.includes(f) && !RETIRED_FORMATS.includes(f),
    ),
    description:
      'What a code node makes: site (a website kept as its pages, design system and data; the default), website (one simple page), react (the site as a React app, exported as a Vite project), component, article (Markdown, with the images wired into it), text (plain text: an email, a post, copy), brand (a brand guide page), motion, svg, three (Three.js), skill (a SKILL.md), system (a design system) or data (a site’s content as JSON), calendar (dated events as JSON, shown as a month and an agenda), tasks (a task list as JSON, shown as a checklist or board), kanban (a Kanban board as JSON, columns of cards dragged between them), deck (a slide deck, Fil’s Slides: slides as JSON, edited like Keynote, presented with transitions and exported to PowerPoint, Keynote and PDF; every deck is one, HTML slides included) or post (a post or thread for X, Threads, LinkedIn, Instagram, TikTok or YouTube as JSON, shown as that platform shows it).',
  },
  effort: {
    type: 'string',
    enum: EFFORTS,
    description: 'How hard a code model thinks.',
  },
  voice: {
    type: 'string',
    maxLength: 40,
    description:
      'A voice for speech: one of the model’s voices (list_models), for ElevenLabs a voice’s name or id (Hope by default), for a HeyGen talking photo one of HeyGen’s. A voice with `models` reads only on those models.',
  },
  rigging: {
    type: 'string',
    enum: RIGGING,
    description: '3D: just the model, rig it, or rig and animate it.',
  },
  mesh: {
    type: 'string',
    enum: ['quad', 'tri', 'keep'],
    description:
      'Tripo’s tools on a wired model. tripo-retopology: a mesh of quads (the default) or triangles (tri), which cost less. tripo-fbx: its own mesh (keep, the default) or remeshed in quads, which cost more.',
  },
  faces: {
    type: 'string',
    enum: ['auto', '2000', '5000', '10000', '20000'],
    description:
      'tripo-retopology: how many faces (auto: Tripo chooses, the default). Quads go up to 10000, triangles to 20000.',
  },
  texture: {
    type: 'string',
    enum: ['hd', 'ultra'],
    description:
      'tripo-upscale: HD (the default), or 8K Ultra, which costs more.',
  },
  preset: {
    type: 'string',
    enum: ['blender', '3dsmax', 'mixamo', 'bake_scale'],
    description:
      'tripo-fbx: where the FBX is going: blender (the default), 3dsmax, mixamo, or bake_scale for Unity or Unreal.',
  },
  sound: {
    type: 'string',
    enum: ['on', 'off'],
    description:
      'Video (Kling 3.0): sound made to match the shot (on, the default), or a silent clip (off), which costs a third less below 4K.',
  },
  draft: {
    type: 'boolean',
    description:
      'Video (Seedance 2.5): true makes a 480p draft, at 480p’s price ($0.52 for 5 s), to check the shot before paying for a sharp one; make_final then makes the same take at 1080p. It sets the resolution to 480p (another resolution turns it off).',
  },
  loop: {
    type: 'boolean',
    description:
      'Sound effects (ElevenLabs): make a sound that loops seamlessly, for ambience beds and engine hums.',
  },
  prompt_influence: {
    type: 'number',
    minimum: 0,
    maximum: 1,
    description:
      'Sound effects (ElevenLabs): how closely the sound follows the prompt, 0 to 1 (0.3 by default; higher is more literal, lower more varied).',
  },
};
export const NOTE = {
  note: {
    type: 'string',
    maxLength: 500,
    description:
      'A short note shown under the node and in get_canvas, e.g. “game file: public/audio/fire-cast.wav · cue: fire-cast”.',
  },
};
export const PAY = {
  max_cents: {
    type: 'integer',
    minimum: 0,
    maximum: 100000,
    description:
      'The most this run may cost, in US cents (100 is $1), billed by the provider to the person’s own account. Nothing runs above it; 0 returns the price without running.',
  },
};
export const POSITION = {
  x: {
    type: 'number',
    description:
      'Where to put it: its top left, in canvas units (get_canvas shows where the nodes are). Leave out to place it beside what it connects to.',
  },
  y: { type: 'number' },
};
// A canvas's pages, as in Figma (src/backend/canvasPages.js), not a
// website's (add_page).
const PAGE_FIELD = {
  type: 'string',
  maxLength: 80,
  description:
    'Which of the canvas’s pages it goes on: a page’s id from get_canvas (or its name). Leave out for the page of the nodes it’s wired to, else the home page. A link joins two nodes on one page. Not a website’s pages (add_page).',
};
const PAGE = { page: PAGE_FIELD };

export const READ = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
};
export const WRITE = {
  readOnlyHint: false,
  destructiveHint: false,
  openWorldHint: false,
};
export const PAID = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
};

/* ---------- video edits (src/backend/video/ops.js) ---------- */

const named = (list) => list.map((x) => x[0]);
const VIDEO_SET_TYPES = {
  fit: { type: 'string', enum: ['fill', 'fit'] },
  speed_ramp: {
    type: ['string', 'null'],
    enum: [...named(RAMPS), 'none', null],
  },
  fit_background: { type: ['string', 'null'], maxLength: 20 },
  crop: {
    type: ['array', 'null'],
    items: { type: 'number', minimum: 0, maximum: 1 },
    minItems: 4,
    maxItems: 4,
  },
  motion: { type: 'string', enum: named(MOTIONS) },
  animate_in: { type: 'string', enum: named(ANIMS) },
  animate_out: { type: 'string', enum: named(ANIMS) },
  // Stacked animations and a motion path (src/backend/video/anims.js, paths.js).
  animations: {
    type: ['array', 'null'],
    maxItems: ANIMS_MAX,
    items: {
      type: 'object',
      properties: {
        when: { type: 'string', enum: ['in', 'while', 'out'] },
        style: {
          type: 'string',
          enum: [...new Set([...named(ANIMS), ...named(LOOPS)])],
        },
        duration: { type: 'number', minimum: 0.05, maximum: 60 },
        delay: { type: 'number', minimum: 0, maximum: 3600 },
        by: {
          type: 'string',
          enum: ['all', 'line', 'word', 'letter', 'layer'],
        },
        stagger: { type: 'number', minimum: 0, maximum: 10 },
        order: { type: 'string', enum: named(ORDERS) },
        ease: { type: 'string', maxLength: 60 },
        strength: { type: 'number', minimum: 0, maximum: 10 },
        fade: { type: 'boolean' },
        behind: { type: 'boolean' },
        start: { type: 'number', minimum: 0, maximum: 1 },
        caret: { type: 'boolean' },
        count_spaces: { type: 'boolean' },
        rounds: { type: 'integer', minimum: 0, maximum: 1000 },
      },
      required: ['when', 'style'],
      additionalProperties: false,
    },
  },
  path: {
    type: ['array', 'null'],
    minItems: 2,
    maxItems: 40,
    items: {
      type: 'object',
      properties: {
        at: { type: 'number', minimum: 0, maximum: 3600 },
        x: { type: 'number' },
        y: { type: 'number' },
        round: { type: 'boolean' },
        out: {
          type: 'array',
          items: { type: 'number' },
          minItems: 2,
          maxItems: 2,
        },
        in: {
          type: 'array',
          items: { type: 'number' },
          minItems: 2,
          maxItems: 2,
        },
        ease: { type: 'string', maxLength: 60 },
      },
      required: ['at', 'x', 'y'],
      additionalProperties: false,
    },
  },
  turn_along_path: { type: 'boolean' },
  transition: { type: 'string', enum: named(TRANSITIONS) },
  sound_lead: { type: 'number', minimum: -10, maximum: 10 },
  // A screen recording's look (src/backend/video/screenFx.js).
  screen: { type: 'boolean' },
  screen_background: { type: 'string', maxLength: 20 },
  inset: { type: 'number', minimum: 0, maximum: 0.3 },
  window_shadow: { type: 'number', minimum: 0, maximum: 1 },
  motion_blur: { type: 'number', minimum: 0, maximum: 1 },
  zooms: {
    type: ['array', 'null'],
    maxItems: 60,
    items: {
      type: 'object',
      properties: {
        at: { type: 'number', minimum: 0, maximum: 36000 },
        duration: { type: 'number', minimum: 0.3, maximum: 600 },
        scale: { type: 'number', minimum: 1.1, maximum: 4 },
        x: { type: 'number', minimum: 0, maximum: 1 },
        y: { type: 'number', minimum: 0, maximum: 1 },
      },
      required: ['at', 'duration'],
      additionalProperties: false,
    },
  },
  zoom_speed: { type: 'string', enum: ['slow', 'calm', 'quick', 'rapid'] },
  cursor_size: { type: 'number', minimum: 0.6, maximum: 5 },
  cursor_smoothing: { type: 'number', minimum: 0, maximum: 1 },
  cursor_style: {
    type: 'string',
    enum: [
      'mac',
      'white',
      'classic',
      'windows',
      'pointer',
      'touch',
      'dot',
      'ring',
    ],
  },
  cursor_tilt: { type: 'boolean' },
  click_sounds: { type: ['number', 'boolean'], minimum: 0, maximum: 1 },
  mute: { type: 'boolean' },
  over: { type: 'boolean' },
  hard_cut: { type: 'boolean' },
  // Behind the person in a camera under it (src/backend/video/behind.js).
  behind_person: { type: ['boolean', 'string', 'null'], maxLength: 40 },
  sound: { type: ['string', 'null'], enum: ['voice', 'music', 'effect', null] },
  under_voices: {
    type: ['number', 'boolean', 'null'],
    minimum: 0,
    maximum: 0.9,
  },
  text: { type: 'string', maxLength: 280 },
  font: { type: 'string', enum: FONTS },
  color: { type: 'string', maxLength: 40 },
  background: { type: 'string', maxLength: 40 },
  align: { type: 'string', enum: ['left', 'center', 'right'] },
  position: { type: 'string', enum: TEXT_POS },
  capitals: { type: 'boolean' },
  italic: { type: 'boolean' },
  shadow: { type: 'boolean' },
  // Tilted in 3D (src/backend/video/tilt.js), a person cut out (cutout.js).
  tilt_x: { type: 'number', minimum: -80, maximum: 80 },
  tilt_y: { type: 'number', minimum: -80, maximum: 80 },
  cutout: { type: ['string', 'null'], enum: ['blur', 'remove', null] },
  cutout_background: { type: ['string', 'null'] },
  // Seen through what's on the lane above (src/backend/video/trackMattes.js).
  matte: { type: ['string', 'null'], enum: ['shape', 'brightness', null] },
  matte_inverted: { type: 'boolean' },
  camera: { type: 'string', enum: ['circle', 'rounded', 'full'] },
  camera_box: { type: 'string', enum: ['landscape', 'square', 'portrait'] },
  camera_size: { type: 'string', enum: ['corner', 'whole', 'half', 'third'] },
  camera_split: { type: 'string', enum: ['v', 'h'] },
  cutout_blur: { type: 'number', minimum: 4, maximum: 120 },
  depth_of_field: { type: ['number', 'null'], minimum: 0, maximum: 120 },
  focus_x: { type: 'number', minimum: -20000, maximum: 20000 },
  focus_y: { type: 'number', minimum: -20000, maximum: 20000 },
  fill_to: { type: ['string', 'null'], maxLength: 40 },
  colors_between: {
    type: ['array', 'null'],
    maxItems: 16,
    items: {
      type: 'object',
      properties: {
        at: { type: 'number', minimum: 0, maximum: 1 },
        color: { type: 'string', maxLength: 40 },
      },
      required: ['at', 'color'],
      additionalProperties: false,
    },
  },
  angle: { type: 'number', minimum: -360, maximum: 360 },
  dash: {
    type: ['array', 'null'],
    minItems: 2,
    maxItems: 2,
    items: { type: 'number', minimum: 0.5, maximum: 4000 },
  },
  perspective: { type: ['number', 'null'], minimum: 100, maximum: 20000 },
  look_from: {
    type: ['object', 'null'],
    properties: { x: { type: 'number' }, y: { type: 'number' } },
    required: ['x', 'y'],
    additionalProperties: false,
  },
  pulse: { type: ['number', 'null'], minimum: 0, maximum: 20 },
  shape: {
    type: 'string',
    enum: SHAPE_KINDS.map(([v]) => v).filter((v) => v !== 'pen'),
  },
  fill: { type: ['string', 'null'], maxLength: 40 },
  stroke: { type: ['string', 'null'], maxLength: 40 },
  words: {
    type: ['object', 'null'],
    additionalProperties: { type: ['string', 'null'], maxLength: 400 },
  },
  colors: {
    type: ['object', 'null'],
    additionalProperties: { type: ['string', 'null'], maxLength: 40 },
  },
  dark_colors: {
    type: ['object', 'null'],
    additionalProperties: { type: ['string', 'null'], maxLength: 40 },
  },
  mode: { type: ['string', 'null'], enum: ['light', 'dark', null] },
  fonts: {
    type: ['object', 'null'],
    additionalProperties: { type: ['string', 'null'], maxLength: 40 },
  },
  pictures: {
    type: ['object', 'null'],
    additionalProperties: { type: ['string', 'null'], maxLength: 60 },
  },
  // Effects (src/backend/effects.js), each by its id with its settings.
  effects: {
    type: ['array', 'null'],
    maxItems: FX_MAX,
    items: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: EFFECTS.map((e) => e.id) },
        amount: { type: 'number' },
        size: { type: 'number' },
        softness: { type: 'number' },
        x: { type: 'number' },
        y: { type: 'number' },
        blur: { type: 'number' },
        color: { type: 'string', maxLength: 40 },
        opacity: { type: 'number', minimum: 0, maximum: 100 },
        hidden: { type: 'boolean' },
      },
      required: ['type'],
      additionalProperties: false,
    },
  },
};
/** A clip's settings by name: anything left out stays, null clears. */
export const VIDEO_SET = {
  type: 'object',
  description:
    'Settings by name; leave a setting out to keep it, null to clear it. Place, size, turn, opacity, blur and any other look with keyframes (a colour, a shape’s size, corners) set a keyframe at the command’s `at` when the clip has keyframes for it.',
  properties: Object.fromEntries(
    Object.entries(SET_FIELDS).map(([k, description]) => [
      k,
      { type: 'number', ...VIDEO_SET_TYPES[k], description },
    ]),
  ),
  additionalProperties: false,
};
const CLIP = {
  type: 'string',
  pattern: '^[a-z0-9]{2,12}$',
  description: 'A clip id, from get_video.',
};
/** Captions' look by name (src/backend/video/captions.js). */
const CAP_TYPES = {
  font: { type: 'string', enum: FONTS },
  color: { type: 'string', maxLength: 40 },
  highlight: { type: ['string', 'null'], maxLength: 40 },
  highlight_box: { type: 'boolean' },
  box: { type: 'string', enum: named(CAP_BOXES) },
  background: { type: 'string', maxLength: 40 },
  outline_color: { type: 'string', maxLength: 40 },
  position: { type: 'string', enum: ['bottom', 'middle', 'top'] },
  capitals: { type: 'boolean' },
  animation: { type: 'string', enum: named(CAP_ANIMS) },
};
const CAPTION_STYLE = {
  type: 'object',
  description:
    'captions: their look, setting by setting; leave one out to keep it.',
  properties: Object.fromEntries(
    Object.entries(CAP_FIELDS).map(([k, description]) => [
      k,
      { type: 'number', ...CAP_TYPES[k], description },
    ]),
  ),
  additionalProperties: false,
};
/** One command of edit_video. */
export const VIDEO_COMMAND = {
  type: 'object',
  properties: {
    op: {
      type: 'string',
      enum: OPS,
      description:
        'add (a node, nodes, a file, words, or one of Fil’s inserts: a graphic, a shape or a transition), move, reorder (scenes), trim, split, remove, duplicate, set (settings), transitions (between every scene), keyframe, group (clips moved, sized, turned and animated as one: a group clip on a group lane spanning them, its id in the result; set it as any clip, its animations by layer to play on each in turn; groups named go in it whole, a group in a group, the outer one placing, sizing, turning and fading all of it; it goes in the group they’re all in), ungroup (a group, or a layer’s, undone a level, each layer kept where the group put it, in the group it was in), layers (an HTML scene clip opened as layers: its own clips grouped with it, made in the user’s Fil studio), motion (clip’s motion pasted onto clips, as the editor’s Paste motion: its animations and slow move, and its keyframes but volume, replacing theirs; what a clip’s kind can’t have is left out and listed, and keyframes keep their times from each clip’s start, scaled to fit one too short for them), lane (mute, hide, lock), settings (the whole video), captions (make them, show or hide them, their look, where they sit for stretches of time), caption (change one, place it, or cut its words out of the video), cut (take a stretch of time out of every lane, everything after moving up), replace (a scene’s picture or video swapped for a node’s or a file’s, the clip keeping its place, length, layout, motion, animations and transition), pauses (shorten every pause longer than longer_than to keep, measured from the sound itself, cut out of every lane so picture and sound stay together; with several voices only where every voice is quiet) or fillers (cut filler words out of every lane: um and uh, like and you know where set off by commas, stutters and words said twice, in the language spoken; found in the captions’ words, so make captions first when there are none; with several voices only where the others are quiet too). pauses and fillers with preview: true list each cut (numbered) without making them; skip leaves some out; chapter (add one at `at`, the part playing there in two, or by its id rename, move or remove one), chapters (set every chapter at once, or remove them all), marker (add one at `at`, a note for whoever edits the video, never in it; or by its id change its note, colour or time, make_chapter, or remove it), freeze (a freeze frame: clip, a video, stops on its frame at `at` for dur seconds, 2 if left out, then carries on; in the story everything after it moves later, over the story only that video does; the held part is a clip of its own, silent, trimmed like any clip; without at, its last frame after it), slip (another part of clip’s file plays in it, the clip staying where it is, as long as it is: by, seconds of its file later or negative earlier, or from, where in its file it starts; its words stay on their speech), roll (the cut into clip moves by seconds, later or negative earlier: the clip ending there gets longer as clip gets shorter, nothing else moves; as far as their files have more), or lift (a webcam burned into a video lifted out, free: clip, and box, where it is in the picture, as you see it with save_frame; the recording keeps its sound with the box gone, filled from around it, and the camera is its own clip over it, silent, to move, size, reshape or record over, the two staying in step when either is trimmed, moved, split or sped up; spans for a camera in only part of the clip; clip with fill changes what fills it; back: true puts it back). Chapters are YouTube’s: named parts one after another (Hook, Sponsor, How-to, Outro), the first at 0:00, each running to the next one’s start; View shows them as parts of its bar, and each starts on its scene still when the edit changes.; fix (Check takes’ presses, as its buttons in Fil make them: one finding’s, by clip, kind and side as check_takes lists it, or all: true for every one there is, each looked for again after the last; a take runs on only into its own measured silence; what only recording again fixes is said, not done)',
    },
    kind: {
      type: 'string',
      enum: FINDING_KINDS,
      description:
        'fix: the kind of finding, as check_takes names it (cut, voices, pop, step, line, freeze, short, lost, blink).',
    },
    side: {
      type: 'string',
      enum: ['start', 'end'],
      description: 'fix: a cut finding’s side, start or end of the clip.',
    },
    all: {
      type: 'boolean',
      description:
        'fix: every finding check_takes lists that has a press, made one after another.',
    },
    box: {
      type: 'array',
      items: { type: 'number' },
      minItems: 4,
      maxItems: 4,
      description:
        'lift: where the camera is in the picture, [left, top, right, bottom], shares of it (0–1), out to the edge of its border.',
    },
    spans: {
      type: 'array',
      items: {
        type: 'array',
        items: { type: 'number' },
        minItems: 2,
        maxItems: 2,
      },
      maxItems: 40,
      description:
        'lift: the stretches of the clip’s file, in seconds of it, the camera shows for, when it isn’t there throughout: the clip is cut at their ends and only those parts lifted.',
    },
    camera_shape: {
      type: 'string',
      enum: ['circle', 'rounded', 'box'],
      description:
        'lift: the camera’s outline in the picture (rounded if left out).',
    },
    back: {
      type: 'boolean',
      description:
        'lift: put the camera back in the picture, its own clip gone.',
    },
    fill: {
      type: 'string',
      enum: ['smooth', 'lines', 'crop'],
      description:
        'lift: what goes where the camera was. smooth (a moving picture: a soft patch if it’s busy), lines (a screen: its panels and rules run on through) or crop (the box out of the frame, the rest a little larger).',
    },
    node: {
      ...ID,
      description:
        'add: a canvas node: its video, picture or sound, or a prompt’s words. replace: the node whose picture or video the clip shows instead.',
    },
    nodes: {
      type: 'array',
      items: ID,
      maxItems: 60,
      description:
        'add: several nodes at once, as make_video lays them out (scenes in this order).',
    },
    insert: {
      type: 'string',
      enum: INSERT_IDS,
      description: `add: one of Fil’s inserts (the video editor’s Insert tab) at \`at\` (0 if left out), instead of a node or file. Scenes and graphics play over whatever shows then (the story left as it is); shapes go on shape lanes (a blur-box, pixelate or solid box hides a password or an email: place it with set x, y, width, height); a transition goes on the cut nearest \`at\` (or into scene \`clip\`). text replaces a text look’s words. ${INSERT_HELP}.`,
    },
    points: {
      type: 'array',
      maxItems: 60,
      items: {
        type: 'array',
        minItems: 2,
        maxItems: 1500,
        items: {
          type: 'array',
          items: { type: 'number' },
          minItems: 2,
          maxItems: 2,
        },
      },
      description:
        'add insert "pen": the drawing’s strokes, each a list of [x, y] in frame pixels from the top left (the frame is 1080 on its short side).',
    },
    file: {
      ...ID,
      description:
        'add or replace: a library file (an asset id) instead of a node.',
    },
    everywhere: {
      type: 'boolean',
      description:
        'replace: in every clip showing the same file as clip (one recording cut into many clips, a new version of it dropped in), each keeping its crop, size, timing and in-point where the new video is long enough. The result lists every clip changed.',
    },
    keep_in: {
      type: 'boolean',
      description:
        'replace: the new video plays from where the old one did in this clip, when it’s long enough for that (otherwise from its start, as when left out).',
    },
    files: { type: 'array', items: ID, maxItems: 60 },
    text: {
      type: 'string',
      maxLength: 400,
      description:
        'add: words, as a title. caption: what it says instead (its words keep their times when there are as many).',
    },
    style: {
      type: 'string',
      enum: STYLES,
      description:
        'add: how words look: title, subtitle, lower (lower third), caption, serif (editorial), display or typed (typewriter).',
    },
    at: {
      type: 'number',
      minimum: 0,
      maximum: 3600,
      description:
        'Seconds on the timeline: where to add or move to (a scene goes in at the nearest cut), where to split, a keyframe’s time, where a chapter starts or a marker is, or where a freeze frame holds the clip. add without it puts scenes after the last, sounds under the scenes, words at the start.',
    },
    lane: {
      type: 'string',
      maxLength: 12,
      description:
        'A lane id (get_video) or a kind: shape, text, image, video or audio (a kind is its lowest lane, which can be under other lanes: use over to put something over a clip).',
    },
    over: {
      ...CLIP,
      description:
        'add over this clip: from its start (or at) for as long as it shows, on a lane above the clip’s own so it shows over it (a picture over a camera), unless lane says another. Words, pictures, videos and HTML scenes; a picture or video stays on top (not a scene in the story).',
    },
    overlay: {
      type: 'boolean',
      description:
        'add: keep a video, picture or HTML scene on top where it’s put (picture in picture, a camera bubble, a split’s half, a see-through scene over the story), instead of going into the story; from 0 without at. It stays over the story: trimming, replacing or removing it never moves the scenes (set over: false makes it a scene).',
    },
    dur: {
      type: 'number',
      minimum: 0.1,
      maximum: 3600,
      description: `add or trim: how long it lasts, in seconds. freeze: how long the frame holds (up to ${FREEZE_MAX}; 2 if left out).`,
    },
    by: {
      type: 'number',
      minimum: -3600,
      maximum: 3600,
      description:
        'slip: seconds of its file the part shown starts later (negative: earlier). roll: seconds the cut moves later (negative: earlier). Kept to what the files have; the answer says when it was.',
    },
    clip: CLIP,
    clips: {
      type: 'array',
      items: CLIP,
      maxItems: 100,
      description:
        'Several clips; for reorder, the scenes in the order they should play; for motion, those it’s pasted onto (clip is the one copied).',
    },
    part: {
      type: 'string',
      enum: ['animations', 'keyframes'],
      description:
        'motion: paste only its animations (with its slow move) or only its keyframes; all of its motion when left out.',
    },
    start: {
      type: 'number',
      minimum: 0,
      maximum: 3600,
      description:
        'trim: move its start to this time (a scene after another stays against it, starting later in its file). caption: when it starts. cut: where the cut starts.',
    },
    end: {
      type: 'number',
      minimum: 0,
      maximum: 3600,
      description:
        'trim: move its end to this time (the scenes after it follow). caption: when it ends. cut: where it ends.',
    },
    from: {
      type: 'number',
      minimum: 0,
      maximum: 3600,
      description:
        'trim: where in its file a video or sound starts, in seconds. slip: the same, the clip keeping its place and length.',
    },
    close_gap: {
      type: ['boolean', 'string'],
      description:
        'remove: false leaves the gap; by default the story closes up where a scene was; "all" closes every gap.',
    },
    alone: {
      type: 'boolean',
      description:
        'remove, move and reorder: true acts on the scenes named alone. By default a scene takes with it what plays during it (its voiceover, sounds, words, B-roll, shapes), removed or moved along with it, not music or words running across other scenes.',
    },
    prop: {
      type: 'string',
      enum: [...KEYFRAME_NAMES, 'crop'],
      description:
        'keyframe: what it animates. Videos and pictures: crop, with value [left, top, right, bottom], each 0 to 1 of the picture (a camera’s whole shape at a moment: set with camera and camera_glide). Any clip: x, y, scale, rotation, opacity, blur (frame pixels), tilt_x, tilt_y (degrees, its tilt in 3D), focus_x, focus_y (where a tilted clip’s depth of field is sharp). Words: color, size, letter_spacing. Shapes: width, height, fill (or color), stroke, stroke_width, corner_radius. Pictures and videos: corner_radius. Videos and sounds: volume (0–2), speed (0.25–4: a speed ramp; the clip stays as long, the part of its file it plays follows, and the answer says when that runs past the file’s end).',
    },
    value: {
      type: ['number', 'string', 'array'],
      items: { type: 'number' },
      description:
        'keyframe: the value at `at`, a number or, for color, fill and stroke, a CSS colour ("#ff453a"), or for crop [left, top, right, bottom]; leave out to keep the value there.',
    },
    ease: {
      type: 'string',
      maxLength: 60,
      description: `keyframe: how it eases to the next one: ${EASE_HELP}.`,
    },
    remove: {
      type: 'boolean',
      description:
        'keyframe: true removes the one at `at`. captions: takes the captions off the video. caption: deletes that caption. chapter: deletes it (its part joins the one before). chapters: takes them all off. marker: deletes it.',
    },
    marker: {
      type: 'string',
      pattern: '^[a-z0-9]{2,12}$',
      description:
        'marker: which one, by its id (get_video lists them), to change (name, color, at), make a chapter or remove. Leave it out to add one at `at`.',
    },
    color: {
      type: 'string',
      enum: MARKER_COLORS,
      description:
        'marker: its colour on the timeline (yellow if left out), say red for something to fix and green for done.',
    },
    make_chapter: {
      type: 'boolean',
      description:
        'marker: true makes it a chapter where it is, its note the chapter’s name, and the marker goes.',
    },
    chapter: {
      type: 'string',
      pattern: '^[a-z0-9]{2,12}$',
      description:
        'chapter: which one, by its id (get_video lists them), to rename (name), move (at) or remove. Leave it out to add one at `at`.',
    },
    name: {
      type: 'string',
      maxLength: 60,
      description:
        'chapter: its name, a word or a few (Hook, Sponsor, How-to, Outro). marker: its note ("" for none). group: the group’s name. lane: its name on the timeline, up to 40 characters ("Eye contact", "Voice only"); "" gives it back its own (Camera 2, B-roll).',
    },
    chapters: {
      type: 'array',
      maxItems: 100,
      items: {
        type: 'object',
        properties: {
          at: { type: 'number', minimum: 0, maximum: 3600 },
          name: { type: 'string', maxLength: 60 },
        },
        required: ['at'],
        additionalProperties: false,
      },
      description:
        'chapters: every chapter in order, each where it starts (seconds) and its name, replacing those there; the first starts at 0:00. YouTube shows chapters from a description with at least 3, each 10 s or longer.',
    },
    generate: {
      type: ['boolean', 'string'],
      enum: [true, false, 'new'],
      description:
        'captions: make them from the speech in its sounds and videos (a voiceover made in Fil is aligned to its own script; anything else is transcribed). true makes them all again, "new" only for sounds without any. Priced by the length of sound: pass max_cents to edit_video (0 gives the price).',
    },
    service: {
      type: 'string',
      enum: ['scribe', 'grok', 'gemini'],
      description:
        'captions with generate: who transcribes the sounds and videos without a script (a voiceover made in Fil is matched to its own script either way). scribe (ElevenLabs Scribe v2, the default): 2.2% word errors on Artificial Analysis’s benchmark, word times within about 32 ms, $0.22 an hour of sound. grok (xAI Grok Voice Transcribe 2.0): 2.3%, $0.10 an hour, word times about 17 ms from Scribe’s on Fil voiceovers. gemini (Google Gemini 3.5 Transcribe): 2.6%, $0.30 an hour, word times in tenths of a second; videos and sounds over 30 minutes go to Scribe.',
    },
    on: {
      type: 'boolean',
      description:
        'captions: show them on the video (and in its MP4) or not, keeping them. With generate, false makes them without showing them (words to find filler words in).',
    },
    preset: {
      type: 'string',
      enum: CAP_PRESET_KEYS,
      description:
        'captions: a look to start from: clean, bold (bold social: big, one line, the word said highlighted), lower (lower subtitle), karaoke (highlight), pop (yellow capitals, thick outline), editorial (serif), words (word by word), mono (terminal), boxed (a box behind the word said), minimal, punchy (two words at a time), soft (dark words on a white card), letterbox (a film’s serif on a black band along the bottom), trailer (wide-spaced capitals), glow (bold words in a warm glow) or noir (spaced serif capitals).',
    },
    look: CAPTION_STYLE,
    ranges: {
      type: 'array',
      maxItems: 200,
      items: {
        type: 'object',
        properties: {
          start: {
            type: 'number',
            minimum: 0,
            maximum: 3600,
            description: 'Seconds on the timeline.',
          },
          end: {
            type: 'number',
            minimum: 0,
            maximum: 3600,
            description: 'Seconds on the timeline, after start.',
          },
          position: {
            type: 'string',
            enum: ['bottom', 'middle', 'top'],
            description: 'Where on the frame (the look’s own if left out).',
          },
          offset: {
            type: 'number',
            minimum: -1000,
            maximum: 1000,
            description:
              'Down from there, in frame pixels (negative is up; 0 if left out).',
          },
        },
        required: ['start', 'end'],
        additionalProperties: false,
      },
      description:
        'captions: where they sit for stretches of time instead of where the look puts them, every range there was replaced ([] for none; a later range wins where two overlap). A caption is drawn at the range of the moment it shows, so it moves on the cut a range starts on: a full-frame face with them under the chin, {"start":4.1,"end":5,"position":"bottom","offset":-380} on a 9:16 frame, while a 50/50 split keeps the look’s middle (its seam). Each range stays on its scenes as the edit changes; get_video lists them.',
    },
    position: {
      type: ['string', 'null'],
      enum: ['bottom', 'middle', 'top', 'default', null],
      description:
        'caption: where this caption sits for its time, instead of where the rest are then (a range over its start to end); default (or null) puts it back. With offset alone it stays where it is and moves by that.',
    },
    offset: {
      type: 'number',
      minimum: -1000,
      maximum: 1000,
      description:
        'caption: down from its position, in frame pixels (negative is up).',
    },
    caption: {
      type: 'string',
      pattern: '^[a-z0-9]{2,12}\\.[0-9]{1,6}$',
      description:
        'caption: which caption, by its id (get_video with captions "list").',
    },
    nudge: {
      type: 'number',
      minimum: -10,
      maximum: 10,
      description:
        'caption: move it this many seconds later (negative: earlier).',
    },
    split_after: {
      type: 'integer',
      minimum: 1,
      maximum: 60,
      description:
        'caption: end it after this many of its words; the rest start the next one.',
    },
    merge: {
      type: 'boolean',
      description: 'caption: join it with the one after.',
    },
    cut: {
      type: 'boolean',
      description:
        'caption: cut what it says out of the video (every lane loses that time, the rest moves up).',
    },
    cut_words: {
      type: 'array',
      items: { type: 'integer', minimum: 1 },
      minItems: 2,
      maxItems: 2,
      description:
        'caption: [first, last] of its words (from 1) to cut out of the video, as deleting them from the script does.',
    },
    longer_than: {
      type: 'number',
      minimum: 0.3,
      maximum: 5,
      description:
        'pauses: shorten the pauses longer than this many seconds (0.8 if left out).',
    },
    keep: {
      type: 'number',
      minimum: 0,
      maximum: 2,
      description:
        'pauses: how long each is once shortened, in seconds (0.3 if left out), half after the words before and half before the words after.',
    },
    long: {
      type: 'boolean',
      description:
        'pauses: true shortens pauses over 5 s where a video plays too (left by default: something may happen on screen then).',
    },
    only: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['filler', 'phrase', 'stutter', 'repeat'],
      },
      maxItems: 4,
      description:
        'fillers: just these kinds: filler (um, uh), phrase (like, you know, I mean, set off by commas), stutter (a word broken off: "I- I"), repeat (a word or a few said twice: "the the"). All by default.',
    },
    preview: {
      type: 'boolean',
      description:
        'pauses and fillers: list the cuts, numbered, with what’s said around each, and change nothing.',
    },
    skip: {
      type: 'array',
      items: { type: 'integer', minimum: 1 },
      maxItems: 2000,
      description:
        'pauses and fillers: the cuts to leave, by their numbers in a preview.',
    },
    mute: { type: 'boolean', description: 'lane: silence it.' },
    hide: { type: 'boolean', description: 'lane: hide it.' },
    lock: { type: 'boolean', description: 'lane: lock it.' },
    above: {
      type: 'string',
      maxLength: 12,
      description:
        'lane: move it straight above this lane (an id from get_video, or a kind), so it shows over it. Lanes are listed top first; a higher lane draws over the lanes under it, and sound lanes stay at the bottom.',
    },
    below: {
      type: 'string',
      maxLength: 12,
      description:
        'lane: move it straight under this lane, so that one shows over it.',
    },
    shape: {
      type: 'string',
      enum: SHAPES,
      description:
        'settings: the frame’s shape. The whole edit is laid out for it: full-frame clips still cover it, corner cameras keep their corner and size, keyframes follow, captions keep their place, and scenes that no longer fill it fit on a background (scenes says otherwise). The answer and get_video say what was adapted and what a person should look at.',
    },
    scenes: {
      type: 'string',
      enum: SCENE_FITS,
      description:
        'settings: how scenes whose picture doesn’t fill the frame show: fit (all of it, on a background), fill (cropped), or auto (fit, unless filling costs under 8% of it). With shape, for that change; alone, on every such scene now. set fit and fit_background change one.',
    },
    scene_background: {
      type: 'string',
      maxLength: 20,
      description:
        'settings: what’s behind scenes that fit: auto (carries their edges on, blurring a copy where those are busy), blur, or a colour (#0b0c10).',
    },
    copy: {
      type: 'boolean',
      description:
        'settings with shape: leave this edit as it is and make the change on a copy beside it, named for its shape. The answer gives the copy’s node id, and both can be exported.',
    },
    fps: {
      type: 'integer',
      enum: FPS_LIST,
      description: 'settings: frames a second.',
    },
    background: {
      type: 'string',
      maxLength: 40,
      description: 'settings: the colour behind everything.',
    },
    loudness: {
      type: ['number', 'string'],
      enum: [-14, -16, -23, 'off'],
      description:
        'settings: how loud the MP4 is made, in LUFS (−14 for YouTube and social, as Fil makes it to start with; −16 for podcasts; −23 for broadcast), or "off" to leave it as mixed.',
    },
    transition: {
      type: 'string',
      enum: named(TRANSITIONS),
      description: 'transitions: the one between every scene (null for cuts).',
    },
    transition_duration: {
      type: 'number',
      minimum: 0.1,
      maximum: 3,
      description: 'transitions: seconds.',
    },
    set: VIDEO_SET,
  },
  required: ['op'],
  additionalProperties: false,
};
const VIDEO_NODE = {
  ...ID,
  description: 'A Video edit node, from make_video or get_canvas.',
};
// A mark on a Drawing node, as src/backend/draw/marks.js keeps it, and a
// change to one there (server/agentDrawing.js).
const END = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      maxLength: 40,
      description:
        'The mark it holds on to: a ref from add, or a mark’s id from get_drawing.',
    },
    nx: {
      type: 'number',
      minimum: 0,
      maximum: 1,
      description:
        'Where on that mark, 0 to 1 across its box (0.5, its middle, unless set).',
    },
    ny: { type: 'number', minimum: 0, maximum: 1 },
  },
  required: ['id'],
  additionalProperties: false,
};
const MARK_FIELDS = {
  t: {
    type: 'string',
    enum: [
      'geo',
      'note',
      'text',
      'arrow',
      'line',
      'draw',
      'highlight',
      'stamp',
    ],
    description: 'What it is.',
  },
  x: {
    type: 'number',
    description:
      'Its left (a stamp’s middle), in the board’s units from its top left corner.',
  },
  y: { type: 'number', description: 'Its top (a stamp’s middle).' },
  w: {
    type: 'number',
    minimum: 1,
    description:
      'Its width. Left out, the size the studio gives one (a sticky note 200, a shape 160, text as wide as its words).',
  },
  h: {
    type: 'number',
    minimum: 1,
    description: 'Its height. Left out, as tall as its words need.',
  },
  geo: { type: 'string', enum: GEOS, description: 'geo: its shape.' },
  text: {
    type: 'string',
    maxLength: 5000,
    description:
      'Its words: in a shape or sticky note, as text, or on an arrow or line.',
  },
  pts: {
    type: 'array',
    items: { type: 'number' },
    maxItems: MAX_POINTS * 2,
    description:
      'From x, y: an arrow’s or line’s two ends, [x1, y1, x2, y2] (left out when sb and eb hold both); a stroke’s points, [x0, y0, x1, y1, …].',
  },
  sb: {
    ...END,
    description:
      'An arrow’s or line’s start, held on to a mark: it follows that mark when it moves.',
  },
  eb: { ...END, description: 'Its end, held on to a mark.' },
  start: {
    type: 'string',
    enum: HEADS,
    description: 'The head at its start (none unless set).',
  },
  end: {
    type: 'string',
    enum: HEADS,
    description: 'The head at its end (an arrow’s is arrow).',
  },
  bend: {
    type: 'number',
    description:
      'How far its middle bends to one side, in board units (0, straight).',
  },
  e: {
    type: 'string',
    maxLength: 16,
    description: `stamp: its emoji, such as ${STAMPS.slice(0, 6).join(' ')}.`,
  },
  s: {
    type: 'number',
    minimum: 16,
    maximum: 800,
    description: 'stamp: how big (56 unless set).',
  },
  color: { type: 'string', enum: COLORS },
  size: {
    type: 'string',
    enum: SIZES,
    description: 'Its line and words: s, m (the default), l or xl.',
  },
  fill: {
    type: 'string',
    enum: FILLS,
    description: 'geo and draw: none, semi (a light tint), solid or pattern.',
  },
  dash: {
    type: 'string',
    enum: DASHES,
    description:
      'Its line: draw (hand-drawn, the default), solid, dashed or dotted.',
  },
  font: {
    type: 'string',
    enum: DRAW_FONTS,
    description:
      'Its words: draw (hand-written, the default), sans, serif or mono.',
  },
  align: { type: 'string', enum: ALIGNS },
  op: { type: 'number', minimum: 0.1, maximum: 1, description: 'Opacity.' },
};
const MARKS = {
  type: 'array',
  maxItems: 200,
  description: 'New marks, drawn on top in the order given.',
  items: {
    type: 'object',
    properties: {
      ref: {
        type: 'string',
        maxLength: 40,
        description:
          'A name of your own for it, such as "start", so arrows in this call can hold on to it (sb, eb).',
      },
      ...MARK_FIELDS,
    },
    required: ['t'],
    additionalProperties: false,
  },
};
const DRAWING = {
  ...ID,
  description: 'A Drawing node, from get_canvas or add_drawing.',
};
// The effects a whole picture takes (the Edit tab's Effects tool): its
// pixels' and blur, nothing reaching past its edges.
const PICTURE_EFFECTS = effectsFor('picture');
const PICTURE_EFFECT = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: PICTURE_EFFECTS.map((e) => e.id) },
    amount: { type: 'number' },
    size: { type: 'number' },
    softness: { type: 'number' },
    angle: { type: 'number' },
    blur: { type: 'number' },
    color: { type: 'string', maxLength: 40 },
    opacity: { type: 'number' },
    hidden: { type: 'boolean' },
  },
  required: ['type'],
  additionalProperties: false,
};

// A layer's effects: all of them on a picture, the layer's own on words.
const LAYER_EFFECT = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: EFFECTS.map((e) => e.id) },
    amount: { type: 'number' },
    size: { type: 'number' },
    softness: { type: 'number' },
    x: { type: 'number' },
    y: { type: 'number' },
    angle: { type: 'number' },
    blur: { type: 'number' },
    color: { type: 'string', maxLength: 40 },
    opacity: { type: 'number' },
    hidden: { type: 'boolean' },
  },
  required: ['type'],
  additionalProperties: false,
};

export const TOOL_SPECS = [
  {
    name: 'get_account',
    title: 'This Fil and its keys',
    description:
      'Whose Fil this is, which providers have an API key (what can be generated), and the workspaces.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'list_models',
    title: 'Models and prices',
    description:
      'The models you can generate with, by kind (image, video, 3d, code, audio): their ids, the settings each takes, how many reference files it reads, and what a run costs at its default settings. Upscale, background removal, rigging and animation are image and 3D models too, as are Tripo’s tools on a wired 3D model: Split into parts, Retexture, Retopology, Upscale textures and Convert to FBX, each a node whose result feeds the next (an FBX ends the line).',
    inputSchema: {
      type: 'object',
      properties: { kind: { ...KIND, description: 'Only this kind.' } },
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'mesh_gradient',
    title: 'Create editable mesh gradient',
    description:
      'Build data-fil-shader for a Fil HTML layer. Colours are row-major hex, coordinates optional normalized x y pairs. Optional handles in groups of four numbers, zero-based point, side (left 0, right 1, top 2, bottom 3), relative dx and dy. Returns markup attributes only.',
    inputSchema: {
      type: 'object',
      properties: {
        columns: { type: 'integer', minimum: 2, maximum: 64 },
        rows: { type: 'integer', minimum: 2, maximum: 64 },
        colors: {
          type: 'array',
          maxItems: 4096,
          items: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
        },
        handles: {
          type: 'array',
          minItems: 4,
          maxItems: 65536,
          items: { type: 'number' },
        },
        points: {
          type: 'array',
          maxItems: 8192,
          items: { type: 'number', minimum: 0, maximum: 1 },
        },
      },
      required: ['columns', 'rows', 'colors'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'list_canvases',
    title: 'Find canvases',
    description:
      'Canvases in your workspaces, newest first, with links to open them. Filter by workspace or by name.',
    inputSchema: {
      type: 'object',
      properties: {
        workspace_id: {
          ...ID,
          description: 'Only this workspace (from get_account).',
        },
        query: {
          type: 'string',
          maxLength: 100,
          description: 'Part of the canvas’s name.',
        },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'create_canvas',
    title: 'Create a canvas',
    description:
      'Makes a new, empty canvas and returns its link. Give it a name that says what it’s for.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', maxLength: 100 },
        workspace_id: {
          ...ID,
          description:
            'Where it goes (from get_account). Your personal workspace if left out.',
        },
      },
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'get_canvas',
    title: 'Read a canvas',
    description:
      'Everything on a canvas: each node (prompts, documents, skills, files and generation nodes) with its settings, status, note, every run it made and its outputs with links (sounds and videos with their format and length in seconds), and how they’re connected. A video made into a storyboard (frames across it, each stamped with its time, made while the canvas is open in Fil) has its storyboard_url, and the newest three come with the answer as pictures, so you can see what’s in them. Use it before changing a canvas, and to read its history. A big canvas comes 100 nodes at a time, top to bottom (offset gives the next), and page, section and query read part of it.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        page: {
          type: 'string',
          maxLength: 40,
          description:
            'Only the nodes and sections on this page (its id, from an answer without it).',
        },
        section: {
          type: 'string',
          maxLength: 40,
          description: 'Only the nodes this section holds (its id).',
        },
        query: {
          type: 'string',
          maxLength: 120,
          description:
            'Only nodes whose line has these words: their name, kind, prompt or file.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 300,
          description: 'How many nodes, top to bottom (100 when left out).',
        },
        offset: {
          type: 'integer',
          minimum: 0,
          maximum: 100000,
          description:
            'Nodes to skip first, for the next part of a big canvas.',
        },
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'search_library',
    title: 'Search the library',
    description:
      'Files in your library (everything generated or uploaded), newest first, by words in their name or prompt and by kind (image, video, 3d, code, audio, pdf, or file: a Drive’s, or a Lottie or Rive animation), with links; sounds and videos with their format and length in seconds. Each word of query has to be there, in any order, dots and all; exact matches a whole name. A long list comes a page at a time: offset gives the next. A file’s asset_id can go on a canvas with add_file.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', maxLength: 200 },
        exact: {
          type: 'boolean',
          description:
            'query is a file’s whole name, in any case: “Camera · 31 Oct 18.38 · clean.m4a”.',
        },
        offset: {
          type: 'integer',
          minimum: 0,
          maximum: 100000,
          description: 'How many files to skip, as the last page said.',
        },
        kind: {
          type: 'string',
          enum: ['image', 'video', '3d', 'code', 'audio', 'pdf', 'file'],
        },
        workspace_id: { ...ID, description: 'Only this workspace.' },
        limit: { type: 'integer', minimum: 1, maximum: 40 },
      },
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'list_skills',
    title: 'Workspace skills',
    description:
      'The skills installed in your workspaces, which Fil’s own agents read when a request fits one: each one’s name, what it’s for and when to use it, where it came from, and its files. Only skills turned on are listed. Read one with read_skill before work its description fits, and follow it.',
    inputSchema: {
      type: 'object',
      properties: {
        workspace_id: {
          ...ID,
          description: 'Only this workspace (from get_account).',
        },
      },
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'read_skill',
    title: 'Read a skill',
    description:
      'Reads a skill installed in one of your workspaces (list_skills names them): its SKILL.md, or another of its files by its path (references/…, scripts/…) when the SKILL.md says to read it. A long file comes in parts: a read cut short says where to go on from.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          maxLength: 64,
          description: 'The skill’s name, as list_skills gives it.',
        },
        file: {
          type: 'string',
          maxLength: 240,
          description:
            'A file in the skill, by its path; SKILL.md when left out.',
        },
        from: {
          type: 'integer',
          minimum: 0,
          description: 'Where to go on reading a long file, in characters.',
        },
        workspace_id: {
          ...ID,
          description:
            'The workspace it’s in, when a skill of that name is in more than one.',
        },
      },
      required: ['name'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'add_prompt',
    title: 'Add a prompt',
    description:
      'Adds a prompt node: text that feeds the generation nodes it’s connected to (several prompts join in order). Use into to connect it to generation nodes. Files or documents linked into a prompt go to whatever it feeds.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        text: { type: 'string', maxLength: 6000 },
        name: { type: 'string', maxLength: 60 },
        into: NODES('Generation nodes this prompt feeds.'),
        ...NOTE,
        ...POSITION,
        ...PAGE,
      },
      required: ['canvas_id', 'text'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_document',
    title: 'Add a document',
    description:
      'Adds a Markdown or text document (a brief, notes, copy, a spec) as a node. Connected into a generation node or a prompt, it goes along as reference text. Markdown shows pictures: ![Kling](facet:asset/<id>) for a picture in the library (upload_file or search_library first), or an https address; ![Kling|48](…) makes it 48 pixels wide (|120x40 sets both), as for a logo at the top. With calculator true it is a calculator instead, as Soulver is: plain lines, one sum each, written as a person would ("Flights to Tokyo $1,240", "Hotel 4 nights at $180", "20% off $80", "5 km in miles", "$100 in EUR", "days until Dec 25", "rent = $1,500" then "rent × 12", "sum" for the lines above up to a blank line or a "# heading", "// comments", and links, [Invoice 12](https://…) or an address as it is, shown by name and never part of the sum), each line\u2019s answer shown beside it, worked out as it\u2019s typed (money converted at the day\u2019s ECB rates); get_canvas and read_file show the answers. With table true it is a table instead, as FigJam\u2019s are: its text a Markdown table, header row first (<br> for a new line inside a cell, \\| for a | in one), shown as rows and columns people type in, colour and size on the canvas.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        name: {
          type: 'string',
          maxLength: 80,
          description:
            'e.g. brief.md, or a calculator\u2019s name, e.g. Trip budget',
        },
        text: {
          type: 'string',
          maxLength: 2097152,
          description:
            'Up to 2 MB. Past 9,000 bytes it\u2019s kept as a file of its own.',
        },
        calculator: {
          type: 'boolean',
          description:
            'A calculator: its text is lines of sums, each answered beside it.',
        },
        table: {
          type: 'boolean',
          description:
            'A table: its text is a Markdown table, its header row first.',
        },
        into: NODES('Generation nodes or prompts it feeds.'),
        ...NOTE,
        ...POSITION,
        ...PAGE,
      },
      required: ['canvas_id', 'name', 'text'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_skill',
    title: 'Add a skill',
    description:
      'Adds an agent skill (a SKILL.md: a name, when to use it, and instructions) as a document node. Connected into a generation node, its instructions guide that run; it’s also how the canvas keeps a reusable recipe. turn_into_skill writes one from a finished flow instead.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        name: {
          type: 'string',
          maxLength: 60,
          pattern: '^[a-z0-9][a-z0-9-]*$',
          description: 'kebab-case, e.g. product-hero-shots',
        },
        description: {
          type: 'string',
          maxLength: 400,
          description: 'What it does and when to use it.',
        },
        instructions: {
          type: 'string',
          maxLength: 2000000,
          description: 'The skill’s Markdown body.',
        },
        into: NODES('Generation nodes it guides.'),
        ...NOTE,
        ...POSITION,
        ...PAGE,
      },
      required: ['canvas_id', 'name', 'description', 'instructions'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_file',
    title: 'Add a file',
    description:
      'Puts a file on the canvas as a file node: one from your library (asset_id, from search_library, get_canvas or an upload_file upload), or an image, sound, video, GLB model, PDF, or Lottie or Rive animation from a public link (url), which is saved to your library first. A Lottie (a Lottie JSON or a .lottie dotLottie) or Rive (.riv) animation plays on its node, round and round, its full view taking the pointer for a Rive state machine; a JSON file is taken as a Lottie only when it reads as one (layers, w, h, fr, ip, op). Images and videos feed generation nodes as references; a GLB shows as a 3D model you can turn. A PDF is a document node showing its pages, as one dropped on the canvas is: its text is read, and goes along as reference text when it’s connected into a generation node or a prompt. A sound plays on the canvas (with its name, length and format) and can be wired into an audio node or a prompt as the sound its new versions are compared with; no audio model listens to it. Wired into a HeyGen talking photo (heygen-avatar-iv, heygen-avatar-v, heygen-avatar-6 or heygen-avatar-6-turbo) beside its photo, it is what the person says, lip-synced, instead of the prompt.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        asset_id: { ...ID, description: 'A library file.' },
        url: {
          type: 'string',
          maxLength: 2048,
          description:
            'A public link to an image (PNG, JPEG, WebP, GIF or SVG, up to 4 MB), audio (WAV, MP3, M4A/AAC, OGG or FLAC), video (MP4, MOV or WebM), a GLB model (glTF 2.0) or a PDF, up to 50 MB. Audio, video, models and PDFs are known by their bytes.',
        },
        name: { type: 'string', maxLength: 120 },
        into: NODES('Generation nodes or prompts it feeds.'),
        ...NOTE,
        ...POSITION,
        ...PAGE,
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: { ...WRITE, openWorldHint: true },
  },
  {
    name: 'upload_file',
    title: 'Upload files from this computer',
    description: `For files on the user’s computer, which add_file can’t reach: returns an address to send them to with curl (curl -T <file> <address>), good for any number of files for an hour. Each upload saves the file to the canvas’s workspace library, unchanged and with its name, and answers with its asset_id (sounds and videos also with their format and length, PDFs with their pages); add_file then puts it on the canvas (a PDF as a document showing its pages, its text read for prompts). Takes images (PNG, JPEG, WebP, GIF or SVG), audio (WAV, MP3, M4A/AAC, OGG or FLAC), video (MP4, MOV or WebM), 3D models (GLB, glTF 2.0), PDFs, and Lottie (a Lottie JSON or a .lottie) and Rive (.riv) animations, known by their bytes, up to 4 MB each that way (a Lottie answers with its size, frame rate and length). Larger audio, video, models, PDFs and animations, up to ${BIGGEST}, go straight to storage in three curl steps the answer spells out. With drive, the address takes any file instead (a ZIP, a PDF to download, an HTML page, fonts…, up to ${BIGGEST}) and puts each in that Drive, folders kept by the path sent after the address, each answering with a link (url) that downloads it on this computer for a day.`,
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        drive: {
          type: 'string',
          maxLength: 60,
          description:
            'Put the files in a Drive, a node of files with download links: a Drive node’s id on this canvas (get_canvas), or a name to make a new Drive.',
        },
        ...NOTE,
        ...POSITION,
        page: {
          ...PAGE_FIELD,
          description:
            'With drive, for a new Drive: which of the canvas’s pages it goes on, a page’s id from get_canvas (or its name). The home page when left out.',
        },
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: { ...WRITE, openWorldHint: true },
  },
  {
    name: 'add_node',
    title: 'Add a generation node',
    description:
      'Adds a generation node (image, video, 3d, code or audio) with its model and settings, wired from inputs, waiting for Generate. Nothing runs or costs anything until generate. Returns its price when it has a prompt.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        kind: KIND,
        prompt: {
          type: 'string',
          maxLength: 4000,
          description: 'The node’s own prompt, after any connected prompts.',
        },
        name: { type: 'string', maxLength: 60 },
        inputs: NODES(
          'Nodes that feed it: prompts, documents, skills, files, or other generation nodes whose result it uses.',
          30,
        ),
        ...SETTINGS,
        ...NOTE,
        ...POSITION,
        ...PAGE,
      },
      required: ['canvas_id', 'kind'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_nodes',
    title: 'Add many nodes at once',
    description:
      'Adds up to 60 nodes and 120 links in one call, for building a large board: prompts, documents, library files (asset_id, from upload_file or search_library; a PDF shows as a document, its text read) and generation nodes, each with an optional ref you name, then links by ref or by existing node id. Nothing runs or costs anything (generate with max_cents 0 prices a node). A node given x and y goes there, or the nearest free spot below it; others go in rows of four under what’s on the canvas. All go on one page of the canvas (page). Returns each ref’s node id. Call it again for more.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        nodes: {
          type: 'array',
          minItems: 1,
          maxItems: 60,
          description:
            'Each: type (prompt, document, file or node); ref (your name for it in this call); name; note; x and y. A prompt takes text; a document name and text; a file asset_id; a node kind, prompt and the settings add_node takes (model, duration, loop, prompt_influence, aspect_ratio…).',
          items: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['prompt', 'document', 'file', 'node'],
              },
              ref: { type: 'string', maxLength: 60 },
              name: { type: 'string', maxLength: 80 },
              text: {
                type: 'string',
                maxLength: 2097152,
                description:
                  'A prompt’s text (up to 9,000 characters), or a document’s (up to 2 MB).',
              },
              asset_id: ID,
              kind: KIND,
              prompt: { type: 'string', maxLength: 4000 },
              ...SETTINGS,
              ...NOTE,
              ...POSITION,
            },
            required: ['type'],
          },
        },
        links: {
          type: 'array',
          maxItems: 120,
          description:
            'Each { from, to }: a ref from nodes, or the id of a node already on the canvas. The same rules as connect.',
          items: {
            type: 'object',
            properties: {
              from: { type: 'string', maxLength: 60 },
              to: { type: 'string', maxLength: 60 },
            },
            required: ['from', 'to'],
          },
        },
        page: {
          ...PAGE_FIELD,
          description:
            'Which of the canvas’s pages they all go on: a page’s id from get_canvas (or its name). Leave out for the page of the nodes already there they’re linked to, else the home page. A link joins two nodes on one page. Not a website’s pages (add_page).',
        },
      },
      required: ['canvas_id', 'nodes'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'connect',
    title: 'Connect nodes',
    description:
      'Links prompts, documents, skills, files and results to the nodes they feed. A drawing sends a PNG. Audio can feed a prompt, an audio node or a talking photo. Muse Video 2 takes up to five sounds as references. Name inputs @Image1, @Video1 and @Audio1. Use @PreviousVideo to extend the first clip.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        from: NODES('The nodes that feed.', 30),
        to: { ...NODE, description: 'The node they feed.' },
      },
      required: ['canvas_id', 'from', 'to'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'update_node',
    title: 'Change a node',
    description:
      'Changes a node: a prompt’s or document’s text, a generation node’s prompt, model or settings, a camera recording’s teleprompter script, a recording’s clean voice, any node’s name, note, position, width, or the canvas page it’s on. A change to a generation node applies to its next run; earlier runs stay in its history. Given a section’s id, it renames, re-icons, resizes or moves the section, and moving it moves what it holds.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: NODE,
        name: { type: 'string', maxLength: 80 },
        text: {
          type: 'string',
          maxLength: 2097152,
          description:
            'A prompt’s text (up to 9,000 characters), or a document’s (up to 2 MB).',
        },
        prompt: {
          type: 'string',
          maxLength: 4000,
          description: 'A generation node’s own prompt.',
        },
        pick: {
          ...ID,
          description:
            'Which of a generation node’s outputs it feeds forward (an asset_id from its runs).',
        },
        script_doc: {
          ...ID,
          description:
            'A camera recording’s teleprompter script: a document node on this canvas, read as it changes. The recorder shows it.',
        },
        script_text: {
          type: 'string',
          maxLength: 50000,
          description:
            'A camera recording’s teleprompter script as text, instead of a document. An empty one clears it.',
        },
        clean_voice: {
          type: 'boolean',
          description:
            'A voice, camera or screen recording’s clean voice: true (as every recording starts) cleans each new take once it’s in, with Cleanvoice taking the background noise out, giving the voice studio sound and normalising it to -16 LUFS (the take as it was stays in the library); false turns it off for this recording. It costs about $0.02 a minute of the take, on Cleanvoice. get_canvas shows each recording’s.',
        },
        clean_now: {
          type: 'boolean',
          description:
            'true cleans the recording’s voice now, from its take as it was (as clean_voice would once a take is in), within max_cents (0 gives the price). A camera recording’s node becomes a video with the clean voice; a voice recording’s, the clean sound; a screen recording’s next video has it. check_node says when it’s done.',
        },
        max_cents: {
          ...PAY.max_cents,
          description:
            'With clean_now: the most it may spend. 0 returns the price without running.',
        },
        match_pages: {
          type: 'boolean',
          description:
            'A code node fed pages: true makes each run a new page in their look (their colours, type, textures and motion), not an edit of them, as the pages a chat plans from a style do; false makes its run edit the one page wired in. An edit of a page leaves it out.',
        },
        ...SETTINGS,
        note: {
          ...NOTE.note,
          description: `${NOTE.note.description} An empty note removes it.`,
        },
        ...POSITION,
        width: {
          type: 'number',
          minimum: 200,
          maximum: 20000,
          description: 'A node’s width, 200 to 560; a section’s, up to 20000.',
        },
        height: {
          type: 'number',
          minimum: 160,
          maximum: 20000,
          description:
            'A section’s height. Nodes are as tall as what they show.',
        },
        icon: SECTION_ICON_FIELD,
        page: {
          ...PAGE_FIELD,
          description:
            'Moves it to another of the canvas’s pages (a page’s id from get_canvas, or its name), as Move to page does in Fil: a section with what it holds, a Website node with its pages and parts, keeping their places unless x and y say where. Links to what stays behind are cut, since a link joins two nodes on one page. Not a website’s pages.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: { ...WRITE, idempotentHint: true },
  },
  {
    name: 'remove_node',
    title: 'Remove a node',
    description:
      'Removes a node and its links from the canvas. The node goes to the Trash, with its results unless another node shows them, and the person can restore it from there, its links with it. Given a section’s id, it removes only the frame: what it held stays where it is.',
    inputSchema: {
      type: 'object',
      properties: { canvas_id: CANVAS, node_id: NODE },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'add_section',
    title: 'Add a section',
    description:
      'Adds a section: a named frame that groups nodes on the canvas, as in Figma, drawn under them. Give node_ids to frame those nodes (and sections), with padding around them, or x and y for an empty one (960 × 640 unless width and height say otherwise). Moving a section with update_node moves everything inside it; remove_node on it removes only the frame.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        name: {
          type: 'string',
          maxLength: 80,
          description: 'Its title, e.g. “Moodboard” or “Launch video”.',
        },
        icon: SECTION_ICON_FIELD,
        node_ids: {
          ...NODES(
            'Nodes (or sections) to frame. Leave out for an empty section.',
          ),
          maxItems: 200,
        },
        ...POSITION,
        ...PAGE,
        width: { type: 'number', minimum: 240, maximum: 20000 },
        height: { type: 'number', minimum: 160, maximum: 20000 },
        padding: {
          type: 'number',
          minimum: 0,
          maximum: 400,
          description: 'Space around the nodes it frames (48 unless set).',
        },
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_canvas_page',
    title: 'Add a canvas page',
    description:
      'Adds a page to the canvas, as in Figma: a board of its own, with its own nodes, sections and positions, listed under Pages in Layers in Fil. Empty (named “Page 2” and on unless name says), a copy of another page with everything on it (copy_of, as Duplicate page does: each node, section, link and note where it was, the copies keeping the originals’ results and settings), or with the nodes and sections you name moved onto it (node_ids, as Move to page › New page does: a section with what it holds, links to what stays behind cut). It goes last, after the page it copies, or where position says. A canvas of one page has its page saved first, as the home page, with everything on the canvas. Answers with its id and link: give page that id on add_prompt, add_node, add_nodes and the other tools that add nodes to build on it. Not a website’s page (add_page). Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        name: {
          type: 'string',
          maxLength: 80,
          description:
            'Its name, such as “Shots” or “v2”: no other page’s. Leave out for “Page 2” and on, or “<page> copy” for a copy.',
        },
        copy_of: {
          ...PAGE_FIELD,
          description:
            'A page to duplicate, with everything on it: its id from get_canvas (or its name).',
        },
        node_ids: {
          ...NODES(
            'Nodes or sections to move onto the new page, as Move to page does: a section with what it holds, a Website node with its pages and parts, each keeping its place.',
          ),
          maxItems: 200,
        },
        position: {
          type: 'integer',
          minimum: 1,
          maximum: 500,
          description:
            'Where it goes in the list of pages: 1 for first. Leave out for last (a copy: right after its page).',
        },
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'update_canvas_page',
    title: 'Change a canvas page',
    description:
      'Renames a page of the canvas, moves it in the list of pages, or deletes it, as its menu under Pages in Layers does in Fil. Deleting a page deletes everything on it, its nodes to the Trash (the person can restore them from there), and links from them to other pages; a canvas keeps one page at least, and when the home page goes, the page beside it is home. A page that holds nodes is deleted only when nodes_to_trash says how many, as Fil asks first: called without it, nothing changes and it says how many. Not a website’s page. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        page: {
          ...PAGE_FIELD,
          description: 'The page: its id from get_canvas (or its name).',
        },
        name: {
          type: 'string',
          maxLength: 80,
          description: 'Its new name: no other page’s.',
        },
        position: {
          type: 'integer',
          minimum: 1,
          maximum: 500,
          description: 'Where it goes in the list of pages: 1 for first.',
        },
        remove: {
          type: 'boolean',
          description: 'true deletes the page and everything on it.',
        },
        nodes_to_trash: {
          type: 'integer',
          minimum: 0,
          description:
            'With remove, how many nodes the page holds, which go to the Trash with it: the number the call without it gave, once the user has said yes.',
        },
      },
      required: ['canvas_id', 'page'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'arrange',
    title: 'Organize a canvas',
    description:
      'Organizes nodes in one call, as Organize in Fil’s canvas chat does: give groups of nodes, each laid out on its own and framed as a section with its title, and the groups go side by side in rows from where the nodes were, none overlapping. A group’s layout: flow (the default: wired nodes left to right as they flow, a node beside the first one it’s fed from, the rest in rows), grid (even rows in the order given), row or column. A section already named like a group is reused, keeping its icon; one left holding only nodes moved goes; nodes left out stay where they are, moved down if they’d be in the way. To organize the whole canvas, put every node in a group (get_canvas lists them). Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        groups: {
          type: 'array',
          minItems: 1,
          maxItems: 40,
          description:
            'The groups, in the order they’re placed: left to right, then down.',
          items: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                maxLength: 80,
                description:
                  'Its section’s name, two to four words, e.g. “Moodboard”; "" for a group with no section.',
              },
              layout: {
                type: 'string',
                enum: LAYOUTS,
                description: 'flow (the default), grid, row or column.',
              },
              node_ids: {
                ...NODES(
                  'Its nodes, in order. A node named in two groups goes in the first.',
                ),
                minItems: 1,
                maxItems: 500,
              },
              icon: SECTION_ICON_FIELD,
            },
            required: ['title', 'node_ids'],
            additionalProperties: false,
          },
        },
      },
      required: ['canvas_id', 'groups'],
      additionalProperties: false,
    },
    annotations: { ...WRITE, idempotentHint: true },
  },
  {
    name: 'add_drawing',
    title: 'Add a drawing',
    description: `Adds a Drawing node: a board to sketch on, as in FigJam or tldraw, ${BOARD_W} × ${BOARD_H} unless width and height say otherwise, and draws its first marks on it (draw says how marks are written). Use it for a diagram, a flow, a timeline or plan at a glance, a sketch for a picture to follow: wired into a generation node with connect, it’s sent a picture of its board. Free.`,
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        name: {
          type: 'string',
          maxLength: 80,
          description:
            'Its name, e.g. “Launch plan”. Drawing 1, 2… when left out.',
        },
        ...POSITION,
        ...PAGE,
        width: {
          type: 'number',
          minimum: BOARD_MIN_W,
          maximum: BOARD_MAX - BOARD_INSET * 2,
          description: `The board’s width (${BOARD_W} unless set).`,
        },
        height: {
          type: 'number',
          minimum: BOARD_MIN_H,
          maximum: BOARD_MAX,
          description: `Its height (${BOARD_H} unless set).`,
        },
        marks: MARKS,
        ...NOTE,
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'get_drawing',
    title: 'Read a drawing',
    description:
      'The marks on a Drawing node, top to bottom, each with its id (for draw to change or remove it), what it is, its box on the board, its words and its fields as draw takes them (a stroke’s points counted, not listed), with a picture of the board. get_canvas sums each drawing up; this reads one whole.',
    inputSchema: {
      type: 'object',
      properties: { canvas_id: CANVAS, node_id: DRAWING },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'draw',
    title: 'Draw on a drawing',
    description:
      'Adds, changes and removes marks on a Drawing node, live in every open tab. Places are in the board’s units from its top left corner (get_canvas and get_drawing give its size). A mark is t "geo" (a shape: geo, x, y, w, h, and words inside it), "note" (a sticky note: x, y and words; 200 square unless w and h say otherwise, growing for its words), "text" (x, y and words; w to wrap them), "arrow" or "line" (pts [x1, y1, x2, y2] from x, y; or sb and eb, which hold its ends on to two marks by their ref or id, so it follows them when they move; heads start and end; bend; words on it), "draw" or "highlight" (a pen or highlighter stroke: pts [x0, y0, x1, y1, …] from x, y) or "stamp" (an emoji e at x, y). Style: color, size, fill, dash, font, align, op. change gives a mark’s id and only the fields that change (null clears one); remove gives ids, and those marks go as they do in the studio, where Undo brings them back. Up to 200 marks a call, 10,000 on a drawing. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: DRAWING,
        add: MARKS,
        change: {
          type: 'array',
          maxItems: 200,
          description:
            'Marks on it to change, by id (get_drawing gives them), with the fields that change.',
          items: {
            type: 'object',
            properties: {
              id: { ...ID, description: 'The mark, from get_drawing.' },
              ...MARK_FIELDS,
            },
            required: ['id'],
            additionalProperties: false,
          },
        },
        remove: {
          type: 'array',
          items: ID,
          maxItems: 200,
          description: 'Marks to take off it, by id (get_drawing gives them).',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'generate',
    title: 'Generate',
    description:
      'Runs a generation on the canvas with the user’s own API keys, as its Generate button does. Either run an existing node (node_id), or give kind and prompt to add a prompt and a generation node wired together, plus any inputs, and run it. Spends up to max_cents and never more: max_cents 0 returns the price and leaves the node waiting. Returns at once; check_node gets the result.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'Run this generation node (its connected prompts and files go with it).',
        },
        kind: KIND,
        prompt: {
          type: 'string',
          maxLength: 4000,
          description:
            'For a new node: becomes a prompt node wired into it. For node_id: replaces the node’s own prompt.',
        },
        name: { type: 'string', maxLength: 60 },
        inputs: NODES(
          'For a new node: files, documents, skills or results that feed it.',
          30,
        ),
        page: {
          ...PAGE_FIELD,
          description: `For a new node: ${PAGE_FIELD.description.replace(/^W/, 'w')}`,
        },
        ...SETTINGS,
        ...PAY,
      },
      required: ['canvas_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'make_final',
    title: 'Make a draft final',
    description:
      'Makes a finished Seedance 2.5 draft (a video made with draft true) final: the same take, with its prompt, pictures, length, shape and sound, made again at 1080p from the draft, as a new run of its node beside the draft, as the node’s Make final does. A draft can be made final for 14 days. Spends up to max_cents (0 returns the price: as much as a 1080p clip of its length, $2.87 for 5 s).',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: { ...NODE, description: 'The Video node the draft is on.' },
        asset_id: {
          ...ID,
          description:
            'Which of its videos, when it has several drafts (check_node lists them); the one it shows when left out.',
        },
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'edit_image',
    title: 'Edit an image',
    description:
      'Edits an image on the canvas by describing the change (“make the sky stormy”, “remove the logo”): adds an Edit node fed by the image and runs it, as the canvas’s image editor does. The original stays. Spends up to max_cents (0 returns the price). Warmer, brighter, more contrast, black and white, grain, blur or a vignette is apply_effects, free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to edit.',
        },
        prompt: {
          type: 'string',
          maxLength: 4000,
          description: 'The change to make.',
        },
        areas: {
          type: 'array',
          minItems: 1,
          maxItems: 12,
          description:
            'Change only these parts, as Inpaint’s marks do: everything past a short fade around them is put back exactly as it was. Each is a box in shares of the picture from its top left (0 to 1). A box a little larger than the thing itself blends best; what’s drawn past it is cut off. On GPT Image, unless another model that takes marks is asked for.',
          items: {
            type: 'object',
            properties: {
              find: {
                type: 'string',
                maxLength: 200,
                description:
                  'Words for what to mark, such as “the hammer”, instead of a box: Claude finds it, a small call on the user’s Anthropic key. A box is surer when you know where it is.',
              },
              x: { type: 'number', minimum: 0, maximum: 1 },
              y: { type: 'number', minimum: 0, maximum: 1 },
              width: { type: 'number', minimum: 0, maximum: 1 },
              height: { type: 'number', minimum: 0, maximum: 1 },
              prompt: {
                type: 'string',
                maxLength: 400,
                description:
                  'The change for this box, when it’s not the same as the others. Leave out for prompt.',
              },
            },
            additionalProperties: false,
          },
        },
        invert: {
          type: 'boolean',
          description:
            'With areas: keep them as they are and change everything else.',
        },
        soften: {
          type: 'integer',
          minimum: 0,
          maximum: 100,
          description:
            'With areas: how far the change fades past each box, as Inpaint’s Soften. 100 is 4% of the picture’s longer side. Boxes fade up to 2.5% anyway, small ones less, so set this only to go further.',
        },
        model: {
          type: 'string',
          maxLength: 60,
          description:
            'An image model that reads images. Nano Banana 3.0, the default image model, by default.',
        },
        aspect_ratio: {
          ...SETTINGS.aspect_ratio,
          description: 'Leave out to keep the image’s shape.',
        },
        count: SETTINGS.count,
        quality: SETTINGS.quality,
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'prompt', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'outpaint_image',
    title: 'Extend an image past its edges',
    description:
      'Extends an image on the canvas past its edges, as the Edit tab’s Outpaint does: adds an Outpaint node fed by the image and runs it, on GPT Image, filling the new space to match. The original stays. Spends up to max_cents (0 returns the price).',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to extend.',
        },
        left: {
          type: 'number',
          minimum: 0,
          maximum: 24,
          description:
            'New space on the left, as a share of the picture’s width: 0.5 adds half its width.',
        },
        top: {
          type: 'number',
          minimum: 0,
          maximum: 24,
          description: 'New space above, as a share of the picture’s height.',
        },
        right: {
          type: 'number',
          minimum: 0,
          maximum: 24,
          description:
            'New space on the right, as a share of the picture’s width.',
        },
        bottom: {
          type: 'number',
          minimum: 0,
          maximum: 24,
          description: 'New space below, as a share of the picture’s height.',
        },
        prompt: {
          type: 'string',
          maxLength: 2000,
          description:
            'What goes in the new space, when it isn’t just more of the scene.',
        },
        model: {
          type: 'string',
          maxLength: 60,
          description:
            'An image model that takes marks. The first set up, GPT Image, by default.',
        },
        count: SETTINGS.count,
        quality: SETTINGS.quality,
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'relight_image',
    title: 'Relight an image',
    description:
      'Puts an image on the canvas under another light, as the Edit tab’s Relight does: adds a Relight node beside it, wired from it, and runs it within max_cents (0 to get the price). By default only the light changes: faces, words and detail stay the picture’s own pixels, at its full size, with the light softer than a full redraw (keep_detail false redraws it, for stronger neon or a crisp rim). Wait with check_node.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to use.',
        },
        look: {
          type: 'string',
          enum: [
            'golden',
            'noon',
            'overcast',
            'blue',
            'studio',
            'neon',
            'candle',
          ],
          description: 'The kind of light. Golden hour by default.',
        },
        strength: {
          type: 'string',
          enum: ['soft', 'clear', 'bold'],
          description: 'How strong it is. Clear by default.',
        },
        lamp_x: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description:
            'Where the light comes from across the picture, from its left. 0.22 by default.',
        },
        lamp_y: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description:
            'Where the light comes from down the picture, from its top. 0.2 by default.',
        },
        behind: {
          type: 'boolean',
          description: 'The light is behind the subject, for a rim round it.',
        },
        keep_detail: {
          type: 'boolean',
          description: 'Change only the light, on GPT Image. True by default.',
        },
        prompt: {
          type: 'string',
          maxLength: 2000,
          description: 'Anything else about the light.',
        },
        model: {
          type: 'string',
          maxLength: 60,
          description:
            'An image model that edits. GPT Image by default, which keeps the framing.',
        },
        count: SETTINGS.count,
        quality: SETTINGS.quality,
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'angle_image',
    title: 'See an image from another angle',
    description:
      'Shows an image on the canvas from another camera angle, as the Edit tab’s Angle does: adds a New angle node beside it, wired from it, and runs it within max_cents (0 to get the price). The model redraws it. Wait with check_node.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to use.',
        },
        around: {
          type: 'integer',
          minimum: -180,
          maximum: 180,
          description:
            'How far the subject turns, in degrees: 45 turns it to its right, -45 to its left, 180 shows its back.',
        },
        height: {
          type: 'integer',
          minimum: -60,
          maximum: 90,
          description:
            'How far above the subject the camera is, in degrees: 90 is straight down, negative looks up.',
        },
        distance: {
          type: 'string',
          enum: ['wide', 'same', 'close'],
          description: 'Further away, the same, or closer.',
        },
        prompt: {
          type: 'string',
          maxLength: 2000,
          description: 'Anything else that changes.',
        },
        model: {
          type: 'string',
          maxLength: 60,
          description:
            'An image model that edits. Seedream 5.0 Pro by default, which really moves the camera.',
        },
        count: SETTINGS.count,
        quality: SETTINGS.quality,
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'edit_image_text',
    title: 'Change the words in an image',
    description:
      'Reads and changes the words in an image on the canvas, as the Edit tab’s Text does. Without changes it only lists each line of words, which Claude reads (a small call on the user’s Anthropic key). With changes it adds an Edit text node beside it, wired from it, and runs it within max_cents (0 to get the price): only those lines’ boxes change, in the same lettering. Wait with check_node.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to use.',
        },
        changes: {
          type: 'array',
          minItems: 1,
          maxItems: 12,
          description: 'The lines to change, each as it reads now.',
          items: {
            type: 'object',
            properties: {
              from: {
                type: 'string',
                maxLength: 300,
                description: 'The line as it reads now.',
              },
              to: {
                type: 'string',
                maxLength: 300,
                description: 'What it should say. Empty takes it out.',
              },
            },
            required: ['from', 'to'],
            additionalProperties: false,
          },
        },
        model: {
          type: 'string',
          maxLength: 60,
          description:
            'An image model that takes marks. The first set up, GPT Image, by default.',
        },
        quality: SETTINGS.quality,
        ...PAY,
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'crop_image',
    title: 'Crop an image',
    description:
      'Crops an image on the canvas, as the Edit tab’s Crop does, kept as a new picture beside it (the original stays). Free and done at once: no model, nothing generated. Give a box in shares of the picture, or an aspect_ratio for the largest of that shape in its middle.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to crop.',
        },
        x: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description: 'The box’s left, as a share of the picture’s width.',
        },
        y: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description: 'The box’s top, as a share of the picture’s height.',
        },
        width: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description: 'The box’s width, as a share of the picture’s width.',
        },
        height: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description: 'The box’s height, as a share of the picture’s height.',
        },
        aspect_ratio: {
          type: 'string',
          maxLength: 8,
          pattern: '^[0-9]+:[0-9]+$',
          description:
            'Instead of a box: the shape, like 4:5, its largest in the middle of the picture.',
        },
        name: {
          type: 'string',
          maxLength: 60,
          description:
            'The new node’s name. Leave out for the image’s, with “· crop”.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'split_gear',
    title: 'Split a character for 3D',
    description:
      'Splits a character picture on the canvas for 3D, as the canvas’s Split for 3D does: Claude looks at it (a small call on the user’s Anthropic key) and adds, beside it, a picture node redrawing the character as a T-pose turnaround (front, side, back) without its gear, and one for each piece of gear alone (a sword, a shield, a quiver: up to four; capes and cloaks stay on the body), each fed by the picture, with a Tripo 3D node after each (the body on Ultra geometry, rigged, its motions made free by code in the 3D editor; each piece detailed, unrigged). Nothing runs: generate each picture node, then its 3D node. Made apart, the gear stays rigid and whole: once the models are made, the body’s 3D editor offers Equip gear, which puts each piece on the right bone (a sword in the hand, a shield on the forearm, a quiver on the back) so it moves with it.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The character picture: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to split.',
        },
        prompt: {
          type: 'string',
          maxLength: 2000,
          description:
            'Which character or gear, when it isn’t clear (“the knight on the left; keep the helmet on”). Leave out for the node’s own prompt.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'apply_effects',
    title: 'Effects on an image',
    description: `Puts Effects on an image on the canvas, as the Edit tab’s Effects tool does: light, colour, detail and a vignette, applied top to bottom, then blur, kept as a new picture beside it at its size (the original stays). Free and done at once: no model, nothing generated, the same sums the studio draws them with. For a change only a model can make (“remove the logo”), use edit_image; for a video clip’s effects, edit_video’s set.effects. Effects: ${effectHelp(PICTURE_EFFECTS)}.`,
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'The image: a file node or an image node (its picked output, or asset_id).',
        },
        asset_id: {
          ...ID,
          description: 'Which of an image node’s outputs to use.',
        },
        effects: {
          type: 'array',
          minItems: 1,
          maxItems: FX_MAX,
          items: PICTURE_EFFECT,
          description:
            'The effects, top to bottom: [{"type":"warmth","amount":30},{"type":"vignette","amount":40}]. Each is {type, its settings (missing ones at their defaults), hidden?}. Lengths (blur, grain’s and pixelate’s size) are in the picture’s own pixels.',
        },
        name: {
          type: 'string',
          maxLength: 60,
          description:
            'The new node’s name. Leave out for the image’s, with “· effects”.',
        },
      },
      required: ['canvas_id', 'node_id', 'effects'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'compose_image',
    title: 'Compose layers into a picture',
    description: `Stacks pictures and words into one flat picture, as the image editor's Layers does: each layer placed, sized, turned, flipped, faded, blended and with its effects, kept as a new picture beside the first layer's node, outside other sections. Free and done at once: no model runs, so a layer at its own size keeps its pixels exactly (a real photo stays real). Layers keeps the layers on the new picture, so it can be opened and changed there. Crop by making it smaller than a layer and placing that layer at negative x and y. Words are set in Inter; for another font, use a picture of them. Effects: ${effectHelp()}.`,
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        width: {
          type: 'integer',
          minimum: 1,
          maximum: 16384,
          description:
            'The picture’s width in pixels. Leave out for the first picture layer’s.',
        },
        height: {
          type: 'integer',
          minimum: 1,
          maximum: 16384,
          description: 'Its height. Leave out for the first picture layer’s.',
        },
        background: {
          type: 'string',
          maxLength: 40,
          description: 'A colour behind everything. Leave out for see-through.',
        },
        layers: {
          type: 'array',
          minItems: 1,
          maxItems: COMPOSE_LAYERS,
          description:
            'Bottom to top. A picture layer has node_id (a file or image node) or asset_id (a library file, from search_library); a text layer has text.',
          items: {
            type: 'object',
            properties: {
              node_id: {
                ...ID,
                description:
                  'A file node or an image node (its picked output).',
              },
              asset_id: {
                ...ID,
                description:
                  'Which of an image node’s outputs, or a library file not on this canvas.',
              },
              text: {
                type: 'string',
                maxLength: 2000,
                description: 'Words, on lines split by \\n.',
              },
              name: {
                type: 'string',
                maxLength: 60,
                description: 'What the layer is called in Layers.',
              },
              x: {
                type: 'number',
                description: 'Its left, in the picture’s pixels. 0 by default.',
              },
              y: { type: 'number', description: 'Its top. 0 by default.' },
              w: {
                type: 'number',
                exclusiveMinimum: 0,
                description:
                  'A picture’s width. Left out: its own, or as h keeps its shape.',
              },
              h: {
                type: 'number',
                exclusiveMinimum: 0,
                description:
                  'A picture’s height. Left out: its own, or as w keeps its shape.',
              },
              rotation: {
                type: 'number',
                description: 'Degrees clockwise, about its middle.',
              },
              flip_x: { type: 'boolean' },
              flip_y: { type: 'boolean' },
              opacity: { type: 'number', minimum: 0, maximum: 1 },
              blend: { type: 'string', enum: COMPOSE_BLENDS },
              effects: {
                type: 'array',
                maxItems: FX_MAX,
                items: LAYER_EFFECT,
                description:
                  'Top to bottom: [{"type":"glow","color":"#ff2a2a","blur":22,"opacity":70}]. A rim light is light from one side along a see-through picture’s edges, inside them, what’s within left as it is: [{"type":"rim_light","color":"#ff5a1f","angle":90,"size":30,"softness":60,"opacity":90}], angle 0 from above, 90 from the right. Lengths are in the layer’s own pixels.',
              },
              mask_node_id: {
                ...ID,
                description:
                  'A picture’s mask, from a file node or image node: stretched over the layer, white shows it, black or see-through hides it, grey between. It cuts the layer after its pixel effects and before its blur, shadow, glow and outline, so light can be shaped on a body and kept off a face.',
              },
              mask_asset_id: {
                ...ID,
                description:
                  'Its mask as a library file, from search_library or an upload.',
              },
              size: {
                type: 'number',
                exclusiveMinimum: 0,
                maximum: 2000,
                description: 'Text: its size in pixels. 64 by default.',
              },
              color: {
                type: 'string',
                maxLength: 40,
                description: 'Text: its colour. White by default.',
              },
              weight: {
                type: 'integer',
                minimum: 100,
                maximum: 900,
                description: 'Text: 700 by default.',
              },
              align: {
                type: 'string',
                enum: ['left', 'center', 'right'],
                description: 'Text: its lines against each other.',
              },
            },
            additionalProperties: false,
          },
        },
        name: {
          type: 'string',
          maxLength: 60,
          description:
            'The new node’s name. Leave out for the first picture’s, with “· layers”.',
        },
      },
      required: ['canvas_id', 'layers'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'turn_into_skill',
    title: 'Turn a flow into a skill',
    description:
      'Writes an agent skill (SKILL.md) from the flow that led to a node: its prompts, documents, settings and images, so the work can be made again. Adds a Skill node fed by that node and runs it on Claude Sonnet 5.6. check_node returns the SKILL.md text, ready to save in a skills folder. Spends up to max_cents (0 returns the price).',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description: 'The node the flow ends at, usually a finished result.',
        },
        prompt: {
          type: 'string',
          maxLength: 2000,
          description:
            'Optional direction: what the skill is for, what to stress.',
        },
        ...PAY,
      },
      required: ['canvas_id', 'node_id', 'max_cents'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'check_node',
    title: 'Check a node',
    description:
      'A node’s status and results: whether its run is still going, failed or done, and its outputs with links, previews of images, and the text of a skill. On a video edit whose cameras are being fixed (fix_cameras): how each take stands and what failed. On a model the 3D agent is editing (edit_model): whether a Fil tab is on it, what it came to and what it spent. wait (seconds) waits for a run to finish first; call again if it’s still going.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: NODE,
        wait: {
          type: 'integer',
          minimum: 0,
          maximum: 25,
          description:
            'Seconds to wait for a run to finish, up to 25 (less on some hosts). Call again while it’s still going.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'look',
    title: 'Look at a node',
    description:
      'Pictures of a node as people see it in Fil, to check your work before you say it’s done: an image node’s pictures; a page’s first screen (a Website node’s pages, home first; a Code node’s page, component or scene); a video’s storyboard, frames across it stamped with their times, and a Video edit’s, from its exported MP4; a 3D model’s picture and the 3D editor’s views of it; the slides the Slides editor last drew; a drawing’s board. All but drawings are drawn in the user’s browser, since the server can’t run a page, play a video or render a model, so a picture not drawn yet, or older than what the node shows now, isn’t shown: it says so, and when it’s drawn. Up to 4 pictures. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: NODE,
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'get_site',
    title: 'Read a site',
    description:
      'A website on the canvas as the studio keeps it: its pages (each with its address, the pages it links to, the components it uses, the data lists it shows and its own settings: title, description, search engines, social image), the design system they share (its variables and components), and the data they show (each collection, its fields and entries). node_id gives the site a node is part of; without it, every site on the canvas. A site run that finished with no canvas open is taken apart first.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description: 'Any page, design system or data node of the site.',
        },
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'set_site',
    title: 'Change a page’s settings',
    description:
      'Changes a page’s own settings, as Page settings and Pages do in Fil (free): its title and description in search results and link previews, its social image, whether search engines may list it, its address in the site, and whether it’s the home page. Leave a field out to keep it; an empty string or null empties the title, description or image. Each is checked first: one that can’t be made says why, and nothing changes. A new address moves the site’s links to it. get_site shows each as it is now. Fil doesn’t host sites: Download on the site gives its files, to put on any host.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description: 'The page whose settings change, from get_site.',
        },
        page: {
          type: 'object',
          description:
            'What changes. The title, description, search and image are kept in the page’s head, as a new version of it.',
          properties: {
            title: {
              type: ['string', 'null'],
              maxLength: 300,
              description: 'Its title, in tabs and search results.',
            },
            description: {
              type: ['string', 'null'],
              maxLength: 500,
              description: 'What it is, for search results and link previews.',
            },
            search: {
              type: 'string',
              enum: ['show', 'hide'],
              description:
                'hide: search engines don’t list this page (noindex). show: they may.',
            },
            image: {
              type: ['string', 'null'],
              maxLength: 36,
              description:
                'Its social image, shown when a link to it is shared: a picture in the library, by its file id (search_library or upload_file).',
            },
            path: {
              type: 'string',
              maxLength: 120,
              description:
                'Its address in the site, like about (about.html). Never for the home page.',
            },
            home: {
              type: 'boolean',
              enum: [true],
              description:
                'true makes it the site’s home page; the one before takes an address of its own.',
            },
          },
          additionalProperties: false,
        },
      },
      required: ['canvas_id', 'node_id', 'page'],
      additionalProperties: false,
    },
    annotations: { ...WRITE, idempotentHint: true },
  },
  {
    name: 'read_file',
    title: 'Read a code file',
    description:
      'The text of a Code node’s file as it is now: a page’s HTML, a design system’s file, site data (JSON, CSV or SQL), a skill’s SKILL.md, or a calendar’s, task list’s, board’s or post’s JSON. Given a document or skill node, its whole text, to change with write_file or update_node. Given a Lottie node, its animation’s JSON with its size, frame rate, frames and layers (a dotLottie’s: the animation it plays first, or the one animation names); a Rive node is a binary file, only described.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: NODE,
        max_chars: {
          type: 'integer',
          minimum: 1000,
          maximum: 409600,
          description: 'The most to return (400 KB by default).',
        },
        offset: {
          type: 'integer',
          minimum: 0,
          description:
            'For a document, skill or Lottie: where to start, in characters, to read a long one in parts.',
        },
        animation: {
          type: 'string',
          maxLength: 200,
          description:
            'For a dotLottie node: which of its animations to read (read_file without it lists them).',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'write_file',
    title: 'Change a code file',
    description:
      'Saves a new version of a page, design system, site data, calendar, task list, Kanban board, post, or a document’s or skill’s text (free): the whole text, or edits that each replace text found once in it (read_file first, and copy the text to find exactly), so a line goes in without the rest written out again. Its earlier versions stay. A calendar, task list, Kanban board or post node with no file yet gets its first one from the whole text, and so does a one-page node (format motion, website, component, three, slides or brand): a whole HTML document, as a run would write it. The pages a design system or data feeds are brought up to it at once. Keep a page’s studio marks as they are: data-fil-component on component instances, data-fil-bind and data-fil-each on what shows data. On a Lottie JSON node, the changed animation (colours, timing, text, layers) is checked to be a Lottie still and kept as the node’s new file, the one before staying in the library.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: NODE,
        text: {
          type: 'string',
          maxLength: 2097152,
          description: 'The whole new file.',
        },
        edits: {
          type: 'array',
          minItems: 1,
          maxItems: 50,
          items: {
            type: 'object',
            properties: {
              find: { type: 'string', minLength: 1, maxLength: 20000 },
              replace: { type: 'string', maxLength: 100000 },
              all: {
                type: 'boolean',
                description: 'Replace every place it’s found.',
              },
            },
            required: ['find', 'replace'],
            additionalProperties: false,
          },
          description:
            'Changes in order, each replacing text found once in the file.',
        },
        note: {
          type: 'string',
          maxLength: 120,
          description: 'What changed, for the version history.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'set_data',
    title: 'Change a site’s content',
    description:
      'Changes site data as a CMS does: set fields (path is collection.entry.field, the entry by its slug or its place, such as products.honey.price or products.0.name, or site.tagline for one entry), add entries to a list, or remove them. fields gives a field its type first: a reference holds the slug of an entry of the list it points at (to), a multi-reference (references) a list of slugs, an option one of its choices (options); pages follow a reference, as data-fil-bind="author.name" in a post, and data-fil-each="topics" repeats for the entries a multi-reference names. An entry’s own marks, $status ("draft" or "published") and $publishAt (a time), are set like fields, as posts.my-post.$status, and shown beside it in Fil. Saved as a new version; every page showing it is updated at once.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description: 'The data node (get_site names a site’s).',
        },
        fields: {
          type: 'array',
          maxItems: 40,
          description:
            'Fields given their types, before the values are set (JSON data only for reference, references and option).',
          items: {
            type: 'object',
            properties: {
              collection: { type: 'string', maxLength: 80 },
              field: { type: 'string', maxLength: 48 },
              type: {
                type: 'string',
                enum: [
                  'text',
                  'richtext',
                  'number',
                  'boolean',
                  'date',
                  'option',
                  'image',
                  'link',
                  'tags',
                  'reference',
                  'references',
                  'json',
                ],
              },
              to: {
                type: 'string',
                maxLength: 80,
                description:
                  'A reference’s list: the collection whose entries it names.',
              },
              options: {
                type: 'array',
                maxItems: 60,
                items: { type: 'string', maxLength: 80 },
                description: 'An option’s choices.',
              },
            },
            required: ['collection', 'field', 'type'],
            additionalProperties: false,
          },
        },
        set: {
          type: 'array',
          maxItems: 200,
          items: {
            type: 'object',
            properties: {
              path: { type: 'string', minLength: 1, maxLength: 200 },
              value: {},
            },
            required: ['path', 'value'],
            additionalProperties: false,
          },
        },
        add: {
          type: 'array',
          maxItems: 100,
          items: {
            type: 'object',
            properties: {
              collection: { type: 'string', maxLength: 80 },
              entry: {
                type: 'object',
                description: 'Its fields, starting with a unique slug.',
              },
              at: {
                type: 'integer',
                minimum: 0,
                description: 'Its place in the list (the end by default).',
              },
            },
            required: ['collection', 'entry'],
            additionalProperties: false,
          },
        },
        remove: {
          type: 'array',
          maxItems: 100,
          items: {
            type: 'object',
            properties: {
              collection: { type: 'string', maxLength: 80 },
              entry: {
                type: ['string', 'integer'],
                description: 'Its slug or its place.',
              },
            },
            required: ['collection', 'entry'],
            additionalProperties: false,
          },
        },
        note: { type: 'string', maxLength: 120 },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'set_variables',
    title: 'Set design variables',
    description:
      'Sets CSS variables (design tokens) such as colours, fonts, text styles and spacing: on a design system, which every page it feeds follows, or on a page. A page’s variables that come from its design system change there, and so on every page. Saved as new versions.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: { ...NODE, description: 'A design system or a page.' },
        variables: {
          type: 'object',
          additionalProperties: { type: 'string', maxLength: 1000 },
          description:
            'Names and values, such as { "--color-accent": "#b4532a", "--font-heading": "\'Fraunces\', serif" }.',
        },
        note: { type: 'string', maxLength: 120 },
      },
      required: ['canvas_id', 'node_id', 'variables'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'set_component',
    title: 'Add or change a component',
    description:
      'Adds or changes a component in a design system: its markup (one element; its root gets class fc-<key> and data-fil-component="<key>", and the parts that change from use to use data-fil-part) and its CSS (every selector starting with .fc-<key>, using the system’s variables). Every page using it is updated, each keeping its own content.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: { ...NODE, description: 'The design system.' },
        key: {
          type: 'string',
          maxLength: 41,
          description:
            'Lowercase words joined by hyphens, such as product-card.',
        },
        name: { type: 'string', maxLength: 60 },
        markup: { type: 'string', maxLength: 100000 },
        css: { type: 'string', maxLength: 100000 },
        variants: {
          type: 'array',
          maxItems: 8,
          description:
            'Its variants, replacing those it has: each a whole copy of its markup with its own styles (inline), such as { "name": "Featured", "markup": "…" }; one named Hover is how it looks while the pointer is over it. Pages pick a variant with data-fil-variant="<name>" on an instance’s root.',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', maxLength: 40 },
              markup: { type: 'string', maxLength: 100000 },
            },
            required: ['name', 'markup'],
            additionalProperties: false,
          },
        },
        note: { type: 'string', maxLength: 120 },
      },
      required: ['canvas_id', 'node_id', 'key'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'set_module',
    title: 'Change a React app’s module',
    description:
      'Adds, changes or removes one module of a React app (a Code node with format "react"): a component, page or stylesheet by its path, such as src/components/Hero.jsx or src/pages/About.jsx. Modules are ES modules in JSX (.jsx; .js has no JSX) that import only react, react-dom, each other by relative path, and the app’s data as src/data.json (./data.json from src/, ../data.json from src/components/); its data is changed with set_data, not here. Saved as a new version, free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: { ...NODE, description: 'The React app’s node.' },
        path: {
          type: 'string',
          maxLength: 200,
          description:
            'Under src/, ending in .jsx, .js, .tsx, .ts, .css or .json.',
        },
        code: {
          type: ['string', 'null'],
          maxLength: 200000,
          description: 'The whole module; null removes it.',
        },
        note: { type: 'string', maxLength: 120 },
      },
      required: ['canvas_id', 'node_id', 'path'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'add_page',
    title: 'Add a page to a site',
    description:
      'Adds a page to the site a node is part of (a website’s page, not one of the canvas’s pages: add_canvas_page makes those, and the tools that add nodes take page for them): blank in the site’s design (free), a copy of a page (free), or a node to make with AI that matches the site (run it with generate). It’s linked to the site’s design system and data, and the site’s navigation gets a link to it on every page.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'A page of the site (the one copied, for duplicate), its design system or its data.',
        },
        name: {
          type: 'string',
          minLength: 1,
          maxLength: 60,
          description:
            'The page’s name, which gives its address (About is about.html).',
        },
        mode: {
          type: 'string',
          enum: ['blank', 'duplicate', 'ai'],
          description: 'blank by default.',
        },
        prompt: {
          type: 'string',
          maxLength: 4000,
          description: 'For ai: what the page is.',
        },
      },
      required: ['canvas_id', 'node_id', 'name'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'make_video',
    title: 'Make a video edit',
    description:
      'Makes a video edit from canvas nodes, as Add to video editor does in Fil: their videos, pictures and HTML scenes (a Code node’s page, format motion above all, drawn frame by frame) become scenes one after another in the order given, sounds play under them (stopping with the scenes and fading out), and prompts’ words go over the scenes as titles. A scene page plays a library video by its address, <video src="facet:asset/<id>" muted playsinline autoplay> (seeked to each frame, silent), and is see-through with <meta name="fil:alpha" content="1"> in its head and no background on its html and body: added over the story (edit_video add with overlay), the lanes under it show wherever it paints nothing, in the editor and the export. It’s a Video edit node, wired from those nodes, that the user can open in Fil’s video editor. Answers with every clip and its id; edit_video changes them and export_video makes the MP4. With no nodes, an empty edit. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_ids: {
          type: 'array',
          items: ID,
          maxItems: 60,
          description:
            'Nodes whose videos, pictures, HTML scenes (Code nodes’ pages), sounds or prompts’ words go in, scenes in this order.',
        },
        name: { type: 'string', maxLength: 60 },
        shape: {
          type: 'string',
          enum: SHAPES,
          description:
            'The frame: 16:9, 9:16, 1:1, 4:5, 4:3 or 21:9. Leave out for the first scene’s.',
        },
        fps: { type: 'integer', enum: FPS_LIST },
        ...POSITION,
        ...PAGE,
        ...NOTE,
      },
      required: ['canvas_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'get_video',
    title: 'Read a video edit',
    description:
      'A video edit’s shape, length, lanes, scenes in order and every clip (its id, lane, start and end, file or words, and settings: transitions, animations, motion, keyframes, volume, fades, text style), its captions (shown or not, their look, how many; with captions "list" each one, "srt" or "vtt" as that file), its chapters (each one’s id, name, start and end), its markers (notes for whoever edits it: each one’s id, time, note and colour), its exported MP4 with a link when there is one, and, on a recorded camera clip, whether Studio Sound and eye contact are on, on their way or failed.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: VIDEO_NODE,
        captions: {
          type: 'string',
          enum: ['list', 'srt', 'vtt'],
          description:
            'list: every caption with its id, times and words; srt or vtt: the captions as that file (for YouTube), to save.',
        },
        clean_sounds: {
          type: 'boolean',
          description:
            'Also lists each Studio Sound file its clips play, with its asset_id and a link that lasts an hour.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'check_takes',
    title: 'Check a video edit’s takes',
    description:
      'What to look at in a video edit’s recorded camera and voice takes, as the inspector’s Check takes does, read from its clips, captions and the sound Fil’s editor measured: takes cut off mid-word or mid-sentence (a word’s tail or start clipped at a cut, by its sound, too), another voice still heard under a take, cuts between cameras on different lanes (they pop instead of gliding), takes out of step with the words they record again, lines a take leaves out of its script (what it records again, or its recording’s teleprompter script; with no script known nothing is said), words Studio Sound took out, and the camera blinking off in a gap of up to a second between two camera takes (one press in Fil runs a take on into its own silence, as its sound was measured; edit_video’s trim does it by hand). And the sound check, as Export in Fil makes it before rendering: a take whose sound (its Studio Sound’s, else its own) has none in it, which stops an export, one silent all through the part kept, stretches where nothing at all is heard (a voice lane muted with no take over it), and a camera hidden (opacity 0) or off the frame; a take whose sound Fil hasn’t measured yet is said to be unchecked. Each comes with its time and clip. It doesn’t read files, so it can’t see freezes in a camera’s picture or a picture that stops before its sound; the inspector’s Check takes in Fil can, and the answer says so. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: VIDEO_NODE,
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: READ,
  },
  {
    name: 'fix_cameras',
    title: 'Fix a video edit’s cameras',
    description:
      'Gives a video edit’s recorded camera takes Studio Sound (with a Cleanvoice key) and eye contact (with an NVIDIA key), as the inspector’s Fix N cameras button does: all of them, or those in clips (a take cut in pieces counts once). Priced by each take’s length, each as its own buttons would quote it; what’s been made before is free. Call with max_cents 0 to get the price and each take’s state without running. It runs in the background, Studio Sound first, whether or not Fil is open: check_node with wait follows it, and get_video says on each camera clip whether each is on, on its way or failed. NVIDIA redraws the eyes in the cloud; the take’s own irises then go back in a Fil tab with the canvas open (at once if there is one, otherwise when it’s next opened, so tell them), and until then the clips stay on the take as it was.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: VIDEO_NODE,
        clips: {
          type: 'array',
          items: CLIP,
          minItems: 1,
          maxItems: 20,
          description: 'Only these cameras. All the edit’s without it.',
        },
        fix: {
          type: 'array',
          items: { type: 'string', enum: ['studio_sound', 'eye_contact'] },
          minItems: 1,
          maxItems: 2,
          description:
            'What to give them. Without it, each one there’s a key for.',
        },
        keep_nvidia_irises: {
          type: 'boolean',
          description:
            'Eye contact: finish with no Fil tab, keeping the flatter irises NVIDIA redraws instead of the take’s own. Only when the user asks for that.',
        },
        stop: {
          type: 'boolean',
          description:
            'Starts no more takes: those on their way finish, and none go on waiting for a tab.',
        },
        ...PAY,
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'edit_video',
    title: 'Change a video edit',
    description:
      'Changes a video edit with commands, applied in order as Fil’s video editor would, scenes kept together (trim one and the rest follow, remove one and the cut closes, move one onto another and it goes in at the nearest cut, a scene taking what plays during it along). Commands: {op:"add", node|nodes|file|text, style?, at?, lane?, over? (a clip: shown over it, on a lane above it), overlay?, dur?, set?} · {op:"add", insert, at?, dur?, text?, points?, set?} (Fil’s scenes and B-roll over what plays, graphics, shapes, blur boxes, sound effects and transitions) · {op:"move", clip, at, lane?, alone?} · {op:"reorder", clips:[scene ids in order], alone?} · {op:"trim", clip, start?|end?|dur?|from?} · {op:"split", clip?, at} · {op:"remove", clip|clips, close_gap?, alone?} · {op:"duplicate", clip} · {op:"set", clip|clips, set:{transition:"dissolve", animate_in:"rise", volume:0.5, corner_radius:30 (a picture or video in a rounded box), over:true (over the story), behind_person:true (words or a scene on a lane over a camera, behind the person in it, as a title behind their head: Fil draws them again over it), sound_lead:0.5 (a J cut into a scene: its sound heard before its picture; negative, an L cut: the scene before’s sound carries on over it), screen:true (a screen recording or screenshot drawn as Screen Studio does, with screen_background, inset, corner_radius, window_shadow, zooms:[{at, duration, scale, x, y}] and zoom_speed), …}} · {op:"transitions", transition:"dissolve"} (between every scene) · {op:"keyframe", clip, prop, at, value?, ease?, remove?} · {op:"lane", lane, name?|mute?|hide?|lock?|above?|below?} (a higher lane shows over the lanes under it; name: what the timeline calls it, "" for its own) · {op:"settings", shape?, scenes?, scene_background?, copy?, fps?, background?, loudness?} (shape lays the whole edit out for the new frame and says what a person should look at; copy: on a copy beside it, this one left as it is; scenes: how scenes that don’t fill it show) · {op:"captions", generate?, on?, preset?, look?, ranges?, remove?} (ranges: [{start, end, position?, offset?}], where they sit for stretches of time) · {op:"caption", caption, text?|start?|end?|nudge?|split_after?|merge?|remove?|cut?|cut_words?, position?, offset?} · {op:"cut", start, end} · {op:"pauses", longer_than?, keep?, long?, preview?, skip?} · {op:"fillers", only?, preview?, skip?} · {op:"replace", clip, node|file, everywhere?, keep_in?} (a scene shows another picture or video, keeping its place, length, layout, crop, motion, animations and transition; everywhere: in every clip showing the same file, each keeping its in-point; to make a new one for it, generate an image or video node, wait for it with check_node, then replace with that node) · {op:"chapters", chapters:[{at:0, name:"Hook"}, {at:42, name:"Sponsor"}, …]} or {op:"chapter", at, name} (YouTube’s chapters: named parts from 0:00, shown in View as parts of its bar; {op:"chapter", chapter, name?|at?|remove?} changes one) · {op:"fix", clip?, kind?, side?, all?} (Check takes’ presses, as check_takes lists them: a camera blinking off closed, a word cut off let back in, a stray voice turned off, a cut made to glide, a take lined up) · {op:"undo"} (alone: puts back the edit as it was before your last edit_video, if no one has changed it since) · {op:"lift", clip, box:[left, top, right, bottom], camera_shape?, spans?, fill?, back?} (a webcam burned into a video lifted out as its own clip, free; box in shares of the picture, seen with save_frame) · {op:"layers", clip} (an HTML scene opened as layers, as expanding it on Fil’s timeline does: its words, pictures, boxes, gradients, SVG lines and shapes become clips of their own, grouped with the scene, moving as they did in Fil’s own animations; it runs in the user’s Fil studio in the browser, wherever this canvas is open, so wait or get_video shows them once made). An HTML scene (a Code node’s page) added with overlay goes on a lane over the story (at 0 without at; lane and {op:"lane", lane, above} put it over a given lane); a see-through scene (<meta name="fil:alpha" content="1">, its html and body without a background) shows the lanes under it wherever it paints nothing, in the editor and the export (a browser that can’t play see-through video, Safari, draws it on black). Times are seconds on the timeline. A command that can’t be done says why and the rest still apply. Answers with the clips as they are now (brief: only those the commands changed). Free, but making captions (generate) costs a little by the length of sound: it spends up to max_cents (0 gives the price) and runs in the background; get_video shows them once made. pauses are measured from the sound by Fil’s video editor, so an edit never opened there says so: ask the user to open it once.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: VIDEO_NODE,
        commands: {
          type: 'array',
          items: VIDEO_COMMAND,
          minItems: 1,
          maxItems: 60,
        },
        max_cents: {
          ...PAY.max_cents,
          description:
            'For captions’ generate: the most it may spend. 0 (or none) gives the price without making them.',
        },
        wait: {
          type: 'integer',
          minimum: 0,
          maximum: 25,
          description:
            'Seconds to wait for captions to be made, or for scenes to be opened as layers, up to 25.',
        },
        brief: {
          type: 'boolean',
          description:
            'Answer with only the clips these commands changed (those moved by them too) and removed, with the edit’s length and lanes, instead of every clip: far shorter on a long edit. get_video reads it all.',
        },
      },
      required: ['canvas_id', 'node_id', 'commands'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'export_video',
    title: 'Export a video',
    description: `Makes a video edit into an MP4 (H.264 with sound) that lands on its node and in the library, as Export in Fil’s video editor does; or a WebM (VP9 with sound, see-through where the edit’s background is) or a GIF (loops, no sound), each landing on the canvas as a file node beside the edit. Also makes a Lottie or Rive animation’s node, or a page’s (a Code node’s page, an HTML file), into a video, as Export video in its full view does, landing as a file node beside it: an animation played (plays; a Rive state machine for seconds) at its own shape or another, on white, black or clear (a see-through WebM); a page recorded as it scrolls, at speed, stopping at each section (sections, pause), in a frame (device: a browser, a MacBook, an iMac or a Studio or Pro Display XDR, an iPhone, a Pixel or a Galaxy, an iPad, or a desktop and an iPhone scrolling together) on a background (a wallpaper, a gradient, a colour, or a picture or video node on the canvas: background_node) with spacing, corners, a hairline, a shadow and background blur, a pointer going to a button or a card in each pause and hovering it (pointer) and clicking tabs, toggles and menus (clicks), as someone recording it would; gentle push-ins on its headings and cards as they arrive (zoom); going round, scrolled back up at the end (loop); and a tour of more pages of its site after it (tour), the pointer clicking the link to each. Any of them can be a GIF (format gif) that loops, for a README or Dribbble. It all renders in the user’s browser: in the Fil studio wherever this canvas is open, at once if it is, else when they next open it (tell them). An MP4 or a WebM is made to fit the library (${BIGGEST}), unless to is downloads: then a video edit’s is made at the full size asked for and saved into the person’s Downloads instead. wait (seconds) waits for it; get_video or check_node shows an edit’s MP4 link once it’s done, export_video’s answer the others’. A video edit’s export is checked by its sound: the answer says first what would be silent or unseen (as check_takes does); a take whose sound can’t be read, or has none, fails the export, naming it, instead of coming out silent; a take with Studio Sound on plays it or fails, naming it (it waits up to a minute for the file to load, never playing the raw recording in its place); and once made, its sound is checked, and the answer, get_video and check_node say where it came out silent under camera takes or other sounds, and which clips don’t sound as the edit has them (left out, or the recording in place of Studio Sound). Then don’t post it: the answer starts with “Its sound check FAILED”, and a file in Downloads is named “(sound check failed)”. Free.`,
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...ID,
          description:
            'A Video edit node, or a Lottie, Rive or page node, from get_canvas.',
        },
        format: {
          type: 'string',
          enum: ['mp4', 'webm', 'gif', 'lottie'],
          description:
            'mp4 (the default), webm or gif (it loops; an animation on clear is a see-through GIF). A video edit can also be a lottie: its words, shapes and pictures as Lottie layers, sharp at any size (videos, HTML scenes and captions as pictures), no sound, landing as a file node beside it. A page is an MP4 or a GIF.',
        },
        start: {
          type: 'number',
          minimum: 0,
          maximum: 86400,
          description:
            'A video edit: export only from here, in seconds on its timeline (as the editor’s In to Out), to end (its end when left out). A part lands as a file node beside it, the edit’s own MP4 left as it is.',
        },
        end: {
          type: 'number',
          minimum: 0,
          maximum: 86400,
          description:
            'A video edit: export only up to here, in seconds on its timeline (from start, its start when left out).',
        },
        resolution: {
          type: 'string',
          enum: ['360p', '480p', '720p', '1080p', '1440p', '4k'],
          description:
            'An MP4 or a WebM: 720p, 1080p (the default) or 4k (an animation or a page: 1440p too). A GIF: 360p, 480p (the default) or 720p. A Lottie: how sharp what goes in as pictures (videos, HTML scenes, captions) is: half size unless 720p or 1080p (sharp, about three times the file).',
        },
        fps: {
          type: 'integer',
          enum: [10, 15, 24, 25, 30, 60],
          description:
            'A video edit’s MP4 or WebM: 24, 25, 30 or 60 frames a second (the edit’s own to start). A GIF’s: 10, 15 (to start) or 24. An animation’s: 24, 30 or 60 (to start). A page’s: 24, 30 (to start) or 60.',
        },
        to: {
          type: 'string',
          enum: ['canvas', 'downloads'],
          description: `A video edit’s MP4 or WebM: where it goes. canvas (to start): on the node and in the library, made to fit ${BIGGEST}, so a very long edit comes out smaller than asked. downloads: the full size asked for, at any length, saved into the Downloads folder by the Fil tab that makes it. Nothing goes to the library, and the answer says where it was saved.`,
        },
        shape: {
          type: 'string',
          enum: ['own', '16:9', '4:3', '1:1', '4:5', '9:16'],
          description:
            'An animation’s or a page’s video shape: an animation’s own to start, a page’s 16:9 (4:3, 1:1 and 4:5 laid out as a desktop window, 9:16 as a phone’s when it has no frame).',
        },
        background: {
          type: 'string',
          description:
            'An animation: white (to start), black or clear (see-through, a WebM). A page: window (to start: the page itself behind its frame, blurred, each frame as it plays; see background_fit, background_zoom, background_x, background_y), a gradient (Azure Mist, Forest Night, Violet Glow, Sunrise Fog, Graphite Blue, Clear Sky, Iris, Coral, Spring, Lake; graphite, midnight, dusk, sunset, ocean, sky, mint, paper, aurora, bloom, lagoon, ember), black, none, blur (the page itself, lightly blurred and dimmed), or a colour like #e9e4dc.',
        },
        plays: {
          type: 'integer',
          minimum: 1,
          maximum: 10,
          description:
            'An animation: how many times it plays (a Rive animation; a Rive state machine runs for seconds).',
        },
        animation: {
          type: 'string',
          description: 'A dotLottie: which of its animations.',
        },
        artboard: {
          type: 'string',
          description: 'A Rive file: which artboard (its first to start).',
        },
        play: {
          type: 'string',
          description:
            'A Rive file: the state machine or animation to play (its first state machine to start).',
        },
        device: {
          type: 'string',
          enum: [
            'none',
            'browser',
            'laptop',
            'phone',
            'tablet',
            'tablet-land',
            'both',
            'laptop-phone',
          ],
          description:
            'A page: what it’s shown in, seen from the front: browser (to start), laptop, phone, tablet (tablet-land on its side), both (a browser and a phone at their true sizes), laptop-phone, or none.',
        },
        finish: {
          type: 'string',
          description:
            'A page’s device finish: a phone’s Graphite, Silver, Blue or Sand; a laptop’s Silver or Graphite; a tablet’s Graphite or Silver (each its first to start).',
        },
        background_node: {
          ...ID,
          description:
            'A page: a picture or video node on this canvas to put behind it instead of a background (a video loops).',
        },
        background_blur: {
          type: 'number',
          minimum: 0,
          maximum: 100,
          description:
            'A page: how much its background is blurred, 0 to 100: a picture or video 0 to start, the window 100.',
        },
        background_dim: {
          type: 'number',
          minimum: 0,
          maximum: 100,
          description:
            'A page: a colour over its background, 0 to 100 % of it: the window’s 50 to start, a picture’s 0.',
        },
        background_dim_color: {
          type: 'string',
          description:
            'A page: the colour background_dim lays over its background, like #000000 (black, to start).',
        },
        background_fit: {
          type: 'string',
          enum: ['fill', 'fit'],
          description:
            'A page’s window background: fill (to start) covers the video, fit shows all of the page on dark.',
        },
        background_zoom: {
          type: 'number',
          minimum: 25,
          maximum: 400,
          description:
            'A page’s window background: its size, % of what fill or fit makes it (100 to start).',
        },
        background_x: {
          type: 'number',
          minimum: -100,
          maximum: 100,
          description:
            'A page’s window background: moved right, % of the video’s width (0 to start; negative moves it left).',
        },
        background_y: {
          type: 'number',
          minimum: -100,
          maximum: 100,
          description:
            'A page’s window background: moved down, % of the video’s height (0 to start; negative moves it up).',
        },
        padding: {
          type: 'number',
          minimum: 0,
          maximum: 96,
          description:
            'A page: padding, in points at 1080p (40 to start); with inset, the room round the frame. Overrides margin.',
        },
        inset: {
          type: 'number',
          minimum: 0,
          maximum: 120,
          description: 'A page: inset, in points at 1080p (50 to start).',
        },
        corners: {
          type: 'number',
          minimum: 0,
          maximum: 60,
          description:
            'A page with no device: its corners (12 to start; 30, 20, 10 or 0).',
        },
        stroke: {
          type: 'number',
          minimum: 0,
          maximum: 100,
          description:
            'A page with no device: its white hairline’s opacity, 0 to 100 (24 to start).',
        },
        shadow: {
          type: 'number',
          minimum: 0,
          maximum: 100,
          description:
            'A page: its frame’s shadow strength, 0 to 100 (51 to start).',
        },
        theme: {
          type: 'string',
          enum: ['light', 'dark'],
          description: 'A page’s browser window: light (to start) or dark.',
        },
        glass: {
          type: 'boolean',
          description:
            'A page’s browser window in Liquid Glass: its bar the page’s own colours, blurred, under its buttons on glass (false to start: a solid bar).',
        },
        margin: {
          type: 'string',
          enum: ['none', 'small', 'medium', 'large'],
          description:
            'A page: the space round its frame, in words (the default padding and inset to start; padding and inset set it exactly).',
        },
        address: {
          type: 'string',
          maxLength: 80,
          description:
            'A page in a browser: what its address bar says (its title to start), e.g. “northwind.app”.',
        },
        speed: {
          type: 'string',
          description:
            'A page: how fast it scrolls: slow, easy (to start), brisk or fast, or pixels a second like "600" (50 to 2000).',
        },
        seconds: {
          type: 'number',
          minimum: 1,
          maximum: 600,
          description:
            'A Rive state machine: how long it runs, 1 to 60 (5 to start). A page: how long its video runs, from 5, like 30 or 60: its scroll speed found to fit (and its pauses made longer or shorter where speed alone can’t). Without it, as speed has it.',
        },
        sections: {
          type: 'boolean',
          description:
            'A page: stop at each section (true to start), or glide from top to bottom.',
        },
        pause: {
          type: 'number',
          minimum: 0.5,
          maximum: 5,
          description:
            'A page: seconds it stops at each section (1.5 to start).',
        },
        hold: {
          type: 'number',
          minimum: 0,
          maximum: 3,
          description:
            'A page: seconds it holds still at its top and its bottom (1 to start).',
        },
        pointer: {
          type: 'boolean',
          description:
            'A page: a pointer that goes to a button or a card in each pause and hovers it (true to start).',
        },
        clicks: {
          type: 'boolean',
          description:
            'A page: the pointer clicks tabs, toggles and menus, never a link away (true to start).',
        },
        zoom: {
          type: 'boolean',
          description:
            'A page: gentle push-ins on its headings and cards as they arrive (false to start).',
        },
        loop: {
          type: 'boolean',
          description:
            'A page: scrolled back up to its top at the end, so it goes round without a jump; with a tour, it ends back on its first page (true to start for a GIF, else false).',
        },
        tour: {
          type: 'array',
          maxItems: 5,
          items: ID,
          description:
            'A page: more pages of its site (their nodes, from get_canvas or get_site), visited after it in this order: each page’s last pause, the pointer clicks the link to the next one, in its nav or footer, and one page crossfades into the next.',
        },
        wait: {
          type: 'integer',
          minimum: 0,
          maximum: 25,
          description:
            'Seconds to wait for it to finish, up to 25. Call get_video or check_node with wait again while it’s going.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'edit_model',
    title: 'Edit a 3D model with its agent',
    description:
      'Asks Fil’s 3D agent to change a 3D model on the canvas, as the 3D editor’s Agent tab does: it reads the scene, changes it by commands and code, looks at the result and fixes what’s off, then saves a new version on the node. Particles, materials, lights, parts, poses, motions, cameras, interactions: whatever the editor can do. A scene can only be changed in a browser, so it runs in a Fil tab with this canvas open: the answer says at once whether there is one, and if not, nothing runs and nothing is charged, and it starts by itself if the canvas is opened within the hour. Spends up to max_cents and never more: max_cents 0 gives the price without running. A paid Tripo or Meshy run it proposes waits for the user in the editor. check_node with wait follows it (a few minutes is usual, so call it again). Asked again while it’s going, or with the same words just done, it answers with that run rather than making it twice. stop stops it after the step under way.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'A node holding a 3D model (a GLB file, or a 3D node’s result), or a 3D agent step (kind 3d, model fil-3d-agent) with a model wired in, whose result lands on that node.',
        },
        prompt: {
          type: 'string',
          maxLength: 4000,
          description: 'What should change, in the user’s words.',
        },
        max_cents: {
          type: 'integer',
          minimum: 0,
          description:
            'The most it may spend in all, its checks too. 0 gives the price and runs nothing.',
        },
        references: {
          type: 'array',
          maxItems: 4,
          items: NODE,
          description: 'Nodes holding pictures for it to go by.',
        },
        wait: {
          type: 'integer',
          minimum: 0,
          maximum: 25,
          description: 'Seconds to wait for it to finish, up to 25.',
        },
        again: {
          type: 'boolean',
          description:
            'Ask for the same words anew, though they were just done.',
        },
        stop: {
          type: 'boolean',
          description: 'Stop the edit under way instead.',
        },
      },
      required: ['canvas_id', 'node_id'],
      additionalProperties: false,
    },
    annotations: PAID,
  },
  {
    name: 'save_frame',
    title: 'Save a video’s frame as a picture',
    description:
      'Saves a video’s frames by time as pictures, each a file node beside the video and in the library, as Save frame as picture does in Fil’s player. A file or video node gives the frame at its own size; a Video edit node, the edit’s frame as its export draws it. The server can’t read video, so they’re made in the user’s browser: in the Fil studio wherever this canvas is open, at once if it is, else when they next open it (tell them). wait (seconds) waits for them, with previews; asking again with the same times waits on the same ones rather than making them twice. Free.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        node_id: {
          ...NODE,
          description:
            'A file node or a video node holding a video (its picked output, or asset_id), or a Video edit node.',
        },
        asset_id: {
          ...ID,
          description: 'Which of a video node’s outputs to use.',
        },
        times: {
          type: 'array',
          minItems: 1,
          maxItems: FRAMES_MAX,
          items: { type: 'number', minimum: 0 },
          description: 'Seconds into the video, such as [12.5, 80].',
        },
        name: {
          type: 'string',
          maxLength: 60,
          description:
            'What to name them after. Leave out for the video’s name; each ends in “· frame 12.5s”.',
        },
        wait: {
          type: 'integer',
          minimum: 0,
          maximum: 25,
          description: 'Seconds to wait for them, up to 25.',
        },
      },
      required: ['canvas_id', 'node_id', 'times'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
  {
    name: 'log',
    title: 'Note on the canvas',
    description:
      'Adds a line to your log on the canvas, the document that records what you did there: what the user asked for, a decision, or what’s next. Tool calls that change the canvas are logged on their own.',
    inputSchema: {
      type: 'object',
      properties: {
        canvas_id: CANVAS,
        text: { type: 'string', maxLength: 1200 },
      },
      required: ['canvas_id', 'text'],
      additionalProperties: false,
    },
    annotations: WRITE,
  },
];
