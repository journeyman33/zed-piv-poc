# Feature: Contact Page

## Summary
Add a `/contact` route with a dark-themed contact form (name, email, message) that validates
client-side with `useState`, shows per-field inline errors, and on successful submit displays
an inline success message and resets the form — no backend or extra dependencies required.

## Mission
Deliver a polished, fully type-safe contact page that matches the existing `HeroSection`
dark aesthetic (`bg-gray-900`) and follows every project convention (TypeScript strict,
Tailwind-only, App Router server/client split).

## Success Criteria (checkboxes)
- [ ] `GET /contact` renders without a 404
- [ ] All three fields (name, email, message) are present and marked required
- [ ] Submitting with any empty field shows an inline error message beneath that field
- [ ] Submitting with a malformed email shows an inline email-format error
- [ ] A valid submission shows an inline success message and clears all fields
- [ ] No TypeScript errors (`npm run type-check` passes)
- [ ] No ESLint errors (`npm run lint` passes)
- [ ] Production build succeeds (`npm run build` passes)
- [ ] Dark theme matches `HeroSection` (`bg-gray-900`, white/gray text, `bg-blue-600` button)
- [ ] No `any` types anywhere in new files
- [ ] All exported functions have explicit return types

## Scope

### In scope
- `src/components/ContactForm.tsx` — `"use client"` form component with all state and logic
- `src/app/contact/page.tsx` — App Router server component that renders `ContactForm`

### Out of scope
- Navigation links or a global nav bar
- Backend / API route / email sending
- Third-party form libraries (react-hook-form, zod, formik)
- Unit or end-to-end tests
- Changes to `layout.tsx`, `globals.css`, or `HeroSection.tsx`

## Codebase Context

### Key files
- `src/app/layout.tsx` — Root layout; applies Geist fonts, `bg-gray-900`-compatible body wrapper
- `src/app/page.tsx` — Homepage; imports `HeroSection`, demonstrates server component pattern with `@/` alias
- `src/components/HeroSection.tsx` — Reference component; sets the visual design language:
  `bg-gray-900`, `text-white`, `text-gray-400`, `bg-blue-600 hover:bg-blue-700`, `rounded-lg`
- `src/app/globals.css` — Tailwind v4 import via `@import "tailwindcss"`; no custom classes needed
- `tsconfig.json` — `"strict": true`; path alias `@/*` → `./src/*`
- `package.json` — Next.js 16.2.4, React 19, Tailwind v4, TypeScript 5; no extra form deps

### Patterns to follow
- Server component default; `"use client"` only on the interactive form component
- `interface` (not `type`) for object shapes (TypeScript rules)
- Explicit return types on all exported functions
- Tailwind utility classes only — no separate CSS, no inline `style` props
- `@/components/...` import alias
- PascalCase component filenames, `kebab-case/page.tsx` route filenames

## Architecture

```
src/app/contact/page.tsx          (server component)
  └── renders <ContactForm />

src/components/ContactForm.tsx    (client component — "use client")
  ├── interface FormValues { name, email, message }
  ├── interface FormErrors { name?, email?, message? }
  ├── useState<FormValues>(initialValues)
  ├── useState<FormErrors>({})
  ├── useState<boolean>(submitted)   ← controls success banner
  ├── validate(): FormErrors         ← pure function, returns error map
  ├── handleSubmit(e): void          ← prevents default, calls validate,
  │     sets errors or shows success + resets form
  └── JSX: full-page section matching HeroSection layout
        ├── success banner (conditional)
        ├── name field + error
        ├── email field + error
        └── message textarea + error
```

**Validation rules:**
- `name`: required (trimmed length > 0)
- `email`: required + basic format check via `type="email"` attribute AND a
  `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` regex guard in the submit handler
- `message`: required (trimmed length > 0)

Errors are set as a map keyed by field name; each field renders its error only when
its key is present. The success banner replaces the error state entirely.

## Task List

### Task 1: Create `src/components/ContactForm.tsx`
Create the client component with:
- `"use client"` directive at the top
- `interface FormValues` with `name: string`, `email: string`, `message: string`
- `interface FormErrors` with all three fields optional (`string | undefined`)
- Three `useState` hooks: `values`, `errors`, `submitted`
- `validate` function (pure, accepts `FormValues`, returns `FormErrors`)
- `handleChange` handler updating `values` state
- `handleSubmit` handler: `e.preventDefault()`, run `validate`, if errors exist set them,
  else set `submitted = true` and reset `values` to empty strings
- JSX structure:
  - Outer `<section>` with `className="w-full min-h-screen bg-gray-900 flex items-center justify-center"`
  - Inner `<div>` centered, `max-w-lg w-full px-6`
  - `<h1>` "Contact Us" in `text-white`
  - Conditional success `<p>` in `text-green-400` when `submitted === true`
  - `<form>` with `onSubmit={handleSubmit}` and `noValidate` (we handle validation ourselves)
  - Each field: `<label>` + `<input>` (or `<textarea>` for message) + conditional `<p>` for error in `text-red-400`
  - Submit `<button>` styled `bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg transition-colors`
- Exported as default, with explicit `: JSX.Element` return type

**Verification:** `npm run type-check` returns zero errors for this file.

### Task 2: Create `src/app/contact/page.tsx`
Create the App Router page as a server component (no `"use client"` directive):
- Import `ContactForm` from `@/components/ContactForm`
- Export a default function `ContactPage(): JSX.Element` that returns `<ContactForm />`
- Add `export const metadata` with `title: "Contact Us"` for good SEO hygiene (optional but encouraged)

**Verification:** `GET /contact` renders `ContactForm`; no TypeScript errors.

## Testing Strategy
No automated test suite is configured for this project. Validation is manual + tooling:

1. **Type safety** — `npm run type-check` must pass with zero errors
2. **Linting** — `npm run lint` must pass with zero warnings/errors
3. **Build** — `npm run build` must complete without errors
4. **Manual smoke test** (dev server):
   - Visit `http://localhost:3000/contact`
   - Submit empty form → all three error messages appear
   - Enter invalid email only → email format error appears
   - Fill all fields correctly → success message appears, fields clear
   - Dark theme matches homepage visually

## Validation Commands
```bash
npm run type-check   # Must exit 0
npm run lint         # Must exit 0
npm run build        # Must exit 0
```

## Risks
- **Tailwind v4 class purging** — Tailwind v4 scans source files by default; all classes used
  must appear as complete strings (no dynamic construction like `` `text-${color}-400` ``).
  All class names in `ContactForm.tsx` must be written out in full. Low risk given static JSX.
- **React 19 / Next.js 16 compatibility** — `"use client"` boundary between server page and
  client form is standard App Router practice; no known issues. Low risk.
- **`noValidate` on the form** — Required to suppress browser-native validation bubbles while
  we render our own inline errors. Must not be omitted or UX will be inconsistent.
