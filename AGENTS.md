\# Project Instructions



\## Project context



This is a production-oriented frontend application built with:



\- Vue 3

\- TypeScript

\- Composition API

\- Tailwind CSS

\- Vue Router

\- REST API integration with a Spring Boot backend



\## UI/UX skill



For tasks involving UI design, page creation, component styling, layout,

responsive behavior, accessibility, typography, colors, dashboards, forms,

tables, navigation, or UX improvements:



1\. Use the `ui-ux-pro-max` skill before implementing the UI.

2\. Analyze the product type, target users, information density, and primary

&#x20;  user actions.

3\. Generate or retrieve an appropriate design system before writing components.

4\. Follow the generated design system consistently across the application.

5\. Inspect existing components and styles before introducing new patterns.

6\. Prefer improving and reusing existing components over duplicating them.



Do not use the skill for backend-only tasks, database changes, API debugging,

or Java code unless the task also changes the user interface.



\## Design direction



Build a professional SaaS interface for a learning and knowledge-management

application.



The interface should feel:



\- Clean and focused

\- Modern but not decorative

\- Suitable for long study sessions

\- Information-dense without appearing crowded

\- Consistent across desktop, tablet, and mobile



Avoid generic AI-generated landing-page aesthetics, excessive gradients,

oversized hero sections, glassmorphism everywhere, unnecessary animations,

and excessive rounded cards.



\## Design system rules



\- Use a consistent 4px or 8px spacing system.

\- Use semantic design tokens instead of arbitrary values.

\- Maintain clear typography hierarchy.

\- Use one primary accent color.

\- Use neutral colors for most surfaces.

\- Keep border radius values consistent.

\- Use subtle borders and shadows.

\- Do not use emojis as interface icons.

\- Use one consistent icon library.

\- Ensure sufficient contrast for text and interactive elements.

\- Support keyboard navigation and visible focus states.

\- Respect reduced-motion preferences.

\- Design responsive behavior from the beginning.



\## Vue implementation rules



\- Use Vue 3 Composition API with `<script setup lang="ts">`.

\- Use `ref()`, `computed()`, and normal Composition API conventions.

\- Do not use the removed `$ref` reactivity transform.

\- Keep page components focused on page composition.

\- Extract reusable UI into components.

\- Define TypeScript interfaces for component props and API data.

\- Avoid `any` unless integration constraints make it unavoidable.

\- Keep business logic out of presentational components.

\- Use `defineProps` and `defineEmits` with TypeScript.

\- Prefer reusable composables for shared stateful behavior.



\## Tailwind CSS rules



\- Prefer Tailwind utility classes over scoped custom CSS.

\- Do not use arbitrary values when a standard Tailwind token is sufficient.

\- Avoid repeating long class groups across many components.

\- Extract reusable variants or components when patterns repeat.

\- Preserve the current Tailwind version and project conventions.

\- Do not introduce another styling framework without explicit approval.



\## Component rules



Before creating a new component:



1\. Search the existing codebase for a suitable component.

2\. Extend the existing component when reasonable.

3\. Keep component APIs small and explicit.

4\. Include loading, empty, error, disabled, and validation states when relevant.

5\. Make interactive elements accessible.

6\. Verify mobile behavior.



For data tables:



\- Keep headers readable and aligned.

\- Provide loading and empty states.

\- Preserve important actions on smaller screens.

\- Use horizontal scrolling only when restructuring is impractical.

\- Do not hide essential information without an accessible alternative.



For forms:



\- Use visible labels.

\- Place validation messages near their fields.

\- Clearly distinguish required and optional fields.

\- Disable submission while processing.

\- Preserve user input after recoverable errors.

\- Put focus on the first invalid field when practical.



\## Workflow



For significant UI work:



1\. Inspect the existing project structure.

2\. Identify existing components, tokens, and conventions.

3\. Use the UI/UX skill to generate design recommendations.

4\. Briefly describe the selected direction.

5\. Implement the smallest coherent set of changes.

6\. Run linting, type checking, and tests.

7\. Review the result for responsive behavior and accessibility.

8\. Summarize changed files and remaining limitations.



\## Validation commands



Use the commands defined in `package.json`.



Common commands may include:



```bash

npm run lint

npm run type-check

npm run test

npm run build

