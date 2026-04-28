# Feature: Hero Section Homepage

## Summary
Replace the default Next.js boilerplate homepage with a branded hero section
component featuring a headline, subheadline, and CTA button.

## Mission
Demonstrate the Zed /implement workflow with a simple, verifiable 2-task plan.

## Success Criteria
- [ ] `src/components/HeroSection.tsx` exists and exports a typed component
- [ ] `src/app/page.tsx` uses HeroSection with real props
- [ ] `npm run type-check` passes
- [ ] `npm run build` passes

## Scope
### In Scope
- HeroSection component (headline, subheadline, CTA button)
- Update homepage to use it
### Out of Scope
- Navigation, footer, other pages, animations, backend

## Codebase Context
### Key Files
| File | Role | Action |
|------|------|--------|
| `src/app/page.tsx` | Homepage entry point | UPDATE |
| `src/components/HeroSection.tsx` | Hero component | CREATE |

### Patterns to Follow
- Tailwind utility classes only — no separate CSS files
- TypeScript strict — explicit prop types, no `any`
- Functional components with explicit React.FC or return type annotation

## Architecture
- HeroSection is pure presentational — no state, no hooks
- Props: `headline: string`, `subheadline: string`, `ctaText: string`, `ctaHref: string`
- Default export from `src/components/HeroSection.tsx`

## Task List

### Task 1: CREATE `src/components/HeroSection.tsx`
**Action**: CREATE
**Details**: Functional component accepting headline, subheadline, ctaText,
ctaHref as string props. Full-width section, dark bg (gray-900), centered
text, white headline (text-5xl font-bold), gray-400 subheadline (text-xl),
blue CTA button (bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg).
**Validate**: `npm run type-check`

### Task 2: UPDATE `src/app/page.tsx`
**Action**: UPDATE
**Details**: Remove ALL default Next.js boilerplate. Import HeroSection from
`@/components/HeroSection`. Return a single HeroSection with props:
headline="The Full Stack for AI Intelligence"
subheadline="CogStack builds AI-native systems for South African businesses."
ctaText="Get Started"
ctaHref="/contact"
**Validate**: `npm run type-check && npm run build`

## Validation Commands
1. `npm run type-check`
2. `npm run lint`
3. `npm run build`
4. `npm run validate`

## Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| Default page imports cause type errors | LOW | Remove all default imports |
| src/ directory not configured | LOW | Check tsconfig paths |
