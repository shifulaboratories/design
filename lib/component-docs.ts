/**
 * Per-component documentation: the shape scripts/extract-docs.ts writes to
 * registry/__generated__/docs.json, plus the pieces that need the registry
 * (related components, usage fallback, Markdown for agents).
 */
import { categories, getEntry, registry, type RegistryEntry } from "@/registry";
import { libsFor } from "@/registry/libs";
import { installCommand, itemRef } from "@/lib/links";

export type PropDoc = {
  name: string;
  /** TypeScript type as written for a reader: literal unions in full. */
  type: string;
  required: boolean;
  /** Default from the destructuring initialiser or a @default tag, as source text. */
  default?: string;
  description?: string;
};

export type ExportDoc = {
  /** Exported component name, e.g. StatCard. */
  name: string;
  /** JSDoc written on the export itself. */
  description?: string;
  props: PropDoc[];
  /** External prop types spread in, e.g. React.ButtonHTMLAttributes<HTMLButtonElement>. */
  inherits?: string[];
};

export type ComponentDocs = {
  name: string;
  /** First paragraph of the file's JSDoc header. */
  summary?: string;
  useWhen?: string;
  /** The header's "Usage:" example. */
  usage?: string;
  exports: ExportDoc[];
  /** Exported non-component functions, e.g. buttonVariants. */
  helpers: string[];
  /** Exported types, e.g. MetricSegment. */
  types: string[];
  /** Accessibility facts read from the source. */
  a11y: string[];
  imports: string[];
  /** Import line plus usage example, and its highlighted HTML. Added by build-registry. */
  usageCode?: string;
  usageHtml?: string;
};

/**
 * Hand-written accessibility guidance for components where the source alone
 * doesn't say how to use them well. Shown above the facts read from the source.
 */
export const a11yGuidance: Record<string, string[]> = {
  button: [
    "Use `<Button>` for actions and `buttonVariants()` on a link for navigation, so screen readers announce the right thing.",
    "Icon-only buttons need an `aria-label`.",
    "Use `tileButtonClassName()` on a link when it navigates. The arrow tile is decorative.",
  ],
  input: ["Wrap inputs in `<Field>` so each has a visible label. Put format hints in the hint slot, not the placeholder."],
  "liquid-glass": [
    "The middle is tinted so text stays readable over any artwork. Below a `tint` of 0.6, check the contrast yourself.",
    "With `drag` on, the panel takes focus and moves with the arrow keys. Pass `label` to name it.",
    "Turns solid for people who ask for less transparency.",
  ],
  "glass-slider": [
    "A real `<input type=\"range\">` with a visible label, so arrow keys, Page Up, Home and End all work.",
    "`format` is also what screen readers say, so \"$3,500\" is read as money.",
  ],
  "jelly-toggle": [
    "Renders `role=\"switch\"` with `aria-checked`, toggled with Space, Enter, a click or a drag.",
    "`label` is required, because the text beside it isn't linked to the switch.",
  ],
  "squish-button": [
    "A real `<button>` whose label stays in the page as text. The bending copy you see is a picture of it.",
    "Space and Enter dent it in the middle. With reduced motion it dents but doesn't wobble.",
  ],
  "shred-button": [
    "Focus stays on the same button while it changes from delete to undo, and a status message says how long there is to undo.",
    "Five seconds is short for some people. Raise `undoWindow`, or keep deleted items somewhere they can be found again.",
    "The strips are hidden from screen readers, so the item isn't read out many times.",
  ],
  "string-slider": [
    "A real `<input type=\"range\">` with a visible label. Pulling and strumming are extras; the arrow keys do the job.",
    "`sound` is off by default. Turn it on only from a control people can see.",
  ],
  "metal-dial": [
    "A real `<input type=\"range\">` sits under the knob, so arrow keys, Page Up, Home and End work and it reads as a slider.",
    "The scroll wheel turns it only after it has been clicked or focused, so scrolling the page never changes the value.",
  ],
  "pull-cord": [
    "The end of the cord is a `role=\"switch\"` button. Click it, or press Space or Enter, and the cord pulls itself.",
    "The room is dark in every theme, so give the content underneath light text.",
  ],
  "drum-picker": [
    "Each drum is a `role=\"spinbutton\"` that reads its value. Use Up and Down, Home and End, or type the first letters.",
    "The scroll wheel turns a drum only once it is focused.",
  ],
  "padlock-code": [
    "One text input with `autocomplete=\"one-time-code\"`, so pasting and codes offered by the phone both work.",
    "Checking, wrong and unlocked are announced as text, not only shown by the lock.",
  ],
  "flashlight-password": [
    "The eye is a toggle button named \"Show password\". With no pointer over the field, the beam lights the whole password.",
    "A normal password input, so password managers and `autocomplete` work.",
  ],
  "sun-slider": [
    "A real `<input type=\"range\">` that reads out the time, like \"5:15 PM\". Arrow keys move it one step.",
  ],
  "face-rating": [
    "A real `<input type=\"range\">` that reads out the name of the score. The face is hidden from screen readers.",
  ],
  "morphing-dialog": [
    "Moves focus into the window, keeps Tab inside, closes on Escape and returns focus to the button.",
  ],
  "dynamic-island": [
    "Each view's `label` is announced when it appears. Hidden views can't be focused or read.",
  ],
  "hold-to-confirm": [
    "Holding Space or Enter works like holding the pointer.",
    "Screen readers and voice control can't hold, so for them a click asks and a second click confirms.",
  ],
  "gooey-menu": [
    "Every action is a named button or link. Arrow keys move between them and Escape closes the menu.",
    "Names show on hover and on keyboard focus.",
  ],
  "radial-menu": [
    "Renders `role=\"menu\"`. Opening it from the keyboard moves focus inside; arrow keys, Home and End move around it, and Escape closes it.",
  ],
  "scratch-card": [
    "A button under the card reveals it without scratching, then moves focus to the prize.",
    "The prize is hidden from screen readers until it is revealed.",
  ],
  "tear-ticket": [
    "The stub is a button: Enter, Space or a click tears it off without dragging.",
    "`tornLabel` is announced when it comes off.",
  ],
  switch: [
    "Renders `role=\"switch\"` with `aria-checked`, toggled with Space or Enter.",
    "Give it a visible label or pass `label` so it has an accessible name.",
  ],
  progress: ["Exposes `role=\"progressbar\"` with its value. Pass `label` so screen readers say what is progressing."],
  "bar-chart": ["Every bar's value is in the accessible text, so the chart reads as a list of numbers."],
  "prompt-composer": ["Enter sends and Shift+Enter adds a line. The textarea has a label even when the placeholder is the only visible text."],
  faq: ["In the accordion layout each question is a native `<details>`/`<summary>`, so it opens with Enter or Space and needs no script."],
  "data-grid": ["`DataTable`: real table markup with header cells, so screen readers announce the column as you move through cells.", "`DataTable`: while loading the body is marked `aria-busy`; an error message is announced as an alert."],
  "line-chart": ["`AreaChart`: the chart has a text summary for screen readers; the crosshair tooltip also follows arrow keys."],
  "tool-calls": ["`ThinkingIndicator`: announces the thinking state in a polite live region; the animation stops for reduced motion."],
  tabs: ["`SegmentedControl`: works as a tab list: arrow keys, Home and End move between options, and only the selected option is in the tab order."],
  navbar: ["A `<nav aria-label=\"Main\">` inside `<header>`. Dropdown buttons and the phone menu button report `aria-expanded`, and Escape closes both."],
  avatar: ["Image avatars use `name` as their alt text, so always pass a real name."],
  badge: ["Tone colours are backed by text, so status is never shown by colour alone."],
  "text-scramble": ["Screen readers get the finished text once; the scrambling letters are hidden from them.", "With `trigger=\"hover\"` inside a link or button, keyboard focus sets it off too."],
  "split-flap-board": ["A real table with column headers and a caption, so each value is read as a word and not letter by letter.", "Changes aren't announced. If an update matters, say it in a live region of your own."],
  "rolling-counter": ["Screen readers get the formatted number with its prefix and suffix, never the spinning digits."],
  "particle-text": ["The word is real text for screen readers and the canvas is hidden from them. Wrap it in a heading when it is one."],
  "wave-text": ["Screen readers get the text as one phrase. With `loop` it never stops by itself, so add a way to pause or remove it."],
  "text-morph": ["Every word is read once as a list. With `loop`, wire `paused` to a button so people can stop it."],
  "balloon-text": ["The headline is real text for screen readers and search; the balloons are hidden from them. Pick its level with `as`.", "With reduced motion it is a finished still picture. A pause button stops it for everyone else."],
  "fur-text": ["The headline is real text for screen readers and search; the fur is hidden from them. Pick its level with `as`.", "With reduced motion it is a finished still picture. A pause button stops it for everyone else."],
  "two-way-text": ["Both words are read once as one heading. Focus it and press Enter or the arrow keys to turn it.", "With reduced motion it stands still on the first word, and turning it swaps words without the spin."],
  "stitched-text": ["The headline is real text for screen readers and search; the embroidery is hidden from them. Pick its level with `as`.", "With reduced motion the headline is already sewn. A pause button stops the needle for everyone else."],
  "garden-text": ["The headline is real text for screen readers and search; the flowers are hidden from them. Pick its level with `as`.", "With reduced motion the garden is already in bloom. A pause button stops it for everyone else."],
  "burning-text": ["Every word is read once in one heading. Put anything people must read in time in plain text as well.", "With reduced motion the first word stays, with still flames. A pause button stops the fire for everyone else."],
  "lenticular-text": ["Every line is read once in one heading. Focus it and use the arrow keys or Enter to turn to the next one.", "With reduced motion the card stays on one word until someone turns it."],
  "ribbon-text": ["The message on each side is read once. Focus it and use the arrow keys to turn the ribbon.", "With reduced motion it is a finished still picture. A pause button stops it for everyone else."],
  "reflow-text": ["Screen readers and search get the article as ordinary paragraphs, in order. The moving lines are hidden from them.", "Each object is a button that moves with the arrow keys. With reduced motion nothing drifts or coasts, and people can still move things."],
  "twist-text": ["Every word is read once in one heading. A Next button turns the tower from the keyboard, and a pause button stops it.", "With reduced motion the tower stands still and Next swaps the word."],
  "perspective-marquee": ["Each phrase is read once as a list item. A pause button stops the movement."],
  "interactive-globe": [
    "Arrow keys turn the globe once it has focus. Connections are also listed as text for screen readers.",
    "With reduced motion it is a still picture that people can still turn. A pause button stops it for everyone else.",
  ],
  "particle-sphere": ["Focus it and press Enter to scatter the points, or use the arrow keys to turn them. With reduced motion the sphere stays whole and still."],
  "logo-3d": ["Set `label` to the brand's name when the logo is the only place it appears. With reduced motion the logo holds one angle until someone turns it."],
  "glass-shapes": ["The headline is real text for screen readers and search; the picture of it is hidden from them. Pick the heading level with `as`."],
  "liquid-blob": ["It is decoration by default. Set `label` if it means something, like an assistant that is listening, and show that state in text too."],
  "shader-slideshow": ["The buttons work with the keyboard, and a new slide is announced unless it is playing by itself. Autoplay has a pause button and is off with reduced motion, where slides change with a plain cut."],
  "cloth-image": ["The picture stays on the page as a normal image with its `alt`. Pulling the cloth is only for fun: nothing is hidden behind it."],
  "infinite-canvas": ["Arrow keys move the wall, and tabbing to a linked picture brings it to the middle. Repeats are hidden from screen readers, so each picture is read once."],
  "cover-flow": ["Previous and Next are real buttons; arrow keys, Home and End work too. The title under the covers is announced when it changes."],
  "helix-gallery": ["Screen readers get the pictures as a plain list with their `alt`. Arrow keys turn the spiral, and there is a pause button."],
  "pixel-dissolve": ["Clicking the picture is a shortcut for the Next button, which works with the keyboard. With reduced motion the pictures swap with a plain cut."],
  "bulge-hover": ["The lens is decoration: the picture is a normal image with its `alt`, and nothing depends on hovering. With reduced motion it doesn't follow the cursor."],
  "photo-pile": ["Photos with a note are buttons: Enter turns one over, and the arrow keys push it across the table. With reduced motion nothing slides or spins by itself."],
  "glass-folder": ["The front is a button with `aria-expanded`. Pictures inside can't be reached until it is open, and Escape closes it."],
  "film-strip": ["Screen readers get the pictures as a plain list with their `alt`. The left and right arrow keys move one frame, and there is a pause button."],
  "terrain-grid": ["The hills are decoration, hidden from screen readers. With reduced motion they are a still landscape."],
  "star-tunnel": ["The stars are decoration, hidden from screen readers. With reduced motion, scrolling moves the page and the stars stay still."],
  "orbiting-icons": ["Icons are a list with their names as text. They slow down under the cursor, and stay still with reduced motion."],
  "isometric-city": [
    "The same numbers are in a table for screen readers. Arrow keys move between buildings and read each one out.",
    "Colour repeats what height already shows, so nothing depends on telling colours apart.",
  ],
  "node-network": ["Arrow keys turn the network, and its connections are listed as text for screen readers. Give small nodes a `label` so hovering names them."],
  "scroll-zoom-hero": ["With reduced motion the headline and the media sit one above the other and nothing is pinned."],
  "sticky-card-stack": ["An ordered list, so screen readers announce how many cards there are. With reduced motion the cards form a plain column."],
  "parallax-layers": ["Pass empty `alt` text or `aria-hidden` for scenery, and keep the headline as real text in its own layer."],
  "horizontal-gallery": ["Left and right arrow keys move between panels when the row has focus, and tabbing to a linked panel brings it to the centre.", "With reduced motion it is a normal row that scrolls sideways."],
  "scroll-text-reveal": ["The text is always in the page. Unlit words use the muted colour, so they can be read before they light."],
  "drawn-path": ["The steps are an ordered list and the line is decorative. With reduced motion it is fully drawn."],
  "image-sequence": ["Describe the whole animation in `alt`. Every caption is available to screen readers from the start.", "With reduced motion it shows one frame, chosen with `still`, and lists the captions under it."],
  "curtain-reveal": ["Tabbing to a control behind the curtain scrolls until it is uncovered. With reduced motion the two sections follow each other."],
  "depth-timeline": ["An ordered list, oldest first. With reduced motion it is a plain column of cards."],
  "cylinder-carousel": ["Tabbing to a control inside a card turns that card to the front. With reduced motion the cards form a grid."],
  "aurora-background": [
    "The canvas is hidden from screen readers. With reduced motion it is a still picture.",
    "Set text over it in `text-foreground`, because muted greys lose contrast on the brightest parts.",
  ],
  "dot-wave": ["The canvas is hidden from screen readers and is only decoration, so don't make a click on it the only way to do something."],
  "meteor-field": [
    "The canvas is hidden from screen readers. With reduced motion it is a still sky.",
    "Meteors dim behind the middle of the section. Set text there in `text-foreground` so it stays readable as they pass.",
  ],
  "animated-beams": ["The figure's label says which tools send data and which receive it, so the lines aren't the only source."],
  "page-peel": [
    "Dragging the corner is extra: the Previous and Next buttons turn every page, and the page number is announced.",
    "The page underneath is `inert` until it is on top. With reduced motion pages change without the fold.",
  ],
  "expanding-card": [
    "Opens as a `role=\"dialog\"` that keeps Tab inside, closes on Escape and puts focus back on the card.",
    "The picture is hidden from screen readers, so describe anything important in the title or text.",
  ],
  "liquid-metal": ["Set `label` to the brand's name when the logo is the only place it appears. With reduced motion the metal is a still picture."],
  "silk-gradient": ["The cloth is decoration, hidden from screen readers. It softens behind your content until `text-foreground` passes AA contrast; `text-muted` may not."],
  "fluid-cursor": ["The ink is decoration, so don't make stirring it the only way to do something. With reduced motion it is one finished swirl."],
  "ascii-scene": ["The characters are a picture, not text, so screen readers get `label` instead. Arrow keys turn the object once it has focus."],
  "black-hole": ["Arrow keys orbit it once it has focus. With reduced motion the disc is still, but people can still turn the view."],
  "light-rays": ["The beams are decoration, hidden from screen readers. They soften behind your content until `text-foreground` passes AA contrast."],
  "contour-map": ["The map is decoration and shows no real place. With reduced motion its lines are still."],
  "flow-field": ["The particles are decoration, hidden from screen readers, and thin out behind your content. With reduced motion the trails are still."],
  "water-caustics": ["The water is decoration, hidden from screen readers. It softens behind your content until `text-foreground` passes AA contrast."],
  "dither-wave": ["The scene is decoration, hidden from screen readers. Its pixels thin out behind your content so text stays readable."],
  "orbital-timeline": ["Planets are buttons in date order, and each says whether it is done, happening now or coming up. Escape closes the details and returns focus to the planet.", "With reduced motion the planets stand still and the view changes at once."],
  "live-line": ["Left and right arrow keys read earlier values, Escape goes back to now. New values are not announced one by one, so a screen reader isn't flooded."],
  "ridge-stream": ["Up and down arrow keys step through the moments and read out each peak.", "The heatmap view compares moments fairly, since near ridges can hide far ones."],
  "dot-crowd": ["Every group's size and share is real text, so the answer doesn't depend on counting dots or on colour."],
  "bar-race": ["All the numbers are in a table for screen readers. Arrow keys on the timeline move one step at a time.", "With reduced motion it opens on the last moment and doesn't play."],
  "instrument-gauge": ["The limit is a slider: arrow keys move it by 1%, Page Up and Page Down by 10%.", "Going over the limit changes the text as well as the colour."],
  "hex-map": ["All the places and values are in a table for screen readers. Up and down arrow keys pick each place on the map."],
  "money-flow": ["Each name is a button that follows its money, by keyboard too. All the flows are in a table for screen readers."],
  "year-towers": ["Arrow keys move by day and by week and read each one out."],
  "market-map": ["Each change has a plus or minus sign, so red and green are never the only cue. Escape closes an open group.", "The pause button stops live updates while someone reads."],
  "future-fan": ["The handle on the chart is a shortcut. The same control is a slider below it, which reads out the new odds."],
  "bar-chart-3d": ["The same numbers are in a table for screen readers. Arrow keys move between bars and read each one out.", "Picking one row gives a flat view, since heights are hard to compare in perspective."],
  "voice-orb": ["The state is always written under the orb and announced. The microphone is only asked for when `start` is called."],
  "folding-loader": ["The text is a live region, so keep steps short. With reduced motion the blocks hold one pose and the text still updates."],
  "living-bento": ["Visuals are hidden from screen readers, so say what matters in the title and description. A button pauses every tile, and reduced motion stops them all."],
  "agent-workflow": ["Steps are buttons, and the full list is also there as text. A pause button stops the line."],
  flywheel: ["Stages are an ordered list. Left and right arrow keys push the wheel. With reduced motion it stands still."],
  "exploded-chip": ["Layers are an ordered list with real headings. With reduced motion nothing is pinned and the chip is shown already apart."],
  "pricing-3d": ["Only the side that faces the visitor can be read or reached by keyboard. With reduced motion prices swap without turning."],
  "giant-footer": ["The giant word is decoration, so repeat your name in `note`. With reduced motion the letters stand still at full height."],
  "media-expansion-hero": ["The video never plays with reduced motion, and has a pause button otherwise. The headline and media then sit one above the other."],
  "scroll-morph-hero": ["Every picture needs `alt` text. Tabbing to a linked picture turns the arc until it is on top. With reduced motion the pictures form a grid."],
  "gravity-headline": ["Screen readers get the headline as one sentence. A button drops the letters and puts them back, and with reduced motion they never fall."],
  "text-window": ["The word is real text for screen readers. With reduced motion the letters stay still and the next section follows below."],
  "xray-hero": ["A button opens the whole hidden picture, so nothing depends on a mouse. Describe both layers in their `alt` text."],
  "magnifying-lens": ["Focus the lens and move it with the arrow keys. The magnified copy is hidden from screen readers, so nothing is read twice."],
  "keyboard-3d": ["The headline is there from the start for screen readers. Keys only reach the keyboard while it has focus, and Tab always moves on."],
  "shattered-glass": ["The headline is real text for screen readers. Focus the glass and press Enter to break it. With reduced motion it is cracked but still."],
  "day-to-night": ["All moments are in the page as a list from the start. With reduced motion it holds one time of day, chosen with `still`, and shows every moment."],
  "portal-hero": ["Tabbing to a link on either side of the doorway scrolls to it. With reduced motion the doorway stays still and the next section follows below."],
  "bulb-to-planet": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the finished planet is shown, with every chapter below it."],
  "blueprint-building": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the finished building is shown by day, with every chapter below it."],
  "pop-up-book": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the book lies open on its last spread, with every chapter below it."],
  "letter-to-plane": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the plane is shown at the end of its flight, with every chapter below it. The label gives the letter's greeting only, so say anything important in the chapters too."],
  "match-cut": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the first circle is shown, with every chapter below it."],
  "seed-to-chart": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the finished chart is shown, with every chapter below it. The label reads out every bar's name and value."],
  "two-way-words": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the sculpture is shown with both words on the walls, and every chapter below it. The label names both words."],
  "yarn-to-jumper": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the finished jumper is shown, with every chapter below it."],
  "eye-to-galaxy": ["The picture has a text label. Tabbing to a link in a chapter scrolls to that chapter. With reduced motion nothing is pinned: the galaxy is shown, with every chapter below it."],
  "unboxing-hero": ["The box is decoration and hidden from screen readers; the title, picture and cards are ordinary content in reading order. With reduced motion the page is shown already unpacked."],
  "magnetic-button": ["The pull is decoration for mouse users: touch, keyboard and reduced-motion visitors get a normal button that stays put.", "Put a real `<button>` or `<a>` inside `<Magnetic>`; the wrapper itself can't be focused."],
  "push-button": ["Pass `pressed` for a toggle and it sets `aria-pressed`. Keep the label the same in both states, so it isn't announced as \"Unmute, pressed\"."],
  "liquid-button": ["Fills on keyboard focus as well as hover. With reduced motion the colour changes at once, with no waves.", "`progress` is only visual, so put the value in the label, like \"70% uploaded\"."],
  "spotlight-border": ["The glow is decoration and also shows while something inside the card has focus.", "The card isn't interactive. Put a link or button inside it when it leads somewhere."],
  dock: ["A `<nav>` with a list inside. Each icon is named by `label`, a badge is read as \"Inbox, 3 new\", and the current item has `aria-current`.", "Keyboard focus swells the icon and shows its name, the same as hover."],
  "image-trail": ["The pictures are hidden from screen readers, so say what matters in the content you pass as children.", "With reduced motion the pictures stay in a still fan."],
  "confetti-burst": ["Confetti isn't announced, so also say what happened in text, like a toast or a status message.", "With reduced motion it shows a still burst for four seconds instead of flying pieces."],
  "ink-bloom": ["Every picture needs `alt` text, and its title is announced when it changes. The dots choose a picture from the keyboard.", "Automatic changes stop while someone hovers or focuses it. With reduced motion pictures change at once."],
  "smoke-word": ["Screen readers get the word as a real heading. Set `as` to fit the page's outline. With reduced motion the smoke hangs still."],
  "foggy-window": ["The picture's `alt` text and the message are read out together. Don't make wiping the only way to see something important.", "Put text on a solid panel, since the glass behind it keeps changing."],
  "frost-over": ["The ice is decoration and never blocks clicks or keys, so say in words that something is frozen, and disable its controls yourself.", "Keep `coverage` low enough that text people need stays clear. With reduced motion the ice appears and goes at once."],
  "wax-seal": ["It is one toggle button, and `sealedLabel` is announced once sealed. With reduced motion the finished seal appears at once.", "For anything binding, ask for a clear yes in words too."],
  "sand-garden": ["The button rakes a new pattern, so the garden changes without a mouse. Drawing by hand is only for fun.", "With reduced motion the new pattern appears at once."],
  "flip-sequins": ["The button flips every sequin, so nothing depends on stroking. Describe the hidden side in `label`."],
  "embroidered-patch": ["Say what the patch shows in `label`. Pressing it sews it again. With reduced motion it is finished from the start."],
  "burn-away": ["The words on the paper are read out as the button's name, and what is behind it can't be reached until it burns. Focus then moves to it.", "With reduced motion the paper is gone at once."],
  ferrofluid: ["The liquid is decoration, hidden from screen readers. Keep text above the pool, not over it. With reduced motion the spikes stand still."],
  "arcade-cabinet": [
    "Plays with the left and right arrow keys and Space once anything on the cabinet has focus. The stick and buttons are real buttons too.",
    "Nothing moves until someone presses start, and the final score is announced.",
    "It is a game, so give people who can't play it the same links as everyone else, such as a way home on a 404.",
  ],
  "cassette-deck": [
    "Every key is a real button, the volume is a slider and the position is an `<input type=\"range\">`.",
    "Nothing plays until someone presses play. Link a transcript next to spoken recordings.",
  ],
  groovebox: [
    "Each pad is a toggle button named after its sound and step, and each knob is a slider that arrow keys turn.",
    "Silent until someone presses play or a pad.",
  ],
  typewriter: [
    "The paper is a real `<textarea>` with your `label`, so pasting, dictation and spell checkers work.",
    "The keys on the machine repeat the keyboard, so screen readers skip them.",
    "The caret stays at the end of the letter, as on a real typewriter. For long text people need to edit, use a plain field.",
  ],
  "retro-tv": [
    "Turning the dial is optional: the dial, the two channel buttons and the power button all work with a click or Enter.",
    "The title and text sit under the set as normal text and are announced when the channel changes.",
    "The picture can be paused.",
  ],
  "vending-machine": [
    "Each product is a button that reads out its code, name and price.",
    "The result is announced, and a normal button under the machine takes the product too.",
  ],
  "rotary-phone": [
    "Each hole is a button that dials its digit, so nobody has to drag the wheel.",
    "The number is written under the phone, and becomes a `tel:` link once it has been dialled. Offer a plain link elsewhere too.",
  ],
  "instant-camera": [
    "The camera is only asked for after someone chooses it. Without it, the shutter takes one of your `photos`.",
    "Give each photo a `caption`, since that is what gets announced when it has developed.",
  ],
  "prize-slots": [
    "The lever is a button. Dragging it is optional.",
    "The prize and its code appear as normal text under the machine and are announced.",
  ],
  "floppy-computer": [
    "Each disk is a button. The whole text is announced at once, so nobody waits for the typing.",
    "The typing can be paused.",
  ],
};

const tagsOf = (e: RegistryEntry) => new Set((e.tags ?? []).map((t) => t.toLowerCase()));

/** Shared helper files, besides lib/utils.ts, that have to be copied along with a component. */
export const libsImported = (docs: ComponentDocs) => libsFor(docs.imports);

/** Components that this one uses, that use it, and the closest siblings by tag overlap. */
export function relatedComponents(name: string, limit = 4) {
  const entry = getEntry(name);
  if (!entry) return { uses: [], usedBy: [], similar: [] };
  const uses = (entry.registryDependencies ?? []).map(getEntry).filter((e): e is RegistryEntry => !!e);
  const usedBy = registry.filter((e) => e.registryDependencies?.includes(name));
  const skip = new Set([name, ...uses.map((e) => e.name), ...usedBy.map((e) => e.name)]);
  const mine = tagsOf(entry);
  const similar = registry
    .filter((e) => !skip.has(e.name))
    .map((e) => {
      let score = e.category === entry.category ? 1 : 0;
      for (const t of tagsOf(e)) if (mine.has(t)) score += 2;
      return { e, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score || registry.indexOf(a.e) - registry.indexOf(b.e))
    .slice(0, limit)
    .map((x) => x.e);
  return { uses, usedBy, similar };
}

/** Import line for a component's exports. */
export function importLine(docs: ComponentDocs) {
  const names = [...docs.exports.map((e) => e.name), ...docs.helpers];
  return `import { ${names.join(", ")} } from "@/components/ui/${docs.name}";`;
}

/** The usage example: the header's, else the first use of the main export in the demo. */
export function usageExample(docs: ComponentDocs, demo: string): string {
  if (docs.usage) return docs.usage;
  const main = docs.exports[0]?.name;
  if (!main) return importLine(docs);
  // First <Main …/> or <Main …>…</Main> in the demo, de-indented.
  const lines = demo.split("\n");
  const start = lines.findIndex((l) => l.includes(`<${main}`));
  if (start === -1) return importLine(docs);
  const indent = lines[start].search(/\S/);
  const out: string[] = [];
  for (let i = start; i < lines.length && out.length < 60; i++) {
    out.push(lines[i].slice(Math.min(indent, lines[i].search(/\S|$/))));
    const l = lines[i];
    const selfClosed = i === start ? /\/>\s*$/.test(l) && !/<\w[^>]*>[^<]*$/.test(l.replace(/\/>\s*$/, "")) : false;
    if (selfClosed || l.includes(`</${main}>`) || (i > start && l.search(/\S/) === indent && /^\s*\/>/.test(l))) break;
  }
  return out.join("\n");
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Markdown for one component: what llms-full.txt and the MCP serve. */
export function componentMarkdown(docs: ComponentDocs, opts: { site: string; demo: string; headingLevel?: number }) {
  const e = getEntry(docs.name)!;
  const h = "#".repeat(opts.headingLevel ?? 2);
  const rel = relatedComponents(docs.name);
  const cat = categories.find((c) => c.slug === e.category)?.title ?? e.category;
  const parts = [
    `${h} ${e.title} (\`${e.name}\`)`,
    `${e.description}${e.useWhen ? ` Use when: ${e.useWhen}` : ""}`,
    `Category: ${cat}. Page: ${opts.site}/components/${e.name}. Install: \`${installCommand([e.name], opts.site)}\``,
    ...libsImported(docs).map((l) => `Also needs ${l.path} (the install command adds it): ${itemRef(l.name, opts.site)}`),
    "",
    `${h}# Usage`,
    "```tsx",
    importLine(docs),
    "",
    usageExample(docs, opts.demo),
    "```",
  ];
  for (const x of docs.exports) {
    parts.push("", `${h}# ${x.name} props`);
    if (x.description) parts.push(x.description);
    if (x.props.length) {
      parts.push("| Prop | Type | Default | Description |", "| --- | --- | --- | --- |");
      for (const p of x.props)
        parts.push(`| \`${p.name}\`${p.required ? " (required)" : ""} | \`${cell(p.type)}\` | ${p.default ? `\`${cell(p.default)}\`` : "–"} | ${cell(p.description ?? "")} |`);
    } else parts.push("No props.");
    if (x.inherits?.length) parts.push(`Also accepts everything from ${x.inherits.map((i) => `\`${i}\``).join(", ")}.`);
  }
  if (docs.helpers.length) parts.push("", `Helpers: ${docs.helpers.map((n) => `\`${n}()\``).join(", ")}.`);
  const a11y = [...(a11yGuidance[docs.name] ?? []), ...docs.a11y];
  if (a11y.length) parts.push("", `${h}# Accessibility`, ...a11y.map((a) => `- ${a}`));
  const relLines = [
    rel.uses.length ? `Uses: ${rel.uses.map((r) => r.name).join(", ")}` : "",
    rel.usedBy.length ? `Used by: ${rel.usedBy.map((r) => r.name).join(", ")}` : "",
    rel.similar.length ? `Similar: ${rel.similar.map((r) => r.name).join(", ")}` : "",
  ].filter(Boolean);
  if (relLines.length) parts.push("", `${h}# Related`, ...relLines.map((l) => `- ${l}`));
  return parts.join("\n");
}
