// Used for discovery and again at dispatch. Some tools can call a provider
// even without max_cents (for example, interpreting an image to split gear).
const pricedTools = new Set([
  'generate',
  'make_final',
  'edit_image',
  'outpaint_image',
  'relight_image',
  'angle_image',
  'edit_image_text',
  'fix_cameras',
  'edit_model',
]);

export function requiresPaidAPI(name, args) {
  return (
    pricedTools.has(name) ||
    name === 'turn_into_skill' ||
    name === 'split_gear' ||
    (args?.max_cents != null && args.max_cents !== 0)
  );
}

// A provider lookup for a text read or an area search is priced separately.
// A generation cap cannot authorize those extra charges.
export function boundedCall(name, args) {
  return (
    pricedTools.has(name) &&
    name !== 'edit_image_text' &&
    !(
      name === 'edit_image' &&
      Array.isArray(args?.areas) &&
      args.areas.some((area) => area?.find)
    )
  );
}
