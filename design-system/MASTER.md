# Learning Note Master Design System

This is the global source of truth for Learning Note UI work. Use it before changing pages, components, navigation, tables, forms, or visual states. Page-specific overrides should exist only when a page has a real workflow need that conflicts with these global rules.

## Product Direction

Learning Note is a professional SaaS application for organizing learning topics, writing structured notes, managing templates, practicing interview questions, and tracking learning progress. The UI should support long study sessions: calm, compact, readable, keyboard-friendly, and information-dense without feeling crowded.

Do not use landing-page styling, oversized hero sections, heavy decoration, excessive gradients, glassmorphism, emoji icons, or novelty motion. Preserve all API contracts, routing contracts, and business behavior when applying this system.

## Colors

Use one primary accent and neutral surfaces for most UI.

| Token | Value | Usage |
| --- | --- | --- |
| `--color-primary-50` | `#eef2ff` | selected nav, subtle primary backgrounds |
| `--color-primary-100` | `#e0e7ff` | selection, soft emphasis |
| `--color-primary-500` | `#4f46e5` | focus rings, active controls |
| `--color-primary-600` | `#4338ca` | primary buttons, brand mark, key actions |
| `--color-primary-700` | `#3730a3` | primary hover and active text |
| `--color-neutral-0` | `#ffffff` | cards, panels, sidebar, inputs |
| `--color-neutral-50` | `#f8fafc` | app background, table headers |
| `--color-neutral-100` | `#f1f5f9` | hover backgrounds, disabled controls |
| `--color-neutral-200` | `#e2e8f0` | borders and dividers |
| `--color-neutral-300` | `#cbd5e1` | control borders |
| `--color-neutral-500` | `#64748b` | secondary text, metadata |
| `--color-neutral-600` | `#475569` | body-muted text |
| `--color-neutral-700` | `#334155` | default UI text |
| `--color-neutral-900` | `#0f172a` | headings and primary text |
| `--color-success-50` | `#ecfdf5` | success backgrounds |
| `--color-success-700` | `#047857` | success text |
| `--color-warning-50` | `#fffbeb` | warning backgrounds |
| `--color-warning-700` | `#b45309` | warning text |
| `--color-danger-50` | `#fef2f2` | error backgrounds |
| `--color-danger-600` | `#dc2626` | destructive actions |
| `--color-danger-700` | `#b91c1c` | error text |

Rules:

- Use neutral surfaces for page structure and panels.
- Use primary indigo only for active navigation, primary actions, focus, and selected states.
- Do not stack gradients or introduce additional dominant brand hues.
- Text contrast must meet WCAG AA: body text on light surfaces should use neutral-700 or darker; metadata should not be lighter than neutral-500.
- Status colors must include text or iconography; color alone is not sufficient.

## Typography

Use the system sans stack: `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Do not introduce decorative fonts.

| Role | Size | Line height | Weight | Usage |
| --- | --- | --- | --- | --- |
| Page title | `26-30px` responsive clamp | `1.25` | `700` | page-level `h1` |
| Section title | `22px` | `1.25` | `700` | major sections |
| Panel title | `18px` | `1.3` | `700` | cards, panels, dialogs |
| Body | `14px` | `1.5-1.6` | `400` | standard text |
| UI label | `13-14px` | `1.4` | `600` | labels, nav, controls |
| Metadata | `12-13px` | `1.4` | `500-600` | timestamps, tags, helper text |
| Table header | `11-12px` | `1.3` | `700` | uppercase compact headers |

Rules:

- Keep letter spacing at `0` except small uppercase labels, which may use up to `.08em`.
- Do not scale text directly with viewport width except controlled heading clamps.
- Dense pages should favor smaller headings and clear grouping over large display type.
- Keep paragraphs readable for long study sessions with line height around `1.6`.

## Spacing

Use a 4px base scale and prefer 8px rhythm for layout.

| Token | Value |
| --- | --- |
| `--space-1` | `4px` |
| `--space-2` | `8px` |
| `--space-3` | `12px` |
| `--space-4` | `16px` |
| `--space-6` | `24px` |
| `--space-8` | `32px` |

Rules:

- Page content uses `32px` desktop padding, `24px` tablet padding, and `16px` mobile padding.
- Related controls use `8-12px` gaps.
- Sections use `24-32px` vertical separation.
- Avoid nested cards and excessive internal padding. Operational pages should stay compact.

## Radius

| Token | Value | Usage |
| --- | --- | --- |
| `--radius-control` | `8px` | buttons, inputs, nav items |
| `--radius-panel` | `10px` | panels, cards, tables |
| `--radius-dialog` | `12px` | modals and drawers |

Rules:

- Keep cards at 10px or less unless a modal requires 12px.
- Use consistent radius within a component family.
- Do not use pill shapes except for tags or compact status badges.

## Shadows

Use subtle elevation only where it clarifies layering.

| Token | Value | Usage |
| --- | --- | --- |
| `--shadow-panel` | `0 1px 2px rgba(15, 23, 42, .025)` | cards, tables |
| `--shadow-dialog` | `0 24px 60px rgba(15, 23, 42, .2)` | modals, mobile drawers |

Rules:

- Prefer borders over shadows for standard content separation.
- Do not use glow effects or decorative shadow stacks.
- Dialogs and mobile drawers may use stronger shadows because they layer above the app.

## Icons

Use one consistent SVG icon library. Prefer Lucide if adding a dependency is approved; otherwise use inline SVGs with consistent `24x24` viewBox, `stroke="currentColor"`, rounded caps, and 2px stroke.

Rules:

- Do not use emoji as interface icons.
- Icon-only buttons require an accessible name through `aria-label` or visible tooltip text.
- Icons inside buttons should be 16-20px for dense controls and 20-24px for icon-only controls.
- Icons must not shift layout on hover or active states.

## Buttons

Button families:

- Primary: high-emphasis actions such as save, create, apply, start, submit.
- Secondary: neutral actions such as cancel, back, filter, duplicate.
- Danger: destructive actions such as delete or remove.
- Ghost/icon: low-emphasis tools inside dense interfaces.

Rules:

- Minimum height: `40px` for standard buttons, `34px` for dense table actions.
- Horizontal padding: `14-16px` standard, `10-12px` compact.
- Use `cursor: pointer`, clear hover state, disabled state, and visible focus state.
- Disable submission while processing and keep the label stable or clearly indicate progress.
- Button text should be concise and action-oriented.

## Form Controls

Inputs, selects, textareas, checkboxes, and file controls must be accessible and predictable.

Rules:

- Every field needs a visible label unless the surrounding component provides an equivalent accessible label.
- Place validation messages near the related field.
- Required and optional states must be clear from label text or helper text.
- Preserve user input after recoverable errors.
- Disabled controls use neutral-100 backgrounds and neutral-500 text.
- Focus state uses primary border and a soft primary ring.
- Textareas should start at least `96px` tall unless used in a dense inline form.

## Cards And Panels

Cards are for repeated entities or framed tools. Page sections should not become decorative floating cards.

Rules:

- Use white surfaces, neutral-200 borders, 10px radius, and subtle panel shadow.
- Avoid cards inside cards.
- Card padding should usually be `16-24px`.
- Repeated learning objects such as topics, notes, templates, and questions should prioritize title, status, metadata, and next action.
- Do not use oversized marketing-style cards for routine SaaS workflows.

## Tables

Tables support scanning, comparison, and repeated action.

Rules:

- Use semantic `table`, `caption`, `thead`, `tbody`, `th scope="col"`, and accessible action headers.
- Headers use neutral-50 background, neutral-600 text, small uppercase labels, and nowrap where practical.
- Body rows use compact `12-14px` cell padding.
- Row hover may use a very subtle background change only.
- Preserve important actions on small screens; use horizontal scrolling only when restructuring would hide critical data.
- Checkboxes need row-specific accessible labels.
- Empty, loading, and error states must appear in the table region, not only globally.

## Navigation

Learning Note uses a SaaS app shell with grouped navigation.

Global groups:

- Workspace: dashboard, learn, tests.
- Knowledge: topics, notes, skills, study plans.
- Manage: tags, templates, settings.

Rules:

- Desktop uses a fixed left sidebar around `248px` wide.
- Mobile uses a sticky header and drawer navigation.
- Active route must be visibly distinct with a primary-tinted background and readable text.
- Navigation links need at least `40px` height for touch and keyboard access.
- Include a skip link to main content.
- Main content must not be hidden under fixed navigation.

## Feedback States

Every async or conditional region should define loading, empty, error, and disabled behavior.

Loading:

- Use skeleton rows or concise loading text with `role="status"` and `aria-live="polite"`.
- Do not cause large layout shifts when data loads.

Empty:

- Use a concise title, useful description, and one clear next action when available.
- Empty states should be calm and compact, not illustrative hero sections.

Error:

- Use danger background, readable danger text, and a retry path when possible.
- Do not replace user-entered form data after recoverable errors.

Success:

- Use restrained success text or toast-like confirmation.
- Avoid disruptive modal confirmations for routine saves.

## Responsive Breakpoints

Use these functional breakpoints:

| Breakpoint | Width | Behavior |
| --- | --- | --- |
| Mobile | `< 640px` | single-column content, full-width primary actions, compact headings |
| Tablet | `640px-959px` | flexible grids, mobile drawer nav, moderate content padding |
| Desktop | `>= 960px` | fixed sidebar, multi-column content where useful |
| Wide | `>= 1200px` | constrain content to about `1200px`; do not over-stretch text |

Rules:

- Verify no horizontal page scroll at 375px.
- Tables may scroll horizontally when all columns are essential.
- Text inside buttons and controls must wrap or truncate intentionally, never overlap.
- Avoid viewport-width font scaling.

## Accessibility

Rules:

- Keyboard users must be able to reach navigation, main content, dialogs, forms, tables, and primary actions.
- Focus indicators must be visible against the active surface.
- Use semantic landmarks: `header`, `nav`, `main`, `section`, and `aside` where appropriate.
- Dialogs should expose role/name, trap focus when practical, and close through an explicit button and Escape when supported.
- Use `aria-live` for asynchronous loading and save status updates.
- Do not rely on color alone for status, validation, or selection.
- Respect `prefers-reduced-motion` and keep transitions around `150-200ms`.
- Form errors should be programmatically associated with fields when possible.
- Tables need captions, scoped headers, and accessible names for row actions.

## Implementation Guidance

For Vue 3 and Tailwind work:

- Reuse existing components before creating new ones.
- Keep page components focused on composition and leave business logic intact.
- Use `<script setup lang="ts">` for new or meaningfully touched components.
- Prefer semantic tokens and shared classes over repeated arbitrary values.
- Keep API contracts, route names, request payloads, and service behavior unchanged.
- Run type checking, linting, and production build after implementation changes.

## Page Overrides

No page-specific override files are currently required. The master system is broad enough for the current Learning Note pages. Add a page override only when a page has a genuine workflow-specific need, such as a focused writing surface, a timed test-taking flow, or a data-dense analytics view that requires layout rules different from this master document.